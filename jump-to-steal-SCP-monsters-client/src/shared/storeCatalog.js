// The shop, daily rewards and boosts of the new HUD (like the reference video 100534): every item is
// bought with your cash ($). Only the packs that GIVE cash (and doubling offline earnings) cost Gems,
// since buying cash with cash makes no sense.
//
// Lucky blocks and pet eggs: a pack of eggs from these stages' egg kinds, put straight into your
// frame to hatch (like the old featured eggs). Luck makes the rarer kinds come more often.

// ---------------------------------------------------------------- lucky blocks
//   theme: the card's colour; art: how the block is drawn; buys: [{ n, cash }]
export const LUCKY_BLOCKS = [
  {
    id: 'imperial', name: 'Imperial Lucky Block', theme: 'crimson', art: 'imperial', rarity: 'Celestial', stages: [8, 9, 10], featured: true,
    buys: [{ n: 1, cash: 500_000 }, { n: 3, cash: 1_400_000 }, { n: 10, cash: 4_500_000 }, { n: 50, cash: 20_000_000 }],
  },
  {
    id: 'winter', name: 'Winter Gift Lucky Block', theme: 'purple', art: 'winter', rarity: 'Exclusive', stages: [5, 6, 7], featured: true,
    buys: [{ n: 1, cash: 100_000 }, { n: 3, cash: 280_000 }, { n: 10, cash: 900_000 }, { n: 50, cash: 4_000_000 }],
  },
  { id: 'fire', name: 'Fire Lucky Block', title: 'Legendary', theme: 'gold', art: 'fire', color: '#ff8a1e', rarity: 'Legendary', stages: [2, 3], buys: [{ n: 1, cash: 10_000 }, { n: 3, cash: 27_000 }] },
  { id: 'crimson', name: 'Crimson Lucky Block', title: 'Mythic', theme: 'red', art: 'crimson', color: '#d8202e', rarity: 'Mythic', stages: [3, 4], buys: [{ n: 1, cash: 40_000 }, { n: 3, cash: 110_000 }] },
  { id: 'rose', name: 'Rose Lucky Block', title: 'Godly', theme: 'gold', art: 'rose', color: '#ff5bc8', rarity: 'Godly', stages: [4, 5], buys: [{ n: 1, cash: 120_000 }, { n: 3, cash: 330_000 }] },
];

// ---------------------------------------------------------------- pets (characters)
export const PET_EGGS = [
  { id: 'sparkle', name: 'Sparkletime Egg', desc: 'Rare characters from stages 6 and 7', theme: 'pink', art: 'sparkle', stages: [6, 7], buys: [{ n: 1, cash: 200_000 }, { n: 3, cash: 550_000 }, { n: 10, cash: 1_700_000 }] },
  { id: 'glitched', name: 'Glitched Egg', desc: 'Epic characters from stages 8 and 9', theme: 'teal', art: 'glitched', stages: [8, 9], buys: [{ n: 1, cash: 600_000 }, { n: 3, cash: 1_650_000 }, { n: 10, cash: 5_200_000 }] },
];
// the one-off pet things: Planetarium (the best character there is), more slots, hatching faster
export const PET_EXTRAS = [
  { id: 'planetarium', name: 'Planetarium Pet', desc: 'The best character in the game!', theme: 'violet', art: 'planet', cash: 50_000_000 },
  { id: 'storage', name: 'Double Pet Storage', desc: '+3 characters can earn at once', theme: 'gold', art: 'backpack', cash: 500_000, once: true },
  { id: 'equips', name: 'Double Pet Equips', desc: 'Twice as many characters earn at once', theme: 'blue', art: 'pets', cash: 2_000_000, once: true },
  { id: 'hatch2x', name: 'Auto Hatch', desc: 'Eggs hatch 2x faster', theme: 'orange', art: 'autohatch', cash: 300_000, once: true },
];

// ---------------------------------------------------------------- passes (forever)
export const STORE_PASSES = [
  { id: 'vip', name: 'VIP', desc: '+50% money, VIP tag, 1.5x jump XP', theme: 'gold', art: 'vip', cash: 250_000, big: true },
  { id: 'collectAll', name: 'Collect All', desc: 'Hatch every ready egg at once', theme: 'green', art: 'collect', cash: 50_000 },
  { id: 'money2x', name: 'x2 Money', desc: 'Earn 2x as much money', theme: 'green', art: 'money2x', cash: 150_000 },
  { id: 'speed2x', name: 'Speed Shoes', desc: '2x Speed: run much faster', theme: 'red', art: 'shoe', cash: 75_000 },
  { id: 'coil', name: 'Bouncy Coil', desc: '110% higher jumps and 3 extra bounces', theme: 'indigo', art: 'coil', cash: 150_000 },
  { id: 'galaxyTrail', name: 'Galaxy Trail', desc: 'x5 jump XP', theme: 'magenta', art: 'trail', cash: 400_000 },
];
// the rainbow button on the right of the screen
export const JUMP2X = { id: 'jump2x', name: '2X Jump', desc: '2x Jump from every bounce', cash: 5_000, art: 'jump2x' };
// all six passes at once
export const BUNDLE = { id: 'bundle', name: 'Gamepass Bundle', desc: 'All 6 gamepasses', cash: Math.round(STORE_PASSES.reduce((a, p) => a + p.cash, 0) * 0.6) };

// ---------------------------------------------------------------- boosts (for a while)
//   secs: how long it lasts
export const BOOSTS = [
  { id: 'luck2x', name: '2x Luck', desc: 'Rarer characters from lucky blocks for 10 minutes', theme: 'green', art: 'potion', cash: 5_000, secs: 600, wide: true },
  { id: 'cash2x', name: '2x Cash', desc: '2x cash for 10 minutes', theme: 'gold', art: 'money2x', cash: 8_000, secs: 600 },
  { id: 'train2x', name: '2x Training', desc: '2x jump XP for 10 minutes', theme: 'blue', art: 'arrow', cash: 5_000, secs: 600 },
  { id: 'carpet', name: 'Magic Carpet', desc: 'Fly anywhere for 1 minute', theme: 'purple', art: 'carpet', cash: 20_000, secs: 60 },
  { id: 'invis', name: 'Invisible', desc: 'Guardians can\'t touch you for 1 minute', theme: 'slate', art: 'ghost', cash: 8_000, secs: 60 },
];
// how the rarities' chances move with 2x Luck (shown on its card)
export const LUCK_ROW = [
  ['Common', 74.96, '#cfd6df'], ['Uncommon', 14.99, '#5dff4a'], ['Rare', 7, '#4adcff'], ['Epic', 2.5, '#c45bff'], ['Legendary', 0.5, '#ffcf33'], ['Mythic', 0.05, '#ff3a5a'],
];

// ---------------------------------------------------------------- cash tab
// presents: Speed in gift boxes
export const PRESENTS = [
  { id: 'pr1', name: '+1K Speed', add: 1_000, cash: 2_000, n: 1 },
  { id: 'pr2', name: '+5K Speed', add: 5_000, cash: 9_000, n: 3 },
  { id: 'pr3', name: '+20K Speed', add: 20_000, cash: 30_000, n: 5 },
  { id: 'pr4', name: '+75K Speed', add: 75_000, cash: 100_000, n: 8, tag: 'Best value' },
];
// packs, once each: a character (hero: its kind), lucky blocks (ids of WORLD_BLOCKS), cash (add) and a
// pass; was: what its things cost one by one in the shop (the character of the Starter Pack not counted)
//   heroes: [egg kind, its mutation] of a pack of heroes only
export const PACKS = [
  { id: 'starter', name: 'Starter Pack', theme: 'teal', hero: 'navy', add: 25_000, blocks: ['secret'], pass: 'coil', cash: 40_000, was: 185_000, once: true },
  { id: 'pro', name: 'Pro Pack', theme: 'gold', blocks: ['cosmic', 'omniversal'], hero: 'shade', cash: 5_000_000, was: 10_500_000, once: true },
  { id: 'rainbow', name: 'Rainbow Pack', heroes: [['navy2', 9], ['devil', 9], ['mask', 9]], blocks: [], cash: 6_500_000, was: 12_000_000, once: true },
];
// cash for Gems
export const CASH_GEM_PACKS = [
  { id: 'c10k', add: 10_000, desc: '2 minutes of income', art: 'bill' },
  { id: 'c100k', add: 100_000, desc: '8 minutes of income', art: 'chest' },
  { id: 'c1m', add: 1_000_000, desc: '30 minutes of income', art: 'stack', tag: 'Best value' },
];
export const FREE_EGG = { id: 'freeEgg', name: 'Free Basic Egg', stages: [1] };
export let OFFLINE_DOUBLE_GEMS = null;
// (Boxity's own prices: see setGemPrices in shopCatalog.js)
export function setStoreGemPrices(list) {
  for (const x of list) {
    const c = CASH_GEM_PACKS.find((k) => x.sku === `cash_${k.id}`);
    if (c && Number.isFinite(x.price)) c.gems = x.price;
    if (x.sku === 'offline_x2' && Number.isFinite(x.price)) OFFLINE_DOUBLE_GEMS = x.price;
  }
}

// ---------------------------------------------------------------- daily rewards
// claim one a day, in order; after day 7 it starts again
//   tier: the hero that joins your base; rank: what its card says under the name
export const DAILY = [
  { day: 1, kind: 'cash', add: 2_500, label: '$2,500', rank: 'CASH', theme: 'silver' },
  { day: 2, kind: 'hero', tier: 'amber', rank: 'RARE', label: 'RARE HERO', theme: 'sky' },
  { day: 3, kind: 'hero', tier: 'devil', rank: 'EPIC', label: 'EPIC HERO', theme: 'pink' },
  { day: 4, kind: 'hero', tier: 'mask', rank: 'LEGENDARY', label: 'LEGENDARY HERO', theme: 'amber' },
  { day: 5, kind: 'hero', tier: 'carrot', rank: 'MYTHIC', label: 'MYTHIC HERO', theme: 'orange' },
  { day: 6, kind: 'hero', tier: 'monarch', rank: 'SECRET', label: 'SECRET HERO', theme: 'dark' },
  { day: 7, kind: 'hero', tier: 'crownblue', rank: 'GOD', label: 'GOD HERO', hero: true, theme: 'rainbow' },
];
export const DAILY_EVERY = 20 * 3600 * 1000;   // (a new reward every 20 hours)

// ---------------------------------------------------------------- luck bonuses (the locks on the right)
export const LUCK_BONUSES = [
  { id: 'community', pct: 25, label: 'Claim the Community Gift', color: '#2a3a5a' },
  { id: 'vip', pct: 80, label: 'Own VIP', color: '#5a3a1a' },
  { id: 'invite', pct: 10, label: 'Invite a friend', color: '#4a2a1a' },
];

// the mutation tabs of the index (only Normal is found so far)
// how much more a pet earns with each mutation (the Fuse Machine: 3 of a kind make the next one)
export const MUT_MULT = [1, 1.5, 2, 3, 4, 6, 10, 15, 22, 35, 50];
export const MUTATIONS = [
  ['Normal', '#d8dce4', '#8a8e98'], ['Golden', '#ffd23a', '#b88a10'], ['Diamond', '#8ae8ff', '#3a9ac8'], ['Ruby', '#ff3a5a', '#9a1028'],
  ['Neon', '#9dff3a', '#4aa810'], ['Peppermint', 'stripes', '#c81a2a'], ['Galaxy', '#9a5aff', '#4a1aa8'],
  // (added later: at the end, since a saved hero keeps its mutation's number)
  ['Storm', '#4a8aff', '#12246a'], ['Lava', '#ff6a1a', '#7a1c00'], ['Rainbow', '#ff5bd8', '#4a4aff'], ['Cursed', '#c43aff', '#5a0a8a'],
];
// what a box can turn its character into as it opens: [mutation, chance], the rarest first
export const MUT_ODDS = [[10, 0.001], [9, 0.004], [2, 0.03], [1, 0.08]];
export function rollMutation(r = Math.random()) {
  for (const [m, p] of MUT_ODDS) { if (r < p) return m; r -= p; }
  return 0;
}
