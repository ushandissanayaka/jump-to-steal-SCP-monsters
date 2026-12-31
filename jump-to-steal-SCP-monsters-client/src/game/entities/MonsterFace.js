// The monster faces of a player's base: the treadmill's display, the jumping mat itself and the great
// head in front of the frame's top floor. Six of them, one for every level (FACES), each scarier than the
// one before, in the level's own light colours.
//
// They are smooth and round, not blocky: a domed head, shining domed eyes with a slit pupil under heavy
// brows, a deep mouth with a lip round it, pointed teeth, horns that curl. The light on them is worked out
// once and baked into the corners' colours, so a face needs no picture and no lamp, and joins the mesh it is
// put in: it costs next to nothing to draw.
//
// A face is drawn on a square of 24 x 24: x from the middle (one half, mirrored), y from the chin.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';

export const FACE_SIZE = 24;     // across and up
const EDGE = 0.5;                // how thick the dark plate behind it all is
const EDGE_OUT = 0.95;           // ...and how far it shows round the head
const DOME = 2.6;                // how far the head bulges out

// head: its outline from the crown down to the chin (a third number: a sharp corner there)
// horns: [path, radii, colour]: H the horns' colour, A / B the skin and its shade, C a light one
// ears: outlines; eyes: [x, y, width, height, how the brow slopes]; mouth: its upper and its lower edge, from
// the middle to the corner; up / down: the teeth hanging from the one, standing on the other: [x, width, length]
const FACES = [
  // 1: a grinning slime ghoul with two feelers
  { eye: '#ff1f30', head: [[0, 20.2], [5.4, 19.3], [9.2, 15.2], [10, 9], [7.6, 2.8], [0, 0.4]],
    horns: [[[[3.6, 18.4], [4.4, 20.6], [6, 22]], [0.75, 0.6, 0.55], 'A']], ball: [6.6, 22.5, 1.35, 1.35],
    eyes: [[4.3, 13.2, 2.7, 2.35, 0.42]],
    mouth: [[[0, 8.2], [4, 8.6], [8, 11]], [[0, 2.6], [4.8, 3.9], [8, 11]]], tongue: true,
    up: [[1.05, 1.9, 2.6], [3.1, 1.9, 2.9], [5, 1.6, 2.4], [6.5, 1.2, 1.7]], down: [[2.1, 1.7, 2], [4.2, 1.5, 1.9], [5.9, 1.2, 1.5]] },
  // 2: a goblin: long pointed ears, a great nose, a jagged grin
  { eye: '#ff2412', head: [[0, 19.6], [5, 18.8], [8.6, 14.6], [8.6, 8.6], [5, 2.2], [0, 0.2]],
    ears: [[[7, 13.6], [9.6, 16.2], [12.2, 20.4, 1], [12, 13.6], [10, 9.2], [7.2, 8.2]]],
    horns: [[[[2.6, 18], [3.6, 20.6], [5.4, 22.8]], [1.25, 0.95, 0.12], 'H']],
    eyes: [[4.1, 12.4, 2.6, 2, 0.5]], nose: [0, 9.6, 1.5, 1.7],
    mouth: [[[0, 6.6], [3.6, 6.8], [7, 9.4]], [[0, 1.8], [4, 3], [7, 9.4]]], tongue: true,
    up: [[1, 1.8, 2.3], [2.9, 1.7, 3], [4.6, 1.4, 1.9], [5.8, 1, 1.4]], down: [[1.9, 1.6, 2], [3.8, 1.5, 2.3], [5.2, 1, 1.4]] },
  // 3: a three-eyed demon, great horns curling in, two long fangs
  { eye: '#f2ff2a', head: [[0, 19.4], [5.4, 18.6], [9, 14.4], [9.2, 9], [5.4, 2.4], [0, 0.2]],
    ears: [[[7.6, 11.6], [11.6, 14.2, 1], [10.4, 9.8], [8, 8]]],
    horns: [[[[5.4, 16.6], [8.6, 17.4], [11, 19.8], [10.8, 22.6], [8.6, 24]], [1.8, 1.7, 1.35, 0.85, 0.12], 'H']],
    eyes: [[4.3, 11.6, 2.6, 2, 0.55]], third: [0, 16, 1.5, 1.9],
    mouth: [[[0, 6.9], [3.6, 7.2], [7, 9.2]], [[0, 1.8], [4.2, 2.8], [7, 9.2]]], tongue: true,
    up: [[1, 1.6, 1.8], [3, 2, 5], [4.9, 1.4, 1.8], [6, 1, 1.2]], down: [[1.2, 1.6, 1.8], [4.6, 1.3, 1.9]] },
  // 4: a bull of fire: wide horns, a mane of flames, a muzzle with a ring, tusks standing up out of its jaw
  { eye: '#fff03a', head: [[0, 18.8], [5, 18.2], [8.8, 15], [9.4, 9], [8.8, 3.4], [5, 0.4], [0, 0]],
    horns: [[[[6.4, 15.6], [10, 15.6], [12.2, 18.4], [11.4, 23.4]], [1.9, 1.75, 1.3, 0.12], 'H'],
      [[[0, 17.6], [0.2, 20.6], [-0.3, 24]], [1.7, 1.25, 0.1], 'C', true], [[[2.8, 17.4], [3.3, 19.8], [2.9, 22.6]], [1.5, 1.05, 0.1], 'C']],
    eyes: [[4.7, 12.6, 2.5, 1.9, 0.5]], muzzle: [0, 7.6, 4.4, 2.5], nostril: [1.8, 7.7, 0.75, 0.55], ring: true,
    mouth: [[[0, 5.2], [4, 5], [7.4, 6.2]], [[0, 1.2], [4.6, 1.5], [7.4, 6.2]]],
    up: [[1, 1.5, 1.6], [2.9, 1.5, 1.7]], down: [[1.2, 1.5, 1.5], [3.2, 1.4, 1.5]], tusks: [[5.4, 2.6], [7.2, 4.6], [7.2, 9.6]] },
  // 5: a skull of ice: hollow sockets with a burning spark in them, icicles for hair and teeth
  { eye: '#ff1a2c', head: [[0, 20], [5.6, 19.2], [9.4, 15.2], [9.2, 10.6], [6.9, 7.6], [6.5, 3], [4.6, 0.4], [0, 0]], hollow: true,
    horns: [[[[0, 18.6], [0, 21.4], [0, 24.4]], [1.7, 1.1, 0.08], 'H', true], [[[3.4, 18.2], [4.2, 20.6], [5, 23.4]], [1.6, 1, 0.08], 'H'], [[[6.6, 16.6], [8.2, 18.6], [9.8, 21.2]], [1.5, 0.95, 0.08], 'H'], [[[8.6, 13.4], [10.4, 14.6], [12.2, 16.2]], [1.3, 0.8, 0.08], 'H']],
    eyes: [[4.2, 12.4, 2.9, 2.7, 0.35]], hole: true,
    mouth: [[[0, 5.9], [3.4, 5.9], [5.8, 6.6]], [[0, 1], [3.6, 1.2], [5.8, 6.6]]],
    up: [[0.95, 1.8, 2.6], [2.8, 1.8, 3.4], [4.5, 1.3, 2]], down: [[1.9, 1.7, 2.2], [3.6, 1.4, 2]] },
  // 6: the king of them all: a crown of horns, four eyes, a mouth from ear to ear
  { eye: '#ff1436', head: [[0, 19], [5.2, 18.4], [9.2, 14.8], [10, 9], [7.4, 2.6], [0, 0]],
    ears: [[[8, 12.6], [12.2, 15, 1], [11.4, 10], [8.6, 7]]],
    horns: [[[[5.8, 16.2], [9, 17], [11.6, 19.6], [11, 24]], [1.9, 1.8, 1.3, 0.12], 'H'],
      [[[0, 17.6], [0, 20.8], [0, 24.6]], [1.6, 1.15, 0.08], 'H', true], [[[3, 17.4], [3.8, 20], [4.8, 23]], [1.5, 1, 0.08], 'H']],
    eyes: [[4.2, 13.4, 2.6, 2, 0.5], [6.5, 9.9, 1.5, 1.15, 0.45]], gem: [0, 15.6, 1.1, 1.5],
    mouth: [[[0, 7.6], [4.4, 7], [8.6, 8.6]], [[0, 1.2], [5, 2.2], [8.6, 8.6]]], tongue: true,
    up: [[1, 1.8, 2.6], [2.9, 1.9, 3.8], [4.8, 1.6, 2.5], [6.4, 1.3, 2], [7.5, 0.9, 1.2]], down: [[1.9, 1.7, 2.3], [3.9, 1.6, 2.5], [5.7, 1.2, 1.9]] },
];

const clamp01 = (x) => Math.max(0, Math.min(1, x));
// a smooth line through points, n steps between each two; a sharp corner where a point has a third number
function smooth(pts, n, closed = false) {
  const out = [], N = pts.length, at = (i) => (closed ? pts[(i + N) % N] : pts[Math.max(0, Math.min(N - 1, i))]);
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const p1 = at(i), p2 = at(i + 1), p0 = p1[2] ? p1 : at(i - 1), p3 = p2[2] ? p2 : at(i + 2);
    for (let k = 0; k < n; k++) {
      const t = k / n, a = -t + 2 * t * t - t * t * t, b = 2 - 5 * t * t + 3 * t * t * t, c = t + 4 * t * t - 3 * t * t * t, d = -t * t + t * t * t;
      out.push([0, 1].map((q) => (p0[q] * a + p1[q] * b + p2[q] * c + p3[q] * d) / 2));
    }
  }
  if (!closed) out.push(pts[N - 1].slice(0, 2));
  return out;
}
const mirrored = (pts) => pts.map(([x, y]) => [-x, y]);
const oval = (x, y, w, h, n = 18, tilt = 0) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2, u = Math.cos(a) * w, v = Math.sin(a) * h;
  return [x + u * Math.cos(tilt) - v * Math.sin(tilt), y + u * Math.sin(tilt) + v * Math.cos(tilt)];
});
const area = (l) => l.reduce((s, [x, y], i) => { const [X, Y] = l[(i + 1) % l.length]; return s + x * Y - X * y; }, 0);
const turned = (l) => (area(l) < 0 ? [...l].reverse() : l);   // (always anticlockwise)
// an outline grown outwards by d
function grown(loop, d) {
  const l = turned(loop), N = l.length;
  return l.map((p, i) => {
    const a = l[(i + N - 1) % N], b = l[(i + 1) % N], dx = b[0] - a[0], dy = b[1] - a[1], k = Math.hypot(dx, dy) || 1;
    return [p[0] + (dy / k) * d, p[1] - (dx / k) * d];
  });
}

// what a face is made of, worked out once: its head's outline and every flat shape behind it
const known = [];
function plan(i) {
  if (known[i]) return known[i];
  const f = FACES[i], half = smooth([[-f.head[1][0], f.head[1][1]], ...f.head, [-f.head[f.head.length - 2][0], f.head[f.head.length - 2][1]]], 5).slice(5, -5);
  // (the half from the crown to the chin, then the other one back up)
  const head = turned([...half, ...mirrored(half).slice(1, -1).reverse()]);
  const mid = [0, (f.head[0][1] + f.head[f.head.length - 1][1]) / 2];
  const ears = (f.ears || []).flatMap((e) => { const s = smooth(e, 4, true); return [turned(s), turned(mirrored(s))]; });
  const horns = f.horns.flatMap(([path, r, c, one]) => {
    const line = smooth(path, 4), rs = line.map((_, k) => { const t = (k / (line.length - 1)) * (r.length - 1), a = Math.min(r.length - 2, Math.floor(t)); return r[a] + (r[a + 1] - r[a]) * (t - a); });
    return one ? [{ line, rs, c }] : [{ line, rs, c }, { line: mirrored(line), rs, c }];
  });
  const balls = f.ball ? [turned(oval(...f.ball, 16)), turned(oval(-f.ball[0], ...f.ball.slice(1), 16))] : [];
  // the shadow of it all: the head, the ears and the horns, each a little bigger
  const back = [grown(head, EDGE_OUT), ...[...ears, ...balls].map((e) => grown(e, EDGE_OUT * 0.7)), ...horns.map(({ line, rs }) => {
    const L = [], R = [], n = line.length;
    line.forEach((p, k) => {
      const a = line[Math.max(0, k - 1)], b = line[Math.min(n - 1, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = rs[k] + EDGE_OUT * 0.6;
      L.push([p[0] - (dy / l) * w, p[1] + (dx / l) * w]); R.push([p[0] + (dy / l) * w, p[1] - (dx / l) * w]);
      if (k === n - 1) L.push([p[0] + (dx / l) * w, p[1] + (dy / l) * w]);
    });
    return turned([...L, ...R.reverse()]);
  })];
  return (known[i] = { head, mid, ears, horns, balls, back });
}

const lighter = (hex, k) => new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), k);
const LIGHT = new THREE.Vector3(-0.35, 0.72, 0.6).normalize(), SHINE = new THREE.Vector3(-0.2, 0.42, 0.88).normalize();
const WHITE = new THREE.Color('#ffffff');

// Puts the face of a level (1..6) into v (Voxels drawn with a plain, self-lit material).
// at: the middle of its chin's lower edge; up, out: which way it stands and looks; size: how big one of its
// 24 parts is; deep: how far it stands out (times that); light, horn, edge: its colours; lite: with half the
// triangles, where it is only seen from further off
export function addFace(v, level, { at, up = [0, 1, 0], out = [0, 0, 1], size = 1, deep = 1, light, horn = '#ffffff', edge = '#1a0a18', lite = false }) {
  const i = Math.max(0, Math.min(FACES.length - 1, level - 1)), f = FACES[i], { head, mid, ears, horns, balls, back } = plan(i);
  const A = lighter(light, i === 3 ? 0.1 : 0.26), B = new THREE.Color(light).multiplyScalar(0.5), dark = new THREE.Color('#12030a'), eye = new THREE.Color(f.eye);
  const col = { A, B, C: lighter(light, 0.6), H: lighter(horn, 0.1) };
  const O = new THREE.Vector3(...at), U = new THREE.Vector3(...up), Z = new THREE.Vector3(...out), R = U.clone().cross(Z);
  const p = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color();

  // One smooth piece: pts [x, y, z], tris, paint(k): the colour of corner k (or one colour). Its light is
  // baked in: lit from above, a shine on it (shine: how strong), its own glow (glow: 1 = no shadows)
  const piece = (pts, tris, paint, { shine = 0.35, glow = 0 } = {}) => {
    const base = v.positions.length / 3, N = pts.map(() => new THREE.Vector3()), a = new THREE.Vector3(), b = new THREE.Vector3();
    for (const [q, r, s] of tris) {
      a.set(pts[r][0] - pts[q][0], pts[r][1] - pts[q][1], pts[r][2] - pts[q][2]); b.set(pts[s][0] - pts[q][0], pts[s][1] - pts[q][1], pts[s][2] - pts[q][2]);
      a.cross(b); N[q].add(a); N[r].add(a); N[s].add(a);
    }
    pts.forEach(([x, y, z], k) => {
      const m = N[k].normalize();
      p.copy(O).addScaledVector(R, x * size).addScaledVector(U, y * size).addScaledVector(Z, z * size * deep);
      n.set(0, 0, 0).addScaledVector(R, m.x).addScaledVector(U, m.y).addScaledVector(Z, m.z);
      const lit = 0.42 + 0.66 * clamp01(m.dot(LIGHT) * 0.85 + 0.15);
      c.copy(paint.isColor ? paint : paint(k)).multiplyScalar(lit + (1 - lit) * glow).lerp(WHITE, shine * clamp01(m.dot(SHINE)) ** 24);
      v.positions.push(p.x, p.y, p.z); v.normals.push(n.x, n.y, n.z); v.uvs.push(0.484, 0.516); v.colors.push(c.r, c.g, c.b);
    });
    for (const [q, r, s] of tris) v.indices.push(base + q, base + r, base + s);
  };

  // how far out the head's dome is at x, y (0 beside it)
  const M = head.length;
  const dome = (x, y) => {
    const dx = x - mid[0], dy = y - mid[1];
    let t = 0;
    for (let k = 0; k < M; k++) {   // (the outline's side that lies that way from the middle)
      const [ax, ay] = head[k], [bx, by] = head[(k + 1) % M], ex = bx - ax, ey = by - ay, px = ax - mid[0], py = ay - mid[1];
      const D = dx * ey - dy * ex;
      if (Math.abs(D) < 1e-9) continue;
      const s = (px * ey - py * ex) / D, w = (px * dy - py * dx) / D;
      if (s > 0 && w >= -1e-6 && w <= 1 + 1e-6) { t = 1 / s; break; }
    }
    return EDGE + DOME * Math.pow(Math.max(0, 1 - t ** 3), 0.62);
  };

  // a rounded patch on the head (or beside it): its outline, how far it lies over the skin, how much it bulges
  const patch = (loop, lift, puff, paint, opts = {}) => {
    let l = turned(loop);
    if (lite && l.length < 16 && l.length > 8) l = l.filter((_, k) => k % 2 === 0);
    const N = l.length, rings = lite && (opts.rings?.length ?? 3) > 2 ? (opts.rings?.length > 4 ? [0.5, 0.82, 1] : [0.72, 1]) : opts.rings || [0.45, 0.8, 1], cx = opts.mid?.[0] ?? l.reduce((s, q) => s + q[0], 0) / N, cy = opts.mid?.[1] ?? l.reduce((s, q) => s + q[1], 0) / N;
    const z = opts.z || dome, pts = [[cx, cy, z(cx, cy) + lift + puff]], ts = [0], tris = [];
    for (const t of rings) for (const [x, y] of l) {
      const X = cx + (x - cx) * t, Y = cy + (y - cy) * t;
      pts.push([X, Y, z(X, Y) + lift + puff * Math.sqrt(Math.max(0, 1 - t * t))]); ts.push(t);
    }
    if (!opts.open) for (const [x, y] of l) { pts.push([x, y, Math.max(0, z(x, y) - 0.5)]); ts.push(1); }   // (its side, down into the skin)
    const R0 = rings.length + (opts.open ? 0 : 1);
    for (let k = 0; k < N; k++) {
      const j = (k + 1) % N;
      tris.push([0, 1 + k, 1 + j]);
      for (let r = 0; r < R0 - 1; r++) { const a = 1 + r * N, b = a + N; tris.push([a + k, b + k, b + j], [a + k, b + j, a + j]); }
    }
    piece(pts, tris, paint.isColor ? paint : (k) => paint(ts[k], pts[k][1]), opts);
  };

  // a round rod along pts [x, y, z], thick rs: horns, teeth, brows, lips. flat: how thick it is front to back
  const rod = (line, rs, paint, { sides = 8, flat = 1, ...opts } = {}) => {
    if (lite) sides = Math.max(4, Math.ceil(sides * 0.6));
    if (lite && line.length > 6) { const keep = (_, k) => k % 2 === 0 || k === line.length - 1; rs = rs.filter(keep); line = line.filter(keep); }
    const pts = [], tris = [], T = line.length;
    line.forEach((q, k) => {
      const a = line[Math.max(0, k - 1)], b = line[Math.min(T - 1, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      for (let s = 0; s < sides; s++) { const w = (s / sides) * Math.PI * 2; pts.push([q[0] + (dy / l) * Math.cos(w) * rs[k], q[1] - (dx / l) * Math.cos(w) * rs[k], q[2] + Math.sin(w) * rs[k] * flat]); }
    });
    for (let k = 0; k < T - 1; k++) for (let s = 0; s < sides; s++) { const a = k * sides + s, b = k * sides + ((s + 1) % sides); tris.push([a, a + sides, b + sides], [a, b + sides, b]); }
    // (both ends closed)
    for (const [k, turn] of [[0, 1], [T - 1, 0]]) for (let s = 1; s < sides - 1; s++) { const a = k * sides; tris.push(turn ? [a, a + s, a + s + 1] : [a, a + s + 1, a + s]); }
    piece(pts, tris, paint.isColor ? paint : (k) => paint(Math.floor(k / sides) / (T - 1)), opts);
  };

  // the dark plate behind it all
  const rim = new THREE.Color(edge);
  for (const l of back) plate(l, 0, EDGE, (pts, tris) => piece(pts, tris, rim, { shine: 0, glow: 1 }));

  // the horns behind the head, ringed towards the root; the ears; the head
  for (const { line, rs, c: k } of horns) {
    const base = col[k], deepC = base.clone().multiplyScalar(0.62);
    rod(line.map(([x, y]) => [x, y, EDGE + 0.9]), rs, (t) => (k === 'H' && t < 0.7 && Math.round(t * (line.length - 1)) % 2 ? deepC : base), { sides: 9, shine: 0.6, glow: 0.15 });
  }
  const side = () => EDGE;
  for (const e of ears) {
    patch(e, 0.5, 0.5, A, { z: side });
    const cx = e.reduce((s, q) => s + q[0], 0) / e.length, cy = e.reduce((s, q) => s + q[1], 0) / e.length;
    patch(e.map(([x, y]) => [cx + (x - cx) * 0.62, cy + (y - cy) * 0.62]), 1, 0.12, B, { z: side, shine: 0 });
  }
  for (const l of balls) patch(l, 0.6, 1.5, col.H, { z: side, shine: 0.8, glow: 0.2, rings: [0.4, 0.7, 0.9, 1] });
  const low = A.clone().lerp(B, 0.45), mix = new THREE.Color();
  patch(head, 0, 0, (t, y) => mix.copy(low).lerp(A, clamp01(y / 13)), { rings: [0.3, 0.55, 0.74, 0.87, 0.95, 1], mid, shine: 0.3 });

  const both = (fn) => { fn(1); fn(-1); };
  // the mouth: deep and dark with a red glow in its middle, a tongue, a lip all round
  const cols = lite ? 6 : 9, top = smooth(f.mouth[0], 5), bot = smooth(f.mouth[1], 5);
  const yAt = (line, x) => { for (let k = 1; k < line.length; k++) if (x <= line[k][0]) { const [ax, ay] = line[k - 1], [bx, by] = line[k]; return ay + (by - ay) * ((x - ax) / (bx - ax || 1)); } return line[line.length - 1][1]; };
  const wide = top[top.length - 1][0], pts = [], tris = [], rows = 4, heat = [];
  for (let k = -cols; k <= cols; k++) for (let r = 0; r <= rows; r++) {
    const x = (wide * k) / cols, yb = yAt(bot, Math.abs(x)), yt = yAt(top, Math.abs(x)), y = yb + ((yt - yb) * r) / rows;
    pts.push([x, y, dome(x, y) + 0.06]); heat.push((1 - Math.abs(k) / cols) * (1 - Math.abs(r / rows - 0.45) * 2));
  }
  for (let k = 0; k < cols * 2; k++) for (let r = 0; r < rows; r++) { const a = k * (rows + 1) + r, b = a + rows + 1; tris.push([a, b, b + 1], [a, b + 1, a + 1]); }
  const hot = new THREE.Color('#8a0a1c');
  piece(pts, tris, (k) => mix.copy(dark).lerp(hot, clamp01(heat[k])), { shine: 0, glow: 1 });
  if (f.tongue) { const y = yAt(bot, 0), h = (yAt(top, 0) - y) * 0.3; patch(oval(0, y + h * 0.95, wide * 0.36, h, 14), 0.12, 0.35, new THREE.Color('#ff4a68'), { glow: 0.3 }); }
  const lip = [...mirrored(top).reverse(), ...top.slice(1)], under = [...mirrored(bot).reverse(), ...bot.slice(1)];
  for (const l of [lip, under]) rod(l.map(([x, y]) => [x, y, dome(x, y) + 0.1]), l.map(() => 0.42), B, { sides: 5, shine: 0.2 });
  // the teeth: round, pointed, a little darker at the gum
  const gum = new THREE.Color('#d8c79a'), tooth = (t) => mix.copy(gum).lerp(WHITE, clamp01(t * 2.2));
  const bite = (line, dir) => ([x, w, h]) => both((s) => {
    const y = yAt(line, x) - dir * 0.25, z = dome(x, y) + 0.5, X = x * s;
    rod([[X, y, z], [X, y + dir * h * 0.45, z + 0.12], [X, y + dir * h, z]], [w / 2, w * 0.36, 0.05], tooth, { sides: 7, flat: 0.75, glow: 0.45, shine: 0.3 });
  });
  f.up.forEach(bite(top, -1)); f.down.forEach(bite(bot, 1));
  if (f.tusks) both((s) => { const l = smooth(f.tusks, 4); rod(l.map(([x, y]) => [x * s, y, dome(x, y) + 1]), l.map((_, k) => 1.05 * (1 - k / (l.length - 1)) + 0.06), tooth, { glow: 0.3, shine: 0.5 }); });

  // the nose: a round one, a bull's muzzle with a ring through it, or a skull's hole
  if (f.nose) patch(oval(...f.nose), 0.2, 1.3, low, { shine: 0.6 });
  if (f.muzzle) {
    patch(oval(...f.muzzle, 22), 0.15, 0.9, col.C, { shine: 0.4 });
    both((s) => patch(oval(f.nostril[0] * s, ...f.nostril.slice(1), 12), 0.95, 0, dark, { shine: 0, glow: 1 }));
    const l = Array.from({ length: 13 }, (_, k) => { const a = Math.PI * (1 + k / 12); return [Math.cos(a) * 1.35, 6.9 + Math.sin(a) * 1.5, dome(0, 6) + 1.25]; });
    rod(l, l.map(() => 0.3), new THREE.Color('#ffe27a'), { sides: 6, shine: 0.8, glow: 0.3 });
  }
  if (f.hole) patch(turned([[0, 10], [1.3, 7.7], [0.7, 7.1], [0, 7.5], [-0.7, 7.1], [-1.3, 7.7]]), 0.1, 0, dark, { shine: 0, glow: 1 });
  if (f.gem) patch(oval(...f.gem, 14), 0.25, 0.8, eye, { shine: 1, glow: 0.5 });

  // the eyes: a dark socket, a shining dome, bright round the slit of its pupil, a glint; a heavy brow over it
  const hotEye = eye.clone().lerp(new THREE.Color('#ffd83a'), 0.6);
  const look = (x, y, w, h, tilt, brow) => {
    const s = Math.sign(x) || 1, a = tilt * s * 0.55;
    patch(oval(x, y, w * 1.24, h * 1.26, 20, a), 0.1, 0, dark, { shine: 0, glow: 1 });
    const k = f.hollow ? 0.5 : 1, W = w * k, H = h * k, lift = 0.22, puff = 0.95 * k + 0.2;
    patch(oval(x, y, W, H, 18, a), lift, puff, (t) => mix.copy(hotEye).lerp(eye, clamp01(t * 1.5 - 0.35)), { rings: [0.35, 0.65, 0.88, 1], glow: 0.7, shine: 0.3 });
    patch(oval(x - 0.1 * s, y - 0.05, W * 0.2, H * 0.74, 12), lift + puff * 1.02, 0.1, dark, { shine: 0, glow: 1, rings: [0.6, 1] });
    patch(oval(x - W * 0.34, y + H * 0.34, W * 0.17, H * 0.17, 8), lift + puff, 0.06, WHITE, { shine: 0, glow: 1, rings: [1] });
    if (!brow) return;
    const l = smooth([[-w * 1.18, -h * 0.02], [-w * 0.2, h * 0.86], [w * 1.25, h * 1.06]].map(([q, r]) => [q, r]), 4);
    rod(l.map(([q, r]) => { const X = Math.abs(x) + q * Math.cos(tilt * 0.5) - r * Math.sin(tilt * 0.5), Y = y + q * Math.sin(tilt * 0.5) + r * Math.cos(tilt * 0.5); return [X * s, Y, dome(X, Y) + 0.85]; }),
      l.map((_, q) => h * (0.2 + 0.24 * Math.sin((Math.PI * (q + 1.2)) / (l.length + 1.2)))), B, { sides: 7, shine: 0.45 });
  };
  for (const [x, y, w, h, tilt] of f.eyes) both((s) => look(x * s, y, w, h, tilt, true));
  if (f.third) look(...f.third, 0, false);
  return v;
}

// a flat plate of an outline from z0 to z1: put(points, triangles) for its two faces and its side
function plate(loop, z0, z1, put) {
  const N = loop.length, flat = THREE.ShapeUtils.triangulateShape(loop.map(([x, y]) => new THREE.Vector2(x, y)), []);
  put(loop.map(([x, y]) => [x, y, z1]), flat);
  put(loop.map(([x, y]) => [x, y, z0]), flat.map(([a, b, c]) => [a, c, b]));
  const pts = [...loop.map(([x, y]) => [x, y, z0]), ...loop.map(([x, y]) => [x, y, z1])], tris = [];
  for (let k = 0; k < N; k++) { const j = (k + 1) % N; tris.push([k, j, j + N], [k, j + N, k + N]); }
  put(pts, tris);
}

// the outline of a face laid flat, t thick from y up (the jumping mat's rim)
export function faceSlab(level, { size, y, t, z = 0 }) {
  const v = new Voxels(), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (const l of plan(Math.max(0, Math.min(FACES.length - 1, level - 1))).back) plate(grown(l, 0.35), 0, t, (pts, tris) => {
    // (laid on its back: its up is z, its front is y, its right is -x; every corner lit by the way its piece looks)
    const base = v.positions.length / 3, P = pts.map(([px, py, pz]) => [-px * size, y + pz, z + py * size]), N = P.map(() => new THREE.Vector3());
    for (const [q, r, s] of tris) {
      a.set(P[r][0] - P[q][0], P[r][1] - P[q][1], P[r][2] - P[q][2]); b.set(P[s][0] - P[q][0], P[s][1] - P[q][1], P[s][2] - P[q][2]); a.cross(b);
      N[q].add(a); N[r].add(a); N[s].add(a);
      v.indices.push(base + q, base + r, base + s);
    }
    P.forEach((q, k) => { N[k].normalize(); v.positions.push(...q); v.normals.push(N[k].x, N[k].y, N[k].z); v.uvs.push(0.484, 0.516); v.colors.push(1, 1, 1); });
  });
  return v.geometry();
}

// the great heads of all the frames share one material: they glow through the mist (it takes them only far off)
let headMat = null;
export function headMesh(v) {
  if (!headMat) {
    // (transparent only so that it is drawn after the smoke in the sky, which would cover the highest ones)
    headMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true });
    headMat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n#ifdef USE_FOG\nvFogDepth *= 0.35;\n#endif'); };
    headMat.customProgramCacheKey = () => 'monster-head';
    headMat.dispose = () => {};   // (shared: a frame that is rebuilt must not throw it away)
  }
  const m = new THREE.Mesh(v.geometry(), headMat);
  m.renderOrder = 4;
  return m;
}

// a face as a mesh of its own (userData.solid: see util/flatten.js)
export function faceMesh(v) {
  const m = new THREE.Mesh(v.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  m.userData.solid = true;
  return m;
}
