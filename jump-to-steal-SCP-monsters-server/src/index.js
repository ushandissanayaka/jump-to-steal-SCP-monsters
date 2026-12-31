import 'dotenv/config';
import http from 'node:http';
import express from 'express';
import cors from 'cors';
import colyseus from 'colyseus';
import wsTransport from '@colyseus/ws-transport';

import { StartingPlaceRoom } from './rooms/StartingPlaceRoom.js';
import { legionWebhookRouter } from './webhooks/legionWebhook.js';
import { initStore, closeStore, storeName, refreshTop, topProfiles } from './game/profiles.js';
import { installStatReporter } from './game/statReporter.js';
import { installLeaderboardReporter } from './game/leaderboardReporter.js';
import { installRoomReporter } from './game/roomReporter.js';
import { installGameEvents } from './game/gameEvents.js';
import { installStore } from './game/store.js';
import { installBadges } from './game/badges.js';
import { ROOM_NAME } from './shared/gameData.js';

const { Server, matchMaker } = colyseus;
const { WebSocketTransport } = wsTransport;

const PORT = Number(process.env.PORT || 2567);

const app = express();
const origins = (process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
app.use(cors(origins.length ? { origin: origins } : {}));

// Must answer fast: Boxity hosting probes it. (saves: 'mongodb' = kept for good; 'files' = lost when
// this server stops; 'connecting' = the database is not reached yet)
app.get('/health', (_req, res) => res.json({ ok: true, saves: storeName() }));

app.get('/leaderboards', (_req, res) => {
  res.json({ cash: topProfiles('cash'), eggsStolen: topProfiles('eggsStolen') });
});

// Public room list for Boxity "Open Rooms" when hosted outside Boxity.
app.get('/rooms', async (_req, res) => {
  const rooms = await matchMaker.query({ name: ROOM_NAME });
  res.json({
    rooms: rooms.map((r) => ({
      id: r.roomId,
      region: process.env.REGION || 'local',
      type: r.private ? 'private' : 'public',
      players: r.clients,
      maxPlayers: r.maxClients,
      locked: r.locked,
    })),
    onlineServers: [],
  });
});

app.use('/webhooks', legionWebhookRouter());

const server = http.createServer(app);
// (a short network hiccup, a phone switching networks, is not a drop: 4 pings, 5 s apart, may be missed)
// maxPayload: the biggest message a player may send. Colyseus allows only 4 KB unless told, and a
// player's whole saved progress (the 'save' message) grows past that as they play: the server then
// cut their connection on every save, again and again ("Reconnecting" all the time).
const gameServer = new Server({ transport: new WebSocketTransport({ server, pingInterval: 5000, pingMaxRetries: 4, maxPayload: 256 * 1024 }) });
// a new player goes first to a room where somebody plays ALONE, then to one with only TWO, then into the
// FULLEST room that still has a free plot (rank: see StartingPlaceRoom.onCreate). So as few rooms as
// possible have one or two players, rooms fill up to 7,
// and a new room opens only when every room is full. Nobody already playing is ever moved.
// (group: only players whose room is gone, after an update or a restart, send it: everyone of one room
// comes back into one new room, each on their own plot. New players send none and may join any room)
gameServer.define(ROOM_NAME, StartingPlaceRoom).filterBy(['group']).sortBy({ rank: -1 });

const stats = installStatReporter();
const leaderboards = installLeaderboardReporter();
const gameEvents = installGameEvents();   // Boxity events: declare the knobs, follow their live values
const gemStore = installStore();          // Gems purchases: the Game Store (and the older webhook)
const badges = installBadges();           // Boxity Game Ribbons: the achievements on players' profiles

// Listen straight away, so Boxity's health probe gets its answer at once (a pod that is slow to
// answer is never given players: "No capacity"). The save store (MongoDB on Boxity hosting) connects
// meanwhile; a player joining before it is ready waits for it (StartingPlaceRoom.onAuth).
let rooms = null;
gameServer.listen(PORT).then(() => {
  console.log(`[server] Jump to Steal SCP Monsters listening on :${PORT} (room "${ROOM_NAME}")`);
  rooms = installRoomReporter(); // Boxity "Open Rooms" (after listen)
});
initStore().then(() => refreshTop()).catch((err) => console.error('[server] save store failed:', err?.message || err));

async function shutdown() {
  console.log('[server] shutting down');
  rooms?.stop();
  gameEvents.stop();
  gemStore.stop();
  await gameServer.gracefullyShutdown(false).catch(() => {}); // players leave -> their saves are written
  await closeStore();
  await stats.flush();
  await leaderboards.flush();
  await badges.flush();
  badges.stop();
  process.exit(0);
}
// One bad message or a hiccup in a background job must never take the whole server down (every
// player on it would be thrown out): it is written to the log and the server carries on.
process.on('unhandledRejection', (err) => console.error('[server] unhandled rejection:', err?.stack || err));
process.on('uncaughtException', (err) => console.error('[server] uncaught exception:', err?.stack || err));
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
