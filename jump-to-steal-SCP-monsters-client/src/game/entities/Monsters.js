// The block monsters: what comes out of every lucky block, and the protectors of stages 3 to 10. Human bodies put
// together from toy blocks: thin ones, brutes, fat ones, with two arms or eight, short necks or very long ones, and
// a head of any kind on top (MonsterHeads.js). What each looks like is in MonsterLooks.js; here they are built and
// moved. A look:
//
//   torso   [kind (TORSOS), colour, dark, belly / shirt front]
//   neck    [length, width, colour, dark]
//   head    { h: how tall, y: where its face is, draw(v, fire) } (MonsterHeads.js), its foot at 0
//   arm     { n: pairs, l: [upper, lower], w, c, d: the joints, low: the forearm's colour, stripe, hand: a kind of HANDS, hc }
//   leg     { w, c, d, low: the shin's colour, stripe, foot: [kind (FEET), colour, sole / claws] }
//   hold    what is in the right hand (TOOLS): [kind, colours ...]
//   extra   (v, t, fire) more blocks on the torso: tails, wings, spines ... (t: the torso's sizes)
//   tall    how tall it is next to the others (1)
//   aura    the glow round the hands
//
// `fire`: a second set of blocks that burn: unlit, licking up and down. They face +z, their right hand at -x.
// As heroes (MonsterBody) they stand in for the Bloxity avatar: the same joints' names, so Hero and HeroFight move them.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';
import { voxelMaterial } from '../util/materials.js';
import { TOOLS } from './BlockFolk.js';
import { FLAT, LEG, THIGH, SHIN, ANKLE, BALL, leg } from './BlockKit.js';

// ---------------------------------------------------------------- pieces
// a block with its edges stepped off all round (e: how much)
export const lump = (v, x, y, z, w, h, d, c, e = 0.6, o) => v.box(x, y + e, z, w, h - e * 2, d - e * 2, c, o).box(x, y, z, w - e * 2, h, d - e * 2, c, o).box(x, y + e, z, w - e * 2, h - e * 2, d, c, o);

// a pointed thing (a horn, a claw, a fang) from its root at (x, y, z) along dir
const _up = new THREE.Vector3(0, 1, 0), _dir = new THREE.Vector3(), _q = new THREE.Quaternion(), _c = new THREE.Color();
export function horn(v, x, y, z, r, len, dir, color) {
  const g = new THREE.ConeGeometry(r, len, 4, 1).rotateY(Math.PI / 4).translate(0, len / 2, 0).applyQuaternion(_q.setFromUnitVectors(_up, _dir.set(...dir).normalize())).translate(x, y, z).toNonIndexed();
  g.computeVertexNormals();
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), base = v.positions.length / 3;
  _c.set(color);
  for (let i = 0; i < p.count; i++) {
    v.positions.push(p.getX(i), p.getY(i), p.getZ(i)); v.normals.push(n.getX(i), n.getY(i), n.getZ(i));
    v.uvs.push(0.484, 0.516); v.colors.push(_c.r, _c.g, _c.b); v.indices.push(base + i);
  }
  return v;
}
// a curved one: pieces, each turned a little further. from: where it goes, to: where its tip goes
export function curl(v, x, y, z, w, len, from, to, color, tip = color, n = 5) {
  const p = [x, y, z];
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1), d = _dir.set(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k).normalize().toArray(), s = len / n;
    if (i === n - 1) { horn(v, ...p, w * 0.42, s * 1.7, d, tip); break; }
    const c = p.map((q, a) => q + d[a] * s * 0.5), e = new THREE.Euler().setFromQuaternion(_q.setFromUnitVectors(_up, _dir.set(...d))), t = w * (1 - k * 0.55);
    v.box(c[0], c[1] - s * 0.6, c[2], t, s * 1.2, t, color, { rx: e.x, ry: e.y, rz: e.z });
    p.forEach((q, a) => { p[a] = q + d[a] * s; });
  }
  return v;
}
// one tongue of fire standing at (x, y, z), h high
export function flame(f, x, y, z, w, h, lean = 0) {
  f.box(x, y, z, w, h * 0.45, w, '#ff5a0a', { ...FLAT, rz: lean }).box(x - lean * h * 0.3, y + h * 0.32, z, w * 0.72, h * 0.36, w * 0.72, '#ff9a14', { ...FLAT, rz: lean, ry: 0.4 });
  return f.box(x - lean * h * 0.6, y + h * 0.6, z, w * 0.42, h * 0.4, w * 0.42, '#ffe04a', { ...FLAT, rz: lean * 1.3, ry: 0.8 });
}
function append(to, from, dx, dy, dz) {
  const base = to.positions.length / 3;
  for (let i = 0; i < from.positions.length; i += 3) to.positions.push(from.positions[i] + dx, from.positions[i + 1] + dy, from.positions[i + 2] + dz);
  for (const k of ['normals', 'uvs', 'colors']) for (const x of from[k]) to[k].push(x);
  for (const i of from.indices) to.indices.push(base + i);
}

// ---------------------------------------------------------------- the torso, standing on the hips
// Each draws itself and gives { h: where the neck stands, sx / sy: the shoulders, z: its front, w: how wide, leg: a leg's x }
const TORSOS = {
  thin(v, c, d, b) {
    v.box(0, -0.8, 0, 3.6, 1.8, 2.4, d).box(0, 0.8, 0, 2.8, 4, 2, c); lump(v, 0, 4, 0, 4.2, 5, 2.8, c, 0.4);
    if (b) v.box(0, 1, 1.05, 1.4, 7, 0.9, b);
    return { h: 9, sx: 2.6, sy: 8.1, z: 1.4, w: 4.2, leg: 1.1 };
  },
  human(v, c, d, b) {
    v.box(0, -0.8, 0, 5.4, 2, 3.4, d).box(0, 1, 0, 4.9, 3.4, 3.1, c); lump(v, 0, 3.6, 0, 6.6, 5.6, 4, c, 0.5);
    if (b) v.box(0, 1.2, 1.5, 3, 7, 0.9, b);
    return { h: 9.2, sx: 4.1, sy: 8, z: 2, w: 6.6, leg: 1.6 };
  },
  brute(v, c, d, b) {
    v.box(0, -0.8, 0, 6.6, 2.4, 4.4, d).box(0, 1.4, 0, 6.2, 3, 4.2, c); lump(v, 0, 3.6, 0, 9.4, 6.4, 5.8, c, 0.8);
    v.box(0, 9.2, -0.4, 6, 1.3, 4, d);
    for (const s of [-1, 1]) v.box(s * 2.1, 5.6, 2.8, 3.6, 2.8, 0.7, b || d);                      // the chest
    for (const y of [1.6, 3.1]) for (const s of [-1, 1]) v.box(s * 1.35, y, 1.95, 2.2, 1.2, 0.5, b || d);
    return { h: 10.1, sx: 5.9, sy: 8.5, z: 3, w: 9.4, leg: 2.2 };
  },
  fat(v, c, d, b) {
    v.box(0, -1, 0, 7.6, 2, 5.6, d); lump(v, 0, 0, 0.7, 11.6, 7.4, 9, c, 1.3); lump(v, 0, 5.4, 0, 8.6, 4.4, 6, c, 0.9);
    lump(v, 0, 0.7, 1.5, 7.8, 5.8, 8.4, b || d, 1.1);
    v.box(0, 2.9, 5.7, 0.8, 0.9, 0.16, '#241014', FLAT);
    return { h: 9.4, sx: 5.4, sy: 7.6, z: 5.7, w: 11.6, leg: 2.5 };
  },
  robe(v, c, d, b) {
    v.box(0, -5.4, 0, 9, 2.4, 6.4, c).box(0, -3.2, 0, 7.8, 3.4, 5.6, c).box(0, 0, 0, 6.4, 4, 4.4, c); lump(v, 0, 3.6, 0, 7.2, 5.8, 4.4, c, 0.5);
    v.box(0, -5.6, 0, 9.3, 0.8, 6.7, d).box(0, 0.6, 0, 6.8, 1, 4.8, b || d).box(0, -5, 3.1, 1.8, 13.4, 0.5, d);
    return { h: 9.4, sx: 4.3, sy: 8.1, z: 2.3, w: 9.3, leg: 1.7 };
  },
  // one round thing, a face on its front: no neck, no head
  ball(v, c, d) {
    lump(v, 0, -0.6, 0, 13, 12.6, 11.4, c, 2); lump(v, 0, 0.6, 0, 10.8, 10.2, 12.8, c, 1.4); lump(v, 0, 0.6, 0, 14.2, 10.2, 8.8, c, 1.4);
    for (const [x, y] of [[-5.4, 9.2], [5.6, 2.2], [4.2, 10.4], [-5.9, 1.8]]) v.box(x, y, 3.6, 1.5, 1.1, 2.4, d);
    return { h: 12, sx: 7.4, sy: 5.8, z: 6.4, w: 14.2, leg: 2.8 };
  },
  // a tall bean with a mouth from side to side
  bean(v, c, d) {
    lump(v, 0, -0.8, 0, 11, 5.4, 8.4, c, 1); v.box(0, 3.6, -1.4, 10, 2.8, 5.4, '#3a0410'); lump(v, 0, 6, 0, 11, 9.4, 8.4, c, 1.4);
    v.box(0, 4.4, 0.4, 9.8, 0.4, 7.4, '#5e0a18', FLAT).box(0, 1, -5, 7.4, 10, 2.6, d);
    return { h: 15.4, sx: 6, sy: 7, z: 4.2, w: 11, leg: 2.6 };
  },
};

// ---------------------------------------------------------------- hands and feet
// at the wrist, height y; k: which side; s: how big
const HANDS = {
  hand(v, y, c, d, k, s) {
    v.box(0, y - 1.3 * s, 0, 1.1 * s, 1.5 * s, 1.8 * s, c).box(-k * 0.4 * s, y - 1.5 * s, 1.1 * s, 0.6 * s, 1.4 * s, 0.55 * s, c, { rx: -0.5 });
    for (const z of [-0.68, -0.22, 0.24, 0.7]) v.box(k * 0.1, y - 2.7 * s, z * s, 0.6 * s, 1.5 * s, 0.36 * s, c);
  },
  claw(v, y, c, d, k, s) {
    v.box(0, y - 1.2 * s, 0, 1.3 * s, 1.4 * s, 1.9 * s, c);
    for (const z of [-0.8, 0, 0.8]) { v.box(0, y - 2.4 * s, z * s, 0.6 * s, 1.4 * s, 0.5 * s, c, { rx: -z * 0.3 }); horn(v, 0, y - 2.3 * s, z * 1.25 * s, 0.34 * s, 2 * s, [k * 0.1, -1, z * 0.3], d); }
    horn(v, -k * 0.4 * s, y - 0.8 * s, 0.9 * s, 0.34 * s, 1.9 * s, [-k * 0.3, -0.7, 0.8], d);
  },
  fist(v, y, c, d, k, s) { v.box(0, y - 1.5 * s, 0, 2 * s, 2 * s, 2.1 * s, c).box(-k * 0.2, y - 1 * s, 1.1 * s, 1.5 * s, 0.8 * s, 0.6 * s, d); },
  pincer(v, y, c, d, k, s) {
    v.box(0, y - 1.3 * s, 0, 1.8 * s, 1.9 * s, 2.2 * s, c).box(0, y - 3.5 * s, 1.1 * s, 1.5 * s, 2.8 * s, 1.2 * s, c, { rx: -0.28 }).box(0, y - 3 * s, -1 * s, 1.3 * s, 2.3 * s, 0.9 * s, d, { rx: 0.3 });
    horn(v, 0, y - 3.4 * s, 1.5 * s, 0.7 * s, 1.8 * s, [0, -1, -0.5], d); horn(v, 0, y - 2.9 * s, -1.2 * s, 0.6 * s, 1.5 * s, [0, -1, 0.6], d);
  },
  // (an arm of an octopus just ends in a curling tip, suckers down its inside)
  tip(v, y, c, d, k, s) { v.box(k * 0.3, y - 1.2 * s, 0, 0.9 * s, 1.5 * s, 0.9 * s, c, { rz: k * 0.4 }).box(k * 0.9, y - 1.9 * s, 0, 0.6 * s, 1.2 * s, 0.6 * s, c, { rz: k * 0.9 }); for (const h of [0.4, 1.6, 2.8]) v.box(-k * 0.55, y + h, 0, 0.3, 0.6, 0.6, d, FLAT); },
};
// from the ankle; v moves with the foot, u with its toes (from the ball of the foot, on the ground)
const FEET = {
  bare: (c, d = c) => (v, u) => { v.box(0, -ANKLE, 0.7, 2.3, 1, 3.8, c).box(0, -0.3, 0, 1.7, 0.9, 1.8, c); for (const x of [-0.8, 0, 0.8]) u.box(x, 0, 0.55, 0.7, 0.75, 1.1, d); },
  boot: (c, d = '#17151c') => (v, u) => { v.box(0, -ANKLE, 0.4, 2.8, 0.5, 4.2, d).box(0, -ANKLE + 0.5, 0.3, 2.5, 1.1, 3.8, c).box(0, 0.3, -0.2, 2.3, 1.6, 2.3, c); u.box(0, 0, 0.6, 2.7, 0.5, 1.3, d).box(0, 0.5, 0.5, 2.4, 0.9, 1.1, c); },
  claw: (c, d = '#f2ead8') => (v, u) => { v.box(0, -ANKLE, 0.5, 2.8, 1.1, 3.6, c).box(0, -0.2, 0, 2, 0.9, 2, c); for (const x of [-1, 0, 1]) { u.box(x, 0, 0.5, 0.85, 0.9, 1.2, c); horn(u, x, 0.45, 1, 0.36, 1.7, [x * 0.12, -0.18, 1], d); } },
  hoof: (c, d = '#1c1618') => (v, u) => { v.box(0, -ANKLE, 0.4, 2.5, 1.5, 3.2, d).box(0, 0.2, -0.1, 2.2, 1, 2.3, c); for (const x of [-0.68, 0.68]) u.box(x, 0, 0.3, 1.15, 1.2, 1.4, d); },
};

// ---------------------------------------------------------------- putting one together
const defaults = (M) => {
  if (M.ready) return M;
  const [, c, d] = M.torso;
  M.neck = M.neck || [0.8, 2.2, c, d];
  M.arm = { n: 1, l: [4.2, 4], w: 1.4, c, d, hand: 'hand', ...M.arm };
  M.arm.low ||= M.arm.c; M.arm.hc ||= M.arm.low;
  M.leg = { w: 1.6, c, d, ...M.leg };
  M.leg.low ||= M.leg.c;
  M.leg.foot = M.leg.foot || ['bare', M.leg.low, d];
  M.ready = true;
  return M;
};
const footOf = (M) => FEET[M.leg.foot[0]](...M.leg.foot.slice(1));

// a straight piece of a limb from 0 down to -l, banded if it is striped
function shaft(v, l, w, c, stripe, up = 0.3) {
  if (!stripe) { v.box(0, -l, 0, w, l + up, w, c); return; }
  const n = Math.max(2, Math.round(l / 1.1)), s = (l + up) / n;
  for (let i = 0; i < n; i++) v.box(0, -l + i * s, 0, w * (i % 2 ? 1 : 1.04), s, w * (i % 2 ? 1 : 1.04), i % 2 ? c : stripe);
}
function armTop({ arm: a }) {
  const v = new Voxels();
  shaft(v, a.l[0], a.w, a.c, a.stripe);
  return v.box(0, -a.w * 0.75, 0, a.w * 1.35, a.w * 1.5, a.w * 1.35, a.d);
}
function armLow(M, k) {
  const a = M.arm, v = new Voxels();
  shaft(v, a.l[1], a.w * 0.9, a.low, a.stripe);
  v.box(0, -a.w * 0.45, 0, a.w * 1.12, a.w * 0.9, a.w * 1.12, a.d);
  HANDS[k < 0 && M.hold ? 'fist' : a.hand](v, -a.l[1], a.hc, a.claw || a.d, k, a.w / 1.5);
  return v;
}
// one of the other arms, whole: it hangs from the shoulder, its forearm bent out and up (built for the left side)
function armMore(M) {
  const a = M.arm, v = new Voxels(), low = armLow({ ...M, hold: null }, 1), bend = 0.75, s = Math.sin(bend), c = Math.cos(bend);
  shaft(v, a.l[0], a.w, a.c, a.stripe);
  v.box(0, -a.w * 0.5, 0, a.w * 1.2, a.w, a.w * 1.2, a.d);
  for (const list of [low.positions, low.normals]) for (let i = 0; i < list.length; i += 3) { const x = list[i], y = list[i + 1]; list[i] = x * c - y * s; list[i + 1] = x * s + y * c; }
  append(v, low, 0, -a.l[0], 0);
  return v;
}

const made = new Map();     // each look's blocks are made once, however many of them stand about
function parts(L) {
  let g = made.get(L);
  if (g) return g;
  const M = defaults(L), body = new Voxels(), fire = new Voxels(), head = new Voxels(), burn = new Voxels();
  const t = TORSOS[M.torso[0]](body, ...M.torso.slice(1));
  M.extra?.(body, t, fire);
  const [len, nw, nc, nd] = M.head ? M.neck : [0];
  if (len) {
    head.box(0, -0.5, 0, nw, len + 1, nw, nc);
    for (let y = 1.2; y < len - 0.4; y += 1.7) head.box(0, y, 0, nw * 1.14, 0.6, nw * 1.14, nd || nc);   // (the bones of a long one show)
  }
  if (M.head) {
    const h = new Voxels(), f = new Voxels();
    M.head.draw(h, f);
    append(head, h, 0, len, 0.2); append(burn, f, 0, len, 0.2);
  }
  const l = M.leg, low = new Voxels(), foot = new Voxels(), toes = new Voxels();
  shaft(low, SHIN + 0.2, l.w * 0.88, l.low, l.stripe); low.box(0, -l.w * 0.45, 0.1, l.w * 1.12, l.w * 0.9, l.w * 1.14, l.d);
  footOf(M)(foot, toes); append(low, foot, 0, -SHIN, 0); append(low, toes, 0, -SHIN - ANKLE, BALL);
  const legTop = new Voxels();
  shaft(legTop, THIGH, l.w * 1.08, l.c, l.stripe);
  const top = M.head ? t.h + len + M.head.h : t.h, reach = (M.arm.l[0] + M.arm.l[1]) * (M.arm.n > 1 ? 0.8 : 0.35);
  const geo = (v) => (v.positions.length ? v.geometry() : null);
  g = {
    t, top, wide: t.sx * 2 + reach * 2, faceY: M.head ? t.h + len + M.head.y : M.face ?? 6, legX: M.leg.x || t.leg,
    body: geo(body), fire: geo(fire), head: geo(head), burn: geo(burn), armTop: geo(armTop(M)), armR: geo(armLow(M, -1)), armL: geo(armLow(M, 1)),
    more: M.arm.n > 1 ? geo(armMore(M)) : null, legTop: geo(legTop), legLow: geo(low), tool: null,
  };
  if (M.hold) { const v = new Voxels(); TOOLS[M.hold[0]](v, ...M.hold.slice(1)); g.tool = geo(v); }
  made.set(L, g);
  return g;
}
let fireMat = null;
const mesh = (g) => { const m = new THREE.Mesh(g, voxelMaterial()); m.castShadow = true; m.receiveShadow = true; return m; };
const burning = (g) => new THREE.Mesh(g, (fireMat ??= new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));

// everything over the hips, hung on `trunk`: { arms: [right, left] (each { top, low }), more: the other arms, head, fires }
function assemble(L, trunk) {
  const g = parts(L), M = L, a = M.arm, out = { arms: [], more: [], fires: [], head: new THREE.Group() };
  trunk.add(mesh(g.body));
  const burn = (geo, to) => { if (geo) { const m = burning(geo); to.add(m); out.fires.push(m); } };
  burn(g.fire, trunk);
  out.head.position.y = g.t.h;
  if (g.head) out.head.add(mesh(g.head));
  burn(g.burn, out.head);
  trunk.add(out.head);
  for (const k of [-1, 1]) {
    const top = new THREE.Group(), low = new THREE.Group();
    top.position.set(k * (g.t.sx + a.w * 0.3), g.t.sy, 0); low.position.y = -a.l[0];
    top.add(mesh(g.armTop), low); low.add(mesh(k < 0 ? g.armR : g.armL));
    if (k < 0 && g.tool) { const m = mesh(g.tool); m.position.set(0, -a.l[1] - 0.6, 0.2); m.rotation.x = 1.25; m.scale.setScalar(1.1); low.add(m); }
    trunk.add(top);
    out.arms.push({ top, low });
    // the others fan out behind the first pair, from low to over its head
    for (let i = 1; i < a.n; i++) {
      const m = mesh(g.more), u = a.n > 2 ? (i - 1) / (a.n - 2) : 0.45;
      m.position.set(k * (g.t.sx - 0.4), g.t.sy - 2.6 + 2.4 * u, -0.7 - (i % 2) * 0.5);
      m.scale.x = k;
      m.userData = { k, out: 0.62 + 1.75 * u, i };
      trunk.add(m);
      out.more.push(m);
    }
  }
  return out;
}
// what goes on by itself: the other arms wave, one after the other; the fire licks. wild: 0 calm .. 1 raging
function stir({ more, fires }, time, wild = 0) {
  for (const m of more) {
    const { k, out, i } = m.userData, w = Math.sin(time * (1.7 + wild * 5) + i * 1.3 + k * 0.6);
    m.rotation.set(-0.12 - wild * 0.5 + 0.12 * Math.cos(time * 1.3 + i * 2), 0, k * (out + w * (0.13 + 0.14 * wild)));
  }
  fires.forEach((m, i) => { m.scale.y = 1 + 0.09 * Math.sin(time * 13 + i * 2) + 0.06 * Math.sin(time * 21 + i); m.rotation.y = 0.04 * Math.sin(time * 9 + i); });
}

// ---------------------------------------------------------------- as a protector (see BlockGuardian.js)
export function monsterGuard(L, body, root) {
  const g = parts(L), l = L.leg, A = assemble(L, body);
  return {
    top: g.top, wide: g.wide, arms: A.arms,
    legs: [-1, 1].map((k) => leg(root, k * g.legX, l.w, l.c, l.d, footOf(L))),
    live(time, rage) {
      stir(A, time, rage);
      A.head.rotation.set(-0.05 + 0.05 * Math.sin(time * 1.6) - 0.12 * rage, 0.22 * Math.sin(time * 0.8) * (1 - rage), 0.06 * Math.sin(time * 1.1) + 0.1 * rage * Math.sin(time * 11));
    },
  };
}

// ---------------------------------------------------------------- as a hero
const TALL = 6.4, WIDE = 6.6;    // the most a monster may be before Hero's own scale (a player's avatar: 5.5)

export class MonsterBody {
  constructor(look) {
    const g = parts(look);
    this.look = look;
    this.root = new THREE.Group();
    this.inner = new THREE.Group();
    const rig = new THREE.Group(), high = LEG + g.top;
    this.k = Math.min((TALL * (look.tall || 1)) / high, WIDE / g.wide);
    this.tall = high * this.k;
    this.faceY = (LEG + g.faceY) * this.k;
    rig.scale.setScalar(this.k);
    this.root.add(this.inner);
    this.inner.add(rig);
    const trunk = this.trunk = new THREE.Group();
    trunk.position.y = LEG;
    rig.add(trunk);
    this.live = assemble(look, trunk);
    this.bones = { Spine1: trunk, Neck1: this.live.head };
    this.elbows = this.live.arms.map((a) => a.low); this.knees = [];
    this.wrist = -look.arm.l[1] - 0.8;
    ['R', 'L'].forEach((side, i) => {
      this.bones[`Arm${side}_Offset`] = this.live.arms[i].top;
      const hip = new THREE.Group(), knee = new THREE.Group();
      hip.position.set((i ? 1 : -1) * g.legX, LEG, 0);
      knee.position.y = -THIGH;
      hip.add(mesh(g.legTop), knee);
      knee.add(mesh(g.legLow));
      rig.add(hip);
      this.bones[`Leg${side}_Offset`] = hip;
      this.knees.push(knee);
    });
    this.splay = look.torso[0] === 'thin' ? 0.12 : 0.24;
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
    const s = moving ? Math.sin(this.phase) : 0, breath = Math.sin(t * 2.1), out = this.splay + breath * 0.03;
    B.Spine1.quaternion.identity();
    B.Spine1.scale.set(1 - breath * 0.006, 1 + breath * 0.012, 1);
    B.Spine1.position.y = LEG + (moving ? Math.abs(Math.cos(this.phase)) * 0.35 : 0);
    B.Neck1.rotation.set(0.04 * Math.sin(t * 1.3), 0.12 * Math.sin(t * 0.7), 0.07 * Math.sin(t * 0.9));
    B.ArmR_Offset.rotation.set(s * 0.7, 0, -out);
    B.ArmL_Offset.rotation.set(-s * 0.7, 0, out);
    B.LegR_Offset.rotation.set(-s * 0.6, 0, 0);
    B.LegL_Offset.rotation.set(s * 0.6, 0, 0);
    this.elbows[0].rotation.x = -0.55; this.elbows[1].rotation.x = -0.4;
    this.knees[0].rotation.x = moving ? Math.max(0, Math.cos(this.phase)) * 0.9 : 0.04;
    this.knees[1].rotation.x = moving ? Math.max(0, -Math.cos(this.phase)) * 0.9 : 0.04;
    stir(this.live, t);
  }

  _swing(name, angle) { this.bones[name]?.rotateX(angle); }

  dispose() { /* (the blocks are shared by all of its kind) */ }
}
