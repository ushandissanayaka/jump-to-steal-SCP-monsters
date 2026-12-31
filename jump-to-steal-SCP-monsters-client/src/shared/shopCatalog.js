// What the shop sells (for Gems, through Bloxity), and the other numbers of the popups: rebirth,
// index rewards, equip slots, offline earnings. The shop UI shows these and Game applies them.

// featured eggs: a pack of eggs from these stages' egg kinds, put straight into your frame to grow
import { speedFactor } from './gameData.js';

export const FEATURED = [
  {
    id: 'mystic', name: 'MYSTIC EGG', theme: 'night', stages: [3, 4, 5, 6],
    buys: [{ n: 50 }, { n: 10 }, { n: 3 }, { n: 1 }],
  },
  {
    id: 'legend', name: 'LEGEND EGG', theme: 'sunset', stages: [7, 8, 9, 10],
    buys: [{ n: 10 }, { n: 1 }],
  },
];

export const PASSES = [
  { id: 'hatch2x', name: '2x Hatch Speed', desc: ['Eggs hatch ', '2x', ' faster!'], theme: 'blue', art: 'eggclock' },
  { id: 'money2x', name: 'x2 Money', desc: ['Earn ', '2x', ' Money!'], theme: 'gold', art: 'cash2x' },
  { id: 'vip', name: 'V.I.P', desc: ['VIP tag, ', 'x1.5', ' grow timer and ', 'x1.5', ' money!'], theme: 'gold', art: 'vip' },
  { id: 'starter', name: 'Starter Pack', desc: ['+$50K, ', '+2K Speed', ' and a Legend Egg!'], theme: 'blue', art: 'starter' },
];

export const SPEED_PACKS = [
  { id: 'spd1', add: 1_000, color: ['#2a8aff', '#1a5ab8'] },
  { id: 'spd2', add: 5_000, color: ['#2ac85a', '#16803a'], tag: 'BEST SELLING!' },
  { id: 'spd3', add: 20_000, color: ['#a04aff', '#6a1ad8'] },
  { id: 'spd4', add: 75_000, color: ['#ff7a1a', '#c84a0a'] },
  { id: 'spd5', add: 300_000, color: ['#ff3a3a', '#b81a1a'] },
  { id: 'spd6', add: 1_000_000, color: ['#1ab8c8', '#2a5ad8'], tag: 'BEST DEAL!' },
];

export const CASH_PACKS = [
  { id: 'cash1', add: 250_000, art: 'stack1' },
  { id: 'cash2', add: 2_000_000, art: 'stack2' },
  { id: 'cash3', add: 15_000_000, art: 'stack3' },
  { id: 'cash4', add: 100_000_000, art: 'bag', wide: true },
  { id: 'cash5', add: 250_000_000, art: 'chest', wide: true },
];

// rebirth (like the video of 27 December): needs this much Jump (100, then 1.6x more each time) and
// resets your Jump and your cash; your cash multiplier goes 1x, 1.5x, 2x ... You keep your characters.
export const rebirthNeed = (n) => Math.round((100 * 1.6 ** n) / 10) * 10;
export const rebirthMult = (n) => 1 + n * 0.5;
export const REBIRTH_SKIP_GEMS = 99;

// characters earning at once (more slots cost cash, doubling each time)
export const START_SLOTS = 5;
export const slotPrice = (bought) => 1_000_000 * 2 ** bought;

// the index: the reward for finding a character (stage s, its k-th egg kind)
export const indexReward = (tier, stage, k) => ({ speed: Math.round(40 * stage * (1 + k)), cash: Math.round((tier.rate || 1) * 40) });

// offline earnings: this share of your earnings a second, for up to 8 hours away
export const OFFLINE_SHARE = 0.25;
export const OFFLINE_MAX_SECONDS = 8 * 3600;
export let OFFLINE_10X_GEMS = null;   // (the Gem prices are the server's: see setGemPrices)
export let GROW_ALL_GEMS = null;
// Everything in the popups is bought with the player's own cash. true: the Gem buttons (Bloxity's paid
// coin) come back beside the cash prices in the Gear, Upgrades and Carry shops.
export const GEM_BUTTONS = false;
// doubling the offline earnings: half of what the doubling brings; every growing block ready at once:
// a minute of your income for each
export const offlineDoublePrice = (amount) => Math.max(1, Math.round(amount / 2));
export const growAllPrice = (perSec, n) => Math.max(1_000, Math.round((perSec || 0) * 60)) * n;

// Each trail gives more cash (pct) and x more Jump XP for every bounce (mult). Yours free once you have
// this many rebirths, or for cash at any time. art: the picture's colours (dark, light)
// old: no longer sold (whoever has one keeps it)
export const TRAILS = [
  { id: 'red', name: 'Red Trail', pct: 50, mult: 2, rebirths: 1, cash: 5_000, colors: ['#ff8a6a', '#e8242c'], art: ['#c01208', '#ff0a50'] },
  { id: 'blue', name: 'Blue Trail', pct: 90, mult: 3, rebirths: 2, cash: 160_000, colors: ['#8ff8ff', '#2a6ad8'], art: ['#0c3ab0', '#2ad8ff'] },
  { id: 'gold', name: 'Yellow Trail', pct: 125, mult: 4, rebirths: 3, cash: 5_000_000, colors: ['#fff2a0', '#ffb020'], art: ['#f0b80a', '#fff01a'] },
  { id: 'green', name: 'Green Trail', pct: 175, mult: 8, rebirths: 5, cash: 160_000_000, colors: ['#d8ff8a', '#1ab82a'], art: ['#0c981a', '#b0f06a'] },
  { id: 'rainbow', name: 'Rainbow Trail', pct: 230, mult: 15, rebirths: 7, cash: 5e9, colors: ['#ff4a4a', '#ffb020', '#ffe14a', '#5dff4a', '#4ab4ff', '#b45bff'], art: ['rainbow', '#d8fff0'] },
  { id: 'shadow', name: 'Shadow Trail', pct: 280, mult: 18, rebirths: 9, cash: 160e9, colors: ['#8a8a9a', '#1c1c24'], art: ['#24242c', '#6a6a78'] },
  { id: 'cosmic', name: 'Cosmic Trail', pct: 325, mult: 21, rebirths: 11, cash: 5e12, colors: ['#ff4ab8', '#6a1ad8'], art: ['#6414c8', '#ff3aa8'] },
  { id: 'celestial', name: 'Celestial Trail', pct: 370, mult: 25, rebirths: 13, cash: 160e12, colors: ['#fffbe0', '#ffd86a'], art: ['#ffd86a', '#fff8d0'] },
  { id: 'grey', name: 'Grey Trail', pct: 25, mult: 1.5, old: true, colors: ['#e8ecf4', '#8a8a98'], art: ['#7a7a8a', '#e8ecf4'] },
  { id: 'purple', name: 'Purple Trail', pct: 150, mult: 6, old: true, colors: ['#ff8a2a', '#b45bff'], art: ['#8a2ad8', '#ff8a2a'] },
  { id: 'storm', name: 'Storm Trail', pct: 200, mult: 10, old: true, colors: ['#ffb020', '#4ab4ff'], art: ['#1a6ad8', '#ffb020'] },
  { id: 'toxic', name: 'Toxic Trail', pct: 290, mult: 20, old: true, colors: ['#ffb020', '#3ac81a'], art: ['#2aa81a', '#ffb020'] },
  { id: 'frost', name: 'Frost Trail', pct: 370, mult: 25, old: true, colors: ['#ffb020', '#e8f8ff', '#8ad8ff'], art: ['#5ac0f0', '#ffffff'] },
];

// The Gears shop (like the video): coils, each more Speed while you own it (the best one you pick),
// bought with cash or Gems; wearing one, a jump springs you up again by itself (see COIL_BOUNCES).
// Sold back for GEAR_SELL of its cash price.
export const GEARS = [
  { id: 'rusty', name: 'Rusty Coil', pct: 10, cash: 1_500, color: '#b8693a' },
  { id: 'speed', name: 'Speed Coil', pct: 20, cash: 15_000, color: '#1ab48a' },
  { id: 'swift', name: 'Swift Coil', pct: 40, cash: 3_000_000, color: '#2a5aff' },
  { id: 'rapid', name: 'Rapid Coil', pct: 60, cash: 400_000_000, color: '#2a9aff' },
  { id: 'blitz', name: 'Blitz Coil', pct: 80, cash: 50e9, color: '#2ab42a' },
  { id: 'sonic', name: 'Sonic Coil', pct: 100, cash: 40e12, color: '#d8324a' },
];

export const GEAR_SELL = 0.5;
// What is on your feet makes you run faster, and you feel it at any Speed: at least this much on top of your
// Speed's own pace (up to RUN_MOST x the first pace, so nobody runs through walls)
//   speed: your Speed; shoes: the Speed Shoes (they double it); pct: the coil you wear; skates: the Ice Skates
export const RUN_MOST = 9;
export const PASS_COIL = '#a03aff';   // (the shop's Bouncy Coil: its colour on your feet)
export function runPace(speed, { shoes = false, pct = 0, skates = false } = {}) {
  const own = speedFactor(speed), doubled = speedFactor(speed * (shoes ? 2 : 1) * (1 + pct / 100));
  const felt = own * (shoes ? 1.35 : 1) * (1 + pct / 100);
  return Math.max(doubled, Math.min(RUN_MOST, felt)) * (skates ? 1 + ICE_SKATES.pct / 100 : 1);
}
export const COIL_BOUNCES = 3;   // bounces by itself after each jump with a coil on (Auto Bounce: OFF on the HUD: none)

// The Upgrades stall: more Jump (each buy dearer the more Jump you have; no use past JUMP_MAX: see
// Game.applyJump) and more Speed (5% of what you have)
export const JUMP_MAX = 55 * 150;
export const JUMP_UPS = [
  { id: 'j1', add: 10 },
  { id: 'j5', add: 50 },
  { id: 'j10', add: 100 },
];
export const jumpUpPrice = (jump, add) => Math.round(add * 25 * Math.exp(Math.min(jump, JUMP_MAX) / 400));
export let SPEED_UP_GEMS = null;
export const UP_BULK = 10;       // the orange buttons: this many buys in one go, each at its own price
export const jumpBulkPrice = (jump, add, n = UP_BULK) => { let sum = 0; for (let i = 0; i < n && jump < JUMP_MAX; i++, jump += add) sum += jumpUpPrice(jump, add); return sum; };
export const speedBulk = (speed, n = UP_BULK) => { let add = 0, price = 0; for (let i = 0; i < n; i++) { price += speedUpPrice(speed + add); add += speedUpAdd(speed + add); } return { add, price }; };
export const speedUpAdd = (speed) => Math.max(50, Math.round((speed || 0) * 0.05));
export const speedUpPrice = (speed) => Math.round(speedUpAdd(speed) * 6);

// The Carry shop: each level lets you run faster with a box over your head (level 0: CARRY_SLOW in
// gameData.js), bought in order; the last one and a box no longer slows you at all
export const CARRY_UPS = [
  { speed: 0.84, cash: 10_000 },
  { speed: 0.88, cash: 150_000 },
  { speed: 0.92, cash: 2_500_000 },
  { speed: 0.96, cash: 50_000_000 },
  { speed: 1, cash: 1e9 },
];

// ... and how many lucky blocks you can carry at once: one to start with, one more each time
export const CARRY_MORE = [{ cash: 15_000_000 }, { cash: 400_000_000 }, { cash: 10e9 }];
export const carryCapOf = (meta) => 1 + Math.min(CARRY_MORE.length, meta?.carryMore || 0);

// The Gem prices Boxity really asks ([{ sku, price }], from its Game Store), shown instead of the ones
// above; the price paid is always Boxity's.
export function setGemPrices(list) {
  const p = new Map(list.map((x) => [x.sku, x.price]));
  const put = (item, sku) => { if (Number.isFinite(p.get(sku))) item.gems = p.get(sku); };
  for (const g of GEARS) put(g, `gear_${g.id}`);
  for (const u of JUMP_UPS) put(u, `up_${u.id}`);
  CARRY_MORE.forEach((c, k) => put(c, `carry_${k + 2}`));
  SPEED_UP_GEMS = p.get('up_speed') ?? SPEED_UP_GEMS;
  GROW_ALL_GEMS = p.get('grow_all') ?? GROW_ALL_GEMS;
  OFFLINE_10X_GEMS = p.get('offline_x10') ?? OFFLINE_10X_GEMS;
}

// The Raid shop: paid with Raid Coins or cash (cash; the minutes of income: see raidCash). The coins come with every stolen block you bring home (the later
// its stage, the more) and lie about in World 2
//   kind: mins (of your income) | tiers (a block that holds a hero of this rarity) | stages (a block of
//   these stages) | wheel (yours for good)
export const raidCoinsFor = (stage) => Math.max(1, Math.ceil((stage || 1) / 2));
export const RAID_ITEMS = [
  { id: 'cash20', name: '20 Min of Cash', desc: '20 min of your income', mins: 20, wait: 40 * 60_000, coins: 30, art: 'cash', look: 'mint' },
  { id: 'cash45', name: '45 Min of Cash', desc: '45 min of your income', mins: 45, wait: 90 * 60_000, coins: 60, art: 'cash', look: 'mint' },
  { id: 'secret', name: 'Secret Lucky Block', desc: 'Open it for a Secret character!', rarity: 'Secret', coins: 75, cash: 150_000, art: 'block-secret', look: 'mono' },
  { id: 'cosmic', name: 'Cosmic Lucky Block', desc: 'Open it for a Cosmic character!', rarity: 'Cosmic', coins: 140, cash: 10_000_000, art: 'block-cosmic', look: 'cosmic' },
  { id: 'divine', name: 'Divine Lucky Block', desc: 'Open it for a Stage 10 character!', stages: [10], coins: 240, cash: 250_000_000, art: 'block-divine', look: 'gold' },
  { id: 'wheel', name: 'Raid Wheel', desc: '+30% Luck  +50% Cash', wheel: true, coins: 600, cash: 5_000_000, art: 'wheel', look: 'sky' },
];
// (minutes of income cost 60% of what they bring, like the time skips, and then come back into stock)
export const raidCash = (it, perSec) => it.cash ?? Math.max(1, Math.round((perSec || 0) * it.mins * 60 * 0.6));
export const RAID_WHEEL = { luck: 30, cash: 50 };

// The Winter shop: the Winter Lucky Block (LUCKY_BLOCKS in storeCatalog.js) for Frost Coins or cash,
// and the Ice Skates, faster for good. Every lucky block you open gives FROST_PER_OPEN Frost Coins.
export const FROST_PER_OPEN = 10;
export const WINTER_FROST = 150;
export const ICE_SKATES = { cash: 250_000, pct: 15 };

// The Grades shop: a roll gives a hero a grade, best first here; its number in the save is counted
// from the bottom (gradeNo: 0 none, 1 = C ... 9 = Z+), mult: how much more it earns
export const GRADES = [
  { name: 'Z+', p: 0.005, mult: 20, c: ['#ff5a5a', '#ffe14a', '#4ad8ff', '#c85aff'], edge: '#b84aff' },
  { name: 'Z', p: 0.025, mult: 12, c: ['#2af0a0', '#2a9aff'], edge: '#2ad8a0' },
  { name: 'S+', p: 0.12, mult: 8, c: ['#4ac8ff', '#1a4aff'], edge: '#3a5aff' },
  { name: 'S', p: 0.85, mult: 5, c: ['#ff4a5a', '#e01030'], edge: '#e82a3a' },
  { name: 'A+', p: 3, mult: 3.5, c: ['#ffd84a', '#f09a0a'], edge: '#e8a81a' },
  { name: 'A', p: 9, mult: 2.5, c: ['#ffb04a', '#f0700a'], edge: '#e8801a' },
  { name: 'B+', p: 17, mult: 2, c: ['#d88aff', '#9a3ae8'], edge: '#9a4ae0' },
  { name: 'B', p: 30, mult: 1.5, c: ['#8ae05a', '#3aa82a'], edge: '#4aa83a' },
  { name: 'C', p: 40, mult: 1.2, c: ['#d0d6e0', '#8a92a0'], edge: '#7a8292' },
];
export const gradeOf = (no) => (no > 0 ? GRADES[GRADES.length - no] : null);
export const gradeNo = (i) => GRADES.length - i;
export const GEMS_START = 3;       // Grade Gems to begin with
export const GEMS_PER_QUEST = 2;   // ... for every quest claimed
// Grade Gems for cash: as much as this many seconds of your income
export const gemPrice = (perSec, n = 1) => Math.max(10_000, Math.round((perSec || 0) * 240)) * (n >= 10 ? n * 0.9 : n);

// The Craft bench: any four heroes make one lucky block of about their stage; four of the same rarity
// make a higher one more often. [{ stage, p }] for these heroes' stages
export function craftOdds(stages, same) {
  const base = Math.max(1, Math.min(10, Math.round(stages.reduce((a, x) => a + x, 0) / Math.max(1, stages.length))));
  const out = [];
  (same ? [0.2, 0.6, 0.2] : [0.75, 0.2, 0.05]).forEach((p, i) => {
    const stage = Math.min(10, base + i), had = out.find((o) => o.stage === stage);
    if (had) had.p += p; else out.push({ stage, p });
  });
  return out;
}

export const WORLD2_REBIRTHS = 12;   // the portal to World 2 opens after this many

// the community gift at the FREE chest (claimed once)
export const COMMUNITY_GIFT_SPEED = 1_000;
export const COMMUNITY_GIFT_CASH = 2_500;

// selling at the SELL stall: a character for this many seconds of its earnings, a growing egg for
// a share of what its character would earn
export const petSellValue = (rate) => Math.round(rate * 100);
export const eggSellValue = (tier) => Math.round((tier.rate || 1) * 20);
