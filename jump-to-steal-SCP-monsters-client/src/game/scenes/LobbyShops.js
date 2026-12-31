// The starting place's shops: timber market stalls under a two-tiered roof of real tiles, with a lit window
// storey between the tiers, lanterns, a worktop, shelves of wares and a keeper.

import { makeTextPlane } from '../util/canvasText.js';
import { solid, line, fx, block, eye, INK, WHITE, GOLD, STEEL } from './lobbyKit.js';

const OAK = '#b8702e', OAK_D = '#7e4620', PLANK = '#d89a58';

// spec: { stripe: the roof's colour, sign, title: the label's lines, height: a line's height }
export function stall(p, { stripe, sign, title, height = 3.2 }, keeper, wares) {
  const W = 17, D = 9.6, X = W / 2 - 0.9, Z = D / 2 - 0.9, SZ = D / 2 + 3.1;   // (SZ: the sign)
  solid(p, (s) => {
    // a stone footing with a step, a plank floor
    s.box(0, 0, 0, W + 2.4, 0.7, D + 2.4, '#8d8f9c', { f: 'stone', r: 0.2 }).box(0, 0, D / 2 + 2, 8, 0.4, 2.4, '#a2a4b0', { f: 'stone', r: 0.15 });
    for (let i = 0; i < 9; i++) s.box(-W / 2 + (i + 0.5) * (W / 9), 0.7, 0, W / 9 - 0.06, 0.25, D, i % 2 ? PLANK : '#c98a48', { f: 'wood', r: 0.05 });
    // four turned posts on stone feet, with braces up to the beams
    for (const x of [-X, X]) for (const z of [-Z, Z]) {
      s.box(x, 0.7, z, 2, 1.1, 2, '#787a88', { f: 'stone' }).lathe(x, 1.8, z, [[0.8, 0], [0.8, 0.5], [0.55, 0.9], [0.62, 5], [0.55, 9.6], [0.85, 10.1], [0.85, 10.8]], OAK, { f: 'wood', seg: 14 });
      s.ring(x, 2.5, z, 0.76, 0.14, GOLD, { f: 'gold', rx: Math.PI / 2, seg: 16 }).rod([x, 9.6, z], [x - Math.sign(x) * 2.6, 12.2, z], 0.3, OAK_D, { f: 'wood' });
    }
    for (const z of [-Z, Z]) s.box(0, 12, z, W + 1.4, 1.2, 1.2, OAK_D, { f: 'wood' });
    for (const x of [-X, X]) s.box(x, 12, 0, 1.2, 1.2, D + 1.4, OAK_D, { f: 'wood' });
    // the back wall and the low side walls, in planks
    for (let i = 0; i < 10; i++) s.box(-X + 0.8 + i * ((X * 2 - 1.6) / 9), 0.9, -Z, (X * 2) / 10, 11.2, 0.5, i % 2 ? '#a8622a' : OAK, { f: 'wood', r: 0.08 });
    for (const x of [-X, X]) for (let i = 0; i < 4; i++) s.box(x, 1 + i * 1.05, 0, 0.5, 1, D - 2.4, i % 2 ? OAK : '#a8622a', { f: 'wood', r: 0.08 });
    // the counter: panels in a frame under a thick rounded worktop
    s.box(0, 0.9, Z, W - 2.2, 3.1, 0.9, OAK, { f: 'wood' });
    for (let i = 0; i < 4; i++) s.box(-5.4 + i * 3.6, 1.4, Z + 0.45, 3, 2.1, 0.3, PLANK, { f: 'wood' }).ball(-5.4 + i * 3.6, 2.45, Z + 0.62, 0.24, GOLD, { f: 'gold', seg: 10 });
    s.box(0, 4, Z + 0.3, W + 0.8, 0.8, 3.4, '#f0dcc0', { f: 'wood', r: 0.3 });
    // two shelves at the back for the wares
    for (const y of [5.4, 8.4]) { s.box(0, y, -Z + 1.1, X * 2 - 1.4, 0.35, 1.9, OAK_D, { f: 'wood' }); for (const x of [-5, 0, 5]) s.rod([x, y - 0.9, -Z + 0.3], [x, y, -Z + 1.6], 0.14, STEEL, { f: 'metal', seg: 6 }); }
    // the sign, on two brackets at the front of the eaves (clear of the keeper's face)
    s.box(0, 11.9, SZ, 11.4, 3, 0.7, OAK_D, { f: 'wood', r: 0.3 }).box(0, 12.25, SZ + 0.3, 10.6, 2.3, 0.5, stripe, { r: 0.2 }).bolts(0, 13.4, SZ + 0.7, 9.8, 2.1, GOLD, 0.2);
    for (const x of [-4.4, 4.4]) s.rod([x, 13, Z], [x, 13, SZ], 0.22, STEEL, { f: 'metal', seg: 8 });
    // the lower roof, a storey of lit windows, the upper roof with its golden finial
    s.roof(13.2, W + 5.4, D + 5.4, W - 5, D - 4.4, 3.9, [stripe, WHITE]);
    s.box(0, 17, 0, W - 5.8, 2.9, D - 5, OAK, { f: 'wood' });
    for (const z of [-1, 1]) for (let i = 0; i < 4; i++) s.box(-3.9 + i * 2.6, 17.7, (z * (D - 5)) / 2, 1.8, 1.7, 0.35, '#ffe08a', { f: 'glow' }).box(-3.9 + i * 2.6, 17.7, z * ((D - 5) / 2 + 0.12), 0.18, 1.7, 0.35, OAK_D, { f: 'wood' }).box(-3.9 + i * 2.6, 18.45, z * ((D - 5) / 2 + 0.12), 1.8, 0.18, 0.35, OAK_D, { f: 'wood' });
    s.roof(19.9, W - 1.4, D - 0.8, 6.4, 0.7, 3.8, [stripe, WHITE], { tile: 1.15 });
    s.lathe(0, 24.2, 0, [[0.9, 0], [0.5, 0.5], [0.95, 1.2], [0.95, 1.7], [0.3, 2.3], [0.42, 2.7], [0, 3.8]], GOLD, { f: 'gold' });
    for (const x of [-3, 3]) s.ball(x, 24.6, 0, 0.6, GOLD, { f: 'gold', seg: 12 });
    // lanterns under the front corners
    for (const x of [-1, 1]) {
      const lx = x * (W / 2 + 1.5), lz = D / 2 + 1.5;
      s.rod([lx, 12.8, lz], [lx, 11.7, lz], 0.08, INK, { f: 'metal', seg: 6 }).cyl(lx, 11.2, lz, 0.75, 0.5, INK, { r2: 0.3, f: 'metal', seg: 8 }).cyl(lx, 9.8, lz, 0.55, 1.4, '#ffd87a', { r2: 0.68, f: 'glow', seg: 8 }).cyl(lx, 9.5, lz, 0.6, 0.3, INK, { f: 'metal', seg: 8 });
    }
    wares?.(s, -Z + 1.1, Z + 0.4);
  });
  p.add(makeTextPlane([line(sign, 100, '#ffffff', { strokeWidth: 13 })], 2.5), 0, 13.4, SZ + 0.88);
  // the keeper breathes and sways a little
  const who = solid(p, keeper, 0, 0.9, 0.2), y0 = who.position.y;
  fx(p.place, (dt, t) => { who.position.y = y0 + Math.sin(t * 2.2) * 0.12 * p.k; who.rotation.y = p.ry + Math.sin(t * 0.8) * 0.16; });
  p.solid(-W / 2 - 0.6, W / 2 + 0.6, -D / 2 - 0.6, D / 2 + 1);
  p.label(title, title.length > 1 ? height * 1.9 : height, title.length > 1 ? 31 : 29.8);
}

// the keepers: built of blocks
export const KEEPERS = {
  // a cheerful wooden log
  log(s) {
    const A = '#c07a34', B = '#8a5220', wood = { f: 'wood' };
    block(s, 0, 0, 0, 3.4, 8.4, 2.8, A, wood); block(s, 0, 8.4, 0, 2.8, 0.3, 2.2, '#f0c888', wood); block(s, 0, 8.7, 0, 1.4, 0.12, 1.1, '#b07838', wood);
    for (const y of [1.6, 4.4]) block(s, 0, y, 0, 3.5, 0.35, 2.9, B, wood);
    for (const x of [-1, 1]) { eye(s, x * 0.8, 6.3, 1.45, 1.1); block(s, x * 2.4, 4.4, 0.2, 1.5, 0.9, 0.9, B, wood); block(s, x * 3, 5.2, 0.2, 0.9, 1.8, 0.9, B, wood); block(s, x * 0.75, 5.5, 1.45, 0.4, 0.4, 0.25, '#4a2408'); }
    block(s, 0, 5.15, 1.45, 1.5, 0.4, 0.25, '#4a2408'); block(s, 0.9, 9, 0, 1.6, 0.5, 0.9, '#4fc03a'); block(s, 0.2, 8.7, 0, 0.35, 0.8, 0.35, '#4a8a2a');
  },
  // a strong man in a brown coat and tie
  coat(s) {
    const C = '#6e3a1c', D = '#4e2610', SKIN = '#e8b48a', HAIR = '#2a1810';
    block(s, 0, 0, 0, 4.8, 6.2, 2.6, C); block(s, 0, 2.8, 1.25, 1.8, 3.4, 0.3, WHITE); block(s, 0, 3, 1.42, 0.6, 2.6, 0.25, '#c8202a'); block(s, 0, 5.5, 1.44, 0.9, 0.6, 0.3, '#c8202a');
    for (const x of [-1, 1]) { block(s, x * 1.35, 2.8, 1.32, 0.9, 3.4, 0.35, D); block(s, x * 3.2, 2.8, 0, 1.6, 3.4, 2.2, C); block(s, x * 3.2, 2.2, 0.9, 1.5, 1.2, 3, D); block(s, x * 3.2, 2.2, 2.7, 1.3, 1.1, 0.9, SKIN); }
    block(s, 0, 6.2, 0, 3, 3, 2.8, SKIN); block(s, 0, 8.6, -0.2, 3.3, 1.1, 3, HAIR); for (const x of [-1, 1]) { block(s, x * 1.55, 7.2, -0.5, 0.3, 1.6, 1.9, HAIR); eye(s, x * 0.7, 7.4, 1.4, 0.8); block(s, x * 0.7, 8.25, 1.45, 0.9, 0.25, 0.25, HAIR); }
    block(s, 0, 6.8, 1.45, 1.6, 0.4, 0.3, HAIR);
  },
  // an old trader in green with a great white beard
  elder(s) {
    const G = '#2f7a28', SKIN = '#e0b07a', W = '#f4f6fa';
    block(s, 0, 0, 0, 4.6, 5.8, 2.8, G); block(s, 0, 2, 0, 4.7, 0.7, 2.9, '#7a4a1c'); block(s, 0, 1.9, 1.45, 1, 0.9, 0.3, GOLD, { f: 'gold' });
    block(s, 0, 5.8, 0, 3.2, 3, 2.8, SKIN); block(s, 0, 3.4, 1.5, 3, 3.3, 0.8, W); block(s, 0, 2.7, 1.5, 1.8, 0.8, 0.7, W); block(s, 0, 6.5, 1.6, 0.8, 1.1, 0.7, '#cf9560');
    for (const x of [-1, 1]) { block(s, x * 0.75, 6.4, 1.5, 1, 0.5, 0.5, W); eye(s, x * 0.8, 7.2, 1.4, 0.8); block(s, x * 0.8, 8.05, 1.45, 1, 0.3, 0.3, W); block(s, x * 3, 2.8, 0, 1.4, 3, 2, G); block(s, x * 3, 2.2, 0.9, 1.3, 1.1, 2.8, G); block(s, x * 3, 2.2, 2.6, 1.1, 1, 0.8, SKIN); }
    block(s, 0, 8.6, 0, 5.4, 0.45, 4.6, '#c8a04a', { f: 'wood' }); block(s, 0, 9, 0, 3.4, 0.6, 3, '#d8b05a', { f: 'wood' }); block(s, 0, 9.6, 0, 2, 0.6, 1.8, '#d8b05a', { f: 'wood' });
  },
};

// what lies on the shelves (z: back) and on the counter (front)
export const WARES = {
  // springs, winged shoes' boxes and bright potions
  jump(s, back, front) {
    for (const x of [-6, -3.4]) for (let i = 0; i < 6; i++) s.ring(x, 5.95 + i * 0.32, back, 0.6, 0.13, STEEL, { f: 'metal', rx: Math.PI / 2, seg: 16 });
    [['#3adcff', 3.4], ['#ff5ad8', 4.9], ['#6aff4a', 6.3]].forEach(([c, x]) => s.lathe(x, 5.75, back, [[0.5, 0], [0.62, 0.5], [0.5, 1.1], [0.2, 1.4], [0.2, 1.8]], c, { f: 'ice', seg: 12 }).cyl(x, 7.5, back, 0.24, 0.3, OAK_D, { f: 'wood', seg: 8 }));
    for (let i = 0; i < 4; i++) s.box(-5.4 + i * 3.6, 8.75, back, 2, 1.2, 1.4, i % 2 ? '#2f8aff' : '#ff8a1c').box(-5.4 + i * 3.6, 9.75, back, 2.1, 0.4, 1.5, WHITE);
    for (let i = 0; i < 5; i++) s.ring(6.4, 4.95 + i * 0.3, front, 0.75, 0.14, GOLD, { f: 'gold', rx: Math.PI / 2, seg: 16 });
  },
  // the five coils of the shop, standing on the shelves and the counter
  coils(s, back, front) {
    const coil = (x, y, z, c, r = 0.75, n = 7) => { for (let i = 0; i < n; i++) s.ring(x, y + 0.2 + i * 0.3, z, r, 0.15, c, { f: 'metal', rx: Math.PI / 2, seg: 18 }); s.cyl(x, y, z, r + 0.15, 0.16, DARK_IRON, { f: 'metal', seg: 16 }).cyl(x, y + 0.2 + n * 0.3, z, r + 0.15, 0.16, DARK_IRON, { f: 'metal', seg: 16 }); };
    ['#b8693a', '#1ab48a', '#2a5aff', '#d8324a'].forEach((c, i) => coil(-5.6 + i * 3.7, 5.75, back, c, 0.7, 6));
    ['#2ab42a', '#ffc81e', '#a03aff', '#2a9aff'].forEach((c, i) => coil(-5.6 + i * 3.7, 8.75, back, c, 0.7, 5));
    coil(6.2, 4.85, front, '#b8693a', 0.8, 6); coil(-6.2, 4.85, front, '#d8324a', 0.8, 6);
  },
  // dumb-bells, crates and a rucksack
  carry(s, back, front) {
    for (const x of [-5.4, 5.4]) { s.rod([x - 1, 6.4, back], [x + 1, 6.4, back], 0.18, STEEL, { f: 'metal' }); for (const e of [-1, 1]) s.rod([x + e * 0.7, 6.4, back], [x + e * 1.3, 6.4, back], 0.65, DARK_IRON, { f: 'metal', seg: 14 }); }
    for (const x of [-5, -2.4, 3]) s.box(x, 8.75, back, 1.9, 1.7, 1.6, PLANK, { f: 'wood' }).box(x, 9.45, back + 0.76, 2, 0.3, 0.2, OAK_D, { f: 'wood' });
    s.box(6, 4.8, front, 2, 2.4, 1.4, '#c8302a', { r: 0.6, f: 'matte' }).box(6, 5, front + 0.7, 1.4, 1, 0.6, '#e8483a', { r: 0.25, f: 'matte' }).ring(6, 7.2, front, 0.4, 0.12, OAK_D, { seg: 12 });
  },
  // coins, a money bag, sweets in jars
  sell(s, back, front) {
    [[-6.4, 5], [-5.2, 3], [5.6, 6]].forEach(([x, n]) => { for (let i = 0; i < n; i++) s.cyl(x + Math.sin(i * 2) * 0.08, 4.8 + i * 0.26, front, 0.55, 0.22, '#ffcf2a', { f: 'gold', seg: 14 }); });
    for (const x of [-5.6, -3, 3, 5.6]) s.lathe(x, 5.75, back, [[0.75, 0], [0.85, 0.4], [0.85, 1.2], [0.55, 1.6]], { '-5.6': '#ff6a8a', '-3': '#8aff5a', 3: '#ffd23a', 5.6: '#b07aff' }[x], { f: 'ice', seg: 14 }).cyl(x, 7.3, back, 0.62, 0.35, GOLD, { f: 'gold', seg: 14 });
    for (const x of [-4.6, 0, 4.6]) s.lathe(x, 8.75, back, [[0.6, 0], [0.95, 0.5], [0.85, 1.2], [0.35, 1.7], [0.6, 2.1]], '#b88a4a', { f: 'matte', seg: 12 }).ring(x, 10.45, back, 0.38, 0.1, '#7a4a1c', { rx: Math.PI / 2, seg: 12 });
  },
};
const DARK_IRON = '#4a4d5c';
