// The baddies who guard stages 3 to 10: women, characters of our own, each with her own hair, clothes and
// weapon, in the colours of her stage's boxes. (Stage 1: AnimeBaddie.js, stage 2: AnimeReaper.js; the parts:
// BaddieKit.js.) Each function gives the pieces dressAnime (AnimeBody.js) hangs on the avatar's bones.

import * as THREE from 'three';
import {
  Sculpt, shade, painted, tube, ball, ring, gem, plate, glowing, build, print, PATTERN, head, backHair, sideLocks,
  top, arm, armX, leg, skirt, coatTails, cape, featherWing, batWing, held, body,
} from './BaddieKit.js';

const TAU = Math.PI * 2;

// ---------------------------------------------------------------- stage 3: a kunoichi with a giant shuriken
export function kunoichiPieces(L) {
  const cloth = print('#3a1c66', '#1c0e38', [['flame', '#7c2ce0', 120, 5], ['flame', '#d08aff', 62, 6]], PATTERN.swirls('rgba(200,140,255,0.25)'));
  const h = head(L, 'messy', (k, a, dk, tip) => {
    sideLocks(k, L.hair, 1.7);
    // a high ponytail bursting out of its tie
    ring(k, 0, 1.55, -0.86, 0.32, 0.12, L.trim, { rx: 0.9 });
    for (let i = 0; i < 9; i++) {
      const u = i / 8 - 0.5, up = 0.75 - Math.abs(u) * 0.7;
      tube(k, [[u * 0.3, 1.5, -0.8], [u * 0.9, 2.1 + up * 0.5, -1.4], [u * 1.3, 1.1 + up, -2.3], [u * 1.0, -0.3 - up * 1.2, -2.5 - up * 0.3]], 0.26, 0.02, i % 2 ? a : dk, { tip, belly: 0.13 });
    }
    // the steel headband, its ribbons flying
    k.box(0, 1.2, 0.02, 1.86, 0.28, 1.76, L.dark, { r: 0.1 }).box(0, 1.2, 0.9, 0.94, 0.32, 0.1, '#d4d8e6', { r: 0.05 });
    k.put(new THREE.TorusGeometry(0.09, 0.025, 6, 16).translate(0, 1.2, 0.96), L.trim);
    for (const s of [-1, 1]) tube(k, [[s * 0.4, 1.2, -0.92], [s * 0.9, 1.1, -1.6], [s * 1.0, 0.6, -2.3], [s * 1.5, 0.5, -3.0]], 0.12, 0.05, L.dark, { tip: L.trim });
  });
  const torso = build((k) => {
    top(k, L, { main: L.dark, under: '#2a1650', trim: L.trim, lace: false, collar: false });
    // the crossed wrap over her chest, and a net under it
    for (const s of [-1, 1]) k.cloth(s * 0.36, -0.72, 0.7, 0.36, 1.35, 0.14, L.cloth, { r: 0.05, rz: s * 0.6 }).box(s * 0.2, -0.76, 0.78, 0.07, 1.35, 0.05, L.trim, { r: 0.02, rz: s * 0.6 });
    k.cloth(0, -1.86, 0, 2.1, 0.5, 1.36, L.cloth, { r: 0.14 }).box(0, -1.86, 0, 2.16, 0.12, 1.42, L.trim, { r: 0.05 });
    // the obi's big bow behind her
    for (const s of [-1, 1]) k.cloth(s * 0.62, -1.74, -0.86, 1.1, 0.7, 0.34, L.cloth, { r: 0.15, rz: s * 0.35 });
    k.box(0, -1.82, -0.92, 0.4, 0.5, 0.44, L.trim, { r: 0.12 });
    // the scarf round her neck
    ring(k, 0, 0.06, 0.02, 0.72, 0.24, L.trim); ring(k, 0, 0.28, 0.0, 0.62, 0.2, shade(L.trim, 1.15), { rx: Math.PI / 2 - 0.12 });
    // the strap that carries the shuriken
    k.box(0, -0.95, 0.84, 0.16, 2.4, 0.06, '#120a20', { r: 0.02, rz: 0.72 });
  });
  const hips = build((k) => skirt(k, L.cloth, '#2a1650', L.trim, { len: 0.72 }));
  const out = body(h, torso, hips, (s) => build((k) => {
    const x = arm(k, L, s, { sleeve: null, glove: L.dark, cuff: L.trim });
    for (let i = 0; i < 3; i++) k.box(x, -1.28 - i * 0.2, 0, 0.86, 0.07, 0.92, '#e8e0f4', { r: 0.03, rz: i % 2 ? 0.14 : -0.14 });
    k.cloth(x + s * 0.12, -0.08, 0, 0.98, 0.34, 1.08, L.dark, { r: 0.14, rz: -s * 0.22 }).cloth(x + s * 0.2, -0.32, 0, 0.94, 0.3, 1.1, L.cloth, { r: 0.12, rz: -s * 0.22 }).box(x + s * 0.24, -0.48, 0, 0.94, 0.08, 1.12, L.trim, { r: 0.03, rz: -s * 0.22 });
  }), (s) => build((k) => {
    leg(k, L, { stocking: s > 0 ? L.dark : null, boot: L.dark, trim: L.trim, tall: 0.95 });
    k.box(0, -1.36, 0.6, 0.6, 0.72, 0.14, '#cfd3e2', { r: 0.06 }).box(0, -1.36, 0.68, 0.1, 0.74, 0.06, L.trim, { r: 0.02 });
    if (s < 0) k.box(0, -0.5, 0, 1.0, 0.16, 1.08, L.dark, { r: 0.05 }).box(-0.5, -0.62, 0.1, 0.18, 0.5, 0.42, L.cloth, { r: 0.06 });
  }));
  coatTails(out, cloth, { h: 1.6, w: 0.9 });
  // the scarf's two long ends
  const ends = build((k) => { for (const s of [-1, 1]) tube(k, [[s * 0.2, 0, 0], [s * 0.6, -0.9, -0.3], [s * 0.5, -2.0, -0.2], [s * 1.0, -3.3, -0.6]], 0.2, 0.26, L.trim, { tip: '#f6d8ff', sides: 5 }); });
  ends.userData.pivotZ = -0.7;
  out.push(['Spine2', 0, 4.08, 0, 'cape', ends]);
  // the giant shuriken on her back
  const star = build((k) => {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU, c = Math.cos(a), n = Math.sin(a), R = ([x, y]) => [x * c - y * n, x * n + y * c], q = (p) => (p.length === 4 ? [...R([p[0], p[1]]), ...R([p[2], p[3]])] : R(p));
      plate(k, [[-0.5, 0.3], [-0.95, 1.2, 0.1, 2.75], [0.35, 1.5, 0.5, 0.3]].map(q), 0.12, '#2a2140');
      plate(k, [[-0.08, 0.75], [-0.35, 1.4, 0.06, 2.3], [0.16, 1.4, 0.16, 0.75]].map(q), 0.26, '#c9cde0', { bevel: 0.03 });
    }
    ring(k, 0, 0, 0, 0.55, 0.14, L.trim, { rx: 0 });
  }, glowing(L.trim, (k) => ball(k, 0, 0, 0, 0.3, '#e8b0ff')));
  star.position.set(0, -1.35, -1.5); star.rotation.z = 0.4; star.scale.setScalar(1.25);
  const g = new THREE.Group(); g.add(star);
  out.push(['Spine2', 0, 4.08, 0, '', g]);
  // a kunai in each hand
  for (const s of [-1, 1]) {
    held(out, s, build((k) => {
      k.box(0, 0, 0, 0.17, 0.9, 0.17, '#1a1028', { r: 0.05 }); ring(k, 0, -0.62, 0, 0.2, 0.06, '#c9cde0', { rx: 0 });
      for (let i = 0; i < 3; i++) k.box(0, -0.26 + i * 0.24, 0, 0.21, 0.08, 0.21, L.trim, { r: 0.03 });
      plate(k, [[-0.12, 0.45], [-0.42, 0.85], [0, 2.3], [0.42, 0.85], [0.12, 0.45]], 0.08, '#c9cde0'); plate(k, [[-0.05, 0.6], [0, 1.9], [0.05, 0.6]], 0.2, L.trim, { bevel: 0.02 });
    }), { rot: [1.75, 0, 0], at: [0, 0, 0.2] });
  }
  return out;
}

// ---------------------------------------------------------------- stage 4: a dragon lady with a fire glaive
export function dragonPieces(L) {
  const silk = print('#e8283c', '#8a0a1c', [['flame', '#ff8a1a', 110, 5], ['flame', '#ffd24a', 56, 6]], PATTERN.scales('rgba(255,190,70,0.42)'));
  const h = head(L, 'parted', (k, a, dk, tip) => {
    sideLocks(k, L.hair, 1.9);
    // twin tails out of gold rings
    for (const s of [-1, 1]) {
      ball(k, s * 0.92, 1.36, -0.3, 0.42, a); ring(k, s * 1.14, 1.3, -0.36, 0.3, 0.12, L.gold, { rx: 0, ry: Math.PI / 2 });
      for (let i = 0; i < 6; i++) {
        const f = (i / 5 - 0.5) * 1.1;
        tube(k, [[s * 1.1, 1.3, -0.36], [s * 1.9, 1.35 + f * 0.3, -0.5 + f * 0.6], [s * 2.25, -0.4, -0.7 + f], [s * (1.9 + (i % 2) * 0.35), -2.6 - (i % 3) * 0.4, -0.7 + f * 1.3]], 0.25, 0.02, i % 2 ? a : dk, { tip, belly: 0.13 });
      }
      // dragon horns, branching
      tube(k, [[s * 0.42, 1.5, 0.2], [s * 0.72, 2.0, 0.1], [s * 0.7, 2.5, -0.3], [s * 1.05, 3.05, -0.55]], 0.19, 0.02, '#3a1a14', { tip: L.gold });
      tube(k, [[s * 0.72, 2.1, 0.02], [s * 1.05, 2.3, 0.1], [s * 1.2, 2.65, 0.05]], 0.11, 0.01, '#3a1a14', { tip: L.gold });
    }
    // a gold flower with a ruby over the parting
    for (let i = 0; i < 5; i++) { const t = (i / 5) * TAU + 0.3; ball(k, Math.sin(t) * 0.17, 1.58 + Math.cos(t) * 0.17, 0.66, 0.13, L.gold); }
    ball(k, 0, 1.58, 0.75, 0.12, '#ff3a4a');
  });
  const torso = build((k) => {
    top(k, L, { main: L.cloth, under: L.cloth, trim: L.gold, lace: false });
    // the dress's slanting opening with its knots, gold shoulders, a sash
    k.box(-0.36, -0.5, 0.72, 0.09, 1.0, 0.08, L.gold, { r: 0.03, rz: -0.9 });
    for (let i = 0; i < 3; i++) k.box(-0.12 - i * 0.24, -0.36 - i * 0.2, 0.76, 0.2, 0.1, 0.1, '#fff0c0', { r: 0.04, rz: 0.6 });
    k.cloth(0, -1.8, 0, 2.02, 0.56, 1.32, '#1c0c12', { r: 0.14 }).box(0, -1.8, 0.02, 2.08, 0.13, 1.38, L.gold, { r: 0.05 });
    ring(k, 0, -1.8, 0.74, 0.28, 0.08, L.gold, { rx: 0 }); ball(k, 0, -1.8, 0.74, 0.16, '#ff3a4a');
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.spike([s * (0.7 + i * 0.25), 0.02, -0.45], [s * 0.35, 1, -0.7], 0.5 + i * 0.12, 0.15, L.gold, { tip: '#ff5a2a', sides: 4 });
  });
  const hips = build((k) => {
    k.box(0, -0.12, 0, 1.98, 0.5, 1.24, '#1c0c12', { r: 0.16 });
    // the dragon's tail
    tube(k, [[0, -0.1, -0.5], [0.5, -1.0, -1.5], [1.4, -1.5, -2.2], [2.5, -1.0, -2.5], [3.2, 0.2, -2.4]], 0.46, 0.08, L.cloth, { tip: '#ff8a2a', seg: 22, sides: 9 });
    for (const [x, y, z, n] of [[0.5, -0.62, -1.6, 0.6], [1.0, -0.95, -2.1, 0.55], [1.6, -1.08, -2.4, 0.5], [2.2, -0.92, -2.6, 0.42], [2.75, -0.4, -2.6, 0.36]]) k.spike([x, y, z], [-0.1, 1, -0.4], n, 0.16, L.gold, { tip: '#ffef9a', sides: 4 });
    k.spike([3.15, 0.1, -2.4], [0.5, 1, 0], 1.1, 0.34, '#ff8a2a', { tip: '#ffe14a', sides: 4 }).spike([3.15, 0.1, -2.4], [1, 0.3, 0], 0.7, 0.22, '#ff5a1a', { tip: '#ffd24a', sides: 4 });
  });
  const out = body(h, torso, hips, (s) => build((k) => {
    const x = arm(k, L, s, { sleeve: L.cloth, glove: '#1c0c12', cuff: L.gold });
    k.box(x, -1.72, 0, 0.9, 0.12, 0.96, L.gold, { r: 0.05 }).box(x, -0.96, 0, 0.98, 0.1, 1.04, L.gold, { r: 0.04 });
    for (let i = 0; i < 3; i++) k.box(x + s * (0.2 + i * 0.1), 0.06 - i * 0.2, 0, 0.86, 0.22, 1.06 - i * 0.04, i % 2 ? L.cloth : L.gold, { r: 0.09, rz: -s * (0.3 + i * 0.1) });
    k.spike([x + s * 0.3, 0.12, 0], [s, 0.9, 0], 0.7, 0.2, L.gold, { tip: '#ff5a2a', sides: 4 });
  }), () => build((k) => { leg(k, L, { stocking: '#2a0e16', boot: L.cloth, trim: L.gold, tall: 1.0 }); k.box(0, -1.2, 0.62, 0.42, 0.42, 0.12, L.gold, { r: 0.05, rz: Math.PI / 4 }); }));
  // the dress: a long panel before and one behind, open at the sides
  const front = new THREE.Group();
  front.add(painted(0, -0.86, 0.72, 1.02, 1.6, 0.08, silk, { flare: 1.2, rx: -0.08 }));
  for (const s of [-1, 1]) front.add(painted(s * 1.02, -0.3, 0, 0.12, 0.72, 1.16, silk, { rz: s * 0.14 }));
  out.push(['Spine1', 0, 2.04, 0, '', front]);
  const back = new THREE.Group(); back.userData.pivotZ = -0.66;
  back.add(painted(0, -0.9, 0, 1.6, 1.8, 0.09, silk, { flare: 1.25 }));
  out.push(['Spine1', 0, 2.04, 0, 'cape', back]);
  // the glaive
  held(out, -1, build((k) => {
    k.box(0, 1.1, 0, 0.21, 6.6, 0.21, '#2a0e12', { r: 0.07 });
    for (let i = 0; i < 6; i++) k.box(0, -1.7 + i * 1.0, 0, 0.29, 0.15, 0.29, L.gold, { r: 0.05 });
    k.spike([0, -2.1, 0], [0, -1, 0], 0.6, 0.2, L.gold, { sides: 4 });
    // the dragon's jaw that bites the blade
    k.box(0, 4.45, 0, 0.62, 0.6, 0.5, L.gold, { r: 0.12 }); for (const s of [-1, 1]) k.spike([s * 0.22, 4.6, 0], [s * 0.9, 0.9, 0], 0.6, 0.15, L.gold, { tip: '#fff0a0', sides: 4 }).box(s * 0.16, 4.52, 0.26, 0.11, 0.11, 0.06, '#ff2a3a', { r: 0.03 });
    plate(k, [[0.15, 4.6], [0.5, 5.6, 0.1, 7.9], [-1.5, 7.2, -1.6, 5.7], [-1.1, 6.0], [-1.0, 5.0, -0.2, 4.6]], 0.12, '#f4f0ec');
    for (let i = 0; i < 4; i++) tube(k, [[0.1, 4.2, 0], [0.3 + i * 0.08, 3.7, 0.12 - i * 0.08], [0.2 + i * 0.12, 3.1, 0.1 - i * 0.1]], 0.09, 0.03, '#ff2a3a', { sides: 5 });
  }, glowing('#ff5a10', (k) => plate(k, [[0.02, 7.7], [-1.35, 7.05, -1.5, 5.85], [-1.05, 6.8, -0.25, 7.0], [-0.1, 7.3]], 0.2, '#ff9a2a', { bevel: 0.03 }), 0.7)), { at: [-0.1, 0, 0.42], rot: [0.05, 0.35, 0.12] });
  return out;
}

// ---------------------------------------------------------------- stage 5: a sea queen with a trident
export function sirenPieces(L) {
  const sea = print('#d8fff6', '#1cb8b0', [['wave', '#4ae0d0', 150, 3], ['wave', '#0e9aa0', 100, 4], ['wave', '#0a5a78', 50, 5]]);
  const deep = print('#0c4a68', '#0a8a98', [['wave', '#1cc8c0', 110, 3], ['wave', '#c8fff4', 50, 4]], PATTERN.scales('rgba(140,255,240,0.28)'));
  const h = head(L, 'swept', (k, a, dk, tip) => {
    sideLocks(k, L.hair, 3.0, 0.2);
    backHair(k, L.hair, { n: 8, len: 5.0, wave: 0.3, fan: 1.1, r: 0.3 });
    // a crown of coral and pearls
    for (let i = 0; i < 7; i++) {
      const t = (i / 6 - 0.5) * 2.4, x = Math.sin(t) * 0.86, z = Math.cos(t) * 0.78, up = 1.1 - Math.abs(i - 3) * 0.2;
      tube(k, [[x, 1.44, z], [x * 1.1, 1.44 + up * 0.6, z], [x * 1.25, 1.44 + up, z - 0.1]], 0.12, 0.05, '#ff7a8a', { tip: '#ffd0c4', sides: 6 });
      if (i < 6) { const u = t + 0.2; ball(k, Math.sin(u) * 0.92, 1.42, Math.cos(u) * 0.86, 0.11, '#fffaf0'); }
    }
    // fins for ears
    for (const s of [-1, 1]) for (const [y, dy, n] of [[0.9, 0.7, 0.95], [0.75, 0.2, 1.1], [0.6, -0.3, 0.8]]) k.spike([s * 0.88, y, 0.02], [s, dy, -0.35], n, 0.19, '#1cd8b8', { tip: '#c8fff4', sides: 4 });
  }, glowing('#20ffe0', (k) => gem(k, 0, 1.62, 0.88, 0.17, 0.26, '#a0fff0')));
  const torso = build((k) => {
    top(k, L, { main: '#eafffa', under: '#0c5a78', trim: L.gold, bare: true, collar: false });
    // a shell on each side of her chest, joined by a pearl
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.spike([s * 0.5, -1.05, 0.7], [(i - 2) * 0.32, 1, 0.12], 0.62 - Math.abs(i - 2) * 0.07, 0.13, i % 2 ? '#1cd8b8' : '#7affe6', { sides: 5, tip: '#e6fffa' });
    ball(k, 0, -0.98, 0.76, 0.13, '#fffaf0');
    ring(k, 0, 0.0, 0.02, 0.52, 0.09, L.gold); for (let i = 0; i < 9; i++) { const t = (i / 8 - 0.5) * 2.4; ball(k, Math.sin(t) * 0.62, -0.1 - Math.cos(t) * 0.1, Math.cos(t) * 0.6, 0.085, '#fffaf0'); }
    k.box(0, -2.04, 0.02, 2.1, 0.14, 1.36, L.gold, { r: 0.05 });
  });
  const hips = build((k) => { skirt(k, '#1cb8b0', '#0c6a88', '#c8fff4', { len: 0.95, out: 0.24 }); for (let i = 0; i < 6; i++) k.spike([(i - 2.5) * 0.36, -0.02, 0.86], [0, -1, 0.1], 0.6, 0.2, '#7affe6', { tip: '#eafffa', sides: 5 }); });
  const out = body(h, torso, hips, (s) => build((k) => {
    const x = arm(k, L, s, { glove: '#0e8a98', cuff: L.gold });
    k.box(x, -0.74, 0, 0.94, 0.14, 1.0, L.gold, { r: 0.05 }); ball(k, x, -0.74, 0.52, 0.12, '#fffaf0');
    for (let i = 0; i < 3; i++) k.spike([x + s * 0.34, -1.25 - i * 0.22, -0.1], [s, 0.6, -0.5], 0.85 - i * 0.16, 0.18, '#1cd8b8', { tip: '#d8fff6', sides: 4 });   // fins on the forearm
  }, painted(x0(s), -0.3, 0, 0.98, 0.5, 1.04, sea, { flare: 1.25 })), (s) => build((k) => {
    leg(k, L, { stocking: null, boot: '#0c5a78', trim: L.gold, tall: 0.9 });
    k.box(0, -0.62, 0, 1.0, 0.1, 1.08, L.gold, { r: 0.04 }); for (let i = 0; i < 2; i++) k.spike([s * 0.45, -1.2 - i * 0.24, -0.2], [s, 0.6, -0.7], 0.6, 0.17, '#1cd8b8', { tip: '#d8fff6', sides: 4 });
  }));
  coatTails(out, deep, { h: 1.9, w: 1.1, flare: 1.5, rz: 0.16 });
  // a ribbon of water floating round her
  const g = new THREE.Group();
  g.add(glowing('#1cb8e0', (k) => {
    for (const s of [-1, 1]) tube(k, [[0, 0.5, -1.5], [s * 1.5, 0.3, -1.7], [s * 2.7, -1.0, -1.1], [s * 2.6, -2.3, -0.5], [s * 3.3, -3.2, -0.8]], 0.2, 0.03, '#7af0ff', { tip: '#e6ffff', seg: 24, belly: 0.05 });
    for (const [x, y, z, r] of [[2.9, 0.2, -1.2, 0.17], [-3.0, -0.2, -1.0, 0.2], [2.2, 1.0, -1.7, 0.12], [-2.3, 0.9, -1.6, 0.14], [3.5, -2.2, -0.7, 0.14]]) ball(k, x, y, z, r, '#c8f8ff');
  }, 0.4));
  out.push(['Spine2', 0, 4.08, 0, '', g]);
  held(out, -1, build((k) => {
    k.box(0, 1.0, 0, 0.2, 6.4, 0.2, '#0c6a88', { r: 0.07 });
    tube(k, Array.from({ length: 13 }, (_, i) => [Math.sin(i * 1.6) * 0.17, -1.9 + i * 0.48, Math.cos(i * 1.6) * 0.17]), 0.06, 0.06, L.gold, { seg: 48, sides: 5 });
    k.spike([0, -2.1, 0], [0, -1, 0], 0.6, 0.2, L.gold, { sides: 4 });
    ring(k, 0, 4.6, 0, 0.44, 0.1, L.gold, { rx: 0 });
    plate(k, [[-0.16, 5.0], [-0.13, 6.6], [-0.36, 6.5], [0, 7.7], [0.36, 6.5], [0.13, 6.6], [0.16, 5.0]], 0.12, L.gold);
    for (const s of [-1, 1]) plate(k, [[0, 4.95], [s * 1.35, 4.9, s * 1.1, 6.3], [s * 1.36, 6.2], [s * 1.05, 7.2], [s * 0.72, 6.2], [s * 0.92, 6.25], [s * 0.95, 5.35, 0, 5.3]], 0.12, L.gold);
    for (const s of [-1, 1]) k.spike([s * 0.42, 4.55, 0], [s, -0.5, 0], 0.7, 0.16, '#1cd8b8', { tip: '#d8fff6', sides: 4 });
  }, glowing('#10e8d0', (k) => gem(k, 0, 4.6, 0, 0.27, 0.36, '#a0fff0'), 0.8)), { at: [-0.1, 0, 0.42], rot: [0.05, 0.2, 0.12] });
  return out;
}
const x0 = armX;

// ---------------------------------------------------------------- stage 6: a golden valkyrie, sword and shield
export function valkyriePieces(L) {
  const linen = print('#ffffff', '#ffe9b0', [['spike', '#ffc83a', 74, 8], ['band', '#e09a14', 20, 1]], PATTERN.swirls('rgba(240,180,40,0.35)'));
  const G = L.gold, dg = shade(G, 0.72);
  const h = head(L, 'parted', (k, a, dk, tip) => {
    sideLocks(k, L.hair, 2.0);
    // the hair gathered into a thick braid over her left shoulder
    backHair(k, L.hair, { n: 7, len: 2.3, wave: 0.08, fan: 0.2, r: 0.3 });
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k.box(1.02 + s * 0.15 + i * 0.015, 0.1 - i * 0.34, 0.1 + Math.min(i, 3) * 0.24, 0.36 - i * 0.014, 0.44, 0.42 - i * 0.016, (i + (s > 0)) % 2 ? a : dk, { r: 0.14, rz: s * 0.6 });
    ring(k, 1.15, -2.95, 0.82, 0.17, 0.07, G); k.spike([1.15, -2.95, 0.82], [0, -1, 0], 0.7, 0.2, a, { tip });
    // the winged helm: a gold band to a point over her brow, a ruby, three-feathered wings
    k.box(0, 1.34, 0.0, 1.9, 0.26, 1.84, G, { r: 0.1 }); k.spike([0, 1.3, 0.94], [0, 1, 0.05], 0.85, 0.3, G, { tip: '#fff4b0', sides: 4 });
    gem(k, 0, 1.4, 1.02, 0.13, 0.2, '#ff3a4a');
    for (const s of [-1, 1]) {
      ball(k, s * 0.99, 1.28, 0.1, 0.25, dg);
      for (let i = 0; i < 4; i++) { const n = 1.75 - i * 0.3; k.put(new THREE.SphereGeometry(1, 7, 8).scale(0.17, n / 2, 0.07).translate(0, n / 2, 0).rotateX(-0.35 - i * 0.34).rotateZ(-s * 0.32).translate(s * 1.05, 1.28, 0.05), i % 2 ? '#fff0c0' : '#ffffff'); }
    }
  });
  const torso = build((k) => {
    top(k, L, { main: '#ffffff', under: '#fff6e0', trim: G, lace: false });
    // the breastplate, moulded, with a sun on it; plates down the waist
    k.box(0, -0.74, 0.1, 2.28, 0.92, 1.36, G, { r: 0.24, foot: 0.86 }).box(0, -0.78, 0.62, 1.8, 0.62, 0.36, shade(G, 1.12), { r: 0.17 });
    for (let i = 0; i < 8; i++) { const t = (i / 8) * TAU; k.spike([Math.sin(t) * 0.12, -0.72 + Math.cos(t) * 0.12, 0.8], [Math.sin(t), Math.cos(t), 0], i % 2 ? 0.26 : 0.38, 0.08, '#fff8d8', { sides: 4 }); }
    ball(k, 0, -0.72, 0.82, 0.15, '#ff3a4a');
    for (let i = 0; i < 3; i++) k.box(0, -1.38 - i * 0.24, 0.03, 1.84 + i * 0.05, 0.2, 1.2 + i * 0.03, i % 2 ? '#fff8e4' : G, { r: 0.08 });
    k.box(0, -2.06, 0.02, 2.14, 0.24, 1.4, dg, { r: 0.09 }).box(0, -2.06, 0.72, 0.5, 0.42, 0.12, G, { r: 0.07 });
  });
  const hips = build((k) => {
    skirt(k, '#ffffff', '#fff0cc', G, { len: 0.95, out: 0.2 });
    for (const [t, w] of [[0, 0.62], [0.95, 0.6], [-0.95, 0.6], [1.75, 0.6], [-1.75, 0.6]]) for (let i = 0; i < 2; i++) k.box(Math.sin(t) * (1.24 + i * 0.05), -0.2 - i * 0.36, Math.cos(t) * (0.94 + i * 0.05), w - i * 0.08, 0.44, 0.12, i ? G : shade(G, 1.12), { r: 0.07, ry: t });
  });
  const out = body(h, torso, hips, (s) => build((k) => {
    const x = arm(k, L, s, { sleeve: '#ffffff', glove: G, cuff: '#fff4c8' });
    k.box(x, -1.52, 0.02, 0.9, 0.7, 0.96, G, { r: 0.15 }).box(x, -1.8, 0.02, 0.96, 0.1, 1.02, dg, { r: 0.04 });
    for (let i = 0; i < 3; i++) k.box(x + s * (0.2 + i * 0.1), 0.12 - i * 0.24, 0, 1.0, 0.3, 1.26 - i * 0.05, i % 2 ? '#fff8e4' : G, { r: 0.12, rz: -s * (0.24 + i * 0.12) });
    k.spike([x + s * 0.35, 0.2, 0], [s * 0.8, 1, 0], 0.8, 0.22, G, { tip: '#fff8d0', sides: 4 });
  }), () => build((k) => {
    leg(k, L, { stocking: '#fff6e4', boot: G, trim: dg, tall: 1.05 });
    k.box(0, -0.98, 0.5, 0.62, 0.5, 0.24, shade(G, 1.12), { r: 0.1 }).box(0, -1.4, 0.6, 0.14, 0.8, 0.12, '#fff8d8', { r: 0.04 });
  }));
  coatTails(out, linen, { h: 1.85, w: 1.1 });
  const wings = build((k) => { for (const s of [-1, 1]) featherWing(k, s, '#ffffff', '#fff2cc', G, 1.12); });
  wings.userData.pivotZ = 0;
  out.push(['Spine2', 0, 4.08, 0, 'cape', wings]);
  // the sword of light
  held(out, -1, build((k) => {
    k.box(0, 0, 0, 0.22, 1.2, 0.24, '#6a2a1a', { r: 0.08 }); ball(k, 0, -0.72, 0, 0.22, G);
    plate(k, [[-0.25, 0.6], [-1.0, 0.7, -1.2, 1.15], [-0.7, 1.05, 0, 1.0], [0.7, 1.05, 1.2, 1.15], [1.0, 0.7, 0.25, 0.6]], 0.22, G);
    plate(k, [[-0.36, 1.0], [-0.27, 5.0], [0, 6.0], [0.27, 5.0], [0.36, 1.0]], 0.08, '#fffdf4', { bevel: 0.07 }); gem(k, 0, 0.85, 0.12, 0.17, 0.2, '#ff3a4a');
  }, glowing('#ffc020', (k) => plate(k, [[-0.09, 1.1], [0, 5.3], [0.09, 1.1]], 0.27, '#fff0a0', { bevel: 0.01 }), 0.7)), { rot: [1.1, 0, 0.15], at: [0, 0, 0.15] });
  // the round shield on her left arm
  const sh = build((k) => {
    k.put(new THREE.CylinderGeometry(1.5, 1.6, 0.2, 28).rotateX(Math.PI / 2), G); k.put(new THREE.CylinderGeometry(1.2, 1.3, 0.24, 28).rotateX(Math.PI / 2).translate(0, 0, 0.03), '#fffaf0');
    ring(k, 0, 0, 0.1, 1.5, 0.12, dg, { rx: 0 }); ball(k, 0, 0, 0.12, 0.36, G); ball(k, 0, 0, 0.4, 0.16, '#ff3a4a');
    for (let i = 0; i < 8; i++) { const t = (i / 8) * TAU; k.spike([Math.sin(t) * 0.3, Math.cos(t) * 0.3, 0.16], [Math.sin(t), Math.cos(t), 0], i % 2 ? 0.55 : 0.85, 0.13, G, { sides: 4 }); }
  });
  held(out, 1, sh, { at: [0.72, 0.62, 0.1], rot: [0, 1.15, 0] });
  return out;
}

// ---------------------------------------------------------------- stage 7: an ice empress with a crystal bow
export function frostPieces(L) {
  const robe = print('#2f58ff', '#0e1a6a', [['spike', '#8ac8ff', 90, 7], ['spike', '#f0faff', 50, 9]], PATTERN.snow('rgba(220,240,255,0.6)'));
  const lining = print('#d8ecff', '#7aa8ff', []);
  const ice = '#c8f0ff';
  const h = head(L, 'blunt', (k, a, dk, tip) => {
    // straight princess hair: cut at the cheeks, then all the way down
    for (const s of [-1, 1]) { k.box(s * 0.86, 0.52, 0.5, 0.26, 1.35, 0.4, a, { r: 0.09 }); tube(k, [[s * 0.98, 1.0, 0.2], [s * 1.06, -0.8, 0.34], [s * 1.1, -2.6, 0.36]], 0.22, 0.03, dk, { tip }); }
    backHair(k, L.hair, { n: 8, len: 5.4, wave: 0.02, fan: 0.6, r: 0.3 });
    k.box(0, 1.46, 0.1, 1.84, 0.14, 1.7, '#e8eef8', { r: 0.06 });
    // drops of ice hanging by her ears
    for (const s of [-1, 1]) gem(k, s * 1.04, 0.05, 0.46, 0.1, 0.26, '#7ac8ff');
  }, glowing('#3a9aff', (k) => {   // the crown: icicles standing up all round
    for (let i = 0; i < 9; i++) { const t = (i / 8 - 0.5) * 3.4, n = 1.55 - Math.abs(i - 4) * 0.24; k.spike([Math.sin(t) * 0.84, 1.46, Math.cos(t) * 0.74 + 0.06], [Math.sin(t) * 0.3, 1, Math.cos(t) * 0.12], n, 0.16, '#a8dcff', { tip: '#ffffff', sides: 4 }); }
    gem(k, 0, 1.5, 0.95, 0.15, 0.24, '#5a8aff');
  }, 0.35));
  const torso = build((k) => {
    top(k, L, { main: '#f4faff', under: L.cloth, trim: '#c8d8f0', collar: false });
    k.cloth(0, -0.62, 0.06, 0.62, 1.0, 1.3, L.cloth, { r: 0.12 }); gem(k, 0, -0.36, 0.78, 0.16, 0.24, '#7ac8ff');
    // white fur round her shoulders
    for (let i = 0; i < 22; i++) { const t = (i / 22) * TAU; ball(k, Math.sin(t) * 1.02, 0.02 - Math.cos(t) * 0.14 + (i % 2) * 0.05, Math.cos(t) * 0.66 - 0.04, 0.31, i % 2 ? '#ffffff' : '#e6f0ff'); }
    k.box(0, -2.04, 0.02, 2.1, 0.14, 1.36, '#c8d8f0', { r: 0.05 }); gem(k, 0, -2.04, 0.74, 0.2, 0.26, '#7ac8ff');
    // the quiver across her back
    k.box(-0.62, -0.9, -1.12, 0.66, 2.2, 0.6, L.cloth, { r: 0.16, rz: 0.4 }).box(-0.24, 0.04, -1.12, 0.76, 0.18, 0.7, '#c8d8f0', { r: 0.06, rz: 0.4 });
    for (let i = 0; i < 4; i++) { const x = -0.1 + (i - 1.5) * 0.17; k.box(x - 0.2, 0.52, -1.12 + (i % 2) * 0.16, 0.06, 1.2, 0.06, '#e8f4ff', { r: 0.02, rz: 0.4 }).box(x - 0.42, 1.0, -1.12 + (i % 2) * 0.16, 0.24, 0.42, 0.05, i % 2 ? '#7ac8ff' : '#ffffff', { r: 0.02, rz: 0.4 }); }
  });
  const hips = build((k) => { skirt(k, L.cloth, '#f4faff', ice, { len: 1.0, out: 0.24 }); });
  const out = body(h, torso, hips, (s) => build((k) => {
    const x = arm(k, L, s, { sleeve: '#f4faff', glove: L.cloth, cuff: '#c8d8f0' });
    for (let i = 0; i < 9; i++) { const t = (i / 9) * TAU; ball(k, x + Math.sin(t) * 0.5, -1.62, Math.cos(t) * 0.54, 0.2, i % 2 ? '#ffffff' : '#e6f0ff'); }
  }, painted(x0(s), -1.04, 0, 0.98, 1.1, 1.04, robe, { flare: 1.24 })), () => build((k) => {
    leg(k, L, { stocking: '#e8f2ff', boot: L.cloth, trim: '#c8d8f0', tall: 0.95 });
    for (let i = 0; i < 9; i++) { const t = (i / 9) * TAU; ball(k, Math.sin(t) * 0.54, -0.98, Math.cos(t) * 0.58, 0.18, '#ffffff'); }
  }));
  cape(out, robe, lining, { w: 2.5, h: 3.8, flare: 1.5 });
  // the crystal bow, in her left hand
  held(out, 1, build((k) => {
    k.box(0, 0, 0, 0.26, 1.0, 0.28, '#e8eef8', { r: 0.09 }); for (const s of [-1, 1]) k.box(0, s * 0.55, 0, 0.36, 0.16, 0.38, L.cloth, { r: 0.06 });
    tube(k, [[-1.15, 3.35, 0], [-1.25, 0, 0], [-1.15, -3.35, 0]], 0.025, 0.025, '#ffffff', { sides: 4 });
  }, glowing('#2a8aff', (k) => {
    for (const s of [-1, 1]) {
      tube(k, [[0, s * 0.5, 0], [0.42, s * 1.3, 0], [0.1, s * 2.4, 0], [-1.15, s * 3.4, 0]], 0.2, 0.05, '#8ad0ff', { tip: '#ffffff', sides: 5 });
      for (const [x, y, dx, dy, n] of [[0.36, 1.0, 1, 0.5, 0.85], [0.38, 1.6, 1, 0.9, 1.05], [0.14, 2.3, 0.7, 1, 0.95], [-0.5, 2.95, 0.2, 1, 0.8]]) k.spike([x, s * y, 0], [dx, s * dy, 0], n, 0.18, '#a8dcff', { tip: '#ffffff', sides: 4 });
    }
    gem(k, 0.16, 0, 0.2, 0.2, 0.3, '#e8faff');
  }, 0.4)), { at: [0.95, 0, 0.6], rot: [0.05, 0.15, -0.08] });
  // an arrow of ice ready in her right
  held(out, -1, build((k) => { k.box(0, 0.6, 0, 0.09, 3.6, 0.09, '#e8f4ff', { r: 0.03 }); for (const t of [0, 1.57]) k.box(0, -0.95, 0, 0.44, 0.6, 0.05, '#7ac8ff', { r: 0.02, ry: t }); }, glowing('#2a8aff', (k) => gem(k, 0, 2.7, 0, 0.24, 0.62, '#c8f0ff'), 0.5)), { rot: [1.5, 0, 0], at: [0, 0, 0.1] });
  return out;
}

// ---------------------------------------------------------------- stage 8: a nine-tailed fox with two war fans
export function foxPieces(L) {
  const sleeve = print('#fffaf2', '#ffe0b8', [['flame', '#ffb04a', 120, 4], ['flame', '#ff6a1a', 84, 5], ['flame', '#c42a10', 44, 6]]);
  const hakama = print('#e03a1c', '#a81c10', [['flame', '#ff8a2a', 80, 5], ['flame', '#ffd86a', 38, 6]]);
  const cream = '#fff6e8';
  const h = head(L, 'messy', (k, a, dk, tip) => {
    sideLocks(k, L.hair, 2.6, 0.12);
    backHair(k, L.hair, { n: 7, len: 3.4, wave: 0.14, fan: 0.7 });
    // tall fox ears with cream insides
    for (const s of [-1, 1]) {
      k.spike([s * 0.58, 1.4, 0.0], [s * 0.3, 1, -0.05], 1.45, 0.46, a, { tip: '#3a1408', sides: 5 }).spike([s * 0.58, 1.42, 0.17], [s * 0.28, 1, 0], 1.05, 0.3, cream, { tip: '#ffb890', sides: 5 });
      ball(k, s * 0.98, 0.5, 0.52, 0.1, L.gold); tube(k, [[s * 0.98, 0.45, 0.52], [s * 1.02, 0.0, 0.56]], 0.07, 0.03, '#e03a1c');
    }
    // a fox mask worn on the side of her head
    const mk = (x, y, z, w, hh, d, c, o) => k.box(-1.02 + z * -1, y, x, d, hh, w, c, o);
    mk(0.0, 1.2, 0.02, 0.9, 0.8, 0.16, '#ffffff', { r: 0.07, rz: 0.12 });
    for (const s of [-1, 1]) { k.spike([-1.04, 1.52, s * 0.28], [-0.1, 1, s * 0.2], 0.5, 0.17, '#ffffff', { tip: '#e03a1c', sides: 4 }); mk(s * 0.2, 1.24, 0.12, 0.2, 0.08, 0.06, '#e03a1c', { r: 0.02, rx: s * 0.4 }); }
    k.spike([-1.1, 1.04, 0], [-1, -0.25, 0], 0.34, 0.17, '#ffffff', { tip: '#2a1008', sides: 5 });
  });
  const torso = build((k) => {
    top(k, L, { main: cream, under: L.cloth, trim: L.gold, lace: false, collar: false });
    // the robe's crossed collar, the wide sash with its cord and bow, a bell
    for (const s of [-1, 1]) k.box(s * 0.3, -0.56, 0.74, 0.22, 1.25, 0.1, L.cloth, { r: 0.04, rz: s * 0.52 }).cloth(s * 0.72, -0.04, -0.02, 0.98, 0.36, 1.12, cream, { r: 0.15, rz: -s * 0.16 });
    k.box(0, 0.08, -0.32, 1.1, 0.34, 0.5, L.cloth, { r: 0.12 });
    k.cloth(0, -1.64, 0, 1.98, 0.8, 1.28, L.cloth, { r: 0.16 }).box(0, -1.62, 0.02, 2.04, 0.14, 1.34, L.gold, { r: 0.05 });
    ball(k, 0, -1.6, 0.76, 0.2, L.gold); k.box(0, -1.68, 0.94, 0.2, 0.04, 0.05, '#4a2008', { r: 0.01 });
    for (const s of [-1, 1]) k.cloth(s * 0.62, -1.42, -0.86, 1.15, 0.74, 0.34, '#ffb04a', { r: 0.16, rz: s * 0.35 });
    ring(k, 0, -0.02, 0.05, 0.55, 0.1, '#e03a1c');
  });
  const hips = build((k) => { k.box(0, -0.12, 0, 1.98, 0.5, 1.24, L.cloth, { r: 0.16 }); });
  for (let i = 0; i < 10; i++) { const t = (i / 10) * TAU; const p = painted(Math.sin(t) * 1.16, -0.56, Math.cos(t) * 0.86, 0.8, 1.14, 0.1, hakama, { flare: 1.16 }); p.rotation.set(0, t, 0); hips.add(p); }
  const out = body(h, torso, hips, (s) => build((k) => {
    const x = arm(k, L, s, { sleeve: cream });
    k.box(x, -0.72, 0, 1.02, 0.12, 1.08, '#e03a1c', { r: 0.04 });
  }, painted(x0(s), -1.3, -0.12, 1.06, 1.14, 1.3, sleeve, { flare: 1.5 })), () => build((k) => {
    leg(k, L, { stocking: '#fffaf2', boot: '#3a1408', trim: '#ffb04a', tall: 0.5 });
    k.box(0, -2.06, 0.16, 1.08, 0.12, 1.6, '#7a4418', { r: 0.04 });
  }));
  // nine tails fanned out behind her
  const tails = build((k) => {
    for (let i = 0; i < 9; i++) {
      const u = (i - 4) / 4, a = u * 1.45, sx = Math.sin(a), cy = Math.cos(a), n = 4.3 - Math.abs(u) * 0.5, z = (i % 2) * -0.25;
      tube(k, [[u * 0.25, 0, 0], [sx * n * 0.35, cy * n * 0.14 - 0.35, -0.9 + z], [sx * n * 0.78, cy * n * 0.5, -1.35 + z], [sx * n * 0.98, cy * n * 0.86, -1.1 + z], [sx * n * 0.92, cy * n * 1.12 + 0.1, -0.75 + z]], 0.16, 0.03, i % 2 ? L.hair[0] : '#ff9a3a', { tip: '#fffaf0', belly: 0.42, seg: 20, sides: 9 });
    }
  });
  tails.userData.pivotZ = -0.5;
  out.push(['Spine1', 0, 2.04, 0, 'cape', tails]);
  // little fox fires round her
  const fires = new THREE.Group();
  fires.add(glowing('#ff7a10', (k) => { for (const [x, y, z] of [[2.7, 0.4, 0.3], [-2.7, 0.7, 0.2], [2.3, 1.7, -0.6], [-2.2, 2.0, -0.6]]) { ball(k, x, y, z, 0.2, '#ffd86a'); k.spike([x, y, z], [0.15, 1, 0], 0.72, 0.2, '#ff9a2a', { tip: '#ffef9a' }); } }, 0.9));
  out.push(['Spine2', 0, 4.08, 0, '', fires]);
  // the fans
  for (const s of [-1, 1]) {
    const fan = build((k) => {
      for (let i = 0; i < 9; i++) {
        const a = (i / 8 - 0.5) * 2.5, c = Math.cos(a), n = Math.sin(a), R = (x, y) => [x * c + y * n, -x * n + y * c];
        plate(k, [R(-0.1, 0.9), R(-0.4, 2.55), R(0, 2.8), R(0.4, 2.55), R(0.1, 0.9)], 0.05, i % 2 ? '#e03a1c' : '#ff8420', { bevel: 0.02, z: (i % 2) * 0.05 });
        k.spike([...R(0, 0), 0.02], [...R(0, 1), 0], 3.15, 0.085, L.gold, { sides: 4, tip: '#fff0a0' });
      }
      ball(k, 0, 0, 0, 0.2, L.gold); tube(k, [[0, -0.1, 0], [0.1, -0.6, 0.1], [0, -1.1, 0]], 0.08, 0.04, '#e03a1c');
    }, glowing('#ffb020', (k) => { for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.5; k.spike([Math.sin(a) * 2.45, Math.cos(a) * 2.45, 0.03], [Math.sin(a), Math.cos(a), 0], 0.62, 0.2, '#ffd86a', { tip: '#fff6c0', sides: 4 }); } }, 0.6));
    fan.scale.setScalar(0.8);
    held(out, s, fan, { at: [s * 0.15, -0.05, 0.3], rot: [0.75, 0, -s * 0.75] });
  }
  return out;
}

// ---------------------------------------------------------------- stage 9: a forest witch with a crystal staff
export function witchPieces(L) {
  const leaves = print('#123a20', '#0a2414', [['leaf', '#1f8a34', 110, 5], ['leaf', '#5ae04a', 60, 7]], PATTERN.swirls('rgba(120,255,110,0.3)'));
  const lining = print('#5a2a8a', '#2a1048', []);
  const night = L.dark;
  const h = head(L, 'swept', (k, a, dk, tip) => {
    // long ringlets, wound like springs
    for (const [x, y, z, n, r] of [[0.98, 0.7, 0.36, 3.2, 0.19], [-0.98, 0.7, 0.36, 3.2, 0.19], [1.08, 0.7, -0.2, 3.7, 0.24], [-1.08, 0.7, -0.2, 3.7, 0.24], [0.66, 0.6, -0.86, 4.2, 0.27], [-0.66, 0.6, -0.86, 4.2, 0.27], [0, 0.6, -0.98, 4.4, 0.28]]) {
      tube(k, Array.from({ length: 13 }, (_, i) => { const t = i / 12, q = 0.2 * (1 - t * 0.55); return [x * (1 + t * 0.3) + Math.sin(i * 1.7) * q, y - t * n, z + Math.cos(i * 1.7) * q]; }), r, 0.04, x > 0 ? a : dk, { tip, seg: 40, sides: 6, belly: 0.03 });
    }
    // the hat: a wide wavy brim, a tall crooked point, a band with a buckle, leaves and a mushroom
    const brim = new THREE.CylinderGeometry(2.15, 2.0, 0.13, 36, 1), p = brim.getAttribute('position');
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); p.setY(i, p.getY(i) + (r > 1 ? Math.sin(Math.atan2(z, x) * 3 + 0.6) * 0.17 - 0.06 : 0)); }
    brim.computeVertexNormals(); k.put(brim.rotateX(-0.12).translate(0, 1.62, -0.12), night);
    tube(k, [[0, 1.5, -0.12], [0, 2.3, -0.2], [0.15, 3.1, -0.45], [0.65, 3.75, -0.95], [1.3, 3.75, -1.25]], 1.02, 0.06, night, { tip: '#1f6a34', seg: 20, sides: 14 });
    k.put(new THREE.CylinderGeometry(0.98, 1.05, 0.34, 20).translate(0, 1.84, -0.14), '#2fae3c'); k.box(0, 1.84, 0.9, 0.5, 0.44, 0.12, L.gold, { r: 0.05 }).box(0, 1.84, 0.95, 0.28, 0.22, 0.1, night, { r: 0.03 });
    for (const [dx, dy, dz] of [[1, 0.7, 0.4], [0.7, 1, 0], [1, 0.1, 0.6]]) k.spike([0.86, 1.86, 0.34], [dx, dy, dz], 0.75, 0.2, '#38d83c', { tip: '#c8ff9a', sides: 4 });
    k.box(-0.86, 1.98, 0.4, 0.15, 0.36, 0.15, '#fff4e0', { r: 0.05 }); k.put(new THREE.SphereGeometry(0.27, 12, 8, 0, TAU, 0, Math.PI / 2).translate(-0.86, 2.1, 0.4), '#e83a5a');
    ball(k, 1.34, 3.7, -1.26, 0.16, L.gold);
  });
  const torso = build((k) => {
    top(k, L, { main: '#e8ffe0', under: night, trim: '#38d83c', bare: true, collar: false });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.spike([s * (0.3 + i * 0.26), -0.36, 0.5], [s * 0.2, -1, 0.35], 0.42, 0.18, i % 2 ? '#38d83c' : '#1f8a34', { tip: '#c8ff9a', sides: 4 });   // a collar of leaves
    ring(k, 0, 0.02, 0.0, 0.5, 0.08, night); gem(k, 0, -0.22, 0.62, 0.15, 0.24, '#5aff6a');
    k.box(0, -2.04, 0.02, 2.1, 0.22, 1.36, '#5a3418', { r: 0.08 }).box(0, -2.04, 0.72, 0.42, 0.34, 0.1, L.gold, { r: 0.05 });
    // potions on her belt, a spell book at her hip
    for (const [x, c] of [[-0.62, '#ff5ac8'], [-0.95, '#5ac8ff']]) { ball(k, x, -2.32, 0.68, 0.17, c); k.box(x, -2.1, 0.68, 0.12, 0.18, 0.12, '#e8d8b0', { r: 0.03 }); }
    k.box(1.18, -2.4, 0.1, 0.26, 0.9, 0.74, '#5a2a8a', { r: 0.05, rz: 0.1 }).box(1.2, -2.4, 0.13, 0.17, 0.82, 0.74, '#fff4d8', { r: 0.02, rz: 0.1 }).box(1.32, -2.4, 0.1, 0.06, 0.3, 0.3, L.gold, { r: 0.03, rz: 0.1, rx: 0.78 });
  });
  const hips = build((k) => { skirt(k, night, '#1f6a34', '#8aff6a', { len: 1.0, out: 0.3 }); for (let i = 0; i < 9; i++) { const t = (i / 9) * TAU; k.spike([Math.sin(t) * 1.16, -0.05, Math.cos(t) * 0.88], [Math.sin(t) * 0.4, -1, Math.cos(t) * 0.4], 0.72, 0.26, '#2fae3c', { tip: '#c8ff9a', sides: 4 }); } });
  const striped = print('#123a20', '#123a20', [], PATTERN.stripes('#a4ff8a'));
  const out = body(h, torso, hips, (s) => build((k) => {
    const x = arm(k, L, s, { glove: night, cuff: '#38d83c' });
    ball(k, x, -0.2, 0, 0.66, '#e8ffe0', 0.8); k.box(x, -0.62, 0, 0.92, 0.12, 0.98, '#38d83c', { r: 0.05 });
  }, painted(x0(s), -1.42, 0, 0.92, 0.72, 0.98, leaves, { flare: 1.35 })), () => build((k) => leg(k, L, { stocking: '#123a20', boot: '#4a2a14', trim: L.gold, tall: 0.62 }), painted(0, -0.66, 0, 0.97, 1.24, 1.05, striped)));
  cape(out, leaves, lining, { w: 2.4, h: 3.5, flare: 1.55 });
  // the staff: a living root round an emerald
  held(out, -1, build((k) => {
    tube(k, [[0, -2.2, 0], [0.1, -0.6, 0], [-0.08, 1.2, 0.05], [0.08, 3.0, 0], [0, 4.3, 0]], 0.13, 0.17, '#5a3418', { seg: 24, sides: 7 });
    for (const [t, n] of [[0, 1], [TAU / 3, 1.1], [(TAU * 2) / 3, 0.95]]) { const c = Math.cos(t), z = Math.sin(t); tube(k, [[0, 4.1, 0], [c * 0.75, 4.7, z * 0.75], [c * 0.8, 5.7 * n, z * 0.8], [c * 0.2, 6.5 * n, z * 0.2], [c * -0.25, 6.4 * n, z * -0.25]], 0.17, 0.04, '#5a3418', { tip: '#7a5a24', sides: 6 }); }
    tube(k, Array.from({ length: 12 }, (_, i) => [Math.sin(i * 1.5) * 0.2, -1.4 + i * 0.5, Math.cos(i * 1.5) * 0.2]), 0.055, 0.04, '#38d83c', { seg: 44, sides: 5 });
    for (let i = 0; i < 6; i++) k.spike([Math.sin(i * 2.4) * 0.18, -0.6 + i * 0.85, Math.cos(i * 2.4) * 0.18], [Math.sin(i * 2.4), 0.6, Math.cos(i * 2.4)], 0.5, 0.15, '#38d83c', { tip: '#c8ff9a', sides: 4 });
  }, glowing('#18e030', (k) => { gem(k, 0, 5.35, 0, 0.45, 0.8, '#8aff8a'); for (const [x, y, z] of [[1.15, 5.9, 0.2], [-1.1, 5.2, 0.3], [0.4, 7.1, -0.2]]) gem(k, x, y, z, 0.13, 0.22, '#c8ffb0'); }, 0.8)), { at: [-0.1, 0, 0.42], rot: [0.05, 0, 0.12] });
  return out;
}

// ---------------------------------------------------------------- stage 10: the demon empress and her greatsword
export function empressPieces(L) {
  const lava = print('#1c1826', '#0c0a12', [['flame', '#c42a08', 120, 5], ['flame', '#ff8a10', 74, 6], ['flame', '#ffe04a', 34, 7]], PATTERN.cracks('rgba(255,150,30,0.75)'));
  const lining = print('#a81420', '#4a0610', []);
  const K = L.dark, G = L.gold, steel = '#3a3548';
  const h = head(L, 'parted', (k, a, dk, tip) => {
    sideLocks(k, L.hair, 3.2, 0.1);
    backHair(k, L.hair, { n: 9, len: 5.8, wave: 0.16, fan: 1.3, r: 0.31 });
    // great horns sweeping back and up, ringed with gold
    for (const s of [-1, 1]) {
      const at = [[s * 0.6, 1.42, 0.25], [s * 1.35, 1.9, 0.2], [s * 1.75, 2.75, -0.15], [s * 1.4, 3.7, -0.35], [s * 0.85, 4.25, -0.2]];
      tube(k, at, 0.36, 0.03, '#1a1420', { tip: '#ff6a10', seg: 22, sides: 9 });
      ring(k, s * 0.95, 1.64, 0.24, 0.35, 0.08, G, { rx: 0, ry: s * 1.2 }); ring(k, s * 1.6, 2.3, 0.05, 0.29, 0.07, G, { rx: 1.2 });
      tube(k, [[s * 0.86, 1.2, -0.1], [s * 1.3, 1.2, -0.3], [s * 1.6, 1.55, -0.6]], 0.17, 0.02, '#1a1420', { tip: '#ff6a10' });
    }
    // the gold crown
    k.box(0, 1.44, 0.04, 1.88, 0.18, 1.8, G, { r: 0.07 });
    for (let i = 0; i < 7; i++) { const t = (i / 6 - 0.5) * 2.2; k.spike([Math.sin(t) * 0.88, 1.48, Math.cos(t) * 0.84], [Math.sin(t) * 0.25, 1, 0.05], 1.0 - Math.abs(i - 3) * 0.17, 0.17, G, { tip: '#fff0a0', sides: 4 }); }
  }, glowing('#ff3a10', (k) => gem(k, 0, 1.58, 0.98, 0.17, 0.27, '#ff8a4a'), 0.9));
  const torso = build((k) => {
    top(k, L, { main: K, under: '#241e30', trim: G, lace: false });
    k.box(0, -0.74, 0.1, 2.28, 0.92, 1.36, steel, { r: 0.22, foot: 0.86 }).box(0, -0.8, 0.62, 1.8, 0.6, 0.36, K, { r: 0.16 });
    for (const s of [-1, 1]) {
      k.box(s * 0.44, -0.62, 0.8, 0.09, 1.0, 0.08, G, { r: 0.03, rz: s * 0.75 }).spike([s * 0.3, 0.1, -0.35], [s * 0.7, 1, -0.3], 1.15, 0.28, K, { tip: G, sides: 4 });      // a collar of thorns
      k.spike([s * 0.62, 0.05, -0.3], [s * 1, 0.8, -0.3], 1.0, 0.26, K, { tip: G, sides: 4 });
    }
    for (let i = 0; i < 3; i++) k.box(0, -1.38 - i * 0.24, 0.03, 1.84 + i * 0.05, 0.19, 1.2 + i * 0.03, i % 2 ? G : steel, { r: 0.07 });
    k.box(0, -2.06, 0.02, 2.14, 0.24, 1.4, G, { r: 0.09 });
    // a horned skull for a buckle
    k.box(0, -2.04, 0.78, 0.46, 0.44, 0.2, '#f4e8d0', { r: 0.12 }); for (const s of [-1, 1]) k.box(s * 0.11, -2.02, 0.89, 0.12, 0.12, 0.04, '#1a0808', { r: 0.03 }).spike([s * 0.2, -1.9, 0.78], [s, 0.6, 0], 0.4, 0.09, G, { sides: 4 });
  }, glowing('#ff5a10', (k) => { gem(k, 0, -0.66, 0.86, 0.2, 0.3, '#ffb04a'); }, 0.9));
  const hips = build((k) => {
    k.box(0, -0.12, 0, 1.98, 0.5, 1.26, K, { r: 0.16 });
    for (const [t, w] of [[0.62, 0.66], [-0.62, 0.66], [1.4, 0.7], [-1.4, 0.7], [2.2, 0.7], [-2.2, 0.7]]) for (let i = 0; i < 3; i++) k.box(Math.sin(t) * (1.18 + i * 0.09), -0.16 - i * 0.32, Math.cos(t) * (0.9 + i * 0.09), w, 0.38, 0.12, i % 2 ? G : steel, { r: 0.06, ry: t });
    // her tail, with its spade
    tube(k, [[0, -0.1, -0.5], [-0.5, -1.1, -1.4], [-1.6, -1.4, -2.0], [-2.7, -0.6, -2.2], [-2.9, 0.7, -2.0]], 0.24, 0.09, K, { tip: '#c42a08', seg: 22 });
    plate(k, [[-2.9, 0.5], [-3.7, 0.6, -3.5, 1.2], [-3.0, 1.3, -2.85, 2.1], [-2.7, 1.3, -2.25, 1.2], [-2.1, 0.6, -2.9, 0.5]], 0.12, '#c42a08', { z: -2.0 });
  });
  const out = body(h, torso, hips, (s) => build((k) => {
    const x = arm(k, L, s, { sleeve: K, glove: steel, cuff: G });
    k.box(x, -1.52, 0.02, 0.92, 0.66, 0.98, steel, { r: 0.14 }).box(x, -1.82, 0.02, 0.98, 0.11, 1.04, G, { r: 0.04 });
    for (let i = 0; i < 3; i++) k.spike([x + (i - 1) * 0.2, -2.16, 0.26], [0, -0.8, 0.6], 0.36, 0.1, K, { tip: '#ff6a10', sides: 4 });
    // tall shoulders of black plate and spikes
    for (let i = 0; i < 3; i++) k.box(x + s * (0.24 + i * 0.12), 0.16 - i * 0.26, 0, 1.12, 0.32, 1.34 - i * 0.06, i % 2 ? G : steel, { r: 0.12, rz: -s * (0.28 + i * 0.12) });
    [[0.05, 1.0, 0.32], [0.4, 1.35, 0], [0.7, 1.0, -0.3]].forEach(([dx, n, z]) => k.spike([x + s * (0.1 + dx * 0.5), 0.25, z], [s * (0.3 + dx), 1, z * 0.4], n, 0.23, K, { tip: '#ff8a10', sides: 4 }));
    k.spike([x + s * 0.38, -1.5, 0], [s, 0.5, -0.3], 0.7, 0.18, K, { tip: G, sides: 4 });
  }), () => build((k) => {
    leg(k, L, { stocking: '#1c1826', boot: steel, trim: G, tall: 1.1 });
    k.box(0, -0.94, 0.5, 0.64, 0.52, 0.24, K, { r: 0.1 }).spike([0, -0.86, 0.56], [0, 0.8, 1], 0.55, 0.18, K, { tip: '#ff8a10', sides: 4 }).box(0, -1.42, 0.62, 0.13, 0.8, 0.1, G, { r: 0.04 });
  }));
  // a long front panel, the split tails, the cape under her wings
  const front = new THREE.Group(); front.add(painted(0, -0.86, 0.84, 0.78, 1.62, 0.08, lava, { flare: 1.2, rx: -0.08 }));
  out.push(['Spine1', 0, 2.04, 0, '', front]);
  cape(out, lava, lining, { w: 2.3, h: 3.8, flare: 1.5 });
  const wings = build((k) => { for (const s of [-1, 1]) batWing(k, s, '#8a1218', '#1a1420', 1.05); });
  wings.userData.pivotZ = 0;
  out.push(['Spine2', 0, 4.08, 0, 'cape', wings]);
  // the greatsword: black, jagged, molten down the middle
  held(out, -1, build((k) => {
    k.box(0, 0, 0, 0.27, 1.6, 0.27, '#2a0a0c', { r: 0.09 }); for (let i = 0; i < 5; i++) k.box(0, -0.6 + i * 0.3, 0, 0.32, 0.09, 0.32, G, { r: 0.03 });
    k.spike([0, -0.8, 0], [0, -1, 0], 0.6, 0.24, G, { sides: 4 });
    for (const s of [-1, 1]) tube(k, [[0, 0.95, 0], [s * 0.8, 0.9, 0], [s * 1.35, 1.3, 0], [s * 1.45, 1.95, 0]], 0.24, 0.03, K, { tip: G });
    k.box(0, 1.0, 0, 0.8, 0.6, 0.5, G, { r: 0.12 });
    plate(k, [[-0.5, 1.2], [-0.62, 2.3], [-1.0, 2.6], [-0.66, 3.1], [-0.72, 4.2], [-1.12, 4.5], [-0.74, 5.0], [-0.7, 5.9], [0, 7.5], [0.7, 5.9], [0.74, 5.0], [1.12, 4.5], [0.72, 4.2], [0.66, 3.1], [1.0, 2.6], [0.62, 2.3], [0.5, 1.2]], 0.12, '#1c1826', { bevel: 0.08 });
  }, glowing('#ff5000', (k) => { plate(k, [[-0.16, 1.3], [-0.3, 2.6], [-0.1, 3.2], [-0.32, 4.4], [-0.1, 5.1], [-0.2, 5.8], [0, 6.9], [0.2, 5.8], [0.1, 5.1], [0.32, 4.4], [0.1, 3.2], [0.3, 2.6], [0.16, 1.3]], 0.34, '#ffa02a', { bevel: 0.02 }); gem(k, 0, 1.0, 0.24, 0.2, 0.26, '#ffd86a'); }, 0.9)), { rot: [0.3, 0, 0.62], at: [0, 0, 0.3] });
  return out;
}
