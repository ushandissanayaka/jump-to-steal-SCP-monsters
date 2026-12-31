// Builds the characters that come out of the lucky blocks: women and men in the style of the track's baddies
// (the same faces, tapering hair and layered clothes: BaddieKit.js), lighter to draw, since a frame holds many.
// Everything about one of them is in their look (see AnimeHeroes.js):
//
//   male, skin, eye, mark, mouth           the face
//   hair [colour, darker, tips], cut       the hair (see CUTS), bangs: the fringe (see head in BaddieKit.js)
//   gear [name ...]                        what is on the head (see GEAR)
//   top                                    the clothes (see TOPS): a the main colour, b the one under it, t the trim, m metal
//   low                                    'skirt' | 'gown' | 'hakama' | 'trousers' | 'plate' | 'shorts'; legs: [stocking or trousers, boots]
//   back [name ...]                        what hangs behind (see BACKS)
//   arm, wc { m, a, b, g }                 the weapon (HeroArms.js) and its colours

import * as THREE from 'three';
import {
  Sculpt, shade, painted, tube, ball, ring, gem, plate, glowing, build, print, PATTERN, head, backHair, sideLocks, skirt, coatTails, cape, featherWing, batWing,
} from './BaddieKit.js';
import { ARMS } from './HeroArms.js';

const TAU = Math.PI * 2, DARK = '#1c1826', GOLD = '#f0b830';
const both = (fn) => { fn(-1); fn(1); };

// ---------------------------------------------------------------- hair: what is behind the fringe
const spikes = (k, list, c) => list.forEach(([x, y, z, dx, dy, dz, len, r, bend = -0.15], i) => k.spike([x, y, z], [dx, dy, dz], len, r, i % 2 ? c[1] : c[0], { tip: c[2], bend }));
const CUTS = {
  long: (k, c) => { sideLocks(k, c, 2.2); backHair(k, c, { n: 6, len: 4.2, fan: 0.7 }); },
  waves: (k, c) => { sideLocks(k, c, 2.8, 0.2); backHair(k, c, { n: 6, len: 4.4, wave: 0.28, fan: 1.1 }); },
  hime: (k, c) => { both((s) => k.box(s * 0.86, 0.5, 0.5, 0.26, 1.4, 0.4, c[0], { r: 0.09 })); backHair(k, c, { n: 6, len: 4.8, wave: 0.02, fan: 0.5 }); },
  pony: (k, c) => { sideLocks(k, c, 1.6); ring(k, 0, 1.5, -0.84, 0.3, 0.11, DARK, { rx: 0.9 }); for (let i = 0; i < 6; i++) { const u = i / 5 - 0.5; tube(k, [[u * 0.3, 1.5, -0.8], [u, 2.1, -1.4], [u * 1.5, 0.8, -2.1], [u * 1.1, -1.3 - (i % 2) * 0.6, -1.9]], 0.27, 0.02, c[i % 2], { tip: c[2], belly: 0.13 }); } },
  sidepony: (k, c) => { k.box(-0.9, 0.6, 0.3, 0.24, 1.3, 0.5, c[1], { r: 0.1 }); ball(k, 0.95, 1.2, -0.3, 0.36, c[0]); for (let i = 0; i < 5; i++) tube(k, [[1.0, 1.2, -0.3], [1.7, 1.3, -0.3 + (i - 2) * 0.16], [1.8 + (i % 2) * 0.2, 0.0, -0.1 + (i - 2) * 0.24], [1.4 + (i % 2) * 0.3, -1.9 - (i % 3) * 0.3, 0.1 + (i - 2) * 0.24]], 0.25, 0.02, c[i % 2], { tip: c[2], belly: 0.12 }); },
  twin: (k, c) => { sideLocks(k, c, 1.4); both((s) => { ball(k, s * 0.92, 1.36, -0.3, 0.36, c[0]); for (let i = 0; i < 4; i++) { const f = (i / 3 - 0.5) * 0.9; tube(k, [[s * 1.05, 1.3, -0.34], [s * 1.75, 1.4, -0.5 + f * 0.6], [s * 2.0, -0.3, -0.6 + f], [s * (1.7 + (i % 2) * 0.3), -2.3 - (i % 2) * 0.4, -0.6 + f * 1.3]], 0.26, 0.02, c[i % 2], { tip: c[2], belly: 0.14 }); } }); },
  bob: (k, c) => { both((s) => { k.box(s * 0.9, 0.42, 0.1, 0.32, 1.3, 1.4, c[0], { r: 0.14 }); k.spike([s * 0.92, 0.0, 0.5], [s * -0.25, -1, 0.35], 0.6, 0.24, c[1], { tip: c[2] }); }); k.box(0, 0.24, -0.78, 1.7, 1.1, 0.5, c[0], { r: 0.2 }); for (let i = 0; i < 5; i++) k.spike([-0.64 + i * 0.32, -0.1, -0.8], [(i - 2) * 0.1, -1, 0.1], 0.5, 0.24, c[i % 2], { tip: c[2] }); },
  braid: (k, c) => { sideLocks(k, c, 1.8); backHair(k, c, { n: 5, len: 1.9, fan: 0.2 }); for (let i = 0; i < 7; i++) both((s) => k.box(1.0 + s * 0.15, 0.1 - i * 0.36, 0.1 + Math.min(i, 3) * 0.24, 0.36 - i * 0.016, 0.44, 0.42 - i * 0.02, c[(i + (s > 0)) % 2], { r: 0.14, rz: s * 0.6 })); k.spike([1.05, -2.35, 0.8], [0, -1, 0], 0.7, 0.2, c[0], { tip: c[2] }); },
  buns: (k, c) => { sideLocks(k, c, 1.9); both((s) => { ball(k, s * 0.72, 1.85, -0.2, 0.46, c[0]); ring(k, s * 0.66, 1.58, -0.18, 0.34, 0.1, DARK, { rx: 1.2 }); tube(k, [[s * 0.95, 1.6, -0.3], [s * 1.3, 0.6, -0.4], [s * 1.2, -0.8, -0.3]], 0.17, 0.02, c[1], { tip: c[2] }); }); backHair(k, c, { n: 5, len: 1.6, fan: 0.2 }); },
  curls: (k, c) => { for (const [x, y, z, n] of [[0.98, 0.7, 0.36, 2.3], [-0.98, 0.7, 0.36, 2.3], [1.05, 0.7, -0.3, 2.8], [-1.05, 0.7, -0.3, 2.8], [0.5, 0.6, -0.95, 3.3], [-0.5, 0.6, -0.95, 3.3]]) tube(k, Array.from({ length: 9 }, (_, i) => { const t = i / 8, q = 0.2 * (1 - t * 0.5); return [x * (1 + t * 0.25) + Math.sin(i * 1.7) * q, y - t * n, z + Math.cos(i * 1.7) * q]; }), 0.24, 0.05, x > 0 ? c[0] : c[1], { tip: c[2], seg: 30 }); },
  // ---- the men's
  spiky: (k, c) => { spikes(k, [[-0.5, 1.4, 0.1, -0.7, 1, 0.2, 1.2, 0.36], [0, 1.5, 0.2, 0.05, 1, 0.25, 1.35, 0.38], [0.5, 1.4, 0.1, 0.7, 1, 0.2, 1.2, 0.36], [-0.75, 1.2, -0.2, -1, 0.6, -0.3, 1.1, 0.34], [0.75, 1.2, -0.2, 1, 0.6, -0.3, 1.1, 0.34], [-0.3, 1.4, -0.5, -0.4, 1, -0.8, 1.2, 0.36], [0.3, 1.4, -0.5, 0.4, 1, -0.8, 1.2, 0.36], [0, 0.9, -0.8, 0, 0.3, -1, 1.0, 0.36], [-0.55, 0.6, -0.8, -0.5, -0.1, -1, 0.8, 0.32], [0.55, 0.6, -0.8, 0.5, -0.1, -1, 0.8, 0.32], [0, 0.3, -0.8, 0, -0.6, -1, 0.7, 0.32]], c); },
  slick: (k, c) => { for (let i = 0; i < 6; i++) { const u = i / 5 - 0.5; tube(k, [[u * 1.3, 1.5, 0.62], [u * 1.5, 1.95, 0.1], [u * 1.6, 1.6, -0.7], [u * 1.4, 0.7, -1.3]], 0.26, 0.05, c[i % 2], { tip: c[2], belly: 0.06 }); } both((s) => k.spike([s * 0.85, 1.0, -0.2], [s * 0.3, -0.3, -1], 1.0, 0.26, c[1], { tip: c[2] })); },
  shaggy: (k, c) => { both((s) => { for (let i = 0; i < 3; i++) k.spike([s * 0.82, 1.0, 0.4 - i * 0.4], [s * 0.35, -1, -i * 0.1], 1.25, 0.28, c[i % 2], { tip: c[2], bend: 0.16 }); k.spike([s * 0.45, 1.5, -0.1], [s * 0.9, 0.7, -0.3], 0.7, 0.28, c[0], { tip: c[2], bend: -0.25 }); }); for (let i = 0; i < 5; i++) k.spike([-0.64 + i * 0.32, 0.6, -0.78], [(i - 2) * 0.16, -1, -0.5], 1.05, 0.3, c[i % 2], { tip: c[2], bend: 0.15 }); k.spike([0.05, 1.5, -0.2], [0.2, 1, -0.5], 0.6, 0.28, c[1], { tip: c[2], bend: -0.2 }); },
  topknot: (k, c) => { ball(k, 0, 1.75, -0.45, 0.34, c[0]); ring(k, 0, 1.56, -0.4, 0.28, 0.1, '#e8e4dc'); for (let i = 0; i < 5; i++) { const u = i / 4 - 0.5; tube(k, [[u * 0.2, 1.8, -0.5], [u * 0.9, 2.4, -1.0], [u * 1.3, 1.7, -1.7], [u * 1.2, 0.6, -1.8]], 0.22, 0.02, c[i % 2], { tip: c[2], belly: 0.1 }); } both((s) => k.spike([s * 0.84, 1.1, 0.4], [s * 0.05, -1, 0.05], 1.5, 0.17, c[1], { tip: c[2] })); },
  mohawk: (k, c) => { for (let i = 0; i < 7; i++) { const t = i / 6; k.spike([0, 1.5 - Math.max(0, t - 0.5) * 1.5, 0.6 - t * 1.5], [0, 1 - t * 0.9, 0.35 - t * 1.2], 1.5 - Math.abs(t - 0.4) * 0.6, 0.36, c[i % 2], { tip: c[2], bend: 0 }); } },
  mane: (k, c) => { spikes(k, [[-0.6, 1.35, 0.1, -0.9, 0.8, 0.1, 0.9, 0.34], [0.6, 1.35, 0.1, 0.9, 0.8, 0.1, 0.9, 0.34], [0, 1.5, -0.1, 0.1, 1, -0.4, 0.9, 0.36]], c); for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) { const u = i / 5 - 0.5; tube(k, [[u * 1.6, 1.1 - row * 0.4, -0.6], [u * 2.3, 0.2 - row * 0.4, -1.2], [u * 2.5, -1.3 - row * 0.6 - (i % 2) * 0.3, -1.3]], 0.32, 0.02, c[(i + row) % 2], { tip: c[2], belly: 0.08 }); } both((s) => tube(k, [[s * 0.85, 1.1, 0.3], [s * 1.15, 0.2, 0.4], [s * 1.05, -0.9, 0.45]], 0.22, 0.02, c[1], { tip: c[2] })); },
  under: (k, c) => { k.box(0.12, 1.55, 0.05, 1.5, 0.42, 1.5, c[0], { r: 0.18, rz: 0.12 }); for (let i = 0; i < 4; i++) k.spike([-0.5 + i * 0.3, 1.7, 0.45], [0.9, 0.35, 0.35 - i * 0.1], 0.9, 0.27, c[i % 2], { tip: c[2], bend: -0.25 }); },
  flame: (k, c) => { spikes(k, [[0, 1.4, 0, 0, 1, -0.05, 2.1, 0.5, 0], [-0.4, 1.4, 0.1, -0.35, 1, 0, 1.7, 0.42, 0], [0.4, 1.4, 0.1, 0.35, 1, 0, 1.7, 0.42, 0], [-0.75, 1.1, -0.1, -0.7, 1, -0.1, 1.3, 0.38, 0.1], [0.75, 1.1, -0.1, 0.7, 1, -0.1, 1.3, 0.38, 0.1], [-0.3, 1.2, -0.6, -0.3, 1, -0.5, 1.5, 0.42, 0.1], [0.3, 1.2, -0.6, 0.3, 1, -0.5, 1.5, 0.42, 0.1], [0, 0.6, -0.8, 0, 0.5, -1, 1.0, 0.38, 0.1]], c); },
  hidden: () => {},
};

// ---------------------------------------------------------------- on the head
const cone2 = (k, x, y, z, dx, dy, len, r, c, inner) => { k.spike([x, y, z], [dx, dy, 0], len, r, c, { sides: 5 }); k.spike([x, y + 0.02, z + 0.16], [dx, dy, 0.03], len * 0.7, r * 0.62, inner, { sides: 5 }); };
const GEAR = {
  horns: (k, L) => both((s) => tube(k, [[s * 0.55, 1.45, 0.35], [s * 1.0, 1.9, 0.4], [s * 1.05, 2.6, 0.2]], 0.22, 0.02, L.horn || '#f0e6d0', { tip: L.t })),
  bighorns: (k, L) => both((s) => { tube(k, [[s * 0.6, 1.4, 0.2], [s * 1.4, 1.8, 0.1], [s * 1.7, 2.6, -0.1], [s * 1.2, 3.3, -0.2]], 0.32, 0.02, L.horn || DARK, { tip: L.t }); ring(k, s * 0.98, 1.6, 0.18, 0.31, 0.08, L.m, { rx: 0, ry: s * 1.2 }); }),
  antlers: (k, L) => both((s) => { tube(k, [[s * 0.42, 1.5, 0.2], [s * 0.75, 2.1, 0.1], [s * 0.75, 2.6, -0.2], [s * 1.1, 3.1, -0.4]], 0.17, 0.02, L.horn || GOLD, { tip: '#fff4c0' }); tube(k, [[s * 0.75, 2.15, 0.05], [s * 1.15, 2.4, 0.15], [s * 1.3, 2.75, 0.1]], 0.1, 0.01, L.horn || GOLD); }),
  fox: (k, L) => both((s) => cone2(k, s * 0.58, 1.4, 0, s * 0.3, 1, 1.3, 0.44, L.hair[0], '#ffc0b0')),
  cat: (k, L) => both((s) => cone2(k, s * 0.6, 1.42, 0.05, s * 0.35, 1, 0.9, 0.42, L.hair[0], '#ff9ab8')),
  wolf: (k, L) => both((s) => cone2(k, s * 0.62, 1.4, -0.05, s * 0.5, 1, 1.1, 0.42, L.hair[1], '#d8d8e4')),
  bunny: (k, L) => both((s) => { const e = (r, d, c) => k.put(new THREE.SphereGeometry(1, 7, 8).scale(r, 1.05, d).translate(0, 0.95, 0).rotateZ(-s * 0.18).translate(s * 0.4, 1.4, c === '#ffb0c8' ? 0.12 : 0), c); e(0.27, 0.16, '#ffffff'); e(0.15, 0.1, '#ffb0c8'); }),
  crown: (k, L) => { k.box(0, 1.46, 0.04, 1.86, 0.2, 1.8, L.m, { r: 0.07 }); for (let i = 0; i < 7; i++) { const t = (i / 6 - 0.5) * 2.6; k.spike([Math.sin(t) * 0.88, 1.5, Math.cos(t) * 0.84], [Math.sin(t) * 0.2, 1, 0], 0.95 - Math.abs(i - 3) * 0.13, 0.17, L.m, { sides: 4 }); } gem(k, 0, 1.52, 0.96, 0.15, 0.2, L.t); },
  tiara: (k, L) => { k.box(0, 1.3, 0.06, 1.86, 0.12, 1.78, L.m, { r: 0.04 }); for (const [x, n] of [[-0.4, 0.45], [0, 0.75], [0.4, 0.45]]) k.spike([x, 1.32, 0.94], [x * 0.3, 1, 0], n, 0.15, L.m, { sides: 4 }); gem(k, 0, 1.36, 1.0, 0.13, 0.19, L.t); },
  band: (k, L) => { k.box(0, 1.16, 0.02, 1.84, 0.24, 1.72, L.t, { r: 0.08 }); both((s) => tube(k, [[s * 0.2, 1.16, -0.88], [s * 0.5, 0.9, -1.5], [s * 0.6, 0.2, -1.9]], 0.13, 0.08, L.t)); },
  steel: (k, L) => { k.box(0, 1.16, 0.02, 1.84, 0.26, 1.72, L.a, { r: 0.08 }).box(0, 1.16, 0.88, 0.9, 0.3, 0.1, '#d4d8e6', { r: 0.05 }); },
  phones: (k, L) => { ring(k, 0, 0.9, 0, 1.02, 0.1, L.b, { rx: 0, arc: Math.PI }); both((s) => { k.box(s * 1.02, 0.72, 0, 0.28, 0.66, 0.66, L.b, { r: 0.12 }).box(s * 1.18, 0.72, 0, 0.1, 0.4, 0.4, L.t, { r: 0.05 }); }); },
  goggles: (k, L) => { k.box(0, 1.28, 0.02, 1.86, 0.2, 1.74, DARK, { r: 0.06 }); both((s) => { ring(k, s * 0.38, 1.32, 0.9, 0.27, 0.1, L.m, { rx: 0 }); ball(k, s * 0.38, 1.32, 0.86, 0.22, L.t); }); },
  kasa: (k, L) => { k.put(new THREE.ConeGeometry(2.1, 0.95, 18).rotateX(-0.1).translate(0, 1.95, -0.05), '#d8b070'); ring(k, 0, 1.52, 0, 2.05, 0.06, '#a87a3a', { rx: Math.PI / 2 - 0.1 }); both((s) => tube(k, [[s * 0.8, 1.4, 0.2], [s * 0.75, 0.2, 0.4], [0, -0.05, 0.7]], 0.05, 0.05, L.t)); },
  witch: (k, L) => { k.put(new THREE.CylinderGeometry(1.95, 1.85, 0.13, 20).rotateX(-0.12).translate(0, 1.6, -0.1), L.b); tube(k, [[0, 1.5, -0.1], [0, 2.3, -0.2], [0.15, 3.0, -0.5], [0.8, 3.4, -0.95]], 0.98, 0.05, L.b, { sides: 12, seg: 18 }); k.put(new THREE.CylinderGeometry(0.93, 1.0, 0.3, 14).translate(0, 1.82, -0.12), L.t); gem(k, 0, 1.84, 0.86, 0.2, 0.24, L.m); },
  tricorn: (k, L) => { k.box(0, 1.78, -0.06, 1.7, 0.7, 1.6, L.b, { r: 0.3 }); for (let i = 0; i < 3; i++) { const t = (i / 3) * TAU + Math.PI / 3 + Math.PI; k.box(Math.sin(t) * 0.92, 1.72, Math.cos(t) * 0.86 - 0.05, 2.1, 0.62, 0.2, L.b, { ry: t, r: 0.08 }).box(Math.sin(t) * 0.97, 2.03, Math.cos(t) * 0.91 - 0.05, 2.14, 0.1, 0.24, L.m, { ry: t, r: 0.04 }); } for (let i = 0; i < 3; i++) tube(k, [[0.9, 1.9, 0.1], [1.4, 2.5, -0.2 - i * 0.2], [1.2, 2.7, -0.9 - i * 0.2]], 0.16, 0.03, L.t); },
  hood: (k, L) => { k.box(0, 1.2, -0.2, 2.02, 1.1, 1.72, L.a, { r: 0.4 }).box(0, 0.5, -0.62, 2.0, 1.7, 0.86, L.a, { r: 0.3 }); both((s) => k.box(s * 0.96, 0.56, 0.02, 0.24, 1.6, 1.36, L.a, { r: 0.1 }).box(s * 0.94, 0.62, 0.68, 0.18, 1.55, 0.14, L.t, { r: 0.05 })); k.box(0, 1.5, 0.66, 1.9, 0.2, 0.16, L.t, { r: 0.06 }); k.spike([0, 1.5, -0.6], [0, 0.5, -1], 1.0, 0.6, L.a); },
  mask: (k, L) => { k.box(0, 0.26, 0.1, 1.58, 0.66, 1.42, L.maskc || L.b, { r: 0.18 }); both((s) => k.box(s * 0.3, 0.22, 0.82, 0.32, 0.07, 0.04, L.t, { rz: s * 0.4 })); },
  spirit: (k, L) => { k.box(-0.42, 0.78, 0.8, 0.78, 1.2, 0.12, '#ffffff', { r: 0.05 }); k.box(-0.36, 0.72, 0.88, 0.34, 0.16, 0.05, '#ff2a3a', { rz: -0.3 }); for (let i = 0; i < 3; i++) k.box(-0.56 + i * 0.2, 1.12, 0.88, 0.07, 0.42, 0.04, L.t); k.spike([-0.5, 1.4, 0.7], [-0.3, 1, 0.3], 1.0, 0.2, '#ffffff', { tip: L.t, sides: 5 }); },
  patch: (k) => { k.box(-0.36, 0.76, 0.79, 0.5, 0.44, 0.09, '#17121f', { r: 0.04 }).box(0, 1.0, 0.76, 1.56, 0.09, 0.07, '#17121f', { rz: -0.3, r: 0.02 }); },
  beard: (k, L) => { for (let i = 0; i < 5; i++) k.spike([-0.44 + i * 0.22, 0.12, 0.62], [(i - 2) * 0.12, -1, 0.3], 0.85 - Math.abs(i - 2) * 0.16, 0.2, L.hair[i % 2]); both((s) => k.box(s * 0.7, 0.35, 0.5, 0.2, 0.7, 0.4, L.hair[1], { r: 0.08 })); },
  flower: (k, L) => { for (let i = 0; i < 5; i++) { const t = (i / 5) * TAU; ball(k, 0.94, 1.12 + Math.cos(t) * 0.18, 0.42 + Math.sin(t) * 0.18, 0.15, L.t); } ball(k, 1.03, 1.12, 0.42, 0.1, '#ffe14a'); },
  wings: (k, L) => { k.box(0, 1.34, 0, 1.88, 0.24, 1.8, L.m, { r: 0.09 }); both((s) => { for (let i = 0; i < 3; i++) k.put(new THREE.SphereGeometry(1, 6, 7).scale(0.15, 0.72 - i * 0.12, 0.07).translate(0, 0.7 - i * 0.12, 0).rotateX(-0.4 - i * 0.4).rotateZ(-s * 0.32).translate(s * 1.02, 1.3, 0.05), '#ffffff'); }); gem(k, 0, 1.38, 0.96, 0.13, 0.18, L.t); },
};
// (what shines on the head)
const GLEAM = {
  halo: (k, L) => { ring(k, 0, 2.5, -0.3, 0.85, 0.09, L.wc.g, { rx: Math.PI / 2 - 0.25 }); for (let i = 0; i < 6; i++) { const t = (i / 6) * TAU; k.spike([Math.sin(t) * 0.9, 2.5 + Math.cos(t) * 0.2, -0.3 + Math.cos(t) * 0.9], [Math.sin(t), 0.2, Math.cos(t)], 0.4, 0.11, L.wc.g, { sides: 4 }); } },
  icecrown: (k, L) => { for (let i = 0; i < 7; i++) { const t = (i / 6 - 0.5) * 3; k.spike([Math.sin(t) * 0.84, 1.46, Math.cos(t) * 0.76], [Math.sin(t) * 0.35, 1, 0.1], 1.1 - Math.abs(i - 3) * 0.2, 0.17, L.wc.g, { tip: '#ffffff', sides: 4 }); } },
  starpins: (k, L) => both((s) => gem(k, s * 0.9, 1.5, 0.3, 0.24, 0.3, L.wc.g)),
};

// ---------------------------------------------------------------- the body: a woman's or a man's build
const X = (L, s) => (L.male ? -s * 0.08 : -s * 0.27);   // (where an arm's middle is, from its bone)
function trunk(k, L, main, under) {
  if (L.male) {
    k.box(0, -0.2, 0, 2.62, 0.52, 1.12, main, { r: 0.22 }).box(0, 0.06, -0.06, 0.95, 0.4, 0.9, L.skin, { r: 0.16 });
    k.cloth(0, -0.84, 0.02, 2.54, 1.06, 1.38, main, { r: 0.26, foot: 0.86 }).cloth(0, -1.56, 0, 2.02, 0.98, 1.2, under, { r: 0.2 });
    both((s) => k.cloth(s * 0.58, -0.72, 0.6, 1.08, 0.72, 0.34, main, { r: 0.15 }));
  } else {
    k.box(0, -0.2, 0, 2.3, 0.44, 0.98, main, { r: 0.2 });
    k.cloth(0, -0.8, 0.02, 2.2, 0.96, 1.24, main, { r: 0.26, foot: 0.86 }).cloth(0, -0.84, 0.5, 1.72, 0.6, 0.44, main, { r: 0.2 }).cloth(0, -1.52, 0, 1.74, 0.98, 1.08, under, { r: 0.2, foot: 1.06 });
  }
}
const front = (L) => (L.male ? 0.79 : 0.74);   // (how far out her or his chest reaches)
const belt = (k, L, c, buckle = null) => { k.box(0, -2.04, 0, L.male ? 2.24 : 2.06, 0.28, 1.36, c, { r: 0.09 }); if (buckle) k.box(0, -2.04, 0.7, 0.42, 0.34, 0.1, buckle, { r: 0.05 }); };
// bare chest and stomach muscles, for an open jacket
function muscles(k, L) {
  const c = L.skin, d = shade(c, 0.78);
  k.box(0, -1.2, 0.6, 1.5, 1.7, 0.2, d, { r: 0.05 });
  both((s) => { k.box(s * 0.42, -0.72, 0.68, 0.8, 0.62, 0.3, c, { r: 0.13, rz: s * 0.06 }); for (let i = 0; i < 3; i++) k.box(s * 0.22, -1.2 - i * 0.26, 0.68, 0.4, 0.23, 0.2, c, { r: 0.08 }); });
}

// the clothes: draw the torso; sleeve / glove / cuff: the arms' colours (null: bare); pad(k, x, s): on the shoulder
const TOPS = {
  kimono: (L) => ({ sleeve: L.a, wide: true, torso: (k) => {
    trunk(k, L, L.a, L.b); both((s) => k.box(s * 0.3, -0.6, front(L), 0.24, 1.35, 0.1, L.t, { r: 0.04, rz: s * 0.5 }));
    k.cloth(0, -1.72, 0, L.male ? 2.16 : 1.96, 0.66, 1.3, L.b, { r: 0.14 }).box(0, -1.72, 0.02, L.male ? 2.2 : 2.0, 0.13, 1.36, L.t, { r: 0.04 });
    if (!L.male) { both((s) => k.cloth(s * 0.58, -1.5, -0.84, 1.05, 0.7, 0.32, L.t, { r: 0.14, rz: s * 0.35 })); k.box(0, -1.56, -0.9, 0.36, 0.44, 0.4, L.b, { r: 0.1 }); }
  } }),
  armor: (L) => ({ sleeve: L.b, glove: L.a, cuff: L.m, plate: true, torso: (k) => {
    trunk(k, L, L.b, L.b); const w = L.male ? 2.6 : 2.26;
    k.box(0, -0.76, 0.08, w, 0.98, 1.42, L.a, { r: 0.22, foot: 0.86 }).box(0, -0.34, 0.1, w * 0.98, 0.12, 1.46, L.m, { r: 0.04 }); gem(k, 0, -0.74, 0.84, 0.24, 0.32, L.t);
    both((s) => k.box(s * 0.5, -0.8, 0.8, 0.1, 0.8, 0.08, L.m, { rz: s * 0.7 }));
    for (let i = 0; i < 3; i++) k.box(0, -1.38 - i * 0.24, 0.02, w * 0.8, 0.2, 1.22, i % 2 ? L.m : L.a, { r: 0.07 });
    belt(k, L, L.m, L.t);
  }, pad: (k, x, s) => { for (let i = 0; i < 2; i++) k.box(x + s * (0.2 + i * 0.12), 0.12 - i * 0.28, 0, 1.12, 0.34, 1.34, i ? L.m : L.a, { r: 0.12, rz: -s * (0.26 + i * 0.12) }); k.spike([x + s * 0.3, 0.2, 0], [s * 0.8, 1, 0], 0.65, 0.2, L.m, { sides: 4 }); } }),
  coat: (L) => ({ sleeve: L.a, glove: L.glove, cuff: L.t, torso: (k) => {
    trunk(k, L, L.b, L.b); if (L.open) muscles(k, L);
    k.cloth(0, -1.04, -0.26, L.male ? 2.74 : 2.36, 2.1, 1.02, L.a, { r: 0.18 });
    both((s) => { const x = L.male ? 1.08 : 0.94; k.cloth(s * x, -1.04, 0.44, 0.5, 2.1, 0.84, L.a, { r: 0.12 }).box(s * (x - 0.26), -1.04, 0.88, 0.1, 2.1, 0.06, L.t, { r: 0.02 }).box(s * (x - 0.2), -0.56, 0.9, 0.36, 0.84, 0.1, L.t, { r: 0.04, rz: -s * 0.35 }); k.box(s * 0.5, 0.14, -0.2, 0.18, 0.5, 0.96, L.a, { r: 0.07, rz: -s * 0.25 }); });
    belt(k, L, DARK, L.m);
  } }),
  vest: (L) => ({ glove: L.glove, cuff: L.t, torso: (k) => {
    trunk(k, L, L.open ? L.skin : L.b, L.open ? L.skin : L.b); if (L.open) muscles(k, L);
    k.cloth(0, -1.0, -0.24, L.male ? 2.7 : 2.32, 2.0, 1.04, L.a, { r: 0.16 });
    both((s) => { const x = L.male ? 1.06 : 0.9; k.cloth(s * x, -1.0, 0.44, 0.56, 2.0, 0.84, L.a, { r: 0.12 }).box(s * (x - 0.28), -1.0, 0.88, 0.09, 2.0, 0.06, L.t, { r: 0.02 }); k.box(s * x, -1.3, 0.9, 0.34, 0.34, 0.12, shade(L.a, 0.7), { r: 0.05 }); });
    belt(k, L, DARK, L.m);
  } }),
  gi: (L) => ({ glove: null, wraps: true, torso: (k) => {
    trunk(k, L, L.skin, L.skin); muscles(k, L); k.cloth(0, -1.0, -0.26, 2.7, 2.06, 1.0, L.a, { r: 0.18 });
    both((s) => k.cloth(s * 0.98, -1.0, 0.44, 0.7, 2.1, 0.84, L.a, { r: 0.14, rz: -s * 0.14 }).box(s * 0.66, -1.0, 0.88, 0.13, 2.1, 0.07, L.t, { r: 0.03, rz: -s * 0.14 }));
    k.cloth(0, -2.0, 0, 2.3, 0.36, 1.4, L.t, { r: 0.1 }).box(0.14, -2.0, 0.74, 0.4, 0.38, 0.2, L.t, { r: 0.08 }).cloth(0.3, -2.45, 0.76, 0.24, 0.8, 0.08, L.t, { rz: 0.15 });
  }, pad: (k, x) => k.cloth(x, -0.2, 0, 1.18, 0.64, 1.22, L.a, { r: 0.2 }) }),
  dress: (L) => ({ puff: L.a, glove: L.glove, cuff: L.t, torso: (k) => {
    trunk(k, L, L.a, L.b); k.box(0, -0.18, 0.02, 1.7, 0.34, 1.02, L.skin, { r: 0.14 }); k.box(0, -0.4, 0.06, 2.24, 0.13, 1.27, L.t, { r: 0.05 });
    for (let i = 0; i < 3; i++) both((s) => k.box(0, -1.34 - i * 0.2, 0.56, 0.46, 0.05, 0.05, L.t, { rz: s * 0.42 }));
    both((s) => { k.spike([0, -0.42, 0.72], [s, 0.3, 0.05], 0.5, 0.17, L.t, { sides: 4 }); k.spike([0, -0.42, 0.72], [s * 0.6, -1, 0.05], 0.55, 0.14, L.t, { sides: 4 }); });
    gem(k, 0, -0.42, 0.8, 0.14, 0.17, L.m); ring(k, 0, 0.0, 0, 0.5, 0.08, L.t); belt(k, L, L.t);
  } }),
  hoodie: (L) => ({ sleeve: L.a, long: true, cuff: L.t, torso: (k) => {
    trunk(k, L, L.a, L.a); k.cloth(0, -1.5, 0.02, L.male ? 2.3 : 2.06, 1.1, 1.3, L.a, { r: 0.2 }).cloth(0, 0.02, -0.5, 1.7, 0.72, 0.9, L.a, { r: 0.3 });
    k.box(0, -1.0, 0.76, 0.1, 1.9, 0.08, L.t, { r: 0.02 }).box(0, -1.56, 0.68, 1.2, 0.56, 0.12, L.b, { r: 0.06 }); both((s) => tube(k, [[s * 0.3, -0.12, 0.66], [s * 0.34, -0.7, 0.8]], 0.05, 0.05, '#ffffff'));
    k.box(0, -2.04, 0.02, L.male ? 2.36 : 2.12, 0.2, 1.36, L.b, { r: 0.08 });
  } }),
  uniform: (L) => ({ sleeve: L.a, long: true, glove: '#ffffff', cuff: L.m, torso: (k) => {
    trunk(k, L, L.a, L.a); both((s) => { k.box(s * 0.42, -1.0, front(L), 0.1, 1.5, 0.05, L.m, { rz: s * 0.1 }); for (let i = 0; i < 4; i++) ball(k, s * (0.3 - i * 0.02), -0.5 - i * 0.34, front(L) + 0.02, 0.085, L.m); });
    k.box(0, 0.1, 0, 1.1, 0.36, 1.02, L.b, { r: 0.12 }).box(0, 0.24, 0, 1.14, 0.08, 1.06, L.m, { r: 0.03 }); k.box(0, -1.0, front(L) + 0.02, 0.3, 2.5, 0.06, L.t, { rz: 0.72 }); belt(k, L, L.b, L.m);
  }, pad: (k, x, s) => { k.box(x + s * 0.12, 0.1, 0, 1.1, 0.16, 1.1, L.m, { r: 0.06, rz: -s * 0.14 }); for (let i = 0; i < 5; i++) k.box(x + s * 0.62, -0.1, -0.44 + i * 0.22, 0.1, 0.34, 0.13, L.m, { r: 0.03 }); } }),
  robe: (L) => ({ sleeve: L.a, wide: true, torso: (k) => {
    trunk(k, L, L.a, L.a); k.cloth(0, -0.16, 0, L.male ? 2.9 : 2.54, 0.6, 1.5, L.b, { r: 0.24 }).box(0, -0.46, 0, L.male ? 2.9 : 2.5, 0.1, 1.5, L.t, { r: 0.04 });
    k.box(0, -1.2, front(L) - 0.02, 0.5, 1.6, 0.1, L.b, { r: 0.04 }); both((s) => k.box(s * 0.28, -1.2, front(L), 0.08, 1.6, 0.1, L.t)); gem(k, 0, -0.42, 0.84, 0.2, 0.26, L.t); belt(k, L, L.t);
  } }),
  tech: (L) => ({ sleeve: L.a, long: true, glove: L.b, cuff: L.t, torso: (k) => {
    trunk(k, L, L.a, L.b); k.box(0, -0.66, front(L) - 0.06, 1.3, 0.7, 0.2, L.b, { r: 0.08 }); both((s) => k.box(s * 0.86, -1.1, 0.6, 0.12, 1.7, 0.18, L.t, { rz: s * 0.1 }).box(s * 0.44, -0.9, -0.76, 0.5, 1.3, 0.42, L.b, { r: 0.12 }).box(s * 0.44, -1.6, -0.78, 0.36, 0.3, 0.36, L.t, { r: 0.06 })); belt(k, L, L.b, L.t);
  }, pad: (k, x, s) => k.box(x + s * 0.16, 0.0, 0, 1.06, 0.46, 1.16, L.b, { r: 0.16, rz: -s * 0.16 }).box(x + s * 0.24, -0.24, 0, 1.06, 0.08, 1.2, L.t, { rz: -s * 0.16 }) }),
};

function armOf(L, T, s) {
  return build((k) => {
    const x = X(L, s), m = L.male ? 1.24 : 1, sl = T.sleeve;
    k.box(x, -0.36, 0, 0.84 * m, 0.94, 0.9 * m, sl || L.skin, { r: 0.28 }).box(x, -1.2, 0, 0.72 * m, 1.4, 0.8 * m, T.long ? sl : L.skin, { r: 0.22 });
    if (sl && !T.long) k.cloth(x, -0.7, 0, 0.92 * m, 1.1, 1.0 * m, sl, { r: 0.22 });
    if (T.puff) ball(k, x, -0.18, 0, 0.64, T.puff, 0.82);
    if (T.wide) k.cloth(x, -1.3, -0.06, 1.04 * m, 1.0, 1.26 * m, sl, { r: 0.14, foot: 1.3 }).box(x, -1.78, -0.06, 1.3 * m, 0.13, 1.3 * m, L.t, { r: 0.04 });
    if (T.glove) k.box(x, -1.54, 0, 0.8 * m, 0.8, 0.88 * m, T.glove, { r: 0.16 });
    if (T.cuff && !T.wide) k.box(x, -1.14, 0, 0.88 * m, 0.13, 0.96 * m, T.cuff, { r: 0.04 });
    if (T.wraps) for (let i = 0; i < 3; i++) k.box(x, -1.3 - i * 0.2, 0, 0.8 * m, 0.14, 0.88 * m, '#f4efe4', { r: 0.04, rz: i % 2 ? 0.1 : -0.1 });
    k.box(x, -2.02, 0.03, 0.66 * m, 0.48, 0.72 * m, T.glove || L.skin, { r: 0.16 });
    T.pad?.(k, x, s);
  });
}
function legOf(L) {
  return () => build((k) => {
    const m = L.male ? 1.14 : 1, [cloth, boot] = L.legs, low = L.low;
    k.box(0, -0.5, 0, 0.94 * m, 1.2, 1.02 * m, cloth || L.skin, { r: 0.22 }).box(0, -1.2, 0, 0.88 * m, 0.9, 0.98 * m, cloth || L.skin, { r: 0.18 });
    if (low === 'hakama') { k.cloth(0, -0.82, 0, 1.12 * m, 1.72, 1.36 * m, cloth, { r: 0.14, foot: 1.14 }); k.box(0, -1.92, 0.12, 0.96 * m, 0.24, 1.5, boot, { r: 0.08 }); return; }
    const tall = low === 'trousers' ? 0.62 : 0.95, y = -1.94 + tall / 2;
    k.cloth(0, y, 0, 1.04 * m, tall, 1.14 * m, boot, { r: 0.15 }).box(0, y + tall / 2, 0, 1.1 * m, 0.12, 1.2 * m, L.t, { r: 0.04 }).box(0, -1.84, 0.18, 1.02 * m, 0.34, 1.46, boot, { r: 0.13 }).box(0, -2.02, 0.26, 1.06 * m, 0.12, 1.4, shade(boot, 0.6), { r: 0.04 });
    if (low === 'plate') k.box(0, -0.98, 0.52, 0.66, 0.5, 0.24, L.m, { r: 0.09 }).box(0, -1.4, 0.62, 0.16, 0.7, 0.1, L.m);
  });
}
function hipsOf(L) {
  return build((k) => {
    const c = L.legs[0] || L.b;
    if (L.low === 'skirt') { skirt(k, L.b, shade(L.b, 1.3), L.t, { len: 0.8, n: 12, out: 0.14 }); return; }
    if (L.low === 'gown') { skirt(k, L.a, L.b, L.t, { len: 1.15, n: 12, out: 0.3 }); return; }
    k.box(0, -0.14, 0, L.male ? 2.2 : 1.98, 0.54, 1.3, L.low === 'shorts' ? L.b : c, { r: 0.15 });
    if (L.low === 'plate') for (const [t, w] of [[0.62, 0.68], [-0.62, 0.68], [1.45, 0.72], [-1.45, 0.72]]) for (let i = 0; i < 2; i++) k.box(Math.sin(t) * (1.24 + i * 0.07), -0.18 - i * 0.34, Math.cos(t) * (0.92 + i * 0.07), w, 0.42, 0.12, i ? L.m : L.a, { r: 0.05, ry: t });
    if (L.low === 'shorts') both((s) => k.cloth(s * 0.6, -0.36, 0, 1.12, 0.6, 1.24, L.b, { r: 0.12 }));
  });
}

// ---------------------------------------------------------------- behind them (out: the pieces so far)
const spine = (out, g, sway = false, z = 0) => { g.userData.pivotZ = z; out.push(['Spine2', 0, 4.08, 0, sway ? 'cape' : '', g]); };
const hip = (out, g, sway = false, z = 0) => { g.userData.pivotZ = z; out.push(['Spine1', 0, 2.04, 0, sway ? 'cape' : '', g]); };
const cloth = (L) => print(...L.print.slice(0, 2), L.print[2], L.print[3] ? PATTERN[L.print[3]](L.print[4]) : null);
const BACKS = {
  cape: (out, L) => cape(out, cloth(L), print(L.t, shade(L.t, 0.5)), { w: 2.3, h: 3.4 }),
  tails: (out, L) => coatTails(out, cloth(L), { h: 1.75, w: L.male ? 1.2 : 1.0 }),
  panel: (out, L) => { const g = new THREE.Group(); g.add(painted(0, -0.82, 0.78, 0.86, 1.5, 0.08, cloth(L), { flare: 1.2, rx: -0.08 })); hip(out, g); },
  scarf: (out, L) => { spine(out, build((k) => { ring(k, 0, 0.04, 0.02, L.male ? 0.84 : 0.72, 0.23, L.t); ring(k, 0, 0.26, 0, L.male ? 0.74 : 0.62, 0.18, shade(L.t, 1.15), { rx: 1.45 }); })); spine(out, build((k) => both((s) => tube(k, [[s * 0.2, 0, 0], [s * 0.6, -0.8, -0.3], [s * 0.5, -1.8, -0.2], [s * 0.9, -2.7, -0.5]], 0.2, 0.22, L.t))), true, -0.8); },
  wings: (out, L) => spine(out, build((k) => both((s) => featherWing(k, s, ...(L.wing || ['#ffffff', '#f4ecff', L.t]), 0.78))), true),
  sixwings: (out, L) => { spine(out, build((k) => both((s) => featherWing(k, s, '#ffffff', '#fff6dc', L.m, 0.86))), true); const g = build((k) => both((s) => featherWing(k, s, '#fff6dc', '#ffffff', L.m, 0.55))); g.position.y = -1.3; spine(out, g); },
  bat: (out, L) => spine(out, build((k) => both((s) => batWing(k, s, L.t, DARK, 0.72))), true),
  butterfly: (out, L) => spine(out, glowing(L.wc.g, (k) => both((s) => { plate(k, [[s * 0.2, -0.6], [s * 1.0, 1.9, s * 2.9, 1.6], [s * 3.1, 0.2, s * 1.5, -0.6]], 0.05, L.t, { z: -1.0, bevel: 0 }); plate(k, [[s * 0.2, -0.7], [s * 2.3, -0.6, s * 2.0, -1.8], [s * 1.2, -2.7, s * 0.2, -1.1]], 0.05, L.a, { z: -1.05, bevel: 0 }); ball(k, s * 2.1, 0.8, -1.0, 0.28, '#ffffff'); ball(k, s * 1.4, -1.5, -1.05, 0.2, '#ffffff'); }), 0.3), true),
  foxtail: (out, L) => hip(out, build((k) => { for (const x of [-1, 0, 1]) tube(k, [[x * 0.2, -0.1, 0], [x * 0.9, -0.7, -1.0], [x * 1.8, 0.3, -1.7], [x * 1.9, 1.6 + (x ? 0 : 0.5), -1.5]], 0.16, 0.03, L.hair[0], { tip: L.hair[2], belly: 0.38 }); }), true, -0.5),
  cattail: (out, L) => hip(out, build((k) => tube(k, [[0, -0.1, -0.6], [0.4, -0.8, -1.4], [1.4, -0.7, -1.7], [1.7, 0.4, -1.5], [1.4, 1.0, -1.4]], 0.15, 0.08, L.hair[0], { seg: 20 }))),
  wolftail: (out, L) => hip(out, build((k) => tube(k, [[0, -0.1, -0.5], [0.3, -0.7, -1.3], [0.8, -1.0, -1.8], [1.3, -0.6, -2.2]], 0.15, 0.03, L.hair[1], { tip: '#ffffff', belly: 0.33 }))),
  dragon: (out, L) => hip(out, build((k) => { tube(k, [[0, -0.1, -0.5], [0.5, -1.0, -1.3], [1.4, -1.3, -1.7], [2.3, -0.5, -1.7]], 0.38, 0.06, L.a, { tip: L.t, seg: 18 }); for (const [x, y, z] of [[0.45, -0.6, -1.4], [0.95, -0.85, -1.75], [1.5, -0.85, -1.85]]) k.spike([x, y, z], [-0.1, 1, -0.3], 0.5, 0.15, L.m, { sides: 4 }); k.spike([2.2, -0.6, -1.7], [0.7, 1, 0], 0.8, 0.27, L.t, { sides: 4 }); })),
  bow: (out, L) => hip(out, build((k) => { both((s) => { k.cloth(s * 0.72, 0.05, -0.86, 1.3, 0.8, 0.32, L.t, { r: 0.15, rz: s * 0.35 }); k.cloth(s * 0.36, -0.86, -0.84, 0.42, 1.4, 0.1, L.t, { r: 0.04, rz: s * 0.2 }); }); k.box(0, 0.0, -0.92, 0.44, 0.52, 0.42, shade(L.t, 0.7), { r: 0.1 }); })),
  shield: (out, L) => { const g = build((k) => { k.put(new THREE.CylinderGeometry(1.25, 1.3, 0.18, 18).rotateX(Math.PI / 2), L.a); ring(k, 0, 0, 0.05, 1.22, 0.12, L.m, { rx: 0 }); for (let i = 0; i < 5; i++) { const t = (i / 5) * TAU; k.spike([0, 0, 0.1], [Math.sin(t), Math.cos(t), 0], 0.9, 0.26, L.t, { sides: 4 }); } }); const h = new THREE.Group(); g.position.set(X(L, 1) + 0.62, -1.35, 0.1); g.rotation.set(0, 1.1, 0); h.add(g); out.push(['ArmL1', 1.705, 4.09, 0, '', h]); },
  drums: (out, L) => { const g = new THREE.Group(); g.add(glowing(L.wc.g, (k) => { for (let i = 0; i < 7; i++) { const t = (i / 6 - 0.5) * 4.2; gem(k, Math.sin(t) * 2.0, -0.6 + Math.cos(t) * 2.0, -1.3, 0.24, 0.42, L.wc.g); } ring(k, 0, -0.6, -1.3, 2.0, 0.05, L.wc.g, { rx: 0 }); })); spine(out, g); },
};

// ---------------------------------------------------------------- the weapon in the hand
// (they fight with their arms half raised, see HeroFight.js: so what they hold leans forward)
const POSE = { blade: [1.15, 0, 0.55], pole: [0.8, 0, 0.36], fist: [0, 0, 0], arm: [0, 0, 0], left: [1.0, 0.2, 0], pair: [1.2, 0, 0] };
function arms(out, L) {
  const w = ARMS[L.arm], c = { m: '#dfe4f0', a: L.t, b: L.a, g: '#ffe14a', ...L.wc }, k0 = w.pose === 'pole' ? 0.78 : w.pose === 'blade' ? 0.86 : 0.92;
  for (const s of w.pose === 'pair' || w.pose === 'fist' ? [-1, 1] : [w.pose === 'left' ? 1 : -1]) {
    const g = build((k) => w.solid(k, c), w.glow && glowing(c.g, (k) => w.glow(k, c), 0.6));
    const worn = w.pose === 'fist' || w.pose === 'arm', h = new THREE.Group();
    g.position.set(X(L, s), worn ? -1.75 : -2.04, w.pose === 'pole' ? 0.42 : worn ? 0 : 0.14);
    g.rotation.set(...POSE[w.pose]); if (s > 0) g.rotation.z *= -1;
    g.scale.setScalar(worn ? 1 : k0); if (s > 0 && w.pose === 'pair') g.scale.x *= -1;
    h.add(g); out.push([s > 0 ? 'ArmL1' : 'ArmR1', s * 1.705, 4.09, 0, '', h]);
  }
}

// the pieces of a whole character, as dressAnime (AnimeBody.js) hangs them on the bones
export function forge(L) {
  const lite = Sculpt.lite;
  Sculpt.lite = true;
  try {
    const T = TOPS[L.top](L), gleam = (L.gear || []).filter((n) => GLEAM[n]);
    const h = head(L, L.bangs || (L.male ? 'messy' : 'swept'), (k) => { CUTS[L.cut](k, L.hair); for (const n of L.gear || []) GEAR[n]?.(k, L); }, gleam.length && glowing(L.wc.g, (k) => gleam.forEach((n) => GLEAM[n](k, L)), 0.7));
    const leg = legOf(L);
    const out = [
      ['Neck1', 0, 4.08, 0, '', h], ['Spine2', 0, 4.08, 0, '', build(T.torso)], ['Spine1', 0, 2.04, 0, '', hipsOf(L)],
      ['ArmL1', 1.705, 4.09, 0, '', armOf(L, T, 1)], ['ArmR1', -1.705, 4.09, 0, '', armOf(L, T, -1)],
      ['LegL1', 0.595, 2.04, 0, '', leg()], ['LegR1', -0.595, 2.04, 0, '', leg()],
    ];
    for (const n of L.back || []) BACKS[n](out, L);
    arms(out, L);
    for (const p of out) p[5].traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = false; });   // (many of them at once)
    return out;
  } finally { Sculpt.lite = lite; }
}
