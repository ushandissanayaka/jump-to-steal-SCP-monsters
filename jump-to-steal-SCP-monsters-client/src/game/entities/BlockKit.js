// What the living block characters are made of: limbs with real joints, feet, fists, faces and pictures out of
// little blocks. Used by the track's protectors (BlockGuardian.js) and the characters of the lucky blocks
// (BlockFolk.js).

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Voxels } from '../util/bake.js';

export const FLAT = { plain: true };   // (no studs: eyes, mouths)

// ---------------------------------------------------------------- the pieces
// A limb of two halves hung from (x, y, z): { top, low }, each a joint turning about its upper end. The
// lower half ends at -b under its joint, where end() may add a hand or a foot.
export function limb(parent, x, y, z, a, b, w, color, dark, end) {
  const top = new THREE.Group(), low = new THREE.Group();
  top.position.set(x, y, z);
  low.position.y = -a;
  top.add(new Voxels().box(0, -a, 0, w, a + w * 0.3, w, color).mesh(), low);
  const v = new Voxels().box(0, -b, 0, w * 0.92, b + w * 0.3, w * 0.92, color).box(0, -w * 0.45, 0, w * 1.12, w * 0.9, w * 1.12, dark);
  end?.(v, -b, low);
  low.add(v.mesh());
  parent.add(top);
  return { top, low };
}

// ---- the legs
export const LEG = 8.6;                 // from the hips to the ground, standing
export const THIGH = 3.8, SHIN = 3.8;   // (a little longer than they need to be: the knees are never quite straight)
export const ANKLE = 1.2;               // the ankle over the sole
export const BALL = 2.6, HEEL = -1.2;   // where the foot rolls (z from the ankle): over its ball, on its heel

// A leg hung from the hips at x: { top, low, foot, toes }, each a joint. w: how thick;
// build(foot, toes): the foot's blocks, from the ankle, and its toes', from the ball of the foot (both on the ground at -ANKLE and 0)
export function leg(parent, x, w, color, dark, build) {
  const [top, low, foot, toes] = [0, 1, 2, 3].map(() => new THREE.Group());
  top.position.set(x, LEG, 0); low.position.y = -THIGH; foot.position.y = -SHIN; toes.position.set(0, -ANKLE, BALL);
  top.rotation.order = 'ZXY';    // (leaning sideways last)
  top.add(new Voxels().box(0, -THIGH, 0, w, THIGH * 0.5, w, color).box(0, -THIGH * 0.55, 0, w * 1.25, THIGH * 0.65, w * 1.3, color).mesh(), low);
  low.add(new Voxels().box(0, -w * 0.45, 0.1, w * 1.12, w * 0.9, w * 1.15, dark)
    .box(0, -SHIN * 0.66, -w * 0.12, w * 1.02, SHIN * 0.5, w * 1.16, color).box(0, -SHIN - 0.2, 0, w * 0.8, SHIN * 0.5, w * 0.8, color).mesh(), foot);
  const a = new Voxels(), b = new Voxels();
  build(a, b, toes);
  foot.add(a.mesh(), toes);
  toes.add(b.mesh());
  parent.add(top);
  return { top, low, foot, toes, x };
}

// a bare block foot
export const foot = (color, dark) => (v, u) => {
  v.box(0, -ANKLE, 0.7, 2.6, 1.05, 3.9, color).box(0, -0.2, 0, 2, 0.8, 1.9, dark);
  for (const x of [-0.85, 0, 0.85]) u.box(x, 0, 0.55, 0.76, 0.8, 1.1, dark);
};
// a monster's: wide, three toes with long claws
export const claws = (color, dark) => (v, u, toes) => {
  v.box(0, -ANKLE, 0.6, 3.5, 1.2, 4, color).box(0, -0.1, 0.1, 2.7, 0.9, 2.5, dark);
  const list = [];
  for (const x of [-1.25, 0, 1.25]) {
    u.box(x, 0, 0.7, 1.05, 1, 1.6, dark);
    spike(list, x, 0.45, 1.4, 0.42, 2, [0, -0.22, 1]);
  }
  spike(list, 0, -0.75, -4, 0.4, 1.5, [0, -0.1, -1]);   // (the spur behind the heel: from the ball)
  list.at(-1).translate(0, 0.2, 0);
  toes.add(bones(list));
};

// Sharp things (fangs, claws, spines): four-sided points. spike: one, its root at (x, y, z), r wide, len
// long, pointing along dir; bones: all of them as one mesh
const _up = new THREE.Vector3(0, 1, 0), _dir = new THREE.Vector3(), _q = new THREE.Quaternion();
export function spike(list, x, y, z, r, len, dir) {
  list.push(new THREE.ConeGeometry(r, len, 4, 1).rotateY(Math.PI / 4).translate(0, len / 2, 0)
    .applyQuaternion(_q.setFromUnitVectors(_up, _dir.set(...dir).normalize())).translate(x, y, z));
}
export function bones(list, color = '#fff6e2') {
  const m = new THREE.Mesh(mergeGeometries(list), new THREE.MeshLambertMaterial({ color, flatShading: true }));
  m.castShadow = true;
  return m;
}

// a stick held in the fist at the wrist, pointing forward out of it; spikes: a club's
export function stick(low, y, wood, dark, spikes = null) {
  const v = new Voxels();
  v.box(0, -2.2, 0, 1.1, 0.7, 1.1, dark).box(0, -1.5, 0, 0.75, 3.4, 0.75, dark);
  v.box(0, 1.9, 0, 1.25, 3, 1.25, wood).box(0, 4.9, 0, 1.75, 5.2, 1.75, wood).box(0, 10.1, 0, 1.3, 0.5, 1.3, dark);
  if (spikes) for (const h of [5.6, 7.3, 9]) for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) v.box(x * 1.1, h, z * 1.1, 0.55, 0.55, 0.55, spikes, FLAT);
  const g = new THREE.Group();
  g.add(v.mesh());
  g.position.set(0, y, 0.2);
  g.rotation.x = 1.25;
  low.add(g);
}
export const fist = (color) => (v, y) => v.box(0, y - 0.9, 0, 1.9, 1.7, 1.9, color);

// Two eyes and what is round them, on a flat front at depth z. s: an eye's size, gap: from the middle to
// an eye's; brow: their colour, tilt: > 0 frowning
export function eyes(v, y, z, s, gap, brow, tilt = 0) {
  for (const k of [-1, 1]) {
    v.box(k * gap, y, z, s, s, 0.3, '#ffffff', FLAT);
    v.box(k * (gap - s * 0.12), y + s * 0.08, z + 0.15, s * 0.62, s * 0.72, 0.2, '#101014', FLAT);
    v.box(k * (gap - s * 0.12) + s * 0.14, y + s * 0.5, z + 0.26, s * 0.2, s * 0.2, 0.1, '#ffffff', FLAT);
    if (brow) v.box(k * gap, y + s * 1.12, z + 0.1, s * 1.2, s * 0.26, 0.6, brow, { rz: k * tilt });
  }
}
// a picture of little blocks on the front (rows from the top; '.': nothing), its middle at (0, y)
export function pixels(v, rows, y, z, p, colors, depth = 0.4) {
  rows.forEach((row, r) => [...row].forEach((c, i) => {
    if (colors[c]) v.box((i - (row.length - 1) / 2) * p, y + ((rows.length - 1) / 2 - r - 0.5) * p, z, p * 1.02, p * 1.02, depth, colors[c], FLAT);
  }));
}
