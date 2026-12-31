// Connects to the Colyseus room.
// Hosted on Boxity: ALWAYS resolve through the matchmaker (Legion.SDK.net.resolveEndpoint) and build
// a NEW Client from every resolve. Never open a socket to <id>.host.bloxity.io.
// Self-hosted / local: VITE_SERVER_URL.

import { Client } from 'colyseus.js';
import { bloxity } from '../bloxity/bloxity.js';
import { boxityEnv } from '../bloxity/boxityEnv.js';
import { ROOM_NAME, PLOT_COUNT } from '../shared/gameData.js';

// the game's hosting id on Bloxity (the same as its game id: see .github/workflows/deploy.yml)
const HOSTING_ID = import.meta.env.VITE_BLOXITY_HOSTING_ID || 'jump-to-steal-scp-monsters';
const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'ws://localhost:2567';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// The built game (on Bloxity) goes through Boxity's matchmaker; the dev server (npm run dev) plays
// against the local server (VITE_SERVER_URL, ws://localhost:2567).
export const isHosted = () => !import.meta.env.DEV && !!HOSTING_ID && bloxity.available;

async function endpoint() {
  if (isHosted()) return bloxity.resolveEndpoint(HOSTING_ID);
  return SERVER_URL;
}
// a client pinned to one server, remembering its address (to come back to the same room later)
function clientAt(url) {
  const client = new Client(url);
  client.address = url;
  return client;
}

// The server a room is on, and the room's own id there: hosted, the room's pod is looked up first
// (a bare joinById / reconnect can land on another pod)
async function roomServer(roomId) {
  if (!isHosted()) return { client: clientAt(SERVER_URL), id: roomId };
  // (the room this tab was in: its server's address is known, private rooms are on no list)
  const last = lastSeat();
  if (last?.roomId === roomId && last.address?.startsWith(boxityEnv().playUrl.replace(/^http/, 'ws'))) return { client: clientAt(last.address), id: roomId };
  const res = await fetch(`${boxityEnv().playUrl}/v1/dir/${HOSTING_ID}/list`);
  const data = await res.json();
  const list = Array.isArray(data) ? data : data.rooms || [];
  const hit = list.find((r) => [r.colyseusRoomId, r.relayRoomId, r.roomId, r.id, r.code].includes(roomId));
  if (!hit?.joinUrl) throw new Error('room not found');
  return { client: clientAt(hit.joinUrl), id: hit.colyseusRoomId || roomId };
}

// Every open room of the game on every server: [{ id, clients, max, locked, private, joinUrl }]
// (hosted: Boxity's room directory, which every pod reports to; local: the server's /rooms)
export async function listRooms() {
  if (isHosted()) {
    const res = await fetch(`${boxityEnv().playUrl}/v1/dir/${HOSTING_ID}/list`, { signal: AbortSignal.timeout(4000) });
    const data = await res.json();
    const list = Array.isArray(data) ? data : data.rooms || [];
    return list.map((r) => ({
      id: r.colyseusRoomId || r.roomId || r.id,
      clients: Number(r.clients ?? r.players ?? 0),
      max: Number(r.maxClients ?? r.maxPlayers ?? PLOT_COUNT),
      locked: !!r.locked,
      private: !!r.private || r.type === 'private',
      joinUrl: r.joinUrl,
    })).filter((r) => r.id && r.joinUrl);
  }
  const res = await fetch(`${SERVER_URL.replace(/^ws/, 'http')}/rooms`, { signal: AbortSignal.timeout(3000) });
  const data = await res.json();
  return (data.rooms || []).map((r) => ({ id: r.id, clients: Number(r.players) || 0, max: Number(r.maxPlayers) || PLOT_COUNT, locked: !!r.locked, private: r.type === 'private' }));
}

// the rooms a player can walk into (public, a free plot, somebody already playing): one player first,
// then two, then the fullest (the same order as the server's: see its index.js)
const rank = (r) => (r.clients === 1 || r.clients === 2 ? r.max + 3 - r.clients : r.clients);
export function roomsWithSpace(rooms, except = null) {
  return rooms
    .filter((r) => r.id !== except && !r.locked && !r.private && r.clients > 0 && r.clients < r.max)
    .sort((a, b) => rank(b) - rank(a));
}

// A join that may never answer (a server that has just stopped): given up after ms, and left again if
// it gets through after all (never two seats)
async function joinWithin(joining, ms) {
  let late = false, timer;
  const giveUp = new Promise((_, reject) => { timer = setTimeout(() => { late = true; reject(new Error('the server does not answer')); }, ms); });
  joining.then((r) => { if (late) r.leave(true); }, () => {});
  try { return await Promise.race([joining, giveUp]); } finally { clearTimeout(timer); }
}

// Into the fullest room, on any server, that still has room for one more (null: there is none).
// Only on a local server: on Boxity the matchmaker decides (see joinHosted).
const OTHER_ROOM_MS = 5000;
async function joinFullest(options) {
  let rooms;
  try { rooms = roomsWithSpace(await listRooms()); } catch { return null; }
  for (const r of rooms.slice(0, 3)) {
    try {
      const client = clientAt(r.joinUrl || SERVER_URL);
      return withClient(await joinWithin(client.joinById(r.id, options), OTHER_ROOM_MS), client);
    } catch {
      // full by now, or gone: the next one
    }
  }
  return null;
}

// On Boxity: always the server the matchmaker sends us to, and its fullest open room (or a new one). It
// decides who plays together: a party, or friends invited on CrazyGames ("Play with friends"), get a room of their
// own there, so no other room is ever picked here (Boxity stops offering a game that does).
async function joinHosted(options) {
  const client = clientAt(await endpoint());
  return withClient(await client.joinOrCreate(ROOM_NAME, options), client);
}

// ?roomId= from Boxity's "Join" button or a friend invite.
async function joinRequestedRoom(roomId, options) {
  const { client, id } = await roomServer(roomId);
  return withClient(await client.joinById(id, options), client);
}

// ---- the player's seat, kept in this tab (sessionStorage) while they play
// If the page is loaded again (a reload, the phone's browser reopening the tab, the game starting
// again after a hiccup) the player goes straight back into the SAME seat: the same room, the same
// plot, as the same player. Later than the server keeps the seat, the same room is joined again.
const SEAT_KEY = 'jsh_seat';
let partyId = null;   // the Boxity party launch this page was started with (null: none)
export const SEAT_KEEP_MS = 170_000;   // (the server keeps a dropped seat for up to 60 s; after that the same room is tried)
export function rememberSeat(room, user) {
  try {
    if (!room?.reconnectionToken) return;
    sessionStorage.setItem(SEAT_KEY, JSON.stringify({ token: room.reconnectionToken, roomId: room.roomId, address: room.client?.address, party: partyId, user, at: Date.now() }));
  } catch {}
}
export function touchSeat() {
  try { const s = JSON.parse(sessionStorage.getItem(SEAT_KEY)); if (s) { s.at = Date.now(); sessionStorage.setItem(SEAT_KEY, JSON.stringify(s)); } } catch {}
}
// keepRoom: the seat cannot be taken back, but the room is still the one to try first
export function forgetSeat(keepRoom = false) {
  try {
    const last = keepRoom ? lastSeat() : null;
    if (last) sessionStorage.setItem(SEAT_KEY, JSON.stringify({ roomId: last.roomId, address: last.address, party: last.party, at: last.at }));
    else sessionStorage.removeItem(SEAT_KEY);
  } catch {}
}
// (only while it is fresh: a game started again later goes where the matchmaker says)
function lastSeat() {
  try {
    const s = JSON.parse(sessionStorage.getItem(SEAT_KEY));
    return s?.roomId && Date.now() - (s.at || 0) < SEAT_KEEP_MS ? s : null;
  } catch { return null; }
}
export const lastRoomId = () => lastSeat()?.roomId || null;
async function backIntoSeat(user) {
  let seat = null;
  try { seat = JSON.parse(sessionStorage.getItem(SEAT_KEY)); } catch {}
  if (!seat?.token || !seat.roomId) return null;
  if (seat.user !== user || Date.now() - (seat.at || 0) > SEAT_KEEP_MS) { forgetSeat(true); return null; }
  try {
    const { client } = await roomServer(seat.roomId);
    const room = withClient(await client.reconnect(seat.token), client);
    console.info('[net] back in the same seat after the page loaded again');
    return room;
  } catch (err) {
    console.warn('[net] the old seat is gone, joining the same room again', err?.message || err);
    forgetSeat(true);
    return null;
  }
}

const withClient = (room, client) => { room.client = client; return room; };

// Back into the same room after the connection dropped (the server keeps the player's place for a
// minute): the same room object state, the same plot. Throws if the room is gone.
export async function reconnect(room) {
  const token = room?.reconnectionToken;
  if (!token || !room.client) throw new Error('cannot reconnect');
  return withClient(await room.client.reconnect(token), room.client);
}

// user: who is playing (their id, or 'guest'): a seat is only taken back by the same player
export async function connect(options, { maxWaitMs, onWait, user = 'guest' } = {}) {
  const wait = maxWaitMs ?? (isHosted() ? 75_000 : 8_000);
  const t0 = Date.now();
  // started as a NEW Boxity party: the matchmaker seats all of them together, so this tab's seat from
  // before must not pull one of them away (the same party's page loaded again keeps its seat)
  const party = isHosted() ? bloxity.partyLaunch().then((l) => { partyId = l?.launchId || null; }) : null;
  if (party && lastSeat()) {
    await party;
    if (partyId && lastSeat()?.party !== partyId) forgetSeat();
  }
  // the page was loaded again while playing: back into the same seat (same room, same plot)
  const seat = await backIntoSeat(user);
  if (seat) return seat;
  // else the room asked for (an invite, Boxity's Join), or the room this tab was last in
  const roomId = new URLSearchParams(location.search).get('roomId') || lastRoomId();
  if (roomId) {
    try {
      return await joinRequestedRoom(roomId, options);
    } catch (err) {
      console.warn('[net] requested room unavailable, falling back to matchmaking', err?.message);
      try { const u = new URL(location.href); u.searchParams.delete('roomId'); history.replaceState(null, '', u); } catch {}
    }
  }
  if (!isHosted()) {
    const busy = await joinFullest(options);
    if (busy) return busy;
  }
  const deadline = Date.now() + wait;
  let delay = 600;
  for (;;) {
    try {
      if (isHosted()) { await party; return await joinHosted(options); }
      const client = clientAt(await endpoint());
      return withClient(await client.joinOrCreate(ROOM_NAME, options), client);
    } catch (err) {
      if (Date.now() + delay > deadline) throw err;
      console.warn(`[net] connect failed (${err?.message || err}), retrying in ${delay}ms`);
      onWait?.(Math.round((Date.now() - t0) / 1000));
      await sleep(delay);
      delay = Math.min(delay * 1.6, 5000);
    }
  }
}

// A new seat while the game keeps running (the old one is gone: the server was updated or restarted).
// The page is never loaded again for it. options.plot asks for the plot the player already has, and
// options.group (the room they were in) brings everyone of that room back together in one new room.
// First the old room itself, if it is still there; then the matchmaker. fresh: a room of its own
// (somebody else has our plot in the room we were given).
const ROOM_TRY_MS = 8000;
export async function rejoin(options, { fresh = false } = {}) {
  const last = fresh ? null : lastRoomId();
  if (last) {
    try {
      return await joinWithin(joinRequestedRoom(last, options), ROOM_TRY_MS);
    } catch {
      forgetSeat();
    }
  }
  const client = clientAt(await endpoint());
  return withClient(await (fresh ? client.create(ROOM_NAME, options) : client.joinOrCreate(ROOM_NAME, options)), client);
}

// ---- where the player stands, kept in this tab: a page loaded again puts them back on that spot
const SPOT_KEY = 'jsh_spot';
export function rememberSpot(spot) { try { sessionStorage.setItem(SPOT_KEY, JSON.stringify({ ...spot, at: Date.now() })); } catch {} }
export function lastSpot(user, plot) {
  try {
    const s = JSON.parse(sessionStorage.getItem(SPOT_KEY));
    const ok = s && s.user === user && s.plot === plot && Date.now() - s.at < SEAT_KEEP_MS && [s.x, s.y, s.z, s.ry].every(Number.isFinite);
    return ok ? s : null;
  } catch { return null; }
}

// Loads the game again (a start that failed, signing in or out, a room the player chose to move to). With a roomId the
// player goes back into the same room, so friends are still there; connect() falls back to any room
// if it is gone. A failed start waits longer each time it is retried, so a server that is down does
// not get flooded.
const RETRY_KEY = 'cse_retries';
export function reloadGame(roomId) {
  const url = new URL(location.href);
  if (roomId) url.searchParams.set('roomId', roomId);
  location.replace(url.toString());
}
export function retryDelayMs() {
  let n = 0;
  try { n = Number(sessionStorage.getItem(RETRY_KEY)) || 0; sessionStorage.setItem(RETRY_KEY, String(n + 1)); } catch {}
  return Math.min(30_000, 4000 * 2 ** n);
}
export function startedFine() {
  try { sessionStorage.removeItem(RETRY_KEY); } catch {}
}
