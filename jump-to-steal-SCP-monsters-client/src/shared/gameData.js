// Shared constants: room name, the hub layout, the day / snow / night clock, eggs.
// The client and the server hold the same file: change both.

export const ROOM_NAME = 'starting_place';
export const GAME_NAME = 'Jump to Steal SCP Monsters';

// The hub is a big walled field of grass (like the reference video). North (-z) is the track where
// the eggs are; the seven plots stand side by side in
// one row along the SAFE ZONE, their gates facing it. The leaderboards,
// shops and machines stand along the north end, round the track's mouth and the SAFE ZONE.
// 1 unit ~ 1 stud; a player is ~5.5 tall.
export const WORLD = {
  avatarScale: 0.85, // Bloxity avatars (6.5 model units tall) drawn this size: ~5.5 tall like the players
  halfX: 510,      // inner face of the east / west walls (wide enough for the row of seven plots)
  northZ: -2815,    // the far end of the alley (players can walk all the way in)
  southZ: 350,     // inner face of the south wall (just behind the plots at their biggest)
  wallZ: -60,      // the hub's north wall (the alley opens through it)
  wallHeight: 50,  // tall brick walls
  alleyHalf: 180,  // half the width of the alley opening (a very wide track; was 85, then 120)
  alleyEnd: -2810,
  safeZ: -52,      // the SAFE ZONE line just inside the hub
};

// Props (shops, featured eggs, leaderboard, plot signs) are drawn this many times their base size,
// so they read well in the big field.
export const PROP_SCALE = 2.2; // big, like the video

// Seven big plots side by side in one row along the SAFE ZONE (like the reference video), every gate
// facing north to it and the track. Every plot is laid out in its own local units: its gate at local
// z -depth/2, growing back towards +z (see plotToWorld; ry: a plot's turn, 0 faces north).
//   width: across the gate; depth: gate to back; gap: between two plots; z: the middle of the row;
//   gate: the gate's width; backMax: the most a frame can grow back (towards the south wall)
export const PLOT = { width: 110, depth: 110, gap: 32, z: 180, gate: 18, backMax: 90 };
export const PLOT_COUNT = 7;      // (seven plots: seven players to a room)
// Plot 0 is the middle one, right behind the starting point; the next ones go left and right of it in turn
// (so the first players in a room are close together).
export const plotCenter = (i) => {
  const place = (i % 2 ? -1 : 1) * Math.ceil(i / 2);
  return { x: place * (PLOT.width + PLOT.gap), z: PLOT.z, ry: 0 };
};
// a plot's local point (lx across the gate, lz from the middle: negative towards the gate) -> world
// (c: a plotCenter, or a plot number). Turned the way three.js turns rotation.y = c.ry.
export function plotToWorld(c, lx, lz) {
  if (typeof c === 'number') c = plotCenter(c);
  const cs = Math.cos(c.ry || 0), sn = Math.sin(c.ry || 0);
  return { x: c.x + lx * cs + lz * sn, z: c.z - lx * sn + lz * cs };
}
// a world point -> the plot's local units
export function plotToLocal(c, x, z) {
  if (typeof c === 'number') c = plotCenter(c);
  const cs = Math.cos(c.ry || 0), sn = Math.sin(c.ry || 0), dx = x - c.x, dz = z - c.z;
  return { x: dx * cs - dz * sn, z: dx * sn + dz * cs };
}
// a local rectangle of the plot -> the world rectangle round it (exact for the plots' quarter turns)
export function plotRect(c, minX, maxX, minZ, maxZ) {
  const ps = [plotToWorld(c, minX, minZ), plotToWorld(c, maxX, minZ), plotToWorld(c, minX, maxZ), plotToWorld(c, maxX, maxZ)];
  return { minX: Math.min(...ps.map((p) => p.x)), maxX: Math.max(...ps.map((p) => p.x)), minZ: Math.min(...ps.map((p) => p.z)), maxZ: Math.max(...ps.map((p) => p.z)) };
}
// the plot this player owns: the server gives it on joining (setMyPlot), before the world is built;
// playing offline it stays the first one
export let MY_PLOT = 1;   // (until the server gives ours)
export function setMyPlot(i) { if (Number.isInteger(i) && i >= 0 && i < PLOT_COUNT) MY_PLOT = i; }

// the starting point in the hub (a glowing crown emblem on the ground): when day and night change,
// everyone on the track is brought back here
export const START_POINT = { x: 0, z: 70 };
export const SPAWN = { x: 0, z: 212 }; // (unused: everyone starts on the starting point)

// World 2 (through the portal in the hub): a square island of its own far to the east. x, z: its
// middle; half: half its width; coins: the Raid Coins lying about it at once.
export const WORLD2 = { x: 4000, z: 300, half: 150, coins: 24 };
// the Worlds portal in the hub: against the north wall, just left of the track's mouth, facing south
export const PORTAL_POINT = { x: -208, z: -46, ry: 0 };

// The clock: 5 minutes of day, 5 of snow (it falls, and lies on the ground) and 5 of night. The blocks
// stay on their nests all the time (they can always be stolen); for the last 10 seconds of each the
// walls drop over the track, and lift when the change comes. Every new day brings fresh blocks.
export const CYCLE = {
  day: 300,
  snow: 300,
  night: 300,
};
export const CYCLE_LENGTH = CYCLE.day + CYCLE.snow + CYCLE.night;

// The lucky blocks: every stage has the same block (LuckyBlocks.js) in two colours of its own, picked to stand out
// from the track's green floor. name: "Water Lucky Block"; slab: its frame, light to deep; panel: its sides inside
// the frame, light to deep; mark: the question mark; shadow: under the mark; spark: the little question marks round it
export const STAGE_BLOCKS = {
  1: { name: 'Basic', slab: ['#ffd45a', '#ffa81e', '#f08a0c'], panel: ['#a4582a', '#7c3a16'], mark: '#ffffff', shadow: '#4a1e08', spark: '#ffd84a' },
  2: { name: 'Water', slab: ['#8af4ff', '#2cc8ff', '#129cf0'], panel: ['#2a7cf4', '#1450cc'], mark: '#ffffff', shadow: '#08287a', spark: '#8af0ff' },
  3: { name: 'Candy', slab: ['#ffb4ec', '#ff5cc8', '#ea2ca8'], panel: ['#8c3cf0', '#6420c4'], mark: '#fff0fb', shadow: '#3a0a7a', spark: '#ff9ae6' },
  4: { name: 'Ruby', slab: ['#ff8a8a', '#f4283c', '#c40e28'], panel: ['#33303e', '#1c1a24'], mark: '#ffe8e4', shadow: '#5e0014', spark: '#ff6a6a' },
  5: { name: 'Turquoise', slab: ['#8affe6', '#1cd8b8', '#0aa892'], panel: ['#ff8a3a', '#e8601a'], mark: '#fffbe8', shadow: '#7a2a04', spark: '#7affe0' },
  6: { name: 'Golden', slab: ['#fff08a', '#ffc81e', '#f09a08'], panel: ['#e8304a', '#b81430'], mark: '#fffbe0', shadow: '#5e0414', spark: '#ffe14a' },
  7: { name: 'Sapphire', slab: ['#86a4ff', '#2f58ff', '#1a34d4'], panel: ['#ff5cb4', '#e0308c'], mark: '#ffffff', shadow: '#5e0a4a', spark: '#8ab0ff' },
  8: { name: 'Amber', slab: ['#ff9a5a', '#ff5a14', '#d83c04'], panel: ['#ffe45a', '#ffc21e'], mark: '#7a1c04', shadow: '#c87a08', spark: '#ffb04a' },
  9: { name: 'Pearl', slab: ['#ffffff', '#eef2fc', '#c4d0ea'], panel: ['#4aa0ff', '#2a78e8'], mark: '#ffffff', shadow: '#123c8a', spark: '#e8f0ff' },
  10: { name: 'Obsidian', slab: ['#5a5668', '#2c2938', '#17151f'], panel: ['#ffd84a', '#f0a81a'], shine: 0.2, mark: '#17151f', shadow: '#a86a08', spark: '#ffd84a' },
};

// Stage 1's lucky blocks (box: drawn as a lucky block, not an egg; boxColor: the block's colour;
// frame: its edges' colour). Only the box: no wings, no ring.
// They work just like eggs: steal one, bring it home, it opens into a character.
export const EGG_TIERS = [
  { id: 'common', name: 'Common', color: '#f4efe2', spots: '#9bd1ff', rate: 5, weight: 60, box: true, boxColor: '#d6962c', frame: '#b9c3cc' },
  { id: 'rare', name: 'Rare', color: '#5aa8ff', spots: '#d8f0ff', rate: 18, weight: 25, box: true, boxColor: '#3a9cf0', frame: '#c8d2dc' },
  { id: 'epic', name: 'Epic', color: '#b24dff', spots: '#ffd1ff', rate: 60, weight: 10, box: true, boxColor: '#a252f0', frame: '#c8d2dc' },
  { id: 'legendary', name: 'Legendary', color: '#ffcf33', spots: '#fff6c4', rate: 220, weight: 4, box: true, boxColor: '#e8a22a', frame: '#e0e6ee' },
  { id: 'secret', name: 'Secret', color: '#1a1a22', spots: '#5bffb0', rate: 900, weight: 1, box: true, boxColor: '#ff4fc8', frame: '#e0e6ee' },
  // the Iron Tyrant's block: a dark green block in an iron frame (last in the list,
  // so every other stage keeps its own heroes: see ROSTER in Heroes.js)
  { id: 'tyrant', name: 'Mythic', color: '#2f8a3a', spots: '#c8d0da', rate: 450, weight: 3, box: true, boxColor: '#24692f', frame: '#9aa4b0' },
];
// Stage 2's lucky blocks (the Rare stage).
// (The ids stay those of the old stage 2 eggs, so saved crews keep their characters.)
export const STAGE2_EGGS = [
  { id: 'checker', name: 'Uncommon', color: '#ff7ad8', spots: '#ffd1f2', rate: 3, weight: 55, box: true, boxColor: '#ff7ad8', frame: '#c8b04a' },
  { id: 'amber', name: 'Rare', color: '#ff5bc8', spots: '#ffd1f2', rate: 20, weight: 30, box: true, boxColor: '#ff5bc8', frame: '#d8bc4a' },
  { id: 'gold', name: 'Epic', color: '#ffcf33', spots: '#fff1a0', rate: 25, weight: 15, box: true, boxColor: '#e070ff', frame: '#ffd23a' },
];

// Stage 3's eggs (the hero academy): a navy egg with gold lightning stripes and a grey stone egg.
export const STAGE3_EGGS = [
  { id: 'stone', name: 'Common', color: '#a8a2b4', spots: '#7a7488', rate: 8, weight: 55, pattern: 'stone' },
  { id: 'navy', name: 'Rare', color: '#14246e', spots: '#ffd21f', rate: 90, weight: 30, pattern: 'stripes' },
  { id: 'navy2', name: 'Rare', color: '#0e1a58', spots: '#ffd21f', rate: 95, weight: 15, pattern: 'stripes' },
];

// Stage 4's eggs (the city): a red-and-black egg with white teeth, a white egg with orange patches
// and a see-through jar egg.
export const STAGE4_EGGS = [
  { id: 'devil', name: 'Epic', color: '#d8242e', spots: '#141418', rate: 112, weight: 55, pattern: 'devil' },
  { id: 'fox', name: 'Rare', color: '#f4f2ec', spots: '#ff7a2a', rate: 161, weight: 35, pattern: 'patches' },
  { id: 'jar', name: 'Epic', color: '#c8d8e0', spots: '#e8f4ff', rate: 1500, weight: 10, glass: true },
];
// Stage 5's eggs (the ninja village): an orange egg with a black swirl band, a gold scroll egg and
// a white mask egg with red marks.
export const STAGE5_EGGS = [
  { id: 'leaf', name: 'Rare', color: '#ff8a1a', spots: '#141418', rate: 300, weight: 55 },
  { id: 'scroll', name: 'Epic', color: '#ffcf33', spots: '#d8262e', rate: 800, weight: 35, pattern: 'gold' },
  { id: 'mask', name: 'Legendary', color: '#f4f4f4', spots: '#d8262e', rate: 3000, weight: 10, pattern: 'patches' },
];

// Stage 6's eggs (the grey bridge): pink-topped dark navy eggs with red bands and a blue flame in the
// small nests; the big nest by the brute always holds a big navy-black egg with a white cap.
export const STAGE6_EGGS = [
  { id: 'charm', name: 'Epic', color: '#f4a6bc', spots: '#151a38', rate: 1900, weight: 55, pattern: 'split', labelColor: '#c45bff' },
  { id: 'charm2', name: 'Epic', color: '#ff8aa8', spots: '#101430', rate: 2000, weight: 45, pattern: 'split', labelColor: '#c45bff' },
];
export const STAGE6_BIG = [
  { id: 'cursed', name: 'Rare', color: '#141a3a', spots: '#f4f4f4', rate: 275, weight: 1, pattern: 'cap', size: 2, labelColor: '#4aa8ff' },
];

// Stage 7's eggs (the crown castle): a navy rune egg, a dark purple egg with a gold crown and a
// starry cosmic egg; the big nest always holds a giant black-and-purple armoured egg (Secret).
export const STAGE7_EGGS = [
  { id: 'rune', name: 'Rare', color: '#1a2160', spots: '#a060ff', rate: 293, weight: 60, labelColor: '#4aa8ff' },
  { id: 'shade', name: 'Legendary', color: '#2a1a4a', spots: '#ffcf33', rate: 13_900, weight: 30, labelColor: '#ffcf33' },
  { id: 'void', name: 'Cosmic', color: '#1a0a3a', spots: '#ff5bd8', rate: 900_100, weight: 10, pattern: 'galaxy', labelColor: '#c45bff' },
];
export const STAGE7_BIG = [
  { id: 'monarch', name: 'Secret', color: '#121218', spots: '#5a2ad8', rate: 55_000_000, weight: 1, pattern: 'armor', size: 4.2 },
];

// Stage 8's eggs (the sand arena): a blue egg with spiky yellow hair, a purple egg in a grey hood,
// a white-topped purple egg with long ears and a white-and-purple egg with a carrot (Mythic).
export const STAGE8_EGGS = [
  { id: 'spiky', name: 'Epic', color: '#2a56d8', spots: '#ffd21f', rate: 3_200, weight: 40, top: '#ffd21f', topAt: 1.9, labelColor: '#c45bff' },
  { id: 'spiky2', name: 'Epic', color: '#2048c0', spots: '#ffe04a', rate: 3_300, weight: 25, top: '#ffe04a', topAt: 1.9, labelColor: '#c45bff' },
  { id: 'hood', name: 'Legendary', color: '#5a2ad0', spots: '#ffcf33', rate: 28_000, weight: 15, top: '#a4a4b0', topAt: 1.7, labelColor: '#ffcf33' },
  { id: 'bunny', name: 'Legendary', color: '#5a20c8', spots: '#ff4ad8', rate: 24_700, weight: 15, top: '#f4f4f8', topAt: 1.3, labelColor: '#ffcf33' },
  { id: 'carrot', name: 'Mythic', color: '#f4f4f8', spots: '#7a3ae0', rate: 191_100, weight: 5, pattern: 'patches', labelColor: '#ff3a3a' },
];

// Stage 9's eggs (the stone fort): black eggs with a flame on top, a yellow-and-red egg with a white
// wing and a white egg with a gold band and a red crest (Mythic).
export const STAGE9_EGGS = [
  { id: 'ember', name: 'Epic', color: '#1a1418', spots: '#e0283a', rate: 9_800, weight: 35, top: '#e0283a', topAt: 1.8, labelColor: '#c45bff' },
  { id: 'ember2', name: 'Epic', color: '#221a20', spots: '#ff5a2a', rate: 8_200, weight: 30, top: '#ff5a2a', topAt: 1.8, labelColor: '#c45bff' },
  { id: 'blaze', name: 'Legendary', color: '#ffd21f', spots: '#e0283a', rate: 166_800, weight: 15, top: '#ffe66a', topAt: 2.0, labelColor: '#ffcf33' },
  { id: 'blaze2', name: 'Legendary', color: '#ffc21a', spots: '#d8242e', rate: 168_600, weight: 12, top: '#ffe66a', topAt: 2.0, labelColor: '#ffcf33' },
  { id: 'crest', name: 'Mythic', color: '#f4f2ec', spots: '#e0b020', rate: 870_700, weight: 8, labelColor: '#ff3a3a' },
];

// Stage 10's eggs (the clover castle, the last stage): blue eggs with a spiky yellow crown in the
// small nests; the huge nest always holds a giant dark purple egg covered in white spikes.
export const STAGE10_EGGS = [
  { id: 'crownblue', name: 'Legendary', color: '#2a6ad8', spots: '#ffd21f', rate: 739_100_000, weight: 50, top: '#f4f4f8', topAt: 2.1, labelColor: '#ffcf33' },
  { id: 'crownblue2', name: 'Legendary', color: '#2458c8', spots: '#ffe04a', rate: 715_300_000, weight: 50, top: '#f4f4f8', topAt: 2.1, labelColor: '#ffcf33' },
];
export const STAGE10_BIG = [
  { id: 'abyss', name: 'Legendary', color: '#2a2068', spots: '#e8e4f4', rate: 500_000_000, weight: 1, pattern: 'stone', size: 4.6, labelColor: '#ffcf33' },
];

// Every stage's name (its rarity, like the video: "Uncommon", "Rare", "Epic" ...) and how hard its
// guardian is (shown over the guardian with a face: easy is a smile, the hardest a skull).
//   color / stroke: the name's letters; face: happy, grin, neutral, worried, angry, furious, devil,
//   demon, skull, reaper
export const STAGE_INFO = [
  { name: 'Uncommon', color: '#5dff4a', stroke: '#0e4a12', difficulty: 'Easy', diffColor: '#5dff4a', face: 'happy' },
  { name: 'Rare', color: '#4adcff', stroke: '#0a3a6a', difficulty: 'Normal', diffColor: '#7dff4a', face: 'grin' },
  { name: 'Epic', color: '#c45bff', stroke: '#3a0a6a', difficulty: 'Medium', diffColor: '#ffe14a', face: 'neutral' },
  { name: 'Legendary', color: '#ffcf33', stroke: '#6a3a00', difficulty: 'Hard', diffColor: '#ffa63a', face: 'worried' },
  { name: 'Mythic', color: '#ff3a5a', stroke: '#5a0010', difficulty: 'Harder', diffColor: '#ff7a3a', face: 'angry' },
  { name: 'Secret', color: '#4dffa6', stroke: '#06281a', difficulty: 'Expert', diffColor: '#ff4a3a', face: 'furious' },
  { name: 'Cosmic', color: '#ff5bd8', stroke: '#4a0a4a', difficulty: 'Insane', diffColor: '#e05bff', face: 'devil' },
  { name: 'Divine', color: '#fff3a0', stroke: '#7a5a00', difficulty: 'Extreme', diffColor: '#b04aff', face: 'demon' },
  { name: 'Celestial', color: '#8ae8ff', stroke: '#0a3a5a', difficulty: 'Nightmare', diffColor: '#ff2a4a', face: 'skull' },
  { name: 'Godly', color: 'rainbow', stroke: '#1a1a1a', difficulty: 'Impossible', diffColor: '#ff1a1a', face: 'reaper' },
];
export const stageInfo = (stage) => STAGE_INFO[Math.min(STAGE_INFO.length, Math.max(1, stage)) - 1];

export const RARITY_COLOR = {
  common: '#cfd6df', rare: '#4aa8ff', epic: '#c45bff', legendary: '#ffcf33', secret: '#4dffa6', cosmic: '#ff5bd8',
};

// The anime worlds beyond the alley (named in the "egg has spawned in ..." announcements).
export const WORLD_NAMES = ['Ninja Village', 'Anime Academy', 'Spirit Realm', 'Titan Wall', 'Dragon Isle'];

// Starting values the HUD shows before the server sends real ones.
export const START_STATS = { cash: 100, speed: 100, income: 0 };
// Speed. Every stage of the alley asks for some Speed before its eggs can be stolen (the first asks
// for none), and its guardian runs at a Speed of his own: a bit more than the stage asks for, so with
// just enough Speed to steal you still have to be quick (or train more). With less Speed than the
// guardian he catches you and kicks you up into the air. Speed comes from the shop.
//   need: the Speed to steal there; guard: the guardian's Speed when he chases
export const STAGE_SPEED = [
  { need: 0, guard: 100 },          // 1  (no Speed needed)
  { need: 800, guard: 1_050 },      // 2
  { need: 2_000, guard: 2_600 },    // 3
  { need: 4_000, guard: 5_200 },    // 4
  { need: 7_500, guard: 9_800 },    // 5
  { need: 12_000, guard: 15_600 },  // 6
  { need: 20_000, guard: 26_000 },  // 7
  { need: 32_000, guard: 41_600 },  // 8
  { need: 50_000, guard: 65_000 },  // 9
  { need: 75_000, guard: 97_500 },  // 10
];
export const stageSpeed = (stage) => STAGE_SPEED[Math.min(STAGE_SPEED.length, Math.max(1, stage)) - 1];
// how many times faster than at the start (Speed 100) someone with this Speed runs: every doubling of
// Speed is a good step quicker, without ever getting silly (Speed 100: 1x, 1000: ~3x, 8500: ~5x)
export const speedFactor = (speed) => 1 + 0.9 * Math.log(Math.max(50, speed) / 100);
export const RUN_SPEED = 34;          // a player's running speed at Speed 100 (world units a second)
export const CARRY_SLOW = 0.8;        // carrying an egg slows you down this much

// When an egg is stolen off a nest on the track, a new egg grows back on that nest this many seconds
// later (a countdown shows over the empty nest meanwhile).
export const EGG_REFILL_SECONDS = 30;
// Every this many seconds a stage's lucky blocks vanish and come back somewhere else on that stage (the
// day, snow and night must each be a whole number of these).
export const BOX_MOVE_SECONDS = 15;

export const BASE_INCOME = 10; // cash every player gets every second, on top of their characters' income

export function formatNumber(n) {
  const units = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi'];
  let i = 0;
  let v = n;
  while (Math.abs(v) >= 1000 && i < units.length - 1) { v /= 1000; i++; }
  const s = i === 0 ? String(Math.floor(v)) : v.toFixed(v < 10 ? 1 : 0).replace(/\.0$/, '');
  return s + units[i];
}
