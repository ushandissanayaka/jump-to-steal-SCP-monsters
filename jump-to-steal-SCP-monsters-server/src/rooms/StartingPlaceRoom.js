// The main room: the hub with its plots. Players sign in (or come as guests), get a free plot, and
// everyone's position, facing and carried egg are shared, so players see each other. Their progress
// (cash, speed, eggs stolen / hatched) is saved to their profile and fed to the leaderboards.
//
// The game rules (stealing, guardians, hatching, the shop) still run on each client for now; the
// room checks what it is sent (types, limits) before keeping it.

import colyseus from 'colyseus';
import { StartingPlaceState, PlayerState } from './schema.js';
import { authenticateClient } from '../auth/legionAuth.js';
import { initStore, loadProfile, getProfile, holdProfile, releaseProfile, saveProfileNow, carryGuestProgress, markDirty, refreshTop, topProfiles } from '../game/profiles.js';
import { reportBest, reportAdd } from '../game/leaderboardReporter.js';
import { updateAchievements } from '../game/progress.js';
import { knobValues, liveEvents, onKnobsChange } from '../game/gameEvents.js';
import { storeJoin, storeLeave, storeIsOn, collect, settle } from '../game/store.js';
import { badgesJoin, badgesLeave, checkBadges } from '../game/badges.js';
import { Trades } from './trades.js';
import { GAME_NAME, PLOT_COUNT, START_POINT, WORLD, WORLD2 } from '../shared/gameData.js';

const { Room } = colyseus;

const num = (v, lo, hi, d = 0) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
// Messages come in as msgpack, which hands big whole numbers (timestamps like Date.now(), cash past
// ~4.29 billion) over as BigInt: JSON.stringify throws on those and Number.isFinite says no, so a
// save holding one was dropped. Every incoming message is turned back into plain numbers first.
const plain = (v, depth = 0) => {
  if (typeof v === 'bigint') return Number(v);
  if (!v || typeof v !== 'object' || depth > 12) return v;
  if (Array.isArray(v)) return v.map((x) => plain(x, depth + 1));
  const o = {};
  for (const k of Object.keys(v)) o[k] = plain(v[k], depth + 1);
  return o;
};
const ANIMS = new Set(['idle', 'walk', 'run', 'jump', 'fall', 'climb', 'train']);
const MAX_SPEED_STAT = 1e12;
const MAX_CASH = 1e15;

// the richest saved players, read again when the last read is over 10 s old (or forced)
let topAt = 0;
async function freshTop(force = false) {
  if (!force && Date.now() - topAt < 10_000) return;
  topAt = Date.now();
  await refreshTop(10);
}
// the three boards in the hub: likes, time played, cash
const boards = () => ({ likes: topProfiles('likes'), play: topProfiles('playSeconds'), cash: topProfiles('cash') });
const PLAY_TICK_MS = 15_000;
const MAX_LIKED = 2000;             // (the oldest are forgotten past this many)
const MAX_SAVE_BYTES = 200 * 1024;  // a player's saved progress (frame, treadmill, crew, passes...): under the socket's 256 KB maxPayload
const EQUIP_FIELDS = ['hatId', 'backId', 'skinId', 'headId', 'armLId', 'armRId', 'legLId', 'legRId', 'torsoId', 'hairId', 'maskId', 'neckId', 'chestId', 'waistId', 'handId', 'shoesId', 'faceId', 'pantsId', 'shirtId', 'makeupId', 'heldLId', 'heldRId', 'characterId', 'walkId', 'outfitKey'];

// a player's body shape (Boxity's proportions, in Boxity's own ranges): 1 = normal
const PROPORTIONS = { height: [0.5, 1.6], shoulderWidth: [0.5, 1.5], armLength: [0.05, 3], legOffsetX: [-0.7, 5], torsoScaleX: [0.3, 2], neckHeight: [0.94, 1.2], headScale: [0.3, 2.6] };

// how long a dropped player's place (their seat and plot) is kept for them: a phone that locks or
// switches apps, a reload, a network change all come back into the same seat within this. A kept place
// counts as a player: with long times a room of people who had closed the game stayed "full", and
// everyone new was put into yet another room, alone. So: short, and shorter still when the page itself
// was closed ('bye'). Coming back later is fine too: the save, and the same plot if it is still free.
const RECONNECT_SECONDS = 60;
const RELOAD_SECONDS = 12;
// an empty room stays open this long: a player alone in it who signs in (their game joins again as the
// account), or whose friends are on their way, comes back into the SAME room
const EMPTY_SECONDS = 30;

export class StartingPlaceRoom extends Room {
  // an error in a message handler is logged; the room, and everyone in it, carries on
  onUncaughtException(err, methodName) {
    console.error(`[room ${this.roomId}] error in ${methodName}:`, err?.stack || err);
  }

  onCreate(options = {}) {
    this.maxClients = PLOT_COUNT;
    this.waiting = new Map();     // userId -> { rec, sessionId }: a dropped seat kept for its player
    this.lastPlot = new Map();    // userId -> the plot they had here (theirs again when they come back)
    this.setState(new StartingPlaceState());
    // where new players go first (see gameServer.define): a room with one player, then one with two,
    // then the fullest one. (players really connected: a seat kept for someone who dropped is no company)
    const people = () => this.clients.length;
    Object.defineProperty(this.listing, 'rank', { configurable: true, get: () => { const n = people(); return n === 1 || n === 2 ? PLOT_COUNT + 3 - n : n; } });
    // (opened for the players of a room that is gone: its day / night clock goes on, nothing jumps)
    const clock = Number(options.cycleStart), now = Date.now();
    if (options.group && clock <= now && clock > now - 30 * 86_400_000) this.state.cycleStart = clock;
    this.setPatchRate(1000 / 20);
    this.setMetadata({ name: GAME_NAME });
    // Boxity events: the live knob values go to everyone whenever they change (and in the welcome)
    this.offKnobs = onKnobsChange((knobs, events) => this.broadcast('events', { knobs, events }));
    // every message handler gets its message with plain numbers (see plain)
    // (null counts as "nothing sent")
    const on = (type, fn) => this.onMessage(type, (client, m) => fn(client, plain(m) ?? undefined));
    // A message this server does not know (a newer game talking to a server not updated yet, or an older
    // one) is ignored. Without this Colyseus closes the player's connection for it (4002), and they are
    // thrown out again every time they come back.
    const unknown = new Set();
    this.onMessage('*', (_client, type) => {
      const t = String(type).slice(0, 40);
      if (unknown.has(t) || unknown.size >= 20) return;
      unknown.add(t);
      console.warn(`[room ${this.roomId}] message "${t}" is not known here: ignored`);
    });

    // trading heroes and cash (see trades.js)
    this.trades = new Trades(this);
    this.trades.handlers(on);

    // where you are and what you are doing (sent ~10 times a second by the client)
    on('move', (client, m = {}) => {
      const p = this.state.players.get(client.sessionId);
      if (!p) return;
      p.x = num(m.x, -WORLD.halfX - 50, WORLD2.x + WORLD2.half + 50, p.x);   // (World 2 lies east of the hub)
      p.y = num(m.y, -20, 3000, p.y);   // (stage 10 stands 1,350 up, and a big jump goes well over it)
      p.z = num(m.z, WORLD.alleyEnd - 1500, WORLD.southZ + 50, p.z);
      p.ry = num(m.ry, -100, 100, p.ry);
      if (ANIMS.has(m.anim)) p.anim = m.anim;
    });

    // picked up / put down an egg ('' when not carrying)
    on('carry', (client, m = {}) => {
      const p = this.state.players.get(client.sessionId);
      if (!p) return;
      const kind = typeof m.tier === 'string' ? m.tier.slice(0, 32) : '';
      const prof = getProfile(client.auth.userId);
      // (n: how many they carry now, one on top of another)
      const n = kind ? Math.max(1, Math.min(10, m.n | 0)) : 0, before = p.carryN || 0;
      p.carryN = n;
      if (n > before && prof) {
        prof.eggsStolen = (prof.eggsStolen || 0) + 1;
        reportAdd('eggs_stolen', client.auth.userId, 1);
        markDirty(prof);
      }
      p.carrying = kind;
    });

    // the player's progress (cash, speed, a hatch): saved to their profile, shown to the others
    on('progress', (client, m = {}) => {
      const p = this.state.players.get(client.sessionId);
      if (!p) return;
      const prof = getProfile(client.auth.userId);
      if (!prof) return;
      if (Number.isFinite(m.cash)) prof.cash = p.cash = num(m.cash, 0, MAX_CASH);
      if (Number.isFinite(m.speed)) prof.speed = p.speed = num(m.speed, 0, MAX_SPEED_STAT);
      if (Number.isFinite(m.perSec)) reportBest('cash_per_sec', client.auth.userId, num(m.perSec, 0, MAX_CASH));
      if (m.hatched) prof.eggsHatched = (prof.eggsHatched || 0) + 1;
      reportBest('top_speed', client.auth.userId, prof.speed);
      updateAchievements(prof, { perSec: Number.isFinite(m.perSec) ? num(m.perSec, 0, MAX_CASH) : null });
      checkBadges(client.auth.userId);
      markDirty(prof);
    });

    // the player's look (Boxity equipped ids), shown to everyone
    on('avatar', (client, m = {}) => {
      const p = this.state.players.get(client.sessionId);
      if (!p || typeof m !== 'object') return;
      const eq = {};
      for (const k of EQUIP_FIELDS) if (m[k] != null) eq[k] = String(m[k]).slice(0, k === 'outfitKey' ? 600 : 40);
      const props = {};
      if (m.props && typeof m.props === 'object') for (const [k, [lo, hi]] of Object.entries(PROPORTIONS)) if (Number.isFinite(m.props[k])) props[k] = Math.round(num(m.props[k], lo, hi) * 1000) / 1000;
      if (Object.keys(props).length) eq.props = props;
      if (m.dog === true) eq.dog = 1;   // (their little dog is out)
      const json = JSON.stringify(eq);
      if (json !== p.avatar) p.avatar = json;
      if (typeof m.trail === 'string') p.trail = m.trail.slice(0, 20);
    });

    // a Boxity emote the player started: played on their character on everyone else's screen
    // (ids only; Boxity only sends emotes the player owns)
    on('emote', (client, m = {}) => {
      const id = typeof m?.id === 'string' ? m.id : '';
      if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) return;
      this.broadcast('emote', { sid: client.sessionId, id }, { except: client });
    });

    // what is in the player's plot (their frame's level, treadmill, characters and eggs) and their
    // profile picture, so everyone sees each other's plots and profile boards
    //   { lv, tm, crew: [[tierId, outfit, heroId, spot]], pods: [[tierId, secondsLeft, totalSeconds, spot]], ps, pfp }
    on('plot', (client, m) => {
      const p = this.state.players.get(client.sessionId);
      if (!p || !m || typeof m !== 'object') return;
      const id = (t) => (typeof t === 'string' ? t.slice(0, 40) : '');
      const n = (v, hi) => num(v, 0, hi, 0);
      const spot = (v) => (Number.isInteger(v) && v >= 0 && v < 200 ? v : -1);
      const info = {
        lv: Math.round(n(m.lv, 10)),
        sk: typeof m.sk === 'string' ? m.sk.slice(0, 20) : '',   // (their base skin)
        tj: Math.round(n(m.tj, 50)),   // (their trampoline's level, and their treadmill's)
        tm: Math.round(n(m.tm, 50)),
        ps: n(m.ps, MAX_CASH),
        // (the last number: the spot it stands on in the frame, -1 when not known)
        crew: (Array.isArray(m.crew) ? m.crew : []).slice(0, 80).map((c) => [id(c?.[0]), Math.round(n(c?.[1], 20)), typeof c?.[2] === 'string' && /^[A-Za-z .'-]{1,24}$/.test(c[2]) ? c[2] : '', spot(c?.[3])]),
        pods: (Array.isArray(m.pods) ? m.pods : []).slice(0, 80).map((e) => [id(e?.[0]), Math.round(n(e?.[1], 1e6)), Math.round(n(e?.[2], 1e6)), spot(e?.[3])]),
      };
      const json = JSON.stringify(info);
      if (json !== p.plotInfo) p.plotInfo = json;
      // (only a Bloxity picture: no other address is passed on to the other players' browsers)
      if (typeof m.pfp === 'string') {
        let ok = '';
        try { const u = new URL(m.pfp); if (u.protocol === 'https:' && (u.hostname === 'bloxity.io' || u.hostname.endsWith('.bloxity.io')) && m.pfp.length <= 400) ok = m.pfp; } catch {}
        if (ok !== p.pfp) p.pfp = ok;
      }
    });

    // the player's whole progress (their frame, treadmill, characters, passes, rebirths, index...),
    // kept in their profile so it is all there next time
    on('save', (client, m) => {
      if (!m || typeof m !== 'object') return;
      const json = JSON.stringify(m);
      if (json.length > MAX_SAVE_BYTES) {
        console.warn(`[room ${this.roomId}] save of ${client.auth.userId} too big (${json.length} bytes): not kept`);
        return;
      }
      const prof = getProfile(client.auth.userId);
      if (!prof) return;
      prof.save = JSON.parse(json);
      if (Number.isFinite(m.cash)) prof.cash = num(m.cash, 0, MAX_CASH);
      if (Number.isFinite(m.speed)) prof.speed = num(m.speed, 0, MAX_SPEED_STAT);
      if (Number.isFinite(m.rebirths)) prof.rebirths = num(m.rebirths, 0, 1e6);
      updateAchievements(prof);
      checkBadges(client.auth.userId);
      markDirty(prof);
      settle(client.auth.userId);   // (a purchase now inside this save: written down and confirmed)
      const p = this.state.players.get(client.sessionId);
      if (p) { p.cash = prof.cash || 0; p.speed = prof.speed || 0; }
    });

    // a chat-free "hello": anyone can ask for the clock again (after a hiccup)
    on('clock', (client) => client.send('clock', { cycleStart: this.state.cycleStart, now: Date.now() }));
    // the leaderboards in the hub: the best saved players, refreshed every 30 s and sent to everyone in
    // the room (the live players' cash is added on each client)
    on('leaderboard', async (client) => { await freshTop(); client.send('leaderboard', boards()); });
    this.clock.setInterval(async () => {
      await freshTop(true);
      this.broadcast('leaderboard', boards());
    }, 30_000);
    // time played: counted here, for everyone connected (two tabs of one player count once)
    this.clock.setInterval(() => {
      for (const uid of new Set(this.clients.map((c) => c.auth?.userId))) {
        const prof = uid && getProfile(uid);
        if (!prof) continue;
        prof.playSeconds = (prof.playSeconds || 0) + PLAY_TICK_MS / 1000;
        markDirty(prof);
      }
    }, PLAY_TICK_MS);

    // a like for another player's base (at its board): one from each player, never for your own
    on('like', (client, m = {}) => {
      const me = client.auth?.userId, mine = getProfile(me);
      const target = [...this.state.players.values()].find((q) => q.plot === m?.plot);
      const theirs = target && target.userId !== me ? getProfile(target.userId) : null;
      if (!mine || !theirs) return;
      const liked = Array.isArray(mine.liked) ? mine.liked : (mine.liked = []);
      if (liked.includes(target.userId)) { client.send('liked', { ok: false, text: `You liked ${target.name}'s base already!` }); return; }
      liked.push(target.userId);
      if (liked.length > MAX_LIKED) liked.shift();
      theirs.likes = (theirs.likes || 0) + 1;
      markDirty(mine);
      markDirty(theirs);
      client.send('liked', { ok: true, text: `You liked ${target.name}'s base! 👍` });
      const them = this.clients.find((c) => c.auth?.userId === target.userId);
      them?.send('liked', { ok: true, text: `${this.state.players.get(client.sessionId)?.name || 'A player'} liked your base! 👍` });
    });

    // the client is ready for its welcome (its handlers are set): sent again on asking
    on('hello', (client) => { this.sendWelcome(client); });
    // the game has put the save back and can take purchases: whatever was bought and is not in it yet
    on('store:ready', (client) => { client.send('store', { on: storeIsOn() }); storeJoin(client.auth.userId, client); });
    // just bought something in the game: collected at once (at most once a second)
    on('store:collect', (client) => {
      const now = Date.now();
      if (now - (client.collectAt || 0) < 1000) return;
      client.collectAt = now;
      collect([client.auth.userId]);
    });
    // the page is closing (or loading again): the place is kept only for a moment
    on('bye', (client) => { client.bye = true; });
    // the signal check: answered at once with the number it came with (the client times the round trip)
    on('ping', (client, m = {}) => client.send('pong', { t: Number(m?.t) || 0 }));
  }

  // sign-in (Bloxity token) or a guest; the profile is loaded before the player is let in
  async onAuth(client, options = {}) {
    const auth = await authenticateClient(client, options);
    await initStore();                 // (ready long before almost always)
    await loadProfile(auth.userId, auth.displayName);
    if (!auth.guest) await carryGuestProgress(auth.userId, auth.carriedFrom, auth.localGuestId);
    return auth;
  }

  async onJoin(client, options, auth) {
    // the profile again (the copy onAuth read is not held by anything yet: another session of the
    // same player may have left meanwhile). From here on nothing is awaited: the plot is picked and
    // the profile held at once.
    const prof = await loadProfile(auth.userId, auth.displayName);
    // The same player joined again while their dropped seat still waits for them (their page loaded
    // again without its seat): they get that seat's plot, and the old seat goes. Never two of the
    // same player in a room from a reload, and never moved to another plot.
    let mine = this.lastPlot.get(auth.userId);
    const old = this.waiting.get(auth.userId);
    if (old) {
      this.waiting.delete(auth.userId);
      const op = this.state.players.get(old.sessionId);
      if (op) { mine = op.plot; this.state.players.delete(old.sessionId); }
      try { old.rec.reject(new Error('the player joined again')); } catch {}
    }
    // (or the plot they are playing on right now: their old room is gone, see the client's newSeat)
    if (!Number.isInteger(mine) || options?.group) mine = Number.isInteger(options?.plot) ? options.plot : mine;
    // (new in this room: the plot they had the last time they played, in whichever room that was)
    if (!Number.isInteger(mine)) mine = prof.plot;
    // their own plot from before if it is free, else the first free plot
    const taken = new Set([...this.state.players.values()].map((q) => q.plot));
    // (never one someone has already: two players on one plot would have their frames one inside
    // the other; with every plot taken the room is full)
    let plot = 0;
    if (Number.isInteger(mine) && mine >= 0 && mine < PLOT_COUNT && !taken.has(mine)) plot = mine;
    else while (taken.has(plot) && plot < PLOT_COUNT) plot++;
    if (plot >= PLOT_COUNT) throw new Error('room is full: no free plot');
    this.lastPlot.set(auth.userId, plot);
    holdProfile(auth.userId);
    // (their plot is the first one they got; a room where someone else has it does not change it)
    if (!Number.isInteger(prof.plot)) { prof.plot = plot; markDirty(prof); }
    badgesJoin(auth.userId);
    const p = new PlayerState();
    p.userId = auth.userId;
    p.name = String(auth.displayName || 'Player').slice(0, 24);
    p.plot = plot;
    p.x = START_POINT.x;   // everyone starts on the starting point in the hub
    p.z = START_POINT.z;
    p.cash = prof.cash || 0;
    p.speed = prof.speed || 0;
    this.state.players.set(client.sessionId, p);
    // (the welcome goes when the client says hello: its handlers are set by then)
    console.log(`[room ${this.roomId}] ${p.name} joined (plot ${plot}, ${this.clients.length}/${this.maxClients})`);
  }

  // what a player needs to start: their plot, the clock, and everything they had saved
  async sendWelcome(client) {
    // (never waits for the leaderboard: the last one read goes now, a fresher one right after)
    const stale = Date.now() - topAt >= 10_000;
    const p = this.state.players.get(client.sessionId);
    if (!p) return;
    const prof = getProfile(client.auth.userId);
    if (!prof) return;
    client.send('welcome', {
      plot: p.plot,
      cycleStart: this.state.cycleStart,
      now: Date.now(),
      profile: { cash: prof.cash || 0, speed: prof.speed || 0, eggsStolen: prof.eggsStolen || 0, eggsHatched: prof.eggsHatched || 0, passes: prof.passes || {} },
      save: prof.save || null,   // everything they had built up (see the 'save' message)
      top: boards(),   // the leaderboards
    });
    client.send('events', { knobs: knobValues(), events: liveEvents() });   // (Boxity events running now)
    if (stale) freshTop().then(() => { try { client.send('leaderboard', boards()); } catch {} }).catch(() => {});
  }

  async onLeave(client, consented) {
    this.trades.left(client.sessionId);
    storeLeave(client.auth?.userId, client);   // (back in the seat, the game says 'store:ready' again)
    // the connection dropped (not a real leave): their place is kept for a minute while their game
    // connects again by itself (Multiplayer.js), so they carry on where they were
    const uid = client.auth?.userId;
    if (!consented) {
      // (written now: if they come back on another server instead, it reads this copy)
      if (uid) saveProfileNow(uid);
      let rec = null;
      try {
        rec = this.allowReconnection(client, client.bye ? RELOAD_SECONDS : RECONNECT_SECONDS);
        if (uid) this.waiting.set(uid, { rec, sessionId: client.sessionId });
        await rec;
        if (uid && this.waiting.get(uid)?.rec === rec) this.waiting.delete(uid);
        const back = this.state.players.get(client.sessionId);
        if (back) console.log(`[room ${this.roomId}] ${back.name} reconnected`);
        return;
      } catch {
        // (did not come back in time, or joined again as a new seat: see onJoin)
        if (uid && this.waiting.get(uid)?.rec === rec) this.waiting.delete(uid);
      }
    }
    const p = this.state.players.get(client.sessionId);
    this.state.players.delete(client.sessionId);
    this.trades.gone(client.sessionId);
    if (p) console.log(`[room ${this.roomId}] ${p.name} left`);
    if (client.auth?.userId) {
      if (!this.clients.some((c) => c !== client && c.auth?.userId === client.auth.userId)) badgesLeave(client.auth.userId);
      await releaseProfile(client.auth.userId);
    }
    if (!this.clients.length) this.resetAutoDisposeTimeout(EMPTY_SECONDS);
  }

  onDispose() {
    this.offKnobs?.();
  }
}
