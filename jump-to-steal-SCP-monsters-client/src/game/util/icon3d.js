// The HUD's and the popups' icons: little models built out of simple shapes and really drawn in 3D,
// each once into a picture with a thick dark outline (kept from then on). The lucky blocks in the
// Shop are drawn live, turning round (liveBlock).
//
// They have a small renderer of their own, so nothing of the game's own drawing is touched. Pictures
// are made one at a time in idle moments: icon3d(name) gives '' until its picture is ready, and
// onIcon3d() says when.

import * as THREE from 'three';
import { Voxels } from './bake.js';
import { sideWork } from './sideWork.js';
import { TRAILS, GEARS } from '../../shared/shopCatalog.js';
import { BASE_SKINS } from '../../shared/worldCatalog.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const SIZE = 256;                 // the finished picture
const DRAW = 512;                 // drawn this big, then scaled down: smooth edges
const LIVE = 300;                 // a turning block
const INK = '#14101f';

let gl = null, failed = false, scene = null, camera = null;
function setup() {
  if (gl || failed) return !!gl;
  try {
    gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
  } catch (err) { failed = true; console.warn('[icon3d] no second canvas for the icons', err); return false; }
  gl.setPixelRatio(1);
  gl.setClearColor(0x000000, 0);
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#6a6a90', 2.3));
  const key = new THREE.DirectionalLight('#ffffff', 2.6); key.position.set(-4, 7, 6); scene.add(key);
  const rim = new THREE.DirectionalLight('#cfe0ff', 1.3); rim.position.set(6, 2, -5); scene.add(rim);
  camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
  return true;
}

// ---------------------------------------------------------------- shapes

const mats = new Map();
function mat(color, { glow = 0, metal = 0, alpha = 1, basic = false } = {}) {
  const k = `${color}|${glow}|${metal}|${alpha}|${basic}`;
  if (!mats.has(k)) {
    const o = { color, transparent: alpha < 1, opacity: alpha, depthWrite: alpha >= 1 };
    mats.set(k, basic ? new THREE.MeshBasicMaterial(o) : new THREE.MeshPhongMaterial({ ...o, shininess: metal ? 90 : 38, specular: metal ? '#ffffff' : '#555560', emissive: color, emissiveIntensity: 0.1 + glow }));
  }
  return mats.get(k);
}
const mesh = (geo, color, at = [0, 0, 0], rot = [0, 0, 0], opt) => {
  const m = new THREE.Mesh(geo, color?.isMaterial ? color : mat(color, opt));
  m.position.set(...at); m.rotation.set(...rot);
  return m;
};
const box = (w, h, d, color, at, rot, r = 0.06, opt) => mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), color, at, rot, opt);
const cyl = (r1, r2, h, color, at, rot, n = 28, opt) => mesh(new THREE.CylinderGeometry(r1, r2, h, n), color, at, rot, opt);
const ball = (r, color, at, s = [1, 1, 1], opt) => { const m = mesh(new THREE.SphereGeometry(r, 28, 20), color, at, [0, 0, 0], opt); m.scale.set(...s); return m; };
const ring = (r, t, color, at, rot, arc = Math.PI * 2, opt) => mesh(new THREE.TorusGeometry(r, t, 14, 48, arc), color, at, rot, opt);
const cone = (r, h, color, at, rot, n = 24, opt) => mesh(new THREE.ConeGeometry(r, h, n), color, at, rot, opt);
const group = (...kids) => { const g = new THREE.Group(); g.add(...kids.flat()); return g; };
const put = (g, at = [0, 0, 0], rot = [0, 0, 0], s = 1) => { g.position.set(...at); g.rotation.set(...rot); g.scale.setScalar(s); return g; };
// a flat outline [[x, y], ...] made thick, with a soft edge
function slab(pts, depth, color, at, rot, { bevel = 0.05, holes = [], ...opt } = {}) {
  const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 });
  geo.translate(0, 0, -depth / 2);
  return mesh(geo, color, at, rot, opt);
}
const star = (n, r1, r2, turn = Math.PI / 2) => Array.from({ length: n * 2 }, (_, i) => { const a = turn + (i * Math.PI) / n, r = i % 2 ? r2 : r1; return [Math.cos(a) * r, Math.sin(a) * r]; });
function tube(pts, r, color, opt) {
  return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 60, r, 12), color, undefined, undefined, opt);
}
// a picture painted onto a shape
function paint(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.MeshPhongMaterial({ map: t, shininess: 30, specular: '#444450', emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.25 });
}

// ---------------------------------------------------------------- parts used more than once

const cashBrick = () => {
  const g = group(
    box(2.1, 0.62, 1.16, '#27b84a', [0, 0, 0], [0, 0, 0], 0.05),
    box(0.62, 0.68, 1.23, '#ffa81a', [0, 0, 0], [0, 0, 0], 0.05),
    box(0.2, 0.02, 1.0, '#ffd86a', [-0.14, 0.345, 0], [0, 0, 0], 0.005),
  );
  for (const s of [-1, 1]) {
    g.add(cyl(0.2, 0.2, 0.03, '#7af07a', [s * 0.68, 0.312, 0]));
    g.add(box(0.5, 0.015, 0.9, '#48d868', [s * 0.68, 0.306, 0], [0, 0, 0], 0.005));
  }
  for (const y of [-0.16, 0, 0.16]) g.add(box(2.12, 0.035, 1.18, '#128a34', [0, y, 0], [0, 0, 0], 0.01));
  return g;
};
// a thick wad of notes: dark lines along its sides, a broad gold band round it
const wad = () => {
  const g = group(box(2.3, 1, 1.25, '#1fa14a', undefined, undefined, 0.05), box(0.8, 1.05, 1.31, '#ff9d1a', undefined, undefined, 0.05), box(0.8, 0.03, 1.27, '#ffc93a', [0, 0.52, 0], undefined, 0.01), box(2.26, 0.03, 1.2, '#35c862', [0, 0.495, 0], undefined, 0.01));
  for (const y of [-0.28, -0.02, 0.24]) g.add(box(2.33, 0.085, 1.28, '#0d7434', [0, y, 0], undefined, 0.02));
  for (const [x, w] of [[-0.18, 0.16], [0.08, 0.08]]) g.add(box(w, 0.02, 1.2, '#ffe9a0', [x, 0.54, 0], [0, 0.35, 0], 0.005));
  return g;
};
const wads = (list) => group(list.map((at, i) => put(wad(), at, [0, ((i * 5) % 3 - 1) * 0.1, 0])));
const bagOf = (skin = '#b8713e', top = '#a8622f', sign = '#6a3a16', tie = '#ffc02a') => {
  const pts = [[0, -0.95], [0.62, -0.92], [0.98, -0.6], [1.02, -0.2], [0.8, 0.28], [0.42, 0.62], [0.3, 0.74]].map(([x, y]) => new THREE.Vector2(x, y));
  const g = group(
    mesh(new THREE.LatheGeometry(pts, 32), skin),
    ring(0.32, 0.09, tie, [0, 0.76, 0], [Math.PI / 2, 0, 0]),
    cone(0.5, 0.52, top, [0, 1.02, 0], [Math.PI, 0, 0], 9),
  );
  const dollar = tube([[0.26, 0.24, 0], [0.06, 0.34, 0], [-0.22, 0.24, 0], [-0.16, 0.05, 0], [0.16, -0.05, 0], [0.22, -0.24, 0], [-0.06, -0.34, 0], [-0.26, -0.24, 0]], 0.055, sign);
  g.add(put(group(dollar, box(0.08, 0.9, 0.08, sign)), [0, -0.22, 1.0], [-0.12, 0, 0]));
  return g;
};
// a feathered wing going out to the +x side
function wing(colors, n = 4, len = 1.5) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const L = len * (1 - i * 0.17);
    const f = slab([[0, 0.17], [L * 0.55, 0.3], [L, 0.62], [L * 0.86, 0.06], [L * 0.4, -0.16], [0, -0.16]], 0.1, colors[i % colors.length], [0, -i * 0.3, -i * 0.07], [0, 0, 0.42 - i * 0.24]);
    g.add(f);
  }
  return g;
}
const wings = (colors, at, n, len) => {
  const a = put(wing(colors, n, len), [at[0], at[1], at[2]], [0, -0.45, 0]);
  const b = put(wing(colors, n, len), [-at[0], at[1], at[2]], [0, 0.45, 0]); b.scale.x = -1;
  // (mirrored: its faces turn inside out unless both sides are drawn)
  b.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.side = THREE.DoubleSide; } });
  return [a, b];
};
const crownOf = (gold = '#ffbe1f', gem = '#e8285e') => {
  const g = group(cyl(0.98, 0.86, 0.34, '#f08a12', [0, -0.52, 0], undefined, 40));
  const n = 5;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.PI / 2, x = Math.cos(a) * 0.9, z = Math.sin(a) * 0.9;
    g.add(slab([[-0.52, -0.5], [0.52, -0.5], [0.5, -0.1], [0, 0.62], [-0.5, -0.1]], 0.12, gold, [x, 0.02, z], [0, -a + Math.PI / 2, 0], { metal: 1 }));
    g.add(ball(0.15, i === 0 ? '#ff5a8a' : '#ff8a3a', [x, 0.72, z]));
  }
  g.add(mesh(new THREE.OctahedronGeometry(0.27), gem, [0, -0.02, 1.02], undefined, { metal: 1 }));
  return g;
};
const arrowPts = [[-1, 0.26], [0.12, 0.26], [0.12, 0.62], [1, 0], [0.12, -0.62], [0.12, -0.26], [-1, -0.26]];
// a round arrow: part of a ring, thick, with a head at its end
const roundArrow = (color, from) => {
  const outer = 1, inner = 0.5, sweep = 2.35, pts = [];
  for (let i = 0; i <= 18; i++) { const a = from + (sweep * i) / 18; pts.push([Math.cos(a) * outer, Math.sin(a) * outer]); }
  const e = from + sweep;
  pts.push([Math.cos(e) * 1.24, Math.sin(e) * 1.24], [Math.cos(e + 0.72) * 0.76, Math.sin(e + 0.72) * 0.76], [Math.cos(e) * 0.26, Math.sin(e) * 0.26]);
  for (let i = 18; i >= 0; i--) { const a = from + (sweep * i) / 18; pts.push([Math.cos(a) * inner, Math.sin(a) * inner]); }
  return slab(pts, 0.4, color, undefined, undefined, { bevel: 0.07 });
};

// ---- built out of small cubes, like the video's lucky blocks and guardians
const voxMat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 22, specular: '#33333c', emissive: '#ffffff', emissiveIntensity: 0.04 });
const vox = (build) => { const v = new Voxels(); build(v); return new THREE.Mesh(v.geometry(), voxMat); };
// rows of letters (top row first) as cubes of size u, their middle at x, the lowest row at y; pal: letter -> colour;
// deep: how thick; back(col): how far a column stands back
const pixels = (v, rows, x, y, z, u, deep, pal, back = () => 0) => rows.forEach((row, r) => [...row].forEach((ch, k) => {
  if (pal[ch]) v.box(x + (k - (row.length - 1) / 2) * u, y + (rows.length - 1 - r) * u, z - back(k), u * 1.01, u * 1.01, deep, pal[ch], { plain: true });
}));
const WING = ['..........##', '.......###o#', '.....##oo##.', '...##oo###o#', '.##oo###oo#.', '##o###oo##..', '#o##oo##.#..', '.###o##.....', '..####......', '...##.......'];
// a lucky block with wings: sides (a, dark b), wings (w, dark x), its crown, and what it wears
function winged({ a, b, w, x, crown = '#ffc21e', crownDark = '#e08a10', ball: top, eyes = 'shades', cap, smile, tint = 0.17 }) {
  return vox((v) => {
    const u = tint, z = 0.78;
    v.box(0, -0.8, 0, 1.86, 1.6, 1.5, a, { plain: true });
    for (const s of [-1, 1]) for (const y of [-0.84, 0.52]) for (const d of [-1, 1]) v.box(s * 0.8, y, d * 0.64, 0.36, 0.34, 0.36, b, { plain: true });
    // the "?" worked into its front, as an arch
    pixels(v, ['..bbbbb..', '.bb...bb.', '.b.....b.', '.........', '....bb...', '.........', '....bb...'], 0, -0.62, z, u, 0.1, { b });
    if (eyes === 'shades') pixels(v, ['#########', '####.####', '.##...##.'], 0, -0.3, z + 0.12, u * 1.12, 0.2, { '#': '#0b0b10' });
    else pixels(v, ['ggggggggg', 'gwwg.gwwg', 'gwwg.gwwg', 'gggg.gggg'], 0, -0.26, z + 0.12, u, 0.2, { g: '#ffc21e', w: '#1a1a22' });
    if (smile) pixels(v, ['#...#...#', '.###.###.'], 0, -0.68, z + 0.1, u * 0.8, 0.14, { '#': '#f4f4f8' });
    if (cap) { v.box(0, 0.8, 0, 1.96, 0.42, 1.6, cap, { plain: true }); v.box(0, 1.22, -0.05, 1.5, 0.3, 1.2, cap, { plain: true }); v.box(0.3, 0.8, 1.05, 1.3, 0.14, 0.7, '#1a6ab8', { plain: true }); }
    else {
      v.box(0, 0.8, 0, 1.2, 0.2, 1, crownDark, { plain: true });
      for (const d of [-1, 1]) pixels(v, ['..#....', '..#..#.', '#.##.#.', '#######', '#######'], 0, 1.0, d * 0.42, u, 0.17, { '#': crown });
      for (const s of [-1, 1]) pixels(v, ['#.#', '###', '###'], s * 0.51, 1.0, 0, 0.17, 0.5, { '#': crown });
      if (top) { v.box(0, 1.55, 0, 0.1, 0.6, 0.1, crownDark, { plain: true }); for (const [bw, by, bh] of [[0.3, 2.05, 0.5], [0.5, 2.15, 0.3]]) v.box(0, by, 0, bw, bh, bw, top, { plain: true }); }
    }
    for (const s of [-1, 1]) WING.forEach((row, r) => [...row].forEach((ch, k) => {
      if (ch !== '.') v.box(s * (1.0 + k * 0.135), 0.62 - r * 0.15, -0.1 - k * 0.035, 0.137, 0.152, 0.26, ch === '#' ? w : x, { plain: true });
    }));
  });
}
// a guardian of the video's kind: an angry block with legs
const angry = (v, body, dark) => {
  v.box(0, -0.55, 0, 1.7, 1.9, 1.1, body, { plain: true });
  for (const [px, py] of [[-0.6, 1], [0.1, 1.05], [0.62, 0.7], [-0.62, 0.35], [0.55, -0.1], [-0.3, -0.4]]) v.box(px, py, 0.54, 0.16, 0.16, 0.06, dark, { plain: true });
  for (const s of [-1, 1]) {
    v.box(s * 0.42, 0.46, 0.58, 0.46, 0.4, 0.1, '#ffffff', { plain: true });
    v.box(s * 0.34, 0.46, 0.64, 0.2, 0.26, 0.1, '#14101f', { plain: true });
    v.box(s * 0.42, 0.86, 0.62, 0.62, 0.16, 0.16, '#3a0a0c', { plain: true, rz: s * 0.35 });
    v.box(s * 1.02, -0.3, 0.1, 0.34, 1.0, 0.4, body, { plain: true, rz: s * 0.25 });
    v.box(s * 0.45, -1.15, 0, 0.42, 0.62, 0.46, dark, { plain: true });
    v.box(s * 0.45, -1.32, 0.16, 0.5, 0.2, 0.8, '#3a1a10', { plain: true });
  }
  v.box(0, -0.22, 0.58, 1.0, 0.44, 0.1, '#3a0a0c', { plain: true });
  for (let i = 0; i < 4; i++) { v.box(-0.36 + i * 0.24, 0.06, 0.64, 0.16, 0.18, 0.1, '#ffffff', { plain: true }); if (i < 3) v.box(-0.24 + i * 0.24, -0.22, 0.64, 0.16, 0.16, 0.1, '#ffffff', { plain: true }); }
  for (const [px, pz, h] of [[0, 0, 0.44], [-0.4, 0.1, 0.24], [0.4, -0.1, 0.28]]) v.box(px, 1.35, pz, 0.36, h, 0.5, '#3ac43a', { plain: true });
};

// ---------------------------------------------------------------- the icons
// each: () => a model (any size: the camera fits it); view: [turn, tilt] in radians

const ICONS = {
  // (seen from the front: a tub that narrows downwards, its handle folded over the middle)
  basket: [() => {
    const tub = (y0, y1, k) => [[-1.18, y1], [1.18, y1], [0.86, y0], [-0.86, y0]].map(([x, y]) => [x * k, y]);
    const g = group(
      slab(tub(-0.95, 0.42, 1), 1.1, '#f0325e', undefined, undefined, { bevel: 0.12 }),
      box(2.7, 0.34, 1.5, '#ff5a80', [0, 0.5, 0], undefined, 0.12), box(2.3, 0.1, 1.14, '#8a1034', [0, 0.66, 0], undefined, 0.03),
      box(1.9, 0.12, 0.12, '#c01846', [0, -0.12, 0.7], undefined, 0.04), box(1.7, 0.12, 0.12, '#c01846', [0, -0.52, 0.68], undefined, 0.04),
      box(0.3, 1.5, 0.16, '#b8c2d2', [0, 0.32, 0.86], undefined, 0.08, { metal: 1 }), box(0.3, 0.2, 1.5, '#dfe6f0', [0, 1.05, 0.16], undefined, 0.08, { metal: 1 }),
    );
    for (const x of [-0.72, -0.36, 0.36, 0.72]) g.add(box(0.13, 0.98, 0.1, '#a8123c', [x, -0.3, 0.68], [0, 0, x * 0.18], 0.04));
    return g;
  }, [0, 0.3]],
  // a thick wad of notes with its band, and heaps of them
  brick: [() => wad(), [-0.72, 0.5]],
  bricks3: [() => wads([[-0.55, 0, 0.5], [0.75, 0, -0.35], [0, 1.02, 0]]), [-0.7, 0.42]],
  bricks6: [() => wads([[-1.2, 0, 0.5], [0.2, 0, 0.8], [1.35, 0, -0.1], [-0.3, 0, -0.8], [-0.5, 1.02, 0.15], [0.75, 1.02, 0]]), [-0.7, 0.42]],
  bricks9: [() => wads([[-1.35, 0, 0.6], [0.1, 0, 1.1], [1.5, 0, 0.35], [-0.5, 0, -0.8], [1, 0, -1], [-0.7, 1.02, 0.3], [0.7, 1.02, 0.5], [0.4, 1.02, -0.7], [0.1, 2.04, 0]]), [-0.7, 0.4]],
  greysafe: [() => group(
    box(2.2, 2.2, 1.9, '#8494a8', undefined, undefined, 0.1), box(1.78, 1.78, 0.14, '#5c6a7e', [0, 0, 0.95], undefined, 0.06), box(1.6, 1.6, 0.16, '#a4b2c4', [0, 0, 1.0], undefined, 0.08),
    ring(0.42, 0.09, '#ffffff', [0.05, 0, 1.12], undefined, Math.PI * 2, { metal: 1 }), ...[0.78, -0.78].map((r) => box(0.13, 1.0, 0.1, '#ffffff', [0.05, 0, 1.13], [0, 0, r], 0.04)),
    ...[0.5, -0.5].map((y) => box(0.14, 0.34, 0.14, '#3e4a5c', [-0.82, y, 1.06], undefined, 0.04)),
    ...[[-1.35, -0.86, 1.1, 0.3, 3], [1.35, -0.86, 1.1, -0.3, 4], [-0.45, -0.86, 1.65, 0.1, 1], [0.5, -0.86, 1.7, -0.1, 2], [1.75, -0.86, 0.1, 0.2, 2], [0.2, 1.28, 0.1, 0.4, 1]].flatMap(([x, y, z, r, n]) => Array.from({ length: n }, (_, i) => put(cashBrick(), [x, y + i * 0.3, z], [0, r + i * 0.08, 0], 0.44))),
  ), [-0.42, 0.24]],
  warn: [() => group(slab([[-1.2, -0.95], [1.2, -0.95], [0, 1.15]], 0.3, '#ffc81e', undefined, undefined, { bevel: 0.16 }), box(0.24, 0.86, 0.2, '#2a2014', [0, -0.02, 0.32], undefined, 0.1), ball(0.16, '#2a2014', [0, -0.72, 0.34])), [-0.12, 0.06]],
  book: [() => group(
    box(1.9, 0.14, 2.5, '#1a62e0', [0, 0.32, 0], undefined, 0.06),
    box(1.9, 0.14, 2.5, '#1450c0', [0, -0.32, 0], undefined, 0.06),
    box(1.74, 0.5, 2.36, '#f4f6ff', [0.04, 0, 0], undefined, 0.02),
    ...[-0.12, 0, 0.12].map((y) => box(1.76, 0.025, 2.38, '#b8c4e0', [0.04, y, 0], undefined, 0.005)),
    cyl(0.39, 0.39, 2.5, '#2a7aff', [-0.92, 0, 0], [Math.PI / 2, 0, 0]),
    box(1.1, 0.03, 0.2, '#a8dcff', [0.05, 0.4, -0.5], undefined, 0.01), box(1.1, 0.03, 0.2, '#a8dcff', [0.05, 0.4, -0.12], undefined, 0.01),
    box(0.3, 0.05, 0.7, '#ff2a4a', [0.5, -0.04, 1.4], undefined, 0.02),
  ), [0.5, 0.75]],
  rebirth: [() => group(roundArrow('#f02a5c', 0.35), roundArrow('#c8f4ff', 0.35 + Math.PI)), [-0.4, 0.32]],
  house: [() => {
    const roof = slab([[-1.35, 0], [0, 1.2], [1.35, 0], [1.05, -0.12], [0, 0.82], [-1.05, -0.12]], 1.9, '#f02a4c', [0, 0.35, 0]);
    return group(
      slab([[-0.95, -1], [0.95, -1], [0.95, 0.35], [0, 1.18], [-0.95, 0.35]], 1.5, '#ffb01e', [0, 0, 0]),
      roof, box(0.34, 0.8, 0.34, '#c81a38', [0.66, 1.16, -0.3]),
      box(0.56, 1.02, 0.1, '#d8203c', [0.42, -0.5, 0.82]), ball(0.07, '#ffe14a', [0.24, -0.5, 0.92]),
      box(0.72, 0.62, 0.08, '#ffffff', [-0.42, -0.32, 0.82]), box(0.52, 0.42, 0.1, '#3aa8ff', [-0.42, -0.32, 0.85]),
      box(2.2, 0.16, 1.8, '#e07a12', [0, -1.02, 0]),
    );
  }, [-0.42, 0.22]],
  scroll: [() => put(group(
    cyl(0.44, 0.44, 2.5, '#f2cf94', [0, 0, 0], [0, 0, Math.PI / 2]),
    cyl(0.5, 0.5, 0.16, '#d8a862', [-1.24, 0, 0], [0, 0, Math.PI / 2]), cyl(0.5, 0.5, 0.16, '#d8a862', [1.24, 0, 0], [0, 0, Math.PI / 2]),
    cyl(0.2, 0.2, 0.2, '#8a5a24', [-1.28, 0, 0], [0, 0, Math.PI / 2]), cyl(0.2, 0.2, 0.2, '#8a5a24', [1.28, 0, 0], [0, 0, Math.PI / 2]),
    cyl(0.5, 0.5, 0.5, '#ee2a4e', [0, 0, 0], [0, 0, Math.PI / 2]), box(0.42, 0.42, 0.2, '#ff5a74', [0, 0, 0.48], [0, 0, 0.78]),
    slab([[-1.1, 0.1], [1.1, 0.1], [1.1, -0.55], [-1.1, -0.42]], 0.05, '#ffe4b4', [0, -0.2, 0.1], [0.4, 0, 0]),
  ), [0, 0, 0], [0, 0, 0.72]), [-0.5, 0.25]],
  trade: [() => group(slab(arrowPts, 0.42, '#ff9a1c', [0.12, 0.6, 0], [0, 0, 0.1], { bevel: 0.08 }), slab(arrowPts.map(([x, y]) => [-x, y]).reverse(), 0.42, '#1cb84e', [-0.12, -0.6, 0.2], [0, 0, 0.1], { bevel: 0.08 })), [-0.45, 0.3]],
  pencil: [() => put(group(
    cyl(0.32, 0.32, 1.7, '#ffb81a', [0, 0.1, 0], undefined, 6), cyl(0.335, 0.335, 0.2, '#c8d0dc', [0, 1.02, 0], undefined, 24, { metal: 1 }),
    cyl(0.33, 0.33, 0.34, '#ff5a7a', [0, 1.27, 0]), cone(0.32, 0.6, '#ffdca8', [0, -1.05, 0], [Math.PI, 0, 0], 6), cone(0.12, 0.23, '#2a2230', [0, -1.27, 0], [Math.PI, 0, 0], 12),
  ), [0, 0, 0], [0, 0, -0.7]), [-0.3, 0.2]],
  cash: [() => cashBrick(), [-0.62, 0.62]],
  cashpile: [() => {
    const g = new THREE.Group();
    [[-1.15, -0.6, 0.35], [1.15, -0.6, 0.3], [0, -0.6, 0.6], [-0.6, -0.6, -0.7], [0.65, -0.6, -0.7], [-0.62, 0.04, 0.05], [0.62, 0.04, 0.05], [0, 0.68, 0]].forEach(([x, y, z], i) => g.add(put(cashBrick(), [x, y, z], [0, (i % 3 - 1) * 0.25, 0], 0.8)));
    return g;
  }, [-0.45, 0.45]],
  moneybag: [() => group(bagOf(), ...[[-1.15, -0.72, 0.4, 0.3], [1.15, -0.72, 0.42, -0.4], [1.2, -0.3, 0.3, -0.2], [-0.5, -0.74, 1.05, 0.1], [0.62, -0.74, 1.05, -0.2]].map(([x, y, z, r]) => put(cashBrick(), [x, y, z], [0, r, 0], 0.55))), [-0.15, 0.22]],
  chest: [() => group(
    box(2.3, 0.95, 1.5, '#ff9a1c', [0, -0.35, 0], undefined, 0.08), box(2.0, 0.6, 1.56, '#0e7a3c', [0, -0.35, 0], undefined, 0.04),
    slab([[-1.2, 0], [1.2, 0], [1.2, 0.3], [0.8, 0.82], [-0.8, 0.82], [-1.2, 0.3]], 0.3, '#ffb41e', [1.02, 0.12, 0], [0, Math.PI / 2, 0]),
    slab([[-1.2, 0], [1.2, 0], [1.2, 0.3], [0.8, 0.82], [-0.8, 0.82], [-1.2, 0.3]].map(([x, y]) => [x * 0.66, y]), 2.2, '#12964a', [0, 0.12, 0], [0, Math.PI / 2, 0]),
    slab([[-1.2, 0], [1.2, 0], [1.2, 0.3], [0.8, 0.82], [-0.8, 0.82], [-1.2, 0.3]], 0.3, '#ffb41e', [-1.02, 0.12, 0], [0, Math.PI / 2, 0]),
    box(0.5, 0.5, 0.2, '#ffe14a', [0, 0.08, 0.84]), box(0.14, 0.22, 0.24, '#7a4408', [0, 0.05, 0.86]),
    ...[[-1.3, -0.7, 0.9, 0.3], [0, -0.7, 1.2, 0], [1.3, -0.7, 0.9, -0.3], [1.35, -0.35, 0.8, 0.1]].map(([x, y, z, r]) => put(cashBrick(), [x, y, z], [0, r, 0], 0.5)),
  ), [-0.4, 0.35]],
  crown: [() => crownOf(), [0, 0.18]],
  shield: [() => {
    const p = (k) => [[0, 1.2], [0.55, 0.98], [1, 0.95], [1, -0.1], [0.72, -0.72], [0, -1.22], [-0.72, -0.72], [-1, -0.1], [-1, 0.95], [-0.55, 0.98]].map(([x, y]) => [x * k, y * k]);
    return group(slab(p(1), 0.3, '#7a22f0', undefined, undefined, { bevel: 0.1 }), slab(p(0.78), 0.34, '#ffffff', [0, 0, 0.06]), slab(p(0.64), 0.38, '#1a86ff', [0, 0, 0.1]), slab([[0, 0.72], [0.6, 0.55], [0.6, 0], [0, 0]], 0.02, '#6ac0ff', [0, 0, 0.36], undefined, { bevel: 0.01 }));
  }, [-0.38, 0.12]],
  snow: [() => {
    const g = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const arm = group(box(0.2, 1.2, 0.2, '#8ae4ff', [0, 0.62, 0]), box(0.15, 0.5, 0.17, '#c8f6ff', [0.17, 0.9, 0], [0, 0, -0.8]), box(0.15, 0.5, 0.17, '#c8f6ff', [-0.17, 0.9, 0], [0, 0, 0.8]));
      arm.rotation.z = (i * Math.PI) / 3; g.add(arm);
    }
    g.add(mesh(new THREE.OctahedronGeometry(0.34), '#ffffff'));
    return g;
  }, [-0.4, 0.2]],
  gift: [() => group(
    box(1.8, 1.3, 1.8, '#ff3a5e', [0, -0.3, 0]), box(2.02, 0.4, 2.02, '#ff5a78', [0, 0.5, 0]),
    box(0.42, 1.34, 1.86, '#ffd22e', [0, -0.3, 0], undefined, 0.02), box(1.86, 1.34, 0.42, '#ffd22e', [0, -0.3, 0], undefined, 0.02),
    box(0.44, 0.43, 2.06, '#ffe25a', [0, 0.5, 0], undefined, 0.02), box(2.06, 0.43, 0.44, '#ffe25a', [0, 0.5, 0], undefined, 0.02),
    ring(0.36, 0.13, '#ffd22e', [-0.38, 1.02, 0], [0, 0, 0.4]), ring(0.36, 0.13, '#ffd22e', [0.38, 1.02, 0], [0, 0, -0.4]), ball(0.2, '#fff07a', [0, 0.84, 0]),
  ), [-0.6, 0.35]],
  paw: [() => group(ball(0.72, '#ff9a3c', [0, -0.35, 0], [1.1, 0.9, 0.5]), ...[[-0.86, 0.3], [-0.32, 0.72], [0.32, 0.72], [0.86, 0.3]].map(([x, y]) => ball(0.3, '#ffb45e', [x, y, 0], [0.9, 1.15, 0.7]))), [-0.35, 0.1]],
  coil: [() => {
    const pts = []; for (let i = 0; i <= 80; i++) { const a = (i / 80) * Math.PI * 8; pts.push([Math.cos(a) * 0.68, -0.85 + (i / 80) * 1.7, Math.sin(a) * 0.68]); }
    const t = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 260, 0.13, 10), '#4ad8ff', undefined, undefined, { metal: 1 });
    return group(t, cyl(0.92, 0.92, 0.2, '#8a3aff', [0, 0.98, 0]), cyl(0.92, 0.92, 0.2, '#5a1ad8', [0, -0.98, 0]));
  }, [-0.3, 0.32]],
  shoe: [() => {
    const side = [[-1.2, -0.3], [-1.2, 0.62], [-0.9, 0.78], [-0.36, 0.72], [-0.2, 0.4], [0.35, 0.14], [1, 0.02], [1.26, -0.12], [1.24, -0.36]];
    return group(slab(side, 0.72, '#ff3a5a', undefined, undefined, { bevel: 0.12 }), box(2.6, 0.24, 1.02, '#ffffff', [0.02, -0.5, 0], undefined, 0.1), slab([[-0.7, -0.1], [0.1, 0.06], [0.55, -0.06], [0.1, -0.16]], 0.98, '#ffd22e', [0, 0.12, 0], undefined, { bevel: 0.01 }),
      ...[-0.02, 0.22, 0.46].map((x, i) => box(0.09, 0.09, 0.7, '#ffffff', [x, 0.48 - i * 0.13, 0], [0, 0, -0.4])));
  }, [-0.5, 0.28]],
  trail: [() => group(...['#ff3a4a', '#ff9a1c', '#ffe14a', '#3ad84a', '#2a9aff', '#a04aff'].map((c, i) => ring(1.3 - i * 0.15, 0.085, c, [0, -0.4, 0], undefined, Math.PI)), slab(star(5, 0.46, 0.2), 0.2, '#ffe14a', [1.0, -0.42, 0.1], [0, 0, 0.2])), [-0.35, 0.15]],
  bolt: [() => slab([[0.35, 1.25], [-0.75, -0.12], [-0.08, -0.12], [-0.4, -1.25], [0.78, 0.26], [0.1, 0.26]], 0.4, '#ffd21e', undefined, undefined, { bevel: 0.09 }), [-0.45, 0.15]],
  potion: [() => group(ball(0.86, '#2ee05a', [0, -0.3, 0]), cyl(0.3, 0.42, 0.62, '#aaf4c0', [0, 0.62, 0]), cyl(0.4, 0.4, 0.14, '#e4fff0', [0, 0.92, 0]), cyl(0.26, 0.26, 0.34, '#b8713e', [0, 1.1, 0]), slab(star(4, 0.36, 0.13), 0.08, '#ffffff', [0, -0.28, 0.86])), [-0.2, 0.2]],
  carpet: [() => {
    const geo = new THREE.BoxGeometry(2.6, 0.12, 1.5, 26, 1, 1), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.sin(p.getX(i) * 2.6) * 0.18);
    geo.computeVertexNormals();
    const m = paint(256, 128, (c, w, h) => { const q = c.createLinearGradient(0, 0, w, 0); ['#ff3a4a', '#ff9a1c', '#ffe14a', '#3ad84a', '#2a9aff', '#a04aff'].forEach((x, i) => q.addColorStop(i / 5, x)); c.fillStyle = q; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffe14a'; c.lineWidth = 12; c.strokeRect(8, 8, w - 16, h - 16); });
    return mesh(geo, m);
  }, [-0.5, 0.6]],
  ghost: [() => group(ball(0.86, '#e8f0ff', [0, 0.3, 0]), cyl(0.86, 0.92, 0.95, '#e8f0ff', [0, -0.18, 0]), ...[0, 1, 2, 3, 4, 5, 6].map((i) => ball(0.27, '#e8f0ff', [Math.cos(i * 0.9) * 0.66, -0.68, Math.sin(i * 0.9) * 0.66])), ball(0.15, '#1a1428', [-0.3, 0.36, 0.76], [0.8, 1.3, 0.6]), ball(0.15, '#1a1428', [0.3, 0.36, 0.76], [0.8, 1.3, 0.6])), [-0.25, 0.1]],
  backpack: [() => group(box(1.7, 1.9, 0.9, '#ff8a1c', [0, 0, 0], undefined, 0.3), box(1.3, 0.86, 0.4, '#ffb04a', [0, -0.42, 0.5], undefined, 0.14), box(1.76, 0.6, 0.98, '#e06a0a', [0, 0.62, 0.02], undefined, 0.24), box(0.3, 0.36, 0.2, '#ffe14a', [0, 0.34, 0.56]), ring(0.3, 0.08, '#8a3a04', [0, 1.0, 0])), [-0.45, 0.2]],
  clock: [() => group(cyl(1, 1, 0.34, '#ff3a5a', undefined, [Math.PI / 2, 0, 0], 40), cyl(0.8, 0.8, 0.38, '#ffffff', undefined, [Math.PI / 2, 0, 0], 40), box(0.12, 0.56, 0.08, '#1a1428', [0, 0.24, 0.22]), box(0.42, 0.12, 0.08, '#1a1428', [0.18, 0, 0.22]), ball(0.28, '#ffd22e', [-0.66, 0.95, 0]), ball(0.28, '#ffd22e', [0.66, 0.95, 0])), [-0.4, 0.1]],
  egghatch: [() => group(ball(0.9, '#fff4d8', [0, 0, 0], [0.86, 1.15, 0.86]), ...[[0.4, 0.4], [-0.35, 0.05], [0.25, -0.45], [-0.3, 0.7]].map(([x, y]) => ball(0.18, '#ff8a3a', [x, y, 0.66], [1, 1, 0.5])), put(slab([[0.35, 1.25], [-0.75, -0.12], [-0.08, -0.12], [-0.4, -1.25], [0.78, 0.26], [0.1, 0.26]], 0.4, '#ffd21e'), [0.75, -0.5, 0.7], [0, 0, 0], 0.55)), [-0.2, 0.15]],
  lock: [() => group(box(1.5, 1.2, 0.7, '#ffbe1f', [0, -0.35, 0], undefined, 0.16, { metal: 1 }), ring(0.5, 0.14, '#c8d0dc', [0, 0.28, 0], undefined, Math.PI, { metal: 1 }), cyl(0.14, 0.14, 0.2, '#4a2c04', [0, -0.25, 0.32], [Math.PI / 2, 0, 0]), box(0.12, 0.36, 0.2, '#4a2c04', [0, -0.46, 0.32])), [-0.35, 0.15]],
  speedbox: [() => group(box(1.5, 1.5, 1.5, '#2a8aff', undefined, undefined, 0.12), slab([[0.35, 1.25], [-0.75, -0.12], [-0.08, -0.12], [-0.4, -1.25], [0.78, 0.26], [0.1, 0.26]].map(([x, y]) => [x * 0.55, y * 0.55]), 0.1, '#ffe14a', [0, 0, 0.8]), slab([[0.35, 1.25], [-0.75, -0.12], [-0.08, -0.12], [-0.4, -1.25], [0.78, 0.26], [0.1, 0.26]].map(([x, y]) => [x * 0.55, y * 0.55]), 0.1, '#ffe14a', [0.8, 0, 0], [0, Math.PI / 2, 0])), [-0.6, 0.35]],
  bat: [() => put(group(cyl(0.34, 0.15, 1.9, '#e0a05a', [0, 0.5, 0]), ball(0.34, '#e0a05a', [0, 1.45, 0], [1, 0.6, 1]), cyl(0.15, 0.14, 0.7, '#d8203c', [0, -0.75, 0]), cyl(0.24, 0.24, 0.12, '#8a4a1a', [0, -1.12, 0])), [0, 0, 0], [0, 0, -0.75]), [-0.2, 0.2]],
  // ---- the screen's own icons (the ones of the video)
  bluebook: [() => put(group(
    box(1.9, 0.16, 2.5, '#3a9cff', [0, 0.34, 0], undefined, 0.07),
    box(1.9, 0.16, 2.5, '#1a6ad8', [0, -0.34, 0], undefined, 0.07),
    box(1.72, 0.52, 2.34, '#f4fbff', [0.05, 0, 0], undefined, 0.02),
    ...[-0.13, 0, 0.13].map((y) => box(1.74, 0.028, 2.36, '#a8d4f0', [0.05, y, 0], undefined, 0.005)),
    cyl(0.42, 0.42, 2.5, '#2aa8ff', [-0.92, 0, 0], [Math.PI / 2, 0, 0]),
    box(0.16, 0.03, 2.42, '#8ae0ff', [-0.62, 0.43, 0], undefined, 0.01),
    box(0.86, 0.04, 0.2, '#e4faff', [0.2, 0.43, -0.62], undefined, 0.01), box(0.86, 0.04, 0.2, '#e4faff', [0.2, 0.43, -0.24], undefined, 0.01),
  ), [0, 0, 0], [0, 0, 0]), [-0.42, 0.98]],
  spin: [() => group(roundArrow('#ff5ab4', 0.35), roundArrow('#ffffff', 0.35 + Math.PI)), [-0.22, 0.2]],
  starter: [() => group(
    put(bagOf('#e6a878', '#f2c09a', '#a85a3a', '#ffd21e'), [0, 0.35, 0], [0, 0, -0.08], 1.12),
    ...[[-1.35, -0.72, 0.3, 0.3], [1.35, -0.72, 0.3, -0.35], [-1.3, -0.36, 0.1, 0.1], [1.32, -0.36, 0.1, -0.15], [1.2, 0.0, -0.1, 0.2], [-0.72, -0.76, 1.1, 0.15], [0.12, -0.8, 1.35, -0.05], [0.92, -0.76, 1.08, -0.25], [0.95, -0.42, 1.0, 0.1], [-1.2, 0.0, -0.2, -0.2]]
      .map(([x, y, z, r]) => put(cashBrick(), [x, y, z], [0, r, 0], 0.56)),
  ), [-0.1, 0.24]],
  purplecoil: [() => {
    const pts = []; for (let i = 0; i <= 120; i++) { const a = (i / 120) * Math.PI * 11; pts.push([Math.cos(a) * 0.78, -1.45 + (i / 120) * 2.9, Math.sin(a) * 0.78]); }
    const t = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 380, 0.15, 12), '#a52aff', undefined, undefined, { metal: 1, glow: 0.25 });
    return put(group(t, ball(0.17, '#d88aff', pts[0]), ball(0.17, '#d88aff', pts[120])), [0, 0, 0], [0, 0, -0.95]);
  }, [0, 0.42]],
  safe: [() => group(
    box(2.5, 2.4, 0.2, '#0c6a16', [0, 0.1, -0.85], undefined, 0.05),
    box(0.24, 2.5, 1.9, '#2ec02e', [-1.25, 0.1, 0], undefined, 0.08), box(0.24, 2.5, 1.9, '#1f9a22', [1.25, 0.1, 0], undefined, 0.08),
    box(2.7, 0.24, 1.9, '#4ade3a', [0, 1.3, 0], undefined, 0.08), box(2.7, 0.24, 1.9, '#1f9a22', [0, -1.12, 0], undefined, 0.08),
    // the door, open to the right
    put(group(box(1.5, 2.2, 0.2, '#34c832', [0.75, 0, 0], undefined, 0.07), box(1.3, 2.0, 0.08, '#dfe8ee', [0.75, 0, -0.12], undefined, 0.03), cyl(0.3, 0.3, 0.12, '#d8e4ea', [0.75, 0, 0.14], [Math.PI / 2, 0, 0], 24, { metal: 1 }), box(0.62, 0.1, 0.1, '#ffffff', [0.75, 0, 0.22])), [1.2, 0.1, 0.95], [0, -0.72, 0]),
    ...[[-0.55, -0.8, 0.1, 0], [0.45, -0.8, 0.1, 0.1], [-0.5, -0.45, 0, 0.1], [0.4, -0.45, 0, -0.1], [-0.45, -0.1, -0.1, 0], [0.35, -0.1, -0.1, 0.12], [-0.2, 0.25, -0.1, -0.1], [-0.1, 0.6, -0.15, 0.1],
      [-1.35, -1.08, 1.35, 0.3], [-0.5, -1.08, 1.6, -0.1], [0.5, -1.08, 1.7, 0.15], [1.45, -1.08, 1.5, -0.3], [-0.15, -0.76, 1.35, 0.2], [0.75, -0.76, 1.4, -0.2]].map(([x, y, z, r]) => put(cashBrick(), [x, y, z], [0, r, 0], 0.5)),
  ), [-0.36, 0.26]],
  magnet: [() => {
    const u = []; for (let i = 0; i <= 24; i++) { const a = Math.PI + (i / 24) * Math.PI; u.push([Math.cos(a) * 1.2, Math.sin(a) * 1.2]); }
    u.push([1.2, 0.8], [0.44, 0.8]); for (let i = 24; i >= 0; i--) { const a = Math.PI + (i / 24) * Math.PI; u.push([Math.cos(a) * 0.44, Math.sin(a) * 0.44]); } u.push([-0.44, 0.8], [-1.2, 0.8]);
    return group(slab(u, 0.72, '#e8174e', undefined, undefined, { bevel: 0.07 }), ...[-1, 1].map((s) => box(0.92, 0.66, 0.88, '#c4f2fb', [s * 0.82, 1.06, 0], undefined, 0.07)));
  }, [-0.34, 0.2]],
  vipcard: [() => {
    const card = paint(192, 256, (c, w, h) => {
      const q = c.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#ffc08a'); q.addColorStop(0.5, '#ff9a5a'); q.addColorStop(1, '#ffb47a'); c.fillStyle = q; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,255,255,0.22)'; c.beginPath(); c.moveTo(0, 150); c.lineTo(150, 0); c.lineTo(192, 0); c.lineTo(0, 200); c.fill();
      c.fillStyle = '#d2602a'; c.font = "900 84px 'Montserrat', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('VIP', w / 2, h / 2 + 6);
    });
    const burst = [[-1.5, 0.5], [-0.9, 1.0], [-0.5, 1.75], [0.35, 1.45], [1.1, 1.8], [1.2, 0.95], [1.75, 0.55], [1.3, 0.0], [1.65, -0.75], [0.95, -0.9], [0.7, -1.7], [0, -1.35], [-0.8, -1.75], [-0.95, -0.95], [-1.7, -0.7], [-1.25, -0.05]];
    const flat = (at, color) => slab([[-0.62, -0.38], [0.62, -0.38], [0.74, 0.46], [0.32, 0.1], [0, 0.62], [-0.32, 0.1], [-0.74, 0.46]], 0.2, color, at, [0, 0, 0.42], { bevel: 0.05, metal: 1 });
    return group(slab(burst, 0.16, '#c4123e', undefined, undefined, { bevel: 0.05 }), slab(burst.map(([x, y]) => [x * 0.8 + 0.12, y * 0.8]), 0.16, '#e82a58', [0, 0, 0.12], undefined, { bevel: 0.03 }),
      put(group(box(1.62, 2.16, 0.16, '#ff9a5a', undefined, undefined, 0.07), mesh(new THREE.PlaneGeometry(1.5, 2.04), card, [0, 0, 0.085])), [0, -0.08, 0.36], [0, 0, -0.14]),
      flat([-0.72, 1.12, 0.6], '#ffc21e'), ball(0.1, '#ff4a7a', [-0.94, 1.7, 0.66]), ball(0.09, '#ff4a7a', [-1.42, 1.3, 0.66]), ball(0.09, '#ff4a7a', [-0.28, 1.86, 0.66]),
      ...[[1.18, 1.05, 0.4], [-1.18, -0.35, 0.34], [1.0, -1.05, 0.42]].map(([x, y, r]) => slab(star(4, r, r * 0.26), 0.08, '#ffffff', [x, y, 0.6], undefined, { bevel: 0.02, glow: 0.6 })));
  }, [-0.14, 0.04]],
  cashheap: [() => {
    const g = new THREE.Group();
    // (stacks of notes, higher towards the back)
    [[-1.5, 0.5, 2], [-0.6, 1.0, 2], [0.5, 1.0, 3], [1.45, 0.45, 3], [-0.95, -0.2, 4], [0.05, -0.1, 5], [1.05, -0.35, 6], [-0.3, -1.0, 6], [0.6, -1.05, 7]].forEach(([x, z, n], s) => {
      for (let i = 0; i < n; i++) g.add(put(cashBrick(), [x, i * 0.36, z], [0, 0.5 + ((s * 7 + i * 5) % 5 - 2) * 0.05, 0], 0.56));
    });
    return g;
  }, [-0.35, 0.34]],
  littleman: [() => group(
    box(0.8, 0.72, 0.7, '#ffd23a', [0, 0.95, 0], undefined, 0.2), box(0.94, 0.86, 0.5, '#2ab8a0', [0, 0.12, 0], undefined, 0.08),
    box(0.34, 0.86, 0.42, '#ffd23a', [-0.72, 0.2, 0], [0, 0, -0.5], 0.1), box(0.34, 0.86, 0.42, '#ffd23a', [0.72, 0.2, 0], [0, 0, 0.5], 0.1),
    box(0.4, 0.8, 0.46, '#8ad83a', [-0.26, -0.66, 0], [0, 0, -0.12], 0.08), box(0.4, 0.8, 0.46, '#8ad83a', [0.26, -0.66, 0], [0, 0, 0.12], 0.08),
    ball(0.07, '#1a1428', [-0.17, 1.02, 0.35]), ball(0.07, '#1a1428', [0.17, 1.02, 0.35]), box(0.3, 0.06, 0.06, '#1a1428', [0, 0.78, 0.35], undefined, 0.02),
  ), [-0.2, 0.08]],
  tentacles: [() => {
    const arm = (s, z, k) => tube([[s * 0.7, -0.75, z], [s * 1.35, -0.95, z + 0.1], [s * 1.85, -0.3, z], [s * 1.6, 0.45, z], [s * 1.9, 1.1 * k, z], [s * 2.35, 1.15 * k, z], [s * 2.3, 0.78 * k, z]], 0.21, '#157a4e', { metal: 1 });
    const eye = group(ball(0.4, '#ffd21e', [0, 0, 0], [1.25, 0.85, 0.35], { glow: 0.5 }), ball(0.2, '#0a0c08', [0, 0, 0.1], [0.5, 1.45, 0.4]));
    const rim = [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]];
    return group(cube('#0f5a3a'), ...rim.map(([x, y]) => box(0.46, 0.46, 0.2, '#0a3a28', [x * 0.82, y * 0.82, 0.86], undefined, 0.05)),
      ...rim.map(([x, y]) => ball(0.09, '#ffd21e', [x * 0.82, y * 0.82, 0.98], undefined, { glow: 0.5 })), box(1.8, 0.14, 1.8, '#1f9a62', [0, 0.88, 0]), box(1.8, 0.14, 1.8, '#0a3a28', [0, -0.88, 0]),
      slab([[-0.6, 0], [0, 0.52], [0.6, 0], [0, -0.52]], 0.08, '#062418', [0, 0, 0.87]), put(eye, [0, 0, 0.98]), put(group(ball(0.24, '#ffd21e', [0, 0, 0], [0.3, 0.9, 1.2], { glow: 0.5 })), [0.88, 0.1, 0]),
      arm(-1, 0.3, 1), arm(1, 0.3, 1), arm(-1, -0.6, 1.35), arm(1, -0.6, 1.35));
  }, [-0.3, 0.2]],
  // base skins
  galaxy: [() => {
    const g = group(ball(0.36, '#ffffff', undefined, undefined, { glow: 0.7 }), ball(0.52, '#ffb0ff', undefined, undefined, { alpha: 0.5, glow: 0.6 }));
    for (let arm = 0; arm < 2; arm++) for (let i = 0; i < 26; i++) { const t = i / 25, a = arm * Math.PI + t * 4.2, r = 0.42 + t * 0.95; g.add(ball(0.21 * (1 - t * 0.7), i % 3 ? '#b03aff' : '#ff7af0', [Math.cos(a) * r, Math.sin(a) * r, 0], undefined, { glow: 0.5 })); }
    for (const [x, y] of [[-0.6, 0.85], [0.95, -0.55], [0.7, 0.75]]) g.add(slab(star(4, 0.22, 0.07), 0.06, '#ffffff', [x, y, 0.2], undefined, { bevel: 0.01, glow: 0.6 }));
    return g;
  }, [-0.35, 0.35]],
  halo: [() => group(...wings(['#ffffff', '#d8ecff'], [0.24, 0.1, 0], 5, 1.35), ring(0.42, 0.1, '#ffc81e', [0, 0.95, 0], [1.25, 0, 0], Math.PI * 2, { metal: 1 })), [0, 0.1]],
  hourglass: [() => group(cyl(0.95, 0.95, 0.22, '#2a6aff', [0, 1.12, 0]), cyl(0.95, 0.95, 0.22, '#2a6aff', [0, -1.12, 0]), cone(0.72, 1.05, '#aee4ff', [0, 0.52, 0], [Math.PI, 0, 0], 28, { alpha: 0.45 }), cone(0.72, 1.05, '#aee4ff', [0, -0.52, 0], undefined, 28, { alpha: 0.45 }), cone(0.5, 0.7, '#ffb01e', [0, 0.36, 0], [Math.PI, 0, 0]), cone(0.58, 0.55, '#ffc84a', [0, -0.75, 0]), ...[0, 1, 2].map((i) => cyl(0.08, 0.08, 2.2, '#5a9aff', [Math.cos(i * 2.1 + 0.5) * 0.8, 0, Math.sin(i * 2.1 + 0.5) * 0.8]))), [-0.2, 0.16]],
  chip: [() => { const g = group(box(1.5, 1.5, 0.4, '#0c3a14', undefined, undefined, 0.08), box(0.8, 0.8, 0.5, '#2dff10', undefined, undefined, 0.05, { glow: 0.4 })); for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) g.add(box(0.13, 0.34, 0.14, '#7aff5a', [i * 0.28, s * 0.88, 0]), box(0.34, 0.13, 0.14, '#7aff5a', [s * 0.88, i * 0.28, 0])); return g; }, [-0.45, 0.35]],
  flame: [() => { const f = (k) => [[0, -1], [0.62, -0.72], [0.82, -0.1], [0.56, 0.42], [0.42, 0.14], [0.2, 0.72], [-0.12, 1.25], [-0.2, 0.62], [-0.5, 0.3], [-0.82, -0.16], [-0.6, -0.74]].map(([x, y]) => [x * k, y * k]); return group(slab(f(1), 0.4, '#ff2a12', undefined, undefined, { bevel: 0.1 }), slab(f(0.7), 0.5, '#ff9a1c', [0, -0.22, 0]), slab(f(0.4), 0.6, '#fff07a', [0, -0.42, 0], undefined, { glow: 0.3 })); }, [-0.35, 0.1]],
  sun: [() => group(ball(0.72, '#ffd21e', undefined, undefined, { glow: 0.3 }), ...Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5; return cone(0.22, 0.52, i % 2 ? '#ffb01e' : '#fff07a', [Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0], [0, 0, a - Math.PI / 2]); })), [-0.35, 0.15]],
  tree: [() => group(cyl(0.18, 0.3, 1, '#8a5a2a', [0, -0.8, 0]), ball(0.66, '#3ac84a', [0, 0.1, 0]), ball(0.5, '#5ae060', [0.55, -0.1, 0.1]), ball(0.5, '#2aa83a', [-0.55, -0.1, 0.1]), ball(0.46, '#6af070', [0.05, 0.62, 0.1]), ball(0.15, '#8affff', [0.3, 0.3, 0.6], undefined, { glow: 0.6 }), ball(0.15, '#8affff', [-0.4, 0.1, 0.52], undefined, { glow: 0.6 })), [-0.2, 0.15]],
  // ---- the screen's buttons and windows of the video of 29 December
  bucket: [() => {
    const tub = (y0, y1) => slab([[-1.22, y1], [1.22, y1], [0.88, y0], [-0.88, y0]], 1.15, '#d81e48', undefined, undefined, { bevel: 0.12 });
    return group(tub(-0.95, 0.42), box(2.8, 0.32, 1.6, '#f03a60', [0, 0.5, 0], undefined, 0.1), box(2.36, 0.12, 1.2, '#7a0a28', [0, 0.65, 0], undefined, 0.03),
      box(1.5, 0.14, 0.06, '#ff7a94', [-0.3, 0.52, 0.8], undefined, 0.02), ...[-0.72, 0, 0.72].map((x) => box(0.14, 0.9, 0.08, '#a8123c', [x, -0.3, 0.71], [0, 0, x * 0.18], 0.03)),
      ...[-1, 1].map((s) => box(0.2, 1.1, 0.2, '#8fb4c8', [s * 1.05, 1.0, -0.2], [0.25, 0, s * 0.1], 0.06, { metal: 1 })), box(2.3, 0.22, 0.24, '#a8d0e0', [0, 1.52, -0.34], undefined, 0.08, { metal: 1 }));
  }, [-0.3, 0.46]],
  arrows: [() => group(slab(arrowPts, 0.42, '#2a9cff', [0.34, 0.52, -0.1], [0, 0, 0.12], { bevel: 0.08 }), slab(arrowPts.map(([x, y]) => [-x, y]).reverse(), 0.42, '#ff9a14', [-0.34, -0.52, 0.2], [0, 0, 0.12], { bevel: 0.08 })), [-0.4, 0.28]],
  turn: [() => group(roundArrow('#e0203e', 0.35), roundArrow('#d4f2fa', 0.35 + Math.PI)), [-0.3, 0.5]],
  goarrow: [() => slab(arrowPts, 0.4, '#ffffff', undefined, undefined, { bevel: 0.09 }), [-0.35, 0.2]],
  here: [() => slab(arrowPts.map(([x, y]) => [-x, y]).reverse(), 0.4, '#ff9a14', undefined, undefined, { bevel: 0.09 }), [0.3, 0.2]],
  tick: [() => slab([[-1.05, 0.05], [-0.6, 0.5], [-0.25, 0.12], [0.65, 0.95], [1.08, 0.5], [-0.25, -0.82]], 0.36, '#2fd04a', undefined, undefined, { bevel: 0.08 }), [-0.3, 0.2]],
  cross: [() => group(box(0.5, 2.1, 0.4, '#ff3a44', undefined, [0, 0, 0.785], 0.1), box(0.5, 2.1, 0.4, '#ff3a44', undefined, [0, 0, -0.785], 0.1)), [-0.3, 0.2]],
  blueshoe: [() => {
    const side = [[-1.2, -0.3], [-1.24, 0.72], [-0.9, 1.0], [-0.42, 0.86], [-0.2, 0.44], [0.35, 0.16], [1, 0.02], [1.26, -0.12], [1.24, -0.36]];
    return group(slab(side, 0.72, '#2a8cff', undefined, undefined, { bevel: 0.13 }), box(2.66, 0.28, 1.06, '#bfe4ff', [0.02, -0.5, 0], undefined, 0.12), box(2.5, 0.1, 1.08, '#6ab8f0', [0.02, -0.44, 0], undefined, 0.04),
      slab([[-0.95, -0.02], [-0.1, 0.16], [0.5, -0.08], [-0.1, -0.12]], 1.0, '#8ad0ff', [0, 0.14, 0], undefined, { bevel: 0.01 }), ...[0, 0.24, 0.48].map((x, i) => box(0.1, 0.1, 0.72, '#ffffff', [x, 0.5 - i * 0.13, 0], [0, 0, -0.4])));
  }, [-0.5, 0.34]],
  calendar: [() => {
    const page = paint(256, 256, (c) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#26304e'; c.font = "900 168px 'Montserrat', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('31', 128, 138); });
    return group(box(2.2, 2.2, 0.34, '#dfe4f2', undefined, undefined, 0.14), mesh(new THREE.PlaneGeometry(1.96, 1.5), page, [0, -0.26, 0.18]), box(2.26, 0.66, 0.44, '#f0404e', [0, 0.86, 0], undefined, 0.12), ...[-0.55, 0.55].map((x) => box(0.24, 0.6, 0.3, '#f4f6ff', [x, 1.22, 0.05], undefined, 0.08)));
  }, [-0.22, 0.12]],
  jail: [() => {
    const bar = (w, h, at) => box(w, h, w > h ? 0.13 : 0.13, '#3c4150', at, undefined, 0.04, { metal: 1 });
    return put(group(vox((v) => angry(v, '#e01c22', '#a80e16')), ...[-1.35, -0.81, -0.27, 0.27, 0.81, 1.35].map((x) => bar(0.13, 3.7, [x, 0.1, 1.02])), bar(3.3, 0.16, [0, 1.62, 1.02]), bar(3.3, 0.16, [0, -1.42, 1.02])), [0, 0, 0], [0, 0, -0.07]);
  }, [-0.2, 0.08]],
  clover: [() => {
    const leaf = (r, k, c, z) => { const pts = []; for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2, x = 16 * Math.sin(a) ** 3, y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a); pts.push([(x / 17) * k, ((y + 17) / 17) * k * 0.86]); } return slab(pts.slice(0, 24), 0.26, c, [0, 0, z], [0, 0, r], { bevel: 0.06 }); };
    return group(...[0, 1, 2, 3].flatMap((i) => [leaf((i * Math.PI) / 2 + 0.785, 0.86, '#2f9a48', 0), leaf((i * Math.PI) / 2 + 0.785, 0.62, '#58cc6c', 0.1)]), ball(0.2, '#2f9a48', [0, 0, 0.2]));
  }, [-0.16, 0.1]],
  vipmedal: [() => {
    const word = paint(256, 96, (c) => { c.fillStyle = '#1f8a4a'; c.fillRect(0, 0, 256, 96); c.font = "900 84px 'Montserrat', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 18; c.lineJoin = 'round'; c.strokeStyle = '#0c0c10'; c.strokeText('VIP', 128, 52); c.fillStyle = '#ffffff'; c.fillText('VIP', 128, 52); });
    const flat = [Math.PI / 2, 0, 0];
    return group(cyl(1.5, 1.5, 0.3, '#167040', undefined, flat, 48), cyl(1.38, 1.38, 0.34, '#9af0b0', undefined, flat, 48), cyl(1.24, 1.24, 0.38, '#1f8a4a', undefined, flat, 48),
      ...[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2; return slab([[0, 0], [Math.cos(a) * 1.18, Math.sin(a) * 1.18], [Math.cos(a + 0.52) * 1.18, Math.sin(a + 0.52) * 1.18]], 0.02, '#3cb868', [0, 0, 0.2], undefined, { bevel: 0 }); }),
      slab([[-0.82, -0.36], [0.82, -0.36], [0.98, 0.5], [0.42, 0.14], [0, 0.78], [-0.42, 0.14], [-0.98, 0.5]], 0.2, '#ffa81a', [0, 0.18, 0.36], undefined, { bevel: 0.06, metal: 1 }), box(1.7, 0.18, 0.3, '#f07a10', [0, -0.2, 0.38], undefined, 0.05),
      mesh(new THREE.OctahedronGeometry(0.2), '#28d870', [0, 0.26, 0.58]), mesh(new THREE.PlaneGeometry(1.2, 0.46), word, [0, -0.72, 0.4]));
  }, [-0.12, 0.05]],
  present: [() => group(
    box(1.8, 1.3, 1.8, '#3ac44a', [0, -0.3, 0]), box(2.02, 0.4, 2.02, '#52e060', [0, 0.5, 0]), box(0.42, 1.34, 1.86, '#ffb41e', [0, -0.3, 0], undefined, 0.02), box(1.86, 1.34, 0.42, '#ffb41e', [0, -0.3, 0], undefined, 0.02),
    box(0.44, 0.43, 2.06, '#ffcf3a', [0, 0.5, 0], undefined, 0.02), box(2.06, 0.43, 0.44, '#ffcf3a', [0, 0.5, 0], undefined, 0.02), ring(0.4, 0.15, '#ffb41e', [-0.42, 1.06, 0], [0, 0, 0.4]), ring(0.4, 0.15, '#ffb41e', [0.42, 1.06, 0], [0, 0, -0.4]), ball(0.22, '#ffe06a', [0, 0.86, 0]),
  ), [-0.6, 0.35]],
  autocash: [() => put(group(put(wad(), [0, 0, 0], [Math.PI / 2, 0, Math.PI / 2]), mesh(new THREE.PlaneGeometry(1.7, 0.62), paint(256, 96, (c) => { c.fillStyle = '#157a3a'; c.fillRect(0, 0, 256, 96); c.fillStyle = '#ffffff'; c.font = "900 74px 'Montserrat', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('AUTO', 128, 52); }), [0, 0.95, 0.74]), box(1.86, 0.76, 0.2, '#0c5a28', [0, 0.95, 0.62], undefined, 0.06)), [0, 0, 0]), [-0.3, 0.16]],
  rainbowbox: [() => group(cube(paint(128, 128, (c) => { const q = c.createLinearGradient(0, 0, 128, 128); ['#ff3a4a', '#ff9a1c', '#ffe81a', '#3aea4a', '#1ad0ff', '#6a5aff', '#e03aff'].forEach((x, i) => q.addColorStop(i / 6, x)); c.fillStyle = q; c.fillRect(0, 0, 128, 128); c.fillStyle = '#ffffff'; c.font = "900 96px 'Montserrat', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 64, 70); }))), [-0.55, 0.3]],
  suncoin: [() => group(slab(star(12, 1.15, 0.9), 0.3, '#ff9a14', undefined, undefined, { bevel: 0.05 }), cyl(0.72, 0.72, 0.4, '#ffc84a', undefined, [Math.PI / 2, 0, 0], 32)), [-0.3, 0.15]],
  // ---- the lobby's shops and machines
  raidmask: [() => group(
    slab([[-0.9, 0.75], [-0.3, 0.98], [0.3, 0.98], [0.9, 0.75], [1.02, 0.05], [0.72, -0.7], [0.32, -1.1], [-0.32, -1.1], [-0.72, -0.7], [-1.02, 0.05]], 0.6, '#c8142e', undefined, undefined, { bevel: 0.16 }),
    ...[-1, 1].flatMap((s) => [
      tube([[s * 0.55, 0.85, 0.1], [s * 0.95, 1.2, 0.15], [s * 1.05, 1.75, 0.1]], 0.19, '#f4e4c0'), cone(0.19, 0.42, '#ffffff', [s * 1.06, 1.94, 0.1], [0, 0, s * -0.05]),
      slab([[0.12, 0.05], [0.78, 0.42], [0.7, 0], [0.3, -0.14]].map(([x, y]) => [x * s, y]), 0.1, '#ffe14a', [0, 0.05, 0.46], undefined, { bevel: 0.03, glow: 0.7 }),
      box(0.74, 0.2, 0.24, '#7a0a1c', [s * 0.46, 0.5, 0.5], [0, 0, s * 0.5]),
      cone(0.13, 0.46, '#ffffff', [s * 0.42, -0.42, 0.52]),
    ]),
    box(0.26, 0.4, 0.3, '#e83a4a', [0, -0.08, 0.52]), box(1.06, 0.26, 0.2, '#2a0610', [0, -0.6, 0.46]),
    ...[-0.18, 0, 0.18].map((x) => box(0.15, 0.2, 0.1, '#ffffff', [x, -0.58, 0.56], undefined, 0.02)),
  ), [-0.35, 0.08]],
  raidcoin: [() => coinOf('#ffb81a', '#ffe06a', slab([[0, 0.55], [0.18, 0.12], [0.55, 0.5], [0.42, -0.2], [0, -0.55], [-0.42, -0.2], [-0.55, 0.5], [-0.18, 0.12]], 0.12, '#c8142e', [0, 0, 0.2])), [-0.5, 0.15]],
  frostcoin: [() => coinOf('#3ab8f0', '#a8f0ff', group(...[0, 1, 2].map((i) => box(0.15, 1.2, 0.14, '#ffffff', [0, 0, 0.2], [0, 0, (i * Math.PI) / 3])))), [-0.5, 0.15]],
  gem: [() => group(facet(cyl(0.62, 1.15, 0.45, '#c85aff', [0, 0.42, 0], undefined, 8)), facet(cone(1.15, 1.45, '#8a1ae8', [0, -0.53, 0], [Math.PI, 0, 0], 8)), facet(cyl(0.6, 0.62, 0.03, '#f0c8ff', [0, 0.66, 0], undefined, 8))), [0.2, 0.42]],
  gear: [() => { const pts = []; for (let i = 0; i < 32; i++) { const a = ((i + 0.5) / 32) * Math.PI * 2, r = i % 4 < 2 ? 1.15 : 0.84; pts.push([Math.cos(a) * r, Math.sin(a) * r]); } const hole = Array.from({ length: 20 }, (_, i) => [Math.cos((i / 20) * -Math.PI * 2) * 0.42, Math.sin((i / 20) * -Math.PI * 2) * 0.42]); return slab(pts, 0.4, '#7a8ca4', undefined, undefined, { holes: [hole], metal: 1, bevel: 0.06 }); }, [-0.35, 0.2]],
  // a flexed arm
  arm: [() => group(
    tube([[-1.15, -0.72, 0], [-0.5, -0.62, 0], [0.25, -0.62, 0], [0.72, -0.5, 0]], 0.4, '#ffc08a'), ball(0.6, '#ffc890', [-0.22, -0.22, 0.02], [1.25, 0.95, 0.85]), ball(0.46, '#ffb880', [0.72, -0.5, 0]),
    tube([[0.74, -0.42, 0], [0.8, 0.1, 0], [0.62, 0.62, 0.05]], 0.33, '#ffc08a'), box(0.72, 0.62, 0.62, '#ffc890', [0.5, 0.98, 0.08], [0, 0, 0.2], 0.2), ...[0, 1, 2, 3].map((i) => box(0.2, 0.17, 0.3, '#ffb074', [0.2, 1.2 - i * 0.15, 0.32], [0, 0, 0.2], 0.07)),
    box(0.5, 1.0, 0.94, '#e8202e', [-1.15, -0.7, 0], undefined, 0.12), cyl(0.37, 0.37, 0.22, '#e8202e', [0.72, 0.42, 0.02], [0, 0, 0.3]),
  ), [-0.2, 0.12]],
  workbench: [() => group(
    box(2.5, 0.3, 1.4, '#c8823e', [0, 0.1, 0]), box(2.56, 0.1, 1.46, '#e8a85a', [0, 0.28, 0]),
    ...[[-1, -0.5], [1, -0.5], [-1, 0.5], [1, 0.5]].map(([x, z]) => box(0.26, 1.15, 0.26, '#8a5226', [x, -0.6, z])), box(2, 0.18, 0.16, '#8a5226', [0, -0.72, 0.5]), box(0.9, 0.42, 0.1, '#a8662e', [0.4, -0.22, 0.7]), ball(0.07, '#ffd22e', [0.4, -0.2, 0.78]),
    put(group(cyl(0.12, 0.14, 1.6, '#ffb45e', [0, 0, 0]), box(1.05, 0.5, 0.5, '#8a9ab0', [0, 0.86, 0], undefined, 0.08, { metal: 1 }), box(0.2, 0.56, 0.56, '#5a6a80', [0.44, 0.86, 0])), [-0.35, 1.05, 0.1], [0, 0.3, 0.55]),
    put(group(box(0.55, 0.55, 0.55, '#3ab8ff')), [0.75, 0.6, 0.1], [0, 0.5, 0]),
  ), [-0.5, 0.3]],
  wheel: [() => {
    const g = group(cyl(1.25, 1.25, 0.22, '#ffbe1f', undefined, [Math.PI / 2, 0, 0], 48, { metal: 1 }), cyl(0.24, 0.24, 0.5, '#ffffff', [0, 0, 0.12], [Math.PI / 2, 0, 0]), slab([[-0.2, 0.28], [0.2, 0.28], [0, -0.3]], 0.16, '#ff2a4a', [0, 1.22, 0.28]), slab([[-0.35, 0], [0.35, 0], [0.7, -1.35], [-0.7, -1.35]], 0.2, '#6a2ad8', [0, -0.3, -0.3]), box(1.9, 0.2, 0.9, '#8a3aff', [0, -1.65, -0.2]));
    ['#ff3a4a', '#ff9a1c', '#ffe14a', '#3ad84a', '#2a9aff', '#a04aff', '#ff5ac8', '#1ad8c8'].forEach((c, i) => {
      const pts = [[0, 0]]; for (let k = 0; k <= 6; k++) { const a = ((i + k / 6) / 8) * Math.PI * 2; pts.push([Math.cos(a) * 1.1, Math.sin(a) * 1.1]); }
      g.add(slab(pts, 0.08, c, [0, 0, 0.12], undefined, { bevel: 0 }));
      const b = (i / 8) * Math.PI * 2; g.add(ball(0.07, '#ffffff', [Math.cos(b) * 1.18, Math.sin(b) * 1.18, 0.14], undefined, { glow: 0.6 }));
    });
    return g;
  }, [-0.4, 0.1]],
  plus: [() => group(box(0.6, 1.8, 0.4, '#ffffff'), box(1.8, 0.6, 0.4, '#ffffff')), [-0.3, 0.15]],
  skates: [() => group(slab([[-0.95, -0.35], [-0.95, 0.95], [-0.2, 0.95], [-0.05, 0.25], [0.75, 0.08], [1, -0.35]], 0.6, '#ffffff', undefined, undefined, { bevel: 0.12 }), box(1.2, 0.2, 0.86, '#3ab8ff', [-0.55, 0.92, 0]), ...[0.62, 0.36, 0.1].map((y) => box(0.36, 0.07, 0.86, '#3ab8ff', [-0.18, y, 0])), box(0.12, 0.4, 0.12, '#9aa8bc', [-0.62, -0.6, 0]), box(0.12, 0.4, 0.12, '#9aa8bc', [0.55, -0.6, 0]), slab([[-1.15, 0], [1.25, 0], [1.4, 0.24], [1.15, -0.16], [-1.15, -0.16]], 0.06, '#c8e8ff', [0, -0.8, 0], undefined, { metal: 1, bevel: 0.02 })), [-0.45, 0.2]],
};

// a coin with a sign on it
function coinOf(rim, middle, sign) {
  return group(cyl(1.1, 1.1, 0.3, rim, undefined, [Math.PI / 2, 0, 0], 48, { metal: 1 }), cyl(0.88, 0.88, 0.34, middle, undefined, [Math.PI / 2, 0, 0], 48), sign);
}
// a cut stone: every side its own flat face
function facet(m) { const g = m.geometry.toNonIndexed(); g.computeVertexNormals(); m.geometry.dispose(); m.geometry = g; m.material = m.material.clone(); m.material.shininess = 90; m.material.specular.set('#ffffff'); return m; }

// a trail: a white blocky figure rushing along in front of a flame of the trail's colours
function comet([dark, light]) {
  const flame = [[-1.75, -0.05], [-1.1, 0.48], [-0.62, 0.72], [-0.7, 1.08], [-0.05, 0.86], [0.12, 1.25], [0.6, 0.86], [1.25, 0.62], [1.25, -0.72], [0.6, -0.86], [0.22, -1.25], [0, -0.92], [-0.72, -1.05], [-0.62, -0.7], [-1.1, -0.52]];
  let skin = dark;
  if (dark === 'rainbow') {
    skin = paint(256, 8, (c, w, h) => { const q = c.createLinearGradient(0, 0, w, 0); ['#ff2a3a', '#ff9a1c', '#ffe81a', '#2ad83a', '#1ab0ff', '#8a3aff'].forEach((x, i) => q.addColorStop(i / 5, x)); c.fillStyle = q; c.fillRect(0, 0, w, h); });
    skin.map.repeat.set(1 / 3, 1); skin.map.offset.set(0.585, 0.5); skin.map.wrapT = THREE.RepeatWrapping;
  }
  const white = (w, h, at, rz = 0, r = 0.08) => box(w, h, 0.34, '#ffffff', at, [0, 0, rz], r, { glow: 0.25 });
  return group(
    slab(flame, 0.34, skin, undefined, undefined, { bevel: 0.08 }), slab([[-0.62, -0.03], [0.35, 0.5], [1.1, 0.5], [1.1, -0.6], [0.35, -0.56]], 0.1, light, [0, 0, 0.26], undefined, { bevel: 0.03, glow: 0.2 }),
    slab(star(4, 0.42, 0.13), 0.12, '#ffffff', [-0.5, 0.56, 0.34], undefined, { bevel: 0.03, glow: 0.3 }), slab(star(4, 0.24, 0.08), 0.1, light, [-1.08, 0, 0.3], undefined, { bevel: 0.02, glow: 0.4 }), ball(0.12, light, [-0.05, -0.45, 0.3]),
    white(1.02, 0.98, [0.88, 0.25, 0.42], 0, 0.14), white(0.4, 0.5, [0.88, -0.48, 0.42]), white(0.24, 0.56, [0.56, -0.55, 0.42], -0.85), white(0.24, 0.56, [1.2, -0.55, 0.42], 0.85), white(0.2, 0.52, [0.76, -0.9, 0.42], -0.12), white(0.2, 0.52, [1.0, -0.9, 0.42], 0.12),
  );
}
for (const t of TRAILS) ICONS[`trail-${t.id}`] = [() => comet(t.art), [-0.22, 0.06]];

// ---------------------------------------------------------------- the lucky blocks

// a block's side: a coloured frame and a blocky "?"
function face(bg, edge, mark, extra) {
  return paint(128, 128, (c) => {
    const q = c.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, bg[0]); q.addColorStop(1, bg[1] || bg[0]);
    c.fillStyle = q; c.fillRect(0, 0, 128, 128);
    extra?.(c);
    c.fillStyle = edge;
    for (const [x, y] of [[0, 0], [100, 0], [0, 100], [100, 100]]) c.fillRect(x, y, 28, 28);
    c.fillRect(0, 0, 128, 8); c.fillRect(0, 120, 128, 8); c.fillRect(0, 0, 8, 128); c.fillRect(120, 0, 8, 128);
    c.fillStyle = bg[1] || bg[0]; for (const [x, y] of [[11, 11], [105, 11], [11, 105], [105, 105]]) c.fillRect(x, y, 12, 12);
    c.fillStyle = mark;
    for (const [x, y, w, h] of [[42, 26, 44, 14], [34, 34, 16, 20], [78, 34, 16, 26], [62, 56, 24, 14], [56, 64, 16, 18], [56, 90, 16, 14]]) c.fillRect(x, y, w, h);
  });
}
const cube = (m) => mesh(new RoundedBoxGeometry(1.7, 1.7, 1.7, 2, 0.05), m);
const BLOCKS = {
  eternal: () => group(cube(face(['#a01420', '#4a060c'], '#f0a01e', '#ffd84a')), ...wings(['#ff9a1e', '#7a1c10'], [0.85, 0.35, -0.2], 5, 1.45)),
  hacked: () => group(cube(face(['#062a0a', '#021004'], '#0c5a18', '#2dff10', (c) => { c.fillStyle = '#1a9a28'; c.font = '700 13px monospace'; for (let y = 14; y < 128; y += 13) for (let x = 2; x < 120; x += 13) c.fillText((x * 7 + y * 3) % 5 > 2 ? '1' : '0', x, y); })), ...wings(['#0a3a12', '#0e140e'], [0.85, 0.5, -0.2], 4, 1.2)),
  absolute: () => group(cube(face(['#3a0a10', '#140206'], '#8a0a14', '#ff2a1a')), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => cone(0.16, 0.95, '#ff3a1a', [x * 0.68, 1.24, z * 0.68], [z * 0.25, 0, -x * 0.25], 8)), ...wings(['#5a0a12', '#1c0408'], [0.85, 0.5, -0.2], 3, 1.25)),
  ethereal: () => group(cube(face(['#8a96ff', '#5a62d8'], '#c8d4ff', '#eafcff')), cyl(0.8, 0.8, 0.16, '#6a88c8', [0, 0.96, 0]), cyl(0.56, 0.56, 0.9, '#5a78b8', [0, 1.42, 0]), cyl(0.575, 0.575, 0.2, '#a8f4ff', [0, 1.14, 0], undefined, 28, { glow: 0.4 }), ...wings(['#dffaff', '#9ae4ff'], [0.85, 0.35, -0.2], 4, 1.2)),
  zenith: () => group(cube(face(['#2a2e6a', '#14163c'], '#dfe4ff', '#ffffff')), box(1.8, 0.2, 1.8, '#dfe4ff', [0, 0.92, 0]), ring(0.42, 0.06, '#ff5ad8', [0, 1.9, 0], [0, 0.6, 0], Math.PI * 2, { glow: 0.5 }), ring(0.5, 0.05, '#5affff', [0, 1.9, 0], [0, -0.6, 0], Math.PI * 2, { glow: 0.5 }), ball(0.28, '#ffffff', [0, 1.9, 0], undefined, { glow: 0.8 }), ...[-1, 1].map((s) => cyl(0.14, 0.18, 0.62, '#ffe14a', [s * 0.62, 1.3, -0.4])), box(0.16, 1.8, 0.5, '#3a4ab8', [0.94, 0.1, 0.4])),
  omniversal: () => group(cube(face(['#1c0a2a', '#0a0212'], '#ff4aff', '#ff6aff')), ball(0.62, '#c86aff', [0, 1.5, 0], undefined, { alpha: 0.72, glow: 0.4 }), ball(0.28, '#ff5ab8', [0, 1.5, 0], undefined, { glow: 0.6 }), ring(0.8, 0.06, '#ff8aff', [0, 1.5, 0], [1.2, 0.3, 0], Math.PI * 2, { glow: 0.4 }), ...[[0.9, 1.9, '#ffb03a'], [-0.9, 1.3, '#5ab4ff'], [0.4, 2.2, '#7affc8']].map(([x, y, c]) => ball(0.12, c, [x, y, 0.2])), ...wings(['#2a0c3c', '#4a1464'], [0.85, 0.4, -0.2], 4, 1.35)),
  primordial: () => group(cube(face(['#0c4a34', '#04241c'], '#3a9a34', '#1affe6')), box(1.82, 0.26, 1.82, '#4ab83a', [0, 0.9, 0]), cyl(0.16, 0.24, 0.6, '#8a5a2a', [0, 1.24, 0]), ball(0.5, '#4ac83a', [0, 1.8, 0], [1.2, 0.8, 1.2]), ball(0.34, '#6ae04a', [0.42, 1.62, 0.3]), ball(0.34, '#3aa82a', [-0.42, 1.66, 0.2]), ...[[0.3, 2.05, 0.4], [-0.4, 1.95, 0.4], [0.62, 1.7, 0.5]].map((p) => ball(0.12, '#8affff', p, undefined, { glow: 0.7 })), ...wings(['#4ab83a', '#2a8a24'], [0.85, 0.35, -0.2], 4, 1.2)),
  transcendent: () => group(cube(face(['#fff6dc', '#ecd49a'], '#ffc21e', '#e08a0a')), ...wings(['#ffe08a', '#e8a820'], [0.85, 0.5, -0.2], 5, 1.4), ring(0.55, 0.08, '#ffd21e', [0, 1.4, 0], [1.4, 0, 0], Math.PI * 2, { metal: 1, glow: 0.3 })),
  // (the Winter shop's and the Raid shop's)
  winter: () => group(cube(face(['#4ac8ff', '#1a6ae0'], '#eafaff', '#ffffff')), ...wings(['#ffffff', '#cfeeff'], [0.85, 0.35, -0.2], 4, 1.25),
    ring(0.7, 0.2, '#ffffff', [0, 0.98, 0], [Math.PI / 2, 0, 0]), cone(0.68, 1.15, '#e8202e', [0.06, 1.5, 0], [0, 0, -0.18]), ball(0.24, '#ffffff', [0.24, 2.12, 0])),
  sunny: () => winged({ a: '#ff4a3a', b: '#e01c2c', w: '#3ae0f0', x: '#1aa8d8', ball: '#ffd23a' }),
  secret: () => group(cube(face(['#a45aff', '#6a1ed8'], '#ffc81e', '#fff0a0')), ...wings(['#d49aff', '#ffc81e'], [0.85, 0.35, -0.2], 4, 1.4)),
  cosmic: () => group(cube(face(['#7a2af0', '#2a0a78'], '#ff6af0', '#ffffff', (c) => { c.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) c.fillRect((i * 47) % 126, (i * 83) % 126, 2 + (i % 3), 2 + (i % 3)); })), ring(1.35, 0.07, '#ff8af0', [0, 0, 0], [1.25, 0.25, 0], Math.PI * 2, { glow: 0.5 }), ball(0.2, '#7ae8ff', [1.2, 0.5, 0.4], undefined, { glow: 0.5 }), ...wings(['#b45aff', '#5a1ac8'], [0.85, 0.5, -0.2], 4, 1.2)),
  divine: () => group(cube(face(['#c01a1e', '#6a080e'], '#ffb81e', '#ffffff')), ...wings(['#f0f0f6', '#3c3c48'], [0.85, 0.35, -0.2], 5, 1.45)),
  cool: () => winged({ a: '#23232b', b: '#0e0e14', w: '#f0f0f4', x: '#3a3a46', eyes: 'gold', cap: '#2a8ad8', smile: true }),
};
for (const id of Object.keys(BLOCKS)) ICONS[`block-${id}`] = [BLOCKS[id], ['cool', 'sunny'].includes(id) ? [-0.16, 0.14] : [-0.55, 0.3]];

// ---------------------------------------------------------------- the machines' own pictures
// a base with two floors in a skin's colours (Base Skins)
const PLAIN = { main: '#8a939c', trim: '#5a626a', deck: '#aab2ba', glow: '#e4e8ec', edge: '#4a5058' };
function baseOf(c) {
  const g = group(
    box(3, 0.3, 2.4, c.main, [0, -1.5, 0]), box(3, 0.24, 2.4, c.deck, [0, -0.1, 0]), box(3.1, 0.34, 2.5, c.main, [0, 1.35, 0]), box(3.16, 0.1, 2.56, c.trim, [0, 1.16, 0], undefined, 0.03),
    box(2.8, 2.7, 0.14, c.deck, [0, -0.1, -1.08], undefined, 0.03), box(2.5, 0.14, 2, c.trim, [0, 1.56, 0], undefined, 0.04), box(3.04, 0.09, 0.08, c.glow, [0, -0.1, 1.24], undefined, 0.02, { glow: 0.7 }),
    box(0.9, 0.06, 1.9, c.trim, [0, -1.32, 0.2], undefined, 0.02),
  );
  for (const x of [-1.36, 1.36]) for (const z of [-1.02, 1.05]) g.add(box(0.28, 2.8, 0.28, c.trim, [x, -0.1, z]), box(0.09, 2.6, 0.06, c.glow, [x, -0.1, z + 0.16], undefined, 0.02, { glow: 0.7 }));
  for (const y of [-1.28, 0.08]) for (const x of [-0.8, 0, 0.8]) g.add(cyl(0.24, 0.3, 0.16, c.glow, [x, y, 0.5]));
  g.add(box(0.12, 1.5, 0.12, c.edge, [0.95, -0.75, 0.85], [0, 0, 0.3]), box(0.12, 1.5, 0.12, c.edge, [1.2, -0.75, 0.85], [0, 0, 0.3]));
  return g;
}
for (const s of BASE_SKINS) ICONS[`base-${s.id}`] = [() => baseOf(s.look || PLAIN), [-0.5, 0.26]];
// the Coil Shop's coils, each in its own colour
function coilOf(color) {
  const pts = []; for (let i = 0; i <= 110; i++) { const a = (i / 110) * Math.PI * 9; pts.push([Math.cos(a) * 0.82, -1.15 + (i / 110) * 2.3, Math.sin(a) * 0.82]); }
  const t = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 340, 0.16, 12), color, undefined, undefined, { metal: 1, glow: 0.15 });
  return put(group(t, ball(0.18, color, pts[0]), ball(0.18, color, pts[110])), [0, 0, 0], [0, 0, -0.5]);
}
for (const g of GEARS) ICONS[`coil-${g.id}`] = [() => coilOf(g.color), [0, 0.4]];
Object.assign(ICONS, {
  // a market stall (Sell Inventory)
  stall: [() => {
    const g = group(box(2.5, 1.5, 1.4, '#f4f6fa', [0, -0.55, 0]), box(1.05, 0.8, 0.1, '#5ac8ff', [-0.55, -0.4, 0.72]), box(0.62, 1.15, 0.1, '#3a9ae0', [0.68, -0.68, 0.72]), box(2.7, 0.2, 1.6, '#c8d0dc', [0, -1.35, 0]));
    for (let i = 0; i < 5; i++) { const c = i % 2 ? '#ffffff' : '#f0303c', x = -1.16 + i * 0.58; g.add(box(0.58, 0.16, 1.5, c, [x, 0.72, 0.45], [0.5, 0, 0], 0.03), cyl(0.29, 0.29, 0.16, c, [x, 0.37, 1.08], [Math.PI / 2, 0, 0], 20)); }
    return g;
  }, [-0.3, 0.2]],
  // the Admin Machine: a cloud of fire
  boom: [() => group(ball(0.92, '#ffb01e', [0, 0.72, 0], [1.25, 0.8, 1.1]), ball(0.6, '#ff7a1a', [-0.85, 0.5, 0.1]), ball(0.6, '#ff7a1a', [0.85, 0.5, 0.1]), ball(0.56, '#ffe14a', [0, 1.12, 0.35]), cyl(0.36, 0.52, 1.2, '#ff9a1c', [0, -0.35, 0]), cyl(0.7, 0.7, 0.16, '#ff5a1a', [0, -0.2, 0]), ball(0.5, '#ff7a1a', [-0.55, -1.05, 0.2], [1.2, 0.7, 1]), ball(0.5, '#ffb01e', [0.55, -1.05, 0.2], [1.2, 0.7, 1]), ball(0.5, '#ffe14a', [0, -1.05, 0.45], [1, 0.6, 0.9])), [0, 0.12]],
  // a disco ball with notes (Dance Party)
  party: [() => {
    const g = group(ball(0.95, '#c8d4ff', [0, 0, 0], undefined, { metal: 1 }), cyl(0.2, 0.2, 0.24, '#8a92a8', [0, 1.02, 0]), cyl(0.05, 0.05, 0.6, '#8a92a8', [0, 1.35, 0]));
    const cols = ['#ff5ab4', '#4ad8ff', '#ffe14a', '#8aff5a', '#b06aff', '#ffffff'];
    for (let r = -2; r <= 2; r++) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, b = r * 0.5, R = 0.96; g.add(box(0.28, 0.28, 0.06, cols[(i * 5 + r + 8) % 6], [Math.sin(a) * Math.cos(b) * R, Math.sin(b) * R, Math.cos(a) * Math.cos(b) * R], [-b * Math.cos(a), a, b * Math.sin(a)], 0.02, { glow: 0.3 })); }
    return g;
  }, [0.2, 0.2]],
});

// ---------------------------------------------------------------- drawing

const box3 = new THREE.Box3(), vec = new THREE.Vector3();
// turns the model round its own middle and moves the camera back until all of it is in the picture
function frame(model, tilt, spin = false) {
  model.updateMatrixWorld(true);
  box3.setFromObject(model);
  const mid = box3.getCenter(new THREE.Vector3()), size = box3.getSize(new THREE.Vector3());
  let far = 1;
  const f = 1 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  if (spin) far = Math.max(Math.hypot(size.x, size.z) * 0.5, size.y * 0.56) * f * 1.12 + size.z / 2;
  else {
    // (every point of it, seen from this angle)
    const dir = new THREE.Vector3(0, Math.sin(tilt), Math.cos(tilt)), up = new THREE.Vector3(0, Math.cos(tilt), -Math.sin(tilt));
    let l = 1e9, r = -1e9, b = 1e9, t = -1e9; const pts = [];
    model.traverse((m) => { const p = m.geometry?.attributes.position; if (p) for (let i = 0; i < p.count; i += p.count > 900 ? 5 : 1) pts.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)); });
    for (const p of pts) { const y = p.dot(up); l = Math.min(l, p.x); r = Math.max(r, p.x); b = Math.min(b, y); t = Math.max(t, y); }
    const depth = mid.dot(dir); mid.set((l + r) / 2, 0, 0).addScaledVector(up, (b + t) / 2).addScaledVector(dir, depth);
    for (const p of pts) { vec.copy(p).sub(mid); far = Math.max(far, Math.max(Math.abs(vec.x), Math.abs(vec.dot(up))) * f * 1.13 + vec.dot(dir)); }
  }
  camera.position.set(mid.x, mid.y + Math.sin(tilt) * far, mid.z + Math.cos(tilt) * far);
  camera.lookAt(mid);
}
function free(model) { model.traverse((m) => { m.geometry?.dispose(); if (m.material?.map) { m.material.map.dispose(); m.material.dispose(); } }); }

async function draw(name) {
  const [make, [turn, tilt]] = ICONS[name];
  const holder = new THREE.Group(), model = make();
  holder.add(model); holder.rotation.y = turn;
  scene.add(holder);
  gl.setSize(DRAW, DRAW, false);
  frame(holder, tilt);
  gl.render(scene, camera);
  scene.remove(holder);
  const pic = document.createElement('canvas'); pic.width = pic.height = DRAW;
  pic.getContext('2d').drawImage(gl.domElement, 0, 0, DRAW, DRAW);
  free(model);
  sideWork();
  await new Promise((go) => setTimeout(go, 20));   // (a frame of the game in between)
  // the outline: its own shape in dark, all round behind it
  const dark = document.createElement('canvas'); dark.width = dark.height = DRAW;
  const d = dark.getContext('2d'); d.drawImage(pic, 0, 0); d.globalCompositeOperation = 'source-in'; d.fillStyle = INK; d.fillRect(0, 0, DRAW, DRAW);
  const out = document.createElement('canvas'); out.width = out.height = SIZE;
  const o = out.getContext('2d'); o.imageSmoothingQuality = 'high';
  for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12; o.drawImage(dark, Math.cos(a) * 6.5, Math.sin(a) * 6.5, SIZE, SIZE); }
  o.drawImage(pic, 0, 0, SIZE, SIZE);
  sideWork();
  const blob = await new Promise((done) => out.toBlob(done, 'image/png'));
  return blob ? URL.createObjectURL(blob) : '';
}

// (now: asked for by something on the screen, drawn before those only made ready for later)
const cache = new Map(), queue = [], now = [], listeners = new Set();
let working = false;
function work() {
  if (working || !(now.length || queue.length)) return;
  working = true;
  setTimeout(async () => {
    const name = now.length ? now.shift() : queue.shift();
    let url = '';
    try { if (setup()) url = await draw(name); } catch (err) { console.warn('[icon3d] could not draw', name, err); }
    cache.set(name, url);
    listeners.forEach((fn) => fn(name));
    working = false;
    work();
  }, every <= 32 ? (now.length ? 16 : 110) : now.length ? 70 : every * 2);   // (a weak device: a rest between two, a short one for what is on the screen already)
}
// the picture's URL, or '' while it is being made
export function icon3d(name) {
  if (cache.get(name) || !ICONS[name]) return cache.get(name) || '';
  const i = queue.indexOf(name);
  if (cache.has(name) && i < 0) return '';                       // (already on its way)
  if (i >= 0) queue.splice(i, 1);
  cache.set(name, '');
  if (name.startsWith('block-')) now.unshift(name); else now.push(name);   // (the blocks first: they are the shop's biggest pictures)
  work();
  return '';
}
const ready = (name) => { if (ICONS[name] && !cache.has(name)) { cache.set(name, ''); queue.push(name); work(); } };
export function onIcon3d(fn) { listeners.add(fn); return () => listeners.delete(fn); }

// ---------------------------------------------------------------- turning blocks

// Draws a lucky block turning round onto a 2D canvas, over and over while it is on the screen.
// Returns a function that stops it; null when it cannot (the still picture is shown instead).
const live = new Map();   // canvas -> { holder, ctx, on }
let raf = 0, last = 0, every = 32;   // (about 30 a second is smooth enough, and light)
// slower on weak devices (see QualityManager's uiEvery)
export const setSpinEvery = (ms) => { every = ms; };
function spinAll(t) {
  raf = live.size ? requestAnimationFrame(spinAll) : 0;
  if (t - last < every) return;
  last = t;
  const seen = [...live.values()].filter((b) => b.on);
  if (!seen.length) return;
  gl.setSize(LIVE, LIVE, false);
  for (const b of seen) {
    b.holder.rotation.y = -0.55 + t * 0.0011;
    b.model.position.y = Math.sin(t * 0.002) * 0.05;
    scene.add(b.holder);
    camera.position.copy(b.eye); camera.quaternion.copy(b.look);
    gl.render(scene, camera);
    scene.remove(b.holder);
    b.ctx.clearRect(0, 0, LIVE, LIVE);
    b.ctx.drawImage(gl.domElement, 0, 0);
  }
}
export function liveBlock(canvas, id) {
  if (!BLOCKS[id] || !setup()) return null;
  canvas.width = canvas.height = LIVE;
  const holder = new THREE.Group(), model = BLOCKS[id]();
  holder.add(model);
  frame(holder, 0.32, true);
  const b = { holder, model, ctx: canvas.getContext('2d'), on: true, eye: camera.position.clone(), look: camera.quaternion.clone() };
  live.set(canvas, b);
  const watch = new IntersectionObserver((es) => { b.on = es[es.length - 1].isIntersecting; });
  watch.observe(canvas);
  if (!raf) raf = requestAnimationFrame(spinAll);
  return () => { watch.disconnect(); live.delete(canvas); free(model); };
}
export const ICON_NAMES = Object.keys(ICONS);

// the HUD's own icons, asked for while the game loads, so they are there when it opens
// (and a little later the lobby shops' own; the rest are plain drawings, see ui/vid/scpArt.jsx, or drawn when asked for)
export const warmHudIcons = () => {
  setTimeout(() => ['block-cool', 'block-secret', 'block-eternal', 'block-divine', 'here', 'tick', 'clover', 'present', 'arm', 'gear', 'plus', 'workbench', 'trail-blue'].forEach(ready), 9000);
  ['calendar', 'bat', 'cash', 'blueshoe', 'jail', 'arrows', 'rainbowbox', 'house', 'scroll', 'trade', 'gift', 'paw'].forEach(ready);
};
