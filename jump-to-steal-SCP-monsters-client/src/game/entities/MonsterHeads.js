// The heads of the block monsters (Monsters.js): masks, skulls, a sun, beasts, things of the deep. Each is made by a
// function of its colours and gives { h: how tall it is, y: its face's height, draw(v, fire) }; it stands on 0, facing +z.

import { FLAT } from './BlockKit.js';
import { faceEyes, faceMouth } from './BlockFolk.js';
import { lump, horn, curl, flame } from './Monsters.js';

const id = (y) => y, INK = '#120d14', BONE = '#f4ead2', F = FLAT;
const eyes = (v, y, gap, s, z, o) => faceEyes(v, [y, gap, s, o], id, z);
const mouth = (v, y, kind, p, z, o) => faceMouth(v, [y, kind, p, o], id, z);
const both = (fn) => { fn(-1); fn(1); };
// a row of teeth from -w to w at height y, pointing dir (-1 down, 1 up)
export const teeth = (v, w, y, z, n, len, dir, r = 0.3, c = '#fffbe8') => { for (let i = 0; i < n; i++) horn(v, -w + (2 * w * i) / (n - 1), y, z, r, len * (i % 2 ? 0.72 : 1), [0, dir, 0.08], c); };
// a hollow black eye with a light in it
const hollow = (v, y, gap, s, z, light) => both((k) => { v.box(k * gap, y - s * 0.6, z, s, s * 1.2, 0.3, INK, F).box(k * gap, y - s * 0.4, z, s * 1.25, s * 0.8, 0.28, INK, F); if (light) v.box(k * gap, y - s * 0.16, z + 0.1, s * 0.34, s * 0.34, 0.3, light, F); });

const HATS = {
  hood: (v, c) => v.box(0, 0, -1.9, 5.9, 6.6, 1.8, c).box(0, 5.7, -0.7, 5.6, 1.1, 3.6, c),
  bald: () => {},
  hair: (v, c) => { v.box(0, 5.2, -0.9, 5.6, 1.7, 4.2, c).box(0, -4.6, -2.2, 5.8, 10.6, 1.6, c); both((k) => v.box(k * 2.8, -3.6, -0.6, 0.9, 9.4, 2.6, c)); },
  short: (v, c) => { v.box(0, 5, -1, 5.5, 1.7, 4, c).box(0, 1.6, -2.3, 5.2, 4.6, 1.3, c); },
  top: (v, c) => v.box(0, 5.9, -0.2, 7.4, 0.7, 6.2, c).box(0, 6.6, -0.2, 4.8, 3.6, 4.2, c).box(0, 6.6, -0.2, 5, 0.9, 4.4, '#b8182c'),
  straw: (v, c) => v.box(0, 5.4, -0.2, 9, 0.7, 7.8, c).box(0, 6.1, -0.2, 5.4, 1.8, 4.8, c).box(0, 7.9, -0.2, 3.6, 1.2, 3.2, c),
  crown: (v, c) => { v.box(0, 5.8, -0.2, 6, 1.2, 4.8, c); for (const x of [-2.5, 0, 2.5]) for (const z of [-2.2, 1.8]) horn(v, x, 7, z, 0.7, x ? 1.8 : 2.8, [0, 1, 0], c); v.box(0, 6, 2.3, 0.9, 0.8, 0.3, '#ff2a4a', F); },
};

// ---------------------------------------------------------------- faces of people, sort of
// a mask over a face. o: { ink, eye: 'hollow' | 'big' | 'dot', light, mouth, p, cheeks, tears, hat: [kind, colour], back, crack }
export const mask = (c, o = {}) => ({ h: o.hat?.[0] === 'top' ? 10 : o.hat?.[0] === 'bald' ? 6.2 : 6.9, y: 3, draw(v) {
  lump(v, 0, 0, -0.5, 4.9, 6, 3.6, o.back || INK, 0.4);
  lump(v, 0, -0.2, 0.7, 5.2, 6.2, 2.8, c, 0.6);
  if (o.eye === 'big') eyes(v, 3.7, 1.25, 1.9, 2.12, { iris: o.light || '#e8201a', brow: o.brow, tilt: 0.4 }); else if (o.eye === 'dot') eyes(v, 3.7, 1.25, 1.7, 2.12, { style: 'dot' }); else hollow(v, 3.7, 1.25, 1.5, 2.1, o.light);
  mouth(v, 1.5, o.mouth || 'grin', o.p || 0.34, 2.12);
  if (o.cheeks) both((k) => v.box(k * 1.9, 1.7, 2.02, 0.9, 0.9, 0.4, o.cheeks, F));
  if (o.tears) both((k) => v.box(k * 1.25, 0.8, 2.02, 0.5, 2, 0.34, o.tears, F));
  if (o.crack) for (const [x, y, z] of [[0.3, 5.4, 0.5], [0.7, 4.9, -0.5], [0.4, 4.3, 0.6]]) v.box(x, y, 2.02, 0.2, 0.9, 0.3, INK, { ...F, rz: z });
  if (o.hat) HATS[o.hat[0]](v, o.hat[1]);
} });
export const sun = (c, d) => ({ h: 7.6, y: 3.4, draw(v) {
  lump(v, 0, 0.4, 0, 5.8, 6, 3.2, c, 0.7);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, x = Math.sin(a), y = Math.cos(a); horn(v, x * 2.6, 3.4 + y * 2.7, -0.3, 0.75, i % 2 ? 2.2 : 3.4, [x, y, 0], i % 2 ? d : c); }
  hollow(v, 4.3, 1.3, 1.3, 1.62, '#ffd23a'); v.box(0, 2.9, 1.8, 0.8, 1.3, 0.7, d);
  both((k) => v.box(k * 1.3, 5.2, 1.7, 1.7, 0.4, 0.5, d, { ...F, rz: k * 0.35 }).box(k * 2.1, 2.7, 1.6, 0.9, 0.7, 0.4, d, F));
  mouth(v, 1.9, 'grin', 0.38, 1.66);
} });
export const skull = (c = BONE, o = {}) => ({ h: o.up || 6.4, y: 3.2, draw(v, f) {
  lump(v, 0, 1.7, -0.2, 5.4, 4.6, 5, c, 0.7); v.box(0, 1, 0.3, 4, 1.2, 3.6, c);
  hollow(v, 3.6, 1.25, 1.6, 2.2, o.light || '#ff2a1a'); v.box(0, 2, 2.2, 0.8, 0.9, 0.3, INK, F);
  v.box(0, 0.7, 2, 3.4, 0.7, 0.4, INK, F); for (let x = -1.4; x <= 1.41; x += 0.7) v.box(x, 0.95, 2.1, 0.55, 0.7, 0.5, '#fffdf0', F).box(x, 0.1, 1.9, 0.55, 0.65, 0.5, '#fffdf0', F);
  v.box(0, -0.7, 0.4, 3.8, 1, 3.2, c);
  if (o.horns === 'antlers') both((k) => { curl(v, k * 1.8, 5.8, 0, 0.8, 6, [k * 0.8, 1, 0], [k * 0.2, 1, 0], '#8a6a4a', '#c8a880'); for (const [a, b, l] of [[3, 7.4, 2.4], [3.9, 9, 2], [2.4, 6.6, 1.6]]) horn(v, k * a, b, 0, 0.4, l, [k, 0.5, 0.4], '#c8a880'); });
  if (o.horns === 'demon') both((k) => curl(v, k * 2.2, 5.2, 0, 1.4, 5.6, [k, 0.5, 0], [k * 0.1, 1, 0.2], '#2a1a20', '#7a1a1a'));
  if (o.hood) v.box(0, -0.6, -2.4, 7, 7.6, 1.8, o.hood).box(0, 6, -0.6, 6.4, 1.4, 5.4, o.hood).box(-3.2, -0.6, -0.6, 0.9, 7, 4.8, o.hood).box(3.2, -0.6, -0.6, 0.9, 7, 4.8, o.hood);
  if (o.fire) for (const [x, z, h] of [[-1.8, -0.6, 3.6], [0, 0, 5.4], [1.8, -0.6, 4], [-0.9, -1.8, 4.4], [1, -1.9, 3.8]]) flame(f, x, 5.6, z, 1.7, h, -x * 0.08);
  if (o.hat) HATS[o.hat[0]](v, o.hat[1]);
} });
// a mouth as tall as the head, two eyes deep inside it
export const maw = (c, d, o = {}) => ({ h: 9.4, y: 4.4, draw(v) {
  lump(v, 0, -0.6, -1.2, 6.8, 9, 4.6, c, 1); v.box(0, 8.2, -2, 3.8, 1.6, 3, c, { rx: -0.3 });
  v.box(0, 0.6, 1, 4.6, 6.8, 0.6, '#08060a', F).box(0, 0.2, 0.96, 3.2, 7.8, 0.6, '#08060a', F);
  both((k) => { v.box(k * 2.75, 0.4, 1.2, 1.1, 7, 1.3, c).box(k * 2.1, 6.9, 1.2, 1.4, 1.1, 1.3, c).box(k * 2.1, -0.3, 1.2, 1.4, 1.1, 1.3, c).box(k * 3.2, 2, 0.8, 0.8, 3.4, 1.2, d); });
  v.box(0, 7.6, 1.2, 3.2, 1, 1.3, c).box(0, -1, 1.2, 3.2, 1.1, 1.4, c);
  eyes(v, o.eyeY ?? 3.4, 0.95, 1.7, 1.24, { white: o.white || '#b8b4f4', iris: o.iris || '#4a3aa8' });
  if (o.teeth) { teeth(v, 1.7, 7.4, 1.6, 6, 1.7, -1); teeth(v, 1.7, 0.2, 1.6, 6, 1.5, 1); }
} });
export const boxy = (c, d, o = {}) => ({ h: 7.4, y: 3.2, draw(v, f) {
  v.box(0, -0.4, 0, 6.4, 2.4, 5.6, c).box(0, 2, -0.6, 5.2, 1.8, 3.8, '#2a0508').box(0, 3.6, 0, 6.6, 2.8, 5.8, c, { rx: -0.12 }).box(0, 6.2, -0.1, 7, 0.8, 6.2, d, { rx: -0.12 });
  teeth(v, 2.7, 3.7, 2.6, 7, 1.8, -1, 0.42); teeth(v, 2.5, 1.9, 2.4, 6, 1.4, 1, 0.42); v.box(0, 1.9, 1.4, 2, 0.4, 3.4, '#ff3a5a', F);
  eyes(v, 5.1, 1.5, 1.7, 2.9, { white: '#ffe04a', iris: '#ff2a0a', brow: d, tilt: 0.45 });
  both((k) => horn(v, k * 2.4, 6.8, 0, 0.9, 2.8, [k * 0.35, 1, 0], o.horn || BONE));
  if (o.fire) for (const [x, h] of [[-1.2, 3.4], [0, 5], [1.2, 3.8]]) flame(f, x, 6.6, -1.4, 1.6, h, -x * 0.1);
} });
export const sack = (c, d) => ({ h: 9.4, y: 3, draw(v) {
  lump(v, 0, 0, 0, 5.4, 6, 4.8, c, 0.8); v.box(0, -0.6, 0, 4.2, 0.9, 3.8, d);
  both((k) => { v.box(k * 1.3, 3, 2.35, 1.5, 1.5, 0.3, INK, F).box(k * 1.3, 3.6, 2.4, 1.1, 0.24, 0.4, '#e8d8b0', { ...F, rz: 0.78 }).box(k * 1.3, 3.6, 2.4, 1.1, 0.24, 0.4, '#e8d8b0', { ...F, rz: -0.78 }); });
  v.box(0, 1.5, 2.35, 3.8, 0.3, 0.3, INK, F); for (let x = -1.6; x <= 1.7; x += 0.8) v.box(x, 1.1, 2.4, 0.24, 1.1, 0.3, INK, F);
  v.box(1.7, 4.4, 2.3, 1.2, 1.2, 0.3, '#7a4a8a', F); HATS.straw(v, '#d8a83a');
} });
export const eyeball = (iris = '#b81cff', vein = '#ff5a6a') => ({ h: 7.6, y: 3.6, draw(v) {
  lump(v, 0, 0, 0, 7.2, 7.4, 7, '#f6eef0', 1.2);
  for (const [r, z, c] of [[2, 3.4, iris], [1.5, 3.5, '#ffffff'], [1.3, 3.56, iris], [0.8, 3.7, INK]]) v.box(0, 3.7 - r, z, r * 1.3, r * 2, 0.4, c, F).box(0, 3.7 - r * 0.65, z, r * 2, r * 1.3, 0.4, c, F);
  v.box(0.6, 4.2, 3.9, 0.6, 0.6, 0.3, '#ffffff', F);
  for (const [x, y, a] of [[-2.5, 5.4, 0.8], [2.6, 5.2, -0.7], [-2.6, 1.8, -0.8], [2.5, 1.7, 0.8]]) v.box(x, y, 3.2, 1.6, 0.22, 0.6, vein, { ...F, rz: a });
} });
// three masks on one lump of a head
export const faces = (c, list) => ({ h: 8.8, y: 3, draw(v) {
  lump(v, 0, 0, -0.8, 7, 8, 5, c, 1);
  list.forEach(([x, y, m, kind, light], i) => { lump(v, x, y, 1.4, 3.3, 4, 1.8, m, 0.4); both((k) => v.box(x + k * 0.75, y + 2.1, 2.2, 0.85, 0.95, 0.3, INK, F).box(x + k * 0.75, y + 2.4, 2.3, 0.3, 0.3, 0.3, light, F)); mouth(v, y + 1.1, kind, 0.22, 2.24, { x }); });
} });

// ---------------------------------------------------------------- beasts
// a beast's head. o: { snout: [w, h, l], ears, horns, eye, brow, tusks, fangs, mane, nose, beard, patch, fire }
export const beast = (c, d, o = {}) => {
  const [sw, sh, sl] = o.snout || [2.8, 2, 2.6];
  return { h: 6.6, y: 3, draw(v, f) {
    lump(v, 0, 0.4, -0.4, 5.6, 5.6, 5, c, 0.7);
    if (o.mane) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; v.box(Math.sin(a) * 3.3, 2.2 + Math.cos(a) * 3.3, -0.9, 2.1, 2.1, 2.8, i % 2 ? o.mane : d, { rz: -a }); }
    // the snout, its mouth open under it
    v.box(0, 1.3, 2 + sl / 2, sw, sh, sl, d === c ? c : o.muzzle || c).box(0, 0.2, 1.6 + sl * 0.42, sw * 0.86, 0.8, sl * 0.84, o.muzzle || d).box(0, 0.9, 1.8 + sl * 0.44, sw * 0.8, 0.5, sl * 0.8, '#7a0a1c', F);
    v.box(0, 1.3 + sh * 0.6, 2 + sl, sw * 0.55, sh * 0.42, 0.5, o.nose || INK, F);
    if (o.flat) both((k) => v.box(k * sw * 0.22, 1.3 + sh * 0.35, 2.1 + sl, sw * 0.16, sh * 0.36, 0.5, '#5a1a2a', F));
    if (o.fangs !== false) both((k) => { for (let i = 0; i < (sl > 4 ? 6 : 3); i++) { const z = 1.9 + sl - i * (sl > 4 ? 0.95 : 0.8); horn(v, k * sw * 0.42, 1.5, z, 0.26, i ? 0.8 : 1.3, [0, -1, 0], '#fffbe8'); if (i) horn(v, k * sw * 0.36, 0.8, z - 0.3, 0.24, 0.8, [0, 1, 0], '#fffbe8'); } });
    if (o.tusks) both((k) => curl(v, k * sw * 0.5, 0.8, 1.4 + sl, 0.6, 2.4, [k * 0.7, 0.2, 0.6], [k * 0.1, 1, 0.2], BONE, '#fffbe8', 3));
    if (o.high) both((k) => v.box(k * 1.7, 5.4, 0.8, 1.9, 1.7, 1.9, c)); // (a croc's, a frog's eyes stand up on its head)
    eyes(v, o.high ? 6.3 : 4.3, o.high ? 1.7 : 1.5, 1.6, o.high ? 1.8 : 2.1, { white: o.white || '#ffe88a', iris: o.eye || '#e8201a', brow: o.brow || d, tilt: 0.42 });
    if (o.patch) v.box(1.5, 3.3, 1.72, 2.3, 2.2, 0.5, o.patch);
    if (o.beard) v.box(0, -2, 1.4, 1.5, 2.6, 1.3, o.beard).box(0, -3, 1.4, 0.8, 1.2, 0.8, o.beard);
    if (o.fin) v.box(0, 5.4, -0.8, 0.9, 2, 3.2, d, { rx: -0.35 }).box(0, 7, -1.6, 0.8, 1.6, 1.8, d, { rx: -0.45 });
    if (o.gills) both((k) => { for (const z of [-1.4, -0.4, 0.6]) v.box(k * 2.8, 1.2, z, 0.3, 2.4, 0.35, '#5a0a18', F); });
    both((k) => ({
      point: () => { horn(v, k * 1.9, 5.4, -0.4, 1.2, 2.8, [k * 0.25, 1, 0], c); horn(v, k * 1.9, 5.5, 0.1, 0.7, 1.9, [k * 0.25, 1, 0.1], o.inner || '#e88a9a'); },
      round: () => v.box(k * 2.3, 5, -0.6, 1.9, 1.9, 1, c).box(k * 2.3, 5.4, -0.1, 1.1, 1.1, 0.4, o.inner || d, F),
      long: () => v.box(k * 1.4, 5.6, -0.6, 1.4, 4.4, 0.9, c, { rz: -k * 0.12 }).box(k * 1.45, 6.1, -0.1, 0.7, 3.3, 0.3, o.inner || '#ff9ab8', { ...F, rz: -k * 0.12 }).box(k * 1.9, 9.4, -0.5, 1.3, 1.6, 0.9, c, { rz: -k * 0.8 }),
      flop: () => v.box(k * 2.9, 3.2, -0.2, 1, 2.8, 2, d, { rz: k * 0.35 }),
      side: () => v.box(k * 3.5, 3.8, -0.6, 2.4, 1.2, 0.9, d, { rz: k * 0.3 }),
      wide: () => { v.box(k * 2.9, 4, -0.6, 2.6, 3.4, 0.8, c, { rz: -k * 0.5 }); horn(v, k * 3.6, 6.4, -0.6, 1, 2.6, [k * 0.6, 1, 0], c); },
    }[o.ears]?.()));
    if (o.horns === 'bull') both((k) => curl(v, k * 2.6, 5, -0.4, 1.5, 6.4, [k, 0.1, 0.1], [k * 0.2, 1, 0.5], o.horn || BONE, o.tip || '#3a2a20'));
    if (o.horns === 'ram') both((k) => curl(v, k * 1.7, 5.4, -0.4, 1.7, 8.4, [k * 0.6, 1, -0.6], [k * 0.7, -1, 0.9], o.horn || '#c8b48a', o.tip || '#8a7450', 6));
    if (o.horns === 'back') both((k) => curl(v, k * 1.4, 5.6, -0.6, 1.1, 5.4, [k * 0.3, 1, -0.3], [k * 0.4, 0.4, -1], o.horn || '#3a3038', o.tip || BONE));
    if (o.fire) for (const [x, z, h] of [[-1.4, -0.4, 3.2], [0, -1, 4.8], [1.4, -0.4, 3.6], [0, -2.4, 3.4]]) flame(f, x, 5.4, z, 1.6, h, -x * 0.1);
  } };
};
export const bird = (c, d, o = {}) => ({ h: 6.8, y: 3.4, draw(v) {
  lump(v, 0, 0, -0.2, 5, 6, 4.8, c, 0.8);
  if (o.owl) { both((k) => { v.box(k * 1.4, 2.2, 1.9, 2.5, 2.9, 0.6, d); horn(v, k * 1.8, 5.6, 0, 0.9, 2.4, [k * 0.5, 1, 0], c); }); eyes(v, 3.7, 1.35, 2.2, 2.3, { white: '#ffd23a', iris: '#ff7a0a', brow: c, tilt: 0.4 }); horn(v, 0, 2.9, 2.2, 0.7, 2, [0, -0.7, 0.7], o.beak || '#ffb01e'); }
  else {
    eyes(v, 3.9, 1.4, 1.7, 2.2, { white: o.white || '#ffffff', iris: o.eye || '#e8201a' });
    v.box(0, 2, 2.8, 1.9, 1.6, 2, o.beak || '#2a2630').box(0, 1.6, 4.4, 1.4, 1.3, 2, o.beak || '#2a2630', { rx: 0.22 }); horn(v, 0, 1.9, 5.2, 0.75, 2.8, [0, -0.55, 1], o.beak || '#2a2630');
  }
  if (o.goggles) both((k) => v.box(k * 1.4, 2.9, 2.1, 2.2, 2.1, 0.6, '#b8862a').box(k * 1.4, 3.2, 2.3, 1.5, 1.5, 0.6, '#ff3a2a', F));
  for (const [x, l] of [[-1, 2], [0, 3], [1, 2.2]]) horn(v, x, 5.5, -0.8, 0.6, l, [x * 0.3, 1, -0.6], d);
  if (o.hat) HATS[o.hat[0]](v, o.hat[1]);
} });
export const frog = (c, d, o = {}) => ({ h: 6.6, y: 2.8, draw(v) {
  lump(v, 0, -0.4, 0.2, 8.6, 5, 6.4, c, 1); both((k) => lump(v, k * 2.4, 3.4, 0.8, 2.8, 2.8, 2.8, c, 0.5));
  eyes(v, 5, 2.4, 2, 2.3, { white: '#ffe04a', iris: '#8a1a0a' });
  v.box(0, 1.6, 3.2, 7, 0.5, 0.5, INK, F).box(0, 0.2, 3.2, 6.2, 1.4, 0.4, '#8a0a24', F); teeth(v, 2.9, 1.7, 3.5, 7, 0.9, -1, 0.26); v.box(1, -1.8, 3.6, 1.6, 2.4, 0.4, '#ff5a7a', F);
  for (const [x, y] of [[-3.3, 3.2], [3.2, 2.8], [0, 4.2]]) v.box(x, y, 2.4, 0.9, 0.7, 1.4, d);
} });
export const octo = (c, d, o = {}) => ({ h: 8.6, y: 3, draw(v) {
  lump(v, 0, 2.4, -1, 7, 6, 6.6, c, 1.2); lump(v, 0, 0.6, 0, 5.6, 4, 5, c, 0.7);
  for (const [x, y] of [[-2, 7], [1.6, 7.4], [2.4, 5.8], [-0.4, 7.9]]) v.box(x, y, 1.8, 1, 0.8, 0.9, d);
  eyes(v, 4, 1.6, 2, 2.3, { white: '#ffe88a', iris: o.eye || '#141018', brow: d, tilt: 0.42 });
  for (const [i, x] of [-2.2, -1.1, 0, 1.1, 2.2].entries()) curl(v, x, 1.2, 2, 1.1, i % 2 ? 5.4 : 4.4, [x * 0.1, -1, 0.35], [x * 0.4, -0.5, 0.9], c, d, 4);
} });
export const spider = (c, d, eye = '#ff2a1a') => ({ h: 6, y: 3, draw(v) {
  lump(v, 0, 0, 0, 5.6, 5.4, 5, c, 0.8); v.box(0, 4.8, -0.4, 3.6, 0.9, 3.2, d);
  for (const [x, y, s] of [[-1, 3, 1.5], [1, 3, 1.5], [-2, 4, 0.9], [2, 4, 0.9], [-0.7, 4.4, 0.8], [0.7, 4.4, 0.8], [-2.1, 2.4, 0.7], [2.1, 2.4, 0.7]]) v.box(x, y - s / 2, 2.4, s, s, 0.5, eye, F).box(x + s * 0.18, y + s * 0.12, 2.5, s * 0.3, s * 0.3, 0.5, '#ffffff', F);
  both((k) => { v.box(k * 1, 0.4, 2.8, 1, 1.4, 1.2, d); horn(v, k * 1, 0.7, 3.2, 0.5, 2.4, [-k * 0.35, -1, 0.2], BONE); });
} });
export const angler = (c, d) => ({ h: 7, y: 2.8, draw(v, f) {
  lump(v, 0, 1, -0.6, 7.4, 5.4, 6, c, 1); v.box(0, -1.2, 0.8, 7.2, 2, 6.4, c).box(0, 0.6, 1, 6, 1.4, 4, '#4a0818', F);
  teeth(v, 2.9, 0.6, 3.7, 8, 2.5, 1, 0.34); teeth(v, 2.6, 2.2, 2.5, 7, 1.8, -1, 0.32);
  eyes(v, 4.3, 2.1, 1.6, 2.4, { white: '#d8fff4', iris: '#141018' });
  both((k) => v.box(k * 4.2, 1.6, -1, 1.8, 3, 0.7, d, { ry: k * 0.5 })); v.box(0, 6, -1.4, 0.8, 1.8, 3, d);
  curl(v, 0, 6, 0.6, 0.6, 6, [0, 1, 0.3], [0, -0.1, 1], d, d, 5); f.box(0, 7.6, 5.2, 1.5, 1.5, 1.5, '#8affea', F).box(0, 7.9, 5.2, 0.9, 0.9, 1.7, '#ffffff', F);
} });
export const serpent = (c, d, o = {}) => ({ h: 5.6, y: 2.6, draw(v) {
  lump(v, 0, 0, 0.6, 5, 4.6, 6.4, c, 0.7); v.box(0, 0.6, 3.6, 3.8, 0.5, 1.4, '#7a0a1c', F);
  if (o.cobra) both((k) => v.box(k * 3.4, -4.4, -0.8, 3, 7.4, 0.9, c, { rz: -k * 0.12 }).box(k * 3.4, -3.4, -0.3, 1.6, 4.8, 0.3, d, { ...F, rz: -k * 0.12 }));
  eyes(v, 3.2, 1.4, 1.4, 3.8, { white: '#ffe04a', iris: '#1a7a1a', brow: d, tilt: 0.5 });
  both((k) => horn(v, k * 1.2, 1, 3.8, 0.34, 1.8, [0, -1, 0.1], '#fffbe8')); v.box(0, 0.2, 5, 0.5, 0.3, 2.4, '#ff2a4a', F);
  if (o.horns) both((k) => curl(v, k * 1.4, 4.2, -1, 0.9, 3.8, [k * 0.4, 1, -0.4], [k * 0.2, 0.5, -1], BONE, BONE, 4));
} });
// several heads on one body, each on a neck of its own: [[head, x, neck, lean]]
export const many = (list, c, d) => ({ h: Math.max(...list.map(([m, , n]) => n + m.h)), y: 5, draw(v, f) {
  for (const [m, x, n, z] of list) {
    const shift = (to) => new Proxy(to, { get: (t, key) => (key === 'box' ? (a, b, e, ...r) => { t.box(a + x, b + n, e + z, ...r); return shift(to); } : key === 'positions' ? { get length() { return t.positions.length; }, push: (a, b, e) => t.positions.push(a + x, b + n, e + z) } : t[key]) });
    for (let i = 0; i < 4; i++) v.box(x * (0.4 + 0.2 * i), (n * i) / 4 - 0.4, z * (i / 4), 2.4, n / 4 + 0.7, 2.4, i % 2 ? d : c);
    m.draw(shift(v), shift(f));
  }
} });
