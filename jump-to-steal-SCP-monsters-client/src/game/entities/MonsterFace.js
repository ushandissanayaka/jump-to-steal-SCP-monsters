// The monster faces of a player's base: the treadmill's display, the jumping mat itself and the great
// head in front of the frame's top floor. Six of them, one for every level (FACES), each scarier than the
// one before, in the level's own light colours, all blocky.
//
// A face is drawn with a few shapes on a grid of 24 x 24 cubes (one half, mirrored). Cubes of one colour
// lying together become one block, with only the sides that can be seen: a whole face is a few hundred
// triangles, needs no picture and joins the mesh it is put in, so it costs next to nothing to draw.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';

const N = 24, HALF = 12;
export const FACE_SIZE = N;     // cubes across and up
// what each letter is: how far it stands out (cubes). A, B: skin and its shade, H: horns, C: a light mark,
// K: the dark of the mouth and the eye sockets, E: eye, P: pupil, W: tooth, O: the dark edge behind it all
const OUT = { O: 0.45, K: 0.6, B: 0.95, A: 1.25, C: 1.45, E: 1.15, P: 1.35, W: 1.6, H: 1.7 };

// shapes: [letter, [x, y], ...] x: 0 (the middle) .. 12, y: 0 (the chin) .. 24; a later one lies over the ones before
// pointed teeth, two cubes wide at the gum and one at the tip, at each x; h: their length (below 0: hanging down)
const slab = (l, x, y, w, h) => [l, [x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const teeth = (y, h, xs) => xs.flatMap((x) => { const g = Math.sign(h) * Math.ceil(Math.abs(h) / 2); return [slab('W', x, y, 2, g), slab('W', x, y + g, 1, h - g)]; });
const FACES = [
  // 1: a grinning slime ghoul with two feelers
  { eye: '#ff2436', shapes: [
    ['H', [3, 18], [5, 18], [7, 23], [5, 23]], ['H', [5, 21], [9, 21], [9, 24], [5, 24]],
    ['A', [0, 2], [5, 2], [9, 5], [10, 10], [9, 16], [5, 20], [0, 20]], ['B', [0, 1], [6, 2], [9, 5], [6, 4], [0, 3]], ['A', [2, 0], [4, 0], [4, 3], [2, 3]], ['A', [6, 0], [8, 1], [8, 4], [6, 4]],
    ['K', [1, 11], [7.5, 16], [8.5, 13], [6, 10], [2, 9.5]], ['E', [2, 11], [7, 15], [7.5, 12.5], [5.5, 10.6], [2.6, 10.3]], ['P', [4, 11], [5.4, 11], [5.4, 14], [4, 13]],
    ['K', [0, 3], [4, 3], [8, 5], [9, 9], [6, 7.5], [0, 7]],
    ...teeth(8, -3, [1, 4]), ...teeth(9, -3, [7]), ...teeth(3, 2, [2]), ...teeth(4, 2, [5]) ] },
  // 2: a goblin: long torn ears, slit eyes, a jagged grin
  { eye: '#ff2a1a', shapes: [
    ['A', [7, 10], [12, 19], [11.4, 11], [8, 7]], ['B', [8, 11], [11.2, 16.5], [10.6, 12], [8.6, 9]],
    ['H', [2, 18], [5, 17], [6, 23], [4, 21]],
    ['A', [0, 0], [3, 0], [7, 4], [9, 9], [8, 15], [5, 19], [0, 20]], ['B', [0, 15.5], [2, 14], [7, 18], [4, 17.6], [0, 17]],
    ['K', [1, 10], [8, 15.5], [7.6, 11], [4, 9]], ['E', [2, 10.4], [7.4, 14.6], [7, 11.4], [4, 9.8]], ['P', [4, 10], [5, 10], [5, 13.4], [4, 12]],
    ['K', [0, 9], [1.2, 7.8], [0, 7.6]],
    ['K', [0, 2], [3, 2], [7, 6], [8, 9], [5, 7], [0, 6]],
    ...teeth(7, -3, [1, 4]), ...teeth(8, -2, [6]), ...teeth(2, 2, [2]) ] },
  // 3: a three-eyed demon, great horns curling in, two long fangs
  { eye: '#f4ff3a', shapes: [
    ['H', [5, 15], [9, 14], [12, 18], [11.6, 22], [8.6, 24], [9.6, 20.5], [8, 18], [5, 18]],
    ['A', [0, 1], [3, 1], [7, 4], [9, 9], [9, 14], [6, 18], [0, 19]], ['A', [8, 8], [11, 12], [9, 13]], ['B', [2, 1], [7, 4], [9, 9], [7, 6], [3, 3]],
    slab('K', 0, 13, 2, 5), slab('K', 2, 14, 1, 3), slab('E', 0, 14, 2, 3), slab('P', 0, 15, 1, 1),
    ['K', [1.6, 9.6], [8.4, 14.4], [8, 10], [4.4, 8.4]], ['E', [2.6, 9.8], [7.8, 13.4], [7.3, 10.4], [4.6, 9.2]], ['P', [4.6, 9], [5.7, 9], [5.7, 13], [4.6, 12]],
    ['K', [0, 2], [3, 2], [7, 5], [7.4, 8], [3.6, 7], [0, 6.4]],
    ...teeth(8, -6, [4]), ...teeth(7, -2, [1]), ...teeth(2, 2, [1]) ] },
  // 4: a bull of fire: wide horns, a heavy brow, tusks standing up out of its jaw
  { eye: '#fff24a', shapes: [
    ['H', [6, 13], [10, 13], [12, 17], [11.8, 23], [10.2, 18.5], [8, 17], [6, 17]],
    ['C', [0, 18], [1.4, 18], [0, 24]], ['C', [2, 17], [4.4, 17], [4, 22]],
    ['A', [0, 0], [6, 0], [9, 3], [9, 9], [8, 16], [4, 18.4], [0, 18]],
    ['B', [0, 12], [1.4, 11.4], [8.4, 15.4], [8, 17], [4, 17], [0, 14.6]], ['C', [6, 1], [8, 4], [7, 4.4], [6, 3]],
    ['K', [1.4, 9.4], [8, 13.6], [8, 10], [4, 8]], ['E', [2.4, 9.6], [7.4, 12.6], [7.2, 10.2], [4, 8.8]], ['P', [4, 9], [5.2, 9], [5.2, 12], [4, 11]],
    ['K', [1, 7.4], [2.8, 8.4], [2.8, 6.8]],
    ['K', [0, 1.4], [5, 1.4], [8, 4], [7, 6.4], [0, 5.8]],
    ...teeth(6, -2, [0, 3]), slab('W', 5, 2, 3, 3), ...teeth(5, 5, [6]), ...teeth(1, 2, [1]) ] },
  // 5: a skull of ice: hollow sockets with a cold spark in them, icicles for hair and teeth
  { eye: '#ff2030', shapes: [
    ['H', [0, 18], [2, 18], [0, 24]], ['H', [2, 18], [5, 17.4], [4.6, 23]], ['H', [5, 17], [8, 15], [8.6, 21.4]], ['H', [8, 14], [9.8, 11], [11.8, 17]],
    ['A', [0, 5], [6, 5], [7, 8], [9.4, 10], [9.6, 15], [7, 18.4], [0, 19.4]], ['A', [0, 0], [5, 0], [6.6, 3], [6.6, 6], [0, 6]], ['B', [6.6, 7.4], [9.4, 10], [9.4, 12], [7, 10]], ['C', [2, 16.4], [6, 15.6], [5, 17.6], [2, 18]],
    ['K', [1.2, 9.4], [2, 13], [6.6, 15.4], [8.6, 12.6], [7, 9.4], [4, 8.4]], ['E', [3.4, 10.6], [6.4, 12.8], [6.6, 11], [4.6, 9.8]], ['C', [4.7, 10.7], [5.7, 10.7], [5.7, 11.9], [4.7, 11.9]],
    ['K', [0, 9.6], [1, 7], [0, 6.6]],
    ['K', [0, 1], [4.6, 1], [6, 3], [6, 5.8], [0, 5.8]],
    ...teeth(6, -3, [0]), ...teeth(6, -4, [3]), ...teeth(1, 2, [1, 4]) ] },
  // 6: the king of them all: a crown of horns, four eyes, a mouth from ear to ear
  { eye: '#ff1c3c', shapes: [
    ['H', [0, 18], [2, 18], [0, 24]], ['H', [2, 18], [5, 17], [5.4, 23]], ['H', [5, 16], [9, 13], [12, 18], [11.4, 24], [9.6, 19], [6, 18]],
    ['A', [0, 0], [4, 0], [8, 3], [10, 8], [9.6, 14], [6, 18], [0, 18.6]], ['A', [9, 6], [12, 12], [9, 12]], ['B', [0, 14.4], [1.4, 13], [8, 17], [5, 17.4], [0, 16.6]], ['C', [0, 16.6], [1, 17.4], [0, 18.6]],
    ['K', [1.4, 11.4], [7.8, 16], [8, 13], [4.4, 10.6]], ['E', [2.4, 11.6], [7.2, 15], [7.2, 12.8], [4.6, 11.2]], ['P', [4.5, 11.4], [5.5, 11.4], [5.5, 14.4], [4.5, 13]],
    ['K', [3.4, 8.6], [9, 12], [8.8, 9.6], [6, 8]], ['E', [4.6, 8.8], [8.5, 11], [8.2, 9.6], [6.2, 8.6]],
    ['K', [0, 1], [4, 1], [8.4, 4.4], [9.6, 8.6], [6, 7.2], [0, 7.4]],
    ...teeth(8, -4, [1, 4]), ...teeth(9, -3, [7]), ...teeth(1, 3, [2]), ...teeth(3, 2, [5]) ] },
];

const inside = (pts, x, y) => {
  let on = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) on = !on;
  }
  return on;
};

// the blocks of a face: [letter, x, y, w, h] (x: from the middle, y: from the chin), worked out once
const known = [];
function blocks(i) {
  if (known[i]) return known[i];
  const grid = Array.from({ length: N + 2 }, () => new Array(N + 2).fill(null));   // (one more all round for the edge)
  for (const [letter, ...pts] of FACES[i].shapes) {
    for (let r = 0; r < N; r++) for (let c = 0; c < HALF; c++) if (inside(pts, c + 0.5, r + 0.5)) grid[r + 1][HALF + 1 + c] = grid[r + 1][HALF - c] = letter;
  }
  const out = [], at = (r, c) => grid[r]?.[c];
  const gather = (cell) => {
    const done = grid.map((row) => row.map(() => false));
    for (let r = 0; r < N + 2; r++) for (let c = 0; c < N + 2; c++) {
      const l = cell(r, c);
      if (!l || done[r][c]) continue;
      let w = 1, h = 1;
      while (c + w < N + 2 && cell(r, c + w) === l && !done[r][c + w]) w++;
      const row = (y) => { for (let k = 0; k < w; k++) if (cell(y, c + k) !== l || done[y][c + k]) return false; return true; };
      while (r + h < N + 2 && row(r + h)) h++;
      for (let y = 0; y < h; y++) for (let k = 0; k < w; k++) done[r + y][c + k] = true;
      out.push([l, c - HALF - 1, r - 1, w, h]);
    }
  };
  gather((r, c) => at(r, c) || null);
  gather((r, c) => (at(r, c) || at(r - 1, c) || at(r + 1, c) || at(r, c - 1) || at(r, c + 1) ? 'O' : null));
  return (known[i] = out);
}

const lighter = (hex, k) => new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), k);
// a face's colours: light: its light colour (the level's glow), horn: its horns
function paints(i, light, horn, edge) {
  return { A: lighter(light, i === 3 ? 0.14 : 0.32), B: new THREE.Color(light).multiplyScalar(0.62), C: lighter(light, 0.75), H: lighter(horn, 0.12), K: new THREE.Color('#14040c'), E: new THREE.Color(FACES[i].eye), P: new THREE.Color('#0a0206'), W: new THREE.Color('#ffffff'), O: new THREE.Color(edge) };
}

const V = (a) => new THREE.Vector3(...a);
// Puts the face of a level (1..6) into v (Voxels drawn with a plain, self-lit material).
// at: the middle of its chin's lower edge; up, out: which way it stands and looks; size: a cube's side;
// deep: how far it stands out (times a cube); light, horn, edge: its colours
export function addFace(v, level, { at, up = [0, 1, 0], out = [0, 0, 1], size = 1, deep = 1, light, horn = '#ffffff', edge = '#1a0a18' }) {
  const i = Math.max(0, Math.min(FACES.length - 1, level - 1)), col = paints(i, light, horn, edge);
  const O = V(at), U = V(up), Z = V(out), R = U.clone().cross(Z), p = new THREE.Vector3();
  const quad = (pts, n, c, k0, k1) => {
    const base = v.positions.length / 3;
    pts.forEach(([x, y, z], q) => {
      p.copy(O).addScaledVector(R, x * size).addScaledVector(U, y * size).addScaledVector(Z, z * size * deep);
      const k = q < 2 ? k0 : k1;
      v.positions.push(p.x, p.y, p.z); v.normals.push(n.x, n.y, n.z); v.uvs.push(0.484, 0.516);
      v.colors.push(c.r * k, c.g * k, c.b * k);
    });
    v.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  const L = R.clone().negate(), D = U.clone().negate(), B = Z.clone().negate();
  for (const [l, x, y, w, h] of blocks(i)) {
    const c = col[l], z = OUT[l], X = x + w, Y = y + h, z0 = l === 'O' ? 0 : OUT.O;
    const lit = (yy) => (l === 'A' || l === 'H' || l === 'B' ? 0.78 + (0.26 * yy) / N : 1);   // (a little darker towards the chin)
    quad([[x, y, z], [X, y, z], [X, Y, z], [x, Y, z]], Z, c, lit(y), lit(Y));
    quad([[X, y, z], [X, y, z0], [X, Y, z0], [X, Y, z]], R, c, 0.55, 0.6);
    quad([[x, y, z0], [x, y, z], [x, Y, z], [x, Y, z0]], L, c, 0.55, 0.6);
    quad([[x, Y, z], [X, Y, z], [X, Y, z0], [x, Y, z0]], U, c, 0.8, 0.8);
    quad([[x, y, z0], [X, y, z0], [X, y, z], [x, y, z]], D, c, 0.4, 0.4);
    if (l === 'O') quad([[X, y, 0], [x, y, 0], [x, Y, 0], [X, Y, 0]], B, c, 1, 1);
  }
  return v;
}

// the outline of a face laid flat, t thick from y up (the jumping mat's rim), one cube wider all round
export function faceSlab(level, { size, y, t, z = 0, color = '#ffffff' }) {
  const v = new Voxels();
  for (const [l, x, r, w, h] of blocks(Math.max(0, Math.min(FACES.length - 1, level - 1)))) if (l === 'O') v.box(-(x + w / 2) * size, y, z + (r + h / 2) * size, w * size, t, h * size, color, { plain: true });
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
