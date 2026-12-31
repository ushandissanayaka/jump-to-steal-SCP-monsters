// The living block characters: fruits, numbers, furniture, bats, food ... each a thing built out of studded
// blocks with a face, two arms and two legs. What each looks like is in FolkLooks.js; here they are built
// and moved. A look:
//
//   art     the thing itself as a picture of blocks (rows from the top, a letter a block, '.': nothing), standing
//           on the hips; c: the letters' colours; d: how deep it is; puff: its edges are thinner (round things)
//   eyes    [row, gap, size, { x, z, iris, style, brow, tilt }]   style: 'big' | 'dot' | 'shades'
//   mouth   [row, kind (MOUTHS), block size, { x, z, c }]
//   limb    [colour, joints]; hand; shoe: [kind, colour, sole / toes]; arm: [row, x]; leg: x of a leg
//   hold    what is in the right hand: ['bat' | 'club' | 'pen' | 'fork' | 'sword' | 'hammer' | 'mace', colours ...]
//   extra   (v, at) more blocks: leaves, hats, handles ... (at(row): the height of a row's middle)
//
// They face +z, their right hand at -x. As heroes (FolkBody) they stand in for the Bloxity avatar: the same
// joints' names, so Hero and HeroFight move them; as protectors see BlockGuardian.js.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';
import { voxelMaterial } from '../util/materials.js';
import { FLAT, LEG, THIGH, SHIN, ANKLE, BALL, leg } from './BlockKit.js';

const P = 1.3;                     // a block of the art (one stud)
const UPPER = 4, FORE = 3.7;       // an arm's halves

// ---------------------------------------------------------------- pictures out of blocks
// The art as blocks, equal neighbours joined into bigger ones (their studs run on).
function picture(v, L) {
  const rows = L.art, H = rows.length, W = Math.max(...rows.map((r) => r.length)), d = L.d || 4;
  const at = (r, i) => { const c = rows[r]?.[i]; return c && c !== '.' && c !== ' ' ? c : null; };
  // how far a block is from the edge: 1 on it, 2 next to that ...
  const deep = (r, i) => {
    if (!L.puff) return d;
    for (let k = 1; k <= 2; k++) for (let a = -k; a <= k; a++) if (!at(r - k, i + a) || !at(r + k, i + a) || !at(r + a, i - k) || !at(r + a, i + k)) return d * (k === 1 ? 0.56 : 0.84);
    return d;
  };
  const key = rows.map((_, r) => Array.from({ length: W }, (_, i) => (at(r, i) ? `${at(r, i)}|${deep(r, i).toFixed(2)}` : null)));
  for (let r = 0; r < H; r++) for (let i = 0; i < W; i++) {
    const k = key[r][i];
    if (!k) continue;
    let w = 1, h = 1;
    while (key[r][i + w] === k) w++;
    while (r + h < H && Array.from({ length: w }, (_, a) => key[r + h][i + a]).every((x) => x === k)) h++;
    for (let a = 0; a < h; a++) key[r + a].fill(null, i, i + w);
    const [c, z] = k.split('|');
    v.box((i + w / 2 - W / 2) * P, (H - r - h) * P - 0.4, 0, w * P, h * P, +z, L.c[c] || '#ff00ff');
  }
  return H;
}

// letters and numbers, 3 x 5
const FONT = {
  A: '75755', C: '74447', I: '72227', E: '74647', M: '57755', T: '72222', H: '55755', S: '74717', X: '55255', 1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74717', 6: '74757', 7: '71122', 8: '75757', 9: '75717', 0: '75557', '+': '02720', '=': '07070', '-': '00700', '!': '22202', O: '75557', K: '55655', N: '57775', G: '74557', P: '75744', '$': '36726',
};
export function words(v, text, x, y, z, p, color) {
  [...text].forEach((ch, n) => {
    const g = FONT[ch];
    if (!g) return;
    [...g].forEach((row, r) => { for (let b = 0; b < 3; b++) if (+row & (4 >> b)) v.box(x + (n * 4 + b - (text.length * 4 - 1) / 2 + 0.5) * p, y + (2 - r) * p, z, p * 1.02, p * 1.02, 0.3, color, FLAT); });
  });
}

// ---------------------------------------------------------------- faces
export const MOUTHS = {
  smile: ['#.........#', '##.......##', '.#########.', '..#######..'],
  grin: ['###########', '#wwwwwwwww#', '#wwwwwwwww#', '.#wwwwwww#.', '..#######..'],
  open: ['###########', '#wwwwwwwww#', '#kkkkkkkkk#', '#kkkkkkkkk#', '.#kkrrrkk#.', '..#rrrrr#..', '...#####...'],
  evil: ['##.........##', '#k##.....##k#', '#kkk#####kkk#', '#kkkkkkkkkkk#', '.#kkkkkkkkk#.', '..#########..'],
  fangs: ['#############', '#wwkwwkwwkww#', '#kwkkwkwkkwk#', '#kkkkkkkkkkk#', '#kkwkkkkkwkk#', '.#wwwkkkwww#.', '..#########..'],
  teeth: ['###########', '#ww#ww#ww##', '#ww#ww#ww##', '###########', '#ww#ww#ww##', '###########'],
  oh: ['.#####.', '#kkkkk#', '#kkkkk#', '#krrrk#', '.#####.'],
  worry: ['..#######..', '.#kkkkkkk#.', '#kkkkkkkkk#', '#krrrrrrrk#', '###########'],
  flat: ['#########', '#########'],
  smirk: ['.........##', '........###', '..########.', '#########..'],
  tongue: ['#.........#', '###########', '.#########.', '....rrrr...', '....rrrr...', '.....rr....'],
};
const INK = { '#': '#1c1014', w: '#ffffff', k: '#5a0a18', r: '#ff5a72' };

export function faceMouth(v, [row, kind, p = 0.5, o = {}], at, z) {
  const rows = MOUTHS[kind], c = { ...INK, ...o.c }, y = at(row), x0 = o.x || 0, W = rows[0].length;
  rows.forEach((line, r) => {
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '.') continue;
      let w = 1;
      while (line[i + w] === ch) w++;
      // (the dark of it lies deeper than the lips and the teeth)
      v.box(x0 + (i + w / 2 - W / 2) * p, y + (rows.length / 2 - r - 1) * p, z, w * p * 1.01, p * 1.03, ch === 'k' ? 0.3 : ch === 'w' ? 0.5 : 0.42, c[ch], FLAT);
      i += w - 1;
    }
  });
}

export function faceEyes(v, [row, gap, s, o = {}], at, z) {
  const y = at(row), x0 = o.x || 0, ink = '#141218', f = FLAT;
  // a disc out of three blocks
  const disc = (x, cy, r, zz, dd, c) => v.box(x, cy - r * 0.62, zz, r * 2, r * 1.24, dd, c, f).box(x, cy - r, zz, r * 1.24, r * 2, dd, c, f).box(x, cy - r * 0.84, zz, r * 1.68, r * 1.68, dd, c, f);
  if (o.style === 'shades') {
    const c = o.iris || '#101014', rim = o.rim || '#101014';
    for (const k of [-1, 1]) v.box(x0 + k * gap, y - s * 0.55, z + 0.1, s * 1.3, s * 1.1, 0.7, rim, f).box(x0 + k * gap, y - s * 0.4, z + 0.2, s * 1.05, s * 0.8, 0.7, c, f).box(x0 + k * gap - s * 0.25, y + s * 0.08, z + 0.26, s * 0.3, s * 0.2, 0.7, '#ffffff', f);
    v.box(x0, y + s * 0.2, z + 0.1, gap * 2, s * 0.28, 0.7, rim, f);
  } else for (const k of [-1, 1]) {
    const x = x0 + k * gap, look = x - k * s * 0.1;     // (looking a little inwards, at you)
    if (o.style === 'dot') {
      disc(x, y, s * 0.52, z, 0.4, ink);
      v.box(x + s * 0.16, y + s * 0.1, z + 0.12, s * 0.28, s * 0.28, 0.4, '#ffffff', f).box(x - s * 0.2, y - s * 0.3, z + 0.12, s * 0.16, s * 0.16, 0.4, '#ffffff', f);
    } else {
      disc(x, y, s * 0.6, z, 0.3, o.rim || ink);
      disc(x, y, s * 0.5, z + 0.06, 0.36, o.white || '#ffffff');
      if (o.iris) disc(look, y, s * 0.32, z + 0.12, 0.4, o.iris);
      disc(look, y, s * (o.iris ? 0.19 : 0.27), z + 0.18, 0.44, ink);
      v.box(look + s * 0.1, y + s * 0.08, z + 0.24, s * 0.16, s * 0.16, 0.46, '#ffffff', f);
      if (o.lid) v.box(x, y + s * 0.12, z + 0.22, s * 1.16, s * 0.48, 0.5, o.lid, f);
    }
  }
  if (o.brow) for (const k of [-1, 1]) v.box(x0 + k * gap, y + s * (o.style === 'dot' ? 0.72 : 0.7), z + 0.25, s * 1.15, s * 0.28, 0.7, o.brow, { ...f, rz: k * (o.tilt || 0) });
}

// ---------------------------------------------------------------- hands, feet and what they hold
// a hand at the wrist (height y): palm, three fingers and a thumb (k: which side), or a fist round a handle
function hand(v, y, color, k, closed) {
  if (closed) { v.box(0, y - 1, 0, 1.75, 1.6, 1.75, color); return; }
  v.box(0, y - 0.9, 0, 1.2, 1.1, 1.6, color).box(-k * 0.5, y - 0.95, 0.75, 0.7, 1, 0.6, color, { rz: -k * 0.35 });
  for (const z of [-0.55, 0, 0.55]) v.box(k * 0.1, y - 1.85, z, 0.85, 1.1, 0.46, color);
}

// feet, from the ankle: v moves with the foot, u with its toes (from the ball of the foot, on the ground)
const FEET = {
  bare: ([, c, d = c]) => (v, u) => {
    v.box(0, -ANKLE, 0.7, 2.4, 1, 3.8, c).box(0, -0.3, 0, 1.8, 0.9, 1.8, c);
    for (const x of [-0.8, 0, 0.8]) u.box(x, 0, 0.55, 0.72, 0.8, 1.1, d);
  },
  shoe: ([, c, sole = '#ffffff', lace = '#ffffff']) => (v, u) => {
    v.box(0, -ANKLE, 0.5, 2.9, 0.5, 4.2, sole).box(0, -ANKLE + 0.5, 0.45, 2.6, 1, 3.9, c).box(0, 0.2, -0.3, 2.3, 0.7, 2.3, c);
    v.box(0, 0.3, 1.2, 1.3, 0.25, 0.5, lace, FLAT).box(0, 0.05, 1.8, 1.3, 0.35, 0.5, lace, FLAT);
    u.box(0, 0, 0.7, 2.9, 0.5, 1.5, sole).box(0, 0.5, 0.6, 2.5, 0.75, 1.2, c);
  },
  boot: ([, c, sole = '#1c1a22', cuff = sole]) => (v, u) => {
    v.box(0, -ANKLE, 0.4, 2.9, 0.5, 4.2, sole).box(0, -ANKLE + 0.5, 0.3, 2.6, 1.1, 3.8, c).box(0, 0.3, -0.2, 2.3, 1.5, 2.3, c).box(0, 1.7, -0.2, 2.6, 0.5, 2.6, cuff);
    u.box(0, 0, 0.6, 2.8, 0.5, 1.3, sole).box(0, 0.5, 0.5, 2.5, 0.9, 1.1, c);
  },
};

// a thing in the fist, standing up +y with the grip at the origin
export const TOOLS = {
  bat: (v, a = '#f0b85a', b = '#b87a2e') => v.box(0, -1.6, 0, 1.1, 0.6, 1.1, b).box(0, -1, 0, 0.75, 3, 0.75, b).box(0, 2, 0, 1.2, 2.6, 1.2, a).box(0, 4.6, 0, 1.65, 4.6, 1.65, a).box(0, 9.2, 0, 1.2, 0.5, 1.2, a),
  club: (v, a = '#5a5a68', b = '#33333e', s = '#e4e8f0') => {
    v.box(0, -1.6, 0, 1.1, 0.6, 1.1, b).box(0, -1, 0, 0.8, 4, 0.8, b).box(0, 3, 0, 1.7, 2.4, 1.7, a).box(0, 5.4, 0, 2.4, 4.6, 2.4, a).box(0, 10, 0, 1.6, 0.6, 1.6, a);
    for (const y of [6, 8.2]) for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) v.box(x * 1.5, y, z * 1.5, 0.7, 0.7, 0.7, s, FLAT);
  },
  pen: (v, a = '#1f8cf0', b = '#a4ee1c') => v.box(0, -3, 0, 1.3, 5, 1.3, a).box(0, 2, 0, 1.45, 0.8, 1.45, b).box(0, 2.8, 0, 1.3, 3, 1.3, a).box(0, 5.8, 0, 0.9, 1, 0.9, b).box(0, 6.8, 0, 0.4, 0.8, 0.4, '#22242c', FLAT).box(0, -3.6, 0, 1, 0.6, 1, b).box(0.8, -2.4, 0, 0.3, 3.2, 0.5, b),
  fork: (v, a = '#dfe5ee', b = '#a9b3c2') => { v.box(0, -2, 0, 0.8, 7, 0.8, b).box(0, 5, 0, 3, 0.9, 0.7, a); for (const x of [-1.15, 0, 1.15]) v.box(x, 5.9, 0, 0.6, 2.8, 0.6, a); },
  sword: (v, a = '#e8eef8', b = '#ffcf33', g = '#5a3420') => v.box(0, -1.6, 0, 0.8, 2.6, 0.8, g).box(0, -2.1, 0, 1.1, 0.6, 1.1, b).box(0, 1, 0, 3.4, 0.7, 1.1, b).box(0, 1.7, 0, 1.4, 6.4, 0.5, a).box(0, 8.1, 0, 0.8, 1, 0.5, a),
  cleaver: (v, a = '#dfe5ee', b = '#6a3c1c') => v.box(0, -1.8, 0, 0.9, 3.4, 0.9, b).box(0, 1.4, 0.8, 0.5, 6, 3.4, a).box(0, 1.4, 2.5, 0.52, 6, 0.5, '#ffffff').box(0, 2, 1.6, 0.56, 1.6, 1.4, '#b81a24', FLAT),
  axe: (v, a = '#c8ccd8', b = '#7a4a24') => v.box(0, -2.4, 0, 0.9, 10.4, 0.9, b).box(0, 4.8, 1.5, 0.6, 3.4, 2.6, a).box(0, 4.2, 3, 0.62, 4.6, 0.8, '#ffffff').box(0, 5.4, -1, 0.8, 2.2, 1.4, a),
  scythe: (v, a = '#dfe5f4', b = '#4a3424') => v.box(0, -7, 0, 0.8, 18, 0.8, b).box(0, 10.2, 1.4, 0.5, 1.7, 3.4, a).box(0, 9.6, 4.2, 0.45, 1.5, 3, a, { rx: 0.35 }).box(0, 8.3, 6.5, 0.4, 1.1, 2.6, a, { rx: 0.7 }),
  staff: (v, a = '#6a4424', b = '#ff3a5a') => v.box(0, -7, 0, 0.8, 16, 0.8, a).box(0, 8.6, 0, 2.4, 0.7, 2.4, '#ffcf33').box(0, 9.3, 0, 1.6, 2, 1.6, b, { ry: 0.78 }),
  hammer: (v, a = '#8d95a6', b = '#8a5426') => v.box(0, -2, 0, 0.9, 8, 0.9, b).box(0, 5.4, 0, 5, 2.8, 2.8, a).box(2.6, 5.2, 0, 0.7, 3.2, 3.2, a).box(-2.6, 5.2, 0, 0.7, 3.2, 3.2, a),
  mace: (v, a = '#ffc832', b = '#5a2ab8', gem = '#ff3a6a') => v.box(0, -2.4, 0, 0.8, 8.4, 0.8, b).box(0, 6, 0, 2.2, 0.6, 2.2, a).box(0, 6.6, 0, 1.7, 1.7, 1.7, gem, { rx: 0.6, rz: 0.6 }).box(0, 8.6, 0, 0.8, 0.8, 0.8, a),
};

// ---------------------------------------------------------------- putting one together
// the thing itself with its face
function trunk(L) {
  const v = new Voxels(), H = picture(v, L), at = (row) => (H - row - 0.5) * P - 0.4, z = (L.d || 4) / 2;
  L.extra?.(v, at, z);
  if (L.eyes) faceEyes(v, L.eyes, at, z + 0.12 + (L.eyes[3]?.z || 0));
  if (L.mouth) faceMouth(v, L.mouth, at, z + 0.12 + (L.mouth[3]?.z || 0));
  return v;
}
// where the arms and the legs go: at the art's edge in the arms' row, under its lowest row
function plan(L) {
  const rows = L.art, W = Math.max(...rows.map((r) => r.length)), H = rows.length;
  const row = Math.round(L.arm?.[0] ?? H * 0.52), line = rows[Math.min(H - 1, row)].padEnd(W, '.');
  const left = line.search(/[^.]/), right = W - 1 - [...line].reverse().join('').search(/[^.]/);
  const edge = (i) => (i - W / 2) * P;
  const low = rows[H - 1].padEnd(W, '.'), n = low.replace(/\./g, '').length;
  return {
    top: H * P - 0.4 + (L.tall || 0),
    arms: [edge(left) - 0.35, edge(right + 1) + 0.35].map((x, i) => (L.arm?.[1] ? (i ? 1 : -1) * L.arm[1] : x)),
    armY: (H - row - 0.5) * P - 0.4,
    leg: L.leg ?? Math.min(2.7, Math.max(1.25, (n * P) / 2 - 1)),
    wide: Math.max(W * P, (L.arm?.[1] || 0) * 2) + 4.4,
  };
}
const moved = (v, dx, dy, dz) => ({ box(x, y, z, ...r) { v.box(x + dx, y + dy, z + dz, ...r); return this; } });
const feet = (L) => FEET[(L.shoe || ['bare', L.limb[0], L.limb[1]])[0]](L.shoe || ['bare', L.limb[0], L.limb[1]]);

function armTop(L) {
  const [c, d] = L.limb, w = L.thick || 1.25;
  return new Voxels().box(0, -UPPER * 0.55, 0, w * 1.3, UPPER * 0.6, w * 1.3, d).box(0, -UPPER, 0, w, UPPER, w, c);
}
function armLow(L, k) {
  const [c, d] = L.limb, w = L.thick || 1.25, v = new Voxels();
  v.box(0, -w * 0.45, 0, w * 1.18, w * 0.9, w * 1.18, d).box(0, -FORE, 0, w * 0.95, FORE, w * 0.95, c);
  hand(v, -FORE, L.hand || c, k, k < 0 && !!L.hold);
  return v;
}
function tool(L) {
  const v = new Voxels();
  TOOLS[L.hold[0]](v, ...L.hold.slice(1));
  return v;
}

// every joint of a protector (see BlockGuardian.js: what its looks' build gives)
export function folkGuard(L, body, root) {
  const p = plan(L), [c, d] = L.limb;
  body.add(trunk(L).mesh());
  const arm = (k) => {
    const top = new THREE.Group(), low = new THREE.Group();
    top.position.set(p.arms[k < 0 ? 0 : 1], p.armY, 0); low.position.y = -UPPER;
    top.add(armTop(L).mesh(), low); low.add(armLow(L, k).mesh());
    if (k < 0 && L.hold) { const m = tool(L).mesh(); m.position.set(0, -FORE - 0.3, 0.2); m.rotation.x = 1.25; m.scale.setScalar(1.15); low.add(m); }
    body.add(top);
    return { top, low };
  };
  return { top: p.top, wide: p.wide, legs: [-1, 1].map((k) => leg(root, k * p.leg, L.thick ? L.thick * 1.1 : 1.45, c, d, feet(L))), arms: [arm(-1), arm(1)] };
}

// ---------------------------------------------------------------- as a hero
// each look's blocks are made once, however many of them stand in the bases
const made = new Map();
function parts(L) {
  let g = made.get(L);
  if (g) return g;
  const [c, d] = L.limb, w = L.thick ? L.thick * 1.1 : 1.45, low = new Voxels(), foot = moved(low, 0, -SHIN, 0);
  low.box(0, -w * 0.45, 0.1, w * 1.14, w * 0.9, w * 1.16, d).box(0, -SHIN - 0.2, 0, w * 0.86, SHIN + 0.2, w * 0.86, c);
  feet(L)(foot, moved(low, 0, -SHIN - ANKLE, BALL), null);
  g = {
    plan: plan(L), faceY: (L.art.length - (L.eyes[0] + L.mouth[0]) / 2 - 0.5) * P, body: trunk(L).geometry(), armTop: armTop(L).geometry(), armR: armLow(L, -1).geometry(), armL: armLow(L, 1).geometry(),
    legTop: new Voxels().box(0, -THIGH, 0, w, THIGH + 0.3, w, c).box(0, -THIGH * 0.5, 0, w * 1.2, THIGH * 0.6, w * 1.2, c).geometry(),
    legLow: low.geometry(), tool: L.hold ? tool(L).geometry() : null,
  };
  made.set(L, g);
  return g;
}
const mesh = (g) => { const m = new THREE.Mesh(g, voxelMaterial()); m.castShadow = true; m.receiveShadow = true; return m; };

const TALL = 5.5, WIDE = 5.3;    // a hero's size before Hero's own scale (the Bloxity avatar's height)

export class FolkBody {
  constructor(look) {
    const g = parts(look), p = g.plan;
    this.look = look;
    this.root = new THREE.Group();
    this.inner = new THREE.Group();
    const rig = new THREE.Group();
    this.k = Math.min(TALL / (LEG + p.top), WIDE / p.wide);
    this.tall = (LEG + p.top) * this.k;
    this.faceY = (LEG + g.faceY) * this.k;
    rig.scale.setScalar(this.k);
    this.root.add(this.inner);
    this.inner.add(rig);
    this.trunk = new THREE.Group();
    this.trunk.position.y = LEG;
    this.trunk.add(mesh(g.body));
    rig.add(this.trunk);
    this.bones = { Spine1: this.trunk };
    this.elbows = []; this.knees = [];
    for (const [side, k] of [['R', -1], ['L', 1]]) {
      const top = new THREE.Group(), low = new THREE.Group();
      top.position.set(p.arms[k < 0 ? 0 : 1], p.armY, 0);
      low.position.y = -UPPER;
      top.add(mesh(g.armTop), low);
      low.add(mesh(k < 0 ? g.armR : g.armL));
      if (k < 0 && g.tool) { const m = mesh(g.tool); m.position.set(0, -FORE - 0.3, 0.2); m.rotation.x = 1.25; low.add(m); }
      this.trunk.add(top);
      this.bones[`Arm${side}_Offset`] = top;
      this.elbows.push(low);
      const hip = new THREE.Group(), knee = new THREE.Group();
      hip.position.set(k * p.leg, LEG, 0);
      knee.position.y = -THIGH;
      hip.add(mesh(g.legTop), knee);
      knee.add(mesh(g.legLow));
      rig.add(hip);
      this.bones[`Leg${side}_Offset`] = hip;
      this.knees.push(knee);
    }
    this.lean = k0(p);
    this.anim = 'idle';
    this.speed = 0;
    this.time = Math.random() * 9;
    this.phase = 0;
    this.ready = Promise.resolve(this);
    this.update(0);
  }

  // standing it breathes; walking the arms and legs swing. (What Hero and HeroFight add comes after this.)
  update(dt) {
    this.time += dt;
    const B = this.bones, moving = this.anim === 'walk' || this.anim === 'run', t = this.time;
    if (moving) this.phase += dt * Math.min(11, 3 + this.speed * 0.6);
    const s = moving ? Math.sin(this.phase) : 0, breath = Math.sin(t * 2.1);
    const splay = this.lean;
    B.Spine1.quaternion.identity();
    B.Spine1.scale.set(1 - breath * 0.006, 1 + breath * 0.012, 1);
    B.Spine1.position.y = LEG + (moving ? Math.abs(Math.cos(this.phase)) * 0.35 : 0);
    B.ArmR_Offset.rotation.set(s * 0.7, 0, -splay - breath * 0.03);
    B.ArmL_Offset.rotation.set(-s * 0.7, 0, splay + breath * 0.03);
    B.LegR_Offset.rotation.set(-s * 0.6, 0, 0);
    B.LegL_Offset.rotation.set(s * 0.6, 0, 0);
    this.elbows[0].rotation.x = -0.55; this.elbows[1].rotation.x = -0.4;
    this.knees[0].rotation.x = moving ? Math.max(0, Math.cos(this.phase)) * 0.9 : 0.04;
    this.knees[1].rotation.x = moving ? Math.max(0, -Math.cos(this.phase)) * 0.9 : 0.04;
  }

  _swing(name, angle) { this.bones[name]?.rotateX(angle); }

  dispose() { /* (the blocks are shared by all of its kind) */ }
}
// how far the arms stand out: a wide thing's more
const k0 = (p) => (p.wide > 17 ? 0.3 : 0.22);
