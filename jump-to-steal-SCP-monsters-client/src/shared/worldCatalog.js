// What the big Shop window, Base Skins, Quests and the HUD's offers hold (built like the reference
// video of 24 December). Everything here is paid with the player's own cash ($).

import { STORE_PASSES } from './storeCatalog.js';

// ---------------------------------------------------------------- lucky blocks
//   stages: which stages' heroes it can give; x1 / x3 / x9 buys (three and nine come cheaper each)
//   small: one of the three at the top of the shop; the others come further down
const block = (id, name, stages, cash, look) => ({ id, name, stages, ...look, buys: [{ n: 1, cash }, { n: 3, cash: Math.round(cash * 2.5) }, { n: 9, cash: Math.round(cash * 6.6) }] });
export const WORLD_BLOCKS = [
  block('secret', 'Ultimate', [2, 3], 10_000, { small: true, bg: 'linear-gradient(#ffe69a, #ffb49a 48%, #ff6ab0 78%, #f43ab4)' }),
  block('eternal', 'Nightmare', [3, 4], 40_000, { small: true, bg: 'linear-gradient(#f0404a, #ff5a50 55%, #d8303c)' }),
  block('divine', 'Apocalypse', [4, 5], 120_000, { small: true, bg: 'linear-gradient(#ffa04a, #f07030 55%, #e04a34)' }),
  block('ethereal', 'Ethereal', [5, 6], 400_000, { bg: 'linear-gradient(#b8a0ff, #8a5af0 55%, #5a2ac8)' }),
  block('zenith', 'Zenith', [6, 7], 1_500_000, { bg: 'linear-gradient(#a8e4ff, #4a9af0 55%, #2a5ad0)' }),
  block('cosmic', 'Cosmic', [6, 7, 8], 3_000_000, { bg: 'linear-gradient(#ff9af0, #b03af0 55%, #5a18c0)' }),
  block('omniversal', 'Omniversal', [7, 8], 6_000_000, { bg: 'linear-gradient(#ff8ac0, #e03a90 55%, #8a1478)' }),
  block('primordial', 'Primordial', [8, 9], 25_000_000, { bg: 'linear-gradient(#8affd0, #2ab890 55%, #0c7060)' }),
  block('transcendent', 'Transcendent', [9, 10], 100_000_000, { bg: 'linear-gradient(#fff08a, #f8b820 55%, #d07a10)' }),
];

// the shop's wide panel at the top: four heroes and their fixed chances (Luck does not change them)
//   odds: [egg kind, chance]; was: the old price, struck out
export const COOL_BLOCK = {
  id: 'cool', name: 'Cool', odds: [['scroll', 0.5], ['jar', 0.35], ['mask', 0.14], ['shade', 0.01]],
  buys: [{ n: 10, cash: 560_000, was: 750_000 }, { n: 3, cash: 190_000 }, { n: 1, cash: 75_000 }],
};

// every guardian on the track locked in a cage for a while (the HUD's right side)
export const JAIL = { secs: 15, cash: 2_500 };

// ---------------------------------------------------------------- items: a hero, bought outright
export const SHOP_HEROES = [{ tier: 'mask', cash: 150_000 }, { tier: 'shade', cash: 1_500_000 }, { tier: 'blaze', cash: 25_000_000 }];
export const FREE_HERO = 'epic';

// a random hero out of all of them (the button on the right of the HUD); the richer, the rarer
export const RANDOM_HERO = { cash: 25_000, weight: (t) => Math.max(1, t.rate) ** -0.6 };

// ---------------------------------------------------------------- passes (yours forever)
//   the first ones are in STORE_PASSES (storeCatalog.js); these came with this shop
export const MORE_PASSES = [
  { id: 'boxSafe', name: 'Block Protection', desc: '50% chance to keep your block when a guardian hits you!', cash: 500_000 },
  { id: 'rebirth2x', name: 'x2 Rebirths', desc: 'Double your rebirths!', cash: 5_000_000 },
  { id: 'money3x', name: '+3x Money Boost', desc: 'Boost your money even more!', cash: 2_000_000 },
  { id: 'money4x', name: '+4x Money Boost', desc: 'A huge boost for your money!', cash: 20_000_000 },
];
// the passes you can also buy for someone else in your room, always at the full price (the server's
// rooms/trades.js holds the same prices)
export const GIFT_PASSES = ['vip', 'money2x', 'collectAll'];
export const ALL_PASSES = [...STORE_PASSES, ...MORE_PASSES];
export const passById = (id) => ALL_PASSES.find((p) => p.id === id);
// the money passes add up: 2x, 3x and 4x together make 7x
export const moneyPassMult = (p = {}) => 1 + (p.money2x ? 1 : 0) + (p.money3x ? 2 : 0) + (p.money4x ? 3 : 0);

// the deal on the HUD: one pass you have not got is really half price, another one every 5 minutes
export const DEAL_MS = 5 * 60_000;
export function dealOf(passes = {}, now = Date.now()) {
  const id = ALL_PASSES[Math.floor(now / DEAL_MS) % ALL_PASSES.length].id;
  return passes[id] ? null : id;
}
export const passPrice = (p, passes, now) => (dealOf(passes, now) === p.id ? Math.round(p.cash / 2) : p.cash);

// ---------------------------------------------------------------- cash and time skips
// They pay out more than they cost, so each needs time to come back into stock (wait: ms).
const MIN = 60_000;
//   mega: a wide panel of its own in the shop
export const CASH_BAGS = [
  { id: 'b5k', add: 5_000, cash: 3_000, wait: 5 * MIN, art: 'bricks3' },
  { id: 'b25k', add: 25_000, cash: 15_000, wait: 10 * MIN, art: 'bricks6' },
  { id: 'b100k', add: 100_000, cash: 60_000, wait: 20 * MIN, art: 'bricks9' },
  { id: 'b1m', add: 1_000_000, cash: 600_000, was: 900_000, wait: 60 * MIN, art: 'greysafe', mega: 'Mega Cash Pack', tag: 'Insane Value!' },
  { id: 'b10m', add: 10_000_000, cash: 6_000_000, wait: 180 * MIN, art: 'greysafe', mega: 'Giga Cash Pack', tag: 'Best Value!' },
];
// x2 Money for a while (the same clock as the 2x Cash boost: buying again adds more time), and a
// short one for free now and then
export const MONEY_BOOSTS = [{ id: 'm15', name: 'x2 Money 15 min', mins: 15, cash: 12_000 }, { id: 'm60', name: 'x2 Money 1 hour', mins: 60, cash: 40_000 }];
export const FREE_MONEY = { mins: 5, wait: 20 * MIN };
export const freeMoneyLeft = (meta, now = Date.now()) => Math.max(0, (meta?.freeMoneyAt || 0) - now);   // (ms until the next free one)
export const TIME_SKIPS = [
  { id: 't1', hours: 1, name: '1 HOUR', art: 'cash' },
  { id: 't6', hours: 6, name: '6 HOURS', art: 'cashpile' },
  { id: 't12', hours: 12, name: '12 HOURS', art: 'moneybag' },
  { id: 't24', hours: 24, name: '24 HOURS', art: 'moneybag' },
].map((t) => ({ ...t, wait: t.hours * 120 * MIN }));
export const skipAdd = (t, perSec) => Math.max(1, Math.round(perSec * t.hours * 3600));
export const skipPrice = (t, perSec) => Math.max(1, Math.round(skipAdd(t, perSec) * 0.6));

// ---------------------------------------------------------------- base skins
//   pct: more cash while it is on; need: the rarity whose heroes, all found, open it for free
//   look: the frame's colours (see FRAME_LEVELS in Frame.js)
const look = (main, trim, glow, deck, line, edge, carpet, base, rim) => ({ main, trim, glow, deck, line, edge, carpet, base, rim });
export const BASE_SKINS = [
  { id: 'default', name: 'Default', pct: 0, art: 'house', bg: ['#ffce2e', '#f08c14'] },
  { id: 'cosmic', name: 'Cosmic Base', pct: 50, need: 'Common', cash: 500_000, art: 'galaxy', bg: ['#6a12ff', '#d400ff'], look: look('#5a12c8', '#e08aff', '#ff7af0', '#dcc8f8', '#c4a8ec', '#1c0640', ['#c83aff', '#7a12e0'], '#8a1cff', '#f0b0ff') },
  { id: 'divine', name: 'Divine Base', pct: 100, need: 'Uncommon', cash: 5_000_000, art: 'halo', bg: ['#ffd98a', '#f0a83c'], look: look('#f4f0e4', '#ffd24a', '#fff2b0', '#fffaf0', '#f0e2c0', '#8a6a1c', ['#ffd24a', '#f0b020'], '#ffffff', '#ffe89a') },
  { id: 'eternal', name: 'Eternal Base', pct: 150, need: 'Rare', cash: 50_000_000, art: 'hourglass', bg: ['#2f5cff', '#7a4aff'], look: look('#2438d8', '#8ab8ff', '#7ae0ff', '#cfd8fa', '#b0bef0', '#0a1050', ['#5a7aff', '#3048e0'], '#3a5aff', '#b0ccff') },
  { id: 'hacked', name: 'Hacked Base', pct: 200, need: 'Epic', cash: 500_000_000, art: 'chip', bg: ['#1fd812', '#06380a'], look: look('#0c2a12', '#2dff10', '#5aff3a', '#c4e8c4', '#98d098', '#021004', ['#1fd812', '#0c6a10'], '#14501c', '#8aff7a') },
  { id: 'absolute', name: 'Absolute Base', pct: 250, need: 'Legendary', cash: 5e9, art: 'flame', bg: ['#e00c0c', '#4a0000'], look: look('#8a0a10', '#ff5a3a', '#ff3a1a', '#eec8c4', '#dca49c', '#200204', ['#ff2a1a', '#a80c0c'], '#c81414', '#ff9a80') },
  { id: 'transcendent', name: 'Transcendent Base', pct: 300, need: 'Mythic', cash: 50e9, art: 'sun', bg: ['#ffe27a', '#d08a14'], look: look('#d89010', '#fff6c8', '#ffe14a', '#fcf0cc', '#ecd89c', '#4a2c04', ['#ffffff', '#ffe89a'], '#ffb81a', '#fff6c8') },
  { id: 'primordial', name: 'Primordial Base', pct: 350, need: 'Secret', cash: 500e9, art: 'tree', bg: ['#3adf9a', '#0a7a56'], look: look('#2a7a34', '#8affb0', '#2affd8', '#d0ecd0', '#aed4ae', '#0a2a12', ['#1ad8b0', '#0c8a70'], '#3aa844', '#a8ffd8') },
];
export const skinById = (id) => BASE_SKINS.find((s) => s.id === id) || BASE_SKINS[0];

// ---------------------------------------------------------------- quests
//   key: what is counted (Game.bumpQuest); reward: { mins of your cash } | { jump } | { speed } | { block: stages }
export const QUESTS = {
  daily: [
    { id: 'open', key: 'open', n: 10, name: 'Open 10 Lucky Blocks', reward: { mins: 15 } },
    { id: 'jump', key: 'jump', n: 20, name: 'Upgrade your Jump 20 times', reward: { block: [3, 4] } },
    { id: 'steal', key: 'steal', n: 5, name: 'Bring home 5 stolen blocks', reward: { mins: 10 } },
    { id: 'buy', key: 'buy', n: 3, name: 'Buy 3 things in the Shop', reward: { speed: 500 } },
    { id: 'play', key: 'play', n: 20, name: 'Play for 20 minutes', reward: { jump: 50 } },
  ],
  weekly: [
    { id: 'open', key: 'open', n: 60, name: 'Open 60 Lucky Blocks', reward: { mins: 90 } },
    { id: 'steal', key: 'steal', n: 30, name: 'Bring home 30 stolen blocks', reward: { block: [6, 7] } },
    { id: 'jump', key: 'jump', n: 200, name: 'Upgrade your Jump 200 times', reward: { jump: 400 } },
    { id: 'play', key: 'play', n: 120, name: 'Play for 2 hours', reward: { speed: 5_000 } },
  ],
  monthly: [
    { id: 'open', key: 'open', n: 250, name: 'Open 250 Lucky Blocks', reward: { mins: 480 } },
    { id: 'rebirth', key: 'rebirth', n: 1, name: 'Rebirth once', reward: { block: [9, 10] } },
    { id: 'steal', key: 'steal', n: 120, name: 'Bring home 120 stolen blocks', reward: { block: [8, 9] } },
    { id: 'play', key: 'play', n: 600, name: 'Play for 10 hours', reward: { jump: 2_000 } },
  ],
};
// the period a moment falls in and when it ends (UTC: day; week from Monday; calendar month)
export function questPeriod(kind, now = Date.now()) {
  const d = new Date(now), y = d.getUTCFullYear(), m = d.getUTCMonth(), day = d.getUTCDate();
  if (kind === 'monthly') return { id: `${y}-${m}`, end: Date.UTC(y, m + 1, 1) };
  const start = Date.UTC(y, m, day) - (kind === 'weekly' ? ((d.getUTCDay() + 6) % 7) * 86_400_000 : 0);
  return { id: String(start), end: start + (kind === 'weekly' ? 7 : 1) * 86_400_000 };
}
export const questState = (meta, kind) => { const s = meta?.quests?.[kind]; return s && s.id === questPeriod(kind).id ? s : { c: {}, done: {} }; };
export function questsReady(meta) {
  let n = 0;
  for (const kind of Object.keys(QUESTS)) { const s = questState(meta, kind); for (const q of QUESTS[kind]) if (!s.done[q.id] && (s.c[q.key] || 0) >= q.n) n++; }
  return n;
}

// ---------------------------------------------------------------- the rest
// the Index's collection reward: every 10 heroes found (each mutation counts as its own)
export const COLLECT_EVERY = 10;
export const collectReward = (k) => ({ cash: 50_000 * 4 ** Math.min(k, 12), jump: 100 });
// a rebirth without its Jump and without the reset: n = how many rebirths you have
export const rebirthSkipPrice = (n) => 250_000 * 3 ** n;
export const PLAY_BOOST_MAX = 15;      // +1% cash for every minute played this visit
export const FRIEND_BOOST = { invite: 10, each: 5 };   // % cash: for the invite, and for every other player in your room
export const TRADE_MAX = 4;            // heroes a side can put into a trade
