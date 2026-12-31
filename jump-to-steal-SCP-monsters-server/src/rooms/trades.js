// Trading heroes and cash between two players in the same room.
//
//   tradeAsk { to }            asks a player; they get 'ask' and answer with tradeAnswer { from, yes }
//   tradeOffer { items, cash } what I put in (checked against my save: only heroes and cash I have)
//   tradeReady { on, seq }     I agree to exactly what I see (seq: that offer's number; any change to
//                              either side takes both agreements back)
//   tradeCancel                either side stops it (so does leaving)
//
//   gift { to, id }            buys a pass for another player with my own cash ('gifted' to me, 'gift' to them)
//
// When both agree, the heroes and the cash change places in both saves here, and both games are told
// ('done') to move them. Everything goes out as one 'trade' message: { type, ... }.

import { getProfile, markDirty } from '../game/profiles.js';

const MAX_ITEMS = 4;
const MAX_CASH = 1e15;
const ASK_MS = 20_000;       // a request waits this long for its answer
// the passes that can be given away and their prices (the client's shared/storeCatalog.js)
const GIFTS = { vip: 250_000, money2x: 150_000, collectAll: 50_000 };
const ASK_EVERY_MS = 3_000;  // one request at a time from a player

const same = (a, b) => a.t === b.t && (a.v || 0) === (b.v || 0) && (a.m || 0) === (b.m || 0) && (a.g || 0) === (b.g || 0) && (a.c || '') === (b.c || '');
const int = (v, hi) => (Number.isInteger(v) && v >= 0 && v <= hi ? v : 0);
const cleanItem = (i) => ({ t: String(i?.t || '').slice(0, 40), v: int(i?.v, 1000), m: int(i?.m, 50), g: int(i?.g, 20), c: String(i?.c || '').slice(0, 40) });

// takes these heroes out of a crew list: what is left, or null when one is not there
function without(crew, items) {
  const left = [...crew];
  for (const it of items) {
    const k = left.findIndex((c) => same(c, it));
    if (k < 0) return null;
    left.splice(k, 1);
  }
  return left;
}

export class Trades {
  constructor(room) {
    this.room = room;
    this.asks = new Map();    // 'from>to' -> until
    this.askedAt = new Map(); // sid -> when they last asked
    this.off = new Set();     // sids who take no requests
    this.open = new Map();    // sid -> the trade they are in: { sides: { [sid]: { items, cash, ready } }, seq }
  }

  client(sid) { return this.room.clients.find((c) => c.sessionId === sid); }
  tell(sid, type, d = {}) { try { this.client(sid)?.send('trade', { type, ...d }); } catch {} }
  name(sid) { return this.room.state.players.get(sid)?.name || 'Player'; }
  other(t, sid) { return Object.keys(t.sides).find((s) => s !== sid); }
  profile(sid) { const c = this.client(sid); return c ? getProfile(c.auth.userId) : null; }

  handlers(on) {
    on('tradeOn', (c, m) => { if (m?.on === false) this.off.add(c.sessionId); else this.off.delete(c.sessionId); });
    on('tradeAsk', (c, m) => this.ask(c.sessionId, m?.to));
    on('tradeAnswer', (c, m) => this.answer(c.sessionId, m?.from, m?.yes === true));
    on('tradeOffer', (c, m) => this.offer(c.sessionId, m));
    on('tradeReady', (c, m) => this.ready(c.sessionId, m));
    on('gift', (c, m) => this.gift(c.sessionId, m?.to, m?.id));
    on('tradeCancel', (c) => this.cancel(c.sessionId, `${this.name(c.sessionId)} cancelled the trade.`));
  }

  ask(me, to) {
    if (typeof to !== 'string' || to === me || !this.client(to)) return this.tell(me, 'no', { why: 'That player is not here any more.' });
    if (this.off.has(to)) return this.tell(me, 'no', { why: `${this.name(to)} is not taking trades.` });
    if (this.open.has(me) || this.open.has(to)) return this.tell(me, 'no', { why: `${this.name(to)} is busy trading.` });
    const now = Date.now();
    if (now - (this.askedAt.get(me) || 0) < ASK_EVERY_MS) return this.tell(me, 'no', { why: 'Wait a moment before asking again.' });
    this.askedAt.set(me, now);
    this.asks.set(`${me}>${to}`, now + ASK_MS);
    this.tell(to, 'ask', { sid: me, name: this.name(me) });
    this.tell(me, 'sent', { name: this.name(to) });
  }

  answer(me, from, yes) {
    const key = `${from}>${me}`, until = this.asks.get(key);
    this.asks.delete(key);
    if (!until || until < Date.now()) return yes ? this.tell(me, 'no', { why: 'That request has run out.' }) : undefined;
    if (!yes) return this.tell(from, 'no', { why: `${this.name(me)} said no.` });
    if (!this.client(from) || this.open.has(from) || this.open.has(me)) return this.tell(me, 'no', { why: 'They can not trade right now.' });
    const side = () => ({ items: [], cash: 0, ready: false });
    // (the same account in two windows can not trade with itself)
    if (this.client(from).auth.userId === this.client(me).auth.userId) return this.tell(me, 'no', { why: 'You can not trade with yourself.' });
    const t = { sides: { [from]: side(), [me]: side() }, seq: 1 };
    this.open.set(from, t); this.open.set(me, t);
    this.tell(from, 'open', { name: this.name(me) });
    this.tell(me, 'open', { name: this.name(from) });
  }

  // a pass for someone else: my save pays, theirs gets it, and both games are told
  gift(me, to, id) {
    const no = (why) => this.tell(me, 'no', { why });
    const cash = Object.hasOwn(GIFTS, id) ? GIFTS[id] : 0;
    if (!cash) return;
    if (typeof to !== 'string' || to === me || !this.client(to)) return no('That player is not here any more.');
    if (this.client(me).auth.userId === this.client(to).auth.userId) return no('You can not give a gift to yourself.');
    if (this.open.has(me) || this.open.has(to)) return no(`${this.name(to)} is busy trading.`);
    const now = Date.now();
    if (now - (this.askedAt.get(me) || 0) < ASK_EVERY_MS) return no('Wait a moment before the next gift.');
    const A = this.profile(me), B = this.profile(to);
    if (!B?.save) return no(`${this.name(to)} can not take gifts yet.`);
    if (!A?.save || (Number(A.save.cash) || 0) < cash) return no('You do not have enough cash.');
    if (B.save.meta?.passes?.[id]) return no(`${this.name(to)} has this pass already!`);
    this.askedAt.set(me, now);
    A.save.cash = A.cash = Number(A.save.cash) - cash;
    const st = this.room.state.players.get(me);
    if (st) st.cash = A.cash;
    ((B.save.meta ||= {}).passes ||= {})[id] = true;
    markDirty(A); markDirty(B);
    this.tell(me, 'gifted', { id, cash, name: this.name(to) });
    this.tell(to, 'gift', { id, name: this.name(me) });
  }

  // does this player's save hold what they offer?
  covers(sid, side) {
    const save = this.profile(sid)?.save;
    if (!save || (Number(save.cash) || 0) < side.cash) return false;
    return side.items.length === 0 || !!without(Array.isArray(save.crew) ? save.crew : [], side.items);
  }

  offer(me, m) {
    const t = this.open.get(me);
    if (!t) return;
    const next = {
      items: (Array.isArray(m?.items) ? m.items : []).slice(0, MAX_ITEMS).map(cleanItem),
      cash: Number.isFinite(m?.cash) ? Math.floor(Math.min(MAX_CASH, Math.max(0, m.cash))) : 0,
      ready: false,
    };
    if (this.covers(me, next)) t.sides[me] = next;
    else this.tell(me, 'no', { why: 'That offer did not go through: try again.' });
    for (const s of Object.values(t.sides)) s.ready = false;
    t.seq++;
    this.show(t);
  }

  ready(me, m) {
    const t = this.open.get(me);
    if (!t) return;
    if (m?.on !== false && m?.seq !== t.seq) return this.show(t);   // (the offer changed meanwhile: look again)
    t.sides[me].ready = m?.on !== false;
    if (Object.values(t.sides).every((s) => s.ready)) this.swap(t);
    else this.show(t);
  }

  show(t) {
    const bare = (s) => ({ items: s.items, cash: s.cash });
    for (const sid of Object.keys(t.sides)) {
      const mine = t.sides[sid], theirs = t.sides[this.other(t, sid)];
      this.tell(sid, 'state', { mine: bare(mine), theirs: bare(theirs), ready: mine.ready, theirReady: theirs.ready, seq: t.seq });
    }
  }

  swap(t) {
    const [a, b] = Object.keys(t.sides), A = t.sides[a], B = t.sides[b];
    if (!A.items.length && !B.items.length && !A.cash && !B.cash) { A.ready = B.ready = false; return this.show(t); }
    if (!this.covers(a, A) || !this.covers(b, B)) return this.cancel(a, 'Someone no longer has what they offered.');
    const move = (sid, gave, got) => {
      const p = this.profile(sid), s = p.save;
      s.crew = [...without(s.crew || [], gave.items), ...got.items.map((i) => ({ ...i, a: 1 }))];
      s.cash = (Number(s.cash) || 0) - gave.cash + got.cash;
      p.cash = s.cash;
      const st = this.room.state.players.get(sid);
      if (st) st.cash = s.cash;
      markDirty(p);
    };
    move(a, A, B); move(b, B, A);
    this.open.delete(a); this.open.delete(b);
    const bare = (s) => ({ items: s.items, cash: s.cash });
    this.tell(a, 'done', { gave: bare(A), got: bare(B) });
    this.tell(b, 'done', { gave: bare(B), got: bare(A) });
  }

  cancel(sid, why) {
    const t = this.open.get(sid);
    if (!t) return;
    for (const s of Object.keys(t.sides)) { this.open.delete(s); this.tell(s, 'cancel', { why }); }
  }

  // a player's connection went (for good or for a moment)
  left(sid) {
    this.cancel(sid, `${this.name(sid)} left the trade.`);
    for (const k of this.asks.keys()) if (k.startsWith(`${sid}>`) || k.endsWith(`>${sid}`)) this.asks.delete(k);
  }
  gone(sid) { this.off.delete(sid); this.askedAt.delete(sid); }
}
