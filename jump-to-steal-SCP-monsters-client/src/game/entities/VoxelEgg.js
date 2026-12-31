// Eggs built out of many small blocks (like the video): the egg shape is filled with little cubes,
// painted in the tier's colours with a band and spots, and each tier gets its own small block parts
// stuck on it (a sprout, a little cap, horns, a crown with wings, a mask and a blade).
//
// The mesh's origin is the bottom of the egg; it is ~2.6 tall and ~2 wide at scale 1 (the same
// size as the old smooth egg). All eggs share one material (only the geometry is per egg).

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';
import { studTexture } from '../util/textures.js';
import { boxGlow, shining, luckyLook } from './LuckyBlocks.js';

const CELL = 0.24;
const geoCache = new Map();

// radius of the egg at height y (0..2.6): wider low, pointed at the top
function radiusAt(y) {
  const t = y / 2.6;
  if (t <= 0 || t >= 1) return 0;
  const r = Math.sin(t * Math.PI) * (1 + 0.18 * Math.cos(t * Math.PI)); // (y = 0 is the bottom: wide there)
  return Math.max(0, r);
}

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.max(0, Math.min(255, Math.round(c * k)));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => f(c).toString(16).padStart(2, '0')).join('')}`;
}

function buildGeometry(tier) {
  const v = new Voxels();
  let seed = [...tier.id].reduce((a, c) => a + c.charCodeAt(0), 11);
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const base = tier.color;
  const dark = shade(base, 0.78);
  const light = shade(base, 1.15);
  const band = tier.spots;

  // the egg: every cell whose centre lies inside the egg shape, but only the ones on the surface
  // (a cell with an empty neighbour) are drawn, so it is solid with no gaps but cheap
  const n = Math.ceil(1.15 / CELL);
  const inside = (ix, iy, iz) => {
    const y = iy * CELL + CELL / 2;
    return Math.hypot(ix * CELL, iz * CELL) <= radiusAt(y) + CELL * 0.15;
  };
  const rows = Math.ceil(2.6 / CELL);
  for (let iy = 0; iy < rows; iy++) {
    const y = iy * CELL + CELL / 2;
    for (let ix = -n; ix <= n; ix++) {
      for (let iz = -n; iz <= n; iz++) {
        if (!inside(ix, iy, iz)) continue;
        if (inside(ix + 1, iy, iz) && inside(ix - 1, iy, iz) && inside(ix, iy + 1, iz) && inside(ix, iy - 1, iz)
          && inside(ix, iy, iz + 1) && inside(ix, iy, iz - 1)) continue;
        let color = rnd() < 0.18 ? (rnd() < 0.5 ? dark : light) : base;
        if (tier.pattern === 'checker') {
          // a green and black check, two cells a square
          color = ((ix >> 1) + (iy >> 1) + (iz >> 1)) % 2 ? band : (rnd() < 0.2 ? light : base);
        } else if (tier.pattern === 'devil') {
          color = y > 1.2 ? (rnd() < 0.12 ? band : base) : band;          // red top, black bottom, a few black dots
        } else if (tier.pattern === 'patches') {
          color = Math.sin(ix * 1.3) + Math.cos(iz * 1.1 + iy * 0.7) > 1.1 ? band : base;
        } else if (tier.pattern === 'stripes') {
          // navy with jagged gold lightning stripes running up it
          const zig = Math.abs(((iy + 40) % 6) - 3) - 1.5;
          color = Math.abs(ix - zig) < 0.9 || Math.abs(iz + zig) < 0.9 ? band : (rnd() < 0.15 ? light : base);
        } else if (tier.pattern === 'stone') {
          color = rnd() < 0.3 ? dark : rnd() < 0.2 ? light : base;   // rough grey stone
        } else if (tier.pattern === 'split') {
          // pink top, dark navy bottom, a red band where they meet
          color = Math.abs(y - 1.35) < CELL * 0.8 ? '#e0283a' : y > 1.35 ? (rnd() < 0.15 ? light : base) : band;
        } else if (tier.pattern === 'cap') {
          // a dark egg with a lumpy white cap
          color = y > 1.95 + Math.sin(ix * 1.7 + iz) * 0.12 ? (rnd() < 0.15 ? '#dcdce4' : band) : (rnd() < 0.15 ? light : base);
        } else if (tier.pattern === 'galaxy') {
          const r = rnd();
          color = r < 0.08 ? band : r < 0.12 ? '#6ad8ff' : r < 0.15 ? '#ffffff' : r < 0.4 ? '#2c1060' : base;
        } else if (tier.pattern === 'armor') {
          // black with purple armour plates in panels round it, and a purple rim at the top
          const a = Math.atan2(iz, ix);
          const panel = Math.abs(Math.sin(a * 3)) > 0.55 && y > 0.4 && y < 2.0;
          color = y > 2.0 ? band : panel ? (rnd() < 0.15 ? '#7a4af0' : band) : (rnd() < 0.12 ? '#26262e' : base);
        } else if (tier.top && y > tier.topAt + Math.sin(ix * 1.9 + iz * 1.3) * 0.12) {
          color = rnd() < 0.15 ? shade(tier.top, 0.88) : tier.top;      // a cap of another colour
        } else if (tier.top) {
          color = rnd() < 0.15 ? light : base;
        } else if (tier.pattern === 'gold') {
          color = rnd() < 0.3 ? light : rnd() < 0.15 ? dark : base;   // shiny gold blocks
        } else if (Math.abs(y - 1.15) < CELL * 1.1) color = band;       // a band round the middle
        else if (rnd() < 0.07) color = band;                             // a few spots
        v.box(ix * CELL, y - CELL / 2, iz * CELL, CELL, CELL, CELL, color);
      }
    }
  }

  // the tier's little block parts
  const top = 2.55;
  if (tier.id === 'common') {
    v.box(0, top, 0, 0.16, 0.4, 0.16, '#4a8a2a');
    v.box(0.18, top + 0.3, 0, 0.36, 0.08, 0.2, '#5fd84a', { rz: 0.4 });
    v.box(-0.18, top + 0.36, 0, 0.36, 0.08, 0.2, '#5fd84a', { rz: -0.4 });
  } else if (tier.id === 'rare') {
    // a headband with a metal plate and two tails flying out the back
    v.box(0, 1.9, 0, 1.62, 0.22, 1.62, '#1f3a8a');
    v.box(0, 1.86, 0.8, 0.6, 0.3, 0.1, '#cfd6df');
    v.box(0.15, 1.75, -0.95, 0.12, 0.6, 0.12, '#1f3a8a', { rx: 0.7 }).box(-0.15, 1.7, -0.95, 0.12, 0.55, 0.12, '#1f3a8a', { rx: 0.5 });
  } else if (tier.id === 'epic') {
    // two curved horns
    for (const s of [-1, 1]) {
      v.box(s * 0.42, 2.0, 0, 0.22, 0.4, 0.22, '#f4efe2', { rz: -s * 0.5 });
      v.box(s * 0.62, 2.3, 0, 0.18, 0.36, 0.18, '#e8e0cc', { rz: -s * 0.9 });
      v.box(s * 0.8, 2.48, 0, 0.14, 0.26, 0.14, '#d8cfb8', { rz: -s * 1.2 });
    }
  } else if (tier.id === 'legendary') {
    // a gold crown and two small wings
    v.box(0, top - 0.2, 0, 0.8, 0.22, 0.8, '#ffcf33');
    for (const [x, z] of [[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]]) v.box(x, top, z, 0.14, 0.26, 0.14, '#ffe27a');
    v.box(0, top, 0.34, 0.16, 0.16, 0.08, '#ff3a4a');
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) v.box(s * (0.95 + k * 0.22), 1.45 + k * 0.18, -0.1, 0.36, 0.14, 0.18, '#ffffff', { rz: s * (0.4 + k * 0.15) });
    }
  } else if (tier.id === 'checker') {
    // teal crystal shards sticking out of it
    for (const [x, y, z, rz, rx] of [[0.75, 1.6, 0.3, -0.7, 0.2], [-0.8, 1.2, 0.2, 0.8, -0.1], [0.3, 2.2, -0.5, -0.4, -0.6], [-0.4, 0.7, 0.75, 0.3, 0.9], [0.6, 0.6, -0.6, -0.9, -0.5]]) {
      v.box(x, y, z, 0.16, 0.9, 0.3, '#3ff0e0', { rz, rx });
      v.box(x * 1.18, y + 0.35, z * 1.18, 0.1, 0.4, 0.2, '#b8fff6', { rz, rx });
    }
  } else if (tier.id === 'navy' || tier.id === 'navy2') {
    // two gold lightning horns on top
    for (const s of [-1, 1]) {
      v.box(s * 0.35, top - 0.2, 0, 0.18, 0.6, 0.18, '#ffd21f', { rz: -s * 0.35 });
      v.box(s * 0.5, top + 0.3, 0, 0.14, 0.5, 0.14, '#ffe66a', { rz: s * 0.4 });
    }
  } else if (tier.id === 'devil') {
    // a row of white teeth round its middle and a little horn
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      v.box(Math.cos(a) * 1.0, 1.05, Math.sin(a) * 1.0, 0.18, 0.5, 0.18, '#ffffff', { rz: Math.cos(a) * 0.4, rx: -Math.sin(a) * 0.4 });
    }
    v.box(0.2, top - 0.1, 0, 0.16, 0.45, 0.16, '#141418', { rz: -0.4 });
  } else if (tier.id === 'fox') {
    for (const s of [-1, 1]) v.box(s * 0.4, top - 0.25, 0, 0.3, 0.5, 0.2, '#ff7a2a', { rz: -s * 0.3 });   // ears
  } else if (tier.id === 'leaf') {
    v.box(0, 1.45, 0, 2.15, 0.3, 2.15, '#141418');                                                     // black band
    v.box(0, 1.42, 1.05, 0.5, 0.36, 0.1, '#cfd6df');                                                    // a metal plate
  } else if (tier.id === 'mask') {
    for (const s of [-1, 1]) v.box(s * 0.35, 1.5, 0.95, 0.25, 0.08, 0.08, '#d8262e');
  } else if (tier.id === 'stone') {
    // moss and pale crystals growing on the stone
    v.box(0.5, 1.9, 0.5, 0.4, 0.2, 0.4, '#7ad86a').box(-0.6, 1.2, 0.4, 0.3, 0.2, 0.5, '#7ad86a');
    v.box(0.2, top - 0.1, 0.1, 0.2, 0.5, 0.2, '#d8f6ff', { rz: 0.3 });
  } else if (tier.id === 'gold') {
    v.box(0, top - 0.1, 0, 0.3, 0.3, 0.3, '#fff1a0');
  } else if (tier.id === 'charm' || tier.id === 'charm2') {
    // a red block strapped on the front and a little blue flame on the side
    v.box(0.55, 1.0, 0.75, 0.5, 0.5, 0.3, '#e0283a');
    v.box(-0.95, 0.9, 0.1, 0.3, 0.4, 0.3, '#2a8aff').box(-1.05, 1.25, 0.1, 0.2, 0.3, 0.2, '#6ac0ff');
  } else if (tier.id === 'cursed') {
    // a red block on its side, a blue flame and a few white shards on the cap
    v.box(0.95, 1.2, 0.2, 0.4, 0.5, 0.5, '#e0283a');
    for (const [x, y, z, s] of [[-0.95, 1.2, 0.3, 0.42], [-1.05, 1.6, 0.25, 0.3], [-0.9, 1.9, 0.35, 0.2]]) v.box(x, y, z, s, s, s, '#3a9aff', { ry: 0.6, rz: 0.4 });
    for (const [x, z, rz] of [[0.25, 0.2, -0.3], [-0.3, -0.1, 0.4], [0.05, -0.35, 0.1]]) v.box(x, top - 0.1, z, 0.14, 0.5, 0.14, '#ffffff', { rz });
  } else if (tier.id === 'rune') {
    v.box(0, top - 0.1, 0, 0.3, 0.3, 0.3, '#c08aff', { ry: Math.PI / 4 });
  } else if (tier.id === 'shade') {
    // a small gold crown
    v.box(0, top - 0.2, 0, 0.8, 0.22, 0.8, '#ffcf33');
    for (const [x, z] of [[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]]) v.box(x, top, z, 0.14, 0.3, 0.14, '#ffe27a');
  } else if (tier.id === 'void') {
    // a tilted pink ring round it, like a little planet
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      v.box(Math.cos(a) * 1.35, 1.2 + Math.sin(a) * 0.3, Math.sin(a) * 1.35, 0.3, 0.12, 0.3, k % 2 ? '#ff5bd8' : '#ff9ae8');
    }
  } else if (tier.id === 'monarch') {
    // a jagged purple crown of flame on top, a white horn and pink spikes out of the sides
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      const h = 0.5 + ((k * 3) % 4) * 0.12;
      v.box(Math.cos(a) * 0.38, top - 0.25, Math.sin(a) * 0.38, 0.22, h, 0.22, k % 2 ? '#8a4aff' : '#b07aff', { rz: Math.cos(a) * 0.35, rx: -Math.sin(a) * 0.35 });
    }
    v.box(0.25, 2.0, 0.7, 0.16, 0.6, 0.16, '#f4f4f4', { rz: -0.5 });
    for (const [x, y, z, rz] of [[0.95, 1.4, 0.4, -1.0], [-0.95, 1.6, 0.3, 1.1], [0.9, 0.9, -0.5, -0.9]]) v.box(x, y, z, 0.1, 0.8, 0.1, '#ff8ae0', { rz });
    v.box(0, 2.05, 0, 1.4, 0.14, 1.4, '#e0283a');
  } else if (tier.id === 'spiky' || tier.id === 'spiky2') {
    // spiky yellow hair sticking up and out, and a cyan sword stuck through the side
    for (const [x, z, rz, rx, h] of [[0, 0, 0, 0, 0.9], [0.35, 0.1, -0.6, 0, 0.7], [-0.35, 0.1, 0.6, 0, 0.7], [0, -0.35, 0, -0.6, 0.7], [0.25, 0.3, -0.3, 0.5, 0.55], [-0.25, 0.3, 0.3, 0.5, 0.55]]) {
      v.box(x, top - 0.45, z, 0.32, h + 0.3, 0.32, tier.top, { rz, rx });
    }
    v.box(-0.6, 1.0, 0.6, 0.12, 0.12, 1.6, '#5ff4ff', { ry: 0.8, rx: 0.2 });
  } else if (tier.id === 'hood') {
    // a pointed grey hood, gold beads and a pink ring round its foot
    v.box(0, 2.1, 0, 1.1, 0.6, 1.1, '#9a9aa8');
    v.box(0, 2.6, -0.1, 0.6, 0.6, 0.6, '#b4b4c0', { rx: -0.3 });
    v.box(0, 3.1, -0.25, 0.26, 0.4, 0.26, '#c8c8d2', { rx: -0.5 });
    v.box(0, 1.4, 0.95, 0.6, 0.12, 0.1, '#ffcf33');
    for (let k = 0; k < 4; k++) v.box(0.9 + k * 0.2, 0.2 + (k % 2) * 0.12, 0.6, 0.18, 0.18, 0.18, '#ffd84a');
    for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; v.box(Math.cos(a) * 1.3, 0.05, Math.sin(a) * 1.3, 0.24, 0.1, 0.24, '#ff4ad8'); }
  } else if (tier.id === 'bunny') {
    // two long white ears and a pink ring round its foot
    for (const s of [-1, 1]) v.box(s * 0.3, top - 0.4, 0, 0.26, 1.3, 0.2, '#f8f8fc', { rz: -s * 0.2 });
    for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; v.box(Math.cos(a) * 1.3, 0.05, Math.sin(a) * 1.3, 0.24, 0.1, 0.24, '#ff4ad8'); }
  } else if (tier.id === 'carrot') {
    // a big orange carrot leaning on it, green leaves on top, little green bits
    v.box(0.9, 0.3, 0.6, 0.6, 0.6, 1.6, '#ff8a1a', { ry: 0.5, rx: 0.15 });
    v.box(1.1, 0.5, 1.4, 0.3, 0.3, 0.5, '#ffa040', { ry: 0.5 });
    v.box(0.75, 0.6, -0.15, 0.3, 0.5, 0.3, '#5ad84a');
    v.box(0, top - 0.1, 0, 0.2, 0.4, 0.2, '#5ad84a').box(0.2, top, 0, 0.16, 0.3, 0.16, '#3aa83a', { rz: -0.5 });
  } else if (tier.id === 'ember' || tier.id === 'ember2') {
    // a flickering flame on top
    v.box(0, top - 0.2, 0, 0.6, 0.5, 0.6, '#ff8a1a');
    v.box(0.1, top + 0.2, 0, 0.4, 0.4, 0.4, '#ffb020');
    v.box(0, top + 0.5, 0.05, 0.2, 0.35, 0.2, '#ffe066');
  } else if (tier.id === 'blaze' || tier.id === 'blaze2') {
    // a red band and a white wing on one side
    v.box(0, 1.0, 0, 2.05, 0.3, 2.05, tier.spots);
    for (let k = 0; k < 3; k++) v.box(0.95 + k * 0.22, 1.5 + k * 0.2, -0.1, 0.4, 0.14, 0.2, '#ffffff', { rz: 0.4 + k * 0.15 });
  } else if (tier.id === 'crest') {
    // a gold band, a red crest on top and a gold gem on the front
    v.box(0, 1.25, 0, 2.15, 0.28, 2.15, '#e0b020');
    v.box(0, 1.25, 1.05, 0.34, 0.34, 0.12, '#ff3a3a');
    for (let k = 0; k < 4; k++) v.box(0, top - 0.25 + k * 0.08, -0.3 + k * 0.2, 0.2, 0.5 - k * 0.08, 0.24, '#d8262e');
  } else if (tier.id === 'crownblue' || tier.id === 'crownblue2') {
    // a spiky yellow crown round the white top
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      v.box(Math.cos(a) * 0.55, 2.0, Math.sin(a) * 0.55, 0.26, 0.7 + (k % 2) * 0.25, 0.26, k % 2 ? tier.spots : '#ffb020', { rz: Math.cos(a) * 0.4, rx: -Math.sin(a) * 0.4 });
    }
  } else if (tier.id === 'abyss') {
    // pale spikes sticking out all over its top half, and a ring of them round the middle
    for (let k = 0; k < 22; k++) {
      const a = k * 2.39996;
      const y = 1.25 + (k / 22) * 1.15;
      const r = radiusAt(y);
      const out = Math.min(1, 1.6 - y * 0.5);
      v.box(Math.cos(a) * r * 0.95, y - 0.1, Math.sin(a) * r * 0.95, 0.24, 0.55, 0.24, k % 3 ? '#e8e4f4' : '#c8c0e0', { rz: -Math.cos(a) * out * 1.1, rx: Math.sin(a) * out * 1.1 });
    }
    v.box(0, top - 0.15, 0, 0.3, 0.5, 0.3, '#e8e4f4');
  } else if (tier.id === 'secret') {
    // a mask over the face and a blade stuck in the side
    v.box(0, 1.35, 0.92, 0.9, 0.36, 0.12, '#f4f4f4');
    v.box(-0.22, 1.42, 0.98, 0.18, 0.1, 0.04, '#111111').box(0.22, 1.42, 0.98, 0.18, 0.1, 0.04, '#111111');
    v.box(0.7, 1.6, 0.2, 0.08, 1.3, 0.22, '#d8e0ea', { rz: -0.6 });
    v.box(0.35, 1.2, 0.2, 0.2, 0.12, 0.4, '#ffcf33', { rz: -0.6 });
  }
  return v.geometry();
}

// A lucky block (stage 1's "eggs", like the video): a cube in the tier's colour with darker edges and
// a big white question mark, with a dark drop shadow, on every side and on top. Its origin is the
// bottom middle, like an egg's, and it is about as big as an egg (2.3 a side at scale 1).
const QUESTION = [
  '.###.',
  '#...#',
  '....#',
  '..##.',
  '..#..',
  '.....',
  '..#..',
];
function buildLuckyBox(tier) {
  const v = new Voxels();
  const S = 2.3, h = S / 2;
  const base = tier.boxColor || tier.color;
  const edge = tier.frame || shade(base, 0.62);   // (stage 2's blocks have a gold frame)
  const shadow = shade(base, 0.45);
  v.box(0, 0, 0, S, S, S, base);
  v.box(0, S - 0.02, 0, S - 0.5, 0.04, S - 0.5, shade(base, 1.12));   // a lighter panel on top
  // the edges: a darker frame standing a little proud of the faces
  const t = 0.24, o = t + 0.05;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) v.box(sx * (h - t / 2), 0, sz * (h - t / 2), o, S, o, edge);
  for (const y of [0, S - t]) {
    for (const s of [-1, 1]) {
      v.box(0, y - 0.025, s * (h - t / 2), S + 0.05, o, o, edge);
      v.box(s * (h - t / 2), y - 0.025, 0, o, o, S + 0.05, edge);
    }
  }
  // the question marks: 5 x 7 pixels, centred on each face
  const p = 0.24, cols = 5, rows = QUESTION.length;
  const pixels = [];
  QUESTION.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch === '#') pixels.push([(c - (cols - 1) / 2) * p, (rows - 1 - r) * p - ((rows - 1) * p) / 2]);
  }));
  // a side face: (nx, nz) its outward normal; u runs to the right as you look at it
  for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const rx = nz !== 0 ? nz : 0, rz = nx !== 0 ? -nx : 0;   // the face's "right"
    for (const [u, w] of pixels) {
      for (const [du, dw, out, col] of [[p * 0.3, -p * 0.3, 0.05, shadow], [0, 0, 0.09, '#ffffff']]) {
        const x = (u + du) * rx + nx * (h + out / 2);
        const z = (u + du) * rz + nz * (h + out / 2);
        const y = h + w + dw - p / 2;
        v.box(x, y, z, nx ? out : p, p, nz ? out : p, col);
      }
    }
  }
  // and one on top
  for (const [u, w] of pixels) {
    v.box(u + p * 0.3, S, -w + p * 0.3, p, 0.05, p, shadow);
    v.box(u, S, -w, p, 0.09, p, '#ffffff');
  }
  return v.geometry();
}

export function voxelEggGeometry(tier) {
  const key = tier.box ? `${tier.id}:${tier.boxColor}:${tier.frame || ''}` : tier.id;   // (a lucky block comes in many colours)
  if (!geoCache.has(key)) geoCache.set(key, tier.box ? buildLuckyBox(tier) : buildGeometry(tier));
  return geoCache.get(key);
}

// a lucky block shines: its own colours glow a little, brighter in a slow pulse
let boxMat = null;
function luckyBoxMaterial() {
  if (boxMat) return boxMat;
  return (boxMat = shining(new THREE.MeshLambertMaterial({ vertexColors: true, map: studTexture() })));
}
export function updateLuckyBoxGlow(time) {
  boxGlow.value = 0.32 + 0.14 * Math.sin(time * 2.4);
}

// see-through blocks (the amber egg)
let glass = null;
function glassMaterial() {
  glass ??= new THREE.MeshLambertMaterial({ vertexColors: true, map: studTexture(), transparent: true, opacity: 0.55, depthWrite: false });
  return glass;
}

export function createVoxelEgg(tier, scale = 1) {
  const v = new Voxels();
  const mesh = v.mesh();
  mesh.geometry.dispose();
  const look = tier.look && luckyLook(tier);   // (stage 1's painted blocks)
  mesh.geometry = look ? look.geometry : voxelEggGeometry(tier); // shared per tier: never dispose it
  if (look) mesh.material = look.material;
  else if (tier.glass) mesh.material = glassMaterial();
  else if (tier.box) mesh.material = luckyBoxMaterial();
  mesh.userData.sharedGeometry = true;
  mesh.scale.setScalar(scale);
  mesh.castShadow = true;
  return mesh;
}
