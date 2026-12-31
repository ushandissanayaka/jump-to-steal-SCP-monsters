// The anime fighters' bodies: a bodybuilder's build (broad shoulders, pecs and a six-pack you can always
// see), big anime hair and anime clothes, for the track's protectors (AnimeGuardian.js) and the heroes
// that come out of the lucky blocks (AnimeHeroes.js).
//
// The body and clothes are smooth rounded shapes hung on the Bloxity avatar's bones (avatar frame: feet
// at 0, hips 2.04, neck 4.08, arms at x +-1.705, legs at x +-0.595; face towards +z). Every piece is
// merged into at most two meshes: skin and hard things (plain), and cloth (a shared greyscale picture of
// folds, tinted by the piece's colour).
//
// A look: { skin, eye: its irises, marks: lines on the face and chest, glow: burning eyes, calm: no grin,
//   hair: [style (see HAIR), colour, the tips' colour],
//   top: kimono | armor | gi | vest | coat | suit | bare; c: [main, trim, belt]; arms: sleeve | bare | glove,
//   legs: [trousers, shoes, trim, loose?], and extras: wrist, scarf, band, mask, patch, beard, halo, horns,
//   scar, cape [main, hem], back (sword; twin: two), held (sword; big), lite (see Sculpt), id (see dressAnime) }

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { canvasTexture } from '../util/canvasText.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3();
const _one = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
export const shade = (hex, k) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;

// ---------------------------------------------------------------- materials
let mats = null;
function materials() {
  if (mats) return mats;
  // soft folds and a darker foot, in greys: multiplied by each piece's own colour
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const base = g.createLinearGradient(0, 0, 0, 256);
  base.addColorStop(0, '#ffffff'); base.addColorStop(0.7, '#f0f0f0'); base.addColorStop(1, '#c4c4c4');
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.lineCap = 'round';
  for (const [x0, y0, cx, cy, x1, y1, w] of [[20, 0, 60, 90, 30, 200, 16], [90, 20, 130, 110, 100, 256, 12], [240, 10, 190, 80, 215, 190, 16], [0, 120, 80, 150, 150, 110, 9], [256, 170, 190, 210, 120, 190, 9], [150, 0, 165, 60, 150, 120, 8]]) {
    for (const [dx, col, k] of [[0, 'rgba(60,50,80,0.13)', 1], [0, 'rgba(50,40,70,0.22)', 0.35], [w * 0.7, 'rgba(255,255,255,0.5)', 0.4]]) {
      g.strokeStyle = col; g.lineWidth = w * k;
      g.beginPath(); g.moveTo(x0 + dx, y0); g.quadraticCurveTo(cx + dx, cy, x1 + dx, y1); g.stroke();
    }
  }
  const cloth = new THREE.MeshLambertMaterial({ vertexColors: true, map: canvasTexture(c) });
  mats = { plain: new THREE.MeshLambertMaterial({ vertexColors: true }), cloth };
  return mats;
}

// One piece of the body or the clothes: rounded shapes gathered up, then merged.
export class Sculpt {
  // lite: fewer triangles and one mesh a piece (the heroes of a full frame: dozens of them at once)
  // (Sculpt.lite: what new ones are, if not told)
  static lite = false;
  constructor(lite = Sculpt.lite) { this.parts = { plain: [], cloth: [] }; this.lite = lite; }

  put(geo, color, kind = 'plain') {
    const g = geo.index ? geo.toNonIndexed() : geo;
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.clearGroups();
    const c = new THREE.Color(color), n = g.getAttribute('position').count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.parts[kind].push(g);
    return this;
  }

  // a rounded box round (x, y, z); foot: how wide its bottom is next to its top (a V-shaped chest: < 1)
  box(x, y, z, w, h, d, color, { r = 0.12, rx = 0, ry = 0, rz = 0, foot = 1, kind = 'plain' } = {}) {
    const g = this.lite && r < 0.1 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, this.lite ? 1 : 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
    if (foot !== 1) {
      const p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (foot + (1 - foot) * (p.getY(i) / h + 0.5)));
      g.computeVertexNormals();
    }
    g.applyMatrix4(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _one));
    return this.put(g, color, kind);
  }

  cloth(x, y, z, w, h, d, color, o = {}) { return this.box(x, y, z, w, h, d, color, { ...o, kind: 'cloth' }); }

  // a curved spike from `at` along `dir` (hair, horns); bend: how far its tip droops (down) or lifts; flat: thinner front to back
  spike(at, dir, len, r, color, { bend = 0, tip = color, sides = 6 } = {}) {
    const g = new THREE.ConeGeometry(r, len, this.lite ? Math.min(5, sides) : sides, this.lite ? 2 : 4).translate(0, len / 2, 0);
    const p = g.getAttribute('position'), d = new THREE.Vector3(...dir).normalize();
    g.applyMatrix4(_m.compose(_p.set(...at), _q.setFromUnitVectors(UP, d), _one));
    const t = p.array, from = new THREE.Vector3(...at);
    for (let i = 0; i < p.count; i++) {
      const k = Math.max(0, ((t[i * 3] - from.x) * d.x + (t[i * 3 + 1] - from.y) * d.y + (t[i * 3 + 2] - from.z) * d.z) / len);
      t[i * 3 + 1] += bend * k * k;
    }
    g.computeVertexNormals();
    this.put(g, color);
    if (tip !== color) {   // (fading to the tips' colour)
      const last = this.parts.plain.at(-1), q = last.getAttribute('position'), col = last.getAttribute('color'), a = new THREE.Color(color), b = new THREE.Color(tip), c = new THREE.Color();
      for (let i = 0; i < q.count; i++) {
        const k = THREE.MathUtils.clamp((_p.fromBufferAttribute(q, i).distanceTo(from) / len) * 1.2 - 0.15, 0, 1);
        c.lerpColors(a, b, k); col.setXYZ(i, c.r, c.g, c.b);
      }
    }
    return this;
  }

  done() {
    const g = new THREE.Group(), M = materials();
    if (this.lite) {   // (the plain shapes sit on a white spot of the cloth's picture: one material for all)
      for (const p of this.parts.plain) p.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.getAttribute('position').count * 2).fill(0.995).map((v, i) => (i % 2 ? v : 0.76)), 2));
      this.parts = { plain: [], cloth: [...this.parts.plain, ...this.parts.cloth] };
    }
    for (const kind of ['plain', 'cloth']) {
      if (!this.parts[kind].length) continue;
      const m = new THREE.Mesh(mergeGeometries(this.parts[kind]), M[kind]);
      m.castShadow = m.receiveShadow = !this.lite;   // (dozens of heroes stand in glass tubes: no shadows there)
      g.add(m);
    }
    return g;
  }
}

// ---------------------------------------------------------------- the head
function faceTexture(L) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const ink = '#1c1218', brow = shade(L.hair[1], 0.55);
  g.lineCap = g.lineJoin = 'round';
  for (const s of [-1, 1]) {
    g.save();
    g.translate(128, 0); g.scale(s, 1);
    // the eye: a sharp white almond under a thick lash, a bright iris and a glint
    g.beginPath(); g.moveTo(22, 128); g.quadraticCurveTo(50, 104, 92, 98); g.quadraticCurveTo(90, 134, 60, 140); g.quadraticCurveTo(36, 142, 22, 128); g.closePath();
    g.fillStyle = '#ffffff'; g.fill();
    g.save(); g.clip();
    g.fillStyle = L.eye; g.beginPath(); g.ellipse(56, 121, 15, 20, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink; g.beginPath(); g.ellipse(56, 121, 6, 11, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(62, 113, 5, 0, Math.PI * 2); g.fill();
    g.restore();
    g.strokeStyle = ink; g.lineWidth = 9; g.beginPath(); g.moveTo(18, 128); g.quadraticCurveTo(50, 102, 98, 94); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.moveTo(34, 141); g.quadraticCurveTo(66, 147, 88, 128); g.stroke();
    // an angry brow
    g.strokeStyle = brow; g.lineWidth = 15; g.beginPath(); g.moveTo(12, 104); g.lineTo(60, 80); g.lineTo(102, 72); g.stroke();
    // a hard cheekbone
    g.strokeStyle = 'rgba(80,30,20,0.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(104, 168); g.lineTo(80, 196); g.stroke();
    if (L.marks) {
      g.strokeStyle = L.marks; g.lineWidth = 7;
      g.beginPath(); g.moveTo(112, 146); g.lineTo(76, 158); g.moveTo(110, 164); g.lineTo(82, 172); g.stroke();
      g.beginPath(); g.moveTo(14, 60); g.lineTo(34, 34); g.stroke();
    }
    g.restore();
  }
  g.strokeStyle = 'rgba(80,30,20,0.6)'; g.lineWidth = 5; g.beginPath(); g.moveTo(130, 140); g.lineTo(122, 166); g.lineTo(134, 168); g.stroke();
  // a cocky grin with teeth
  if (L.calm && !L.mask) {   // ... or a cool closed mouth
    g.strokeStyle = ink; g.lineWidth = 6; g.beginPath(); g.moveTo(102, 204); g.quadraticCurveTo(132, 208, 158, 196); g.stroke();
  } else if (!L.mask) {
    g.beginPath(); g.moveTo(92, 196); g.quadraticCurveTo(130, 212, 170, 188); g.quadraticCurveTo(152, 226, 124, 222); g.quadraticCurveTo(102, 218, 92, 196); g.closePath();
    g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = ink; g.lineWidth = 5; g.stroke();
    g.lineWidth = 2.5; g.beginPath(); g.moveTo(100, 208); g.quadraticCurveTo(130, 220, 162, 204); g.stroke();
  }
  if (L.patch) {   // an eye patch
    g.strokeStyle = L.patch; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 60); g.lineTo(256, 122); g.stroke();
    g.fillStyle = L.patch; g.beginPath(); g.ellipse(70, 118, 34, 30, 0, 0, Math.PI * 2); g.fill();
  }
  return canvasTexture(c);
}

// The hair styles: each puts its spikes on a rounded cap (head: x and z +-0.73, y 0 .. 1.45).
const HAIR = {
  // thick spikes bristling out all over
  shaggy(k, c, tip, rnd) {
    const N = k.lite ? 52 : 74;
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / N) * 1.45, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (z > 0.35 && y < 0.42) continue;                          // (never over the face)
      k.spike([x * 0.62, 0.86 + y * 0.52, z * 0.62 - 0.04], [x, y * 0.8 + 0.25, z - 0.12], 0.75 + rnd() * 0.4, 0.27, rnd() < 0.3 ? shade(c, 0.88) : c, { tip, bend: -0.12 });
    }
    for (const [x, l] of [[-0.5, 0.55], [-0.2, 0.7], [0.12, 0.6], [0.45, 0.65]]) k.spike([x, 1.38, 0.62], [x * 0.5, -0.75, 0.42], l, 0.2, c, { tip });
  },
  // one tall flame straight up from a widow's peak
  flame(k, c, tip, rnd) {
    for (let ring = 0; ring < 4; ring++) {
      const n = [1, 6, 10, 14][ring], R = [0, 0.3, 0.52, 0.72][ring];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + ring * 0.5, x = Math.sin(a) * R, z = Math.cos(a) * R;
        if (ring === 3 && z > 0.55) continue;
        k.spike([x, 1.2 - ring * 0.1, z - 0.06], [x * 0.75, 1, z * 0.5 - 0.1], [2.3, 2.0, 1.55, 1.15][ring] + rnd() * 0.25, 0.32, (i + ring) % 3 ? c : shade(c, 0.86), { tip });
      }
    }
    for (const s of [-1, 1]) k.spike([s * 0.7, 0.55, -0.15], [s * 0.55, 1, -0.2], 1.1, 0.26, c, { tip });
    k.spike([0, 1.42, 0.62], [0, -1, 0.28], 0.38, 0.32, c);          // the widow's peak
  },
  // a few huge spikes sticking out every way
  wild(k, c, tip) {
    for (const [x, y, z, dx, dy, dz, l, r] of [
      [0.1, 1.4, 0, 0.3, 1, -0.1, 1.5, 0.42], [-0.4, 1.35, 0, -0.75, 1, 0, 1.45, 0.4], [0.5, 1.3, -0.1, 1, 0.8, -0.1, 1.4, 0.4], [-0.6, 1.0, -0.2, -1, 0.35, -0.2, 1.3, 0.38], [0.65, 0.95, -0.2, 1, 0.15, -0.3, 1.2, 0.36],
      [-0.55, 0.6, -0.4, -1, -0.25, -0.5, 0.95, 0.32], [0.55, 0.55, -0.4, 1, -0.3, -0.5, 0.95, 0.32], [0, 1.2, -0.5, 0, 0.7, -1, 1.35, 0.42], [-0.35, 0.8, -0.6, -0.4, 0.1, -1, 1.1, 0.36], [0.35, 0.8, -0.6, 0.4, 0, -1, 1.1, 0.36], [0, 0.4, -0.6, 0, -0.5, -0.8, 0.8, 0.34], [-0.2, 1.4, 0.3, -0.3, 1, 0.5, 1.0, 0.34], [0.35, 1.4, 0.3, 0.5, 1, 0.5, 0.95, 0.32],
      [-0.5, 1.4, 0.6, -0.4, -0.7, 0.5, 0.75, 0.24], [-0.15, 1.45, 0.62, -0.1, -0.7, 0.55, 0.85, 0.26], [0.22, 1.45, 0.62, 0.25, -0.7, 0.55, 0.7, 0.24], [0.55, 1.4, 0.58, 0.5, -0.6, 0.45, 0.7, 0.22],
    ]) k.spike([x, y, z], [dx, dy, dz], l, r, c, { tip, bend: dy > 0.5 ? 0.12 : -0.1 });
  },
  // swept up and over to the back, a lock over one eye
  swept(k, c, tip, rnd) {
    for (let row = 0; row < 4; row++) for (let i = 0; i < 6; i++) {
      const x = -0.62 + i * 0.25;
      k.spike([x, 1.35 - row * 0.14, 0.5 - row * 0.36], [x * 0.6 + 0.12, 1.05 - row * 0.3, -0.55 - row * 0.12], 1.25 + rnd() * 0.3, 0.27, (i + row) % 3 ? c : shade(c, 0.85), { tip, bend: -0.12 });
    }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.spike([s * 0.72, 1.0 - i * 0.22, 0.2 - i * 0.28], [s * 0.4, 0.25 - i * 0.2, -1], 0.85, 0.22, c, { tip });
    k.spike([0.25, 1.45, 0.6], [0.45, -0.85, 0.32], 0.95, 0.22, c, { tip });
    k.spike([-0.3, 1.45, 0.6], [-0.5, -0.7, 0.4], 0.6, 0.2, c, { tip });
  },
  // a spiky crown, and long hair pouring down the back
  long(k, c, tip, rnd) {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a);
      if (z > 0.75) continue;
      k.spike([x * 0.5, 1.28, z * 0.5 - 0.05], [x * 0.9, 0.9, z * 0.7 - 0.35], 0.95 + rnd() * 0.35, 0.3, i % 3 ? c : shade(c, 0.88), { tip, bend: -0.25 });
    }
    for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) {
      const x = -0.72 + i * 0.29;
      k.spike([x, 1.0 - row * 0.35, -0.7 - row * 0.05], [x * 0.35, -1, -0.62 + row * 0.08], 2.1 + rnd() * 0.5, 0.3, (i + row) % 2 ? c : shade(c, 0.88), { tip });
    }
    for (const s of [-1, 1]) {
      k.spike([s * 0.72, 1.2, 0.5], [s * 0.18, -1, 0.12], 1.55, 0.2, c, { tip });
      k.spike([s * 0.3, 1.45, 0.62], [s * 0.45, -0.75, 0.42], 0.7, 0.22, c, { tip });
    }
  },
  // combed back tight into a samurai's high tail
  tail(k, c, tip, rnd) {
    for (let i = 0; i < 9; i++) k.spike([-0.6 + i * 0.15, 1.3, 0.62], [(i - 4) * -0.04, 0.35, -1], 1.35, 0.2, i % 2 ? c : shade(c, 0.86), { tip: c });
    k.box(0, 1.62, -0.62, 0.42, 0.3, 0.42, '#e8322a', { r: 0.1 });
    for (let i = 0; i < 9; i++) k.spike([0, 1.7, -0.68], [Math.sin(i * 2.4) * 0.45, 0.75 - i * 0.06, -0.8 - (i % 3) * 0.2], 1.5 + rnd() * 0.5, 0.24, i % 2 ? c : shade(c, 0.86), { tip, bend: -1.1 });
    for (const s of [-1, 1]) k.spike([s * 0.62, 1.35, 0.66], [s * 0.12, -1, 0.2], 1.25, 0.15, c, { tip });
  },
  // a wide fan of spikes down the middle, the sides shaved close
  mohawk(k, c, tip) {
    for (let i = 0; i < 9; i++) {
      const a = -0.95 + i * 0.33;
      for (const s of [-1, 0, 1]) k.spike([s * 0.16, 0.85 + Math.cos(a) * 0.5, -Math.sin(a) * 0.62], [s * 0.22, Math.cos(a), -Math.sin(a)], s ? 1.05 : 1.4, 0.24, s ? shade(c, 0.86) : c, { tip });
    }
  },
  // parted in the middle: two curtains framing the face, short at the back
  parted(k, c, tip, rnd) {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) k.spike([s * (0.08 + i * 0.03), 1.5, 0.55 - i * 0.2], [s * 0.95, -0.12 - i * 0.03, 0.18 - i * 0.12], 1.05 + rnd() * 0.15, 0.27, i % 2 ? c : shade(c, 0.88), { tip, bend: -0.65 });
      k.spike([s * 0.12, 1.5, 0.66], [s * 0.6, -0.55, 0.3], 0.95, 0.22, c, { tip, bend: -0.3 });
      for (let i = 0; i < 4; i++) k.spike([s * 0.72, 1.1, 0.35 - i * 0.28], [s * 0.2, -1, -0.12], 0.95, 0.22, i % 2 ? shade(c, 0.88) : c, { tip });
    }
    for (let i = 0; i < 6; i++) k.spike([-0.62 + i * 0.25, 1.0, -0.72], [(i - 2.5) * 0.1, -1, -0.35], 1.15, 0.24, i % 2 ? c : shade(c, 0.88), { tip });
  },
  // a short crop of little spikes standing up
  crop(k, c, tip, rnd) {
    for (let row = 0; row < 5; row++) for (let i = 0; i < 6; i++) {
      const x = -0.65 + i * 0.26, z = 0.62 - row * 0.32;
      k.spike([x, 1.4, z], [x * 0.5, 1, 0.45 - row * 0.2], 0.5 + rnd() * 0.22, 0.2, (i + row) % 3 ? c : shade(c, 0.85), { tip });
    }
  },
};

function headPiece(L, seed) {
  const k = new Sculpt(L.lite);
  let sd = seed * 97 + 13;
  const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  k.box(0, 0.7, 0, 1.48, 1.48, 1.48, L.skin, { r: 0.28, foot: 0.9 });
  k.box(0, -0.08, -0.05, 1.15, 0.5, 1.1, shade(L.skin, 0.9), { r: 0.2 });                      // a thick neck
  for (const s of [-1, 1]) k.box(s * 0.76, 0.62, -0.02, 0.16, 0.38, 0.28, L.skin, { r: 0.07 });   // ears
  const [style, color, tip] = L.hair;
  k.box(0, 1.22, -0.08, 1.58, 0.56, 1.5, color, { r: 0.26 }).box(0, 0.72, -0.62, 1.54, 1.2, 0.4, color, { r: 0.18 });
  HAIR[style](k, color, tip, rnd);
  if (L.band) k.box(0, 1.02, 0, 1.64, 0.3, 1.64, L.band, { r: 0.1 }).box(0, 1.02, 0.82, 0.86, 0.32, 0.08, '#c8ccd6', { r: 0.03 });
  if (L.mask) k.cloth(0, 0.28, 0.06, 1.54, 0.66, 1.5, L.mask, { r: 0.2 });
  if (L.horns) for (const s of [-1, 1]) k.spike([s * 0.5, 1.4, 0.4], [s * 0.7, 0.8, 0.35], 1.5, 0.24, L.horns, { bend: 0.6, tip: '#ff3a3a', sides: 8 });
  if (L.beard) for (let i = 0; i < 5; i++) k.spike([-0.4 + i * 0.2, 0.12, 0.6], [(i - 2) * 0.12, -1, 0.35], 0.62 - Math.abs(i - 2) * 0.12, 0.18, L.beard);
  if (L.halo) k.put(new THREE.TorusGeometry(0.85, 0.09, 8, 24).rotateX(Math.PI / 2 - 0.2).translate(0, 2.75, -0.2), L.halo);
  const g = k.done();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 1.24), new THREE.MeshLambertMaterial({ map: faceTexture(L), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
  face.position.set(0, 0.62, 0.752);
  g.add(face);
  if (L.glow) for (const s of [-1, 1]) {                                                     // burning eyes
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.02), new THREE.MeshBasicMaterial({ color: L.eye, toneMapped: false }));
    e.position.set(s * 0.28, 0.65, 0.762); e.rotation.z = s * 0.2;
    g.add(e);
  }
  return g;
}

// ---------------------------------------------------------------- the body
// the bodybuilder's chest: a V-shaped trunk, two pecs, a six-pack with dark lines between, the
// muscles at the ribs, the traps and the back
function muscles(k, color, abs = color) {
  const dark = shade(color, 0.62), hi = shade(color, 1.06);
  k.box(0, -1.03, 0, 2.86, 2.14, 1.5, color, { r: 0.24, foot: 0.78 });
  k.box(0, -1.36, 0.735, 1.42, 1.3, 0.06, dark, { r: 0.02 });                                 // (the lines show between the muscles)
  for (const s of [-1, 1]) {
    k.box(s * 0.62, -0.62, 0.72, 1.2, 0.84, 0.46, hi, { r: 0.21, rz: s * 0.07 });             // pecs
    for (let r = 0; r < 3; r++) k.box(s * 0.29, -1.22 - r * 0.29, 0.75, 0.53 - r * 0.03, 0.265, 0.3, abs === color ? hi : abs, { r: 0.1 });
    for (let r = 0; r < 3; r++) k.box(s * (0.8 - r * 0.04), -1.2 - r * 0.27, 0.68, 0.36, 0.2, 0.26, color, { r: 0.09, rz: s * 0.55 });
    k.box(s * 0.62, 0.02, -0.12, 1.15, 0.5, 1.0, color, { r: 0.22, rz: -s * 0.36 });          // traps
    k.box(s * 0.66, -0.7, -0.68, 1.15, 1.15, 0.4, color, { r: 0.18, rz: s * 0.12 });          // the back
  }
  return k;
}

function chestPiece(L) {
  const k = new Sculpt(L.lite), [main, trim, belt] = L.c, front = 0.86;
  if (L.top === 'suit') {
    muscles(k, main);
    k.box(0, -0.12, 0.05, 1.5, 0.3, 1.45, trim, { r: 0.12 });
    for (const s of [-1, 1]) k.box(s * 1.18, -1.0, 0.72, 0.12, 1.7, 0.2, trim, { r: 0.05, rz: s * 0.17 });
  } else if (L.top === 'armor') {
    // moulded white plate with gold plates over the six-pack, straps over the shoulders
    muscles(k, main, trim);
    for (const s of [-1, 1]) {
      k.box(s * 0.98, -0.02, 0, 0.62, 0.34, 1.72, trim, { r: 0.12, rz: -s * 0.2 });
      k.box(s * 1.2, -1.35, 0, 0.16, 1.1, 1.3, trim, { r: 0.06, rz: s * 0.15 });
    }
    k.box(0, 0.0, 0, 1.4, 0.3, 1.35, belt, { r: 0.12 });
  } else {
    muscles(k, L.skin);
    if (L.marks) for (const s of [-1, 1]) {
      k.box(s * 0.62, -0.48, 0.955, 0.8, 0.07, 0.03, L.marks, { r: 0.01, rz: s * 0.3 }).box(s * 0.62, -0.68, 0.955, 0.6, 0.07, 0.03, L.marks, { r: 0.01, rz: s * 0.3 });
    }
    if (L.scar) k.box(0.1, -0.85, 0.965, 0.07, 1.5, 0.05, '#8a3a2a', { r: 0.02, rz: 0.75 });
    if (L.top !== 'bare') {
      // the cloth: over the back and the sides, open down the front so the muscles show
      const wide = L.top === 'coat' || L.top === 'vest';
      k.cloth(0, -1.02, -0.2, 3.0, 2.2, 1.5, main, { r: 0.2, foot: 0.82 });
      for (const s of [-1, 1]) {
        const lean = wide ? 0.05 : -0.24, x = wide ? 1.13 : 0.98;
        k.cloth(s * x, -1.0, 0.66, wide ? 0.56 : 0.74, 2.16, 0.6, main, { r: 0.14, rz: s * lean });
        k.box(s * (x - (wide ? 0.3 : 0.38)), -1.0, 0.72, 0.17, 2.2, 0.62, trim, { r: 0.06, rz: s * lean });      // the edge
        k.cloth(s * 0.72, 0.02, -0.1, 0.95, 0.42, 1.55, main, { r: 0.16, rz: -s * 0.26 });                 // over the shoulders
      }
      if (L.top === 'coat') for (const s of [-1, 1]) k.box(s * 0.78, 0.22, -0.2, 0.2, 0.62, 1.4, trim, { r: 0.08, rz: -s * 0.3 });   // a high collar
      if (L.top === 'vest') for (const s of [-1, 1]) k.box(s * 1.12, -0.85, front + 0.12, 0.44, 0.4, 0.2, shade(main, 0.75), { r: 0.06 });   // pouches
    }
  }
  // the belt and its knot
  k.cloth(0, -2.02, 0.02, 2.5, 0.34, 1.72, belt, { r: 0.12 });
  if (L.top === 'armor' || L.top === 'suit') k.box(0, -2.02, front + 0.04, 0.6, 0.3, 0.1, trim, { r: 0.05 });
  else k.box(0.2, -2.02, front + 0.04, 0.42, 0.36, 0.22, belt, { r: 0.1 }).cloth(0.05, -2.5, front + 0.02, 0.26, 0.85, 0.09, belt, { r: 0.03, rz: -0.12 }).cloth(0.4, -2.42, front + 0.02, 0.26, 0.7, 0.09, belt, { r: 0.03, rz: 0.16 });
  if (L.scarf) {
    for (const [y, r, t, tilt] of [[0.0, 1.0, 0.27, 0.1], [0.27, 0.88, 0.24, -0.06]]) {
      k.put(new THREE.TorusGeometry(r, t, 10, 28).rotateX(Math.PI / 2 + tilt).scale(1.12, 0.95, 0.95).translate(0, y, 0.02), y ? L.scarf : shade(L.scarf, 0.92));
    }
    k.cloth(-0.75, -0.7, -1.05, 0.6, 1.7, 0.16, L.scarf, { r: 0.06, rz: -0.12 });
  }
  return k.done();
}

function armPiece(L, s) {
  const k = new Sculpt(L.lite), [main, trim] = L.c, bare = L.arms === 'bare';
  const tight = L.arms === 'glove' ? (L.top === 'armor' ? L.c[2] : main) : L.skin;
  const x = s * 0.1;
  // shoulder, biceps, triceps, forearm, fist
  k.box(x, -0.3, 0, 1.42, 1.05, 1.46, tight, { r: 0.44 });
  k.box(x, -0.88, 0.1, 1.22, 0.86, 1.3, shade(tight, 1.05), { r: 0.38 }).box(x, -0.86, -0.26, 1.1, 0.9, 0.86, tight, { r: 0.34 });
  k.box(x, -1.5, 0.02, 1.16, 0.95, 1.22, tight, { r: 0.32, foot: 0.88 });
  k.box(x, -2.04, 0.05, 1.06, 0.52, 1.14, L.arms === 'glove' ? '#f4f4f8' : L.skin, { r: 0.18 });
  for (let i = 0; i < 3; i++) k.box(x, -2.16, 0.62, 0.05, 0.26, 0.06, shade(L.arms === 'glove' ? '#c8c8d4' : L.skin, 0.65), { r: 0.02 }).parts.plain.at(-1).translate((i - 1) * 0.26, 0, 0);   // between the fingers
  if (L.arms === 'glove') k.cloth(x, -1.62, 0.02, 1.26, 0.66, 1.34, '#f4f4f8', { r: 0.14 }).box(x, -1.3, 0.02, 1.34, 0.16, 1.42, trim, { r: 0.06 });
  if (bare && L.wrist) k.box(x, -1.66, 0.02, 1.24, 0.48, 1.3, L.wrist, { r: 0.1 });
  if (L.arms === 'sleeve') {
    k.cloth(x, -0.67, 0, 1.6, 1.98, 1.68, main, { r: 0.24, foot: 1.06 });
    k.box(x, -1.6, 0, 1.68, 0.14, 1.72, trim, { r: 0.05 });
  }
  if (L.top === 'gi') k.cloth(x, -0.18, 0, 1.56, 0.72, 1.62, main, { r: 0.22 }).cloth(x + 0.3, -0.62, 0.3, 0.5, 0.4, 0.7, main, { r: 0.08, rz: 0.4 });   // torn off at the shoulder
  if (L.top === 'armor') k.box(s * 0.25, -0.02, 0, 1.5, 0.26, 1.7, main, { r: 0.12, rz: -s * 0.3 }).box(s * 0.3, -0.16, 0, 1.56, 0.12, 1.74, trim, { r: 0.05, rz: -s * 0.3 });
  return k.done();
}

function legPiece(L) {
  const k = new Sculpt(L.lite), [main, shoe, trim, loose] = L.legs;
  if (loose) {
    k.cloth(0, -0.78, 0, 1.32, 1.7, 1.56, main, { r: 0.16, foot: 1.08 });
    k.box(0, -1.6, 0, 1.24, 0.2, 1.4, trim, { r: 0.07 });
    k.box(0, -1.76, 0.02, 1.08, 0.3, 1.16, L.skin, { r: 0.1 });
    k.box(0, -1.94, 0.12, 1.22, 0.26, 1.72, shoe, { r: 0.09 });
    k.box(0, -1.78, 0.55, 1.14, 0.14, 0.26, shoe, { r: 0.05 });                               // a strap over the foot
  } else {
    k.cloth(0, -0.5, 0, 1.3, 1.16, 1.5, main, { r: 0.34 });                                   // a thick thigh
    k.box(0, -1.35, -0.04, 1.16, 0.9, 1.3, main, { r: 0.32 });
    k.cloth(0, -1.55, 0.04, 1.26, 0.8, 1.44, shoe, { r: 0.18 });
    k.box(0, -1.16, 0.04, 1.32, 0.14, 1.5, trim, { r: 0.05 });
    k.box(0, -1.9, 0.14, 1.3, 0.34, 1.82, shoe, { r: 0.13 }).box(0, -1.9, 0.82, 1.32, 0.3, 0.5, trim, { r: 0.12 });
  }
  return k.done();
}

// the skirt of a kimono or coat round the thighs, open at the front
function skirtPiece(L) {
  const k = new Sculpt(L.lite), [main, trim] = L.c, len = L.top === 'coat' ? 1.5 : 0.85;
  k.cloth(0, -len / 2, -0.82, 2.6, len, 0.16, main, { r: 0.07, rx: 0.12 });
  for (const s of [-1, 1]) {
    k.cloth(s * 1.26, -len / 2, -0.05, 0.16, len, 1.6, main, { r: 0.07, rz: s * 0.1 });
    k.box(s * 1.28, -len / 2, 0.76, 0.2, len, 0.14, trim, { r: 0.05, rz: s * 0.1 });
  }
  return k.done();
}

function capePiece([main, trim], lite) {
  const k = new Sculpt(lite);
  for (let i = 0; i < 5; i++) k.cloth(-1.12 + i * 0.56, -1.75, i % 2 ? 0.05 : -0.05, 0.64, 3.5, 0.14, i % 2 ? shade(main, 0.88) : main, { r: 0.06, rz: (i - 2) * 0.05 });
  for (let i = 0; i < 9; i++) k.spike([-1.4 + i * 0.35, -3.5, 0], [0, 1, 0], 0.6 + (i % 2) * 0.35, 0.22, trim, { sides: 4 });    // flames along the hem
  return k.done();
}

// a sword along +y from the grip
function swordPiece(color, big, lite) {
  const k = new Sculpt(lite), w = big ? 0.95 : 0.36, len = big ? 5.6 : 4.8;
  k.box(0, -0.1, 0, 0.24, 1.3, 0.24, '#2a1a1c', { r: 0.08 });
  for (let i = 0; i < 4; i++) k.box(0, -0.5 + i * 0.27, 0, 0.27, 0.08, 0.27, '#f0e8dc', { r: 0.03 });
  k.box(0, 0.6, 0, 0.8, 0.12, 0.62, '#e0b040', { r: 0.05 });
  k.box(0, 0.65 + len / 2, 0, w, len, 0.12, color, { r: 0.04 }).box(w * 0.42, 0.65 + len / 2, 0, w * 0.24, len, 0.14, '#ffffff', { r: 0.04 });
  k.spike([0, 0.6 + len, 0], [0.25, 1, 0], w * 1.3, w * 0.5, color, { sides: 4 });
  return k.done();
}

// ---------------------------------------------------------------- the whole outfit
// every piece of a look: [bone, x, y, z, what, group]; what: 'cape' (sways) or nothing
function piecesOf(L, seed) {
  const out = [
    ['Neck1', 0, 4.08, 0, '', headPiece(L, seed)],
    ['Spine2', 0, 4.08, 0, '', chestPiece(L)],
    ['ArmL1', 1.705, 4.09, 0, '', armPiece(L, 1)],
    ['ArmR1', -1.705, 4.09, 0, '', armPiece(L, -1)],
    ['LegL1', 0.595, 2.04, 0, '', legPiece(L)],
    ['LegR1', -0.595, 2.04, 0, '', legPiece(L)],
  ];
  if (L.top === 'kimono' || L.top === 'coat') out.push(['Spine1', 0, 2.04, 0, '', skirtPiece(L)]);
  if (L.cape) out.push(['Spine2', 0, 4.08, 0, 'cape', capePiece(L.cape, L.lite)]);
  // across the back: one sword, or two crossed
  for (const s of L.back ? (L.twin ? [1, -1] : [1]) : []) {
    const sw = swordPiece(L.back, false, L.lite), g = new THREE.Group();
    sw.position.set(s * 1.35, 0.5, s > 0 ? -1.25 : -1.42);
    sw.rotation.z = s * (Math.PI - 0.7);
    g.add(sw);
    out.push(['Spine2', 0, 4.08, 0, '', g]);
  }
  if (L.held) {
    const sw = swordPiece(L.held, L.big, L.lite), g = new THREE.Group();
    if (L.lite) { sw.position.set(-0.25, -2.0, 0.85); sw.rotation.set(0.12, 0, 0.12); sw.scale.setScalar(L.big ? 0.68 : 0.76); }   // (upright: they stand in a glass tube)
    else { sw.position.set(-0.1, -2.05, 0.3); sw.rotation.set(1.15, 0, 0); }
    g.add(sw);
    out.push(['ArmR1', -1.705, 4.09, 0, '', g]);
  }
  return out;
}

// Dresses a Bloxity avatar in a look. The pieces are the whole body, in the Bloxity shape and size:
// only the avatar's bones are used, so the player's default clothes and hair never show through.
// Returns the capes (to sway). A look with an id is built once and shared by everyone wearing it.
const built = new Map();
// make: who builds the pieces (the baddies have their own: see AnimeBaddie.js)
export function dressAnime(a, L, seed = 1, make = piecesOf) {
  const b = a.bones || {}, capes = [];
  a.anim = 'idle';
  a.update?.(0);
  a.inner?.traverse((o) => { if (o.isMesh) o.visible = false; });
  a.root.updateWorldMatrix(true, true);
  let pieces = L.id && built.get(L.id);
  if (!pieces) { pieces = make(L, seed); if (L.id) built.set(L.id, pieces); }
  for (const [name, x, y, z, what, made] of pieces) {
    let obj = L.id ? made.clone() : made;
    if (what === 'cape') { const pivot = new THREE.Group(); pivot.add(obj); pivot.position.z = made.userData.pivotZ ?? -1.08; capes.push(pivot); obj = pivot; }
    const bone = b[name] || (name === 'Spine1' ? b.Spine2 : null), holder = new THREE.Group();
    holder.add(obj);
    if (!bone) { holder.position.set(x, y, z); a.root.add(holder); continue; }
    holder.matrixAutoUpdate = false;
    holder.matrix.copy(bone.matrixWorld).invert().multiply(a.root.matrixWorld).multiply(_m.makeTranslation(x, y, z));
    bone.add(holder);
  }
  return capes;
}
