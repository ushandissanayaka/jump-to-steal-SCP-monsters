// What the baddies of stages 3 to 10 are made with (see BaddieSquad.js): tapering tubes (locks of hair, tails,
// horns), painted cloth, glowing pieces, wings, the parts every one of them has (a head with hair, a fitted
// top, arms, legs) and how a weapon is put in a hand. Everything is round its bone, as in AnimeBaddie.js.

import * as THREE from 'three';
import { Sculpt, shade } from './AnimeBody.js';
import { faceTexture, manFace, painted } from './AnimeBaddie.js';
import { canvasTexture } from '../util/canvasText.js';

export { Sculpt, shade, painted };
const V = (p) => new THREE.Vector3(...p);

// ---------------------------------------------------------------- shapes
// a tube through the points, r0 thick at its start and r1 at its end (belly: thicker in the middle)
export function tube(k, pts, r0, r1, color, { tip = color, belly = 0, seg = 14, sides = 7 } = {}) {
  if (k.lite) { seg = Math.max(5, Math.round(seg * 0.55)); sides = sides > 9 ? 10 : 5; }
  const curve = new THREE.CatmullRomCurve3(pts.map(V)), g = new THREE.TubeGeometry(curve, seg, 1, sides), p = g.getAttribute('position');
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, c = curve.getPointAt(t), r = r0 + (r1 - r0) * t + belly * Math.sin(Math.PI * t);
    for (let j = 0; j <= sides; j++) {
      const n = i * (sides + 1) + j;
      p.setXYZ(n, c.x + (p.getX(n) - c.x) * r, c.y + (p.getY(n) - c.y) * r, c.z + (p.getZ(n) - c.z) * r);
    }
  }
  g.computeVertexNormals();
  k.put(g, color);
  if (tip !== color) {
    const last = k.parts.plain.at(-1), uv = last.getAttribute('uv'), col = last.getAttribute('color'), a = new THREE.Color(color), b = new THREE.Color(tip), c = new THREE.Color();
    for (let i = 0; i < uv.count; i++) { c.lerpColors(a, b, THREE.MathUtils.smoothstep(uv.getX(i), 0.35, 0.95)); col.setXYZ(i, c.r, c.g, c.b); }
  }
  return k;
}
export const ball = (k, x, y, z, r, color, sy = 1) => k.put(new THREE.SphereGeometry(r, k.lite ? 8 : 12, k.lite ? 6 : 9).scale(1, sy, 1).translate(x, y, z), color);
export const ring = (k, x, y, z, r, t, color, { rx = Math.PI / 2, ry = 0, arc = Math.PI * 2, rz = 0 } = {}) => k.put(new THREE.TorusGeometry(r, t, k.lite ? 5 : 8, k.lite ? 14 : 26, arc).rotateZ(rz).rotateX(rx).rotateY(ry).translate(x, y, z), color);
export const gem = (k, x, y, z, w, h, color) => k.put(new THREE.OctahedronGeometry(1, 0).scale(w, h, w * 0.7).translate(x, y, z), color);
// a flat blade from an outline [[x, y] or [cx, cy, x, y] ...], d thick, sharpened at its edge by the bevel
export function plate(k, pts, d, color, { z = 0, bevel = 0.05 } = {}) {
  const s = new THREE.Shape();
  pts.forEach((p, i) => { if (!i) s.moveTo(p[0], p[1]); else if (p.length === 4) s.quadraticCurveTo(...p); else s.lineTo(p[0], p[1]); });
  return k.put(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: k.lite ? 5 : 10 }).translate(0, 0, z - d / 2), color);
}
// pieces that shine by themselves: draw(k) shapes them
export function glowing(color, draw, power = 0.6) {
  const k = new Sculpt();
  draw(k);
  const g = k.done(), m = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: color, emissiveIntensity: power });
  g.traverse((o) => { if (o.isMesh) { o.material = m; o.castShadow = false; } });
  return g;
}
export function build(draw, ...more) { const k = new Sculpt(); draw(k); const g = k.done(); for (const m of more) if (m) g.add(m); return g; }

// ---------------------------------------------------------------- painted cloth
// from top to bottom colour, with layers [kind, colour, height, how many] standing on its hem and a line above it
export function print(top, bottom, layers = [], draw = null) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d'), bg = g.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, top); bg.addColorStop(1, bottom);
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
  draw?.(g);
  layers.forEach(([kind, color, h, n], li) => {
    const w = 256 / n;
    g.fillStyle = color; g.beginPath(); g.moveTo(0, 256);
    for (let i = 0; i < n; i++) {
      const x = i * w, t = h * (0.72 + 0.28 * Math.abs(Math.sin(i * 2.3 + li * 1.7))), y = 256;
      if (kind === 'flame') { g.bezierCurveTo(x + w * 0.05, y - t * 0.45, x + w * 0.62, y - t * 0.5, x + w * 0.42, y - t); g.bezierCurveTo(x + w * 0.95, y - t * 0.72, x + w * 0.98, y - t * 0.35, x + w, y - h * 0.25); }
      else if (kind === 'wave') { g.bezierCurveTo(x + w * 0.1, y - h * 0.9, x + w * 0.7, y - h * 1.1, x + w * 0.86, y - h * 0.62); g.bezierCurveTo(x + w * 0.66, y - h * 0.74, x + w * 0.62, y - h * 0.4, x + w, y - h * 0.36); }
      else if (kind === 'leaf') { g.lineTo(x, y - h * 0.3); g.quadraticCurveTo(x, y - t * 0.75, x + w / 2, y - t); g.quadraticCurveTo(x + w, y - t * 0.75, x + w, y - h * 0.3); }
      else if (kind === 'band') g.lineTo(x + w, y - h);
      else { g.lineTo(x, y - h * 0.2); g.lineTo(x + w / 2, y - t); g.lineTo(x + w, y - h * 0.2); }   // 'spike'
      if (kind === 'band' && !i) { g.lineTo(0, y - h); g.lineTo(256, y - h); break; }
    }
    g.lineTo(256, 256); g.closePath(); g.fill();
  });
  return new THREE.MeshLambertMaterial({ map: canvasTexture(c) });
}
export const PATTERN = {
  scales: (color) => (g) => { g.strokeStyle = color; g.lineWidth = 4; for (let r = 0; r < 9; r++) for (let i = -1; i < 8; i++) { g.beginPath(); g.arc(i * 36 + (r % 2) * 18 + 18, r * 26, 18, 0, Math.PI); g.stroke(); } },
  snow: (color) => (g) => {
    g.strokeStyle = color; g.lineWidth = 4; g.lineCap = 'round';
    for (const [x, y, r] of [[60, 60, 26], [180, 40, 18], [130, 130, 30], [216, 150, 20], [36, 160, 17]]) for (let a = 0; a < 6; a++) {
      const c = Math.cos(a * Math.PI / 3), s = Math.sin(a * Math.PI / 3), q = r * 0.6, b = r * 0.3;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + c * r, y + s * r); g.moveTo(x + c * q - s * b, y + s * q + c * b); g.lineTo(x + c * q * 0.6, y + s * q * 0.6); g.lineTo(x + c * q + s * b, y + s * q - c * b); g.stroke();
    }
  },
  swirls: (color) => (g) => { g.strokeStyle = color; g.lineWidth = 5; g.lineCap = 'round'; for (const [x, y, r] of [[60, 60, 24], [176, 46, 30], [116, 120, 20], [210, 130, 22]]) { g.beginPath(); g.arc(x, y, r, 0.4, 5); g.arc(x + r * 0.28, y, r * 0.5, 5, 1.5, true); g.stroke(); } },
  cracks: (color) => (g) => { g.strokeStyle = color; g.lineWidth = 5; g.lineJoin = 'round'; for (const l of [[20, 0, 60, 50, 44, 90, 90, 140], [60, 50, 110, 60], [160, 10, 140, 60, 190, 100, 170, 160], [190, 100, 240, 96], [44, 90, 10, 120]]) { g.beginPath(); for (let i = 0; i < l.length; i += 2) g.lineTo(l[i], l[i + 1]); g.stroke(); } },
  stripes: (color) => (g) => { g.fillStyle = color; for (let i = 0; i < 4; i++) g.fillRect(0, i * 64, 256, 32); },
};

// ---------------------------------------------------------------- her head
// (L.fringe: the fringe's own tips) fringe: 'swept' | 'blunt' | 'parted' | 'messy'; extra(k): the rest of the hair and what she wears on it
export function head(L, fringe, extra, ...more) {
  const k = new Sculpt(), [h, dk, tip] = L.hair;
  k.box(0, 0.7, 0, 1.52, 1.46, 1.48, L.skin, { r: 0.26, foot: 0.86 });
  k.box(0, -0.12, -0.04, 0.68, 0.5, 0.68, shade(L.skin, 0.93), { r: 0.2 });
  k.box(0, 1.22, -0.1, 1.78, 0.78, 1.72, h, { r: 0.36 }).box(0, 0.6, -0.62, 1.74, 1.44, 0.62, h, { r: 0.24 });
  for (const s of [-1, 1]) k.box(s * 0.82, 0.74, -0.24, 0.26, 1.2, 1.08, s > 0 ? h : dk, { r: 0.12 });
  const lock = (x, lean, len, r, i, z = 0.3) => k.spike([x, 1.46, 0.6 - Math.abs(x) * 0.06], [lean, -1, z], len, r, i % 2 ? dk : h, { tip: L.fringe || tip, bend: -0.05 });
  if (fringe === 'swept') [[0.7, 0.24, 1.05, 0.24], [0.5, 0.36, 0.78, 0.25], [0.32, -0.2, 0.64, 0.25], [0.14, -0.46, 0.76, 0.28], [-0.08, -0.52, 0.88, 0.29], [-0.32, -0.4, 1.0, 0.29], [-0.6, -0.14, 1.2, 0.26]].forEach((a, i) => lock(...a, i));
  if (fringe === 'parted') for (const s of [-1, 1]) [[0.06, 0.5, 0.74, 0.25], [0.26, 0.5, 0.86, 0.27], [0.48, 0.34, 1.04, 0.27], [0.68, 0.14, 1.3, 0.24]].forEach(([x, l, n, r], i) => lock(s * x, s * l, n, r, i));
  if (fringe === 'blunt') for (let i = 0; i < 8; i++) k.box(-0.67 + i * 0.191, 1.16 - (i % 2) * 0.02, 0.77 - Math.abs(i - 3.5) * 0.012, 0.21, 0.58, 0.17, i % 2 ? dk : h, { r: 0.07, rx: -0.06 });
  if (fringe === 'messy') [[0.66, 0.4, 1.0, 0.26], [0.46, 0.1, 0.66, 0.26], [0.26, 0.34, 0.74, 0.26], [0.06, -0.2, 0.78, 0.27], [-0.16, 0.2, 0.62, 0.26], [-0.36, -0.34, 0.86, 0.27], [-0.6, -0.3, 1.1, 0.26]].forEach((a, i) => lock(...a, i));
  extra?.(k, h, dk, tip);
  const g = k.done();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 1.34), new THREE.MeshLambertMaterial({ map: L.male ? manFace(L) : faceTexture(L), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
  face.position.set(0, 0.68, 0.752);
  g.add(face);
  for (const m of more) if (m) g.add(m);
  return g;
}
// long hair down her back: n locks, len long, waving by wave, fanning out by fan
export function backHair(k, [h, dk, tip], { n = 7, len = 4, wave = 0.12, fan = 0.5, r = 0.3, y = 0.95 } = {}) {
  for (let row = 0; row < 2; row++) for (let i = 0; i < n; i++) {
    const u = i / (n - 1) - 0.5, x = u * 1.46, l = len * (1 - Math.abs(u) * 0.3) - row * 0.35, z = -0.72 - row * 0.16, w = wave * (i % 2 ? 1 : -1);
    tube(k, [[x, y - row * 0.3, z + 0.08], [x + u * fan * 0.4 + w, y - l * 0.33, z - 0.22], [x + u * fan * 0.9 - w, y - l * 0.66, z - 0.26], [x + u * fan * 1.5 + w * 0.8, y - l, z - 0.4]], r, 0.02, (i + row) % 2 ? h : dk, { tip, belly: 0.06 });
  }
}
// locks framing her face
export function sideLocks(k, [h, dk, tip], len = 2.2, wave = 0.08) {
  for (const s of [-1, 1]) {
    tube(k, [[s * 0.84, 1.15, 0.42], [s * (0.9 + wave), 1.15 - len * 0.35, 0.54], [s * (0.88 - wave), 1.15 - len * 0.7, 0.62], [s * (0.92 + wave), 1.15 - len, 0.66]], 0.19, 0.02, h, { tip, belly: 0.03 });
    tube(k, [[s * 0.92, 1.0, 0.1], [s * (1.0 + wave), 1.0 - len * 0.45, 0.14], [s * 1.02, 1.0 - len * 0.85, 0.2]], 0.2, 0.02, dk, { tip });
  }
}

// ---------------------------------------------------------------- her body
// a fitted top: main over the chest, under at the waist, edged in trim; bare: her shoulders show
export function top(k, L, { main, under, trim, bare = false, lace = true, collar = true }) {
  k.box(0, -0.2, 0, 2.3, 0.44, 0.98, bare ? L.skin : main, { r: 0.2 });
  k.cloth(0, -0.8, 0.02, 2.2, 0.96, 1.24, main, { r: 0.26, foot: 0.86 }).cloth(0, -0.84, 0.5, 1.72, 0.6, 0.44, main, { r: 0.2 });
  k.cloth(0, -1.52, 0, 1.74, 0.98, 1.08, under, { r: 0.2, foot: 1.06 });
  k.box(0, -1.16, 0.04, 1.92, 0.13, 1.2, trim, { r: 0.05 });
  if (bare) k.box(0, -0.4, 0.06, 2.24, 0.12, 1.27, trim, { r: 0.05 });
  if (lace) for (let i = 0; i < 3; i++) for (const s of [-1, 1]) k.box(0, -1.36 - i * 0.2, 0.56, 0.46, 0.045, 0.05, trim, { r: 0.02, rz: s * 0.42 });
  for (const s of [-1, 1]) k.box(s * 0.6, -1.54, 0.5, 0.07, 0.86, 0.12, trim, { r: 0.03, rz: s * 0.06 });
  if (collar) k.box(0, 0.06, -0.02, 1.0, 0.3, 0.96, under, { r: 0.12 }).box(0, 0.19, -0.02, 1.06, 0.07, 1.02, trim, { r: 0.03 });
  k.cloth(0, -2.04, 0, 2.04, 0.28, 1.3, shade(under, 0.7), { r: 0.1 });
}
export const armX = (s) => -s * 0.27;
// an arm: glove (its colour, or null: her bare hand), sleeve: the top's colour down to the elbow or null
export function arm(k, L, s, { glove = null, sleeve = null, cuff = null } = {}) {
  const x = armX(s);
  k.box(x, -0.36, 0, 0.84, 0.92, 0.9, sleeve || L.skin, { r: 0.3 }).box(x, -1.2, 0, 0.72, 1.4, 0.78, L.skin, { r: 0.24 });
  if (sleeve) k.cloth(x, -0.62, 0, 0.92, 0.94, 0.98, sleeve, { r: 0.24 });
  if (glove) k.box(x, -1.5, 0, 0.8, 0.86, 0.86, glove, { r: 0.18 });
  if (cuff) k.box(x, -1.1, 0, 0.9, 0.13, 0.96, cuff, { r: 0.05 });
  k.box(x, -2.02, 0.03, 0.64, 0.48, 0.7, glove || L.skin, { r: 0.16 });
  return x;
}
// a leg: stocking colour (or bare), a tall boot on a heel with its trim
export function leg(k, L, { stocking = null, boot, trim, tall = 0.8 }) {
  k.box(0, -0.5, 0, 0.94, 1.2, 1.02, stocking || L.skin, { r: 0.24 }).box(0, -1.2, 0, 0.88, 0.9, 0.98, stocking || L.skin, { r: 0.2 });
  const y = -1.94 + tall / 2;
  k.cloth(0, y, 0, 1.06, tall, 1.14, boot, { r: 0.16, foot: 0.94 }).box(0, y + tall / 2, 0, 1.13, 0.12, 1.21, trim, { r: 0.05 });
  k.box(0, -1.84, 0.2, 1.02, 0.32, 1.44, boot, { r: 0.14 }).box(0, -2.02, 0.3, 1.06, 0.12, 1.32, trim, { r: 0.04 }).box(0, -1.96, -0.38, 0.6, 0.26, 0.34, shade(boot, 0.6), { r: 0.06 });
}
// a pleated skirt round the hips, len long, over shorts
export function skirt(k, a, b, trim, { len = 0.85, n = 18, out = 0.12 } = {}) {
  k.box(0, -0.12, 0, 1.96, 0.5, 1.22, shade(a, 0.6), { r: 0.16 });
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, x = Math.sin(t) * (1.1 + out / 2), z = Math.cos(t) * (0.8 + out / 2);
    k.cloth(x, -len / 2, z, 0.48, len, 0.12, i % 2 ? a : b, { r: 0.04, ry: t }).box(x * 1.02, -len + 0.03, z * 1.02, 0.49, 0.09, 0.15, trim, { r: 0.03, ry: t });
  }
}

// ---------------------------------------------------------------- hung on her
// two long tails of cloth behind her hips (swaying)
export function coatTails(out, material, { w = 1.0, h = 1.8, flare = 1.3, rz = 0.13, x = 0.68 } = {}) {
  for (const s of [-1, 1]) {
    const t = new THREE.Group();
    t.userData.pivotZ = -0.64;
    t.add(painted(s * x, -h / 2, 0, w, h, 0.1, material, { flare, rz: s * rz }));
    out.push(['Spine1', 0, 2.04, 0, 'cape', t]);
  }
}
// a cape from her shoulders (swaying)
export function cape(out, material, lining, { w = 2.3, h = 3.5, flare = 1.4 } = {}) {
  const t = new THREE.Group();
  t.userData.pivotZ = -0.82;
  t.add(painted(0, -h / 2, 0, w, h, 0.09, material, { flare }), painted(0, -h / 2, 0.06, w * 0.96, h * 0.98, 0.04, lining, { flare }));
  out.push(['Spine2', 0, 4.02, 0, 'cape', t]);
}
// a feathered wing: three rows of long feathers fanning out from a bent arm
export function featherWing(k, s, a, b, tip, size = 1) {
  const at = (t) => [s * size * (0.45 + 2.5 * t), size * (-0.5 + 2.0 * Math.sin(t * 1.9)), -0.95 - t * 0.35];
  tube(k, [at(0), at(0.33), at(0.66), at(1)], 0.22 * size, 0.12, a, { sides: 6 });
  [[11, 3.3, 0.21, b, -0.06], [9, 2.2, 0.21, a, 0.05], [8, 1.2, 0.2, tip, 0.15]].forEach(([n, len, r, c, z], row) => {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), p = at(t), ang = -1.45 + t * 1.75, l = len * size * (0.62 + 0.5 * Math.sin(0.5 + t * 1.9));
      const g = new THREE.SphereGeometry(1, k.lite ? 4 : 6, k.lite ? 5 : 8).scale(r * size, l / 2, 0.055).translate(0, l / 2, 0).rotateZ(-s * (Math.PI / 2 - ang)).translate(p[0], p[1], p[2] + z);
      k.put(g, (i + row) % 2 ? c : shade(c, 0.93));
    }
  });
}
// a demon's wing: long bones with skin stretched between them
export function batWing(k, s, skin, bone, size = 1) {
  const S = size, root = [0.4, -0.7], elbow = [1.9, 1.5], tips = [[4.3, 2.5], [4.7, 0.1], [3.7, -2.0], [2.0, -2.9]];
  const sh = [[root[0], root[1]], [elbow[0], elbow[1]], tips[0], [3.9, 1.1, ...tips[1]], [3.7, -0.5, ...tips[2]], [2.7, -1.5, ...tips[3]], [1.5, -1.5, root[0], root[1] - 0.6]].map((p) => p.map((v, i) => (i % 2 ? v : s * v) * S));
  plate(k, sh, 0.05, skin, { z: -1.2, bevel: 0 });
  const P = ([x, y]) => [s * x * S, y * S, -1.2];
  tube(k, [[s * root[0], root[1], -0.7], P([1.2, 0.7]), P(elbow)], 0.22 * S, 0.16 * S, bone);
  for (const t of tips) tube(k, [P(elbow), P([(elbow[0] + t[0]) / 2 + 0.15, (elbow[1] + t[1]) / 2 + 0.18]), P(t)], 0.13 * S, 0.02, bone, { sides: 6 });
  k.spike(P(elbow), [s * 0.2, 1, 0.1], 0.9 * S, 0.17 * S, bone, { tip: skin, bend: 0 });
}
// a weapon (drawn along +y from its grip) in her hand: s -1 the right, 1 the left; at: moved from there, turned by rot
export function held(out, s, weapon, { at = [0, 0, 0], rot = [0, 0, 0] } = {}) {
  const g = new THREE.Group();
  weapon.position.set(armX(s) + at[0], -2.04 + at[1], 0.08 + at[2]); weapon.rotation.set(...rot);
  g.add(weapon);
  out.push([s > 0 ? 'ArmL1' : 'ArmR1', s * 1.705, 4.09, 0, '', g]);
}
// every bone's piece, in the order [head, torso, hips, arm(s), leg(s)]
export const body = (h, torso, hips, armOf, legOf) => [
  ['Neck1', 0, 4.08, 0, '', h], ['Spine2', 0, 4.08, 0, '', torso], ['Spine1', 0, 2.04, 0, '', hips],
  ['ArmL1', 1.705, 4.09, 0, '', armOf(1)], ['ArmR1', -1.705, 4.09, 0, '', armOf(-1)],
  ['LegL1', 0.595, 2.04, 0, '', legOf(1)], ['LegR1', -0.595, 2.04, 0, '', legOf(-1)],
];
