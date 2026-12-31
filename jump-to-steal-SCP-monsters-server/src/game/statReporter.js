// Reports per-player stats to the Boxity profile ("Only in this game").
// Values always come from server-owned profiles, never from client packets.

import { allProfiles } from './profiles.js';
import { BLOXITY, GAME_ID, REPORT_TOKEN, HOSTED } from '../env.js';

// what the game has now: boxes, superheroes, the pen and the trampoline (records from progress.js)
const DEFINITIONS = [
  { key: 'eggs_stolen', label: 'Boxes Stolen', type: 'number', sortOrder: 1 },
  { key: 'eggs_hatched', label: 'Boxes Opened', type: 'number', sortOrder: 2 },
  { key: 'speed', label: 'Best Speed', type: 'number', sortOrder: 3 },
  { key: 'best_jump', label: 'Best Jump', type: 'number', sortOrder: 4 },
  { key: 'rebirths', label: 'Rebirths', type: 'number', sortOrder: 5 },
  { key: 'pen_level', label: 'Pen Level', type: 'number', sortOrder: 6 },
  { key: 'trampoline', label: 'Trampoline Level', type: 'number', sortOrder: 7 },
  { key: 'most_in_pen', label: 'Most Characters in the Frame', type: 'number', sortOrder: 8 },
  { key: 'kinds_found', label: 'Different Boxes Opened', type: 'number', sortOrder: 9 },
  { key: 'best_cash_per_sec', label: 'Best Cash per Second', type: 'number', sortOrder: 10 },
  { key: 'heroes_found', label: 'Characters Collected', type: 'number', sortOrder: 11 },
];
const LIMIT = 1_000_000_000;

function valuesFor(p) {
  const a = p.achievements || {};
  const raw = {
    eggs_stolen: Math.max(p.eggsStolen || 0, a.boxesStolen || 0),
    eggs_hatched: Math.max(p.eggsHatched || 0, a.boxesOpened || 0),
    speed: Math.max(p.speed || 0, a.bestSpeed || 0),
    best_jump: a.bestJump || 0,
    rebirths: Math.max(p.rebirths || 0, a.rebirths || 0),
    pen_level: a.penLevel || 1,
    trampoline: a.trampolineLevel || 1,
    most_in_pen: a.mostInPen || 0,
    kinds_found: a.kindsFound || 0,
    best_cash_per_sec: a.bestCashPerSec || 0,
    heroes_found: a.heroesFound || 0,
  };
  return clean(raw);
}

function clean(raw) {
  const values = {};
  for (const [k, v] of Object.entries(raw)) {
    // (past the limit: the limit itself, or the richest players' records would vanish)
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) values[k] = Math.floor(Math.min(v, LIMIT));
  }
  return values;
}

async function flush() {
  if (!HOSTED) return;

  const players = allProfiles()
    .filter((p) => String(p.userId).startsWith('legion_'))
    .map((p) => ({ userId: String(p.userId).replace(/#m.*$/, ''), values: valuesFor(p) }))
    .filter((p) => Object.keys(p.values).length > 0);

  for (let i = 0; i < Math.max(players.length, 1); i += 200) {
    try {
      const res = await fetch(`${BLOXITY.apiUrl}/v1/games/${encodeURIComponent(GAME_ID)}/stats`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${REPORT_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ definitions: DEFINITIONS, players: players.slice(i, i + 200) }),
        signal: AbortSignal.timeout(8000),
      });
      console.log('[stats]', res.status, await res.text());
    } catch (err) {
      console.warn('[stats] report failed:', err.message);
    }
  }
}

export function installStatReporter() {
  if (!HOSTED) return { flush: async () => {} };
  const timer = setInterval(() => flush().catch(() => {}), 60_000);
  timer.unref();
  return { flush: () => flush().catch(() => {}) };
}
