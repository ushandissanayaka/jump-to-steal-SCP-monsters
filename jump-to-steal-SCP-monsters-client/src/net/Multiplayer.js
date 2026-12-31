// The game's room on the server: joining it (Boxity's matchmaker when hosted, the local server in
// development), the welcome (this player's plot, the shared day / night clock, their saved progress),
// and the other players in the room.
//
// Rooms hold 7 players (one per plot). When a room is full the matchmaker opens a new one (and
// Boxity opens more servers as players come), so any number of players can play.
//
// Everything the others need is sent from here a few times a second: where you are, the egg you
// carry, your look and trail; your progress is saved to your profile on the server every few
// seconds and when you leave. Guardians, eggs on the track, stealing and the ground shaking stay on
// each player's own screen.
//
// A dropped connection does not stop the game: it carries on, and the room is joined again in the
// background (the server keeps your place for a minute), so the page is never loaded again for it.
// When the room is gone for good (the server was updated or restarted) a new seat is taken the same
// way, in the background: the same plot, together with the others of the old room. The player keeps
// playing where they stand all the while; no loading page, no other place.

import { connect, reconnect, rejoin, rememberSeat, touchSeat, forgetSeat } from './connection.js';
import { bloxity } from '../bloxity/bloxity.js';

const WELCOME_WAIT_MS = 25_000;
const HELLO_AGAIN_MS = 3000;        // (no welcome yet: asked for again, on the same connection)
const SHORT_MS = 10_000;            // a connection that lasted less than this counts as thrown out again
const RECONNECT_FOR_MS = 170_000;   // (the server keeps the place for 60 s, then says it is gone)
const SERVER_GONE_MS = 25_000;
const SERVER_CLOSED = 4000;         // Colyseus: the server closed the room itself (it is stopping)
// Colyseus: 4210-4214 are the matchmaker's 'no such room / the seat has expired'
const seatGone = (err) => err?.code >= 4210 && err?.code <= 4214;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class Multiplayer {
  constructor() {
    this.room = null;
    this.welcome = null;
    this.sendT = 0;
    this.reconnecting = false;
    this.storeOn = false;   // the server sells through Boxity's Game Store (see GemStore.js)
  }

  get online() { return !!this.room; }
  get sessionId() { return this.room?.sessionId; }

  // joins a room and waits for the welcome; maxWaitMs: how long to keep trying to connect
  async join({ maxWaitMs, onWait } = {}) {
    const options = this.options = {
      token: bloxity.token(),                 // the server checks it with Boxity (never trusts ids we send)
      guestKey: bloxity.guestKey(),
      guestName: bloxity.displayName(),
    };
    this.user = bloxity.userId() || 'guest';
    const room = await connect(options, { maxWaitMs, onWait, user: this.user });
    // (the seat is kept fresh in this tab while playing, so a reload goes back into it)
    clearInterval(this.seatTimer);
    this.seatTimer = setInterval(() => { if (this.room) touchSeat(); }, 5000);
    const welcome = new Promise((resolve, reject) => {
      const t = setTimeout(() => { clearInterval(ask); reject(new Error('no welcome from the server')); }, WELCOME_WAIT_MS);
      const ask = setInterval(() => this.send('hello'), HELLO_AGAIN_MS);
      this.onWelcome = (w) => { clearTimeout(t); clearInterval(ask); this.welcome = w; resolve(w); };
    });
    this.bind(room);
    bloxity.updateRoom(room.roomId);           // friends can join this room
    welcome.then((w) => { this.plot = w.plot; this.cycleStart = w.cycleStart; }, () => {});
    return welcome;
  }

  // listens to a room (the first one, or the same room again after a reconnect)
  bind(room) {
    this.room = room;
    this.boundAt = Date.now();
    rememberSeat(room, this.user || bloxity.userId() || 'guest');
    this.sessionIdKept = room.sessionId;
    room.onMessage('welcome', (w) => { if (this.onWelcome) { this.onWelcome(w); this.onWelcome = null; } });
    room.onMessage('clock', (c) => this.onClock?.(c));
    room.onMessage('leaderboard', (l) => { this.top = l; this.onLeaderboard?.(l); });
    room.onMessage('liked', (m) => this.onLiked?.(m || {}));   // what came of a like you gave
    room.onMessage('emote', (m) => this.onEmote?.(m));   // another player's Boxity emote
    room.onMessage('pong', (m) => this.onPong?.(m));     // the answer to our signal check (see Game.sendPing)
    // Boxity events (Double Cash, faster running...): the live knob values, kept for whoever asks later
    room.onMessage('events', (m) => { this.knobs = m?.knobs || {}; this.liveEvents = m?.events || []; this.onEvents?.(this.knobs, this.liveEvents); });
    room.onMessage('trade', (m) => this.onTrade?.(m?.type, m));   // trading (see ShopExtras.js)
    room.onMessage('store', (m) => { this.storeOn = !!m?.on; });
    room.onMessage('grant', (m) => this.onGrant?.(m || {}));          // something bought with Gems
    room.onMessage('owned', (m) => this.onOwned?.(m?.skus || []));    // the passes the account owns
    room.onMessage('*', () => {});            // (any other message: ignored, never a warning)
    room.onLeave((code) => this.dropped(room, code));
    room.send('hello');                        // (our handlers are ready: the welcome may come again)
  }

  // the connection to the room closed. Unless we left ourselves it is a dropped connection, and the
  // same room is joined again in the background; if the room is gone, a new seat is taken
  async dropped(room, code) {
    if (room !== this.room || this.leaving) return;
    this.room = null;
    this.reconnecting = true;
    this.onReconnecting?.(true);
    const until = Date.now() + RECONNECT_FOR_MS;
    let wait = 500, failing = 0;   // (failing: since when it fails with the page open and online)
    // thrown out again right after joining, more than once: longer and longer pauses (never a storm of joins)
    this.shorts = Date.now() - this.boundAt < SHORT_MS ? (this.shorts || 0) + 1 : 0;
    if (this.shorts > 1) await sleep(Math.min(30_000, 1000 * 2 ** (this.shorts - 1)));
    while (!this.leaving && code !== SERVER_CLOSED && Date.now() < until) {
      try {
        const back = await reconnect(room);   // (the same seat, on the same server)
        if (this.leaving) { try { back.leave(true); } catch {} return; }
        this.bind(back);
        this.reconnecting = false;
        this.onReconnecting?.(false);
        this.onReconnected?.();
        return;
      } catch (err) {
        // the server answers that the room or the seat is gone, or it cannot be reached at all for a
        // minute while we are online (its pod stopped): no use waiting, a new room is found
        if (seatGone(err)) break;
        const usable = navigator.onLine !== false && document.visibilityState === 'visible';
        failing = usable ? failing || Date.now() : 0;
        if (failing && Date.now() - failing > SERVER_GONE_MS) break;
        console.warn(`[net] reconnecting (${err?.message || err}), again in ${wait} ms`);
        await sleep(wait);
        wait = Math.min(wait * 1.6, 5000);
      }
    }
    await this.newSeat(room.roomId);
  }

  // The old room is gone: a seat in another one, tried until there is one (the game goes on meanwhile,
  // and the progress is kept in this browser: see Game.saveNow). Our own plot, always: everything we
  // built stands there. If someone has it in the room we get, a new room is opened instead.
  async newSeat(group) {
    let wait = 700, fresh = false;
    while (!this.leaving) {
      let room = null;
      try {
        // (only as the player we are: a sign-in that is being refreshed is waited for)
        if ((bloxity.userId() || 'guest') !== this.user) throw new Error('waiting for the sign-in');
        const options = this.options = { ...this.options, token: bloxity.token(), plot: this.plot, group, cycleStart: this.cycleStart };
        room = await rejoin(options, { fresh });
        const w = await this.welcomeOf(room);
        if (this.leaving) { try { room.leave(true); } catch {} return; }
        if (w.plot !== this.plot) { fresh = true; room.leave(true); continue; }
        this.cycleStart = w.cycleStart;
        this.bind(room);
        this.onClock?.(w);
        bloxity.updateRoom(room.roomId);
        this.reconnecting = false;
        this.onReconnecting?.(false);
        this.onReconnected?.();
        console.info('[net] the old room is gone: playing on in a new one, on the same plot');
        return;
      } catch (err) {
        try { room?.leave(true); } catch {}
        console.warn(`[net] looking for a room (${err?.message || err}), again in ${wait} ms`);
        await sleep(wait * (0.7 + Math.random() * 0.6));   // (not everyone at the same moment)
        wait = Math.min(wait * 1.6, 8000);
      }
    }
  }

  // the welcome of a room we are not in for good yet
  welcomeOf(room) {
    return new Promise((resolve, reject) => {
      const ask = setInterval(() => { try { room.send('hello'); } catch {} }, HELLO_AGAIN_MS);
      const t = setTimeout(() => { clearInterval(ask); reject(new Error('no welcome from the server')); }, WELCOME_WAIT_MS);
      room.onMessage('*', () => {});
      room.onMessage('welcome', (w) => { clearTimeout(t); clearInterval(ask); resolve(w); });
      room.onLeave(() => { clearTimeout(t); clearInterval(ask); reject(new Error('closed again')); });
      room.send('hello');
    });
  }

  // what we sent is piling up in the browser: the connection cannot keep up
  get jammed() { return (this.room?.connection?.transport?.ws?.bufferedAmount || 0) > 2048; }

  // the other players in the room: (sessionId, state) for each
  forEachOther(fn) {
    const players = this.room?.state?.players;
    if (!players) return;
    players.forEach((p, id) => { if (id !== this.room.sessionId) fn(id, p); });
  }

  send(type, msg) {
    try { this.room?.send(type, msg); } catch {}
  }

  // keepRoom: signing in or out while playing: the seat is given up, but the same room is joined again
  leave(keepRoom = false) {
    this.leaving = true;
    forgetSeat(keepRoom);   // (a real leave: nobody goes back into the seat)
    clearInterval(this.seatTimer);
    try { this.room?.leave(true); } catch {}
    this.room = null;
  }
}
