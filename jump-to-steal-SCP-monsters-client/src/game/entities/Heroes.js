// The characters that come out of the eggs. When a stolen egg hatches in the player's pen, one of its
// stage's characters steps out and stands on that pad, earning for the player.
//
// Every stage has three: two fighters and a woman with long hair, all in the style of the stage's
// guardian (the same Bloxity rig, the same size as him) but each with their own hair, clothes and a
// fighting tool, held in the hand or strapped across the back. Which egg gives which character is
// fixed (see characterFor): the stage's egg kinds take turns through its three characters.
//
// Each character is built from a small spec (hair, top, legs, weapon, colours), so the 30 of them
// share the same few voxel builders.

import * as THREE from 'three';
import { BloxityAvatar } from './BloxityAvatar.js';
import { Voxels } from '../util/bake.js';
import { mane } from './Guardian.js';
import { makeBillboard, FONT_TITLE } from '../util/canvasText.js';
import { SUPERS, dressHero, animateHero } from './BlockHeroes.js';
import { MonsterBody } from './Monsters.js';
import { HeroFight } from './HeroFight.js';
import {
  EGG_TIERS, STAGE_BLOCKS, STAGE2_EGGS, STAGE3_EGGS, STAGE4_EGGS, STAGE5_EGGS, STAGE6_EGGS, STAGE6_BIG,
  STAGE7_EGGS, STAGE7_BIG, STAGE8_EGGS, STAGE9_EGGS, STAGE10_EGGS, STAGE10_BIG,
} from '../../shared/gameData.js';

// ---------------------------------------------------------------- the roster
// hair: [colour, style ('spiky' | 'short' | 'long')]; top: [style, main, accent]; legs: [colour, boots];
// weapon: [kind, 'hand' | 'back', colour]
const R = (name, female, hair, top, legs, weapon) => ({ name, female, hair, top, legs, weapon });
// (the old fighters: kept for reference; the blocks now give the living block characters, see ROSTER below)
const FIGHTERS = {
  1: [
    R('Rook', false, ['#ff8a2a', 'spiky'], ['vest', '#c8262e', '#f4f0e4'], ['#1e2a5a', '#5a3a1e'], ['cutlass', 'hand', '#ffcf33']),
    R('Marina', true, ['#2ab8b0', 'long'], ['jacket', '#f4f4f8', '#2a6ad8'], ['#1a2a6a', '#16161c'], ['spear', 'back', '#cfd6df']),
    R('Brann', false, ['#16161c', 'spiky'], ['coat', '#2a7a3a', '#e8d8b0'], ['#b89a6a', '#3a2a1a'], ['axe', 'back', '#cfd6df']),
  ],
  2: [
    R('Rikkon', false, ['#d8dce8', 'short'], ['jacket', '#6a2ab8', '#141418'], ['#141418', '#0a0a0c'], ['katana', 'back', '#e8eef8']),
    R('Lumi', true, ['#ff7ac0', 'long'], ['kimono', '#d8262e', '#ffcf33'], ['#2a0a10', '#16161c'], ['staff', 'hand', '#ff7ac0']),
    R('Kage', false, ['#1a2460', 'spiky'], ['jacket', '#141418', '#d8262e'], ['#1a1a20', '#0a0a0c'], ['dagger', 'hand', '#d8dce8']),
  ],
  3: [
    R('Volt', false, ['#ffe03a', 'spiky'], ['suit', '#f4f6ff', '#2a5ad8'], ['#2a5ad8', '#f4f6ff'], ['axe', 'hand', '#ffd23a']),
    R('Aurora', true, ['#ffe08a', 'long'], ['suit', '#16267a', '#f4f4f8'], ['#16267a', '#f4f4f8'], ['staff', 'back', '#5ff4ff']),
    R('Blaze', false, ['#e02a2a', 'spiky'], ['suit', '#16161c', '#e02a2a'], ['#16161c', '#e02a2a'], ['greatsword', 'back', '#3a3a48']),
  ],
  4: [
    R('Cipher', false, ['#3ad878', 'short'], ['jacket', '#6a6a78', '#16161c'], ['#2a2a34', '#f4f4f4'], ['katana', 'hand', '#e8eef8']),
    R('Nova', true, ['#9a5aff', 'long'], ['jacket', '#16161c', '#ff5bd8'], ['#2a2a34', '#16161c'], ['scythe', 'back', '#c8c8dc']),
    R('Rex', false, ['#6a3a1e', 'spiky'], ['jacket', '#ff7a1a', '#16161c'], ['#2a3a6a', '#3a2a1a'], ['axe', 'hand', '#cfd6df']),
  ],
  5: [
    R('Shiro', false, ['#f4f4f8', 'spiky'], ['ninja', '#1a2460', '#d8262e'], ['#1a2460', '#16161c'], ['katana', 'back', '#e8eef8']),
    R('Hana', true, ['#121216', 'long'], ['ninja', '#c8262e', '#f4f4f4'], ['#2a0a10', '#16161c'], ['dagger', 'hand', '#d8dce8']),
    R('Tetsu', false, ['#2a6a3a', 'spiky'], ['ninja', '#5a5a68', '#ffcf33'], ['#3a3a48', '#16161c'], ['spear', 'back', '#cfd6df']),
  ],
  6: [
    R('Grim', false, ['#8a8a98', 'spiky'], ['coat', '#2a2a34', '#c8c8d4'], ['#2a2a34', '#0a0a0c'], ['greatsword', 'back', '#5a5a6a']),
    R('Yuki', true, ['#f4f6ff', 'long'], ['kimono', '#a8d0ff', '#2a3a8a'], ['#2a3a8a', '#f4f4f8'], ['katana', 'hand', '#e8eef8']),
    R('Bolt', false, ['#3a8aff', 'spiky'], ['jacket', '#f4f4f8', '#1a2a6a'], ['#1a2a6a', '#16161c'], ['staff', 'hand', '#5ff4ff']),
  ],
  7: [
    R('Raven', false, ['#121216', 'spiky'], ['coat', '#4a1a8a', '#16161c'], ['#16161c', '#0a0a0c'], ['scythe', 'back', '#b07aff']),
    R('Selene', true, ['#d8c8ff', 'long'], ['dress', '#3a1a6a', '#ffcf33'], ['#2a1a4a', '#16161c'], ['staff', 'hand', '#c070ff']),
    R('Gareth', false, ['#ffcf33', 'short'], ['armor', '#1e2458', '#ffcf33'], ['#1e2458', '#3a3a48'], ['greatsword', 'hand', '#cfd6df']),
  ],
  8: [
    R('Dune', false, ['#e8c060', 'spiky'], ['vest', '#ff7a2a', '#f4e8d0'], ['#6a4a2a', '#3a2a1a'], ['spear', 'hand', '#cfd6df']),
    R('Saffra', true, ['#d8262e', 'long'], ['jacket', '#ffcf33', '#1a8a8a'], ['#1a8a8a', '#6a4a2a'], ['bow', 'back', '#8a5a2a']),
    R('Brick', false, ['#5a3a1e', 'short'], ['ninja', '#2a56d8', '#f4f4f4'], ['#2a56d8', '#16161c'], ['axe', 'back', '#8a8a98']),
  ],
  9: [
    R('Ash', false, ['#3a3a44', 'spiky'], ['coat', '#2a5a3a', '#c8a878'], ['#3a3020', '#2a1a10'], ['axe', 'hand', '#cfd6df']),
    R('Freya', true, ['#c8682a', 'long'], ['armor', '#6a7088', '#1e5446'], ['#2a3a34', '#3a2a1a'], ['spear', 'back', '#cfd6df']),
    R('Ironside', false, ['#121216', 'short'], ['armor', '#8a8e9c', '#4a4e5c'], ['#4a4e5c', '#2a2a34'], ['greatsword', 'back', '#5a5a6a']),
  ],
  10: [
    R('Sol', false, ['#fff0b0', 'spiky'], ['armor', '#f4f4f8', '#1fa850'], ['#e8e8ee', '#ffcf33'], ['greatsword', 'back', '#e8eef8']),
    R('Clover', true, ['#3ad878', 'long'], ['dress', '#f4f4f8', '#e0c050'], ['#f4f4f8', '#e0c050'], ['staff', 'hand', '#3ad878']),
    R('Noir', false, ['#121216', 'spiky'], ['coat', '#121216', '#d8262e'], ['#121216', '#0a0a0c'], ['katana', 'hand', '#e8eef8']),
  ],
};

// the egg kinds of every stage (small ones, then its big one)
export const STAGE_TIERS = {
  1: EGG_TIERS, 2: STAGE2_EGGS, 3: STAGE3_EGGS, 4: STAGE4_EGGS, 5: STAGE5_EGGS,
  6: [...STAGE6_EGGS, ...STAGE6_BIG], 7: [...STAGE7_EGGS, ...STAGE7_BIG], 8: STAGE8_EGGS, 9: STAGE9_EGGS,
  10: [...STAGE10_EGGS, ...STAGE10_BIG],
};

// What comes out of the blocks: a living block character for every kind of block, all different (BlockHeroes.js),
// stage by stage in the order of the stage's block kinds.
export const ROSTER = {};
{
  let at = 0;
  for (let st = 1; st <= 10; st++) {
    const n = STAGE_TIERS[st].length;
    ROSTER[st] = SUPERS.slice(at, at + n);
    at += n;
    while (ROSTER[st].length < n) ROSTER[st].push(FIGHTERS[st][ROSTER[st].length % 3]);   // (never: 37 heroes, 37 kinds)
  }
}

// Every egg kind is a lucky block, in its stage's one colour (see STAGE_BLOCKS); its rarity is told by its
// label. (The ids stay the same, so saved crews keep their characters.)
for (let st = 1; st <= 10; st++) {
  const look = STAGE_BLOCKS[st];
  for (const t of STAGE_TIERS[st]) Object.assign(t, { box: true, look, block: look.name, boxColor: look.slab[1] });
}

// The clothes a character wears, varied: every character that hatches more than once gets a new
// outfit each time (another style of top and another set of colours), so no two in a crew look
// alike. v 0 is their own outfit from the roster; their name, hair and weapon always stay.
const OUTFIT_STYLES = ['jacket', 'vest', 'coat', 'armor', 'ninja', 'suit'];
const OUTFIT_STYLES_F = ['jacket', 'kimono', 'coat', 'dress', 'vest', 'ninja'];
const OUTFIT_COLOURS = [
  // [top, trim, trousers, boots]
  ['#2a6ad8', '#f4f4f8', '#1a2a5a', '#16161c'],
  ['#c8262e', '#ffcf33', '#2a1a1a', '#16161c'],
  ['#1fa850', '#e8f4d8', '#1e3a2a', '#3a2a1a'],
  ['#8a3ad8', '#ff9af0', '#2a1a4a', '#16161c'],
  ['#ff8a1a', '#16161c', '#3a2a1a', '#2a1a10'],
  ['#16161c', '#5ff4ff', '#2a2a34', '#0a0a0c'],
  ['#f4f4f8', '#2a6ad8', '#3a4a6a', '#e8e8ee'],
  ['#ff5ab8', '#ffffff', '#4a1a3a', '#16161c'],
  ['#c8a028', '#3a2a1a', '#4a3a20', '#2a1a10'],
  ['#1ab8c8', '#16161c', '#1a3a4a', '#0a0a0c'],
];
export function outfitVariant(spec, v = 0) {
  if (!v || spec.sup) return spec;   // (a hero of the blocks always wears their own clothes)
  const styles = spec.female ? OUTFIT_STYLES_F : OUTFIT_STYLES;
  const at = Math.max(0, styles.indexOf(spec.top[0]));
  const seed = [...spec.name].reduce((a, c) => a + c.charCodeAt(0), 0);
  const [main, accent, legs, boots] = OUTFIT_COLOURS[(seed + v * 3) % OUTFIT_COLOURS.length];
  return { ...spec, top: [styles[(at + v) % styles.length], main, accent], legs: [legs, boots], outfit: v };
}

// Which character comes out of an egg kind: { stage, spec }. The stage's egg kinds take turns
// through its characters (fighter, woman, fighter), so every stage with two or more kinds of egg
// has its woman.
export function characterFor(tier) {
  for (const [stage, list] of Object.entries(STAGE_TIERS)) {
    const k = list.findIndex((t) => t.id === tier.id);
    if (k >= 0) { const r = ROSTER[stage]; return { stage: Number(stage), spec: r[k % r.length] }; }
  }
  return { stage: 1, spec: ROSTER[1][0] };
}

// ---------------------------------------------------------------- the voxel pieces
// (all in the avatar's frame like the guardians' outfits: torso x +-1.19, y 2.04..4.08, z +-0.68;
// each piece is built round the bone it hangs from)

// short tidy hair: a cap over the top and back, a swept fringe
function shortHair(color) {
  const v = new Voxels();
  v.box(0, 1.2, -0.05, 1.5, 0.35, 1.52, color);
  v.box(0, 0.35, -0.7, 1.5, 1.05, 0.2, color);
  for (const s of [-1, 1]) v.box(s * 0.73, 0.55, -0.1, 0.12, 0.85, 1.3, color);
  v.box(-0.2, 1.05, 0.68, 1.0, 0.3, 0.12, color, { rz: 0.2 });
  v.box(0.42, 1.12, 0.66, 0.5, 0.22, 0.12, color, { rz: -0.3 });
  return v.mesh();
}

// long hair (always for the women): a cap with a fringe, locks down the sides past the shoulders and
// a long fall down the back to the waist, splitting into tips at the end
function longHairFemale(color) {
  const v = new Voxels();
  const dark = shadeHex(color, 0.82);
  v.box(0, 1.15, -0.05, 1.56, 0.42, 1.58, color);                        // the cap
  for (let k = 0; k < 5; k++) v.box(-0.56 + k * 0.28, 0.92 - (k % 2) * 0.08, 0.72, 0.3, 0.4, 0.12, k % 2 ? dark : color); // fringe
  for (const s of [-1, 1]) {
    v.box(s * 0.78, -0.9, 0.15, 0.2, 2.2, 0.75, color);                  // side locks over the shoulders
    v.box(s * 0.8, -1.25, 0.3, 0.16, 0.6, 0.4, dark);
  }
  v.box(0, -2.3, -0.82, 1.6, 3.6, 0.28, color);                         // down the back to the waist
  v.box(0, -2.2, -0.98, 1.2, 3.2, 0.08, dark);
  for (let k = 0; k < 5; k++) v.box(-0.6 + k * 0.3, -2.75 - (k % 2) * 0.25, -0.82, 0.26, 0.5, 0.26, k % 2 ? dark : color); // the tips
  return v.mesh();
}

function shadeHex(hex, k) {
  const c = new THREE.Color(hex).multiplyScalar(k);
  return `#${c.getHexString()}`;
}

// the top, by style (hangs from Spine2, origin at the neck)
function topPiece(style, main, accent, female) {
  const v = new Voxels();
  const W = female ? 2.42 : 2.56;
  if (style === 'jacket') {
    v.box(0, -2.1, 0, W, 2.12, 1.52, main);
    v.box(0, -1.3, 0.77, 0.7, 1.3, 0.04, accent);                           // shirt in the V
    for (const s of [-1, 1]) v.box(s * 0.45, -1.4, 0.79, 0.25, 1.3, 0.04, shadeHex(main, 0.8), { rz: -s * 0.25 });
    v.box(0, -2.1, 0, W + 0.06, 0.2, 1.58, shadeHex(main, 0.6));            // belt
  } else if (style === 'vest') {
    v.box(0, -2.1, 0, W, 2.12, 1.5, accent);                                // the shirt
    for (const s of [-1, 1]) v.box(s * 0.78, -2.1, 0.02, 0.95, 2.1, 1.54, main); // vest panels
    v.box(0, -2.1, 0, W + 0.06, 0.25, 1.58, '#3a2a1a');
  } else if (style === 'coat') {
    v.box(0, -2.1, 0, W, 2.12, 1.5, accent);
    for (const s of [-1, 1]) v.box(s * 0.86, -2.1, 0.76, 0.8, 2.12, 0.1, main);
    v.box(0, -3.9, -0.84, W + 0.3, 3.9, 0.22, main);                        // the long back, to the knees
    for (const s of [-1, 1]) v.box(s * 1.32, -3.9, -0.1, 0.2, 3.9, 1.5, main);
    v.box(0, -0.2, -0.1, W + 0.2, 0.6, 1.5, shadeHex(main, 0.8));           // collar
  } else if (style === 'armor') {
    v.box(0, -2.1, 0, W, 2.12, 1.52, shadeHex(main, 0.7));
    v.box(0, -1.95, 0, W + 0.1, 1.6, 1.64, main);                           // breastplate
    for (let k = 0; k < 3; k++) v.box(0, -2.0 + k * 0.5, 0.83, W, 0.08, 0.04, accent);
    for (const s of [-1, 1]) v.box(s * 1.7, -0.7, 0, 1.5, 0.8, 1.9, main, { rz: -s * 0.25 }); // pauldrons
    for (const s of [-1, 1]) v.box(s * 1.75, -0.72, 0.96, 1.3, 0.12, 0.04, accent, { rz: -s * 0.25 });
  } else if (style === 'ninja') {
    v.box(0, -2.1, 0, W, 2.12, 1.52, main);
    v.box(0, -1.3, 0.78, 2.4, 0.3, 0.04, shadeHex(main, 0.7), { rz: 0.7 }); // the wrap
    v.box(0, -0.25, 0, W + 0.1, 0.5, 1.62, accent);                         // a scarf round the neck
    v.box(0.6, -1.4, -0.85, 0.4, 1.3, 0.1, accent, { rz: 0.2 });            // its tail down the back
    v.box(0, -2.1, 0, W + 0.06, 0.3, 1.58, accent);
  } else if (style === 'suit') {
    v.box(0, -2.12, 0, W, 2.16, 1.56, main);
    v.box(0, -0.9, 0.8, 1.8, 0.35, 0.04, accent);                           // a stripe across the chest
    v.box(0, -1.5, 0.8, 0.5, 0.5, 0.04, accent, { rz: Math.PI / 4 });       // an emblem
    v.box(0, -2.1, 0, W + 0.06, 0.28, 1.6, accent);
  } else if (style === 'kimono' || style === 'dress') {
    v.box(0, -2.1, 0, W, 2.12, 1.5, main);
    for (const s of [-1, 1]) v.box(s * 0.3, -1.0, 0.77, 0.25, 1.4, 0.04, accent, { rz: s * 0.45 }); // the collar
    v.box(0, -2.0, 0, W + 0.1, 0.45, 1.6, accent);                          // the sash
    if (style === 'kimono') v.box(0, -2.4, -0.86, 1.0, 0.7, 0.3, accent);    // a bow at the back
  }
  // the women's skirt (kimono / dress go to the knees, others a short skirt)
  if (female) {
    const long = style === 'kimono' || style === 'dress';
    const h = long ? 1.8 : 0.9;
    v.box(0, -2.04 - h, 0, W + (long ? 0.5 : 0.3), h, 1.7 + (long ? 0.3 : 0.1), style === 'jacket' || style === 'armor' || style === 'suit' ? shadeHex(main, 0.75) : main);
    v.box(0, -2.04 - h, 0, W + (long ? 0.56 : 0.36), 0.2, 1.76 + (long ? 0.3 : 0.1), accent);
  }
  return v.mesh();
}

function sleevePiece(style, main, accent) {
  const v = new Voxels();
  const col = style === 'vest' ? accent : style === 'coat' ? main : main;
  v.box(0, -1.9, 0, 1.2, 1.95, 1.52, col);
  if (style === 'armor') v.box(0, -2.0, 0, 1.3, 0.9, 1.62, shadeHex(main, 0.8));
  else v.box(0, -2.02, 0, 1.25, 0.24, 1.56, accent);
  return v.mesh();
}

function legPiece(color, boots) {
  const v = new Voxels();
  v.box(0, -1.85, 0, 1.32, 1.86, 1.5, color);
  v.box(0, -2.08, 0.1, 1.38, 0.7, 1.72, boots);
  return v.mesh();
}

// ---------------------------------------------------------------- the weapons
// built standing up the +Y axis with the grip at the origin; c: the weapon's colour
function weaponMesh(kind, c) {
  const v = new Voxels();
  const wood = '#6a4426', grip = '#2a1e16', steel = '#d8dee8';
  if (kind === 'katana') {
    v.box(0, -0.2, 0, 0.3, 1.4, 0.3, grip).box(0, 1.2, 0, 0.7, 0.14, 0.7, '#ffcf33');
    v.box(0, 1.34, 0, 0.18, 2.4, 0.4, c).box(0, 3.7, 0.06, 0.16, 1.6, 0.34, c, { rx: -0.12 });
  } else if (kind === 'cutlass') {
    v.box(0, -0.2, 0, 0.3, 1.2, 0.3, grip).box(0, 1.0, 0.15, 0.8, 0.18, 0.9, c);
    v.box(0, 1.2, 0.05, 0.16, 2.2, 0.6, steel).box(0, 3.3, 0.18, 0.14, 0.8, 0.5, steel, { rx: -0.35 });
  } else if (kind === 'greatsword') {
    v.box(0, -0.3, 0, 0.36, 1.7, 0.36, grip).box(0, 1.4, 0, 0.5, 0.5, 2.1, '#5a5a6a');
    v.box(0, 1.9, 0, 0.26, 4.8, 1.1, c).box(0, 2.0, 0, 0.3, 4.4, 0.3, shadeHex(c, 0.7));
    v.box(0, 6.7, 0, 0.24, 0.6, 0.6, c);
  } else if (kind === 'spear') {
    v.box(0, -2.4, 0, 0.26, 7.6, 0.26, wood).box(0, 5.2, 0, 0.18, 1.4, 0.6, c);
    v.box(0, 5.0, 0, 0.36, 0.3, 0.36, '#ffcf33');
  } else if (kind === 'staff') {
    v.box(0, -2.4, 0, 0.3, 7.2, 0.3, wood);
    for (const s of [-1, 1]) v.box(s * 0.35, 4.6, 0, 0.18, 1.0, 0.18, '#ffcf33', { rz: -s * 0.4 });
    v.box(0, 4.8, 0, 0.75, 0.75, 0.75, c, { rx: 0.6, rz: 0.6 });                // the gem
  } else if (kind === 'axe') {
    v.box(0, -0.6, 0, 0.3, 4.8, 0.3, wood);
    v.box(0, 2.9, 0.75, 0.2, 1.6, 1.2, c).box(0, 2.9, -0.55, 0.2, 1.0, 0.7, c);
  } else if (kind === 'scythe') {
    v.box(0, -2.2, 0, 0.26, 7.6, 0.26, '#2a2030');
    for (let k = 0; k < 5; k++) v.box(0, 5.2 - k * 0.12, 0.45 + k * 0.5, 0.14, 0.4 - k * 0.05, 0.6, c, { rx: -0.25 - k * 0.12 });
  } else if (kind === 'dagger') {
    v.box(0, -0.2, 0, 0.26, 0.9, 0.26, grip).box(0, 0.7, 0, 0.6, 0.14, 0.5, '#ffcf33');
    v.box(0, 0.84, 0, 0.14, 1.7, 0.42, c);
  } else if (kind === 'bow') {
    for (const s of [-1, 1]) {
      v.box(0, s * 1.2, 0.3, 0.24, 1.4, 0.24, c, { rx: s * 0.35 });
      v.box(0, s * 2.4, 0.75, 0.2, 1.2, 0.2, c, { rx: s * 0.7 });
    }
    v.box(0, 0, 0, 0.28, 1.0, 0.3, grip).box(0, 0, 1.12, 0.05, 6.0, 0.05, '#f4f4f4');
  }
  return v.mesh();
}

// ---------------------------------------------------------------- one character
const STOMP_EVERY = 5;     // seconds between a character's stomps
const STOMP_UP = 0.32;     // the wind-up (knee and arms up)
const STOMP_END = 0.62;

export class Hero {
  // spec: from ROSTER; scale: the stage's guardian's scale; x, z: where they stand; ry: facing;
  // rarity: [text, colour] shown under the name
  constructor(scene, spec, scale, x, z, ry = 0, rarity = null, y = 0) {
    if (spec.sup) scale = Math.min(scale, 5.2);   // (their broad bodies must clear the next stage, their head the next floor)
    this.scene = scene;
    this.spec = spec;
    this.avatar = spec.sup ? new MonsterBody(spec.look) : new BloxityAvatar({});
    this.group = this.avatar.root;
    this.scale = scale;
    this.group.scale.setScalar(0.01);
    this.group.position.set(x, y, z);
    this.baseY = y;
    this.group.rotation.y = ry;
    scene.add(this.group);
    this.avatar.ready?.then(() => this.dress()).catch(() => this.dress());
    const lines = [{ text: spec.name, size: 54, fill: '#ffffff', font: FONT_TITLE, weight: 400 }];
    if (rarity) lines.push({ text: rarity[0], size: 40, fill: rarity[1] });
    this.label = makeBillboard(lines, 3.2);
    this.headAt = (this.avatar.tall || 5.5) * scale;   // (the monsters are not all as tall)
    this.label.position.set(x, y + this.headAt + 6, z);
    this.height = this.headAt;
    scene.add(this.label);
    this.pop = 0;
    this.baseRy = ry;
  }

  // a new name tag: the mutation (Golden, Diamond, ...) in its colour over the rarity (the Fuse Machine)
  relabel(rarity, mutation = null) {
    const old = this.label;
    const lines = [{ text: this.spec.name, size: 54, fill: '#ffffff', font: FONT_TITLE, weight: 400 }];
    if (mutation) lines.push({ text: mutation[0], size: 46, fill: mutation[1], font: FONT_TITLE, weight: 400 });
    if (rarity) lines.push({ text: rarity[0], size: 40, fill: rarity[1] });
    this.label = makeBillboard(lines, mutation ? 4.2 : 3.2);
    this.label.scale.multiplyScalar(this.labelBoost || 1);
    this.label.position.copy(old.position);
    this.label.visible = old.visible;
    this.scene.remove(old);
    old.material?.map?.dispose(); old.material?.dispose();
    this.scene.add(this.label);
  }

  dress() {
    if (this.spec.sup) { dressHero(this); return; }   // (a block character is whole already: only its glow)
    const a = this.avatar;
    const b = a.bones || {};
    const s = this.spec;
    a.anim = 'idle';
    a.update?.(0);
    a.root.updateMatrixWorld(true);
    const _m = new THREE.Matrix4();
    const attach = (boneName, obj, x, y, z, k = 1) => {
      const bone = b[boneName];
      const holder = new THREE.Group();
      holder.add(obj);
      obj.scale.multiplyScalar(k);
      if (!bone) { holder.position.set(x, y, z); a.root.add(holder); return; }
      holder.matrixAutoUpdate = false;
      holder.matrix.copy(bone.matrixWorld).invert().multiply(a.root.matrixWorld).multiply(_m.makeTranslation(x, y, z));
      bone.add(holder);
    };
    // hair
    const [hc, hs] = s.hair;
    if (s.female || hs === 'long') attach('Neck1', longHairFemale(hc), 0, 4.08, 0);
    else if (hs === 'short') attach('Neck1', shortHair(hc), 0, 4.08, 0);
    else attach('Neck1', mane(hc), 0, 4.08, 0, 0.85);
    // clothes
    const [style, main, accent] = s.top;
    attach('Spine2', topPiece(style, main, accent, s.female), 0, 4.08, 0);
    attach('ArmL1', sleevePiece(style, main, accent), 1.705, 4.09, 0);
    attach('ArmR1', sleevePiece(style, main, accent), -1.705, 4.09, 0);
    attach('LegL1', legPiece(s.legs[0], s.legs[1]), 0.595, 2.04, 0);
    attach('LegR1', legPiece(s.legs[0], s.legs[1]), -0.595, 2.04, 0);
    // the weapon: held in the right hand (pointing forward and up), or across the back
    const [kind, slot, wc] = s.weapon;
    const w = new THREE.Group();
    w.add(weaponMesh(kind, wc));
    const long = kind === 'spear' || kind === 'staff' || kind === 'scythe';
    if (slot === 'hand') {
      w.position.set(0, -2.05, 0.25);
      w.rotation.x = long ? 0.12 : 1.05;
      attach('ArmR1', w, -1.705, 4.09, 0);
    } else {
      w.position.set(0.2, long ? -1.6 : -2.6, -1.15);
      w.rotation.z = kind === 'bow' ? 0.4 : -0.6;
      attach('Spine2', w, 0, 4.08, 0);
    }
  }

  // ---- in a frame's crew (see Game.arrangeCrew):
  //   wander   walking about the floor (bounds { x0, x1, z0, z1, y }), stopping now and then
  //   stage    on a round stage: floating a little over it, facing ry, fighting on the spot (see
  //            HeroFight.js)
  setWander(bounds) {
    const was = this.mode;
    this.mode = 'wander';
    this.bounds = bounds;
    this.baseY = bounds.y;
    if (was !== 'wander') { this.target = null; this.wait = Math.random() * 1.5; }
    const g = this.group.position;
    g.x = Math.min(bounds.x1, Math.max(bounds.x0, g.x));
    g.z = Math.min(bounds.z1, Math.max(bounds.z0, g.z));
    g.y = bounds.y;
  }

  setStage(x, y, z, ry) {
    this.mode = 'stage';
    this.stageAt = { x, y, z, ry };
    this.baseY = y;
    this.group.position.set(x, y, z);
    this.floatK = 0;
  }

  // Every 5 seconds (from the moment they hatch) a character walking about a frame stomps the floor: a knee up and
  // arms raised, then the foot slams down (onStomp(hero) at the hit: the floor shakes). Returns how
  // far the body rises with it (call it after the avatar's own update).
  stompStep(dt) {
    if (!this.onStomp) return 0;
    this.stompIn = (this.stompIn ?? STOMP_EVERY) - dt;
    if (this.stompIn <= 0 && !this.stomp) { this.stomp = { t: 0, hit: false }; this.stompIn += STOMP_EVERY; }
    const st = this.stomp;
    if (!st) return 0;
    st.t += dt;
    const a = this.avatar;
    let rise;
    if (st.t < STOMP_UP) {
      const e = Math.sin((st.t / STOMP_UP) * Math.PI / 2);
      a._swing?.('LegR_Offset', -1.5 * e);
      a._swing?.('ArmL_Offset', -1.4 * e);
      a._swing?.('ArmR_Offset', -1.4 * e);
      rise = 0.18 * e;
    } else {
      const k = Math.min(1, (st.t - STOMP_UP) / (STOMP_END - STOMP_UP));
      if (!st.hit) { st.hit = true; this.onStomp(this); }
      const back = (1 - k) * (1 - k);
      a._swing?.('LegR_Offset', -1.5 * back * 0.3);
      a._swing?.('ArmL_Offset', -1.4 * back * 0.4);
      a._swing?.('ArmR_Offset', -1.4 * back * 0.4);
      a._swing?.('Spine1', 0.35 * Math.sin(k * Math.PI));                 // a heavy crouch on landing
      rise = 0;
    }
    if (st.t >= STOMP_END) this.stomp = null;
    return rise * this.scale;
  }

  // the name tag at a fixed height (y), or null: over the head; boost times its usual size
  setLabelAt(y, boost = 1) {
    this.labelY = y;
    const r = boost / (this.labelBoost || 1);
    if (r !== 1) this.label.scale.multiplyScalar(r);
    this.labelBoost = boost;
    this.followLabel();
  }

  followLabel() {
    const g = this.group.position;
    if (this.labelY != null) { this.label.position.set(g.x, this.labelY, g.z); return; }
    this.label.position.set(g.x, g.y + this.headAt + 6, g.z);
  }

  turnTo(target, dt, rate = 6) {
    const r = this.group.rotation;
    r.y += Math.atan2(Math.sin(target - r.y), Math.cos(target - r.y)) * Math.min(1, dt * rate);
  }

  updateWander(dt) {
    const g = this.group.position, b = this.bounds, a = this.avatar;
    const speed = 5 + this.scale * 1.6;
    if (this.stomp) {
      a.anim = 'idle'; a.speed = 0;
    } else if (!this.target) {
      this.wait -= dt;
      a.anim = 'idle'; a.speed = 0;
      if (this.wait <= 0) this.target = { x: b.x0 + Math.random() * (b.x1 - b.x0), z: b.z0 + Math.random() * (b.z1 - b.z0) };
    } else {
      const dx = this.target.x - g.x, dz = this.target.z - g.z, d = Math.hypot(dx, dz);
      if (d < 1.5) { this.target = null; this.wait = 1 + Math.random() * 3; }
      else {
        const step = Math.min(d, speed * dt);
        g.x += (dx / d) * step; g.z += (dz / d) * step;
        this.turnTo(Math.atan2(dx, dz), dt);
        a.anim = 'walk'; a.speed = speed / this.scale * 2.3;
      }
    }
    a.update?.(dt);
    g.y = b.y + this.stompStep(dt);
    this.followLabel();
  }

  updateStage(dt, time) {
    const g = this.group.position, s = this.stageAt, a = this.avatar;
    // float up a little off the stage, bobbing slowly
    this.floatK = Math.min(1, (this.floatK || 0) + dt * 1.5);
    const lift = (0.8 + 0.25 * this.scale + Math.sin(time * 1.7 + this.scale * 3 + s.x) * 0.35) * this.floatK;
    this.turnTo(s.ry, dt, 4);
    a.anim = 'idle'; a.speed = 0;
    a.update?.(dt);
    this.fight ??= new HeroFight(this);
    const f = this.fight.update(dt, time);
    g.set(s.x, Math.max(s.y, s.y + lift * (1 - f.down) + f.lift), s.z);
    this.followLabel();
  }

  // runs only while the player is near enough (Game decides): idle animation, a little bob, and
  // turning a bit towards the player
  update(dt, time, player) {
    if (this.spec.sup) { this.tt = (this.tt || 0) + dt; animateHero(this, this.tt, this.fight?.power || 0); }
    if (this.pop < 1) {
      this.pop = Math.min(1, this.pop + dt * 1.8);
      const k = this.pop;
      this.group.scale.setScalar(this.scale * (1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2));
    }
    if (this.mode === 'wander') { this.updateWander(dt); return; }
    if (this.mode === 'stage') { this.updateStage(dt, time); return; }
    const g = this.group.position;
    if (player && Math.hypot(player.pos.x - g.x, player.pos.z - g.z) < 40) {
      const face = Math.atan2(player.pos.x - g.x, player.pos.z - g.z);
      this.group.rotation.y += Math.atan2(Math.sin(face - this.group.rotation.y), Math.cos(face - this.group.rotation.y)) * Math.min(1, dt * 2);
    }
    this.avatar.anim = 'idle';
    this.avatar.update?.(dt);
    // stepping in place (they never walk off their spot): legs lifting in turn, arms swinging
    // with them, the body bobbing a little
    const a = this.avatar;
    this.ph = (this.ph ?? Math.random() * 6) + dt * 3.4;
    const s = Math.sin(this.ph);
    a._swing?.('LegL_Offset', Math.max(0, s) * 0.45);
    a._swing?.('LegR_Offset', Math.max(0, -s) * 0.45);
    a._swing?.('ArmL_Offset', -s * 0.35);
    if (this.spec.weapon[1] !== 'hand') a._swing?.('ArmR_Offset', s * 0.35);
    else a._swing?.('ArmR_Offset', -0.25 + s * 0.15); // (the weapon hand stays readier)
    g.y = this.baseY + Math.abs(s) * 0.12 * this.scale + this.stompStep(dt);
  }

  // put the character on another spot (at height y)
  moveTo(x, y, z) {
    this.group.position.set(x, y, z);
    this.baseY = y;
    this.followLabel();
  }

  set visible(v) { this.group.visible = this.label.visible = v; }
}

// how big each stage's guardian (and so each stage's characters) is, stage 1 first
export const GUARD_SCALE = [2.3, 2.5, 2.75, 3.0, 3.3, 3.65, 4.0, 4.45, 4.95, 5.5];
// ... and the characters out of its boxes: bigger still, on their round stages in a frame
export const HERO_SCALE = GUARD_SCALE.map((k) => Math.min(5.2, k * 1.3));

// a hero onto their round stage in a frame (Game.arrangeCrew and RemotePlot use this): floating over
// it, facing the carpet down the middle, a big name over their head. deckY: the ground floor's height
export function standOnStage(hero, frame, spot, deckY) {
  const lx = spot.lx ?? 0;
  const ry = (lx < 0 ? Math.PI / 2 : -Math.PI / 2) + (frame.ry || 0);
  const at = hero.stageAt, y = spot.extra ? deckY : spot.y;
  if (!at || at.x !== spot.x || at.y !== y || at.z !== spot.z || hero.mode !== 'stage') hero.setStage(spot.x, y, spot.z, ry);
  hero.setLabelAt(null, 1.4);
}
