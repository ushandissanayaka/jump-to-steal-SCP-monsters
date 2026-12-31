// A stage's guardian (like the video): a country (stage 1 Jamaica, stage 2 Greece). Its own shape,
// built of small blocks and painted with its flag, hovers over the ground on a red circle and drifts
// round its stage's lower field.
//
//   roam    it wanders round the lower field (a player just walking on its stage is only watched)
//   chase   steal a lucky block and it chases you at its real speed (the stage's guardian Speed)
//           all the way down the track to the SAFE ZONE line; if it reaches you, you are knocked flying ("Jamaica has caught
//           you!")
//   return  after a chase it flies back down to the lower field
//
// It works with Game like the other guardians (group, update(), footRing / aura / territory, spot,
// height), so Game drives it the same way.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';
import { makeBillboard, FONT_TITLE } from '../util/canvasText.js';
import { MagicDust } from './EggAura.js';
import { EXTRA_COUNTRIES } from './countryShapes.js';
import { WORLD, stageInfo } from '../../shared/gameData.js';
import { trackY, STAGE_UPPERS, stageStart, stageEnd, inStageLower } from '../util/trackHeight.js';

const HOVER = 2.2;          // how high its bottom floats over the floor
const ROAM_SPEED = 11;
const REACH = 8.5;          // how near it has to get to catch you (plus a little for its size)
const GUARD_GROW = 1.6;     // the protectors are drawn this much bigger than their COUNTRIES width
const CATCH_COOLDOWN = 2.5;
const LIFT = 3.5;           // a country from a box floats this high over its glass stage

// Jamaica's outline (longitude, latitude), west tip first, along the north coast and back along the south
const JAMAICA = [
  [-78.37, 18.27], [-78.22, 18.45], [-77.92, 18.52], [-77.65, 18.5], [-77.35, 18.47], [-77.1, 18.42],
  [-76.9, 18.39], [-76.7, 18.27], [-76.45, 18.19], [-76.25, 18.03], [-76.18, 17.92], [-76.35, 17.87],
  [-76.6, 17.87], [-76.8, 17.94], [-76.95, 17.86], [-77.12, 17.88], [-77.2, 17.72], [-77.4, 17.84],
  [-77.7, 17.86], [-77.85, 18.0], [-78.05, 18.18], [-78.25, 18.2],
];

// Jamaica's flag at (u, v) across the shape (0..1 each, v up): a gold saltire, green top and bottom,
// black at the hoist and the fly
function jamaicaFlag(u, v) {
  const X = u * 2, Y = v;                                  // (the flag is 2:1)
  const d1 = Math.abs(Y - X / 2) * 2 / Math.sqrt(5);       // distance to each diagonal
  const d2 = Math.abs(Y - (1 - X / 2)) * 2 / Math.sqrt(5);
  if (Math.min(d1, d2) < 0.085) return '#fed100';
  return Math.abs(Y - 0.5) * 2 > Math.abs(X - 1) ? '#009b3a' : '#141814';
}

// Greece's outline: the mainland with the Peloponnese (from the Albanian border round the north,
// down the Aegean coast with Chalkidiki, Attica, round the Peloponnese and up the Ionian coast),
// then Crete and a few of the islands (each little island a few blocks, like the video)
const GREECE = [
  [
    [20.0, 39.7], [20.6, 40.1], [20.9, 40.9], [21.9, 41.1], [22.9, 41.3], [24.0, 41.5], [25.3, 41.3],
    [26.3, 41.7], [26.6, 41.3], [26.1, 40.8], [25.4, 40.9], [24.4, 40.9], [23.8, 40.75], [24.3, 40.2],
    [23.9, 40.0], [23.6, 40.25], [23.3, 39.95], [22.9, 40.4], [22.6, 40.25], [22.8, 39.6], [23.3, 39.15],
    [22.9, 38.9], [23.5, 38.5], [24.1, 38.1], [24.0, 37.7], [23.5, 38.0], [23.1, 37.95], [23.2, 37.6],
    [22.8, 37.3], [23.1, 36.45], [22.6, 36.75], [22.4, 36.45], [22.1, 37.0], [21.7, 36.8], [21.6, 37.5],
    [21.1, 37.85], [21.4, 38.2], [21.85, 38.3], [21.15, 38.5], [20.9, 38.85], [20.7, 39.1], [20.2, 39.4],
  ],
  // Euboea
  [[22.85, 38.85], [23.6, 38.55], [24.6, 38.0], [24.35, 38.3], [23.4, 38.95], [23.0, 39.05]],
  // Crete
  [[23.5, 35.3], [24.3, 35.38], [25.0, 35.45], [25.8, 35.32], [26.3, 35.25], [26.1, 34.98], [25.0, 34.95], [24.0, 35.1], [23.55, 35.2]],
  // Lesbos, Chios, Samos, Rhodes, Naxos and the Cyclades, Corfu
  [[25.85, 39.2], [26.6, 39.35], [26.4, 39.0], [25.9, 39.05]],
  [[25.85, 38.6], [26.15, 38.55], [26.1, 38.2], [25.9, 38.25]],
  [[26.55, 37.8], [27.05, 37.75], [26.95, 37.65], [26.6, 37.65]],
  [[27.7, 36.45], [28.25, 36.45], [28.0, 35.9], [27.75, 36.1]],
  [[25.3, 37.2], [25.6, 37.2], [25.55, 36.95], [25.35, 36.95]],
  [[24.3, 37.5], [24.75, 37.55], [24.7, 37.3], [24.35, 37.3]],
  [[25.2, 36.5], [25.5, 36.45], [25.45, 36.32], [25.25, 36.35]],
  [[19.65, 39.8], [20.05, 39.75], [19.95, 39.4], [19.8, 39.55]],
];

// Greece's flag at (u, v) across the shape (0..1 each, v up): nine blue and white stripes, and a
// blue square with a white cross in the top corner by the hoist (the flag is 3:2)
function greeceFlag(u, v) {
  const X = u * 27, Y = (1 - v) * 18;                      // (flag units, from the top left)
  const BLUE = '#0d5eaf', WHITE = '#ffffff';
  if (X < 10 && Y < 10) return Math.abs(X - 5) < 1 || Math.abs(Y - 5) < 1 ? WHITE : BLUE;
  return Math.floor(Y / 2) % 2 ? WHITE : BLUE;
}

// ---- stages 3 to 10: each country's outline (longitude, latitude; the mainland and the biggest
// islands) and its flag at (u, v) across the shape (0..1 each, v up)

const ITALY = [
  [[6.6, 45.1], [7.0, 45.9], [8.4, 46.4], [9.3, 46.5], [10.5, 46.9], [12.2, 47.1], [13.7, 46.5], [13.6, 45.7], [12.4, 45.4],
    [12.3, 44.8], [12.6, 44.1], [13.6, 43.5], [14.0, 42.7], [14.7, 42.1], [15.9, 41.9], [16.1, 41.4], [17.5, 40.8], [18.5, 40.2],
    [18.4, 39.8], [17.2, 40.4], [16.6, 40.0], [17.1, 39.4], [16.6, 38.8], [16.0, 38.0], [15.6, 38.2], [15.8, 39.6], [15.0, 40.2],
    [14.3, 40.6], [13.6, 41.2], [12.4, 41.7], [11.2, 42.4], [10.5, 43.0], [10.2, 43.9], [9.2, 44.4], [8.4, 44.0], [7.5, 43.8]],
  [[12.4, 37.8], [13.4, 38.2], [15.6, 38.3], [15.1, 37.3], [15.1, 36.7], [14.3, 37.0], [12.6, 37.6]],
  [[8.4, 39.0], [8.2, 40.6], [8.6, 40.9], [9.2, 41.2], [9.8, 40.9], [9.7, 39.2], [9.0, 39.0]],
];
const italyFlag = (u) => (u < 1 / 3 ? '#009246' : u < 2 / 3 ? '#ffffff' : '#ce2b37');

const JAPAN = [
  [[140.0, 41.4], [141.2, 41.8], [141.8, 42.6], [143.3, 42.0], [145.5, 43.3], [145.2, 44.3], [142.0, 45.5], [141.6, 45.2], [141.4, 43.6], [140.4, 43.2], [139.9, 42.3]],
  [[141.5, 41.4], [141.9, 39.8], [141.0, 38.3], [140.9, 37.0], [140.8, 35.8], [140.0, 35.0], [139.1, 35.2], [138.7, 34.6], [137.3, 34.7],
    [136.8, 34.3], [135.8, 33.5], [135.1, 34.3], [133.0, 34.4], [131.0, 34.0], [130.9, 34.4], [132.5, 35.4], [135.5, 35.6], [136.1, 36.2],
    [136.8, 37.3], [137.4, 37.1], [138.6, 37.6], [139.6, 38.5], [139.9, 40.0], [140.0, 40.9], [140.9, 41.5]],
  [[132.5, 33.3], [133.6, 34.2], [134.6, 34.2], [134.7, 33.8], [134.2, 33.2], [133.0, 32.7]],
  [[129.8, 33.4], [130.9, 33.9], [131.9, 33.2], [131.4, 31.4], [130.6, 31.0], [130.2, 31.6], [129.6, 32.8]],
];
// (the red sun sits on Honshu, the middle of the country)
const japanFlag = (u, v) => (Math.hypot((u - 0.52) * 1.3, v - 0.42) < 0.2 ? '#bc002d' : '#ffffff');

const EGYPT = [[
  [25.0, 31.6], [29.0, 30.9], [31.0, 31.6], [32.3, 31.3], [34.2, 31.3], [34.9, 29.5], [34.4, 28.0], [33.6, 27.9], [32.6, 29.9],
  [32.3, 29.6], [33.5, 27.0], [35.8, 24.0], [36.9, 22.0], [31.4, 22.0], [25.0, 22.0],
]];
const egyptFlag = (u, v) => {
  if (Math.abs(u - 0.45) < 0.09 && Math.abs(v - 0.5) < 0.12) return '#c09300';   // (the eagle of Saladin)
  return v > 2 / 3 ? '#ce1126' : v > 1 / 3 ? '#ffffff' : '#141414';
};

const BRAZIL = [[
  [-73.9, -7.4], [-70.0, -4.2], [-69.5, 1.0], [-66.9, 1.2], [-64.0, 2.2], [-60.0, 5.2], [-56.5, 2.0], [-51.6, 4.3], [-50.0, 1.7],
  [-48.0, -1.0], [-44.5, -2.4], [-40.0, -2.9], [-35.2, -5.4], [-34.8, -7.5], [-37.0, -11.0], [-39.0, -13.5], [-39.2, -17.7],
  [-41.0, -22.0], [-44.6, -23.3], [-48.5, -26.0], [-48.6, -28.5], [-51.2, -31.0], [-53.4, -33.7], [-57.6, -30.2], [-53.8, -27.1],
  [-54.6, -25.6], [-58.2, -20.1], [-57.6, -16.0], [-60.3, -15.1], [-61.5, -13.5], [-65.3, -10.9], [-69.5, -11.0], [-72.9, -9.0],
]];
const brazilFlag = (u, v) => {
  const x = (u - 0.55) * 2, y = (v - 0.55) * 2;
  if (Math.hypot(x, y) < 0.42) return Math.abs(y - x * 0.25 + 0.02) < 0.05 ? '#ffffff' : '#002776';
  return Math.abs(x) + Math.abs(y) < 0.95 ? '#ffdf00' : '#009c3b';
};

const INDIA = [[
  [68.2, 23.7], [70.0, 20.8], [72.8, 19.0], [73.5, 15.8], [74.9, 12.8], [76.3, 9.5], [77.5, 8.1], [78.3, 9.0], [79.9, 10.3],
  [80.3, 13.5], [80.1, 15.9], [82.3, 17.0], [84.8, 19.2], [87.0, 21.4], [88.9, 21.6], [89.0, 22.9], [88.2, 24.5], [88.0, 26.4],
  [89.8, 26.0], [92.0, 25.1], [92.4, 23.7], [93.3, 24.0], [94.6, 25.2], [95.3, 27.0], [97.0, 27.7], [96.1, 29.4], [94.0, 28.0],
  [92.0, 27.8], [89.6, 28.0], [88.1, 27.9], [86.0, 27.9], [83.0, 29.2], [81.1, 30.2], [79.0, 31.3], [78.8, 32.5], [79.5, 33.2],
  [78.9, 34.3], [77.8, 35.5], [76.0, 36.4], [74.5, 35.0], [74.2, 33.4], [75.2, 32.3], [74.5, 31.0], [73.4, 29.9], [72.0, 27.9],
  [70.2, 27.1], [70.8, 25.6], [69.8, 24.3],
]];
const indiaFlag = (u, v) => {
  const r = Math.hypot((u - 0.42) * 1.2, v - 0.55);
  if (r < 0.09 && r > 0.05) return '#06038d';
  if (r < 0.025) return '#06038d';
  return v > 0.7 ? '#ff9933' : v > 0.4 ? '#ffffff' : '#138808';
};

const MEXICO = [
  [[-114.8, 32.5], [-111.0, 31.3], [-108.2, 31.3], [-106.5, 31.8], [-104.5, 29.6], [-103.0, 29.0], [-101.4, 29.8], [-99.5, 27.5],
    [-97.1, 25.9], [-97.7, 22.0], [-96.3, 19.3], [-94.4, 18.2], [-91.4, 18.6], [-90.4, 21.0], [-87.0, 21.5], [-87.4, 19.0],
    [-88.3, 18.5], [-89.1, 17.8], [-91.0, 17.3], [-90.4, 16.0], [-92.2, 14.5], [-94.0, 16.0], [-96.5, 15.7], [-99.6, 16.7],
    [-103.5, 18.3], [-105.5, 20.5], [-105.3, 21.6], [-106.0, 23.0], [-108.9, 25.6], [-112.2, 29.0], [-113.0, 31.0], [-114.8, 31.8]],
  [[-117.1, 32.5], [-114.9, 32.0], [-114.6, 30.5], [-113.0, 28.8], [-111.5, 26.5], [-110.3, 24.3], [-109.4, 23.0], [-110.2, 23.2],
    [-112.0, 24.8], [-114.2, 27.5], [-115.8, 30.3], [-116.7, 31.6]],
];
const mexicoFlag = (u, v) => {
  if (Math.hypot((u - 0.5) * 1.6, v - 0.55) < 0.13) return Math.hypot((u - 0.5) * 1.6, v - 0.58) < 0.07 ? '#8a5a2a' : '#2a7a2a';
  return u < 1 / 3 ? '#006847' : u < 2 / 3 ? '#ffffff' : '#ce1126';
};

const AUSTRALIA = [
  [[113.4, -22.0], [114.2, -26.3], [115.0, -30.0], [115.7, -33.6], [117.8, -35.1], [123.5, -33.9], [126.0, -32.3], [131.0, -31.5],
    [134.2, -32.7], [135.9, -34.8], [137.5, -33.0], [138.0, -35.6], [140.6, -38.0], [143.5, -38.8], [146.3, -39.1], [148.0, -37.8],
    [150.0, -37.2], [151.4, -33.5], [153.1, -30.3], [153.6, -28.0], [153.0, -25.2], [150.8, -22.6], [149.0, -20.9], [146.3, -18.9],
    [145.4, -16.0], [145.3, -14.9], [143.6, -14.0], [142.5, -10.7], [141.6, -12.9], [141.6, -15.0], [140.8, -17.5], [139.3, -17.4],
    [137.0, -15.9], [135.5, -15.0], [136.8, -12.2], [133.0, -11.4], [132.0, -11.5], [130.2, -12.9], [129.0, -14.9], [127.7, -14.2],
    [125.0, -14.6], [122.2, -17.2], [121.0, -19.5], [118.0, -20.4], [116.7, -20.6], [114.6, -21.8]],
  [[144.6, -40.7], [148.3, -40.9], [148.0, -43.2], [146.9, -43.6], [145.2, -42.2]],
];
const australiaFlag = (u, v) => {
  // the Union Jack in the top corner by the hoist, white stars on blue
  if (u < 0.5 && v > 0.5) {
    const x = u / 0.5, y = (v - 0.5) / 0.5;
    if (Math.abs(x - 0.5) < 0.09 || Math.abs(y - 0.5) < 0.12) return Math.abs(x - 0.5) < 0.05 || Math.abs(y - 0.5) < 0.07 ? '#e4002b' : '#ffffff';
    if (Math.abs(y - x) < 0.08 || Math.abs(y - (1 - x)) < 0.08) return '#ffffff';
    return '#012169';
  }
  for (const [sx, sy] of [[0.25, 0.22], [0.75, 0.75], [0.62, 0.45], [0.85, 0.5], [0.75, 0.18]]) if (Math.hypot(u - sx, (v - sy) * 0.8) < 0.04) return '#ffffff';
  return '#012169';
};

const CANADA = [
  [[-141.0, 69.6], [-141.0, 60.3], [-137.5, 59.0], [-133.4, 58.4], [-130.0, 55.9], [-130.5, 54.3], [-128.0, 51.5], [-125.0, 49.0],
    [-123.0, 49.0], [-95.2, 49.0], [-89.6, 48.0], [-84.6, 46.5], [-82.4, 45.3], [-82.7, 41.7], [-79.0, 42.9], [-76.4, 44.1],
    [-74.7, 45.0], [-71.5, 45.0], [-69.0, 47.4], [-67.8, 45.7], [-66.9, 44.8], [-64.5, 45.3], [-61.0, 45.2], [-60.0, 46.2],
    [-64.4, 48.0], [-66.5, 49.1], [-60.0, 50.2], [-55.7, 52.0], [-57.3, 54.6], [-61.6, 56.3], [-64.5, 60.3], [-69.6, 59.0],
    [-71.4, 61.1], [-78.0, 62.4], [-77.5, 60.0], [-76.6, 57.3], [-79.6, 54.5], [-80.4, 51.4], [-82.3, 52.9], [-85.0, 55.3],
    [-92.0, 57.2], [-94.7, 59.0], [-94.5, 61.5], [-90.5, 63.5], [-87.0, 64.2], [-86.0, 66.5], [-89.0, 68.5], [-95.0, 68.0],
    [-97.0, 67.8], [-108.0, 68.0], [-115.0, 68.5], [-120.0, 69.4], [-125.0, 69.5], [-130.0, 70.0], [-136.0, 68.9]],
  [[-61.9, 66.9], [-64.5, 63.4], [-68.5, 62.5], [-73.0, 64.5], [-77.0, 65.4], [-74.0, 67.6], [-75.5, 69.6], [-80.0, 70.0],
    [-85.0, 72.5], [-80.0, 73.6], [-71.0, 70.9], [-67.0, 69.5]],
  [[-117.0, 70.5], [-112.0, 68.6], [-101.5, 69.6], [-104.0, 71.6], [-110.0, 73.0], [-118.0, 72.3]],
];
// the maple leaf, roughly: a pointed star of 11 points over a stem
const LEAF = Array.from({ length: 22 }, (_, i) => {
  const a = Math.PI / 2 + (i / 22) * Math.PI * 2, r = i % 2 ? 0.45 : [1, 0.75, 0.9, 0.6, 0.85, 0.55][Math.min(5, Math.abs(((i / 2) | 0) - 5))];
  return [Math.cos(a) * r, Math.sin(a) * r];
});
const canadaFlag = (u, v) => {
  if (u < 0.25 || u > 0.75) return '#d52b1e';
  const x = (u - 0.5) / 0.2, y = (v - 0.52) / 0.38;
  if (Math.abs(x) < 0.07 && y < -0.3 && y > -0.95) return '#d52b1e';
  return inside(LEAF, x, y) ? '#d52b1e' : '#ffffff';
};

// the countries a stage can have as its guardian
export const COUNTRIES = {
  Jamaica: { outline: [JAMAICA], flag: jamaicaFlag, width: 26, colors: ['#fed100', '#009b3a'] },
  Greece: { outline: GREECE, flag: greeceFlag, width: 21, colors: ['#ffffff', '#0d5eaf'] },
  Italy: { outline: ITALY, flag: italyFlag, width: 20, colors: ['#009246', '#ce2b37'] },
  Japan: { outline: JAPAN, flag: japanFlag, width: 24, colors: ['#ffffff', '#bc002d'] },
  Egypt: { outline: EGYPT, flag: egyptFlag, width: 24, colors: ['#ce1126', '#c09300'] },
  Brazil: { outline: BRAZIL, flag: brazilFlag, width: 27, colors: ['#ffdf00', '#009c3b'] },
  India: { outline: INDIA, flag: indiaFlag, width: 27, colors: ['#ff9933', '#138808'] },
  Mexico: { outline: MEXICO, flag: mexicoFlag, width: 30, colors: ['#006847', '#ce1126'] },
  Australia: { outline: AUSTRALIA, flag: australiaFlag, width: 32, colors: ['#012169', '#e4002b'] },
  Canada: { outline: CANADA, flag: canadaFlag, width: 34, colors: ['#d52b1e', '#ffffff'] },
  ...EXTRA_COUNTRIES,   // (the rest: what the boxes in your pen can open into, see countryShapes.js)
};

function inside(poly, x, y) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

// The country as one mesh of small blocks: `width` across, standing upright (its face towards +z),
// its bottom middle at the origin. Returns { mesh, width, height }.
// outline: one or more polygons (the mainland and its islands)
function buildCountry(outline, flag, width, cell = 0.7, depth = 3) {
  const lons = outline.flat().map((p) => p[0]), lats = outline.flat().map((p) => p[1]);
  const lon0 = Math.min(...lons), lon1 = Math.max(...lons), lat0 = Math.min(...lats), lat1 = Math.max(...lats);
  const k = Math.cos(((lat0 + lat1) / 2) * Math.PI / 180);          // (a degree of longitude is shorter)
  const height = width * (lat1 - lat0) / ((lon1 - lon0) * k);
  const v = new Voxels();
  const nx = Math.ceil(width / cell), ny = Math.ceil(height / cell);
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      const u = (i + 0.5) / nx, w = (j + 0.5) / ny;
      const lon = lon0 + u * (lon1 - lon0), lat = lat0 + w * (lat1 - lat0);
      if (!outline.some((poly) => inside(poly, lon, lat))) continue;
      // a little unevenness, so it reads as blocks (like the video)
      const dz = ((i * 7 + j * 13) % 5 === 0) ? 0.25 : 0;
      v.box((u - 0.5) * width, j * cell, 0, cell, cell, depth + dz, flag(u, w));
    }
  }
  return { mesh: v.mesh(), width, height };
}

export class CountryGuardian {
  // home: { x, z } the middle of the lower field; stage: whose stage it guards (1, 2 ...)
  constructor(scene, home, { name = 'Jamaica', stage = 1 } = {}) {
    const c = COUNTRIES[name] || COUNTRIES.Jamaica;
    const width = c.width * GUARD_GROW;
    this.scene = scene;
    this.name = name;
    this.stage = stage;
    this.colors = c.colors;
    this.country = true;
    this.outfit = 'country';
    this.home = { x: home.x, z: home.z };
    this.spot = { x: home.x, z: home.z };
    this.group = new THREE.Group();
    this.body = new THREE.Group();          // (leans and bobs inside the group)
    const { mesh, height } = buildCountry(c.outline, c.flag, width);
    this.body.add(mesh);
    // the red line round it while it chases: a slightly bigger red shell, drawn inside out, so only
    // its rim shows round the country's edges (it pulses)
    this.outline = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ color: '#ff1414', side: THREE.BackSide, transparent: true, opacity: 0.95, depthWrite: false }));
    this.outline.scale.set(1.06, 1.06, 1.25);
    this.outline.position.y = -height * 0.035;
    this.outline.visible = false;
    this.body.add(this.outline);
    this.group.add(this.body);
    this.bodyHeight = height;
    this.width = width;
    this.group.position.set(home.x, trackY(home.z) + HOVER, home.z);
    scene.add(this.group);

    // (no "Easy" / "Medium" ... tag over it any more: an empty holder, kept for the code that moves it)
    this.tag = new THREE.Object3D();

    // the red circle on the ground under it (Game shows it only from nearby, like the guardians' rings)
    this.footRing = new THREE.Mesh(
      new THREE.CircleGeometry(1, 40),
      new THREE.MeshBasicMaterial({ color: '#ff2020', transparent: true, opacity: 0.85, depthWrite: false }),
    );
    this.footRing.rotation.x = -Math.PI / 2;
    this.footRing.renderOrder = 1;
    scene.add(this.footRing);
    // (no aura or territory ring: Game toggles these with the other guardians')
    this.aura = new THREE.Object3D();
    this.territory = new THREE.Object3D();

    this.state = 'roam';
    this.target = this.pickSpot();
    this.wait = 0;
    this.cooldown = 0;
    this.speed = 0;
    this.lean = 0;
    this.hop = 0;
    this.onSlam = null;
  }

  get height() { return this.bodyHeight + HOVER; }

  // what it shouts, in a speech bubble over its head for a few seconds (see ProtectorVoice)
  // (own: the same in its own language, written big over the meaning)
  shout(text, own = '', seconds = 2.6) {
    this.dropBubble();
    const lines = [{ text, size: own ? 46 : 64, fill: own ? '#ffffff' : '#ff3b3b', font: FONT_TITLE, weight: 400 }];
    if (own) lines.unshift({ text: own, size: 64, fill: '#ff3b3b', font: FONT_TITLE, weight: 400 });
    this.bubble = makeBillboard(lines, own ? 15 : 10);
    this.bubble.position.set(0, this.bodyHeight + 20, 0);   // (over its difficulty tag)
    this.group.add(this.bubble);
    this.bubbleT = seconds;
  }

  dropBubble() {
    if (!this.bubble) return;
    this.group.remove(this.bubble);
    this.bubble.material.map?.dispose();
    this.bubble.material.dispose();
    this.bubble = null;
  }

  // the lower field of its stage, a little in from its edges
  bounds() {
    const A = WORLD.alleyHalf;
    return { x0: -A + 16, x1: A - 16, z0: STAGE_UPPERS[this.stage].z + 12, z1: stageStart(this.stage) - 10 };
  }

  pickSpot() {
    const b = this.bounds();
    return { x: b.x0 + Math.random() * (b.x1 - b.x0), z: b.z0 + Math.random() * (b.z1 - b.z0) };
  }

  // player: { pos, carried }; safeZ: the SAFE ZONE line; onCatch(position): it reached you
  update(dt, time, player, safeZ, onCatch) {
    const g = this.group.position;
    const p = player.pos;
    const b = this.bounds();
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.bubble) {
      this.bubbleT -= dt;
      this.bubble.material.opacity = Math.min(1, this.bubbleT / 0.4);
      if (this.bubbleT <= 0) this.dropBubble();
    }

    // Walking onto its stage is not enough: it stays on its field and only watches. The moment a
    // player steals a lucky block it chases them at its real speed (the stage's guardian Speed), down
    // through every stage until they are past the SAFE ZONE line, and knocks them flying if it reaches
    // them. Below its own stage it stays at the thief's heels, a touch slower than they can run
    // (player pace): it only catches those who stop.
    const onTrack = p.z < safeZ;
    // Only the protector of the stage the box was stolen from chases: running home through the
    // other stages, their protectors leave you alone.
    // (carrying a few blocks: a protector comes for any of its own among them)
    const mine = [player.carried, ...(player.stack || [])].some((c) => c?.stage == null || c.stage === this.stage);
    const thief = !!player.carried?.tier?.box && mine && onTrack;
    const chase = this.cooldown <= 0 && thief;
    // the moment a lucky block is stolen it jumps with anger
    if (thief && !this.wasThief) { this.hop = 1; this.onAngry?.(this); }
    this.wasThief = thief;

    let tx, tz, speed;
    if (chase) {
      this.state = 'chase';
      tx = p.x; tz = p.z;
      speed = this.chaseSpeed ?? 26;
      if (p.z > stageStart(this.stage) && player.pace) speed = Math.min(speed, player.pace * 0.94);
    } else {
      const outside = g.z < b.z0 || g.z > b.z1 + 4 || g.x < b.x0 - 4 || g.x > b.x1 + 4;
      if (outside || this.state === 'chase') { this.state = 'return'; this.target = this.pickSpot(); }
      if (this.state === 'return' && !outside) this.state = 'roam';
      if (Math.hypot(this.target.x - g.x, this.target.z - g.z) < 3) {
        this.wait -= dt;
        if (this.wait <= 0) { this.target = this.pickSpot(); this.wait = 0.5 + Math.random() * 2; }
      }
      tx = this.target.x; tz = this.target.z;
      // (from far down the track it hurries home: its stage is not left unguarded for long)
      speed = this.state === 'return' ? (g.z > stageStart(this.stage) + 20 ? Math.max(70, this.chaseSpeed || 0) : ROAM_SPEED * 2) : ROAM_SPEED;
    }

    const dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz);
    const step = Math.min(d, speed * dt);
    if (d > 0.3) {
      g.x += (dx / d) * step;
      g.z += (dz / d) * step;
      // its flag face turns the way it goes
      const face = Math.atan2(dx, dz);
      const diff = Math.atan2(Math.sin(face - this.group.rotation.y), Math.cos(face - this.group.rotation.y));
      this.group.rotation.y += diff * Math.min(1, dt * (chase ? 6 : 2.5));
    } else if (!chase) {
      // waiting: turn to watch the player when they come near
      const face = Math.atan2(p.x - g.x, p.z - g.z);
      if (Math.hypot(p.x - g.x, p.z - g.z) < 60) this.group.rotation.y += Math.atan2(Math.sin(face - this.group.rotation.y), Math.cos(face - this.group.rotation.y)) * Math.min(1, dt * 2);
    }
    this.speed = d > 0.3 ? speed : 0;
    g.x = THREE.MathUtils.clamp(g.x, -WORLD.alleyHalf + 6, WORLD.alleyHalf - 6);
    g.z = THREE.MathUtils.clamp(g.z, stageEnd(this.stage) + 6, (this.state === 'roam' ? stageStart(this.stage) : WORLD.wallZ) - 6);   // (never past the track's mouth)

    // it floats: up onto the upper part smoothly, bobbing, leaning into the chase, hopping with anger
    const floorY = trackY(g.z);
    this.hop = Math.max(0, this.hop - dt * 1.6);
    const hopY = Math.sin((1 - this.hop) * Math.PI) * 6 * (this.hop > 0 ? 1 : 0);
    const want = floorY + HOVER + Math.sin(time * 2.2) * 0.6 + hopY;
    g.y += (want - g.y) * Math.min(1, dt * 7);
    this.lean += ((this.speed > 15 ? 0.22 : 0.05 * Math.sin(time * 1.3)) - this.lean) * Math.min(1, dt * 4);
    this.body.rotation.x = this.lean;
    this.body.rotation.z = Math.sin(time * 1.7) * 0.05;

    // the red circle under it: a little smaller the higher it floats
    const lift = g.y - floorY;
    this.footRing.position.set(g.x, floorY + 0.15, g.z);
    this.footRing.scale.setScalar(this.width * 0.3 * (1.15 - Math.min(0.4, lift / 30)));
    this.footRing.material.color.set(chase ? '#ff0a0a' : '#ff3030');
    this.outline.visible = chase;
    if (chase) this.outline.material.opacity = 0.65 + 0.35 * Math.abs(Math.sin(time * 6));

    // it reaches you: you are knocked flying
    if (chase && Math.hypot(p.x - g.x, p.z - g.z) < REACH + this.width * 0.08 && Math.abs(p.y - floorY) < 9) {
      this.cooldown = CATCH_COOLDOWN;
      this.hop = 0.6;
      onCatch?.(g);
    }
  }
}

// ---------------------------------------------------------------- the countries in your frame
// What a lucky block hatches: its stage's country, in its land shape (the same blocks as the
// stage's protector, smaller), floating over its spot in your frame, turning slowly round and
// round with magic dust in its colours drifting up round it. It stands in for a crew character
// (see Hero in Heroes.js): the same fields and methods Game uses for the crew.
export const STAGE_COUNTRY = ['Jamaica', 'Greece', 'Italy', 'Japan', 'Egypt', 'Brazil', 'India', 'Mexico', 'Australia', 'Canada'];

export class CountryPet {
  // name: the country; scale: its stage's size (like a character's); spec: the crew data (its
  // name is the country's); rarity: [text, colour] under the name
  constructor(scene, name, spec, scale, x, z, ry = 0, rarity = null, y = 0) {
    const c = COUNTRIES[name] || COUNTRIES.Jamaica;
    this.scene = scene;
    this.spec = { ...spec, name, country: name };
    this.scale = scale;
    this.country = name;
    // big on its glass stage: wider than the stage at stage 1, bigger at later stages (never so big
    // that it reaches the next stage); never too tall
    let width = Math.min(22, 8 * scale);
    let built = buildCountry(c.outline, c.flag, width, width / 30, width * 0.14);
    if (built.height > width * 1.25) {
      const k = (width * 1.25) / built.height;
      built.mesh.scale.setScalar(k);
      built.height *= k;
      width *= k;
    }
    this.group = new THREE.Group();
    this.body = new THREE.Group();
    this.body.add(built.mesh);
    this.group.add(this.body);
    this.group.position.set(x, y, z);
    this.group.rotation.y = ry;
    this.group.scale.setScalar(0.01);
    this.baseY = y;
    this.height = built.height + 1.5;
    this.width = width;
    scene.add(this.group);
    this.dust = new MagicDust(scene, { x, y, z, height: built.height + 5, radius: width * 0.55, colors: [...c.colors, '#ffffff'], count: 46 });
    this.labelLines = (rarity, mutation) => {
      const lines = [{ text: name, size: 64, fill: '#ffe14a', font: FONT_TITLE, weight: 400 }];
      if (mutation) lines.push({ text: mutation[0], size: 46, fill: mutation[1], font: FONT_TITLE, weight: 400 });
      if (rarity) lines.push({ text: rarity[0], size: 40, fill: rarity[1] });
      return lines;
    };
    this.label = makeBillboard(this.labelLines(rarity), 7);
    scene.add(this.label);
    this.followLabel();
    this.pop = 0;
    this.spin = Math.random() * Math.PI * 2;
    this.phase = Math.random() * 6;
    // (Game disposes a crew member through its avatar)
    this.avatar = { dispose: () => this.dispose() };
  }

  relabel(rarity, mutation = null) {
    const old = this.label;
    this.label = makeBillboard(this.labelLines(rarity, mutation), mutation ? 8.6 : 7);
    this.label.position.copy(old.position);
    this.label.visible = old.visible;
    this.scene.remove(old);
    old.material?.map?.dispose(); old.material?.dispose();
    this.scene.add(this.label);
  }

  followLabel() {
    const g = this.group.position;
    this.label.position.set(g.x, g.y + this.height * this.group.scale.y + 6, g.z);   // (right over it)
    this.dust.group.position.set(g.x, g.y - 0.5, g.z);
  }

  // in a frame's crew it stays on its spot (a stage in the line-up, or a place on the floor)
  setWander(bounds) {
    this.mode = 'float';
    const g = this.group.position;
    g.x = Math.min(bounds.x1, Math.max(bounds.x0, g.x));
    g.z = Math.min(bounds.z1, Math.max(bounds.z0, g.z));
    this.baseY = bounds.y;
  }

  setStage(x, y, z) {
    this.mode = 'float';
    this.group.position.set(x, y, z);
    this.baseY = y;
  }

  moveTo(x, y, z) {
    this.group.position.set(x, y, z);
    this.baseY = y;
    this.followLabel();
  }

  update(dt, time) {
    if (this.pop < 1) {
      this.pop = Math.min(1, this.pop + dt * 1.6);
      const k = this.pop;
      this.group.scale.setScalar(1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2);
    }
    // turning slowly round and round, floating a little over its spot and bobbing
    this.spin += dt * 0.7;
    this.body.rotation.y = this.spin - this.group.rotation.y;
    this.group.position.y = this.baseY + LIFT + Math.sin(time * 1.6 + this.phase) * 0.5;   // (up above its stage)
    this.followLabel();
    if (this.dust.group.visible) this.dust.update(dt, time, 0);
  }

  set visible(v) { this.group.visible = this.label.visible = this.dust.group.visible = v; }

  dispose() {
    this.scene.remove(this.dust.group, this.label, this.group);
    this.dust.points?.geometry?.dispose();
  }
}
