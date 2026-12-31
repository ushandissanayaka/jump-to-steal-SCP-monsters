// Boxity events (Double Cash weekends, faster running, higher jumps...): Boxity runs them on the game by
// itself. The server declares its knobs (what an event may change, each with a safe range) when it
// starts, asks for the live values (every pollSeconds, at least 15 s), and sends them to every player,
// whose game applies them (see the client's Game.applyEventKnobs). The game draws no event UI: Boxity does.
//   POST {BLOXITY_API_URL}/v1/game-events/hosted/{BLOXITY_GAME_ID}/declare  { gameSlug, knobs } -> { active, rejected }
//   GET  {BLOXITY_API_URL}/v1/game-events/hosted/{BLOXITY_GAME_ID}/active?gameSlug=...
//        -> { version, knobs: { key: value }, events: [{ id, name, emoji, endsAt }], pollSeconds }
// Without BLOXITY_REPORT_TOKEN / BLOXITY_GAME_ID (local dev) every knob stays at its default.
//
// The cash and Jump a player earns are counted in their own game (the server keeps their saves), so the
// game multiplies its earnings by coinsMultiplier / jumpMultiplier. Anything the server itself gives goes
// through reward() below; Gems purchases are never multiplied.

import { BLOXITY, GAME_ID, GAME_SLUG, REPORT_TOKEN as TOKEN, HOSTED as ENABLED } from '../env.js';

const API = BLOXITY.apiUrl;

// Knob keys are permanent. Every knob: a label, a plain-words describe (Boxity plans events from it),
// tags (what it changes and who), its type and safe range, and its default.
export const KNOBS = [
  {
    key: 'coinsMultiplier', label: 'Cash Multiplier', type: 'multiplier', role: 'coins', min: 1, max: 3, step: 0.5, default: 1, visible: true,
    describe: 'Multiplies all the cash players earn from the characters in their frame (e.g. Double Cash weekend).',
    tags: { effect: 'reward', audience: 'group' },
  },
  {
    key: 'jumpMultiplier', label: 'Jump Training Multiplier', type: 'multiplier', role: 'xp', min: 1, max: 3, step: 0.5, default: 1, visible: true,
    describe: 'Multiplies the Jump players gain from every bounce on their trampoline and treadmill.',
    tags: { effect: 'reward', audience: 'group' },
  },
  {
    key: 'moveSpeed', label: 'Run Speed', type: 'number', min: 0.8, max: 1.5, step: 0.1, default: 1, visible: true,
    describe: 'How fast every player runs (1 = normal).',
    tags: { effect: 'rules', audience: 'group' },
  },
  {
    key: 'jumpPower', label: 'Jump Height', type: 'number', min: 0.8, max: 1.5, step: 0.1, default: 1, visible: true,
    describe: 'How high every player jumps (1 = normal).',
    tags: { effect: 'rules', audience: 'group' },
  },
];
const DEFAULTS = Object.fromEntries(KNOBS.map((k) => [k.key, k.default]));
const RANGE = Object.fromEntries(KNOBS.map((k) => [k.key, [k.min, k.max]]));

let values = { ...DEFAULTS };
let events = [];
let version = null;
const listeners = new Set();

// a knob's live value (always inside its declared range)
export function knob(key) {
  const v = Number(values[key]);
  const r = RANGE[key];
  if (!r || !Number.isFinite(v)) return DEFAULTS[key] ?? 1;
  return Math.min(r[1], Math.max(r[0], v));
}
export const knobValues = () => Object.fromEntries(KNOBS.map((k) => [k.key, knob(k.key)]));
export const liveEvents = () => events.map((e) => ({ id: String(e.id || ''), name: String(e.name || ''), emoji: String(e.emoji || ''), endsAt: e.endsAt || null }));
export function onKnobsChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

// Gives a reward earned in play: adds max(base, round(base x <field>Multiplier)) to target[field] and
// returns what it added.
export function reward(target, field, base) {
  const add = Math.max(base, Math.round(base * (knob(`${field}Multiplier`) || 1)));
  target[field] = (Number(target[field]) || 0) + add;
  return add;
}

const headers = () => ({ Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' });

async function declare() {
  const res = await fetch(`${API}/v1/game-events/hosted/${encodeURIComponent(GAME_ID)}/declare`, {
    method: 'POST', headers: headers(), body: JSON.stringify({ gameSlug: GAME_SLUG, knobs: KNOBS }), signal: AbortSignal.timeout(10_000),
  });
  if (res.status === 401 || res.status === 403) return 'stop';
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json().catch(() => ({}));
  if (Array.isArray(data.rejected) ? data.rejected.length : data.rejected) console.warn('[events] knobs rejected:', JSON.stringify(data.rejected));
  console.info('[events] knobs declared');
  return 'ok';
}

async function poll() {
  const res = await fetch(`${API}/v1/game-events/hosted/${encodeURIComponent(GAME_ID)}/active?gameSlug=${encodeURIComponent(GAME_SLUG)}`, {
    headers: headers(), signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const next = { ...DEFAULTS, ...(data?.knobs && typeof data.knobs === 'object' ? data.knobs : {}) };
  const nextEvents = Array.isArray(data?.events) ? data.events : [];
  const changed = JSON.stringify(next) !== JSON.stringify(values) || JSON.stringify(nextEvents) !== JSON.stringify(events) || data?.version !== version;
  values = next;
  events = nextEvents;
  version = data?.version ?? version;
  if (changed) for (const fn of listeners) { try { fn(knobValues(), liveEvents()); } catch (e) { console.error(e); } }
  return Math.max(15, Number(data?.pollSeconds) || 60);
}

export function installGameEvents() {
  if (!ENABLED) return { stop() {} };
  let stopped = false, timer = null;
  const later = (fn, s) => { if (!stopped) timer = setTimeout(fn, s * 1000); };
  // declare (again every 30 s until it works; never again after a 401 / 403), then poll for ever
  const start = async () => {
    try {
      if ((await declare()) === 'stop') { console.warn('[events] declare refused (401/403): events off'); return; }
      loop();
    } catch (err) {
      console.warn('[events] declare failed, will retry:', err.message);
      later(start, 30);
    }
  };
  // (a failed poll keeps the last good values)
  const loop = async () => {
    let next = 60;
    try { next = await poll(); } catch (err) { console.warn('[events] poll failed:', err.message); }
    later(loop, next);
  };
  start();
  return { stop() { stopped = true; clearTimeout(timer); } };
}
