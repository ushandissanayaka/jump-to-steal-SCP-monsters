// Boxity Game Ribbons ("badges" in code): the game's achievements, kept by Boxity on the player's
// profile and shown on the game's page. Boxity draws the popup; the game draws nothing.
//   POST {apiUrl}/v1/game-badges/hosted/{GAME_ID}/declare | owned | award
// Every rule reads the player's records on this server (profile.achievements, see progress.js), so
// players from before the ribbons get the ones they already reached. Without Boxity hosting (local
// development) nothing is sent. A failed call never disturbs the game.

import { HOSTED, hostedPost, untilItWorks } from '../env.js';
import { getProfile } from './profiles.js';

const has = (k, n) => (a) => (a[k] || 0) >= n;
// key: permanent (never renamed or reused)
export const BADGES = [
  { key: 'welcome', name: 'Welcome', description: 'Join the game.', icon: '👋', rarity: 'common', won: () => true },
  { key: 'first_steal', name: 'First Steal', description: 'Steal your first box from a guardian.', icon: '📦', rarity: 'common', won: has('boxesStolen', 1) },
  { key: 'first_anime', name: 'First Character', description: 'Open a box in your frame.', icon: '🎉', rarity: 'common', won: has('boxesOpened', 1) },
  { key: 'steal_50', name: 'Box Thief', description: 'Steal 50 boxes.', icon: '🥷', rarity: 'uncommon', won: has('boxesStolen', 50) },
  { key: 'steal_500', name: 'Master Thief', description: 'Steal 500 boxes.', icon: '👑', rarity: 'epic', won: has('boxesStolen', 500) },
  { key: 'collect_10', name: 'Collector', description: 'Collect 10 different characters.', icon: '⭐', rarity: 'uncommon', won: has('heroesFound', 10) },
  { key: 'collect_25', name: 'Super Collector', description: 'Collect 25 different characters.', icon: '🌟', rarity: 'rare', won: has('heroesFound', 25) },
  { key: 'collect_35', name: 'Character Legend', description: 'Collect 35 different characters.', icon: '🏆', rarity: 'legendary', won: has('heroesFound', 35) },
  { key: 'jump_500', name: 'High Jumper', description: 'Reach 500 Jump.', icon: '🦘', rarity: 'uncommon', won: has('bestJump', 500) },
  { key: 'jump_5000', name: 'Sky Jumper', description: 'Reach 5,000 Jump.', icon: '🚀', rarity: 'epic', won: has('bestJump', 5000) },
  { key: 'speed_10k', name: 'Fast Runner', description: 'Reach 10,000 Speed.', icon: '👟', rarity: 'uncommon', won: has('bestSpeed', 10_000) },
  { key: 'speed_1m', name: 'Lightning', description: 'Reach 1,000,000 Speed.', icon: '⚡', rarity: 'epic', won: has('bestSpeed', 1_000_000) },
  { key: 'frame_max', name: 'Master Builder', description: 'Upgrade your frame to the Galaxy level.', icon: '🏯', rarity: 'rare', won: has('penLevel', 6) },
  { key: 'rebirth_1', name: 'Reborn', description: 'Rebirth for the first time.', icon: '🔥', rarity: 'rare', won: has('rebirths', 1) },
  { key: 'rebirth_10', name: 'Ten Lives', description: 'Rebirth 10 times.', icon: '🐉', rarity: 'legendary', won: has('rebirths', 10) },
];

const owned = new Map();   // userId -> Set of keys (players on this pod whose list Boxity has answered)
const online = new Set();
const queue = [];          // { userId, key } to award
let on = false;

async function askOwned(userIds) {
  if (!on || !userIds.length) return;
  for (let i = 0; i < userIds.length; i += 100) {
    const some = userIds.slice(i, i + 100);
    try {
      const data = await hostedPost('game-badges', 'owned', { userIds: some });
      for (const id of some) {
        if (!online.has(id)) continue;
        owned.set(id, new Set(data.owned?.[id.replace(/^legion_/, '')] || data.owned?.[id] || []));
        checkBadges(id);
      }
    } catch (err) { console.warn('[badges]', err.message); }   // (asked again by the timer)
  }
}

export function badgesJoin(userId) {
  if (!HOSTED || !String(userId).startsWith('legion_')) return;
  online.add(userId);
  askOwned([userId]);
}
export function badgesLeave(userId) { online.delete(userId); owned.delete(userId); }

// what these records have won: [key]
export const wonBy = (achievements) => BADGES.filter((b) => b.won(achievements || {})).map((b) => b.key);

// awards whatever the player has reached and does not have yet (called whenever their records may rise)
export function checkBadges(userId) {
  const set = owned.get(userId), prof = set && getProfile(userId);
  if (!prof) return;
  for (const key of wonBy(prof.achievements)) {
    if (set.has(key)) continue;
    set.add(key);
    queue.push({ userId, key });
  }
}

let sending = false;
async function flush() {
  if (!on || sending || !queue.length) return;
  sending = true;
  const awards = queue.splice(0, 200);
  try {
    const data = await hostedPost('game-badges', 'award', { awards });
    if (data.rejected && Object.values(data.rejected).some((v) => (Array.isArray(v) ? v.length : v))) console.warn('[badges] rejected:', JSON.stringify(data.rejected));
  } catch (err) {
    console.warn('[badges]', err.message);
    queue.push(...awards);   // (sent again; twice is harmless)
  } finally { sending = false; }
}

export function installBadges() {
  if (!HOSTED) return { flush: async () => {}, stop() {} };
  const stopDeclare = untilItWorks('badges', async () => {
    await hostedPost('game-badges', 'declare', { badges: BADGES.map(({ won, ...b }) => b) });
  }, () => { on = true; console.log(`[badges] ${BADGES.length} ribbons declared`); askOwned([...online]); });
  const a = setInterval(flush, 5000), b = setInterval(() => askOwned([...online].filter((id) => !owned.has(id))), 30_000);
  a.unref(); b.unref();
  return { flush, stop() { stopDeclare(); clearInterval(a); clearInterval(b); } };
}
