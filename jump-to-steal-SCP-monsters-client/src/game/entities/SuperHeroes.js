// The superheroes that come out of the lucky blocks: 37 of them, one for every kind of block (see
// ROSTER in Heroes.js: stage by stage, in the order of the stage's block kinds), each different.
// Our own heroes in the styles of the big superhero teams (no real characters, names or logos):
// a web-slinger, a star-shield soldier, a thunder god with a hammer, an amazon with a golden lasso
// and a shield, a green giant and a red giant, a black symbiote, a dark caped knight, a caped
// sun-powered flier, clawed mutants, storm and fire heroines and more, each with their own costume
// and the thing they fight with (hammer, shield, lasso, claws, trident, web, ...).
//
// A hero is the regular Bloxity rig (the same as the players) with a voxel costume fitted onto its
// bones (see Hero.dress in Heroes.js, which calls dressSuper). Coordinates are in the avatar's
// frame: torso x +-1.19, y 2.04..4.08, z +-0.68; the head on Neck1 from y 4.08, about 1.5 tall;
// arms hang from ArmL1 (+x) / ArmR1 (-x) at y 4.09 down to the hand at about -2.1; legs from
// LegL1 / LegR1 at y 2.04 down to the foot at about -2.1. Every piece is built round its bone.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';
import { glowMap } from './Effects.js';
import { canvasTexture } from '../util/canvasText.js';

const shade = (hex, k) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;
const glowMat = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
function glowSprite(color, size, opacity = 0.85) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size);
  return s;
}

// ---------------------------------------------------------------- the roster
// suit, suit2 (side panels / legs), gloves, boots, belt; skin: bare skin (the giants); emblem: [kind,
// colour, back] (null: none); pattern: 'web' | 'stripes' | 'veins' | 'scales' | 'plates' | 'discs';
// head: { kind, color, hair: [colour, 'short' | 'spiky' | 'long'], ... }; cape: colour (scallop:
// a jagged hem); item: [kind, 'hand' | 'back' | 'none', colour]; glow: hands / eyes glow colour;
// bulk: a giant (bigger body, and 1.15 times as big); skirt: colour
const S = (id, name, female, look) => ({ id, name, female, sup: true, ...look, weapon: look.item || ['none', 'none', '#ffffff'] });
export const SUPERS = [
  // ---- stage 1 (5 kinds)
  S('webstrike', 'Webstrike', false, {
    suit: '#d8262e', suit2: '#1a1a22', gloves: '#d8262e', boots: '#d8262e', pattern: 'web', emblem: ['eye8', '#16161c', null],
    head: { kind: 'mask', color: '#d8262e', lens: 'big', web: true }, item: ['web', 'hand', '#ffffff'],
  }),
  S('arrowhawk', 'Arrowhawk', false, {
    suit: '#2a7a3a', suit2: '#1e4a26', gloves: '#5a3a1e', boots: '#5a3a1e', belt: '#5a3a1e', emblem: ['arrow', '#ffd23a', '#1e4a26'],
    head: { kind: 'hood', color: '#2a7a3a', hair: ['#e0b860', 'short'], domino: '#1e4a26' }, item: ['bow', 'back', '#8a5a2a'],
  }),
  S('speedbolt', 'Speedbolt', false, {
    suit: '#e02020', gloves: '#e02020', boots: '#ffd23a', belt: '#ffd23a', emblem: ['bolt', '#ffd23a', '#ffffff'],
    head: { kind: 'cowl', color: '#e02020', bolts: '#ffd23a' }, item: ['lightning', 'none', '#ffe14a'], glow: '#ffe14a',
  }),
  S('shadowcat', 'Shadowcat', true, {
    suit: '#1e1e28', gloves: '#16161c', boots: '#16161c', belt: '#8a8a98', emblem: null,
    head: { kind: 'cowl', color: '#1e1e28', ears: 'cat', hair: ['#16161c', 'long'], goggles: '#5ff4ff' }, item: ['whip', 'hand', '#3a2a1a'],
  }),
  S('starsentinel', 'Star Sentinel', false, {
    suit: '#1f4ad8', suit2: '#d8262e', gloves: '#c81e28', boots: '#c81e28', belt: '#8a5a2a', pattern: 'stripes', emblem: ['star', '#ffffff', '#1f4ad8'],
    head: { kind: 'helm', color: '#1f4ad8', wings: '#ffffff', letter: '#ffffff' }, item: ['starShield', 'arm', '#d8262e'],
  }),
  // the Iron Tyrant (stage 1's Mythic block): a scheming armoured ruler: an iron suit of plates, a
  // riveted iron mask with glowing green eyes under a deep green hood, a green tunic and cape, a
  // gold pouch belt, and green sorcery crackling round both hands
  S('irontyrant', 'Iron Tyrant', false, {
    suit: '#8a919c', suit2: '#5a616c', gloves: '#6e7682', boots: '#6e7682', belt: '#a8822a', pattern: 'plates', emblem: null,
    head: { kind: 'ironhood', mask: '#a4abb6', hood: '#1f6b2f' }, cape: '#1f6b2f', skirt: '#1f6b2f',
    item: ['magic', 'none', '#5dff6a'], glow: '#5dff6a',
  }),
  // ---- stage 2 (3)
  S('ironace', 'Iron Ace', false, {
    armor: true, suit: '#c8161e', suit2: '#f2b42a', gloves: '#c8161e', boots: '#c8161e', emblem: null,
    head: { kind: 'armorhelm', color: '#c8161e', face: '#f2b42a' }, item: ['repulsor', 'none', '#bff8ff'], glow: '#bff8ff',
  }),
  S('nightwidow', 'Night Widow', true, {
    suit: '#16161c', gloves: '#16161c', boots: '#16161c', belt: '#c8c8d4', emblem: ['hourglass', '#e02a2a', '#16161c'],
    head: { kind: 'hair', hair: ['#c8381e', 'long'] }, item: ['batons', 'hand', '#5ff4ff'], glow: '#5ff4ff',
  }),
  S('clawfang', 'Clawfang', false, {
    suit: '#ffcf1a', suit2: '#1f3aa8', gloves: '#1f3aa8', boots: '#1f3aa8', belt: '#e02a2a', pattern: 'tiger', emblem: null,
    head: { kind: 'mask', color: '#ffcf1a', fins: '#16161c', lens: 'narrow', open: true }, item: ['claws', 'none', '#e0e6f0'],
  }),
  // ---- stage 3 (3)
  S('thunderborn', 'Thunderborn', false, {
    suit: '#3a3e4c', suit2: '#5a6070', gloves: '#3a3e4c', boots: '#3a3e4c', belt: '#c8c8d4', pattern: 'discs', emblem: null,
    head: { kind: 'winged', color: '#c8ccd8', hair: ['#f0c040', 'long'], beard: '#d8a030' }, cape: '#c8161e', item: ['hammer', 'hand', '#b8c0cc'], glow: '#9ad8ff',
  }),
  S('valkyra', 'Valkyra', true, {
    suit: '#e8ecf4', suit2: '#3a4a7a', gloves: '#3a4a7a', boots: '#3a4a7a', belt: '#ffd23a', pattern: 'plates', emblem: null,
    head: { kind: 'winged', color: '#e8ecf4', hair: ['#16161c', 'long'] }, cape: '#2a3a8a', item: ['sword', 'hand', '#d8dee8'], skirt: '#3a4a7a',
  }),
  S('pantherking', 'Panther King', false, {
    suit: '#1a1a22', gloves: '#1a1a22', boots: '#1a1a22', pattern: 'necklace', emblem: null,
    head: { kind: 'mask', color: '#1a1a22', ears: 'cat', lens: 'white', trim: '#b8bcc8' }, item: ['claws', 'none', '#b8bcc8'], glow: '#b07aff',
  }),
  // ---- stage 4 (3)
  S('duskwarden', 'Duskwarden', false, {
    suit: '#5a5e6a', gloves: '#16161c', boots: '#16161c', belt: '#ffcf1a', emblem: ['moon', '#16161c', '#ffcf1a'],
    head: { kind: 'cowl', color: '#16161c', ears: 'tall', lens: 'white' }, cape: '#16161c', scallop: true, item: ['darts', 'hand', '#16161c'],
  }),
  S('stormweaver', 'Stormweaver', true, {
    suit: '#16161c', gloves: '#16161c', boots: '#16161c', belt: '#ffd23a', emblem: ['bolt', '#ffd23a', '#16161c'],
    head: { kind: 'hair', hair: ['#f4f6ff', 'long'], tiara: '#ffd23a' }, cape: '#5a5e6a', item: ['lightning', 'none', '#bfe8ff'], glow: '#bfe8ff',
  }),
  S('optix', 'Optix', false, {
    suit: '#1f3aa8', suit2: '#ffcf1a', gloves: '#ffcf1a', boots: '#ffcf1a', belt: '#e02a2a', emblem: ['ring', '#e02a2a', '#16161c'],
    head: { kind: 'visor', hair: ['#5a3a1e', 'short'], visor: '#ff2a3a' }, item: ['beam', 'none', '#ff2a3a'], glow: '#ff2a3a',
  }),
  // ---- stage 5 (3)
  S('frostlock', 'Frostlock', false, {
    suit: '#9ad8ff', suit2: '#e8f8ff', gloves: '#e8f8ff', boots: '#e8f8ff', pattern: 'ice', emblem: ['flake', '#ffffff', '#3a8ad8'],
    head: { kind: 'mask', color: '#bfe8ff', lens: 'glow', crystal: true }, item: ['ice', 'none', '#bfe8ff'], glow: '#bfe8ff',
  }),
  S('phoenixa', 'Phoenixa', true, {
    suit: '#2aa84a', suit2: '#ffd23a', gloves: '#ffd23a', boots: '#ffd23a', belt: '#ffd23a', emblem: ['flame', '#ffd23a', '#e02a2a'],
    head: { kind: 'hair', hair: ['#e0401a', 'long'], domino: '#ffd23a' }, cape: '#ff7a1a', item: ['fire', 'none', '#ff8a1a'], glow: '#ff8a1a',
  }),
  S('magnar', 'Magnar', false, {
    suit: '#c8161e', suit2: '#6a2ab8', gloves: '#6a2ab8', boots: '#6a2ab8', belt: '#6a2ab8', emblem: ['magnet', '#e8e8ee', '#6a2ab8'],
    head: { kind: 'crest', color: '#c8161e' }, cape: '#6a2ab8', item: ['magnet', 'none', '#c07aff'], glow: '#c07aff',
  }),
  // ---- stage 6 (3)
  S('amazonia', 'Amazonia', true, {
    suit: '#c8161e', suit2: '#ffd23a', gloves: '#ffd23a', boots: '#c8161e', belt: '#ffd23a', emblem: ['wings', '#ffd23a', null],
    head: { kind: 'hair', hair: ['#16161c', 'long'], tiara: '#ffd23a', star: '#e02a2a' }, skirt: '#1f3aa8', skirtStars: true, bracers: '#e8e8ee',
    item: ['lasso', 'hand', '#ffd23a'], back: ['roundShield', '#c8a028'], glow: '#ffe14a',
  }),
  S('aquaro', 'Aquaro', false, {
    suit: '#ff8a1a', suit2: '#2aa84a', gloves: '#2aa84a', boots: '#2aa84a', belt: '#ffd23a', pattern: 'scales', emblem: null,
    head: { kind: 'hair', hair: ['#e8c060', 'long'], beard: '#d8a840' }, item: ['trident', 'hand', '#ffd23a'], glow: '#5ff4ff',
  }),
  S('cursedblade', 'Hexblade', false, {
    suit: '#3a1a6a', suit2: '#16161c', gloves: '#16161c', boots: '#16161c', belt: '#c8a028', emblem: ['eye', '#c07aff', '#16161c'],
    head: { kind: 'hood', color: '#2a1050', glowEyes: '#c07aff' }, cape: '#2a1050', item: ['scythe', 'back', '#c07aff'], glow: '#c07aff',
  }),
  // ---- stage 7 (4)
  S('lanterna', 'Lanterna', false, {
    suit: '#1fa83a', suit2: '#16161c', gloves: '#f4f4f8', boots: '#16161c', emblem: ['ring', '#ffffff', '#16161c'],
    head: { kind: 'hair', hair: ['#5a3a1e', 'short'], domino: '#1fa83a' }, item: ['ring', 'none', '#5dff4a'], glow: '#5dff4a',
  }),
  S('scarlethex', 'Scarlet Hex', true, {
    suit: '#a8101e', suit2: '#5a0a14', gloves: '#a8101e', boots: '#5a0a14', belt: '#5a0a14', emblem: null,
    head: { kind: 'hair', hair: ['#a83a1e', 'long'], crownH: '#c8161e' }, cape: '#c8161e', item: ['magic', 'none', '#ff3a6a'], glow: '#ff3a6a',
  }),
  S('mystara', 'Mystara', true, {
    suit: '#1f3a8a', suit2: '#5a3a1e', gloves: '#ffd23a', boots: '#5a3a1e', belt: '#ffd23a', emblem: ['eye', '#ffd23a', '#1f3a8a'],
    head: { kind: 'hair', hair: ['#16161c', 'long'] }, cape: '#c8161e', collar: true, item: ['runes', 'none', '#ffa83a'], glow: '#ffa83a',
  }),
  S('nightfang', 'Nightfang', false, {
    suit: '#2a2a34', suit2: '#8a101e', gloves: '#16161c', boots: '#16161c', belt: '#8a101e', emblem: ['claw', '#e02a2a', '#16161c'],
    head: { kind: 'mask', color: '#2a2a34', lens: 'red', horns: '#8a101e' }, cape: '#5a0a14', scallop: true, item: ['twinSwords', 'back', '#d8dee8'],
  }),
  // ---- stage 8 (5)
  S('gammoth', 'Gammoth', false, {
    bulk: true, skin: '#4ab83a', suit: '#4ab83a', suit2: '#6a2a9a', gloves: '#4ab83a', boots: '#4ab83a', shorts: '#6a2a9a', emblem: null,
    head: { kind: 'giant', color: '#4ab83a', hair: ['#16161c', 'short'] }, item: ['fists', 'none', '#7aff5a'],
  }),
  S('crimsongammoth', 'Crimson Gammoth', false, {
    bulk: true, skin: '#d8262e', suit: '#d8262e', suit2: '#16161c', gloves: '#d8262e', boots: '#d8262e', shorts: '#16161c', emblem: null, belt: '#5a5e6a',
    head: { kind: 'giant', color: '#d8262e', hair: ['#16161c', 'short'], eyes: '#ffd23a' }, item: ['fists', 'none', '#ffb03a'], glow: '#ff6a2a',
  }),
  S('venomaw', 'Venomaw', false, {
    bulk: true, suit: '#101016', gloves: '#101016', boots: '#101016', pattern: 'veins', emblem: ['fang', '#f4f4f8', null],
    head: { kind: 'symbiote', color: '#101016' }, item: ['tendrils', 'none', '#101016'],
  }),
  S('carnagex', 'Carnagex', false, {
    suit: '#c8101e', gloves: '#c8101e', boots: '#c8101e', pattern: 'veins', veins: '#16161c', emblem: null,
    head: { kind: 'symbiote', color: '#c8101e', streak: '#16161c' }, item: ['tendrils', 'none', '#c8101e'],
  }),
  S('jadegiantess', 'Jade Giantess', true, {
    skin: '#4ab83a', suit: '#6a2a9a', suit2: '#f4f4f8', gloves: '#4ab83a', boots: '#6a2a9a', belt: '#f4f4f8', emblem: null,
    head: { kind: 'giant', color: '#4ab83a', hair: ['#16161c', 'long'], soft: true }, item: ['fists', 'none', '#7aff5a'],
  }),
  // ---- stage 9 (5)
  S('solaron', 'Solaron', false, {
    suit: '#1f4ad8', gloves: '#1f4ad8', boots: '#c8161e', belt: '#ffd23a', shorts: '#c8161e', emblem: ['sun', '#ffd23a', '#c8161e'],
    head: { kind: 'hair', hair: ['#16161c', 'short'], curl: true }, cape: '#c8161e', item: ['heatEyes', 'none', '#ff3a2a'], glow: '#ff3a2a',
  }),
  S('thundra', 'Thundra', true, {
    suit: '#3a3e4c', suit2: '#c8ccd8', gloves: '#3a3e4c', boots: '#3a3e4c', belt: '#ffd23a', pattern: 'discs', emblem: null,
    head: { kind: 'winged', color: '#c8ccd8', hair: ['#ffe08a', 'long'] }, cape: '#c8161e', skirt: '#3a3e4c', item: ['hammer', 'hand', '#c8ccd8'], glow: '#9ad8ff',
  }),
  S('hellblaze', 'Hellblaze', false, {
    suit: '#2a1e16', suit2: '#16161c', gloves: '#16161c', boots: '#16161c', belt: '#8a8a98', pattern: 'jacket', emblem: null,
    head: { kind: 'skull' }, item: ['chain', 'hand', '#ff8a1a'], glow: '#ff8a1a',
  }),
  S('silversurge', 'Silver Surge', false, {
    suit: '#d8dee8', gloves: '#d8dee8', boots: '#d8dee8', emblem: null, chrome: true,
    head: { kind: 'bald', color: '#d8dee8' }, item: ['board', 'back', '#d8dee8'], glow: '#bff8ff',
  }),
  S('mercred', 'Merc Red', false, {
    suit: '#c8161e', suit2: '#16161c', gloves: '#16161c', boots: '#16161c', belt: '#3a3a44', emblem: ['ring', '#16161c', '#c8161e'],
    head: { kind: 'mask', color: '#c8161e', lens: 'patch' }, item: ['twinSwords', 'back', '#d8dee8'],
  }),
  // ---- stage 10 (3)
  S('galaxion', 'Galaxion', false, {
    bulk: true, skin: '#7a5aa8', suit: '#2a50b8', suit2: '#ffcf1a', gloves: '#7a5aa8', boots: '#ffcf1a', belt: '#ffcf1a', pattern: 'plates', emblem: null,
    head: { kind: 'giant', color: '#7a5aa8', helmet: '#ffcf1a', chin: true }, item: ['gauntlet', 'none', '#ffcf1a'], glow: '#ffffff',
  }),
  S('celestia', 'Celestia', true, {
    suit: '#f8f6ff', suit2: '#ffd23a', gloves: '#ffd23a', boots: '#ffd23a', belt: '#ffd23a', emblem: ['sun', '#ffd23a', '#f8f6ff'],
    head: { kind: 'hair', hair: ['#fff0b0', 'long'], halo: '#ffe14a' }, cape: '#ffd23a', item: ['staff', 'hand', '#ffe14a'], glow: '#ffe14a',
  }),
  S('omegaknight', 'Omega Knight', false, {
    suit: '#16161c', suit2: '#8a3aff', gloves: '#8a3aff', boots: '#16161c', belt: '#ffd23a', pattern: 'plates', emblem: ['star', '#c07aff', '#16161c'],
    head: { kind: 'armorhelm', color: '#16161c', face: '#8a3aff', horns: '#ffd23a' }, cape: '#8a3aff', item: ['sword', 'hand', '#c07aff'], glow: '#c07aff',
  }),
];
export const SUPER_BY_ID = Object.fromEntries(SUPERS.map((s) => [s.id, s]));

// ---------------------------------------------------------------- chest emblems (canvas pictures)
const emblemCache = new Map();
function emblemTexture(kind, color, back) {
  const key = `${kind}|${color}|${back}`;
  if (emblemCache.has(key)) return emblemCache.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const m = 64;
  if (back) {
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(m, m, 62, 0, Math.PI * 2); g.fill();
    g.fillStyle = back;
    g.beginPath(); g.arc(m, m, 55, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = color;
  g.strokeStyle = color;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const poly = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
  const star = (cx, cy, R, r) => poly([...Array(10)].map((_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r : R; return [cx + Math.cos(a) * k, cy + Math.sin(a) * k]; }));
  if (kind === 'star') star(m, m + 3, 44, 18);
  else if (kind === 'bolt') poly([[74, 12], [36, 70], [60, 70], [48, 116], [94, 52], [68, 52], [82, 12]]);
  else if (kind === 'sun') {
    g.beginPath(); g.arc(m, m, 22, 0, Math.PI * 2); g.fill();
    g.lineWidth = 9;
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; g.beginPath(); g.moveTo(m + Math.cos(a) * 31, m + Math.sin(a) * 31); g.lineTo(m + Math.cos(a) * 46, m + Math.sin(a) * 46); g.stroke(); }
  } else if (kind === 'moon') {
    g.beginPath(); g.arc(m, m, 40, 0, Math.PI * 2); g.fill();
    g.fillStyle = back || '#000'; g.beginPath(); g.arc(m + 20, m - 12, 34, 0, Math.PI * 2); g.fill();
  } else if (kind === 'ring') {
    g.lineWidth = 14; g.beginPath(); g.arc(m, m, 32, 0, Math.PI * 2); g.stroke();
    g.fillRect(m - 7, m - 48, 14, 96);
  } else if (kind === 'flame') {
    g.beginPath(); g.moveTo(m, 14); g.bezierCurveTo(100, 54, 96, 104, m, 112); g.bezierCurveTo(32, 104, 28, 64, 50, 46); g.bezierCurveTo(52, 66, 60, 70, 64, 72); g.bezierCurveTo(70, 52, 54, 34, m, 14); g.fill();
  } else if (kind === 'wings') {   // two gold wings meeting in the middle, across the chest
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(m, 70);
      g.bezierCurveTo(m + s * 30, 40, m + s * 50, 34, m + s * 62, 30);
      g.lineTo(m + s * 54, 50); g.lineTo(m + s * 60, 52); g.lineTo(m + s * 46, 66); g.lineTo(m + s * 50, 70); g.lineTo(m + s * 30, 80);
      g.closePath(); g.fill();
    }
  } else if (kind === 'eye') {
    g.beginPath(); g.ellipse(m, m, 46, 26, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = back || '#000'; g.beginPath(); g.arc(m, m, 15, 0, Math.PI * 2); g.fill();
  } else if (kind === 'claw') {
    g.lineWidth = 11;
    for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(m + i * 24 - 12, 22); g.lineTo(m + i * 24 + 12, 106); g.stroke(); }
  } else if (kind === 'arrow') {
    g.lineWidth = 10; g.beginPath(); g.moveTo(30, 98); g.lineTo(90, 38); g.stroke();
    poly([[100, 28], [70, 36], [92, 58]]);
  } else if (kind === 'hourglass') {
    poly([[42, 26], [86, 26], [64, 62]]); poly([[42, 102], [86, 102], [64, 66]]);
  } else if (kind === 'flake') {
    g.lineWidth = 8;
    for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; g.beginPath(); g.moveTo(m - Math.cos(a) * 44, m - Math.sin(a) * 44); g.lineTo(m + Math.cos(a) * 44, m + Math.sin(a) * 44); g.stroke(); }
  } else if (kind === 'magnet') {
    g.lineWidth = 18; g.beginPath(); g.arc(m, 58, 28, Math.PI, 0, true); g.stroke();
    g.fillRect(m - 37, 54, 18, 30); g.fillRect(m + 19, 54, 18, 30);
  } else if (kind === 'fang') {   // a white jagged splat across the chest
    poly([[64, 30], [76, 52], [110, 40], [84, 66], [104, 100], [66, 78], [28, 104], [46, 66], [16, 42], [52, 52]]);
  } else if (kind === 'eye8') {   // a small dark eight-legged mark
    g.beginPath(); g.ellipse(m, 56, 9, 13, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(m, 80, 11, 16, 0, 0, Math.PI * 2); g.fill();
    g.lineWidth = 5;
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      g.beginPath(); g.moveTo(m + s * 6, 60 + i * 7); g.lineTo(m + s * 28, 44 + i * 14); g.lineTo(m + s * 34, 56 + i * 16); g.stroke();
    }
  }
  const tex = canvasTexture(c);
  emblemCache.set(key, tex);
  return tex;
}
function emblemPlane(kind, color, back, size) {
  return new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: emblemTexture(kind, color, back), transparent: true, alphaTest: 0.1 }));
}

// the star shield's face: red, white, red rings and a blue middle with a white star
let shieldTex;
function starShieldTexture() {
  if (shieldTex) return shieldTex;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const m = 128;
  for (const [r, col] of [[128, '#c8161e'], [104, '#f4f4f8'], [80, '#c8161e'], [58, '#1f4ad8']]) {
    const gr = g.createRadialGradient(m - 30, m - 30, 4, m, m, r);
    gr.addColorStop(0, shade(col, 1.25)); gr.addColorStop(1, col);
    g.fillStyle = gr; g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = '#ffffff';
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? 21 : 52; g.lineTo(m + Math.cos(a) * k, m + Math.sin(a) * k); }
  g.closePath(); g.fill();
  shieldTex = canvasTexture(c);
  return shieldTex;
}

// ---------------------------------------------------------------- hair
function hairPiece(color, style) {
  const v = new Voxels();
  const dark = shade(color, 0.8);
  if (style === 'long') {
    v.box(0, 1.15, -0.05, 1.58, 0.42, 1.6, color);
    for (let k = 0; k < 5; k++) v.box(-0.56 + k * 0.28, 0.92 - (k % 2) * 0.08, 0.73, 0.3, 0.4, 0.12, k % 2 ? dark : color);
    for (const s of [-1, 1]) v.box(s * 0.8, -0.9, 0.12, 0.2, 2.2, 0.75, color);
    v.box(0, -2.2, -0.84, 1.62, 3.5, 0.28, color);
    v.box(0, -2.1, -1.0, 1.2, 3.1, 0.08, dark);
  } else if (style === 'spiky') {
    v.box(0, 1.15, -0.05, 1.56, 0.4, 1.58, color);
    v.box(0, 0.35, -0.72, 1.56, 1.1, 0.2, color);
    for (let k = 0; k < 5; k++) v.box(-0.6 + k * 0.3, 1.35 + (k % 2) * 0.18, 0.3 - (k % 3) * 0.3, 0.32, 0.55, 0.42, k % 2 ? dark : color, { rx: -0.5, rz: (k - 2) * 0.18 });
  } else {
    v.box(0, 1.18, -0.05, 1.54, 0.36, 1.56, color);
    v.box(0, 0.35, -0.72, 1.54, 1.05, 0.2, color);
    for (const s of [-1, 1]) v.box(s * 0.75, 0.55, -0.1, 0.12, 0.85, 1.3, color);
    v.box(-0.2, 1.08, 0.7, 1.0, 0.28, 0.12, color, { rz: 0.2 });
  }
  return v.mesh();
}

// ---------------------------------------------------------------- the head
// (fx: glows to pulse { sprite, base, rate, jitter })
function headPiece(h, c, fx) {
  const g = new THREE.Group();
  const v = new Voxels();
  const col = h.color || c.suit;
  const add = (m) => { g.add(m); return m; };
  const cover = (color, inset = 0) => v.box(0, -0.06, 0, 1.66 - inset, 1.62 - inset, 1.66 - inset, color);
  const hair = () => h.hair && add(hairPiece(h.hair[0], h.hair[1]));
  const domino = (color) => {
    v.box(0, 0.6, 0.73, 1.54, 0.38, 0.1, color);
    for (const s of [-1, 1]) v.box(s * 0.3, 0.67, 0.79, 0.34, 0.2, 0.03, '#ffffff', { plain: true });
  };
  const glowEyes = (color, y = 0.72, w = 0.36, z = 0.85) => {
    for (const s of [-1, 1]) {
      const e = add(new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.04), glowMat(color)));
      e.position.set(s * 0.3, y, z);
      e.rotation.z = s * -0.12;
    }
    const halo = add(glowSprite(color, 1.3, 0.5));
    halo.position.set(0, y, z + 0.1);
    fx.push({ sprite: halo, base: 1.3, rate: 3 });
  };
  const k = h.kind;
  if (k === 'hair' || k === 'visor') {
    hair();
    if (h.domino) domino(h.domino);
    if (k === 'visor') {
      v.box(0, 0.58, 0.72, 1.62, 0.36, 0.14, '#5a5e6a');
      const band = add(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 0.05), glowMat(h.visor)));
      band.position.set(0, 0.76, 0.82);
      const halo = add(glowSprite(h.visor, 1.8, 0.7));
      halo.position.set(0, 0.76, 0.95);
      fx.push({ sprite: halo, base: 1.8, rate: 4 });
    }
    if (h.beard) { v.box(0, -0.06, 0.55, 1.3, 0.55, 0.3, h.beard); v.box(0, 0.3, 0.74, 0.7, 0.12, 0.05, h.beard); }
    if (h.tiara) {
      v.box(0, 1.08, 0.1, 1.62, 0.18, 1.52, h.tiara);
      v.box(0, 1.08, 0.78, 0.5, 0.42, 0.06, h.tiara, { rz: Math.PI / 4 });
      if (h.star) v.box(0, 1.16, 0.82, 0.26, 0.26, 0.04, h.star, { rz: Math.PI / 4, plain: true });
    }
    if (h.crownH) {   // a tall pointed headpiece (the hex sorceress)
      v.box(0, 1.0, 0.72, 1.4, 0.3, 0.12, h.crownH);
      v.box(0, 1.1, 0.74, 0.5, 0.9, 0.1, h.crownH, { rz: Math.PI / 4 });
      for (const s of [-1, 1]) v.box(s * 0.55, 1.15, 0.7, 0.2, 0.7, 0.1, h.crownH, { rz: s * 0.4 });
    }
    if (h.curl) v.box(0.1, 1.0, 0.78, 0.2, 0.36, 0.08, h.hair[0], { rz: 0.5 });
    if (h.halo) {
      const ring = add(new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.09, 8, 32), glowMat(h.halo)));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 2.0;
      const s = add(glowSprite(h.halo, 2.6, 0.6));
      s.position.y = 2.0;
      fx.push({ sprite: s, base: 2.6, rate: 2 });
    }
  } else if (k === 'mask') {
    if (h.open) { hair(); v.box(0, 0.4, 0, 1.68, 1.2, 1.68, col); }   // (an open mask: the mouth and chin bare)
    else cover(col);
    const ln = h.lens;
    if (ln === 'big' || ln === 'white') {
      for (const s of [-1, 1]) {
        v.box(s * 0.36, 0.58, 0.84, 0.56, 0.48, 0.04, '#16161c', { rz: s * -0.45 });
        v.box(s * 0.36, 0.62, 0.86, 0.44, 0.34, 0.03, '#f4f8ff', { rz: s * -0.45, plain: true });
      }
    } else if (ln === 'narrow') {
      for (const s of [-1, 1]) v.box(s * 0.32, 0.72, 0.86, 0.4, 0.14, 0.03, '#f4f8ff', { rz: s * -0.3, plain: true });
    } else if (ln === 'red') {
      glowEyes('#ff2a2a');
    } else if (ln === 'glow') {
      glowEyes(c.glow || '#bfe8ff');
    } else if (ln === 'patch') {
      for (const s of [-1, 1]) {
        v.box(s * 0.36, 0.5, 0.84, 0.6, 0.62, 0.04, '#16161c');
        v.box(s * 0.36, 0.66, 0.86, 0.26, 0.16, 0.03, '#f4f8ff', { plain: true });
      }
    }
    if (h.web) for (let i = -2; i <= 2; i++) {
      v.box(i * 0.32, -0.04, 0.835, 0.04, 1.58, 0.01, shade(col, 0.55), { plain: true });
      v.box(0, 0.2 + (i + 2) * 0.3, 0.835, 1.6, 0.04, 0.01, shade(col, 0.55), { plain: true });
    }
    if (h.fins) for (const s of [-1, 1]) {
      v.box(s * 0.55, 0.9, 0.2, 0.5, 1.0, 0.14, h.fins, { rz: s * -0.5 });
      v.box(s * 0.52, 0.45, 0.85, 0.5, 0.55, 0.04, h.fins, { rz: s * -0.3 });
    }
    if (h.ears === 'cat') for (const s of [-1, 1]) v.box(s * 0.5, 1.48, 0.1, 0.4, 0.45, 0.3, col, { rz: s * -0.35 });
    if (h.trim) { v.box(0, 1.2, 0.8, 0.14, 0.4, 0.04, h.trim); for (const s of [-1, 1]) v.box(s * 0.62, 0.3, 0.84, 0.1, 0.9, 0.03, h.trim); }
    if (h.horns) for (const s of [-1, 1]) { v.box(s * 0.6, 1.4, 0.2, 0.22, 0.7, 0.22, h.horns, { rz: s * -0.5 }); v.box(s * 0.86, 1.85, 0.25, 0.16, 0.5, 0.16, h.horns, { rz: s * -0.9 }); }
    if (h.crystal) for (let i = -1; i <= 1; i++) v.box(i * 0.42, 1.45, -0.1, 0.24, 0.6 - Math.abs(i) * 0.15, 0.24, '#e8f8ff', { rx: 0.2, rz: i * 0.4 });
  } else if (k === 'cowl') {
    if (h.hair) add(hairPiece(h.hair[0], h.hair[1]));
    v.box(0, 0.92, 0, 1.64, 0.62, 1.64, col);
    v.box(0, -0.06, -0.74, 1.64, 1.0, 0.18, col);
    for (const s of [-1, 1]) v.box(s * 0.77, -0.06, 0.02, 0.12, 1.0, 1.52, col);
    v.box(0, 0.55, 0.75, 1.64, 0.42, 0.12, col);
    v.box(0, 0.95, 0.76, 0.7, 0.3, 0.1, col);
    if (h.goggles) { for (const s of [-1, 1]) v.box(s * 0.32, 0.62, 0.82, 0.38, 0.26, 0.04, h.goggles, { plain: true }); }
    else for (const s of [-1, 1]) v.box(s * 0.3, 0.64, 0.82, 0.36, 0.16, 0.03, '#ffffff', { rz: s * -0.2, plain: true });
    if (h.ears === 'tall') for (const s of [-1, 1]) v.box(s * 0.5, 1.5, 0, 0.22, 0.75, 0.22, col, { rz: s * -0.08 });
    if (h.ears === 'cat') for (const s of [-1, 1]) v.box(s * 0.5, 1.48, 0.05, 0.4, 0.42, 0.28, col, { rz: s * -0.35 });
    if (h.bolts) for (const s of [-1, 1]) v.box(s * 0.86, 0.55, 0.1, 0.06, 0.8, 0.3, h.bolts, { rx: 0.5 });
  } else if (k === 'helm') {   // the star soldier: a blue helmet with white wings at the sides and a letter-less white mark
    hair();
    v.box(0, 0.88, 0, 1.66, 0.66, 1.66, col);
    v.box(0, -0.06, -0.74, 1.66, 1.0, 0.18, col);
    for (const s of [-1, 1]) v.box(s * 0.78, 0.3, 0.02, 0.12, 0.7, 1.5, col);
    v.box(0, 0.6, 0.74, 1.66, 0.36, 0.12, col);
    for (const s of [-1, 1]) v.box(s * 0.3, 0.66, 0.8, 0.34, 0.18, 0.03, '#ffffff', { plain: true });
    v.box(0, 1.05, 0.82, 0.36, 0.36, 0.04, h.letter, { rz: Math.PI / 4, plain: true });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) v.box(s * 0.86, 0.75 + i * 0.12, 0.1 - i * 0.22, 0.06, 0.16, 0.4, h.wings, { rx: 0.4 });
  } else if (k === 'winged') {   // a silver helmet with a wing up each side (the thunder heroes, the warrior)
    hair();
    v.box(0, 1.1, -0.04, 1.68, 0.48, 1.68, col);
    v.box(0, 1.0, 0.8, 0.5, 0.36, 0.08, shade(col, 0.8));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) v.box(s * (0.9 + i * 0.08), 1.2 + i * 0.32, -0.1 - i * 0.12, 0.08, 0.5, 0.5 - i * 0.06, i % 2 ? shade(col, 0.85) : '#ffffff', { rz: s * -0.25, rx: -0.3 });
    if (h.beard) { v.box(0, -0.06, 0.55, 1.3, 0.55, 0.3, h.beard); v.box(0, 0.3, 0.74, 0.7, 0.12, 0.05, h.beard); }
  } else if (k === 'armorhelm') {
    cover(col);
    v.box(0, 1.58, -0.05, 1.1, 0.12, 1.4, col);
    v.box(0, 0.05, 0.82, 1.22, 1.3, 0.08, h.face);
    v.box(0, 0.36, 0.88, 0.46, 0.05, 0.03, shade(col, 0.5), { plain: true });
    if (h.horns) for (const s of [-1, 1]) { v.box(s * 0.75, 1.3, 0, 0.24, 0.8, 0.24, h.horns, { rz: s * -0.6 }); v.box(s * 1.1, 1.8, 0, 0.18, 0.6, 0.18, h.horns, { rz: s * -0.2 }); }
    glowEyes(c.glow || '#bff8ff', 0.86, 0.4, 0.88);
  } else if (k === 'crest') {   // a red helmet over the head, the face bare, a crest and points at the temples
    v.box(0, 0.95, -0.04, 1.72, 0.62, 1.72, col);
    v.box(0, -0.06, -0.78, 1.72, 1.1, 0.2, col);
    for (const s of [-1, 1]) { v.box(s * 0.8, 0.0, 0.0, 0.14, 1.1, 1.62, col); v.box(s * 0.55, 0.62, 0.82, 0.5, 0.18, 0.08, col, { rz: s * 0.4 }); }
    v.box(0, 1.5, -0.1, 0.24, 0.4, 1.4, shade(col, 0.75));
    v.box(0, 1.0, 0.82, 0.36, 0.5, 0.08, col, { rz: Math.PI / 4 });
  } else if (k === 'hood') {
    hair();
    if (h.domino) domino(h.domino);
    v.box(0, 1.0, -0.06, 1.8, 0.7, 1.8, col);
    v.box(0, -0.2, -0.86, 1.8, 1.3, 0.2, col);
    for (const s of [-1, 1]) v.box(s * 0.86, -0.2, 0.0, 0.14, 1.3, 1.7, col);
    v.box(0, 1.05, 0.86, 1.6, 0.4, 0.2, shade(col, 0.8));
    if (h.glowEyes) { v.box(0, -0.04, 0.6, 1.56, 1.36, 0.28, '#0c0c12'); glowEyes(h.glowEyes, 0.68, 0.3, 0.76); }
  } else if (k === 'ironhood') {   // a riveted iron mask under a deep cloth hood (the Iron Tyrant)
    const m = h.mask, dk = shade(m, 0.7);
    cover(m);
    v.box(0, 0.86, 0.84, 1.36, 0.18, 0.1, dk);                                   // the heavy brow
    for (const s of [-1, 1]) v.box(s * 0.32, 0.64, 0.85, 0.4, 0.14, 0.03, '#0a0a0e', { plain: true });   // deep eye slits
    v.box(0, 0.42, 0.88, 0.16, 0.5, 0.07, shade(m, 0.85));                       // the nose ridge
    v.box(0, 0.08, 0.85, 0.74, 0.34, 0.03, '#26282e');                           // the mouth grill
    for (let i = -2; i <= 2; i++) v.box(i * 0.14, 0.08, 0.87, 0.05, 0.28, 0.02, '#0a0a0e', { plain: true });
    for (const s of [-1, 1]) {
      v.box(s * 0.5, 0.3, 0.86, 0.12, 0.7, 0.04, dk, { rz: s * 0.25 });            // the cheek plates' edges
      for (let i = 0; i < 3; i++) v.box(s * 0.66, 0.1 + i * 0.32, 0.85, 0.09, 0.09, 0.04, '#e0e4ec', { plain: true });   // rivets
    }
    glowEyes(c.glow || '#5dff6a', 0.64, 0.3, 0.875);
    // the hood: deep, over the top and down the sides and back, its rim shading the mask
    const hd = h.hood, hr = shade(hd, 0.78);
    v.box(0, 1.1, -0.08, 1.9, 0.6, 1.9, hd);
    v.box(0, -0.25, -0.92, 1.9, 1.5, 0.22, hd);
    for (const s of [-1, 1]) v.box(s * 0.92, -0.2, 0.0, 0.18, 1.5, 1.84, hd);
    v.box(0, 1.14, 0.9, 1.74, 0.36, 0.2, hr);
    for (const s of [-1, 1]) v.box(s * 0.84, 0.3, 0.9, 0.2, 1.2, 0.2, hr);
    // the hood falling onto the shoulders
    v.box(0, -0.95, -0.2, 2.3, 0.3, 1.9, hd);
  } else if (k === 'giant') {   // skin-coloured head, heavy angry brows, a wide grimace
    cover(col);
    if (!h.helmet) hair();
    const dark = shade(col, 0.62);
    for (const s of [-1, 1]) {
      v.box(s * 0.33, 0.62, 0.84, 0.34, 0.2, 0.03, h.eyes || '#ffffff', { plain: true });
      v.box(s * 0.3, 0.64, 0.86, 0.12, 0.14, 0.02, '#16161c', { plain: true });
      if (!h.soft) v.box(s * 0.34, 0.86, 0.84, 0.5, 0.16, 0.08, dark, { rz: s * 0.35 });
      else v.box(s * 0.34, 0.9, 0.84, 0.4, 0.07, 0.05, '#16161c', { rz: s * 0.15 });
    }
    if (!h.soft) { v.box(0, 0.12, 0.84, 0.8, 0.28, 0.03, '#2a0a0a'); v.box(0, 0.26, 0.86, 0.76, 0.1, 0.02, '#ffffff', { plain: true }); v.box(0, 0.12, 0.86, 0.76, 0.08, 0.02, '#ffffff', { plain: true }); }
    else v.box(0, 0.2, 0.84, 0.44, 0.1, 0.03, '#a8263a', { plain: true });
    if (h.chin) for (let i = 0; i < 5; i++) v.box(0, -0.02 + i * 0.06, 0.83, 0.5 - i * 0.06, 0.04, 0.02, dark, { plain: true });
    if (h.helmet) {
      v.box(0, 1.05, -0.04, 1.74, 0.56, 1.74, h.helmet);
      v.box(0, -0.06, -0.8, 1.74, 1.1, 0.2, h.helmet);
      for (const s of [-1, 1]) v.box(s * 0.82, 0.3, 0.0, 0.16, 0.9, 1.6, h.helmet);
      v.box(0, 1.6, 0, 0.3, 0.4, 1.5, shade(h.helmet, 0.8));
    }
  } else if (k === 'symbiote') {   // black (or red) head, big jagged white eyes, a mouthful of teeth
    cover(col);
    if (h.streak) for (let i = 0; i < 4; i++) v.box(-0.5 + i * 0.34, 0.2 + (i % 2) * 0.4, 0.835, 0.08, 1.0, 0.01, h.streak, { rz: 0.5, plain: true });
    for (const s of [-1, 1]) {
      v.box(s * 0.38, 0.72, 0.85, 0.66, 0.34, 0.03, '#f8f8ff', { rz: s * -0.55, plain: true });
      v.box(s * 0.5, 0.9, 0.86, 0.42, 0.2, 0.03, '#f8f8ff', { rz: s * -0.9, plain: true });
    }
    v.box(0, 0.0, 0.84, 1.3, 0.48, 0.03, '#2a0a10');
    for (let i = 0; i < 7; i++) {
      v.box(-0.54 + i * 0.18, 0.32, 0.86, 0.1, 0.16, 0.02, '#f8f8ff', { plain: true });
      v.box(-0.54 + i * 0.18, 0.02, 0.86, 0.1, 0.16, 0.02, '#f8f8ff', { plain: true });
    }
    v.box(0.15, -0.25, 0.95, 0.26, 0.5, 0.1, '#e0405a', { rx: 0.5 });   // the long tongue
  } else if (k === 'skull') {   // a white skull in flames
    v.box(0, 0.0, 0, 1.5, 1.5, 1.5, '#f0ead8');
    for (const s of [-1, 1]) v.box(s * 0.32, 0.58, 0.72, 0.38, 0.36, 0.06, '#16161c');
    v.box(0, 0.38, 0.73, 0.18, 0.18, 0.04, '#16161c');
    v.box(0, 0.0, 0.73, 0.9, 0.26, 0.04, '#16161c');
    for (let i = 0; i < 5; i++) v.box(-0.32 + i * 0.16, 0.04, 0.76, 0.1, 0.18, 0.02, '#f0ead8', { plain: true });
    for (let i = 0; i < 5; i++) {
      const f = add(glowSprite(i % 2 ? '#ffd23a' : '#ff6a1a', 1.4, 0.9));
      f.position.set(-0.6 + i * 0.3, 1.6 + (i % 2) * 0.3, -0.1);
      fx.push({ sprite: f, base: 1.4, rate: 10, jitter: true });
    }
    for (const s of [-1, 1]) { const e = add(glowSprite('#ff6a1a', 0.6, 0.9)); e.position.set(s * 0.32, 0.76, 0.85); fx.push({ sprite: e, base: 0.6, rate: 6 }); }
  } else if (k === 'bald') {   // a smooth chrome head with blank white eyes
    cover(col, 0.06);
    for (const s of [-1, 1]) v.box(s * 0.32, 0.66, 0.81, 0.36, 0.2, 0.03, '#ffffff', { plain: true });
  }
  if (v.positions.length) g.add(v.mesh());
  return g;
}

// ---------------------------------------------------------------- the body
function torsoPiece(c, fx) {
  const v = new Voxels();
  const g = new THREE.Group();
  const W = c.bulk ? 3.5 : c.female ? 2.42 : 2.62, D = c.bulk ? 2.1 : 1.58, top = c.bulk ? 0.35 : 0.04;
  const y0 = -2.12, H = top - y0;
  const body = c.skin && !c.female && c.bulk ? c.skin : c.suit;
  v.box(0, y0, 0, W, H, D, body);
  v.box(0, -0.28, 0, 1.5, 0.3, 1.42, shade(body, 0.8));                       // the collar
  if (c.bulk) {
    for (const s of [-1, 1]) v.box(s * 1.75, -0.5, 0, 1.5, 1.0, 1.9, body);      // huge shoulders
    v.box(0, -1.0, D / 2, W - 0.6, 0.08, 0.04, shade(body, 0.7));             // the chest line
    for (let r = 0; r < 3; r++) for (const s of [-1, 1]) v.box(s * 0.36, -1.95 + r * 0.32, D / 2, 0.55, 0.22, 0.05, shade(body, 0.82)); // abs
    v.box(0, -1.0, D / 2 + 0.01, 0.06, 0.9, 0.04, shade(body, 0.7));
  }
  if (c.suit2 && !c.bulk && c.pattern !== 'stripes') for (const s of [-1, 1]) v.box(s * (W / 2 - 0.22), y0, 0, 0.46, H, D + 0.02, c.suit2);
  const p = c.pattern;
  if (p === 'web') {
    for (let i = -3; i <= 3; i++) v.box(i * 0.34, y0, D / 2, 0.04, H, 0.02, shade(c.suit, 0.55), { plain: true });
    for (let r = 0; r < 5; r++) v.box(0, y0 + 0.2 + r * 0.42, D / 2, W - 0.1, 0.04, 0.02, shade(c.suit, 0.55), { plain: true });
  } else if (p === 'stripes') {   // the star soldier: a blue chest, red and white stripes over the belly
    for (let r = 0; r < 4; r++) v.box(0, y0 + 0.25 + r * 0.24, D / 2, W, 0.24, 0.04, r % 2 ? '#f4f4f8' : c.suit2);
    for (const s of [-1, 1]) v.box(s * (W / 2 - 0.12), y0 + 0.25, 0, 0.26, 0.96, D + 0.04, c.suit);
  } else if (p === 'tiger') {
    for (const s of [-1, 1]) for (let r = 0; r < 4; r++) v.box(s * (W / 2 - 0.25), y0 + 0.5 + r * 0.38, D / 2 - 0.05, 0.7, 0.12, 0.14, '#16161c', { rz: s * 0.5 });
    v.box(0, y0 + 0.3, D / 2, 1.2, 1.4, 0.04, c.suit2, { rz: Math.PI / 4 });
  } else if (p === 'discs') {   // the thunder heroes: two rows of silver discs on the chest
    for (let r = 0; r < 2; r++) for (let i = -1; i <= 1; i++) v.box(i * 0.62, -1.4 + r * 0.55, D / 2, 0.42, 0.42, 0.08, '#c8ccd8');
  } else if (p === 'plates') {
    v.box(0, -1.95, 0, W + 0.1, 1.6, D + 0.12, c.suit2 || shade(c.suit, 1.2));
    for (let k = 0; k < 3; k++) v.box(0, -1.85 + k * 0.5, D / 2 + 0.07, W, 0.08, 0.04, shade(c.suit, 0.6));
    for (const s of [-1, 1]) v.box(s * (W / 2 + 0.45), -0.7, 0, 1.3, 0.75, D + 0.3, c.suit2 || c.suit, { rz: -s * 0.25 });
  } else if (p === 'veins') {
    const vc = c.veins || '#f4f4f8';
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) v.box(s * (0.4 + i * 0.32), y0 + 0.3 + i * 0.3, D / 2, 0.08, 1.2 - i * 0.2, 0.02, vc, { rz: s * (0.3 + i * 0.25), plain: true });
  } else if (p === 'scales') {
    for (let r = 0; r < 5; r++) for (let i = -3; i <= 3; i++) v.box(i * 0.34 + (r % 2) * 0.17, y0 + 0.2 + r * 0.38, D / 2, 0.24, 0.2, 0.04, shade(c.suit, 0.82), { rz: Math.PI / 4 });
  } else if (p === 'ice') {
    for (let i = 0; i < 5; i++) v.box(-0.9 + i * 0.45, y0 + 0.3 + (i % 2) * 0.5, D / 2, 0.22, 0.9, 0.06, '#e8f8ff', { rz: (i - 2) * 0.3 });
  } else if (p === 'necklace') {
    for (let i = -4; i <= 4; i++) v.box(i * 0.2, -0.55 - Math.cos((i / 4) * 1.2) * 0.35, D / 2, 0.12, 0.3, 0.06, '#c8ccd8');
    for (let r = 0; r < 4; r++) v.box(0, y0 + 0.3 + r * 0.32, D / 2, W - 0.4, 0.04, 0.02, '#4a4a5a', { plain: true });
  } else if (p === 'jacket') {   // a leather jacket over a dark shirt, studs on the shoulders
    for (const s of [-1, 1]) v.box(s * 0.85, y0, D / 2 - 0.02, 0.8, H, 0.1, c.suit);
    v.box(0, y0, D / 2 - 0.06, 0.9, H, 0.04, c.suit2);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) v.box(s * (0.7 + i * 0.2), -0.1, 0.2 - i * 0.2, 0.1, 0.1, 0.1, '#c8ccd8');
  }
  if (c.chrome) v.box(0, -1.4, D / 2, 0.8, 0.05, 0.02, '#ffffff', { plain: true });
  if (c.belt) {
    v.box(0, y0, 0, W + 0.08, 0.3, D + 0.06, c.belt);
    v.box(0, y0 + 0.02, D / 2 + 0.04, 0.55, 0.32, 0.06, shade(c.belt, 0.8));
    if (c.id === 'duskwarden') for (let i = -3; i <= 3; i++) if (i) v.box(i * 0.32, y0 - 0.1, D / 2 + 0.06, 0.22, 0.34, 0.16, c.belt);   // the pouches
  }
  if (c.collar) for (const s of [-1, 1]) v.box(s * 0.7, -0.4, -0.3, 0.9, 1.2, 0.12, c.cape || c.suit, { rz: -s * 0.3, rx: 0.2 });   // the high magic collar
  // the women's skirt; the giants' and the caped flier's shorts
  if (c.skirt) {
    v.box(0, y0 - 0.8, 0, W + 0.32, 0.8, D + 0.14, c.skirt);
    v.box(0, y0 - 0.8, 0, W + 0.36, 0.14, D + 0.18, c.belt || shade(c.skirt, 0.7));
    if (c.skirtStars) for (let i = 0; i < 5; i++) v.box(-1.0 + i * 0.5, y0 - 0.5 + (i % 2) * 0.22, D / 2 + 0.08, 0.16, 0.16, 0.02, '#ffffff', { rz: Math.PI / 4, plain: true });
  }
  g.add(v.mesh());
  if (c.emblem) {
    const [kind, color, back] = c.emblem;
    const e = emblemPlane(kind, color, back, c.bulk ? 1.6 : 1.15);
    e.position.set(0, c.bulk ? -0.8 : -1.0, D / 2 + 0.03);
    g.add(e);
  }
  if (c.armor) {   // the armoured hero's glowing chest core
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.1, 20), glowMat(c.glow));
    core.rotation.x = Math.PI / 2;
    core.position.set(0, -0.75, D / 2 + 0.06);
    g.add(core);
    const halo = glowSprite(c.glow, 1.8, 0.75);
    halo.position.set(0, -0.75, D / 2 + 0.2);
    g.add(halo);
    fx.push({ sprite: halo, base: 1.8, rate: 2.6 });
    const vv = new Voxels();
    for (let r = 0; r < 3; r++) for (const s of [-1, 1]) vv.box(s * 0.36, -2.0 + r * 0.38, D / 2, 0.6, 0.3, 0.08, c.suit2);
    for (const s of [-1, 1]) vv.box(s * 1.55, -0.75, 0, 1.0, 0.75, 1.8, c.suit, { rz: -s * 0.3 });
    g.add(vv.mesh());
  }
  return g;
}

function sleevePiece(c, left) {
  const v = new Voxels();
  const W = c.bulk ? 1.75 : 1.22, D = c.bulk ? 1.9 : 1.54;
  const arm = c.bulk && c.skin ? c.skin : c.pattern === 'stripes' ? c.suit : c.suit2 && c.pattern === 'tiger' ? c.suit : c.suit;
  v.box(0, -1.9, 0, W, 1.95, D, arm);
  if (c.pattern === 'web') for (let r = 0; r < 4; r++) v.box(0, -1.8 + r * 0.42, 0, W + 0.02, 0.04, D + 0.02, shade(c.suit, 0.55), { plain: true });
  if (c.pattern === 'jacket') v.box(0, -1.4, 0, W + 0.06, 1.45, D + 0.06, c.suit);
  if (c.pattern === 'tiger') for (let r = 0; r < 3; r++) v.box(0, -1.4 + r * 0.4, 0, W + 0.04, 0.12, D + 0.04, '#16161c');
  // the glove (a big gold gem glove on the cosmic giant's left hand)
  const gem = c.weapon[0] === 'gauntlet' && left;
  v.box(0, -2.14, 0, W + (gem ? 0.3 : 0.1), gem ? 1.2 : 0.75, D + (gem ? 0.3 : 0.08), gem ? '#ffcf1a' : c.gloves);
  if (!gem && !(c.bulk && c.skin)) v.box(0, -1.46, 0, W + 0.18, 0.18, D + 0.16, shade(c.gloves, 0.85));
  if (gem) ['#ff2a3a', '#ffa82a', '#ffe14a', '#3ad83a', '#3a8aff', '#b05aff'].forEach((col, i) => v.box(-0.5 + (i % 3) * 0.5, -1.9 + Math.floor(i / 3) * 0.5, D / 2 + 0.16, 0.26, 0.26, 0.06, col, { plain: true }));
  if (c.bracers) v.box(0, -1.85, 0, W + 0.16, 0.55, D + 0.14, c.bracers);
  if (c.weapon[0] === 'claws') for (let i = -1; i <= 1; i++) v.box(i * 0.3, -3.6, 0.35, 0.08, 1.5, 0.14, c.weapon[2], { plain: true });
  if (c.weapon[0] === 'web') v.box(0, -2.0, D / 2 + 0.05, 0.4, 0.3, 0.1, '#c8ccd8');
  return v.mesh();
}

function legPiece(c) {
  const v = new Voxels();
  const W = c.bulk ? 1.7 : 1.34, D = c.bulk ? 1.8 : 1.52;
  const leg = c.bulk && c.skin ? c.skin : c.pattern === 'stripes' ? c.suit : c.suit2 && c.pattern !== 'web' && !c.armor && c.pattern !== 'plates' && c.pattern !== 'discs' && c.pattern !== 'jacket' ? c.suit : c.suit;
  v.box(0, -1.85, 0, W, 1.86, D, c.pattern === 'jacket' ? '#2a3a5a' : c.pattern === 'tiger' ? c.suit2 : leg);
  if (c.shorts) v.box(0, -0.75, 0, W + 0.12, 0.8, D + 0.1, c.shorts);
  if (c.shorts && c.bulk) for (let i = 0; i < 3; i++) v.box(-0.5 + i * 0.5, -0.92, D / 2 + 0.04, 0.3, 0.3, 0.04, c.shorts, { rz: Math.PI / 4 });   // the torn hem
  if (c.pattern === 'web') for (let r = 0; r < 4; r++) v.box(0, -1.7 + r * 0.42, 0, W + 0.02, 0.04, D + 0.02, shade(c.suit, 0.55), { plain: true });
  if (!(c.bulk && c.skin)) {
    v.box(0, -2.1, 0.08, W + 0.08, 1.05, D + 0.22, c.boots);
    v.box(0, -1.12, 0.04, W + 0.16, 0.2, D + 0.26, shade(c.boots, 0.82));
  } else v.box(0, -2.1, 0.1, W + 0.04, 0.45, D + 0.3, shade(c.skin, 0.9));   // bare feet
  if (c.armor) v.box(0, -0.75, 0.02, W + 0.12, 0.7, D + 0.14, c.suit2);
  return v.mesh();
}

// the cape: hangs from the shoulders (its group's origin), widening to the bottom (jagged: points)
function capePiece(color, scallop, wide) {
  const v = new Voxels();
  const dark = shade(color, 0.78);
  const rows = 6, len = 4.2;
  for (let i = 0; i < rows; i++) {
    const w = (wide ? 3.0 : 2.3) + (i / (rows - 1)) * 1.1;
    v.box(0, -((i + 1) * len) / rows, 0, w, len / rows + 0.02, 0.12, i % 2 ? dark : color);
  }
  if (scallop) for (let i = 0; i < 5; i++) v.box(-1.4 + i * 0.7, -len - 0.5, 0, 0.4, 0.6, 0.12, color, { rz: Math.PI / 4 });
  for (const s of [-1, 1]) v.box(s * (wide ? 1.5 : 1.05), -0.3, 0.45, 0.6, 0.3, 0.95, color);
  for (const s of [-1, 1]) v.box(s * 0.9, -0.35, 0.95, 0.3, 0.3, 0.1, '#ffd23a');   // gold clasps
  return v.mesh();
}

// ---------------------------------------------------------------- what they fight with
// built standing up +Y with the grip at the origin
function itemMesh(kind, col) {
  const v = new Voxels();
  const g = new THREE.Group();
  const wood = '#6a4426', grip = '#2a1e16', steel = '#d8dee8';
  if (kind === 'hammer') {   // a short wrapped handle and a big square head with a strap loop
    v.box(0, -0.9, 0, 0.3, 2.6, 0.3, '#7a4a2a');
    for (let i = 0; i < 4; i++) v.box(0, -0.6 + i * 0.5, 0, 0.36, 0.12, 0.36, '#3a2414');
    v.box(0, 1.6, 0, 1.25, 1.1, 1.9, col);
    for (const s of [-1, 1]) v.box(0, 1.65, s * 0.96, 1.15, 1.0, 0.06, shade(col, 0.75));
    v.box(0, 1.6, 0, 1.3, 0.14, 1.95, shade(col, 0.7));
    v.box(0, -1.3, 0, 0.1, 0.5, 0.5, '#3a2414', { rx: 0.4 });
  } else if (kind === 'sword') {
    v.box(0, -0.3, 0, 0.32, 1.4, 0.32, grip).box(0, 1.1, 0, 0.5, 0.26, 1.8, '#ffd23a');
    v.box(0, 1.36, 0, 0.2, 4.4, 0.7, col).box(0, 5.76, 0, 0.18, 0.5, 0.36, col);
  } else if (kind === 'trident') {
    v.box(0, -2.6, 0, 0.26, 7.8, 0.26, col);
    v.box(0, 4.8, 0, 0.3, 0.3, 1.6, col);
    for (const z of [-0.7, 0, 0.7]) v.box(0, 5.0, z, 0.22, z ? 1.2 : 1.6, 0.22, col);
  } else if (kind === 'staff') {
    v.box(0, -2.4, 0, 0.3, 7.2, 0.3, '#f4f0e0');
    for (const s of [-1, 1]) v.box(s * 0.4, 4.5, 0, 0.18, 1.2, 0.18, '#ffd23a', { rz: -s * 0.4 });
    const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), glowMat(col));
    orb.position.y = 5.3;
    g.add(orb);
  } else if (kind === 'scythe') {
    v.box(0, -2.2, 0, 0.26, 7.6, 0.26, '#2a2030');
    for (let k = 0; k < 5; k++) v.box(0, 5.2 - k * 0.12, 0.45 + k * 0.5, 0.14, 0.4 - k * 0.05, 0.6, col, { rx: -0.25 - k * 0.12 });
  } else if (kind === 'katana') {
    v.box(0, -0.2, 0, 0.3, 1.4, 0.3, grip).box(0, 1.2, 0, 0.7, 0.14, 0.7, '#ffd23a');
    v.box(0, 1.34, 0, 0.16, 3.2, 0.4, col);
  } else if (kind === 'bow') {
    for (const s of [-1, 1]) {
      v.box(0, s * 1.2, 0.3, 0.24, 1.4, 0.24, col, { rx: s * 0.35 });
      v.box(0, s * 2.4, 0.75, 0.2, 1.2, 0.2, col, { rx: s * 0.7 });
    }
    v.box(0, 0, 0, 0.28, 1.0, 0.3, grip).box(0, 0, 1.12, 0.05, 6.0, 0.05, '#f4f4f4');
  } else if (kind === 'whip') {
    v.box(0, -0.2, 0, 0.26, 1.2, 0.26, grip);
    for (let i = 0; i < 8; i++) v.box(0.1 * Math.sin(i), 1.0 + i * 0.5, 0.3 * Math.sin(i * 0.9), 0.1, 0.55, 0.1, col, { rx: Math.sin(i * 0.9) * 0.4 });
  } else if (kind === 'baton') {
    v.box(0, -0.4, 0, 0.26, 2.4, 0.26, '#2a2a34');
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.5, 0.3), glowMat(col));
    tip.position.y = 2.1;
    g.add(tip);
  } else if (kind === 'dart') {   // a dark winged throwing dart
    v.box(0, 0, 0, 0.12, 0.3, 0.3, col);
    for (const s of [-1, 1]) { v.box(0, 0, s * 0.5, 0.1, 0.24, 0.7, col, { rx: s * 0.5 }); v.box(0, -0.18, s * 0.95, 0.1, 0.2, 0.4, col, { rx: s * 1.1 }); }
  } else if (kind === 'lasso') {   // a glowing gold coil in the hand
    for (let i = 0; i < 3; i++) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.75 - i * 0.08, 0.07, 6, 28), glowMat(col));
      t.position.set(0, 0.3 + i * 0.08, 0.1 * i);
      t.rotation.y = Math.PI / 2;
      g.add(t);
    }
  } else if (kind === 'chain') {   // a burning chain hanging from the fist
    for (let i = 0; i < 9; i++) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.07, 6, 12), glowMat(i % 2 ? col : '#ffd23a'));
      t.position.y = -i * 0.36;
      t.rotation.y = i % 2 ? Math.PI / 2 : 0;
      g.add(t);
    }
  } else if (kind === 'web') {   // a web line shooting up from the wrist
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 6, 6), glowMat('#ffffff'));
    line.position.y = 3.2;
    g.add(line);
    for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 4), glowMat('#ffffff')); s.position.set(0, 6.1, 0); s.rotation.z = (i - 1.5) * 0.5; g.add(s); }
  }
  if (v.positions.length) g.add(v.mesh());
  return g;
}

// a round shield (fc: the star shield's face, or plain gold); faces +Y
function shieldMesh(star, color) {
  const face = star
    ? new THREE.MeshStandardMaterial({ map: starShieldTexture(), roughness: 0.35, metalness: 0.5 })
    : new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.75 });
  const rim = new THREE.MeshStandardMaterial({ color: star ? '#c8ccd8' : shade(color, 0.8), roughness: 0.3, metalness: 0.8 });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.22, 40), [rim, face, rim]);
  if (!star) {
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 10), rim);
    boss.position.y = 0.12;
    boss.scale.y = 0.5;
    m.add(boss);
  }
  return m;
}

// a surfboard (on the back), pointing up
function boardMesh(color) {
  const v = new Voxels();
  for (let i = 0; i < 9; i++) {
    const t = i / 8, w = 1.6 * Math.sin(Math.PI * (0.12 + t * 0.8));
    v.box(0, -3 + i * 0.75, 0, w, 0.78, 0.2, i === 4 ? '#ffffff' : color);
  }
  return v.mesh();
}

// glowing power round a hand (fire, frost, lightning, the ring's green, magic, a beam)
function handGlow(color, kind, fx) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(kind === 'ring' ? new THREE.TorusGeometry(0.22, 0.08, 6, 16) : new THREE.IcosahedronGeometry(kind === 'magnet' || kind === 'magic' ? 0.42 : 0.3, 0), glowMat(color));
  g.add(core);
  const s = glowSprite(color, kind === 'fists' ? 1.4 : 2.2, kind === 'fists' ? 0.45 : 0.85);
  g.add(s);
  fx.push({ sprite: s, base: kind === 'fists' ? 1.4 : 2.2, rate: kind === 'lightning' || kind === 'fire' ? 12 : 3.5, jitter: kind === 'lightning' || kind === 'fire' });
  if (kind === 'runes' || kind === 'ring') {   // a glowing magic circle / construct in front of the hand
    const ring = new THREE.Mesh(new THREE.TorusGeometry(kind === 'runes' ? 1.2 : 0.9, 0.06, 6, 40), glowMat(color));
    ring.position.z = 0.9;
    g.add(ring);
    fx.push({ spin: ring });
    if (kind === 'runes') { const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.04, 4, 6), glowMat(color)); r2.position.z = 0.92; g.add(r2); fx.push({ spin: r2, rate: -1.6 }); }
  }
  return g;
}

// the black symbiote's tendrils curling out of the back
function tendrils(color) {
  const v = new Voxels();
  for (let t = 0; t < 4; t++) {
    const sx = (t - 1.5) * 0.5, side = t < 2 ? -1 : 1;
    let x = sx, y = -1.0 - (t % 2) * 0.5, z = -0.8;
    for (let i = 0; i < 6; i++) {
      const w = 0.34 - i * 0.04;
      v.box(x, y, z, w, 0.7, w, color, { rx: -0.6 - i * 0.1, rz: side * (0.3 + i * 0.15) });
      x += side * (0.18 + i * 0.05); y += 0.4 - i * 0.05; z -= 0.4;
    }
  }
  return v.mesh();
}

// ---------------------------------------------------------------- dressing a Hero
// attach(boneName, obj, x, y, z): fits obj onto that bone (see Hero.dress); hero: gets capes / fx
export function dressSuper(c, attach, hero) {
  const fx = (hero.fx ||= []);
  hero.capes ||= [];
  attach('Neck1', headPiece(c.head || { kind: 'hair' }, c, fx), 0, 4.08, 0);
  attach('Spine2', torsoPiece(c, fx), 0, 4.08, 0);
  attach('ArmL1', sleevePiece(c, true), 1.705, 4.09, 0);
  attach('ArmR1', sleevePiece(c, false), -1.705, 4.09, 0);
  attach('LegL1', legPiece(c), 0.595, 2.04, 0);
  attach('LegR1', legPiece(c), -0.595, 2.04, 0);
  if (c.cape) {
    const pivot = new THREE.Group();
    pivot.add(capePiece(c.cape, c.scallop, c.bulk));
    pivot.position.set(0, -0.1, c.bulk ? -1.08 : -0.86);
    attach('Spine2', pivot, 0, 4.08, 0);
    hero.capes.push(pivot);
  }
  // the hands' and the back's things
  const [kind, slot, col] = c.weapon;
  const inHand = (obj, rx = 1.05, side = 'R') => {
    const w = new THREE.Group();
    w.add(obj);
    w.position.set(0, -2.05, 0.25);
    w.rotation.x = rx;
    attach(`Arm${side}1`, w, side === 'R' ? -1.705 : 1.705, 4.09, 0);
  };
  const onBack = (obj, x = 0.2, y = -2.2, rz = -0.6) => {
    const w = new THREE.Group();
    w.add(obj);
    w.position.set(x, y, c.bulk ? -1.3 : -1.1);
    w.rotation.z = rz;
    attach('Spine2', w, 0, 4.08, 0);
    return w;
  };
  const glowBoth = (k) => {
    for (const side of ['L', 'R']) {
      const gl = handGlow(col, k, fx);
      gl.position.set(0, -2.45, 0.1);
      attach(`Arm${side}1`, gl, side === 'R' ? -1.705 : 1.705, 4.09, 0);
    }
  };
  if (kind === 'hammer') inHand(itemMesh('hammer', col), 0.35);
  else if (kind === 'sword') inHand(itemMesh('sword', col), 1.0);
  else if (kind === 'trident') inHand(itemMesh('trident', col), 0.12);
  else if (kind === 'staff') inHand(itemMesh('staff', col), 0.12);
  else if (kind === 'whip') inHand(itemMesh('whip', col), 1.25);
  else if (kind === 'lasso') {
    inHand(itemMesh('lasso', col), 0.2);
    // a second coil hangs at the right hip
    const hip = itemMesh('lasso', col);
    hip.position.set(-1.38, -2.0, 0.1);
    hip.scale.setScalar(0.8);
    attach('Spine2', hip, 0, 4.08, 0);
  } else if (kind === 'chain') inHand(itemMesh('chain', col), 0.0);
  else if (kind === 'web') inHand(itemMesh('web', col), 0.35);
  else if (kind === 'batons') { inHand(itemMesh('baton', col), 1.05); inHand(itemMesh('baton', col), 1.05, 'L'); }
  else if (kind === 'darts') {
    inHand(itemMesh('dart', col), 1.3);
    for (const x of [-0.9, 0.9]) { const d = itemMesh('dart', col); d.position.set(x, -2.2, 0.95); d.rotation.y = Math.PI / 2; attach('Spine2', d, 0, 4.08, 0); }
  } else if (kind === 'bow') {
    onBack(itemMesh('bow', col), 0.2, -2.6, 0.4);
    const q = new Voxels();   // the quiver of arrows
    q.box(0, -1.2, 0, 0.6, 2.4, 0.6, '#5a3a1e');
    for (let i = 0; i < 4; i++) q.box(-0.18 + (i % 2) * 0.36, 1.2, -0.12 + Math.floor(i / 2) * 0.24, 0.1, 0.8, 0.1, '#e8e8ee').box(-0.18 + (i % 2) * 0.36, 1.9, -0.12 + Math.floor(i / 2) * 0.24, 0.2, 0.22, 0.2, '#d8262e');
    onBack(q.mesh(), -0.4, -2.4, 0.4);
  } else if (kind === 'scythe') onBack(itemMesh('scythe', col), 0.2, -1.6);
  else if (kind === 'twinSwords') { onBack(itemMesh('katana', col), 0.4, -2.0, -0.55); onBack(itemMesh('katana', col), -0.4, -2.0, 0.55); }
  else if (kind === 'board') onBack(boardMesh(col), 0, -1.4, 0.75);
  else if (kind === 'starShield') {
    // on the left forearm, facing out (with a glint)
    const sh = shieldMesh(true);
    sh.rotation.z = -Math.PI / 2;
    const turn = new THREE.Group();   // (turned a little to the front, so its star shows)
    turn.add(sh);
    turn.rotation.y = -0.75;
    turn.position.set(0.9, -1.6, 0.25);
    attach('ArmL1', turn, 1.705, 4.09, 0);
  } else if (kind === 'tendrils') attach('Spine2', tendrils(col), 0, 4.08, 0);
  else if (['lightning', 'fire', 'ice', 'magic', 'magnet', 'runes', 'ring', 'repulsor', 'fists'].includes(kind)) glowBoth(kind === 'repulsor' ? 'fists' : kind);
  else if (kind === 'beam' || kind === 'heatEyes') {
    // eye beams: two short glowing rays from the eyes (or the visor)
    for (const s of kind === 'beam' ? [0] : [-1, 1]) {
      const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.06, kind === 'beam' ? 0.35 : 0.12, 3.5, 8), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      ray.rotation.x = Math.PI / 2;
      ray.position.set(s * 0.3, 0.74, 2.6);
      attach('Neck1', ray, 0, 4.08, 0);
      fx.push({ beam: ray });
    }
  } else if (kind === 'gauntlet') {
    const gl = handGlow('#ffffff', 'fists', fx);
    gl.position.set(0, -2.4, 0.4);
    attach('ArmL1', gl, 1.705, 4.09, 0);
  }
  if (c.back?.[0] === 'roundShield') {
    const sh = shieldMesh(false, c.back[1]);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(0, -1.3, -1.0);
    attach('Spine2', sh, 0, 4.08, 0);
  }
}

// every frame: the capes sway, the glows pulse and flicker, the magic circles turn
export function animateSuper(hero, t, lively = false) {
  for (const p of hero.capes || []) p.rotation.x = (lively ? 0.32 : 0.14) + Math.sin(t * (lively ? 4.5 : 1.8) + hero.scale) * (lively ? 0.16 : 0.07);
  for (const f of hero.fx || []) {
    if (f.sprite) {
      const k = f.jitter ? 0.8 + Math.random() * 0.4 : 1 + Math.sin(t * f.rate) * 0.14;
      f.sprite.scale.setScalar(f.base * k);
    } else if (f.spin) f.spin.rotation.z = t * (f.rate || 1.2);
    else if (f.beam) f.beam.material.opacity = 0.45 + 0.35 * Math.max(0, Math.sin(t * 2.4));
  }
}
