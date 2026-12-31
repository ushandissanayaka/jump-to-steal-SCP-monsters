// The starting place's machines: the Craft Machine (gears, copper tank, conveyor), the Fuse Machine (glass
// tanks, tesla coils, shutter), the Admin arcade cabinet, the daily rewards' sun wheel, the Craft Pad.

import * as THREE from 'three';
import { canvasTexture } from '../util/canvasText.js';
import { formatNumber } from '../../shared/gameData.js';
import { DAILY } from '../../shared/storeCatalog.js';
import { solid, glass, line, fx, canvas, words, sheet, decal, gauge, hazard, smoke, lightning, INK, WHITE, GOLD, STEEL, DARK } from './lobbyKit.js';

const COPPER = '#e08a4a', TAU = Math.PI * 2;

export function craftMachine(p) {
  const C = '#1fb0dc', D = '#127a9e', W = 14, F = 5;   // (F: the front face)
  solid(p, (s) => {
    s.box(0, 0, 0, W + 3, 1.3, 12.6, DARK, { f: 'metal' }); hazard(s, 0, 0.2, 6.3, W + 2, 0.9, 0.3);
    for (const x of [-1, 1]) for (const z of [-1, 1]) s.cyl(x * (W / 2 + 0.7), 1.3, z * 5.4, 0.55, 0.5, STEEL, { f: 'metal', seg: 6 });
    s.box(0, 1.3, 0, W, 12.4, F * 2, C, { r: 1.1 }).box(0, 7, 0, W + 0.4, 0.7, F * 2 + 0.4, STEEL, { f: 'metal' }).box(0, 13.4, 0, W - 1.4, 0.7, F * 2 - 1.4, STEEL, { f: 'metal' });
    // the gear window's rim, the screen's frame
    s.disc(-3.2, 10.4, F - 0.1, 3, 0.3, '#10141c').ring(-3.2, 10.4, F + 0.35, 3, 0.42, STEEL, { f: 'metal' });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; s.ball(-3.2 + Math.cos(a) * 3, 10.4 + Math.sin(a) * 3, F + 0.75, 0.2, GOLD, { f: 'gold', seg: 8 }); }
    s.box(3.4, 8.4, F, 5.8, 4.4, 0.8, DARK, { f: 'metal', r: 0.3 }).bolts(3.4, 10.6, F + 0.42, 5.2, 3.8);
    // the lower front: gauges, buttons, the mouth the conveyor runs out of
    gauge(s, -5.2, 5.2, F, 1.05); gauge(s, -5.2, 2.9, F, 0.85, '#2a8aff');
    [['#ff3a3a', 4], ['#ffc81c', 5.4], ['#3ae04a', 6.6]].forEach(([c, x], i) => s.disc(x - 0.3, 5.3 - (i % 2) * 0.1, F, 0.62, 0.35, DARK, { f: 'metal' }).disc(x - 0.3, 5.3 - (i % 2) * 0.1, F + 0.3, 0.44, 0.4, c, { f: 'glow', r2: 0.38 }));
    for (let i = 0; i < 4; i++) s.box(4.9, 2 + i * 0.55, F, 2.8, 0.26, 0.5, D, { rx: 0.5 });
    s.box(0, 1.6, F - 0.2, 6.4, 4.6, 0.8, DARK, { f: 'metal', r: 0.3 }).box(0, 1.9, F + 0.2, 5.2, 3.7, 0.3, '#0c0e14', { f: 'matte' });
    s.box(0, 1.5, F + 3.4, 4.8, 0.7, 6.4, '#23252e', { f: 'rubber', r: 0.34 });
    for (const x of [-2.6, 2.6]) { s.box(x, 1.2, F + 3.4, 0.5, 1.4, 6.6, '#ffb81c', { r: 0.2 }); for (const z of [1.4, 5.8]) s.cyl(x, 0, F + z, 0.32, 1.4, STEEL, { f: 'metal', seg: 10 }); }
    for (let i = 0; i < 6; i++) s.rod([-2.3, 2.12, F + 0.9 + i * 1.05], [2.3, 2.12, F + 0.9 + i * 1.05], 0.16, '#5a5e70', { f: 'metal', seg: 8 });
    // the copper tank on top, its pipes, a gold valve
    s.lathe(-2, 14.1, 0, [[3.7, 0], [3.7, 2.2], [3.4, 3.4], [2.5, 4.7], [1.2, 5.4], [0, 5.6]], COPPER, { f: 'metal', seg: 28 });
    for (const y of [14.4, 16.2]) { s.ring(-2, y, 0, 3.75, 0.22, GOLD, { f: 'gold', rx: Math.PI / 2 }); for (let i = 0; i < 14; i++) s.ball(-2 + Math.cos((i / 14) * TAU) * 3.95, y, Math.sin((i / 14) * TAU) * 3.95, 0.15, '#f8d8a0', { f: 'metal', seg: 6 }); }
    s.cyl(-2, 19.4, 0, 0.9, 3.2, STEEL, { f: 'metal' }).cyl(-2, 22.4, 0, 1.25, 0.6, DARK, { f: 'metal' });
    s.pipe([[1.4, 15.4, 0], [3.4, 15.4, 0], [4.4, 14.8, 0], [4.4, 13, 0]], 0.6, COPPER, { f: 'metal' }).pipe([[-W / 2 + 0.4, 10, 1], [-W / 2 - 1.6, 10, 1], [-W / 2 - 1.9, 8, 1], [-W / 2 - 1.9, 3.4, 1], [-W / 2, 2.4, 1]], 0.7, COPPER, { f: 'metal' }).pipe([[-5.4, 15, 1], [-8, 15, 1], [-8.8, 13, 1], [-8.4, 5, 1], [-8.6, 0.6, 1]], 0.55, '#23252e', { f: 'rubber' });
    for (const y of [4.6, 7.8]) s.cyl(-W / 2 - 1.9, y, 1, 0.98, 0.5, GOLD, { f: 'gold', seg: 12 });
    // the brass horn on the right, the lever beside it
    s.cyl(4.4, 14, 0, 0.9, 2.6, STEEL, { f: 'metal' }).at(new THREE.LatheGeometry([[0.8, 0], [0.9, 1.4], [1.4, 3], [2.4, 4.2], [3.6, 4.9], [3.5, 5.1], [2.2, 4.4], [1.2, 3.1], [0.6, 1.4]].map(([r, h]) => new THREE.Vector2(r, h)), 24), 4.4, 16.4, 0, GOLD, { f: 'gold', rz: -0.95, rx: 0.35 });
    s.box(W / 2 + 0.6, 3, 1.6, 1.4, 3, 3, DARK, { f: 'metal' });
  });
  // the gears turning behind the glass
  [[-4.2, 11.2, 1.75, 12, GOLD, 1], [-1.75, 9.55, 1.35, 9, STEEL, -1.33], [-4.3, 8.55, 1.0, 7, COPPER, -1.7]].forEach(([x, y, r, teeth, c, speed]) => {
    const g = solid(p, (s) => s.gear(0, 0, 0, r, teeth, 0.36, c), x, y, F + 0.2);
    fx(p.place, (dt) => { g.rotation.z += dt * speed * 0.9; });
  });
  glass(p, new THREE.SphereGeometry(2.9, 24, 10, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.4), -3.2, 10.4, F + 0.3);
  // the lever swings, a lucky block rides out on the belt
  const lever = solid(p, (s) => s.rod([0, 0, 0], [0, 4, 0], 0.26, STEEL, { f: 'metal' }).ball(0, 4.4, 0, 0.85, '#ff2a2a', { f: 'plastic' }), W / 2 + 1.3, 4.6, 1.6);
  const block = solid(p, (s) => { s.box(0, -1.2, 0, 2.4, 2.4, 2.4, '#ffc21c', { r: 0.3 }); for (const [x, y] of [[-0.4, 0.55], [0, 0.75], [0.4, 0.55], [0.4, 0.2], [0, -0.1], [0, -0.65]]) for (const z of [-1, 1]) s.box(x, y - 0.18, z * 1.22, 0.42, 0.36, 0.14, WHITE, { r: 0.04 }); }, 0, 3.5, F);
  const from = [p.wx(0, F), p.wz(0, F)], to = [p.wx(0, F + 5.8), p.wz(0, F + 5.8)];
  const face = canvas(320, 232), tex = canvasTexture(face), g = face.getContext('2d');
  sheet(p, 5, 3.6, tex, 3.4, 10.6, F + 0.46);
  let shown = -1;
  fx(p.place, (dt, t) => {
    lever.rotation.z = -0.35 + Math.sin(t * 1.6) * 0.4;
    const k = (t * 0.22) % 1, q = Math.min(1, k / 0.8);
    block.position.x = from[0] + (to[0] - from[0]) * q; block.position.z = from[1] + (to[1] - from[1]) * q;
    block.scale.setScalar(p.k * Math.min(1, k * 9 + 0.01, (1 - k) * 9 + 0.01));
    const pct = Math.floor(k * 20) * 5;
    if (pct === shown) return;
    shown = pct;
    g.fillStyle = '#06283c'; g.fillRect(0, 0, 320, 232); g.fillStyle = 'rgba(80,220,255,0.12)'; for (let y = 0; y < 232; y += 8) g.fillRect(0, y, 320, 3);
    words(g, 'CRAFT', 160, 66, 72, '#5ff0ff'); g.fillStyle = '#0c4660'; g.fillRect(24, 124, 272, 34); g.fillStyle = '#4dff7a'; g.fillRect(28, 128, 264 * (pct / 100), 26); words(g, `${pct}%`, 160, 194, 46, '#ffffff');
    tex.needsUpdate = true;
  });
  smoke(p, -2, 23.4, 0);
  p.solid(-W / 2 - 2.4, W / 2 + 2.2, -6.3, F + 1.4);
  p.solid(-2.9, 2.9, F, F + 6.7);
  p.label([line('Craft Machine', 90, '#3ac0ff'), line('Craft Characters!', 56, '#ffffff')], 5, 32);
}

export function fuseMachine(p) {
  const B = '#1f5ec8', W = 15, F = 5.4;
  solid(p, (s) => {
    s.box(0, 0, 0, W + 2.6, 1.2, 13, DARK, { f: 'metal' }); hazard(s, 0, 0.15, 6.5, W + 1.8, 0.9, 0.3);
    s.box(0, 1.2, 0, W, 11.4, F * 2, B, { r: 1 }).box(0, 12.4, 0, W + 1, 1, F * 2 + 1, STEEL, { f: 'metal', r: 0.4 });
    for (const x of [-1, 1]) { s.box(x * (W / 2 - 0.9), 1.4, F, 1.7, 10.8, 0.9, STEEL, { f: 'metal' }); for (let i = 0; i < 6; i++) s.ball(x * (W / 2 - 0.9), 2.3 + i * 1.8, F + 0.48, 0.28, GOLD, { f: 'gold', seg: 8 }); }
    // the shutter: round slats in a steel frame, a handle, a warning light over it
    s.box(0, 1.4, F - 0.1, W - 3.6, 10, 0.6, '#14161e', { f: 'matte' });
    for (let i = 0; i < 11; i++) s.rod([-(W - 4.4) / 2, 2 + i * 0.86, F + 0.4], [(W - 4.4) / 2, 2 + i * 0.86, F + 0.4], 0.46, i % 2 ? '#8a8ea2' : '#b8bccc', { f: 'metal', seg: 10 });
    s.pipe([[-1.6, 2.6, F + 0.8], [-1.6, 2.6, F + 1.4], [1.6, 2.6, F + 1.4], [1.6, 2.6, F + 0.8]], 0.2, GOLD, { f: 'gold', tension: 0.1 }).box(0, 11.3, F + 0.4, 6, 1, 0.8, INK).ball(-2, 11.8, F + 0.8, 0.4, '#ff3a3a', { f: 'glow' }).ball(0, 11.8, F + 0.8, 0.4, '#ffd23a', { f: 'glow' }).ball(2, 11.8, F + 0.8, 0.4, '#3aff5a', { f: 'glow' });
    // the three tanks' feet, liquid and caps, joined by pipes
    [[-4.6, '#ff4ad8'], [0, '#8a5aff'], [4.6, '#2adcff']].forEach(([x, c]) => {
      s.lathe(x, 13.3, 0.6, [[2.3, 0], [2.3, 0.5], [1.9, 0.9], [1.9, 1.3]], STEEL, { f: 'metal', seg: 24 }).cyl(x, 14.4, 0.6, 1.5, 4, c, { f: 'glow', seg: 20 }).ball(x, 18.4, 0.6, 1.5, c, { f: 'glow', sy: 0.2 });
      s.lathe(x, 20, 0.6, [[1.95, 0], [1.95, 0.5], [1.5, 1.1], [0.5, 1.5], [0.5, 2.1], [0, 2.1]], STEEL, { f: 'metal', seg: 24 });
      for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; s.rod([x + Math.cos(a) * 1.95, 14, 0.6 + Math.sin(a) * 1.95], [x + Math.cos(a) * 1.95, 20.3, 0.6 + Math.sin(a) * 1.95], 0.14, GOLD, { f: 'gold', seg: 6 }); }
    });
    s.pipe([[-4.6, 21.8, 0.6], [-4.2, 23.2, 0.6], [-0.6, 23.2, 0.6], [0, 21.8, 0.6]], 0.36, COPPER, { f: 'metal' }).pipe([[4.6, 21.8, 0.6], [4.2, 23.2, 0.6], [0.6, 23.2, 0.6], [0, 21.8, 0.6]], 0.36, COPPER, { f: 'metal' });
    // two tesla coils at the back
    for (const x of [-5.8, 5.8]) { s.cyl(x, 13.3, -3.6, 0.9, 6.4, '#c8703a', { f: 'metal', r2: 0.6 }); for (let i = 0; i < 7; i++) s.ring(x, 14 + i * 0.85, -3.6, 0.95 - i * 0.04, 0.12, COPPER, { f: 'metal', rx: Math.PI / 2, seg: 16 }); s.ring(x, 19.9, -3.6, 1.3, 0.5, STEEL, { f: 'metal', rx: Math.PI / 2 }).ball(x, 20.7, -3.6, 0.8, STEEL, { f: 'metal' }); }
    // the control desk on its left
    const X = -W / 2 - 3.8;
    s.box(X, 0, 1.4, 6, 5.2, 6.4, B, { r: 0.7 }).box(X, 5.6, 2.2, 5.8, 0.6, 5.2, STEEL, { f: 'metal', rx: 0.3 }).box(X, 5, -0.6, 6, 5.6, 2.6, B, { r: 0.6 });
    gauge(s, X - 1.6, 8.9, 0.7, 1); gauge(s, X + 1.6, 8.9, 0.7, 1, '#2a8aff');
    ['#ff2a2a', '#ff8a1c', '#ffe02a', '#3ae04a', '#2adcff'].forEach((c, i) => s.cyl(X - 2 + i, 6.15, 2.2, 0.38, 0.4, c, { f: 'glow', rx: 0.3, seg: 12 }).rod([X - 2 + i, 5.7, 3.7], [X - 2 + i, 6.5, 3.6 - (i % 2) * 0.5], 0.1, WHITE, { f: 'metal', seg: 6 }).ball(X - 2 + i, 6.55, 3.6 - (i % 2) * 0.5, 0.22, INK, { seg: 8 }));
    s.pipe([[X + 2.8, 2, 0], [X + 4, 1.6, 0], [X + 4.6, 3, 0]], 0.5, INK, { f: 'rubber' });
    for (const [x, h] of [[-1.8, 3.4], [1.8, 5]]) s.rod([X + x, 10.4, -0.6], [X + x, 10.4 + h, -0.6], 0.14, STEEL, { f: 'metal', seg: 6 }).ball(X + x, 10.6 + h, -0.6, 0.5, '#ff3a3a', { f: 'glow', seg: 10 });
  });
  const tube = new THREE.CylinderGeometry(1.8, 1.8, 5.6, 24, 1, true);
  for (const x of [-4.6, 0, 4.6]) glass(p, tube, x, 17.3, 0.6);
  // bubbles rising in the tanks
  const geo = new THREE.SphereGeometry(0.26, 8, 6), mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75 });
  const bubbles = Array.from({ length: 12 }, (_, i) => p.add(new THREE.Mesh(geo, mat), -4.6 + (i % 3) * 4.6 + Math.sin(i * 2.7) * 0.9, 14.6, 2 + Math.cos(i * 4) * 0.2));
  const y0 = bubbles[0].position.y;
  fx(p.place, (dt, t) => bubbles.forEach((b, i) => { b.position.y = y0 + ((t * (0.25 + (i % 4) * 0.06) + i * 0.37) % 1) * 3.8 * p.k; }));
  lightning(p, '#9af4ff', 14, 3, 5, 21, 5, 0, -3.6);
  p.solid(-W / 2 - 7, W / 2 + 1.3, -6.5, 6.7);
  p.label([line('Fuse Machine', 90, '#4a9aff'), line('0/3', 60, '#ffffff')], 5, 28.6);
}

// an arcade cabinet, flames up its sides
export function adminMachine(p) {
  const N = '#18206a', W = 12;
  // the side's outline: [towards the front, up]
  const SIDE = [[-4.6, 0], [4.6, 0], [4.6, 7.6], [6.2, 8.8], [6, 10], [2.2, 11], [0.6, 18.4], [3.6, 19.4], [3.6, 23.6], [2.6, 24.4], [-3.4, 24.4], [-4.6, 22.6]];
  solid(p, (s) => {
    for (const x of [-1, 1]) {
      s.plate(SIDE.map(([a, b]) => [-a, b]), 0.9, x * (W / 2) - 0.45, 0, 0, '#0e1340', { ry: Math.PI / 2 });
      s.pipe([...SIDE, SIDE[0]].map(([z, y]) => [x * (W / 2 + 0.05), y, z]), 0.24, '#ff8a1c', { f: 'glow', tension: 0.02, steps: 110, seg: 6 });
      // flames, one inside another
      const flame = (k) => [[-3.2, 0], [3.4, 0], [3.1, 3], [2.2, 2.2], [1.7, 5], [0.7, 3.2], [-0.4, 7.4], [-1.2, 3.8], [-2.3, 5.6], [-2.7, 2.4]].map(([a, b]) => [-a * k, b * k]);
      [[1, '#ff3a14'], [0.7, '#ff8a1c'], [0.4, '#ffe03a']].forEach(([k, c], i) => s.plate(flame(k), 0.14, x * (W / 2 + 0.5 + i * 0.12), 0.5, 0, c, { ry: x * Math.PI / 2, bevel: 0.03, f: 'glow' }));
    }
    s.box(0, 0.4, 0, W - 0.8, 7.6, 8.6, N, { r: 0.3 }).box(0, 0, 0, W + 0.6, 0.6, 9.8, DARK, { f: 'metal' }).box(0, 8, -1.6, W - 0.8, 16, 5, N, { r: 0.3 });
    s.box(0, 8.1, 3.4, W - 0.8, 1.2, 5.4, '#262e86', { rx: 0.27, r: 0.3 }).box(0, 18.9, 0.6, W - 0.8, 5, 5.6, N, { r: 0.4 });
    s.box(0, 10.6, 1.1, W - 1.2, 8, 0.7, '#0a0c18', { rx: -0.2, r: 0.3 });   // (the screen's dark frame)
    // the stick, the buttons
    s.cyl(-3.2, 9.3, 3.3, 0.9, 0.25, INK, { rx: 0.27 }).rod([-3.2, 9.3, 3.3], [-3.1, 11.2, 3.7], 0.2, STEEL, { f: 'metal' }).ball(-3.1, 11.5, 3.75, 0.75, '#ff2424', { f: 'plastic' });
    [['#ffe02a', 0.4, 0], ['#3ae04a', 2, 0], ['#2f9aff', 3.6, 0], ['#ff4ad8', 0.4, 1.5], ['#ff8a1c', 2, 1.5], ['#ffffff', 3.6, 1.5]].forEach(([c, x, z]) => s.cyl(x, 9.5 - z * 0.27, 2.6 + z, 0.62, 0.25, INK, { rx: 0.27 }).cyl(x, 9.7 - z * 0.27, 2.65 + z, 0.46, 0.35, c, { rx: 0.27, f: 'glow' }));
    // the coin door
    s.box(0, 1.4, 4.2, 6, 5.4, 0.5, STEEL, { f: 'metal', r: 0.2 }).bolts(0, 4.1, 4.7, 5.2, 4.6, GOLD);
    for (const x of [-1.3, 1.3]) s.box(x, 4, 4.6, 1.6, 2, 0.4, INK).box(x, 4.4, 4.8, 0.24, 1.2, 0.2, '#ff5a2a', { f: 'glow' });
    s.box(0, 1.9, 4.6, 3.4, 1.3, 0.4, INK);
  });
  const marquee = canvasTexture(canvas(512, 190, (g, w, h) => { const b = g.createLinearGradient(0, 0, 0, h); b.addColorStop(0, '#3a1a8a'); b.addColorStop(1, '#0a0c36'); g.fillStyle = b; g.fillRect(0, 0, w, h); words(g, 'ADMIN', w / 2, h / 2 + 4, 124, { gradient: [[0, '#ffe85a'], [1, '#ff7a1a']] }); }));
  sheet(p, W - 1.6, 4, marquee, 0, 21.4, 3.44);
  const shot = canvas(256, 192), tex = canvasTexture(shot), g = shot.getContext('2d');
  sheet(p, W - 2.6, 6.6, tex, 0, 14.55, 1.52).rotation.x = -0.2;
  let wait = 0;
  const draw = () => {   // ones and zeros raining down a bright screen
    g.fillStyle = '#0a3a5c'; g.fillRect(0, 0, 256, 192); g.fillStyle = '#5ff0ff'; g.fillRect(14, 12, 228, 8);
    g.font = 'bold 26px monospace';
    for (let i = 0; i < 34; i++) { g.fillStyle = i % 5 ? '#4ae8ff' : '#ffffff'; g.fillText(Math.random() < 0.5 ? '1' : '0', 12 + Math.floor(Math.random() * 11) * 21, 48 + Math.floor(Math.random() * 6) * 26); }
    tex.needsUpdate = true;
  };
  draw();
  fx(p.place, (dt) => { if ((wait -= dt) < 0) { wait = 0.35; draw(); } });
  p.solid(-W / 2 - 1, W / 2 + 1, -5, 6);
  p.label([line('Admin Machine', 90, '#ffb43a')], 3.4, 28);
}

// the sun: a wheel of the seven daily rewards in a golden rim with rays, sunglasses on, standing on a beach
export function sunWheel(p) {
  const Y = 16.5, R = 7.6;
  const face = canvasTexture(canvas(768, 768, (g, w) => {
    const n = DAILY.length, c = w / 2, ICON = { cash: '💵', egg: '🎁', jump: '👟', boost: '🍀', tramp: '⚡', hero: '⭐' };
    g.translate(c, c);
    DAILY.forEach((d, i) => {
      const a = (i / n) * TAU - Math.PI / 2, b = ((i + 1) / n) * TAU - Math.PI / 2;
      g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, c, a, b); g.closePath(); g.fillStyle = i % 2 ? '#ff9a1c' : '#ffcb3a'; g.fill(); g.strokeStyle = '#7a4a00'; g.lineWidth = 7; g.stroke();
      g.save(); g.rotate((a + b) / 2 + Math.PI / 2);
      const label = d.hero ? 'HERO' : { cash: `$${formatNumber(d.add || 0)}`, egg: 'BLOCK', jump: `+${d.add} JUMP`, boost: '2x CASH', tramp: 'JUMP XP', hero: d.rank }[d.kind];
      words(g, label, 0, -c * 0.8, 46, '#ffffff');
      g.font = '110px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText(d.hero ? '⭐' : ICON[d.kind], 0, -c * 0.52);
      g.restore();
    });
  }));
  solid(p, (s) => {
    // an A-frame of steel holding the axle, the sand and what lies on it
    for (const x of [-1, 1]) s.rod([x * 6.4, 1, -2.6], [x * 0.6, Y, -2.2], 0.75, WHITE, { f: 'paint', seg: 14 }).ball(x * 6.4, 1.6, -2.6, 1.2, GOLD, { f: 'gold' });
    s.rod([-3.6, 8, -2.4], [3.6, 8, -2.4], 0.45, WHITE).rod([0, Y, -2.6], [0, Y, 1.4], 0.9, STEEL, { f: 'metal' });
    s.ball(0, 0, 0, 1, '#f2dca0', { f: 'stone', sx: 11.5, sy: 1.7, sz: 6, seg: 28 }).ball(-4, 0.4, 1, 1, '#f8e8b8', { f: 'stone', sx: 5, sy: 2, sz: 3.6 });
    for (const [x, z, h] of [[-11, -1.5, 13], [11.2, -2, 11]]) {   // two palms
      const lean = Math.sign(x) * 1.6, top = [x + lean, h, z];
      for (let i = 0; i < 8; i++) { const q = i / 8; s.cyl(x + lean * q * q, q * h, z, 0.75 - q * 0.2, h / 8 + 0.15, i % 2 ? '#a5753f' : '#8e6334', { r2: 0.9 - q * 0.2, f: 'wood', seg: 10 }); }
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, c = Math.cos(a), d = Math.sin(a); s.pipe([top, [top[0] + c * 2, h + 1, z + d * 2], [top[0] + c * 4, h - 0.2, z + d * 4], [top[0] + c * 5, h - 2, z + d * 5]], 0.34, i % 2 ? '#2fa83a' : '#48c44c', { f: 'matte', steps: 8, seg: 5 }).at(new THREE.SphereGeometry(1, 10, 6), top[0] + c * 2.8, h + 0.4, z + d * 2.8, i % 2 ? '#38b444' : '#54d058', { f: 'matte', sx: 2.6, sy: 0.16, sz: 0.85, ry: -a, rz: -0.32 }); }
      for (let i = 0; i < 3; i++) s.ball(top[0] + Math.cos(i * 2.1) * 0.8, h - 0.6, z + Math.sin(i * 2.1) * 0.8, 0.55, '#6b4a25', { f: 'wood', seg: 10 });
    }
    // a towel, a starfish, a bucket
    s.box(4.4, 1.3, 3, 4, 0.2, 2.4, '#f0302a', { ry: 0.3, rx: 0.3, rz: -0.2, f: 'matte' }).box(4.4, 1.36, 3, 1.2, 0.2, 2.42, WHITE, { ry: 0.3, rx: 0.3, rz: -0.2, f: 'matte' });
    s.cyl(-6.6, 1, 3.2, 0.8, 1.7, '#2f8aff', { r2: 1.1, f: 'plastic' }).ring(-6.6, 2.7, 3.2, 1.1, 0.12, WHITE, { rx: Math.PI / 2 }).ball(-6.6, 2.7, 3.2, 0.95, '#f2dca0', { f: 'stone', sy: 0.6 });
    for (let i = 0; i < 5; i++) s.ball(-1 + Math.cos((i / 5) * TAU) * 0.6, 1.8, 4.2 + Math.sin((i / 5) * TAU) * 0.6, 0.6, '#ff7a3a', { f: 'matte', sy: 0.4, sx: 1.1, sz: 0.5, ry: -(i / 5) * TAU, seg: 8 });
  });
  const wheel = p.add(new THREE.Group(), 0, Y, 1.4);
  wheel.add(new THREE.Mesh(new THREE.CircleGeometry(R, 56), new THREE.MeshBasicMaterial({ map: face })));
  // (the rim's pegs and hub turn with the wheel; the rim and the glasses stand still)
  const part = (build, x, y, z) => solid(p, build, x, y, z);
  const pegs = part((s) => { for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + Math.PI / 2; s.disc(Math.cos(a) * (R - 0.5), Math.sin(a) * (R - 0.5), 0, 0.3, 0.9, WHITE, { f: 'metal', seg: 10 }); } s.disc(0, 0, 0, 1.5, 0.6, GOLD, { f: 'gold' }).ball(0, 0, 0.6, 1, '#ff7a1c', { f: 'plastic', sz: 0.6 }); }, 0, Y, 1.4);
  part((s) => {
    s.disc(0, 0, -1.2, R + 0.4, 1, '#ffb01c').ring(0, 0, 0.3, R + 0.7, 0.95, '#ffd21c', { f: 'paint', seg: 56 });
    for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; s.ball(Math.cos(a) * (R + 0.7), Math.sin(a) * (R + 0.7), 1.2, 0.34, i % 2 ? '#fff6c0' : '#ff5a3a', { f: 'glow', seg: 8 }); }
    s.plate([[0, -2.2], [0.8, 0], [-0.8, 0]], 0.7, 0, R + 0.9, 1.3, '#ff2a2a');   // the pointer
    // the sunglasses over the rim's top
    for (const x of [-1, 1]) s.ball(x * 2.6, R + 1.6, 2.2, 2, '#0e0e16', { sy: 0.72, sz: 0.3, f: 'paint' }).ring(x * 2.6, R + 1.6, 2.2, 2, 0.24, INK, { sy: 0.72 }).ball(x * 2.6 - 0.7, R + 2.1, 2.75, 0.42, WHITE, { f: 'glow', sy: 0.5, rz: 0.5, sz: 0.3, seg: 8 }).rod([x * 4.5, R + 2, 2.1], [x * 5.2, R + 0.6, 0], 0.24, INK);
    s.rod([-0.8, R + 1.9, 2.3], [0.8, R + 1.9, 2.3], 0.26, INK);
  }, 0, Y, 0.6);
  const spin = part((s) => { for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, l = i % 2 ? 2.6 : 4, r = R + 1.7 + l / 2; s.at(new THREE.ConeGeometry(0.95, l, 10), Math.cos(a) * r, Math.sin(a) * r, 0, i % 2 ? '#ffc21c' : '#ffe43a', { rz: a - Math.PI / 2, f: 'plastic' }); } }, 0, Y, -0.6);
  fx(p.place, (dt, t) => { wheel.rotation.z -= dt * 0.5; pegs.rotation.z = wheel.rotation.z; spin.rotation.z += dt * 0.25; spin.scale.setScalar(p.k * (1 + Math.sin(t * 3) * 0.03)); });
  // beach balls: two lying, three hopping
  const ball = canvasTexture(canvas(256, 64, (g) => ['#ff3a3a', '#ffffff', '#2f8aff', '#ffe02a', '#ff5ad8', '#3ad84a'].forEach((c, i) => { g.fillStyle = c; g.fillRect((i * 256) / 6, 0, 43, 64); })));
  const mat = new THREE.MeshStandardMaterial({ map: ball, roughness: 0.3 }), put = (r, x, y, z) => { const b = p.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), mat), x, y, z); b.castShadow = true; return b; };
  put(1.7, -4, 3.6, 2.4); put(1.2, 7.6, 2, 2.8);
  const loose = [0, 1, 2].map((i) => { const b = put(1, i * 10 - 10, 5, 4); return { b, y: b.position.y, i }; });
  fx(p.place, (dt, t) => { for (const { b, y, i } of loose) { b.position.y = y + Math.abs(Math.sin(t * 1.3 + i * 1.1)) * 8 * p.k; b.rotation.x += dt * 2; } });
  p.solid(-10.4, 10.4, -4.6, 5);
}

export function craftPad(p) {
  const ring = canvasTexture(canvas(512, 512, (g, w) => { const c = w / 2; g.strokeStyle = '#5ff4ff'; g.lineWidth = 9; for (const r of [236, 150]) { g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); } for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; g.beginPath(); g.moveTo(c + Math.cos(a) * 196, c + Math.sin(a) * 196); g.lineTo(c + Math.cos(a) * 224, c + Math.sin(a) * 224); g.stroke(); } }));
  solid(p, (s) => {
    s.cyl(0, 0, 0, 6.4, 0.35, DARK, { f: 'metal', r2: 6, seg: 40 }).cyl(0, 0.3, 0, 5.4, 0.2, '#0e5a78', { f: 'metal', seg: 40 }).ring(0, 0.42, 0, 5.6, 0.2, '#4af0ff', { f: 'glow', rx: Math.PI / 2, seg: 48 });
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * TAU; s.box(Math.cos(a) * 6, 0, Math.sin(a) * 6, 1.8, 0.7, 1.5, STEEL, { f: 'metal', ry: -a }).ball(Math.cos(a) * 6, 0.72, Math.sin(a) * 6, 0.28, GOLD, { f: 'gold', seg: 8 }); }
  });
  const turn = decal(p, 9.6, 9.6, ring, 0, 0.56, 0);
  decal(p, 7, 4.9, canvasTexture(canvas(512, 360, (g, w) => { words(g, 'CRAFT', w / 2, 112, 128, '#ffffff'); words(g, 'PAD', w / 2, 248, 128, '#ffffff'); })), 0, 0.6, 0);
  fx(p.place, (dt) => { turn.rotation.y += dt * 0.4; });
}
