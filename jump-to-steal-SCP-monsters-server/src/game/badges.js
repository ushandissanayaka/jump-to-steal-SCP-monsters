// Boxity Game Ribbons ("badges" in code): the game's achievements, kept by Boxity on the player's
// profile and shown on the game's page. Boxity draws the popup; the game draws nothing.
//   POST {apiUrl}/v1/game-badges/hosted/{GAME_ID}/declare | owned | award
// Every rule reads the player's records on this server (profile.achievements, see progress.js), so
// players from before the ribbons get the ones they already reached. Without Boxity hosting (local
// development) nothing is sent. A failed call never disturbs the game.

import { HOSTED, hostedPost, untilItWorks } from '../env.js';
import { getProfile } from './profiles.js';

const has = (k, n) => (a) => (a[k] || 0) >= n;
// key: permanent (never renamed or reused). icon: a picture in the client's public/badges folder
export const BADGES = [
  { key: 'welcome', name: 'Welcome', description: 'Join the game.', icon: '/badges/welcome.png', rarity: 'common', won: () => true },
  { key: 'first_steal', name: 'First Steal', description: 'Steal your first box from a guardian.', icon: '/badges/first-steal.png', rarity: 'common', won: has('boxesStolen', 1) },
  { key: 'first_monster', name: 'First SCP Monster', description: 'Open a box and get your first SCP monster.', icon: '/badges/first-monster.png', rarity: 'common', won: has('boxesOpened', 1) },
  { key: 'steal_50', name: 'Box Thief', description: 'Steal 50 boxes.', icon: '/badges/steal-50.png', rarity: 'uncommon', won: has('boxesStolen', 50) },
  { key: 'steal_500', name: 'Master Thief', description: 'Steal 500 boxes.', icon: '/badges/steal-500.png', rarity: 'epic', won: has('boxesStolen', 500) },
  { key: 'collect_10', name: 'Monster Keeper', description: 'Collect 10 different SCP monsters.', icon: '/badges/collect-10.png', rarity: 'uncommon', won: has('heroesFound', 10) },
  { key: 'collect_25', name: 'Monster Warden', description: 'Collect 25 different SCP monsters.', icon: '/badges/collect-25.png', rarity: 'rare', won: has('heroesFound', 25) },
  { key: 'collect_38', name: 'All Contained', description: 'Collect all 38 SCP monsters.', icon: '/badges/collect-38.png', rarity: 'legendary', won: has('heroesFound', 38) },
  { key: 'jump_500', name: 'High Jumper', description: 'Reach 500 Jump.', icon: '/badges/jump-500.png', rarity: 'uncommon', won: has('bestJump', 500) },
  { key: 'jump_5000', name: 'Sky Jumper', description: 'Reach 5,000 Jump.', icon: '/badges/jump-5000.png', rarity: 'epic', won: has('bestJump', 5000) },
  { key: 'speed_10k', name: 'Fast Runner', description: 'Reach 10,000 Speed.', icon: '/badges/speed-10k.png', rarity: 'uncommon', won: has('bestSpeed', 10_000) },
  { key: 'speed_1m', name: 'Lightning', description: 'Reach 1,000,000 Speed.', icon: '/badges/speed-1m.png', rarity: 'epic', won: has('bestSpeed', 1_000_000) },
  { key: 'frame_max', name: 'Master Builder', description: 'Upgrade your frame to the Galaxy level.', icon: '/badges/frame-max.png', rarity: 'rare', won: has('penLevel', 6) },
  { key: 'rebirth_1', name: 'Reborn', description: 'Rebirth for the first time.', icon: '/badges/rebirth-1.png', rarity: 'rare', won: has('rebirths', 1) },
  { key: 'rebirth_10', name: 'Ten Lives', description: 'Rebirth 10 times.', icon: '/badges/rebirth-10.png', rarity: 'legendary', won: has('rebirths', 10) },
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
