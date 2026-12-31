// What the starting place's shops, machines and boards share: words, pictures, moving parts, lightning.
// Every builder takes a Prop (see StartingPlace.js): local units, facing +z, k times as big in the world.
// What moves goes in place.lobbyFx ({ update(dt, time) }).

import * as THREE from 'three';
import { drawOutlinedText } from '../util/canvasText.js';
import { Solid, glassMaterial } from '../util/solid.js';

export const INK = '#15111c', WHITE = '#f4f2fa', GOLD = '#ffb21c', STEEL = '#aab0c0', DARK = '#3a3d4c';
export const FONT_BOLD = '"Montserrat", "Fredoka", sans-serif';
export const fx = (place, update) => (place.lobbyFx ??= []).push({ update });
export const line = (text, size, fill, extra = {}) => ({ text, size, fill, font: FONT_BOLD, weight: 900, stroke: INK, strokeWidth: size * 0.16, glow: false, ...extra });
const pad2 = (n) => String(n).padStart(2, '0');
export const clockText = (secs) => { const s = Math.max(0, Math.floor(secs)); return `${pad2(Math.floor(s / 3600))}:${pad2(Math.floor(s / 60) % 60)}:${pad2(s % 60)}`; };

export function canvas(w, h, draw = () => {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
}
export const words = (g, t, x, y, size, fill, extra = {}) => drawOutlinedText(g, t, x, y, { size, fill, stroke: INK, strokeWidth: size * 0.16, glow: false, font: FONT_BOLD, weight: 900, align: 'center', ...extra });

// something built of solid shapes, put on the prop; build(s) fills it
export function solid(p, build, x = 0, y = 0, z = 0) {
  const s = new Solid();
  build(s);
  return p.add(s.mesh(), x, y, z);
}
export const glass = (p, geo, x, y, z) => { const m = p.add(new THREE.Mesh(geo, glassMaterial()), x, y, z); m.renderOrder = 3; return m; };

// a picture facing +z of the prop
export function sheet(p, w, h, map, x, y, z, opts = {}) {
  return p.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, ...opts })), x, y, z);
}
// a picture lying on the grass, its top towards the north
export function decal(p, w, h, map, x = 0, y = 0.1, z = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  m.renderOrder = 1;
  return p.add(m, x, y, z);
}

// Characters are built of toy blocks (the shops and machines are not): crisp cubes with barely rounded edges.
// x, z: the middle, y: the bottom
export const block = (s, x, y, z, w, h, d, color, o = {}) => s.box(x, y, z, w, h, d, color, { f: 'plastic', r: 0.08, ...o });
// rows of letters as cubes: '.' is empty; colors: letter -> colour
export function pixels(s, rows, size, x, y, z, d, colors) {
  rows.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.') block(s, x + (c - (row.length - 1) / 2) * size, y + (rows.length - 1 - r) * size, z, size, size, d, colors[ch]); }));
}
// a square eye looking along +z (y: its bottom)
export const eye = (s, x, y, z, w) => { block(s, x, y, z, w, w, 0.24, '#ffffff'); block(s, x + w * 0.08, y + w * 0.12, z + 0.1, w * 0.56, w * 0.62, 0.24, '#14101c'); block(s, x - w * 0.06, y + w * 0.5, z + 0.2, w * 0.2, w * 0.2, 0.16, '#ffffff', { r: 0.03 }); };

// a pressure gauge on a front face
export function gauge(s, x, y, z, r, color = '#ff3a2a') {
  s.disc(x, y, z, r, 0.4, GOLD, { f: 'gold' }).disc(x, y, z + 0.32, r * 0.82, 0.14, '#f6f4ea', { f: 'plastic' });
  for (let i = 0; i < 7; i++) { const a = -0.6 + (i / 6) * 4.34; s.box(x + Math.cos(a) * r * 0.66, y + Math.sin(a) * r * 0.66 - 0.05, z + 0.46, r * 0.16, 0.1, 0.06, INK, { rz: a }); }
  return s.rod([x, y, z + 0.54], [x + r * 0.42, y + r * 0.42, z + 0.54], r * 0.06, color, { f: 'plastic', seg: 6 }).disc(x, y, z + 0.46, r * 0.14, 0.16, INK);
}
// black and yellow warning stripes along x
export function hazard(s, x, y, z, w, h, d) {
  const n = Math.round(w / 1.3), step = w / n;
  for (let i = 0; i < n; i++) s.box(x - w / 2 + (i + 0.5) * step, y, z, step, h, d, i % 2 ? '#1c1c22' : '#ffc81c', { r: 0.05 });
  return s;
}

// soft puffs rising out of a chimney
export function smoke(p, x, y, z, color = '#ffffff', n = 5, size = 1.3) {
  const geo = new THREE.SphereGeometry(1, 12, 8);
  const puffs = Array.from({ length: n }, () => p.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, transparent: true, depthWrite: false })), x, y, z));
  const y0 = puffs[0].position.y, x0 = puffs[0].position.x;
  fx(p.place, (dt, t) => puffs.forEach((m, i) => {
    const k = (t * 0.32 + i / n) % 1;
    m.position.y = y0 + k * 7 * p.k; m.position.x = x0 + Math.sin(k * 5 + i) * 0.7 * p.k;
    m.scale.setScalar(size * p.k * (0.45 + k)); m.material.opacity = 0.75 * (1 - k) * Math.min(1, k * 8);
  }));
}

// jagged little lightning bolts jumping about inside a box w x h x d (its middle at x, y, z)
export function lightning(p, color, w, h, d, y, n = 9, x0 = 0, z0 = 0) {
  const STEPS = 5, pos = new Float32Array(n * STEPS * 6), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.max(w, h, d));
  const bolts = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95 }));
  const roll = () => {
    for (let i = 0, k = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = 0.32 + Math.random() * 0.1;
      let x = Math.cos(a) * w * r, yy = (Math.random() - 0.5) * h, z = Math.sin(a) * d * r;
      for (let s = 0; s < STEPS; s++) {
        pos[k++] = x; pos[k++] = yy; pos[k++] = z;
        x += Math.cos(a) * w * 0.05 + (Math.random() - 0.5) * w * 0.1; yy += (Math.random() - 0.4) * h * 0.16; z += (Math.random() - 0.5) * d * 0.12;
        pos[k++] = x; pos[k++] = yy; pos[k++] = z;
      }
    }
    geo.attributes.position.needsUpdate = true;
  };
  roll();
  p.add(bolts, x0, y, z0);
  let wait = 0;
  fx(p.place, (dt) => { if (bolts.visible && (wait -= dt) < 0) { wait = 0.09; roll(); } });
}
