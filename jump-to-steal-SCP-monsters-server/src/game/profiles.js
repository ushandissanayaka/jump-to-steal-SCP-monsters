// Player profiles + Gems purchase grants.
//
// Two stores, same API:
//  - MongoDB when MONGODB_URI is set (Boxity hosting). Every pod reads and writes the same database,
//    so a player's save follows them to whichever pod they land on, survives redeploys, and a Gems
//    webhook received by one pod reaches the buyer on another.
//  - JSON files in DATA_DIR otherwise (local development, a single server).
//
// Online players' profiles are kept in memory (`cache`) and written back every few seconds while they
// change, and right away when the player leaves. Signed-in players ("legion_*") and signed-out
// browsers ("guest_*", keyed by their guestKey) are saved; "temp_*" players (no key) are not.

import fs from 'node:fs';
import path from 'node:path';
import { START_STATS } from '../shared/gameData.js';

const MONGODB_URI = process.env.MONGODB_URI || '';
const SAVE_EVERY_MS = 3000;
// on Boxity hosting (these are injected there): a save kept in the pod's files is lost when the pod stops
const HOSTED = !!(process.env.BLOXITY_REPORT_TOKEN || process.env.BLOXITY_GAME_ID);

const cache = new Map();   // userId -> profile (players on this server)
const refs = new Map();    // userId -> sessions on this server using it
const releasing = new Set(); // userIds whose leave-save is being written (their cached copy is the newest)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let dirty = false;
let saveTimer = null;

// ---------------------------------------------------------------- stores

function fileStore() {
  const dir = path.resolve(process.env.DATA_DIR || './data');
  const profilesFile = path.join(dir, 'profiles.json');
  const grantsFile = path.join(dir, 'grants.json');
  fs.mkdirSync(dir, { recursive: true });
  const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return {}; } };
  const all = read(profilesFile);
  const grants = read(grantsFile);
  const write = () => {
    try {
      fs.writeFileSync(profilesFile, JSON.stringify(all));
      fs.writeFileSync(grantsFile, JSON.stringify(grants));
    } catch (err) {
      console.error('[profiles] save failed:', err.message);
    }
  };
  return {
    name: 'files',
    async load(id) { return all[id] || null; },
    async save(list) { for (const p of list) all[p.userId] = p; write(); },
    async top(field, limit) {
      return Object.values(all).filter((p) => (p[field] || 0) > 0).sort((a, b) => b[field] - a[field]).slice(0, limit);
    },
    async addGrant(tx) {
      if (grants[tx.transactionId]) return false;
      grants[tx.transactionId] = tx;
      write();
      return true;
    },
    async pendingGrants(userIds) { return Object.values(grants).filter((g) => !g.applied && userIds.includes(g.userId)); },
    async claimGrant(id) {
      const g = grants[id];
      if (!g || g.applied) return false;
      g.applied = true;
      g.appliedAt = Date.now();
      write();
      return true;
    },
  };
}

async function mongoStore() {
  const { MongoClient } = await import('mongodb');
  const client = new MongoClient(MONGODB_URI, { maxPoolSize: 20, serverSelectionTimeoutMS: 10_000 });
  try {
    await client.connect();
  } catch (err) {
    client.close().catch(() => {});
    throw err;
  }
  const db = client.db(process.env.MONGODB_DB || undefined);
  const profiles = db.collection('profiles');
  const grants = db.collection('grants');
  await Promise.all([
    profiles.createIndex({ cash: -1 }),
    profiles.createIndex({ eggsStolen: -1 }),
    profiles.createIndex({ playSeconds: -1 }),
    profiles.createIndex({ likes: -1 }),
    grants.createIndex({ userId: 1, applied: 1 }),
  ]);
  const strip = (doc) => { if (!doc) return null; const { _id, ...p } = doc; return p; };
  return {
    name: 'mongodb',
    async load(id) { return strip(await profiles.findOne({ _id: id })); },
    // Never puts an older copy over a newer one: when a player moved to another pod (a reload, a
    // reconnect) while this pod still held their old session, the old copy written here on leave
    // must not wipe what they did since. (The upsert of a skipped copy hits the same _id: ignored.)
    async save(list) {
      if (!list.length) return;
      const ops = list.map((p) => ({
        replaceOne: {
          filter: { _id: p.userId, $or: [{ updatedAt: { $lte: p.updatedAt || 0 } }, { updatedAt: { $exists: false } }] },
          replacement: { _id: p.userId, ...p },
          upsert: true,
        },
      }));
      try {
        await profiles.bulkWrite(ops, { ordered: false });
      } catch (err) {
        const errs = Array.isArray(err?.writeErrors) ? err.writeErrors : err?.writeErrors ? [err.writeErrors] : [];
        const onlyStale = errs.length > 0 && errs.every((e) => (e?.code ?? e?.err?.code) === 11000);
        if (!onlyStale && err?.code !== 11000) throw err;
      }
    },
    async top(field, limit) {
      return (await profiles.find({ [field]: { $gt: 0 } }, { projection: { displayName: 1, [field]: 1 } }).sort({ [field]: -1 }).limit(limit).toArray());
    },
    async addGrant(tx) {
      try {
        await grants.insertOne({ _id: tx.transactionId, ...tx });
        return true;
      } catch (err) {
        if (err?.code === 11000) return false; // same transactionId again (webhook retry)
        throw err;
      }
    },
    async pendingGrants(userIds) { return grants.find({ userId: { $in: userIds }, applied: false }).toArray(); },
    // only one pod can win this, so a grant is never applied twice
    async claimGrant(id) {
      const r = await grants.updateOne({ _id: id, applied: false }, { $set: { applied: true, appliedAt: Date.now() } });
      return r.modifiedCount === 1;
    },
    close: () => client.close(),
  };
}

let store = null;

// Call once before the server starts taking players.
let storeReady = null;
export function initStore() {
  storeReady ??= openStore();   // (once, however many ask)
  return storeReady;
}
async function openStore() {
  if (MONGODB_URI) {
    // Keep trying: falling back to files here would keep every save inside this pod, and all of it
    // would be lost when the pod stops. Players joining meanwhile wait (their game retries the join).
    for (let attempt = 1; !store; attempt++) {
      try {
        store = await mongoStore();
      } catch (err) {
        const wait = Math.min(30_000, 2000 * attempt);
        console.error(`[profiles] MongoDB connection failed (attempt ${attempt}), trying again in ${wait / 1000}s:`, err.message);
        await sleep(wait);
      }
    }
  } else if (HOSTED) {
    console.error('[profiles] !!! MONGODB_URI is not set on a hosted server: saves go to this pod\'s files and are LOST when the pod stops. Set the MONGODB_URI repository secret.');
  }
  store ??= fileStore();
  console.log(`[profiles] saving players to ${store.name}`);
  return store;
}

export const storeName = () => store?.name || 'connecting';
export const usesSharedStore = () => store?.name === 'mongodb';

// ---------------------------------------------------------------- profiles

export function defaultProfile(userId, displayName) {
  return {
    userId,
    displayName,
    cash: 0,
    speed: 0,
    eggsStolen: 0,
    playSeconds: 0,      // time played, in all (the TOP PLAYTIME board)
    likes: 0,            // likes their base got from other players (the TOP LIKES board)
    liked: [],           // userIds whose bases they liked (one like each)
    eggsHatched: 0,
    timesCaught: 0,
    gemsSpent: 0,
    treadmill: 'none',   // the treadmill in your pen (see TREADMILLS)
    starterBonus: false, // paid once, on the first hatch: enough for the first treadmill
    speedGift: false,    // the tutorial's free 10,000 Speed, claimed once
    pets: [],           // [{ id, cash }] cash = $ per second
    passes: {},
    boosts: {},          // name -> expiresAt (ms)
    createdAt: Date.now(),
    guestCopiedFrom: null,
  };
}

export function isGuest(userId) {
  return !String(userId).startsWith('legion_');
}

const isTemp = (userId) => String(userId).startsWith('temp_');

// the cached copy is the live one while a session on this server uses it (or its leave-save is
// still being written); any other cached copy may be stale (a join that never finished) and is
// read from the store again
const isLive = (userId) => refs.has(userId) || releasing.has(userId);

// Loads (or creates) a player's profile into memory. Call in onAuth, and again in onJoin right
// before holdProfile.
export async function loadProfile(userId, displayName = 'Player') {
  let p = isLive(userId) ? cache.get(userId) : null;
  if (!p) {
    const loaded = (!isTemp(userId) && (await store.load(userId))) || defaultProfile(userId, displayName);
    p = (isLive(userId) && cache.get(userId)) || loaded; // another session of the same player got in first
    cache.set(userId, p);
  }
  if (displayName && p.displayName !== displayName) {
    p.displayName = displayName;
    markDirty(p);
  }
  return p;
}

// The in-memory profile of a player on this server (loaded by loadProfile), or null.
export function getProfile(userId) {
  return cache.get(userId) || null;
}

// a session started / ended using this profile; when the last one leaves it is saved and dropped
export function holdProfile(userId) {
  refs.set(userId, (refs.get(userId) || 0) + 1);
}
export async function releaseProfile(userId) {
  const n = (refs.get(userId) || 1) - 1;
  if (n > 0) return void refs.set(userId, n);
  refs.delete(userId);
  const p = cache.get(userId);
  if (p && !isTemp(userId)) {
    releasing.add(userId);
    const saving = store.save([p]).catch((err) => console.error('[profiles] save on leave failed:', err.message));
    leaving.add(saving);
    await saving;
    leaving.delete(saving);
    releasing.delete(userId);
  }
  if (!refs.has(userId)) cache.delete(userId); // unless they joined again meanwhile
}
const leaving = new Set(); // saves of players who just left (waited for on shutdown)

// writes one player's profile now (their connection dropped: the newest copy is in the database
// even if they come back on another server)
export async function saveProfileNow(userId) {
  const p = cache.get(userId);
  if (!p || isTemp(userId) || !store) return;
  try { await store.save([p]); } catch (err) { console.error('[profiles] save failed:', err.message); }
}

// the same, but it throws when the save could not be written (a purchase is only confirmed once its
// save is in the database: see store.js)
export async function saveProfileStrict(userId) {
  const p = cache.get(userId);
  if (!p || !store) throw new Error('no profile to save');
  await store.save([p]);
}

// anything built up in the game's own save (see the client's Game.snapshot): frame, treadmill,
// characters, eggs, passes, rebirths, or more cash / Speed than a new player starts with
const saveHasProgress = (s) => !!s && typeof s === 'object' && (
  (s.frame | 0) > 0 || (s.treadmill | 0) > 0 || (s.rebirths | 0) > 0
  || (Array.isArray(s.crew) && s.crew.length > 0) || (Array.isArray(s.pods) && s.pods.length > 0)
  || Object.keys(s.meta?.passes || {}).length > 0
  || (Number(s.cash) || 0) > START_STATS.cash || (Number(s.speed) || 0) > START_STATS.speed);
const hasProgress = (p) => (p.eggsStolen || 0) > 0 || (p.eggsHatched || 0) > 0 || (p.pets?.length || 0) > 0
  || (p.treadmill && p.treadmill !== 'none') || saveHasProgress(p.save);

// Guest progress carry-over when a player signs in: if the account has no progress in this game yet,
// copy the first unused guest save into it - this browser's own guest save (localGuestId) first, then
// the Boxity guest ids from token verify (carriedFrom). A copied save is marked used, so it can never
// go into a second account. An account that already has progress is left untouched.
export async function carryGuestProgress(userId, carriedFrom = [], localGuestId = null) {
  const p = cache.get(userId);
  if (!p || hasProgress(p) || p.guestCopiedFrom) return;
  const candidates = [localGuestId, ...carriedFrom.map((id) => `legion_${id}`)].filter(Boolean);
  for (const id of candidates) {
    const src = cache.get(id) || (await store.load(id));
    if (!src || src.usedForCarry || !hasProgress(src)) continue;
    Object.assign(p, { ...src, userId, displayName: p.displayName, guestCopiedFrom: id, usedForCarry: false, updatedAt: Date.now() });
    src.usedForCarry = true;
    src.updatedAt = Date.now();
    await store.save([p, src]);
    return;
  }
}

// a player's profile changed (pass it, so it is stamped: the database never takes an older copy over it)
export function markDirty(p) {
  if (p) p.updatedAt = Date.now();
  dirty = true;
  if (!saveTimer) saveTimer = setTimeout(() => { flushProfiles(); }, SAVE_EVERY_MS);
}

// Writes the profiles of the players on this server.
export async function flushProfiles() {
  clearTimeout(saveTimer);
  saveTimer = null;
  if (!dirty || !store) return;
  dirty = false;
  // (only the players playing here: a cached copy nobody holds may be stale)
  const list = [...cache.values()].filter((p) => !isTemp(p.userId) && isLive(p.userId));
  try {
    await store.save(list);
  } catch (err) {
    dirty = true;
    console.error('[profiles] save failed:', err.message);
  }
}

// ---------------------------------------------------------------- leaderboards (refreshed in the background)

const tops = { cash: [], eggsStolen: [], playSeconds: [], likes: [] };
export async function refreshTop(limit = 9) {
  for (const field of Object.keys(tops)) {
    try {
      tops[field] = (await store.top(field, limit)).map((p) => ({ name: p.displayName, value: p[field] }));
    } catch (err) {
      console.warn('[profiles] leaderboard refresh failed:', err.message);
    }
  }
}
export function topProfiles(field) {
  return tops[field] || [];
}

// profiles of the players on this server (stat reporting)
export function allProfiles() {
  return [...cache.values()];
}

// ---------------------------------------------------------------- Gems purchase grants (idempotent by transactionId)

export async function recordGrant(tx) {
  return store.addGrant({ ...tx, applied: false, receivedAt: Date.now() });
}

// (of these players)
export async function pendingGrantsFor(userIds) {
  return store ? store.pendingGrants(userIds) : [];
}

// true for exactly one caller: the one that should apply the grant
export async function claimGrant(transactionId) {
  return store.claimGrant(transactionId);
}

export async function closeStore() {
  await Promise.all([...leaving]);
  dirty = true;
  await flushProfiles();
  await store?.close?.();
}
