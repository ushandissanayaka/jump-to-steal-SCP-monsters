// Bloxity characters in superhero costumes, for the lobby: one stands in front of each shop stall, one
// dances on the Invite Friends pad and three (gold, silver, bronze) pose on the TOP PLAYERS podium. Each is the regular Bloxity base character (the same rig as
// the players) with a voxel costume fitted onto its bones, the same way the hatched heroes get their
// clothes (see Heroes.js): suit, gloves, boots, an emblem on the chest, a mask or helmet, and a cape
// that sways.
//
// 'armor' is the red-and-gold armoured hero (full helmet with glowing eye slits, a glowing core in the
// chest, glowing palms and boot thrusters): he hovers in front of the GEAR SHOP and now and then
// raises a glowing palm.
//
// Coordinates are in the avatar's frame like the hatched heroes' outfits: torso x +-1.19,
// y 2.04..4.08, z +-0.68; head on Neck1 from y 4.08, about 1.45 tall; each piece is built round the
// bone it hangs from.

import * as THREE from 'three';
import { BloxityAvatar } from './BloxityAvatar.js';
import { Voxels } from '../util/bake.js';
import { glowMap } from './Effects.js';
import { canvasTexture } from '../util/canvasText.js';
import { BADDIES, dressBaddie } from './BaddieLooks.js';

// ---------------------------------------------------------------- the costumes
// suit / accent: main colours; gloves, boots; emblem: [kind, colour, background]; mask: 'domino' |
// 'cowl' | 'helmet'; cape: colour or null; hair: colour (shows with a domino mask)
export const COSTUMES = {
  // red and gold armour (GEAR SHOP)
  armor: { armor: true, suit: '#c8161e', accent: '#f2b42a', dark: '#7a0c10', glow: '#bff8ff' },
  // green suit with a yellow lightning bolt and a yellow cape (UPGRADES)
  volt: { suit: '#1fae4a', accent: '#141418', gloves: '#141418', boots: '#141418', emblem: ['bolt', '#ffe03a', '#141418'], mask: 'domino', maskColor: '#141418', cape: '#ffd21f', hair: '#2a1a10' },
  // purple suit with a white star, a cowl and a magenta cape (TRAILS)
  nova: { suit: '#6a2ad8', accent: '#f4f4f8', gloves: '#f4f4f8', boots: '#f4f4f8', emblem: ['star', '#ffffff', '#3a1580'], mask: 'cowl', maskColor: '#4a1aa0', cape: '#ff4ac8' },
  // blue suit, red cape and boots, a gold star (SELL HEROES)
  captain: { suit: '#1f4ad8', accent: '#ffcf33', gloves: '#d8262e', boots: '#d8262e', emblem: ['star', '#ffcf33', '#d8262e'], mask: 'domino', maskColor: '#0f2a8a', cape: '#d8262e', hair: '#f0c040' },
  // white and gold with a gold cape (dancing on the INVITE pad)
  star: { suit: '#f8f6ff', accent: '#ffc21a', gloves: '#ffc21a', boots: '#ffc21a', emblem: ['heart', '#ff4a8a', '#ffc21a'], mask: 'domino', maskColor: '#ffc21a', cape: '#ffb01a', hair: '#ff7a1a' },
  // the TOP PLAYERS podium: 1st in gold with a crown and a red cape, 2nd in silver, 3rd in bronze
  gold: { suit: '#ffcf2a', accent: '#b07a00', gloves: '#ffffff', boots: '#ffffff', emblem: ['n1', '#ffffff', '#b07a00'], mask: 'domino', maskColor: '#b07a00', cape: '#d8262e', hair: '#3a2210', crown: true },
  silver: { suit: '#d8dde6', accent: '#5a6478', gloves: '#5a6478', boots: '#5a6478', emblem: ['n2', '#ffffff', '#5a6478'], mask: 'cowl', maskColor: '#8a94a8', cape: '#2f6aff' },
  bronze: { suit: '#d88a4a', accent: '#6a3a1a', gloves: '#6a3a1a', boots: '#6a3a1a', emblem: ['n3', '#ffffff', '#6a3a1a'], mask: 'domino', maskColor: '#6a3a1a', cape: '#1fae4a', hair: '#141418' },

  // ---- anime-style fighters (the hub's starting place: on aura pads round the Battle Tower, by the
  // shops and at the Safe Zone). Our own characters: big spiky or long hair, an open long coat over a
  // shirt with a sash, wide trousers, a sword on the back, and an aura flickering round them.
  //   hair / style ('spiky' | 'swept' | 'long'), coat / trim (its edges and cuffs), shirt, sash,
  //   pants, shoes, band (a headband, or null), sword (its sheath colour, or null), aura (its colour)
  blaze: { anime: true, hair: '#e8302a', style: 'spiky', coat: '#1c1c24', trim: '#ff5a2a', shirt: '#f4f0ea', sash: '#ff5a2a', pants: '#2a2a34', shoes: '#141418', band: null, sword: '#7a1a14', aura: '#ff6a2a' },
  frost: { anime: true, hair: '#f2f6ff', style: 'swept', coat: '#f8f8fc', trim: '#3ab8ff', shirt: '#1a2a4a', sash: '#3ab8ff', pants: '#1a2a4a', shoes: '#0e1428', band: null, sword: '#e8eef8', aura: '#7adcff' },
  storm: { anime: true, hair: '#ffd23a', style: 'spiky', coat: '#1f2a6a', trim: '#ffd23a', shirt: '#141418', sash: '#ffd23a', pants: '#141a3a', shoes: '#0a0a12', band: '#2a2a34', sword: null, aura: '#ffe14a' },
  shade: { anime: true, hair: '#1a1424', style: 'long', coat: '#3a1a5a', trim: '#c8b0ff', shirt: '#141418', sash: '#c8b0ff', pants: '#1a1424', shoes: '#0a0a10', band: null, sword: '#2a1a3a', aura: '#b45bff' },
  jade: { anime: true, hair: '#2ad86a', style: 'spiky', coat: '#0f6a3a', trim: '#f4f0ea', shirt: '#f4f0ea', sash: '#141418', pants: '#f4f0ea', shoes: '#141418', band: '#141418', sword: null, aura: '#5dff8a' },
  bloom: { anime: true, hair: '#ff8ac8', style: 'long', coat: '#e8243a', trim: '#ffffff', shirt: '#ffffff', sash: '#ffd23a', pants: '#2a1a24', shoes: '#141418', band: '#e8243a', sword: '#ffd23a', aura: '#ff7ad8' },
  ember: { anime: true, hair: '#ff8a1a', style: 'swept', coat: '#5a1a0e', trim: '#ffb43a', shirt: '#2a1a14', sash: '#ffb43a', pants: '#2a1a14', shoes: '#141418', band: null, sword: '#141418', aura: '#ff9a2a' },
  tide: { anime: true, hair: '#2a6aff', style: 'spiky', coat: '#eef4ff', trim: '#2a6aff', shirt: '#2a6aff', sash: '#141418', pants: '#1a2a5a', shoes: '#0e1428', band: '#2a6aff', sword: '#2a6aff', aura: '#4ac8ff' },
};
// the anime fighters' keys (for the hub to pick from)
export const ANIME_LOOKS = ['blaze', 'frost', 'storm', 'shade', 'jade', 'bloom', 'ember', 'tide'];

const shade = (hex, k) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;
const glowMat = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });

function glowSprite(color, size, opacity = 0.85) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size);
  return s;
}

// ---------------------------------------------------------------- chest emblems (canvas pictures)
const emblemCache = new Map();
function emblemTexture(kind, color, back) {
  const key = `${kind}|${color}|${back}`;
  if (emblemCache.has(key)) return emblemCache.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const m = 64;
  // a round badge with a white rim
  g.fillStyle = '#ffffff';
  g.beginPath(); g.arc(m, m, 62, 0, Math.PI * 2); g.fill();
  g.fillStyle = back;
  g.beginPath(); g.arc(m, m, 54, 0, Math.PI * 2); g.fill();
  g.fillStyle = color;
  g.strokeStyle = 'rgba(0,0,0,0.35)';
  g.lineWidth = 4;
  g.beginPath();
  if (kind === 'star') {
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 18 : 42;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      g.lineTo(m + Math.cos(a) * r, m + 4 + Math.sin(a) * r);
    }
  } else if (kind === 'bolt') {
    for (const [x, y] of [[74, 14], [38, 70], [60, 70], [50, 114], [92, 52], [68, 52], [80, 14]]) g.lineTo(x, y);
  } else if (kind[0] === 'n') {   // a big number (n1, n2, n3)
    g.font = '900 84px Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 8;
    g.strokeText(kind.slice(1), m, m + 5);
    g.fillText(kind.slice(1), m, m + 5);
  } else if (kind === 'heart') {
    g.moveTo(m, 100);
    g.bezierCurveTo(16, 70, 22, 26, m, 46);
    g.bezierCurveTo(106, 26, 112, 70, m, 100);
  }
  g.closePath();
  g.fill();
  g.stroke();
  const tex = canvasTexture(c);
  emblemCache.set(key, tex);
  return tex;
}

function emblemPlane(kind, color, back, size) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: emblemTexture(kind, color, back), transparent: true, alphaTest: 0.1 }));
  return mesh;
}

// ---------------------------------------------------------------- suit pieces (cloth heroes)
function suitTorso(c) {
  const v = new Voxels();
  const W = 2.6;
  v.box(0, -2.12, 0, W, 2.16, 1.56, c.suit);
  v.box(0, -0.28, 0, 1.5, 0.3, 1.4, shade(c.suit, 0.75));                  // the collar
  for (const s of [-1, 1]) v.box(s * 1.05, -0.95, 0.79, 0.12, 0.9, 0.03, c.accent, { rz: s * 0.35 }); // chest lines
  v.box(0, -2.12, 0, W + 0.08, 0.3, 1.62, c.accent);                       // the belt
  v.box(0, -2.1, 0.82, 0.55, 0.36, 0.06, shade(c.accent, 0.8));            // its buckle
  const g = new THREE.Group();
  g.add(v.mesh());
  const [kind, color, back] = c.emblem;
  const e = emblemPlane(kind, color, back, 1.15);
  e.position.set(0, -1.0, 0.8);
  g.add(e);
  return g;
}

function suitSleeve(c) {
  const v = new Voxels();
  v.box(0, -1.9, 0, 1.22, 1.95, 1.54, c.suit);
  v.box(0, -2.12, 0, 1.32, 0.75, 1.62, c.gloves);                          // the glove, a flared cuff
  v.box(0, -1.45, 0, 1.4, 0.18, 1.7, shade(c.gloves, 0.85));
  return v.mesh();
}

function suitLeg(c) {
  const v = new Voxels();
  v.box(0, -1.85, 0, 1.34, 1.86, 1.52, c.suit);
  v.box(0, -2.1, 0.08, 1.42, 1.05, 1.74, c.boots);                          // the boot, up the shin
  v.box(0, -1.12, 0.04, 1.5, 0.2, 1.78, shade(c.boots, 0.82));              // its cuff
  return v.mesh();
}

function hair(color) {
  const v = new Voxels();
  v.box(0, 1.2, -0.05, 1.54, 0.38, 1.56, color);
  v.box(0, 0.4, -0.72, 1.54, 1.05, 0.2, color);
  for (const s of [-1, 1]) v.box(s * 0.75, 0.75, -0.1, 0.12, 0.65, 1.3, color);
  for (let k = 0; k < 4; k++) v.box(-0.5 + k * 0.34, 1.32 + (k % 2) * 0.12, 0.45 - k * 0.12, 0.34, 0.4, 0.5, color, { rx: -0.4 }); // spiky top
  return v.mesh();
}

// a small gold crown on top of the hair, with a red gem in front
function crown() {
  const v = new Voxels();
  const G = '#ffd21f';
  v.box(0, 1.55, 0, 1.3, 0.3, 1.3, G);
  for (const [x, z] of [[-0.5, 0.5], [0, 0.5], [0.5, 0.5], [-0.5, -0.5], [0, -0.5], [0.5, -0.5], [-0.5, 0], [0.5, 0]]) v.box(x, 1.85, z, 0.26, 0.32, 0.26, G);
  v.box(0, 1.6, 0.66, 0.26, 0.2, 0.06, '#e0202a', { plain: true });
  return v.mesh();
}

// a band over the eyes with two white lenses
function dominoMask(color) {
  const v = new Voxels();
  v.box(0, 0.6, 0.72, 1.52, 0.38, 0.1, color);
  for (const s of [-1, 1]) {
    v.box(s * 0.3, 0.67, 0.78, 0.34, 0.2, 0.03, '#ffffff', { plain: true });
    v.box(s * 0.82, 0.62, 0.55, 0.1, 0.22, 0.4, color, { rz: s * 0.3 });   // the ties at the sides
  }
  return v.mesh();
}

// a hood over the top, back and sides with the eye band; the mouth and chin stay bare
function cowl(color) {
  const v = new Voxels();
  v.box(0, 0.92, 0, 1.6, 0.62, 1.6, color);
  v.box(0, -0.06, -0.73, 1.6, 1.0, 0.16, color);
  for (const s of [-1, 1]) v.box(s * 0.76, -0.06, 0.02, 0.1, 1.0, 1.5, color);
  v.box(0, 0.55, 0.74, 1.6, 0.4, 0.1, color);
  for (const s of [-1, 1]) v.box(s * 0.3, 0.63, 0.8, 0.36, 0.2, 0.03, '#ffffff', { plain: true });
  v.box(0, 1.1, 0.78, 0.5, 0.36, 0.06, shade(color, 0.7), { rz: Math.PI / 4 }); // a diamond on the brow
  return v.mesh();
}

// the cape: hangs from the shoulders (its group's origin), widening to the bottom
function cape(color) {
  const v = new Voxels();
  const dark = shade(color, 0.78);
  const rows = 6, len = 4.0;
  for (let i = 0; i < rows; i++) {
    const w = 2.3 + (i / (rows - 1)) * 0.9;
    v.box(0, -((i + 1) * len) / rows, 0, w, len / rows + 0.02, 0.12, i % 2 ? dark : color);
  }
  for (const s of [-1, 1]) v.box(s * 1.05, -0.3, 0.45, 0.6, 0.3, 0.95, color); // over the shoulders
  return v.mesh();
}

// ---------------------------------------------------------------- the anime fighters' pieces
// big anime hair: a cap over the head and spikes (straight up and out, swept back, or long down the
// back with a tail)
function animeHair(c) {
  const v = new Voxels();
  const h = c.hair, d = shade(h, 0.82);
  v.box(0, 1.15, -0.05, 1.62, 0.5, 1.64, h);                               // the cap
  v.box(0, 0.25, -0.76, 1.62, 1.35, 0.22, h);                              // the back
  for (const s of [-1, 1]) v.box(s * 0.78, 0.55, -0.12, 0.14, 0.95, 1.36, h); // the sides
  // the fringe over the brow: three pointed locks
  for (const [x, r] of [[-0.48, 0.35], [0, 0], [0.48, -0.35]]) v.box(x, 1.02, 0.74, 0.46, 0.62, 0.16, d, { rz: r, rx: 0.25 });
  if (c.style === 'spiky') {
    // spikes all round, pointing up and out
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const x = Math.sin(a) * 0.55, z = Math.cos(a) * 0.5 - 0.1;
      v.box(x, 1.5, z, 0.42, 1.25, 0.42, i % 2 ? h : d, { rx: Math.cos(a) * 0.55, rz: -Math.sin(a) * 0.55 });
    }
    v.box(0, 1.6, -0.1, 0.5, 1.5, 0.5, h);                                 // the tallest in the middle
  } else if (c.style === 'swept') {
    // long spikes swept back over the head
    for (let i = 0; i < 5; i++) {
      const x = -0.6 + i * 0.3;
      v.box(x, 1.25, -0.3, 0.34, 0.45, 1.9, i % 2 ? h : d, { rx: -0.45, rz: x * 0.25 });
    }
  } else {
    // long hair down the back to the shoulder blades, and a tail tied high
    v.box(0, -0.9, -0.74, 1.5, 1.7, 0.3, h);
    for (const s of [-1, 1]) v.box(s * 0.74, -0.3, 0.32, 0.2, 1.3, 0.34, d);   // locks framing the face
    v.box(0, 1.2, -0.95, 0.4, 0.35, 0.35, '#ffffff');                      // the tie
    v.box(0, 0.2, -1.12, 0.45, 2.0, 0.4, h, { rx: 0.18 });                 // the tail
  }
  return v.mesh();
}

// a cloth headband round the brow with a metal plate in front, the ends trailing behind
function headband(color) {
  const v = new Voxels();
  v.box(0, 0.78, 0, 1.66, 0.3, 1.66, color);
  v.box(0, 0.76, 0.84, 0.8, 0.36, 0.06, '#c8ccd6');
  v.box(0, 0.86, 0.88, 0.5, 0.06, 0.02, '#6a707e', { plain: true });
  for (const s of [-1, 1]) v.box(s * 0.22, 0.4, -0.95, 0.22, 0.9, 0.06, color, { rz: s * 0.25 });
  return v.mesh();
}

// the body: a shirt with an open long coat over it (raised collar, coloured edges), and a sash
function animeTorso(c) {
  const v = new Voxels();
  const W = 2.62;
  v.box(0, -2.12, 0, W, 2.16, 1.56, c.shirt);                              // the shirt
  v.box(0, -2.12, -0.06, W + 0.1, 2.2, 1.5, c.coat);                       // the coat's back and sides
  for (const s of [-1, 1]) {
    v.box(s * 0.85, -2.12, 0.78, 0.95, 2.2, 0.1, c.coat);                  // the open front panels
    v.box(s * 0.36, -2.12, 0.84, 0.12, 2.2, 0.06, c.trim);                 // their edges
    v.box(s * 0.55, -0.42, 0.5, 0.6, 0.62, 0.9, c.coat, { rz: s * 0.25 });  // the raised collar
    v.box(s * 0.82, -0.16, 0.48, 0.1, 0.5, 0.9, c.trim, { rz: s * 0.25 });
  }
  v.box(0, -2.0, 0, W + 0.18, 0.36, 1.68, c.sash);                         // the sash
  v.box(-0.7, -2.3, 0.86, 0.3, 0.7, 0.08, c.sash, { rz: 0.2 });            // its knot's tails
  v.box(-0.5, -2.3, 0.86, 0.3, 0.6, 0.08, shade(c.sash, 0.8), { rz: -0.1 });
  return v.mesh();
}

// a coat sleeve with a wide cuff in the trim colour (the hand stays bare)
function animeSleeve(c) {
  const v = new Voxels();
  v.box(0, -1.55, 0, 1.28, 1.6, 1.6, c.coat);
  v.box(0, -1.6, 0, 1.42, 0.3, 1.74, c.trim);
  return v.mesh();
}

// wide trousers and shoes
function animeLeg(c) {
  const v = new Voxels();
  v.box(0, -1.75, 0, 1.4, 1.78, 1.6, c.pants);
  v.box(0, -1.85, 0, 1.48, 0.25, 1.66, shade(c.pants, 0.8));               // gathered at the shin
  v.box(0, -2.12, 0.1, 1.38, 0.42, 1.8, c.shoes);
  return v.mesh();
}

// the coat's long tails, hanging from the waist at the back (sways like a cape)
function coatTails(c) {
  const v = new Voxels();
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      v.box(s * 0.66, -0.55 * (i + 1), 0, 1.25 + i * 0.06, 0.57, 0.12, i % 2 ? shade(c.coat, 0.88) : c.coat);
    }
    v.box(s * 0.66, -2.3, 0.02, 1.4, 0.14, 0.14, c.trim);
  }
  return v.mesh();
}

// a sword in its sheath, across the back (hilt over the right shoulder)
function backSword(color) {
  const v = new Voxels();
  v.box(0, -1.2, 0, 0.32, 3.6, 0.26, color);                               // the sheath
  v.box(0, 0.6, 0, 0.7, 0.14, 0.4, '#ffd23a');                             // the guard
  v.box(0, 0.68, 0, 0.22, 1.1, 0.22, '#2a1a14');                           // the grip
  for (let y = 0.78; y < 1.7; y += 0.24) v.box(0, y, 0, 0.26, 0.08, 0.26, '#f4f0ea');
  v.box(0, 1.8, 0, 0.3, 0.18, 0.3, '#ffd23a');
  return v.mesh();
}

// ---------------------------------------------------------------- the armoured hero's pieces
function armorTorso(c, glows) {
  const v = new Voxels();
  const W = 2.64;
  v.box(0, -2.12, 0, W, 2.18, 1.62, c.suit);
  for (let r = 0; r < 3; r++) for (const s of [-1, 1]) v.box(s * 0.36, -2.0 + r * 0.38, 0.8, 0.6, 0.3, 0.08, c.accent); // the plates over the belly
  v.box(0, -0.85, 0.8, 1.9, 0.9, 0.06, shade(c.suit, 0.85));               // the chest plate
  for (const s of [-1, 1]) v.box(s * 1.55, -0.75, 0, 1.0, 0.75, 1.8, c.suit, { rz: -s * 0.3 }); // shoulder plates
  for (const s of [-1, 1]) v.box(s * 1.6, -0.77, 0.9, 0.85, 0.12, 0.04, c.accent, { rz: -s * 0.3 });
  v.box(0, -0.3, 0, 1.4, 0.3, 1.4, c.dark);                                 // the neck seal
  v.box(0, -2.16, 0, W + 0.1, 0.26, 1.7, shade(c.accent, 0.8));            // the belt
  v.box(0, -0.88, 0.84, 0.86, 0.86, 0.06, c.dark);                          // the core's housing
  const g = new THREE.Group();
  g.add(v.mesh());
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.1, 20), glowMat(c.glow));
  core.rotation.x = Math.PI / 2;
  core.position.set(0, -0.45, 0.9);
  g.add(core);
  const halo = glowSprite(c.glow, 1.8, 0.75);
  halo.position.set(0, -0.45, 1.0);
  g.add(halo);
  glows.push({ sprite: halo, base: 1.8, rate: 2.6 });
  return g;
}

function armorSleeve(c, glows, palms) {
  const v = new Voxels();
  v.box(0, -1.95, 0, 1.3, 2.0, 1.62, c.suit);
  v.box(0, -1.85, 0, 1.38, 0.6, 1.7, c.accent);                            // the gold forearm plate
  v.box(0, -2.14, 0, 1.36, 0.36, 1.66, c.dark);                            // the gauntlet
  v.box(0, -0.25, 0, 1.36, 0.25, 1.68, c.dark);
  const g = new THREE.Group();
  g.add(v.mesh());
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.5), glowMat(c.glow));
  palm.position.set(0, -2.17, 0);
  g.add(palm);
  const halo = glowSprite(c.glow, 0.9, 0.7);
  halo.position.set(0, -2.3, 0);
  g.add(halo);
  glows.push({ sprite: halo, base: 0.9, rate: 3.4 });
  palms.push(halo);
  return g;
}

function armorLeg(c, glows) {
  const v = new Voxels();
  v.box(0, -1.88, 0, 1.4, 1.9, 1.6, c.suit);
  v.box(0, -0.75, 0.02, 1.46, 0.7, 1.66, c.accent);                        // the thigh plate
  v.box(0, -1.25, 0.08, 1.46, 0.3, 1.72, c.dark);                          // the knee
  v.box(0, -2.12, 0.1, 1.48, 0.8, 1.8, c.suit);                            // the boot
  v.box(0, -2.14, 0.1, 1.52, 0.18, 1.84, c.dark);
  const g = new THREE.Group();
  g.add(v.mesh());
  const flame = glowSprite('#ffd58a', 1.4, 0.85);   // the thruster under the boot
  flame.position.set(0, -2.45, 0.1);
  g.add(flame);
  glows.push({ sprite: flame, base: 1.4, rate: 14, jitter: true });
  return g;
}

function armorHelmet(c) {
  const v = new Voxels();
  v.box(0, -0.08, 0, 1.64, 1.66, 1.64, c.suit);
  v.box(0, 1.56, -0.05, 1.1, 0.12, 1.4, c.suit);                           // the crest
  v.box(0, 0.05, 0.8, 1.22, 1.3, 0.08, c.accent);                          // the gold faceplate
  v.box(0, -0.02, 0.84, 0.75, 0.3, 0.06, shade(c.accent, 0.85));           // its chin
  v.box(0, 0.36, 0.86, 0.46, 0.05, 0.03, c.dark, { plain: true });         // the mouth line
  for (const s of [-1, 1]) {
    v.box(s * 0.84, 0.35, 0.05, 0.06, 0.55, 0.6, c.dark);                  // ear discs
    v.box(s * 0.64, 0.05, 0.8, 0.16, 1.22, 0.07, c.suit);                  // the red edge round the face
  }
  const g = new THREE.Group();
  g.add(v.mesh());
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.11, 0.04), glowMat(c.glow));
    eye.position.set(s * 0.29, 0.86, 0.86);
    eye.rotation.z = s * -0.12;
    g.add(eye);
  }
  return g;
}

// ---------------------------------------------------------------- one costumed character
const WAVE_EVERY = 6.5;   // seconds between waves (or palm raises)
const WAVE_TIME = 1.6;

// The flames licking up an anime fighter's sides: rising in a slow swirl, flickering and fading, over and
// over. One Points mesh a fighter, moved in the shader (nothing to do per flame, one draw call).
let _flameMat = null;
const flameMat = () => (_flameMat ??= new THREE.ShaderMaterial({
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: { value: 0 }, uH: { value: 720 }, map: { value: glowMap() } },
  vertexShader: `
    attribute vec4 aSeed;   // angle, phase, speed, time offset
    attribute vec3 aColor;
    uniform float uTime, uH;
    varying vec3 vC; varying float vA;
    #include <fog_pars_vertex>
    void main() {
      float t = fract(aSeed.y + uTime * aSeed.z), a = aSeed.x + (uTime + aSeed.w) * 0.6, r = 1.9 - t * 0.9;
      vec4 mvPosition = modelViewMatrix * vec4(cos(a) * r, 0.2 + t * 7.2, sin(a) * r, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      gl_PointSize = (2.2 * (1.0 - t) + 0.4) * length(modelMatrix[0].xyz) * projectionMatrix[1][1] * uH * 0.5 / max(0.1, -mvPosition.z);
      vC = aColor; vA = 0.75 * sin(t * 3.14159);
      #include <fog_vertex>
    }`,
  fragmentShader: `
    uniform sampler2D map;
    varying vec3 vC; varying float vA;
    #include <common>
    #include <fog_pars_fragment>
    void main() {
      vec4 t = texture2D(map, gl_PointCoord);
      gl_FragColor = vec4(vC * t.rgb, t.a * vA);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
}));
function auraFlames(color) {
  const n = 14, seed = new Float32Array(n * 4), col = new Float32Array(n * 3), c = new THREE.Color(color), off = Math.random() * 10;
  for (let i = 0; i < n; i++) {
    seed.set([(i / n) * Math.PI * 2, Math.random(), 0.7 + Math.random() * 0.6, off], i * 4);
    col.set(i % 3 ? [c.r, c.g, c.b] : [1, 1, 1], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 3.8, 0), 6);
  const p = new THREE.Points(g, flameMat());
  p.onBeforeRender = (r) => { const u = p.material.uniforms; u.uTime.value = (performance.now() / 1000) % 3600; u.uH.value = r.domElement.height; };
  return p;
}

export class CostumedHero {
  // costume: a key of COSTUMES; mode: 'shop' (stands, waves now and then; the armoured one hovers),
  // 'dance', or a podium pose: 'win' (both fists pumping overhead), 'fly' (one fist up, floating a
  // little) or 'wave' (waving often)
  constructor(costume, mode = 'shop') {
    this.c = COSTUMES[costume] || BADDIES[costume] || COSTUMES.captain;   // (the baddies: see BaddieLooks.js)
    this.mode = mode;
    this.avatar = new BloxityAvatar({});
    this.root = new THREE.Group();          // placed by the caller; the avatar bobs inside it
    this.root.add(this.avatar.root);
    this.glows = [];
    this.palms = [];
    this.capes = [];
    this.t = Math.random() * 10;
    this.waveIn = 1 + Math.random() * WAVE_EVERY;
    if (this.c.aura) this.buildAura(this.c.aura);
    this.avatar.ready?.then(() => this.dress()).catch(() => this.dress());
  }

  dress() {
    const a = this.avatar;
    const b = a.bones || {};
    const c = this.c;
    a.anim = 'idle';
    a.update?.(0);
    a.root.updateMatrixWorld(true);
    const _m = new THREE.Matrix4();
    const attach = (boneName, obj, x, y, z) => {
      const bone = b[boneName];
      const holder = new THREE.Group();
      holder.add(obj);
      if (!bone) { holder.position.set(x, y, z); a.root.add(holder); return; }
      holder.matrixAutoUpdate = false;
      holder.matrix.copy(bone.matrixWorld).invert().multiply(a.root.matrixWorld).multiply(_m.makeTranslation(x, y, z));
      bone.add(holder);
    };
    if (c.baddie) { dressBaddie(c, attach); return; }
    if (c.anime) {
      attach('Neck1', animeHair(c), 0, 4.08, 0);
      if (c.band) attach('Neck1', headband(c.band), 0, 4.08, 0);
      attach('Spine2', animeTorso(c), 0, 4.08, 0);
      attach('ArmL1', animeSleeve(c), 1.705, 4.09, 0);
      attach('ArmR1', animeSleeve(c), -1.705, 4.09, 0);
      attach('LegL1', animeLeg(c), 0.595, 2.04, 0);
      attach('LegR1', animeLeg(c), -0.595, 2.04, 0);
      const tails = new THREE.Group();
      tails.add(coatTails(c));
      tails.position.set(0, -2.0, -0.8);
      attach('Spine2', tails, 0, 4.08, 0);
      this.capes.push(tails);
      if (c.sword) {
        const sw = backSword(c.sword);
        sw.position.set(0, -1.1, -0.95);
        sw.rotation.z = -0.65;
        attach('Spine2', sw, 0, 4.08, 0);
      }
      return;
    }
    if (c.armor) {
      attach('Neck1', armorHelmet(c), 0, 4.08, 0);
      attach('Spine2', armorTorso(c, this.glows), 0, 4.08, 0);
      attach('ArmL1', armorSleeve(c, this.glows, this.palms), 1.705, 4.09, 0);
      attach('ArmR1', armorSleeve(c, this.glows, this.palms), -1.705, 4.09, 0);
      attach('LegL1', armorLeg(c, this.glows), 0.595, 2.04, 0);
      attach('LegR1', armorLeg(c, this.glows), -0.595, 2.04, 0);
      return;
    }
    if (c.mask === 'cowl') attach('Neck1', cowl(c.maskColor), 0, 4.08, 0);
    else {
      attach('Neck1', hair(c.hair), 0, 4.08, 0);
      attach('Neck1', dominoMask(c.maskColor), 0, 4.08, 0);
    }
    if (c.crown) attach('Neck1', crown(), 0, 4.08, 0);
    attach('Spine2', suitTorso(c), 0, 4.08, 0);
    attach('ArmL1', suitSleeve(c), 1.705, 4.09, 0);
    attach('ArmR1', suitSleeve(c), -1.705, 4.09, 0);
    attach('LegL1', suitLeg(c), 0.595, 2.04, 0);
    attach('LegR1', suitLeg(c), -0.595, 2.04, 0);
    if (c.cape) {
      const pivot = new THREE.Group();
      pivot.add(cape(c.cape));
      pivot.position.set(0, -0.1, -0.86);
      attach('Spine2', pivot, 0, 4.08, 0);
      this.capes.push(pivot);
    }
  }

  // the aura of an anime fighter: a soft glow round them, and flames licking up their sides (sprites,
  // flickering, rising and fading over and over; in the avatar's own units)
  buildAura(color) {
    this.aura = new THREE.Group();
    this.root.add(this.aura);
    const body = glowSprite(color, 9, 0.5);
    body.position.y = 3.2;
    this.aura.add(body);
    this.auraBody = body;
    this.aura.add(auraFlames(color));
  }

  updateAura() {
    if (!this.aura) return;
    this.auraBody.material.opacity = 0.38 + Math.sin(this.t * 5) * 0.08 + Math.random() * 0.06;
  }

  update(dt) {
    this.t += dt;
    this.updateAura();
    const t = this.t, a = this.avatar, c = this.c;
    const dancing = this.mode === 'dance';
    a.anim = dancing ? 'dance' : 'idle';
    a.update?.(dt);

    // the podium poses
    const m = this.mode;
    if (m === 'win') {
      const pump = Math.abs(Math.sin(t * 3.2)) * 0.25;
      a._swing?.('ArmL_Offset', -2.85 + pump);
      a._swing?.('ArmR_Offset', -2.85 + pump);
    } else if (m === 'fly') {
      a._swing?.('ArmR_Offset', -3.0);                          // a fist straight up, ready to take off
      a._swing?.('ArmL_Offset', 0.25);
      a._swing?.('LegL_Offset', -0.3);
    }

    // now and then: a wave (a hand up over the head, waggling), or the armoured hero's glowing palm
    let wave = 0;
    if (!dancing && m !== 'win' && m !== 'fly') {
      if (m === 'wave' && this.waveIn > 2) this.waveIn = 2;   // the podium waver waves often
      this.waveIn -= dt;
      if (this.waveIn <= -WAVE_TIME) this.waveIn = WAVE_EVERY;
      if (this.waveIn < 0) wave = Math.sin((-this.waveIn / WAVE_TIME) * Math.PI);
      if (wave > 0) {
        if (c.armor) a._swing?.('ArmR_Offset', -1.55 * Math.min(1, wave * 1.6));   // the palm straight out in front
        else a._swing?.('ArmR_Offset', (-2.7 + Math.sin(t * 14) * 0.25) * Math.min(1, wave * 1.6));
      }
    }

    // the armoured hero hovers on his thrusters; the others stand (the dancer hops to the beat)
    const y = (c.armor || c.anime) && !dancing ? (c.anime ? 0.5 : 0.9) + Math.sin(t * 2.2) * (c.anime ? 0.18 : 0.25) : dancing ? Math.abs(Math.sin(t * 6.5)) * 0.5
      : m === 'fly' ? 0.35 + Math.sin(t * 2) * 0.2 : m === 'win' ? Math.abs(Math.sin(t * 3.2)) * 0.25 : 0;
    a.root.position.y = y;
    if (dancing) a.root.rotation.y = Math.sin(t * 1.6) * 0.6;

    for (const g of this.glows) {
      let k = 1 + Math.sin(t * g.rate) * 0.12;
      if (g.jitter) k = 0.85 + Math.random() * 0.35;
      g.sprite.scale.setScalar(g.base * k);
    }
    // the raised palm flares up
    if (this.palms[1]) this.palms[1].scale.setScalar(0.9 * (1 + wave * 2.2));
    const lively = dancing || m === 'fly' || m === 'win';
    for (const p of this.capes) p.rotation.x = (lively ? 0.35 : 0.12) + Math.sin(t * (lively ? 5 : 1.7)) * (lively ? 0.18 : 0.06);
  }
}
