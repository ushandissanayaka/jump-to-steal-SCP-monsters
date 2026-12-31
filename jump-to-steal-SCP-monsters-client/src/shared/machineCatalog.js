// The lobby's machines: the Sun Spinner, the Admin Machine's events and the Craft machine's recipes.
// Everything is paid with the player's own cash (or the Sun Coins that stolen blocks bring in). The
// windows (ui/vid/MachinePops.jsx) show these numbers; systems/Machines.js applies them.

const MIN = 60_000;
const nice = (n) => { const k = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, n))) - 1); return Math.round(n / k) * k; };

// ---------------------------------------------------------------- the Sun Spinner
// Prizes clockwise from the top; p: the chance. The two cash prizes and the spins' price grow with your
// income, and bring back less than spins cost, so buying spins is never free money.
export const SPIN_COINS = 20;      // Sun Coins (raidCoins in the save) for one spin
export const SPIN_FIRST = 1;       // a new player's free spins
export const SPIN_MOST = 60;       // spins kept at once
export const SPIN_MS = 4600;       // how long the wheel turns
export const SPIN_PRIZES = [
  { id: 'block', p: 0.12, name: 'SUNNY', sub: 'Lucky Block', icon: 'block-sunny', stages: [3, 4, 5], hot: true },
  { id: 'cash1', p: 0.3, icon: 'brick', cash: 1 },
  { id: 'luck', p: 0.2, name: 'x2 Luck', icon: 'clover', mins: 5 },
  { id: 'hero', p: 0.05, tier: 'jar', hot: true },
  { id: 'cash2', p: 0.05, icon: 'cashpile', cash: 5 },
  { id: 'jump', p: 0.28, name: '+25 Jump', icon: 'blueshoe', jump: 25 },
];
export const spinPrice = (perSec) => nice(Math.max(3_000, (perSec || 0) * 240));
export const spinCash = (prize, perSec) => nice(spinPrice(perSec) * prize.cash);
export const SPIN_BUYS = [{ n: 3, k: 2.7, was: 3.6 }, { n: 10, k: 8, was: 12 }];
export const spinBuyPrice = (b, perSec) => nice(spinPrice(perSec) * b.k);

// ---------------------------------------------------------------- the Admin Machine
// Each event has to rest (wait) before it can be bought again.
export const ADMIN_EVENTS = [
  { id: 'party', name: 'Dance Party', desc: 'A crowd of characters appears and dances for you! x2 Luck for 5 minutes', icon: 'party', tag: 'Cheap!', tone: 'green', look: 'sand', secs: 60, mins: 3, least: 5_000 },
  { id: 'rain', name: 'Cash Rain', desc: "IT'S RAINING CASH! Run and catch it!", icon: 'cashpile', tag: 'Top Seller!', tone: 'orange', look: 'cream', secs: 40, mins: 5, least: 8_000 },
  { id: 'treasure', name: 'Treasure Hunt', desc: '10 treasure chests appear in the plaza: Speed, Jump and Cash inside!', icon: 'chest', tag: 'Most Popular!', tone: 'rainbow', look: 'wood', secs: 90, mins: 8, least: 15_000 },
].map((e) => ({ ...e, wait: 10 * MIN }));
export const adminPrice = (e, perSec) => nice(Math.max(e.least, (perSec || 0) * e.mins * 60));
export const adminLeft = (e, meta, now = Date.now()) => Math.max(0, (meta?.stock?.[`admin_${e.id}`] || 0) - now);
export const RAIN_BRICKS = 40, RAIN_SHARE = 0.04;   // each brick caught: this share of the event's price
export const CHESTS = 10;

// ---------------------------------------------------------------- the Craft machine
// Three characters of one rarity make a certain character of the next one. Which characters: new ones
// every hour, or at once with Refresh. The first recipe is always there: any four make a Lucky Block.
export const CRAFT_EVERY = 60 * MIN;
export const CRAFT_STEPS = [['Common', 'Uncommon'], ['Uncommon', 'Rare'], ['Rare', 'Epic'], ['Epic', 'Legendary'], ['Legendary', 'Mythic']];
export const craftLeft = (now = Date.now()) => CRAFT_EVERY - (now % CRAFT_EVERY);
export const craftRefreshPrice = (perSec) => nice(Math.max(2_500, (perSec || 0) * 60));
// tiers: every egg kind { id, name }; [{ id: result tier id, from: rarity needed, n }]
export function craftRecipes(tiers, meta, now = Date.now()) {
  let h = Math.floor(now / CRAFT_EVERY) * 7919 + (meta?.craftN || 0) * 104729 + 17;
  return CRAFT_STEPS.map(([from, to]) => {
    const list = tiers.filter((t) => t.name === to);
    h = (Math.imul(h ^ (h >>> 13), 1540483477) >>> 0) + 11;
    return { id: list[h % list.length].id, from, n: 3 };
  });
}
