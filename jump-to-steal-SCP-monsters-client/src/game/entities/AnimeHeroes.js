// The characters that come out of the lucky blocks: 38 of them, women and men, one for every kind of block (see
// ROSTER in Heroes.js: stage by stage, in the order of the stage's block kinds). They are built like the
// track's baddies (HeroForge.js), each with their own hair, clothes and weapon (no two hold the same kind).
// Our own characters: no real ones, names or logos.
//
// The ids are the ones players' saves know: never change them, only what they look like.

import * as THREE from 'three';
import { dressAnime } from './AnimeBody.js';
import { forge } from './HeroForge.js';
import { ARMS } from './HeroArms.js';
import { glowMap } from './Effects.js';

const GOLD = '#f0b830';
// look: see HeroForge.js; aura: the colour of the power burning round both fists
const H = (id, name, look) => ({
  id, name, sup: true, female: !look.male, aura: look.aura || null,
  look: { ...look, id },
  weapon: [look.arm, ['fist', 'arm', 'left'].includes(ARMS[look.arm].pose) ? 'none' : 'hand', '#ffffff'],   // ('hand': they slash with it, see HeroFight.js)
});

export const SUPERS = [
  // ---- stage 1 (6 kinds)
  H('webstrike', 'Sakura Blade', { skin: '#ffe2d6', eye: '#e84a8a', mouth: 'smile', hair: ['#ff8ab8', '#e8609a', '#ffe0ec'], cut: 'pony', gear: ['flower'], top: 'kimono', a: '#ffd0e0', b: '#8a1f4a', t: '#e83a7a', m: GOLD, low: 'hakama', legs: ['#8a1f4a', '#3a1420'], arm: 'katana', wc: { a: '#e83a7a' } }),
  H('arrowhawk', 'Tide Ronin', { male: true, skin: '#eec09a', eye: '#1a7ad8', mouth: 'calm', mark: 'scar', hair: ['#24407a', '#182a54', '#5a9ae8'], cut: 'shaggy', gear: ['kasa'], top: 'kimono', a: '#2458b8', b: '#17254a', t: '#f4f4f8', m: GOLD, low: 'hakama', legs: ['#1c2a4a', '#6a4424'], arm: 'naginata', wc: { a: '#e8322a', b: GOLD } }),
  H('speedbolt', 'Neon Skater', { skin: '#ffdccc', eye: '#10c8e8', mark: 'star', mouth: 'smirk', hair: ['#28d8f0', '#14a8c8', '#ff6ad8'], cut: 'twin', bangs: 'messy', gear: ['phones'], top: 'hoodie', a: '#ff5ac0', b: '#2a1f4a', t: '#5affea', m: '#ffffff', low: 'shorts', legs: ['#2a1f4a', '#ffffff'], arm: 'chakram', wc: { m: '#ffffff', a: '#ff5ac0', g: '#5affea' } }),
  H('shadowcat', 'Midnight Cat', { skin: '#ffe0d0', eye: '#ffc020', mark: 'whiskers', mouth: 'fang', hair: ['#2a2436', '#17121f', '#8a5ac8'], cut: 'bob', bangs: 'blunt', gear: ['cat'], top: 'tech', a: '#2c2638', b: '#17121f', t: '#b06aff', m: GOLD, low: 'shorts', legs: ['#17121f', '#2c2638'], back: ['cattail'], arm: 'claws', wc: { a: '#4a3a6a' } }),
  H('starsentinel', 'Star Knight', { male: true, skin: '#f4c8a4', eye: '#2a7aff', mouth: 'grin', hair: ['#ffd24a', '#e0a020', '#fff2b0'], cut: 'shaggy', bangs: 'parted', top: 'armor', a: '#2f5ae0', b: '#1a2a6a', t: '#ff3a4a', m: '#e8ecf6', low: 'plate', legs: ['#1a2a6a', '#2f5ae0'], back: ['shield'], arm: 'mace', wc: { a: '#ff3a4a' } }),
  H('irontyrant', 'Jade Warlord', { male: true, skin: '#d8a070', eye: '#1ae86a', mouth: 'fang', mark: 'demon', hair: ['#1f4a30', '#123020', '#4aff8a'], cut: 'mane', gear: ['bighorns'], top: 'armor', a: '#1f8a4a', b: '#12301f', t: '#4aff8a', m: GOLD, low: 'plate', legs: ['#12301f', '#1f6a3a'], back: ['cape'], print: ['#0f4a28', '#082414', [['flame', '#1f8a4a', 110, 5], ['flame', '#6affa0', 50, 6]], 'swirls', 'rgba(120,255,170,0.25)'], arm: 'waraxe', wc: { m: '#c8f0d8', a: '#1f8a4a', b: GOLD }, aura: '#5dff8a' }),
  // ---- stage 2 (3 kinds)
  H('ironace', 'Punk Riot', { male: true, skin: '#e0a478', eye: '#ff3a9a', mouth: 'grin', mark: 'star', hair: ['#ff3aa0', '#c81e78', '#ffe04a'], cut: 'mohawk', bangs: 'none', top: 'vest', a: '#1f1b28', b: '#e8e4f0', t: '#ff3aa0', m: '#d8dae4', open: true, glove: '#1f1b28', low: 'trousers', legs: ['#3a4a8a', '#1f1b28'], arm: 'guitar', wc: { a: '#ff3aa0', b: '#ffe04a', m: '#ffffff' } }),
  H('nightwidow', 'Rose Duchess', { skin: '#fff0ea', eye: '#d81a3a', mouth: 'calm', hair: ['#c81e34', '#8a0e20', '#ff7a7a'], cut: 'curls', bangs: 'parted', gear: ['tiara', 'flower'], top: 'dress', a: '#1f1420', b: '#7a0e24', t: '#e8284a', m: GOLD, glove: '#1f1420', low: 'gown', legs: ['#1f1420', '#7a0e24'], back: ['bow'], arm: 'rapier', wc: { a: '#e8284a' } }),
  H('clawfang', 'Sun Monk', { male: true, skin: '#c88a5a', eye: '#d87a10', mouth: 'calm', hair: ['#2a1c14', '#1a100a', '#4a3424'], cut: 'under', bangs: 'none', gear: ['band'], top: 'gi', a: '#ff9a1a', b: '#a83a12', t: '#c8281a', m: GOLD, low: 'hakama', legs: ['#ffb42a', '#6a3a1a'], arm: 'bo', wc: { a: '#a83a12', m: GOLD, b: '#ffe08a' } }),
  // ---- stage 3 (3 kinds)
  H('thunderborn', 'Thunder Smith', { male: true, skin: '#d89a70', eye: '#2a8ae8', mouth: 'grin', mark: 'scar', hair: ['#c8622a', '#8a3a14', '#ffb05a'], cut: 'mane', gear: ['beard', 'goggles'], top: 'vest', a: '#6a4024', b: '#d8c8a8', t: '#ffc23a', m: '#c8ccd8', glove: '#4a2a18', low: 'trousers', legs: ['#4a4650', '#3a2414'], arm: 'hammer', wc: { m: '#8a92a8', a: '#ffc23a', b: '#4a5064', g: '#8af0ff' }, aura: '#8ad8ff' }),
  H('valkyra', 'Sky Valkyr', { skin: '#ffe8dc', eye: '#2a9aff', mouth: 'smile', hair: ['#e4e8f8', '#b8c4e4', '#8ac8ff'], cut: 'braid', gear: ['wings'], top: 'armor', a: '#f4f6ff', b: '#3a6ad8', t: '#3ac0ff', m: '#b8c8e8', low: 'skirt', legs: ['#ffffff', '#5a8ae8'], back: ['wings'], wing: ['#ffffff', '#d8ecff', '#6ab8ff'], arm: 'lance', wc: { a: '#3a6ad8', b: '#3ac0ff' } }),
  H('pantherking', 'Panther Prince', { male: true, skin: '#7a4a2e', eye: '#ffc81e', mouth: 'smirk', mark: 'stripes', hair: ['#f4f0fa', '#c8c0dc', '#ffffff'], cut: 'under', gear: ['cat'], top: 'coat', a: '#3a1f6a', b: '#1a1428', t: '#ffc23a', m: GOLD, open: true, low: 'trousers', legs: ['#1a1428', '#3a1f6a'], back: ['tails', 'cattail'], print: ['#3a1f6a', '#1a1030', [['spike', '#ffc23a', 60, 7]], 'swirls', 'rgba(255,200,80,0.35)'], arm: 'sickles', wc: { m: '#ffd86a', a: '#3a1f6a' } }),
  // ---- stage 4 (3 kinds)
  H('duskwarden', 'Crimson Oni', { male: true, skin: '#e07a60', eye: '#ffd23a', mouth: 'fang', mark: 'demon', hair: ['#f4ece0', '#c8b8a8', '#ff8a4a'], cut: 'mane', gear: ['horns'], horn: '#3a1a14', top: 'gi', a: '#2a1a20', b: '#1a1014', t: '#ffb02a', m: GOLD, low: 'hakama', legs: ['#5a0e18', '#2a1a14'], arm: 'kanabo', wc: { m: '#3a3040', a: '#c8281a' }, aura: '#ff5a2a' }),
  H('stormweaver', 'Fox Maiden', { skin: '#fff0e6', eye: '#ff7a1a', mark: 'whiskers', mouth: 'smile', hair: ['#fbf6f0', '#e0d4cc', '#ff8a3a'], cut: 'long', bangs: 'blunt', gear: ['fox'], top: 'kimono', a: '#ffffff', b: '#d8301e', t: '#ff6a2a', m: GOLD, low: 'gown', legs: ['#ffffff', '#5a2414'], back: ['foxtail'], arm: 'lantern', wc: { a: '#d8301e', b: '#ff6a2a', m: GOLD, g: '#ffd06a' } }),
  H('optix', 'Glacier Lancer', { male: true, skin: '#f4d4c4', eye: '#2ab8f0', mouth: 'calm', hair: ['#bfe8ff', '#7ab8e8', '#ffffff'], cut: 'spiky', gear: ['icecrown'], top: 'uniform', a: '#4a9ae0', b: '#1a3a7a', t: '#e8faff', m: '#d8e8f8', low: 'trousers', legs: ['#1a3a7a', '#e8f4ff'], back: ['cape'], print: ['#e8f8ff', '#8ac8f8', [['spike', '#ffffff', 90, 8]], 'snow', 'rgba(60,140,230,0.6)'], arm: 'icespear', wc: { a: '#1a3a7a', m: '#ffffff', g: '#8ae0ff' } }),
  // ---- stage 5 (3 kinds)
  H('frostlock', 'Leaf Ranger', { skin: '#f8d4b8', eye: '#2aa84a', mouth: 'smirk', mark: 'stripes', hair: ['#8ac83a', '#5a9a24', '#e8f8a0'], cut: 'braid', bangs: 'messy', gear: ['band'], top: 'vest', a: '#2f7a3a', b: '#f0e4c4', t: '#c8e84a', m: '#c89a4a', glove: '#6a4424', low: 'skirt', legs: ['#4a3420', '#6a4424'], back: ['scarf'], arm: 'bow', wc: { a: '#7a4a24', b: '#8ae04a' } }),
  H('phoenixa', 'Phoenix Dancer', { skin: '#ffd8bc', eye: '#ff5a1a', mouth: 'smile', mark: 'drop', hair: ['#ff5a1e', '#d8301a', '#ffe04a'], cut: 'waves', gear: ['tiara'], top: 'dress', a: '#e82a1e', b: '#a81414', t: '#ffc02a', m: GOLD, low: 'gown', legs: [null, '#ffb02a'], back: ['wings'], wing: ['#ff8a1e', '#ff4a1a', '#ffe04a'], arm: 'fans', wc: { a: '#ff5a1e', b: '#ffc02a', m: GOLD }, aura: '#ffb03a' }),
  H('magnar', 'Masked Spirit', { male: true, skin: '#ecc8b0', eye: '#e8a010', mouth: 'smirk', hair: ['#ff8a1e', '#d8600e', '#ffd08a'], cut: 'spiky', gear: ['spirit'], top: 'robe', a: '#1c1a24', b: '#f4f4f8', t: '#c8281e', m: '#d8dae4', low: 'hakama', legs: ['#1c1a24', '#e8e0d0'], back: ['tails'], print: ['#1c1a24', '#0c0a12', [['flame', '#f4f4f8', 70, 6], ['flame', '#c8281e', 34, 7]]], arm: 'cleaver', wc: { m: '#c8ccd8', a: '#c8281e', b: '#1c1a24' } }),
  // ---- stage 6 (3 kinds)
  H('amazonia', 'Blossom Witch', { skin: '#ffe8e0', eye: '#d84ac8', mark: 'star', mouth: 'smile', hair: ['#ffb0e0', '#e88ac8', '#fff0fa'], cut: 'curls', gear: ['witch'], top: 'dress', a: '#f4e4ff', b: '#6a2a8a', t: '#ff7ac8', m: '#ffd86a', low: 'skirt', legs: ['#ffffff', '#6a2a8a'], back: ['cape'], print: ['#8a4ab8', '#4a1f6a', [['leaf', '#ff9ad8', 80, 6], ['leaf', '#fff0fa', 40, 8]], 'swirls', 'rgba(255,200,240,0.35)'], arm: 'broom', wc: { a: '#ff7ac8', b: '#ffd86a', g: '#ffb0f0' } }),
  H('aquaro', 'Captain Coral', { male: true, skin: '#c88a5c', eye: '#1ab8a8', mouth: 'grin', hair: ['#2a2430', '#17121c', '#5a4a5a'], cut: 'mane', gear: ['tricorn', 'patch', 'beard'], top: 'coat', a: '#e84a4a', b: '#f4ecdc', t: '#ffc83a', m: GOLD, low: 'trousers', legs: ['#f4ecdc', '#3a2418'], back: ['tails'], print: ['#e84a4a', '#a8242e', [['wave', '#ffc83a', 60, 5]]], arm: 'anchor', wc: { m: '#5a7a8a', a: GOLD, b: '#c8ccd8' } }),
  H('cursedblade', 'Hex Seamstress', { skin: '#f4e4f0', eye: '#a83aff', mouth: 'smirk', mark: 'demon', hair: ['#5a2a9a', '#3a1670', '#d08aff'], cut: 'hime', bangs: 'blunt', gear: ['starpins'], top: 'dress', a: '#2a1a40', b: '#4a1f7a', t: '#c87aff', m: '#ffd86a', glove: '#2a1a40', low: 'gown', legs: ['#2a1a40', '#17102a'], back: ['bow'], arm: 'scissors', wc: { a: '#a84aff', g: '#d8a0ff' }, aura: '#c07aff' }),
  // ---- stage 7 (4 kinds)
  H('lanterna', 'Rune Knight', { male: true, skin: '#ecc0a0', eye: '#2ad0ff', mouth: 'calm', hair: ['#d8dcec', '#a0a8c8', '#6ad8ff'], cut: 'slick', bangs: 'none', top: 'armor', a: '#3a4470', b: '#1a2040', t: '#4ae0ff', m: '#b8c8e8', low: 'plate', legs: ['#1a2040', '#3a4470'], back: ['cape'], print: ['#1f2a6a', '#0c1234', [['band', '#4ae0ff', 14, 1]], 'cracks', 'rgba(80,220,255,0.7)'], arm: 'runesword', wc: { m: '#c8d4ec', a: '#3a4470', g: '#5ae8ff' } }),
  H('scarlethex', 'Shade Hunter', { male: true, skin: '#e8c4ac', eye: '#8a3aff', mouth: 'calm', hair: ['#1c1a28', '#100e18', '#5a3ac8'], cut: 'shaggy', top: 'coat', a: '#1f1c2c', b: '#2e2a40', t: '#7a3aff', m: '#a8b0c8', glove: '#14121e', low: 'trousers', legs: ['#1c1a28', '#14121e'], back: ['tails', 'scarf'], print: ['#1f1c2c', '#120a2a', [['flame', '#4a1fb8', 110, 5], ['flame', '#a87aff', 54, 6]]], arm: 'daggers', wc: { m: '#3a3450', a: '#14121e', g: '#a86aff' }, aura: '#8a4aff' }),
  H('mystara', 'Cosmic Idol', { skin: '#ffe4ea', eye: '#ff4ad8', mark: 'star', mouth: 'smile', hair: ['#5a3ae8', '#3a1fb0', '#ff8af0'], cut: 'twin', bangs: 'parted', gear: ['tiara', 'starpins'], top: 'dress', a: '#ff8ae8', b: '#3a1f8a', t: '#ffe04a', m: '#ffffff', glove: '#ffffff', low: 'skirt', legs: ['#ffffff', '#ff6ad8'], back: ['butterfly'], arm: 'starrod', wc: { a: '#ff6ad8', b: '#ffffff', m: '#ffe04a', g: '#ffe86a' }, aura: '#ff8af0' }),
  H('nightfang', 'Vampire Queen', { skin: '#f4e6ea', eye: '#ff1a3a', mouth: 'fang', mark: 'drop', hair: ['#1f1822', '#120c14', '#c81e3a'], cut: 'long', bangs: 'parted', gear: ['crown'], top: 'dress', a: '#8a0e24', b: '#1f1420', t: '#ff2a4a', m: GOLD, glove: '#1f1420', low: 'gown', legs: ['#1f1420', '#4a0a18'], back: ['bat'], arm: 'scythe', wc: { m: '#3a2030', a: '#c81e3a', g: '#ff3a5a' } }),
  // ---- stage 8 (5 kinds)
  H('gammoth', 'Cobalt Gunner', { skin: '#ffdcc8', eye: '#2a6aff', mouth: 'smirk', mark: 'stripes', hair: ['#2f6af0', '#1a44b8', '#8ae0ff'], cut: 'sidepony', bangs: 'messy', gear: ['goggles'], top: 'tech', a: '#f4f6ff', b: '#24407a', t: '#ff9a1e', m: '#c8d0e0', low: 'shorts', legs: ['#24407a', '#f4f6ff'], arm: 'cannon', wc: { m: '#5a6a8a', a: '#2f6af0', b: '#ff9a1e', g: '#8af0ff' } }),
  H('crimsongammoth', 'Thunder Wolf', { male: true, skin: '#d8a078', eye: '#ffd81a', mouth: 'fang', mark: 'scar', hair: ['#a8b4d0', '#6a7698', '#ffffff'], cut: 'shaggy', gear: ['wolf'], top: 'vest', a: '#24346a', b: '#1a1f34', t: '#ffe04a', m: '#d8dce8', open: true, glove: '#1a1f34', low: 'trousers', legs: ['#1f2848', '#5a4a3a'], back: ['wolftail', 'drums'], arm: 'boltblade', wc: { a: '#24346a', g: '#ffe84a' }, aura: '#ffe98a' }),
  H('venomaw', 'Hooded Phantom', { male: true, skin: '#d8b4a8', eye: '#c83aff', mouth: 'calm', hair: ['#6a3ad8', '#4a1fa8', '#d8b0ff'], cut: 'hidden', gear: ['hood', 'mask'], maskc: '#17121f', top: 'robe', a: '#3a1f7a', b: '#1f1440', t: '#a86aff', m: '#c8ccd8', low: 'hakama', legs: ['#1f1440', '#17121f'], back: ['cape'], print: ['#3a1f7a', '#170c34', [['flame', '#7a3ae0', 100, 5], ['flame', '#d8a0ff', 46, 6]]], arm: 'chainsickle', wc: { m: '#b8a0e8', a: '#7a3ae0' }, aura: '#b86aff' }),
  H('carnagex', 'Moon Bunny', { skin: '#fff0ea', eye: '#ff5a8a', mouth: 'smile', mark: 'drop', hair: ['#fff4fa', '#e8d0e4', '#ff9ac0'], cut: 'buns', bangs: 'blunt', gear: ['bunny'], top: 'hoodie', a: '#ffffff', b: '#ff9ac0', t: '#7a5aff', m: '#ffe04a', low: 'skirt', legs: ['#ffd0e0', '#ffffff'], back: ['bow'], arm: 'mallet', wc: { a: '#ff8ab8', b: '#ffe04a' } }),
  H('jadegiantess', 'Jade Empress', { skin: '#ffe4d0', eye: '#0ea86a', mouth: 'calm', mark: 'diamond', hair: ['#1f2a28', '#121a18', '#2ae89a'], cut: 'buns', bangs: 'parted', gear: ['crown', 'antlers'], horn: '#2ac88a', top: 'kimono', a: '#12a070', b: '#f4fff8', t: '#ffc83a', m: GOLD, low: 'gown', legs: ['#f4fff8', '#0c6a4a'], back: ['dragon', 'tails'], print: ['#14b880', '#0a6a4a', [['wave', '#ffc83a', 60, 5]], 'scales', 'rgba(255,220,120,0.4)'], arm: 'halberd', wc: { m: '#b0ffd8', a: '#0c6a4a', b: GOLD }, aura: '#4affb0' }),
  // ---- stage 9 (5 kinds)
  H('solaron', 'Ember Swordsman', { male: true, skin: '#e0a880', eye: '#ff4a1a', mouth: 'grin', hair: ['#2a1a1a', '#170c0c', '#ff5a1a'], cut: 'spiky', top: 'coat', a: '#f8f0e4', b: '#2a1a1e', t: '#ff5a1a', m: GOLD, low: 'hakama', legs: ['#2a1a1e', '#e8dcc8'], back: ['cape'], print: ['#fff8ec', '#ffe4b0', [['flame', '#ffb02a', 110, 5], ['flame', '#ff4a1a', 64, 6]]], arm: 'flameblade', wc: { a: '#c8281a', m: GOLD, g: '#ff7a1a' }, aura: '#ff8a3a' }),
  H('thundra', 'Magma Queen', { skin: '#d8946a', eye: '#ffb01a', mouth: 'fang', mark: 'stripes', hair: ['#ff4a14', '#a81e0a', '#ffe04a'], cut: 'pony', bangs: 'messy', gear: ['horns'], horn: '#2a1a1a', top: 'armor', a: '#2e2228', b: '#1a1216', t: '#ff6a1a', m: '#5a4448', low: 'plate', legs: ['#1a1216', '#2e2228'], back: ['panel', 'tails'], print: ['#2a1a1c', '#120a0c', [['flame', '#ff4a14', 90, 5], ['flame', '#ffd23a', 40, 6]], 'cracks', 'rgba(255,130,30,0.8)'], arm: 'doubleaxe', wc: { m: '#4a3a40', a: '#2a1a1c', g: '#ff7a1a' }, aura: '#ff7a2a' }),
  H('hellblaze', 'Blaze Emperor', { male: true, skin: '#ecb88a', eye: '#ff3a1a', mouth: 'smirk', hair: ['#ff8a1a', '#e0480e', '#fff08a'], cut: 'flame', gear: ['crown'], top: 'uniform', a: '#c81e1e', b: '#5a0e14', t: '#fff0c0', m: GOLD, low: 'trousers', legs: ['#ffffff', '#5a0e14'], back: ['cape'], print: ['#c81e1e', '#7a0c14', [['flame', '#ff8a1a', 90, 5], ['flame', '#ffe04a', 44, 6]], 'swirls', 'rgba(255,200,90,0.4)'], arm: 'banner', wc: { m: GOLD, a: '#c81e1e', b: '#ffe04a' }, aura: '#ffb03a' }),
  H('silversurge', 'Solar Priestess', { skin: '#e8b48c', eye: '#ffa01a', mouth: 'smile', mark: 'diamond', hair: ['#fff0b0', '#e8c870', '#ffffff'], cut: 'waves', bangs: 'parted', gear: ['halo', 'tiara'], top: 'robe', a: '#ffffff', b: '#ffd24a', t: '#ff9a1a', m: GOLD, low: 'gown', legs: [null, '#ffd24a'], back: ['wings'], wing: ['#fff8dc', '#ffe08a', '#ffb42a'], arm: 'sunstaff', wc: { m: GOLD, a: '#ffffff', g: '#ffd84a' }, aura: '#ffe88a' }),
  H('mercred', 'Dragon Crest', { male: true, skin: '#ecc0a0', eye: '#ff2a3a', mouth: 'smirk', mark: 'scales', hair: ['#f8f4ee', '#d0c4bc', '#ff3a3a'], cut: 'topknot', gear: ['antlers'], top: 'coat', a: '#c81e2c', b: '#1f1418', t: '#ffc83a', m: GOLD, open: true, glove: '#1f1418', low: 'trousers', legs: ['#f4f0e8', '#c81e2c'], back: ['dragon', 'tails'], print: ['#c81e2c', '#7a0e1a', [['flame', '#ffc83a', 60, 6]], 'scales', 'rgba(255,200,90,0.4)'], arm: 'twinswords', wc: { a: GOLD, g: '#ff5a4a' }, aura: '#ff5a4a' }),
  // ---- stage 10 (3 kinds)
  H('galaxion', 'Crown Prince', { male: true, skin: '#f4d0b4', eye: '#2aa8ff', mouth: 'smirk', hair: ['#5a8aff', '#2f58d8', '#e8f4ff'], cut: 'slick', bangs: 'parted', gear: ['crown'], top: 'uniform', a: '#ffffff', b: '#1a3ac8', t: '#2f6aff', m: GOLD, low: 'plate', legs: ['#1a3ac8', '#ffffff'], back: ['cape'], print: ['#2f58e8', '#12207a', [['spike', '#ffd24a', 60, 8], ['band', '#ffffff', 18, 1]], 'snow', 'rgba(255,230,140,0.6)'], arm: 'crystalsword', wc: { a: '#1a3ac8', m: GOLD, g: '#7ad8ff' }, aura: '#8ad8ff' }),
  H('celestia', 'Celestial Saint', { skin: '#fff0e4', eye: '#e8a81a', mouth: 'calm', mark: 'diamond', hair: ['#fffaf0', '#ecdcb8', '#ffd86a'], cut: 'hime', bangs: 'parted', gear: ['halo'], top: 'dress', a: '#ffffff', b: '#fff0c8', t: '#ffc83a', m: '#5ac8ff', glove: '#ffffff', low: 'gown', legs: ['#ffffff', '#ffc83a'], back: ['sixwings', 'tails'], print: ['#ffffff', '#fff0c8', [['spike', '#ffc83a', 70, 7]], 'swirls', 'rgba(255,200,80,0.35)'], arm: 'grimoire', wc: { a: '#2a6ad8', m: GOLD, g: '#ffe88a' }, aura: '#fff0a0' }),
  H('omegaknight', 'Omega Overlord', { male: true, skin: '#c8a0a8', eye: '#ff2aff', mouth: 'fang', mark: 'demon', hair: ['#231a34', '#120c1c', '#c84aff'], cut: 'mane', gear: ['bighorns', 'crown'], top: 'armor', a: '#241c34', b: '#140e20', t: '#c83aff', m: GOLD, low: 'plate', legs: ['#140e20', '#241c34'], back: ['cape', 'bat'], print: ['#2a1450', '#0c0618', [['flame', '#7a1fd8', 110, 5], ['flame', '#ff7aff', 50, 6]], 'cracks', 'rgba(210,90,255,0.7)'], arm: 'voidsword', wc: { m: '#241c34', a: GOLD, g: '#d84aff' }, aura: '#d86aff' }),
];
export const SUPER_BY_ID = Object.fromEntries(SUPERS.map((s) => [s.id, s]));

// puts a hero's look on them (see Hero.dress in Heroes.js)
export function dressHero(hero) {
  const s = hero.spec, a = hero.avatar;
  hero.capes = dressAnime(a, s.look, SUPERS.indexOf(s) + 1, forge);
  hero.fx = [];
  if (!s.aura) return;
  for (const side of ['L', 'R']) {
    const bone = a.bones?.[`Arm${side}1`];
    if (!bone) continue;
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap(), color: s.aura, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
    // (on the fist: placed like the pieces of the body, in the avatar's frame)
    const holder = new THREE.Group();
    holder.matrixAutoUpdate = false;
    holder.matrix.copy(bone.matrixWorld).invert().multiply(a.root.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(side === 'L' ? 1.8 : -1.8, 2.0, 0.25));
    glow.scale.setScalar(2.6);
    holder.add(glow);
    bone.add(holder);
    hero.fx.push(glow);
  }
}

// every frame: the cape sways, the fists' power pulses (power: 0..1, a blow landing or energy gathering)
export function animateHero(hero, t, lively = false, power = 0) {
  for (const c of hero.capes || []) c.rotation.x = (lively ? 0.16 : 0.12) + Math.sin(t * (lively ? 3 : 1.8) + hero.scale) * (lively ? 0.1 : 0.06);
  (hero.fx || []).forEach((g, i) => g.scale.setScalar(2.6 + Math.sin(t * 5 + i * 2) * 0.35 + power * 2.6));
}
