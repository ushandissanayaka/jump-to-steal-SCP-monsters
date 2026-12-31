// The hub (starting place), built like the reference video of 29 December: a big floor of bright green
// grass studs inside tall red-brown studded walls with a grass top.
//   - The shops, machines and boards round the north end and the track's mouth: see LuckyLobby.js for
//     where each stands and how it is built.
//   - The plots: seven, side by side in one row along the SAFE ZONE, each facing it (yours has a floating house over it, and "Upgrade Jump" / "Upgrade Frame" boards at
//     the gate). See plotCenter / plotToWorld in gameData.js.
//
// The north wall opens onto the track: ten stages, each one higher than the last, with a short
// flight of steps (one jump each) up to every next stage (see util/trackHeight.js).
//
// Every prop is built in its own local units around a point and drawn PROP_SCALE times bigger
// (see Prop), so the shops keep their shapes while the field grows.

import * as THREE from 'three';
import { snowy, snowyVoxelMaterial, misty, mistyVoxelMaterial, setMistReach } from '../util/materials.js';
import { Voxels, ChunkedVoxels } from '../util/bake.js';
import { canvasTexture, drawOutlinedText, makeBillboard, makeTextPlane, FONT_TITLE, RAINBOW } from '../util/canvasText.js';
import { glowTexture } from '../util/textures.js';
import { createVoxelEgg, updateLuckyBoxGlow } from '../entities/VoxelEgg.js';
import { QuestionMarks } from '../entities/LuckyBlocks.js';
import { MagicDust } from '../entities/EggAura.js';
import { animStep } from '../util/animLod.js';
import { MistyVoxels } from '../util/mistyVoxels.js';
import { DreamSmoke } from '../entities/DreamSmoke.js';
import { Uplights } from '../entities/Uplights.js';
import { buildScpLobby } from './ScpLobby.js';
import { wallGarden } from './WallGarden.js';
import { RockWall, ROCK_DEEP } from '../util/rockWall.js';
import { solid } from './lobbyKit.js';
import { stageScreen } from './StageScreens.js';
import { World2 } from './World2.js';
import { WORLD, PLOT, PLOT_COUNT, PROP_SCALE, plotCenter, plotToWorld, plotRect, START_POINT, MY_PLOT, EGG_TIERS, STAGE_BLOCKS, STAGE_INFO, formatNumber, stageSpeed, stageInfo, EGG_REFILL_SECONDS, BOX_MOVE_SECONDS } from '../../shared/gameData.js';
import { trackY, stageIndexAt, STAGE_LENGTHS, STAGE_STARTS, FLIGHT_LENGTH, stageHeight, STAGE_UPPERS, LEDGE, climbJump } from '../util/trackHeight.js';

// colours sampled from the reference video
const GRASS_A = '#74f22c';
const GRASS_B = '#66e61e';
const BRICK_A = '#b5694f';
const BRICK_B = '#a65d47';
const TRIM = '#3cf04a';
const FENCE = '#8a3f24';
const FENCE_DARK = '#6a2c18';
const WOOD = '#9a4c2c';
const ROAD = '#f2ecef';
const CURB = '#f4a9c0';
const STONE_A = '#8a90c8';   // the alley's lavender-blue stone blocks
const STONE_B = '#767cba';
const NAVY = '#2c3474';      // dark wooden shop fronts
const ROOF = '#274c93';
const MOUND = '#a54f4e';
// stage 1 (like the video): the lower field, the upper part, the ledge's front and the low walls
const LOWER_A = '#6cdc30';      // (the hub's grass: see studTexture)
const LEDGE_RED = '#7c2412';    // the ledge's dark red face
const LEDGE_RUST = '#b5491f';   // the rust-red strip of studs along its top
// the track's side hills and climbing faces (like the reference picture): red clay in two shades with
// a spot colour, grass on top, little dark green trees
const CLAY = ['#b85a44', '#a84e3a', '#c4684e'];
const CLAY_FACE = ['#c0604a', '#b25640'];
const GRASS_TOP = '#6ee04a', GRASS_LIGHT = '#8af064', GRASS_DARK = '#4cc034';
const WALL_A = '#f4a838';
const WALL_B = '#e8902c';
const WALL_C = '#f8bc50';
// the walls and the climbing face of stages 1 and 2 (for the junctions and the climbing walls)
const WALLS_OF = () => CLAY;
const FACE_OF = () => CLAY_FACE;
// Every stage has six big lucky blocks, all in its one colour. Every BOX_MOVE_SECONDS they vanish and come
// back somewhere else on their stage (see boxLayout and moveBoxes).
const BOXES_PER_STAGE = 6;
const BOX_GROW = 3.2;    // (drawn this much bigger than an egg: ~14 a side)
const BOX_EDGE = 17;     // how far a block's middle keeps from the walls, the ledge and the stage's ends
const BOX_APART = 62;    // ... and from the others
const BOX_LABEL = 4.5 + 5 * BOX_GROW;   // its label's height over the floor

// Where stage n's blocks are in the clock's slot-th stretch: random, but the same for every player in the
// room (they share the clock). [{ x, z, turn }]
function boxLayout(n, slot) {
  let seed = (n * 7919 + slot * 104729 + 12345) | 0;
  const rnd = () => {   // (mulberry32)
    seed = (seed + 0x6d2b79f5) | 0;
    let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
  const A = WORLD.alleyHalf - BOX_EDGE, start = STAGE_STARTS[n - 1], end = start - STAGE_LENGTHS[n - 1], ledge = STAGE_UPPERS[n].z;
  const out = [];
  while (out.length < BOXES_PER_STAGE) {
    let best = null, room = -1;
    for (let tries = 0; tries < 40 && room < BOX_APART; tries++) {
      const x = (rnd() * 2 - 1) * A, z = end + BOX_EDGE + rnd() * (start - end - BOX_EDGE * 2);
      if (Math.abs(z - ledge) < BOX_EDGE) continue;
      const d = Math.min(BOX_APART, ...out.map((o) => Math.hypot(o.x - x, o.z - z)));
      if (d > room) { room = d; best = { x, z }; }
    }
    if (best) out.push({ ...best, turn: (rnd() - 0.5) * 0.9 });
  }
  return out;
}

let glowTex = null;
const glowMap = () => (glowTex ??= glowTexture());

function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
}

const _box = new THREE.Box3();

// ---------------------------------------------------------------- a scaled prop

const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _yAxis = new THREE.Vector3(0, 1, 0);

// Builds one prop in local units around (x, z), k times its local size, into the shared voxels.
class Prop {
  constructor(place, x, z, k = PROP_SCALE, ry = 0) {
    Object.assign(this, { place, x, z, k, ry, c: Math.cos(ry), s: Math.sin(ry) });
  }

  // local (lx, lz) -> world x / z (turned by ry, as three.js turns rotation.y)
  wx(lx, lz) { return this.x + (lx * this.c + lz * this.s) * this.k; }
  wz(lx, lz) { return this.z + (lz * this.c - lx * this.s) * this.k; }

  box(lx, y, lz, w, h, d, color, opts = {}) {
    const k = this.k;
    this.place.v.box(this.wx(lx, lz), y * k, this.wz(lx, lz), w * k, h * k, d * k, color, this.turn(opts));
    return this;
  }

  // a box's own turn (rx, ry, rz, in the prop's local frame) put after the prop's turn, as one
  // world rotation (the voxels turn about world axes: a tilt about local x is not one about world x
  // once the prop is turned)
  turn(opts) {
    if (!opts.rx && !opts.rz) return { ...opts, ry: (opts.ry || 0) + this.ry };
    _q1.setFromAxisAngle(_yAxis, this.ry).multiply(_q2.setFromEuler(_e.set(opts.rx || 0, opts.ry || 0, opts.rz || 0)));
    _e.setFromQuaternion(_q1);
    return { ...opts, rx: _e.x, ry: _e.y, rz: _e.z };
  }

  // a thin neon line that only shines at night (all of them are one mesh: see StartingPlace.nightGlow)
  glow(lx, y, lz, w, h, d, color, opts = {}) {
    const k = this.k;
    this.place.nightV.box(this.wx(lx, lz), y * k, this.wz(lx, lz), w * k, h * k, d * k, color, this.turn(opts));
    return this;
  }

  label(lines, height, ly, lx = 0, lz = 0) {
    const b = makeBillboard(lines, height * this.k);
    b.position.set(this.wx(lx, lz), ly * this.k, this.wz(lx, lz));
    this.place.scene.add(b);
    return b;
  }

  add(obj, lx = 0, ly = 0, lz = 0) {
    obj.position.set(this.wx(lx, lz), ly * this.k, this.wz(lx, lz));
    obj.rotation.y += this.ry;
    obj.scale.multiplyScalar(this.k);
    this.place.scene.add(obj);
    return obj;
  }

  // (the physics' boxes stand square to the world: a prop turned askew gets a row of circles instead)
  solid(minX, maxX, minZ, maxZ) {
    if (Math.abs(Math.sin(this.ry * 2)) > 0.02) {
      const w = maxX - minX, d = maxZ - minZ, r = Math.min(w, d) / 2, n = Math.max(1, Math.ceil((Math.max(w, d) - r * 2) / r) + 1);
      for (let i = 0; i < n; i++) {
        const t = n > 1 ? i / (n - 1) : 0.5, along = (a, b) => a + r + (b - a - r * 2) * t;
        this.round(r, along(minX, maxX), along(minZ, maxZ));
      }
      return;
    }
    const xs = [], zs = [];
    for (const [a, b] of [[minX, minZ], [maxX, minZ], [minX, maxZ], [maxX, maxZ]]) { xs.push(this.wx(a, b)); zs.push(this.wz(a, b)); }
    this.place.physics.addBox(Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs));
  }

  round(r, lx = 0, lz = 0) {
    this.place.physics.addCircle(this.wx(lx, lz), this.wz(lx, lz), r * this.k);
  }

  // a flat pulsing ring on the ground
  ring(radius, color, lx = 0, lz = 0) {
    const r = radius * this.k;
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.55 * this.k, r, 56), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(this.wx(lx, lz), 0.12, this.wz(lx, lz));
    const haloMat = new THREE.MeshBasicMaterial({ map: glowMap(), color, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending });
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.8, r * 2.8), haloMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.set(ring.position.x, 0.1, ring.position.z);
    this.place.scene.add(ring, halo);
    this.place.rings.push({ ring, halo, phase: Math.random() * 6 });
  }

  // an interactable spot (radius in local units)
  spot(id, verb, title, r, lx = 0, lz = 0, extra = {}) {
    this.place.interactables.push({ id, verb, title, x: this.wx(lx, lz), z: this.wz(lx, lz), r: r * this.k, ...extra });
  }
}

// ---------------------------------------------------------------- the hub's floor and walls

const STUD = 2.9;          // one floor stud and its gap, in world units
const HUB_WALL_H = 76;     // the hub's walls, all the way round
const HUB_WALL_T = 24;     // ... and thick (they grow outward, the inside stays the same size)
// one floor stud (like the reference video): bright green, a raised square lit from the top left
function studTexture() {
  const c = canvas(64, 64, (g) => {
    g.fillStyle = '#6cdc30';
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#3fa81c';
    g.fillRect(19, 21, 31, 31);  // the stud's shadow
    g.fillStyle = '#a2f060';
    g.fillRect(14, 14, 31, 31);  // its lit edges
    g.fillStyle = '#74e238';
    g.fillRect(17, 17, 28, 28);  // the stud
  });
  return canvasTexture(c);
}

// (the red-brown studs of the ledges' fronts: see brickSheet; the walls themselves are rock: see rockWall)
const BRICK_RED = '#7e2412', TURF = '#46b02c', TURF_TOP = '#5ccb38';
let brickMat = null;
function brickMaterial() {
  if (brickMat) return brickMat;
  const N = 8, S = 64;   // (studs across the picture, and one stud's pixels)
  const map = canvasTexture(canvas(N * S, N * S, (g) => {
    const tone = ['#ffffff', '#f1ecec', '#e6dcdc', '#f8f2f2'];
    for (let y = 0; y < N; y += 4) for (let x = 0; x < N; x += 4) { g.fillStyle = tone[(x / 4 + (y / 4) * 2) % 4]; g.fillRect(x * S, y * S, 4 * S, 4 * S); }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const a = x * S + 18, b = y * S + 18;
      g.fillStyle = 'rgba(40,0,0,0.42)'; g.fillRect(a + 3, b + 5, 30, 30);    // its shadow
      g.fillStyle = 'rgba(255,214,190,0.55)'; g.fillRect(a - 2, b - 2, 30, 30); // the lit edges
      g.fillStyle = '#e9dada'; g.fillRect(a + 1, b + 1, 27, 27);
    }
  }));
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return (brickMat = misty(new THREE.MeshLambertMaterial({ map, color: BRICK_RED })));
}
const BRICK_STUD = 2.9;   // (one stud and its gap, in world units)
// A flat sheet of the same studded bricks in another colour, w x h, facing +z (snow settles on it when it lies flat).
const brickMats = new Map();
function brickSheet(w, h, color) {
  if (!brickMats.has(color)) brickMats.set(color, snowy(new THREE.MeshLambertMaterial({ map: brickMaterial().map, color })));
  const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv, k = 8 * BRICK_STUD;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / k, (uv.getY(i) * h) / k);
  const m = new THREE.Mesh(geo, brickMats.get(color));
  m.receiveShadow = true;
  return m;
}
// A great wall of rough rock blocks (see util/rockWall.js) with a thick studded grass top hanging over it. Along axis
// ('x' or 'z') from .. to, its middle line at 'at', h tall, t thick. ends: whether its two ends show, [from's, to's].
// place: the StartingPlace.
function rockWall(place, axis, from, to, at, h, t, ends = [false, false]) {
  const v = place.v, len = to - from, mid = (from + to) / 2, along = axis === 'x', D = ROCK_DEEP;
  const put = (into, m, y, l, hh, d, color) => (along ? into.box(m, y, at, l, hh, d, color) : into.box(at, y, m, d, hh, l, color));
  // (its heart, just inside the gaps between the blocks)
  put(v, mid + ((ends[0] ? D : 0) - (ends[1] ? D : 0)) / 2, 0, len - (ends[0] + ends[1]) * D, h, t - D * 2 - 0.2, '#2a0c0a');
  // (the faces and the grass top stay in sight from far off)
  put(place.hillV, mid, h - 6, len + 1.6, 7, t + 2.2, TURF);
  put(place.hillV, mid, h + 1, len + 2.2, 1.2, t + 2.8, TURF_TOP);
  // the side the players are on, and the other (seen only from high up: bigger blocks)
  const inner = at > 0 ? -1 : 1, rock = new RockWall(from + at * 3);
  for (const s of along ? [1, -1] : [inner, -inner]) {
    const near = along ? (at > 0 ? s < 0 : s > 0) : s === inner;
    rock.face(along ? 0 : s * (t / 2 + 0.06), along ? s * (t / 2 + 0.06) : 0, along ? [0, s] : [s, 0], len, h - 5.5, near || along ? 1 : 2);
  }
  ends.forEach((on, i) => { if (on) { const s = i ? 1 : -1, d = s * (len / 2 + 0.06); rock.face(along ? d : 0, along ? 0 : d, along ? [s, 0] : [0, s], t, h - 5.5); } });
  const m = rock.mesh();
  m.position.set(along ? mid : at, 0, along ? at : mid);
  place.scene.add(m);
  (along ? (place.crossRuns ??= []) : (place.wallRuns ??= [])).push({ from, to, at, h, t, along });
}

// ---------------------------------------------------------------- the hub's decorations

// ---------------------------------------------------------------- small builders

// how much taller each stage's walls are than they were built (stage 1 first)
const WALL_RISE = [1, 1.1, 1.2, 1.32, 1.44, 1.56, 1.68, 1.8, 1.92, 2.05];
// the track's side walls (rock blocks like the hub's), later stages' taller (WALL_RISE); thick,
// standing outside the track's edge
const TRACK_WALL_T = 14;
const trackWallH = (stage) => Math.round(56 * (WALL_RISE[stage - 1] || 1));

// The stages' painted-floor decorations were laid out for a 180-long stage: repeat the pattern
// every 180 along a longer stage. list: items whose zIdx-th value is a z in the stage (start - k);
// keeps the copies that still fall inside the stage.
function repeatAlong(list, start, len, zIdx = 1, period = 180) {
  const out = [];
  for (let r = 0; r * period < len; r++) {
    for (const item of list) {
      const z = item[zIdx] - r * period;
      if (z < start - len + 8) continue;
      const c = [...item];
      c[zIdx] = z;
      out.push(c);
    }
  }
  return out;
}
// more of a stage's scattered bits on a longer stage (counts were for a 180-long stage)
const per = (n, len) => Math.round((n * len) / 180);

// A blocky palm tree: a leaning trunk of stacked segments and a crown of fronds.
function palm(v, x, y, z, s = 1, lean = 0.12) {
  let px = x;
  const segs = 7;
  for (let i = 0; i < segs; i++) {
    v.box(px, y + i * 1.6 * s, z, 1.2 * s, 1.7 * s, 1.2 * s, i % 2 ? '#a5753f' : '#8e6334');
    px += lean * s;
  }
  const top = y + segs * 1.6 * s;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    v.box(px + Math.cos(a) * 2.6 * s, top - 0.4 * s, z + Math.sin(a) * 2.6 * s, 5.6 * s, 0.4 * s, 1.6 * s, k % 2 ? '#2fa83a' : '#38c044', { ry: -a, rz: -0.28 });
  }
  v.box(px, top - 0.7 * s, z, 1.6 * s, 1.1 * s, 1.6 * s, '#6b4a25');
}

// A red spiral (with a little tail) painted on the stage 5 sand.
function spiralTexture() {
  return canvasTexture(canvas(256, 256, (g) => {
    g.strokeStyle = '#e02a2a';
    g.lineWidth = 14;
    g.lineCap = 'round';
    g.beginPath();
    for (let t = 0; t < Math.PI * 5; t += 0.05) {
      const r = 8 + t * 6.5;
      g.lineTo(128 + Math.cos(t) * r, 128 + Math.sin(t) * r);
    }
    g.lineTo(250, 200);
    g.stroke();
  }));
}

// A red banner with a black spiral.
function bannerTexture() {
  return canvasTexture(canvas(128, 200, (g, w, h) => {
    g.fillStyle = '#c81e2a';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#141418';
    g.lineWidth = 8;
    g.beginPath();
    for (let t = 0; t < Math.PI * 4; t += 0.05) {
      const r = 4 + t * 3.6;
      g.lineTo(64 + Math.cos(t) * r, 90 + Math.sin(t) * r);
    }
    g.lineTo(110, 150);
    g.stroke();
  }));
}

// The stage 3 floor emblem: a five-pointed star inside a ring.
function emblemTexture() {
  return canvasTexture(canvas(256, 256, (g) => {
    g.strokeStyle = '#9fb4ff';
    g.lineWidth = 16;
    g.beginPath(); g.arc(128, 128, 112, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#9fb4ff';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 38 : 92;
      g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
    }
    g.closePath(); g.fill();
  }));
}

// A dark teal ring of thorns painted on the stage 6 floor: two open arcs with thorns sticking out
// and curled tails.
let thornTex = null;
function thornRingTexture() {
  thornTex ??= canvasTexture(canvas(256, 256, (g) => {
    g.strokeStyle = g.fillStyle = '#2a7a6a';
    g.lineWidth = 9;
    g.lineCap = 'round';
    const arc = (a0, a1) => {
      g.beginPath(); g.arc(128, 128, 92, a0, a1); g.stroke();
      for (let a = a0 + 0.12; a < a1 - 0.05; a += 0.2) {
        const x = 128 + Math.cos(a) * 92, y = 128 + Math.sin(a) * 92;
        const ox = Math.cos(a + 0.35) * 26, oy = Math.sin(a + 0.35) * 26;
        g.beginPath(); g.moveTo(x - Math.sin(a) * 6, y + Math.cos(a) * 6); g.lineTo(x + ox, y + oy); g.lineTo(x + Math.sin(a) * 6, y - Math.cos(a) * 6); g.fill();
      }
      // a curled tail at the end
      const ex = 128 + Math.cos(a1) * 92, ey = 128 + Math.sin(a1) * 92;
      g.beginPath();
      for (let t = 0; t < 4; t += 0.1) {
        const r = 22 - t * 4.5;
        g.lineTo(ex + Math.cos(a1 + 1.6 + t * 1.6) * r, ey + Math.sin(a1 + 1.6 + t * 1.6) * r);
      }
      g.stroke();
    };
    arc(-2.7, -0.55);
    arc(0.45, 2.55);
    g.lineWidth = 5;
    g.globalAlpha = 0.6;
    g.beginPath(); g.arc(128, 128, 58, -2.2, -1.0); g.stroke();
    g.beginPath(); g.arc(128, 128, 58, 0.9, 2.1); g.stroke();
  }));
  return thornTex;
}

// A glowing purple magic circle with a crown in the middle (the stage 7 floor).
let circleTex = null;
function magicCircleTexture() {
  circleTex ??= canvasTexture(canvas(512, 512, (g) => {
    g.strokeStyle = g.fillStyle = '#a05aff';
    g.shadowColor = '#c080ff';
    g.shadowBlur = 14;
    g.lineWidth = 7;
    g.beginPath(); g.arc(256, 256, 196, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 4;
    g.beginPath(); g.arc(256, 256, 160, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(256, 256, 104, 0, Math.PI * 2); g.stroke();
    // diamonds on the outer ring and ticks between the rings
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const x = 256 + Math.cos(a) * 196, y = 256 + Math.sin(a) * 196;
      g.beginPath(); g.moveTo(x, y - 11); g.lineTo(x + 8, y); g.lineTo(x, y + 11); g.lineTo(x - 8, y); g.fill();
      const b = a + Math.PI / 16;
      g.beginPath(); g.moveTo(256 + Math.cos(b) * 165, 256 + Math.sin(b) * 165); g.lineTo(256 + Math.cos(b) * 188, 256 + Math.sin(b) * 188); g.stroke();
    }
    // lightning zigzags off the outside
    g.lineWidth = 5;
    for (const a0 of [0.5, 2.2, 3.6, 5.1]) {
      g.beginPath();
      for (let i = 0; i <= 6; i++) {
        const a = a0 + i * 0.07, r = 206 + (i % 2) * 26;
        g.lineTo(256 + Math.cos(a) * r, 256 + Math.sin(a) * r);
      }
      g.stroke();
    }
    // the crown
    g.lineWidth = 10;
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(176, 300); g.lineTo(160, 206); g.lineTo(212, 250); g.lineTo(256, 186); g.lineTo(300, 250); g.lineTo(352, 206); g.lineTo(336, 300);
    g.closePath(); g.stroke();
    g.beginPath(); g.moveTo(236, 300); g.lineTo(256, 268); g.lineTo(276, 300); g.stroke();
  }));
  return circleTex;
}

// A navy banner with a purple crown and a fishbone mark under it (the stage 7 walls).
let crownTex = null;
function crownBannerTexture() {
  crownTex ??= canvasTexture(canvas(128, 180, (g, w, h) => {
    g.fillStyle = '#141a48';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#b066ff';
    g.shadowColor = '#c080ff';
    g.shadowBlur = 6;
    g.lineWidth = 5;
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(34, 72); g.lineTo(26, 26); g.lineTo(48, 46); g.lineTo(64, 18); g.lineTo(80, 46); g.lineTo(102, 26); g.lineTo(94, 72); g.closePath();
    g.stroke();
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(64, 84); g.lineTo(64, 160); g.stroke();
    for (let y = 92; y < 156; y += 12) {
      g.beginPath(); g.moveTo(40, y - 8); g.lineTo(64, y + 4); g.lineTo(88, y - 8); g.stroke();
    }
  }));
  return crownTex;
}

// A navy banner with an orange edge and a big white circle holding a black flame mark (stage 8).
let circleBanTex = null;
function circleBannerTexture() {
  circleBanTex ??= canvasTexture(canvas(128, 320, (g, w, h) => {
    g.fillStyle = '#16203e';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ff7a2a';
    g.fillRect(0, 0, w, 8);
    g.fillRect(0, h - 8, w, 8);
    g.fillStyle = '#f4f4f4';
    g.beginPath(); g.arc(64, 130, 50, 0, Math.PI * 2); g.fill();
    // the flame mark: three licks rising from a bowl
    g.fillStyle = '#16203e';
    g.beginPath();
    g.moveTo(34, 150); g.quadraticCurveTo(64, 175, 94, 150);
    g.quadraticCurveTo(92, 120, 80, 96); g.quadraticCurveTo(78, 120, 70, 128);
    g.quadraticCurveTo(70, 100, 60, 82); g.quadraticCurveTo(56, 112, 48, 124);
    g.quadraticCurveTo(44, 112, 40, 104); g.quadraticCurveTo(30, 130, 34, 150);
    g.fill();
  }));
  return circleBanTex;
}

// A grey emblem painted on the stage 9 floor: a pentagon outline with two feathered wings rising
// into a V inside it.
let wingTex = null;
function wingEmblemTexture() {
  wingTex ??= canvasTexture(canvas(256, 256, (g) => {
    g.strokeStyle = '#8a8e9c';
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(40, 40); g.lineTo(216, 40); g.lineTo(216, 170); g.lineTo(128, 226); g.lineTo(40, 170); g.closePath(); g.stroke();
    g.fillStyle = '#7a8090';
    for (const s of [-1, 1]) {
      for (let k = 0; k < 6; k++) {
        const x0 = 128 + s * 6, y0 = 210 - k * 4;
        const x1 = 128 + s * (34 + k * 12), y1 = 56 + k * 6;
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x1 + s * 10, y1 + 18); g.lineTo(x0 + s * 4, y0 + 2); g.fill();
      }
    }
  }));
  return wingTex;
}

// A dark green banner with a white border and a white blade with feathered edges (the stage 9 walls).
let bladeTex = null;
function bladeBannerTexture() {
  bladeTex ??= canvasTexture(canvas(128, 240, (g, w, h) => {
    g.fillStyle = '#1e5446';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e8e8ea';
    g.lineWidth = 4;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = '#f4f4f4';
    g.beginPath(); g.moveTo(84, 36); g.lineTo(96, 44); g.lineTo(46, 206); g.lineTo(36, 200); g.closePath(); g.fill();
    for (let k = 0; k < 7; k++) {
      const t = k / 7, x = 84 - t * 42, y = 50 + t * 140;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - 18, y + 4); g.lineTo(x - 4, y + 16); g.fill();
    }
  }));
  return bladeTex;
}

// A four-leaf clover shape (leaves of two overlapping circles, a curved stem), drawn at cx, cy.
function drawClover(g, cx, cy, r, stem = true) {
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4;
    // a heart-shaped leaf: two round lobes out at the tip, narrowing to a point at the middle
    const lx = cx + Math.cos(a) * r * 0.62, ly = cy + Math.sin(a) * r * 0.62;
    const px = -Math.sin(a) * r * 0.2, py = Math.cos(a) * r * 0.2;
    g.beginPath(); g.arc(lx + px, ly + py, r * 0.27, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(lx - px, ly - py, r * 0.27, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 0.06, cy + Math.sin(a) * r * 0.06); g.lineTo(lx + px * 2.1 - Math.cos(a) * r * 0.08, ly + py * 2.1 - Math.sin(a) * r * 0.08); g.lineTo(lx - px * 2.1 - Math.cos(a) * r * 0.08, ly - py * 2.1 - Math.sin(a) * r * 0.08); g.fill();
  }
  if (stem) {
    g.lineWidth = r * 0.14;
    g.lineCap = 'round';
    g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cx + r * 0.5, cy + r * 0.5, cx + r * 0.9, cy + r * 1.1); g.stroke();
  }
}

// A big faded green clover inside a thin gold-and-white ring with four green diamonds (the stage 10 floor).
let cloverRingTex = null;
function cloverRingTexture() {
  cloverRingTex ??= canvasTexture(canvas(512, 512, (g) => {
    g.strokeStyle = '#e8c860';
    g.lineWidth = 7;
    g.beginPath(); g.arc(256, 256, 236, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 3;
    g.beginPath(); g.arc(256, 256, 226, 0, Math.PI * 2); g.stroke();
    g.fillStyle = g.strokeStyle = '#a8dcb4';
    drawClover(g, 256, 250, 150);
    g.fillStyle = '#1f8a4a';
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2;
      const x = 256 + Math.cos(a) * 236, y = 256 + Math.sin(a) * 236;
      g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + 14, y); g.lineTo(x, y + 14); g.lineTo(x - 14, y); g.fill();
    }
  }));
  return cloverRingTex;
}

// A tall dark green banner with a gold edge, a pointed (notched) bottom and a gold clover.
let cloverBanTex = null;
function cloverBannerTexture() {
  cloverBanTex ??= canvasTexture(canvas(128, 312, (g, w, h) => {
    const shape = () => { g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h - 40); g.lineTo(w / 2, h); g.lineTo(0, h - 40); g.closePath(); };
    g.fillStyle = '#e0c050';
    shape(); g.fill();
    g.save(); g.translate(w / 2, h / 2); g.scale(0.88, 0.94); g.translate(-w / 2, -h / 2);
    g.fillStyle = '#0e5a3a';
    shape(); g.fill();
    g.restore();
    g.fillStyle = g.strokeStyle = '#ead28a';
    drawClover(g, 64, 112, 38);
  }));
  return cloverBanTex;
}

// A square dark green panel with a gold clover (the lower wall panels).
let cloverPanTex = null;
function cloverPanelTexture() {
  cloverPanTex ??= canvasTexture(canvas(128, 128, (g, w, h) => {
    g.fillStyle = '#0e5a3a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = g.strokeStyle = '#ead28a';
    drawClover(g, 60, 58, 36);
  }));
  return cloverPanTex;
}

// A black flag with a white skull and crossed bones.
let skullTex = null;
function skullFlagTexture() {
  skullTex ??= canvasTexture(canvas(128, 150, (g, w, h) => {
    g.fillStyle = '#16161c';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    g.strokeStyle = '#ffffff';
    g.lineWidth = 10;
    g.lineCap = 'round';
    g.beginPath(); g.moveTo(30, 105); g.lineTo(98, 135); g.moveTo(98, 105); g.lineTo(30, 135); g.stroke();
    g.beginPath(); g.arc(64, 62, 30, 0, Math.PI * 2); g.fill();
    g.fillRect(48, 78, 32, 20);
    g.fillStyle = '#16161c';
    g.beginPath(); g.arc(52, 60, 8, 0, Math.PI * 2); g.arc(76, 60, 8, 0, Math.PI * 2); g.fill();
    g.fillRect(56, 88, 4, 10); g.fillRect(68, 88, 4, 10);
  }));
  return skullTex;
}

// Checkered brick wall along x (axis 'x') or z (axis 'z'), with the green trim on top.
// Fence run from (x0,z0) to (x1,z1): posts, two rails and an X brace in every bay.
function fenceRun(v, x0, z0, x1, z1, s = 1.4) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const bays = Math.max(1, Math.round(len / (5 * s)));
  const ry = -Math.atan2(z1 - z0, x1 - x0);
  for (let i = 0; i <= bays; i++) {
    const t = i / bays;
    v.box(x0 + (x1 - x0) * t, 0, z0 + (z1 - z0) * t, 0.9 * s, 3.4 * s, 0.9 * s, WOOD);
    v.box(x0 + (x1 - x0) * t, 3.4 * s, z0 + (z1 - z0) * t, 1.1 * s, 0.3 * s, 1.1 * s, FENCE_DARK);
  }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  v.box(cx, 2.6 * s, cz, len, 0.45 * s, 0.45 * s, FENCE, { ry });
  v.box(cx, 0.8 * s, cz, len, 0.45 * s, 0.45 * s, FENCE, { ry });
  const bay = len / bays;
  const rise = 1.8 * s;
  const brace = Math.atan2(rise, bay);
  for (let i = 0; i < bays; i++) {
    const t = (i + 0.5) / bays;
    const bx = x0 + (x1 - x0) * t, bz = z0 + (z1 - z0) * t;
    v.box(bx, 1.05 * s, bz, Math.hypot(bay, rise), 0.3 * s, 0.32 * s, FENCE_DARK, { ry, rz: brace });
    v.box(bx, 1.05 * s, bz, Math.hypot(bay, rise), 0.3 * s, 0.32 * s, FENCE_DARK, { ry, rz: -brace });
  }
}

// A wooden sign board on two legs with a painted canvas face, facing +z.
function signBoard(p, draw, w = 8, h = 4.6) {
  solid(p, (s) => {
    for (const x of [-1, 1]) {   // turned posts on stone feet, golden knobs on top
      s.box((x * w) / 2 + x * 0.5, 0, 0, 1.5, 0.7, 1.9, '#8d8f9c', { f: 'stone' }).lathe((x * w) / 2 + x * 0.5, 0.6, 0, [[0.5, 0], [0.5, 0.3], [0.36, 0.6], [0.36, h + 1.6], [0.52, h + 1.9], [0.52, h + 2.3]], WOOD, { f: 'wood', seg: 12 }).ball((x * w) / 2 + x * 0.5, h + 3.3, 0, 0.5, '#ffb21c', { f: 'gold', seg: 12 });
    }
    s.box(0, 2.0, -0.05, w + 0.8, h + 0.8, 0.8, FENCE_DARK, { f: 'wood', r: 0.2 }).roof(h + 3, w + 1.6, 2.6, w - 0.4, 0.4, 1, ['#d8442a', '#f0643a'], { tile: 0.8, thick: 0.42 });
  });
  const c = canvas(512, Math.round(512 * (h / w)), draw);
  const tex = canvasTexture(c);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex }));
  p.add(face, 0, 2.4 + h / 2, 0.42);
  // night: a thin gold neon frame round the face
  p.glow(0, 2.4 + h + 0.12, 0.45, w + 0.3, 0.09, 0.05, '#ffe14a').glow(0, 2.28, 0.45, w + 0.3, 0.09, 0.05, '#ffe14a');
  p.glow(-w / 2 - 0.12, 2.28, 0.45, 0.09, h + 0.24, 0.05, '#ffe14a').glow(w / 2 + 0.12, 2.28, 0.45, 0.09, h + 0.24, 0.05, '#ffe14a');
  // the letters again on their own, unlit, just in front: they fade in at night so the words
  // still show in the dark
  const paintLetters = (fn) => { lettersOnly = true; const g = lc.getContext('2d'); g.clearRect(0, 0, lc.width, lc.height); fn(g, lc.width, lc.height); lettersOnly = false; };
  const lc = canvas(c.width, c.height, () => {});
  paintLetters(draw);
  const ltex = canvasTexture(lc);
  const letters = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: ltex, transparent: true, opacity: 0, depthWrite: false }));
  p.add(letters, 0, 2.4 + h / 2, 0.46);
  (p.place.nightLetters ??= []).push(letters);
  p.solid(-w / 2, w / 2, -0.6, 0.6);
  // redraw(draw): paint the board again (the price changes after buying); face: the painted face
  // (for clicking its price button: see PRICE_BUTTON_UV)
  return { face, redraw: (fn) => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); fn(g, c.width, c.height); tex.needsUpdate = true; paintLetters(fn); ltex.needsUpdate = true; } };
}

// the frame board: "Upgrade Frame", the next level's name in its colour, and the price (or MAX)
export function frameBoard(name, color, price) {
  return (g, cw, ch) => {
    woodFace(g, cw, ch);
    drawOutlinedText(g, 'Upgrade Frame', cw / 2, ch * 0.2, { size: 48, glow: false, strokeWidth: 6 });
    drawOutlinedText(g, price ? `> ${name}` : `${name} (MAX)`, cw / 2, ch * 0.45, { size: 40, fill: color, glow: false, strokeWidth: 5 });
    if (price) priceTag(g, cw * 0.18, ch * 0.62, cw * 0.64, ch * 0.28, price);
  };
}

// the jump board (by the trampoline): "Upgrade Jump", "Level N > N+1" and the price (or MAX)
export function jumpBoard(level, price) {
  return (g, cw, ch) => {
    woodFace(g, cw, ch);
    drawOutlinedText(g, 'Upgrade Jump', cw / 2, ch * 0.2, { size: 48, glow: false, strokeWidth: 6 });
    drawOutlinedText(g, price ? `Level ${level} > Level ${level + 1}` : `Level ${level} (MAX)`, cw / 2, ch * 0.45, { size: 38, fill: '#5dff4a', glow: false, strokeWidth: 5 });
    if (price) priceTag(g, cw * 0.18, ch * 0.62, cw * 0.64, ch * 0.28, price);
  };
}

// the speed board (by the treadmill): "Upgrade Speed", "Level N > N+1" and the price (or MAX)
export function speedBoard(level, price) {
  return (g, cw, ch) => {
    woodFace(g, cw, ch);
    drawOutlinedText(g, 'Upgrade Speed', cw / 2, ch * 0.2, { size: 48, glow: false, strokeWidth: 6 });
    drawOutlinedText(g, price ? `Level ${level} > Level ${level + 1}` : `Level ${level} (MAX)`, cw / 2, ch * 0.45, { size: 38, fill: '#5ff4ff', glow: false, strokeWidth: 5 });
    if (price) priceTag(g, cw * 0.18, ch * 0.62, cw * 0.64, ch * 0.28, price);
  };
}

// while painting a board's night letters only the words are drawn (no wood, no tag behind them)
let lettersOnly = false;

function woodFace(g, w, h) {
  if (lettersOnly) return;
  g.fillStyle = '#9a4f2a';
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,0.08)';
  for (let y = 0; y < h; y += 26) g.fillRect(0, y, w, 3);
}

// where the price button is on a board's face, in uv (0..1, v up): the boards are clickable there
export const PRICE_BUTTON_UV = { u0: 0.18, u1: 0.82, v0: 1 - 0.9, v1: 1 - 0.62 };

function priceTag(g, x, y, w, h, text) {
  if (!lettersOnly) {
    g.fillStyle = '#2fb82f';
    g.fillRect(x, y, w, h);
    g.strokeStyle = '#146a14';
    g.lineWidth = 6;
    g.strokeRect(x, y, w, h);
  }
  drawOutlinedText(g, text, x + w / 2 + 20, y + h / 2 + 2, { size: h * 0.6, font: FONT_TITLE, weight: 400, glow: false, strokeWidth: 5 });
}

// ---------------------------------------------------------------- eggs

const eggGeoCache = new Map();
export function eggGeometry(detail = 20) {
  if (!eggGeoCache.has(detail)) {
    const pts = [];
    for (let i = 0; i <= detail; i++) {
      const t = (i / detail) * Math.PI;
      const r = Math.sin(t) * (1 + 0.18 * Math.cos(t)); // wide at the bottom (t = 0), pointed at the top
      pts.push(new THREE.Vector2(Math.max(0.0001, r), -Math.cos(t) * 1.3 + 1.3));
    }
    eggGeoCache.set(detail, new THREE.LatheGeometry(pts, detail * 2));
  }
  return eggGeoCache.get(detail);
}

// eggs are built from many small blocks (see VoxelEgg.js); geometry and material are shared
export function createEggMesh(tier, scale = 1) {
  return createVoxelEgg(tier, scale);
}

// The countdown over an empty nest: a dark round badge with a ring that fills up (orange to green)
// as the new egg comes, a little egg on top, and the seconds left in the middle. Redrawn only a
// few times a second, and only while someone is near enough to see it.
const TIMER_PX = 128;
function refillBadge() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = TIMER_PX;
  const tex = canvasTexture(canvas);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sprite.renderOrder = 3;
  return { sprite, canvas, tex, key: '' };
}
function drawRefillBadge(b, left, total) {
  const g = b.canvas.getContext('2d');
  const c = TIMER_PX / 2, k = 1 - left / total;           // k: 0 just stolen .. 1 ready
  g.clearRect(0, 0, TIMER_PX, TIMER_PX);
  // the badge
  g.beginPath(); g.arc(c, c + 6, 48, 0, Math.PI * 2);
  g.fillStyle = 'rgba(18, 20, 34, 0.88)'; g.fill();
  g.lineWidth = 4; g.strokeStyle = '#ffffff'; g.stroke();
  // the ring filling up
  g.beginPath(); g.arc(c, c + 6, 40, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2);
  g.lineWidth = 9; g.lineCap = 'round';
  g.strokeStyle = k > 0.8 ? '#5dff4a' : k > 0.45 ? '#ffe14a' : '#ffb04a';
  g.stroke();
  // a little egg on top of the badge
  g.beginPath(); g.ellipse(c, 16, 10, 13, 0, 0, Math.PI * 2);
  g.fillStyle = '#fff4d8'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#14141a'; g.stroke();
  // the seconds
  const secs = Math.max(1, Math.ceil(left));
  drawOutlinedText(g, `${secs}`, c, c + 4, { size: 40, font: FONT_TITLE, weight: 400, glow: false, strokeWidth: 6, fill: k > 0.8 ? '#5dff4a' : '#ffffff' });
  drawOutlinedText(g, 'SEC', c, c + 30, { size: 15, glow: false, strokeWidth: 3, fill: '#c8d0e8' });
  b.tex.needsUpdate = true;
}

// The clock over the lucky blocks: how long until they move (like the video's: a red clock and the seconds).
// One picture and one material, shared by all of them; painted ten times a second.
function boxTimer() {
  const cv = canvas(192, 64, () => {}), tex = canvasTexture(cv);
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  const material = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  let last = null;
  return { material, draw(left) {
    if (left === last) return;
    last = left;
    const g = cv.getContext('2d');
    g.clearRect(0, 0, 192, 64);
    g.lineCap = 'round';
    g.beginPath(); g.arc(36, 32, 22, 0, 7); g.fillStyle = '#ffffff'; g.fill();
    g.lineWidth = 12; g.strokeStyle = '#111'; g.stroke();
    g.lineWidth = 6; g.strokeStyle = '#ff3b3b'; g.stroke();
    g.lineWidth = 5; g.strokeStyle = '#111';
    g.beginPath(); g.moveTo(36, 20); g.lineTo(36, 33); g.lineTo(45, 38); g.stroke();
    drawOutlinedText(g, left.toFixed(1), 124, 34, { size: 42, fill: left <= 3 ? '#ff5a4a' : '#ffffff', glow: false, strokeWidth: 6 });
    tex.needsUpdate = true;
  } };
}

// a rarity's own colour (the stages are named after them too)
const rarityFill = (name) => STAGE_INFO.find((r) => r.name === name)?.color || '#e4eaf2';

function eggLabel(tier) {
  // a lucky block: "Lucky Block", its rarity in its colour and what it earns (like the video)
  if (tier.box) return makeBillboard([
    { text: `${tier.block ? `${tier.block} ` : ''}Lucky Block`, size: tier.block ? 42 : 34, fill: '#ffffff' },
    { text: tier.name, size: 46, fill: tier.name === 'Secret' ? RAINBOW : rarityFill(tier.name), font: FONT_TITLE, weight: 400 },
    { text: `$${formatNumber(tier.rate)}/s`, size: 38, fill: '#5dff4a' },
  ], 5.2);
  return makeBillboard([
    { text: tier.name, size: 46, fill: tier.name === 'Secret' ? RAINBOW : tier.labelColor || tier.color, font: FONT_TITLE, weight: 400 },
    { text: `$${formatNumber(tier.rate)}/s`, size: 40, fill: '#5dff4a' },
  ], 4.6);
}

// ---------------------------------------------------------------- shops (local units)

// a colour made lighter (k > 1) or darker (k < 1)
function tone(hex, k) {
  const c = new THREE.Color(hex);
  return '#' + c.setRGB(Math.min(1, c.r * k), Math.min(1, c.g * k), Math.min(1, c.b * k)).getHexString();
}

// ---------------------------------------------------------------- the house icon over your plot

function houseIcon() {
  const c = canvas(256, 256, (g) => {
    g.lineJoin = 'round';
    g.lineWidth = 14;
    g.strokeStyle = '#3a1a08';
    g.fillStyle = '#ffd35a';
    g.fillRect(52, 116, 152, 108);
    g.strokeRect(52, 116, 152, 108);
    g.fillStyle = '#ff6a2a';
    g.beginPath();
    g.moveTo(24, 128);
    g.lineTo(128, 30);
    g.lineTo(232, 128);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#2f7bff';
    g.fillRect(84, 150, 40, 74);
    g.strokeRect(84, 150, 40, 74);
    g.fillRect(146, 146, 36, 34);
    g.strokeRect(146, 146, 36, 34);
  });
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTexture(c), transparent: true, depthWrite: false }));
}

// ---------------------------------------------------------------- the scene

export class StartingPlace {
  constructor(scene, physics) {
    this.scene = scene;
    this.physics = physics;
    // the world is built in chunks along the track, so stages far away can be skipped when drawing
    this.v = new ChunkedVoxels(90, { bigOver: 400 });
    this.nightV = new Voxels();   // the hub's neon lines that shine only at night (see Prop.glow)
    // the walls' grass tops: drawn far past the rest of the world (see cull)
    this.hillV = new MistyVoxels();
    this.uplightList = [];   // the night uplights' beams (see uplight)
    const before = new Set(scene.children);
    this.rings = [];
    this.spinners = [];
    this.interactables = []; // { id, x, z, r, verb, title }
    this.eggSpots = [];      // { x, z, egg, label, tier }

    this.buildGround();
    this.buildWalls();
    this.buildTrack();
    this.buildPlots();
    this.buildShops();
    this.world2 = new World2(this, Prop);

    // everything else the builders added (signs, banners, lamps, labels, effects): culled the same way
    const zRange = (obj) => {
      _box.setFromObject(obj);
      return _box.isEmpty() ? null : { minZ: _box.min.z, maxZ: _box.max.z, minX: _box.min.x, maxX: _box.max.x };
    };
    this.cullables = [];
    this.hillCullables = [];
    for (const obj of scene.children) {
      if (before.has(obj)) continue;
      const r = zRange(obj);
      if (r) (obj.userData.far ? this.hillCullables : this.cullables).push({ obj, ...r });
    }
    for (const m of this.v.meshes()) {
      m.material = snowyVoxelMaterial();   // (snow settles on it in the snow time)
      scene.add(m);
      m.geometry.computeBoundingBox();
      const b = m.geometry.boundingBox;
      this.cullables.push({ obj: m, minZ: b.min.z, maxZ: b.max.z, minX: b.min.x, maxX: b.max.x });
    }
    for (const m of this.hillV.geometries().map((g) => new THREE.Mesh(g, mistyVoxelMaterial()))) {
      scene.add(m);
      m.geometry.computeBoundingBox();
      const b = m.geometry.boundingBox;
      this.hillCullables.push({ obj: m, minZ: b.min.z, maxZ: b.max.z, minX: b.min.x, maxX: b.max.x });
    }
    this.uplights = new Uplights(scene, this.uplightList);
    this.smoke = new DreamSmoke(scene);   // the dream smoke high over the whole game
    this.drawDistance = Infinity;
    // the night neon: one mesh, unlit, faded in with the night
    this.nightGlow = new THREE.Mesh(this.nightV.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false }));
    this.nightGlow.visible = false;
    this.nightGlow.renderOrder = 2;
    scene.add(this.nightGlow);
  }

  // Hide whatever is further than the draw distance from the camera (at x, z). Cheap: a list of
  // ranges checked a few times a second.
  // props: how far off the hub's small extras (magic dust, the baddies) show
  cull(x, z, dist, far = dist, props = Infinity) {
    this.drawDistance = dist;
    const reach = Math.min(dist, props), near = (o) => (o.x - x) ** 2 + (o.z - z) ** 2 < reach * reach;
    for (const c of this.cullables) {
      const dz = Math.max(0, c.minZ - z, z - c.maxZ);
      const dx = Math.max(0, c.minX - x, x - c.maxX);
      c.obj.visible = !c.obj.userData.off && dz * dz + dx * dx < dist * dist;
    }
    for (const d of this.dusts || []) d.group.visible = d.enabled !== false && near(d.group.position);
    for (const s of this.spinners) if (s.prop) s.obj.visible = near(s.prop);
    for (const m of this.lobbyFx || []) if (m.avatar) m.root.visible = near(this.standOf(m));
    // the walls: much further than the rest (a weak device: less far)
    const reachTo = far < 330 ? 800 : Math.min(2600, Math.max(1300, far * 1.5));
    this.mistReach = this.mistReach == null ? reachTo : this.mistReach + (reachTo - this.mistReach) * 0.2;
    far = this.mistReach;
    setMistReach(far);
    for (const c of this.hillCullables || []) {
      const dz = Math.max(0, c.minZ - z, z - c.maxZ), dx = Math.max(0, c.minX - x, x - c.maxX);
      c.obj.visible = dz * dz + dx * dx < far * far;
    }
    // the eggs (small, shared meshes) are drawn further than the scenery, so the track never looks
    // empty when the quality drops; their name labels a little less far. (Not on the last levels, where
    // the mist is near: out there they are only pale shapes, and every one of them costs time)
    const inMist = dist < 300;
    this.cullX = x; this.cullZ = z; this.eggDraw = inMist ? dist + 30 : Math.max(dist, 900) + 20;
    for (const s of this.eggSpots) {
      const d = Math.hypot(s.x - x, s.z - z);
      if (s.egg) s.egg.visible = d < this.eggDraw;
      if (s.label) s.label.visible = d < (inMist ? dist * 0.8 : Math.max(dist, 520) + 20);
    }
    // the stages' screens: one side of each; on the last levels only those of the next stages
    for (const s of this.stageSigns || []) {
      const dz = z - s.position.z;
      s.visible = !inMist || Math.abs(dz) < 620;
      for (const m of s.userData.sides[1]) m.visible = dz > -4;
      for (const m of s.userData.sides[-1]) m.visible = dz < 4;
    }
    for (const w of this.growers || []) if (w.nest.visible) w.nest.visible = Math.hypot(w.spot.x - x, w.spot.z - z) < dist + 60;
  }

  // where a fighter or shopkeeper of the hub stands (they never walk)
  standOf(m) { return (m.stand ??= m.root.getWorldPosition(new THREE.Vector3())); }

  // the effects level: 'low' (no magic dust, no bursts), 'medium' (half the dust, smaller bursts), 'high'
  // (full: the graphics level itself, for what has steps of its own under low)
  setEffects(level, full = level) {
    this.effects = level;
    this.smoke?.setLevel(full);
    for (const a of this.auras || []) a.setLevel(level);
    for (const d of this.dusts || []) d.setLevel(level);
  }

  buildGround() {
    const v = this.v;
    const { halfX, southZ, wallZ } = WORLD;
    // the floor (like the video): one big plane of white studs with soft pink edges, on a slab
    const fw = halfX * 2, fd = southZ - wallZ;
    const tex = studTexture();
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(fw / STUD, fd / STUD);
    tex.anisotropy = 8;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(fw, fd), snowy(new THREE.MeshLambertMaterial({ map: tex })));
    const grass = studTexture();   // (the same grass for stage 1's floor, its studs set by the floor's own uvs)
    grass.wrapS = grass.wrapT = THREE.RepeatWrapping;
    grass.anisotropy = 8;
    this.grassMat = snowy(new THREE.MeshLambertMaterial({ map: grass }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, (wallZ + southZ) / 2);
    floor.receiveShadow = true;
    this.scene.add(floor);
    v.box(0, -1, (wallZ + southZ) / 2, fw, 0.98, fd, '#6cdc30');
    // a thick base under the field: the hub floats in the open sky (nothing but sky past the walls)
    const rim = HUB_WALL_T + 2;   // (reaching out under the thick walls)
    v.box(0, -9, (wallZ + southZ) / 2, halfX * 2 + rim * 2, 8, southZ - wallZ + rim * 2, BRICK_B);
    v.box(0, -9, (wallZ + WORLD.alleyEnd) / 2, WORLD.alleyHalf * 2 + 44, 8, wallZ - WORLD.alleyEnd, BRICK_B);

    // the way onto the track (like the video): a low pale curb of studs, a red line, two brown-gold steps
    // (all of it hardly higher than the grass: nothing to trip over)
    const A = WORLD.alleyHalf;
    v.box(0, 0, wallZ + 6, A * 2 + 6, 0.5, 5, '#ded8f2');
    for (let x = -A; x <= A; x += 3) v.box(x, 0.5, wallZ + 6, 1.4, 0.2, 1.4, '#c3bbe0', { plain: true });
    v.box(0, 0, wallZ + 2.8, A * 2 + 2, 0.62, 1.4, '#e2231c', { plain: true });
    v.box(0, 0, wallZ - 0.2, A * 2, 0.7, 4.6, '#c8881c').box(0, 0, wallZ - 4, A * 2, 0.5, 4, '#a86a14');
  }

  buildWalls() {
    const v = this.v;
    const { halfX, southZ, wallZ, alleyHalf: A } = WORLD;
    const h = HUB_WALL_H;
    const t = HUB_WALL_T;
    const side = A - 0.5; // a little past the track's edge: no gap, and no face in the same place as the track walls' (no flicker)
    rockWall(this, 'x', -halfX - t, halfX + t, southZ + t / 2, h, t);
    rockWall(this, 'z', wallZ, southZ + t, -halfX - t / 2, h, t);
    rockWall(this, 'z', wallZ, southZ + t, halfX + t / 2, h, t);
    rockWall(this, 'x', -halfX - t, -side, wallZ - t / 2, h, t, [false, true]);
    rockWall(this, 'x', side, halfX + t, wallZ - t / 2, h, t, [true, false]);
    const P = this.physics;
    P.addBox(-halfX - t, halfX + t, southZ, southZ + t);
    P.addBox(-halfX - t, -halfX, wallZ - t, southZ + t);
    P.addBox(halfX, halfX + t, wallZ - t, southZ + t);
    P.addBox(-halfX - t, -side, wallZ - t, wallZ);
    P.addBox(side, halfX + t, wallZ - t, wallZ);
  }

  // One stage of the track (like the video), in two parts: the lower field, where its protector roams, then a
  // ledge with the stage's name across it (see zoneLedge), and on it the upper part. All ten stages have the
  // same floor, the hub's bright green studs running on; the lucky blocks lie about on both parts.
  // (Everything is lifted onto the floor's height where it stands: see buildTrack and trackY.)
  buildStage(n) {
    const v = this.v, w = WORLD.alleyHalf * 2;
    const start = STAGE_STARTS[n - 1], end = start - STAGE_LENGTHS[n - 1], ledge = STAGE_UPPERS[n].z;
    for (const [z0, z1] of [[ledge, start], [end, ledge]]) {   // (one sheet each part)
      const d = z1 - z0, geo = new THREE.PlaneGeometry(w, d), uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / STUD, (uv.getY(i) * d) / STUD);
      const m = new THREE.Mesh(geo, this.grassMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(0, 0, (z0 + z1) / 2);
      m.receiveShadow = true;
      this.scene.add(m);
      v.box(0, -1, (z0 + z1) / 2, w, 0.96, d, LOWER_A);
    }
    this.zoneLedge(n, ledge, end);
    this[`guardian${n > 1 ? n : ''}Home`] = { x: 0, z: (start + ledge) / 2 };
    for (const p of boxLayout(n, 0)) this.addBoxSpot(p, n);
  }

  // The front of a ledge like the video's, its edge at z: a dark red wall of studs h high with its foot
  // at height foot, and a rust-red strip of studs lying along its top, at height top. (On the track being
  // built, both are over the floor where they stand: buildTrack lifts them.)
  redLedge(z, foot, top, h) {
    const A = WORLD.alleyHalf, deep = 7;
    const face = brickSheet(A * 2, h, LEDGE_RED), strip = brickSheet(A * 2, deep, LEDGE_RUST);
    face.position.set(0, foot + h / 2, z + 0.1);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(0, top + 0.1, z - deep / 2 + 0.1);
    this.scene.add(face, strip);
  }

  // A lip of grass along the top of a ledge or a climbing wall at z (its top at height y over the
  // floor there): a thick bright strip with a lighter top, tufts hanging over the edge, and little
  // gold blocks at both ends (like the reference picture).
  grassLip(z, y) {
    const v = this.v, A = WORLD.alleyHalf;
    v.box(0, y - 0.2, z - 0.9, A * 2, 1.4, 2.2, GRASS_TOP);
    v.box(0, y + 1.2, z - 1.1, A * 2, 0.25, 1.6, GRASS_LIGHT);
    let seed = Math.abs(Math.round(z)) * 3 + 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let x = -A + 2; x < A - 2; x += 3 + rnd() * 5) {
      const len = 0.6 + rnd() * 1.4;
      v.box(x, y - 0.2 - len, z, 1.4 + rnd() * 2, len, 1.2, rnd() < 0.5 ? GRASS_TOP : GRASS_DARK);
    }
    for (const sd of [-1, 1]) {
      v.box(sd * (A - 4), y + 1.2, z - 1.2, 4, 1.6, 2.4, '#ffc63a');
      v.box(sd * (A - 4), y + 2.8, z - 1.2, 4.2, 0.3, 2.6, '#ffe07a');
    }
  }

  // The track's side walls: rock blocks like the hub's (see rockWall), one down each side
  // of every stage, standing just outside the track's edge. The floor steps up at every ledge and
  // every stage, so each stage has two walls a side (the lower field, the upper part), each built
  // flat and lifted onto its floor (see buildTrack); later stages' walls are taller (WALL_RISE).
  // Stage 1's start inside the hub's north wall (one wall running into the other).
  trackWalls() {
    const A = WORLD.alleyHalf, t = TRACK_WALL_T;
    STAGE_STARTS.forEach((start, i) => {
      const end = start - STAGE_LENGTHS[i], ledge = STAGE_UPPERS[i + 1].z;
      const h = trackWallH(i + 1);
      if (i === 0) { this.firstWalls(ledge, end); return; }
      const from = i === 0 ? WORLD.wallZ - HUB_WALL_T / 2 : start;
      for (const [z0, z1] of [[ledge, from], [end, ledge]]) {
        for (const sx of [-1, 1]) rockWall(this, 'z', z0, z1, sx * (A + t / 2), h, t, [false, true]);
      }
      for (const sx of [-1, 1]) this.physics.addBox(sx > 0 ? A : -A - t, sx > 0 ? A + t : -A, end, from);
    });
  }

  // Stage 1's side walls climb in steps towards the next stage (like the video), each step with its own
  // grass top.
  firstWalls(ledge, end) {
    const A = WORLD.alleyHalf, t = TRACK_WALL_T, from = WORLD.wallZ - HUB_WALL_T / 2;
    // (the upper part's floor is already a ledge higher: its walls climb on from there)
    const runs = [[ledge, from, [54, 62, 70]], [end, ledge, [62, 67, 72]]];
    for (const [z0, z1, steps] of runs) {
      const d = (z1 - z0) / steps.length;
      steps.forEach((h, k) => {
        const b = z1 - k * d, a = b - d;
        for (const sx of [-1, 1]) {
          rockWall(this, 'z', a, b, sx * (A + t / 2), h, t, [false, true]);
        }
      });
    }
    for (const sx of [-1, 1]) this.physics.addBox(sx > 0 ? A : -A - t, sx > 0 ? A + t : -A, end, from);
  }

  // How high the wall beside z is, over the floor there (the hub's, or its stage's).
  wallHeight(z) {
    if (z > WORLD.wallZ - HUB_WALL_T) return HUB_WALL_H;
    const n = stageIndexAt(z) + 1;
    return n === 1 ? 72 : trackWallH(n);
  }

  // Every stage's ledge, the same all the way up the track: solid ground under the upper part (from ledge
  // back to end), a dark red face of studs with a rust strip along its top, and across its middle the
  // stage's name ("UNCOMMON ZONE", "RARE ZONE" ...) in huge outlined letters, lower than the ledge.
  zoneLedge(stage, ledge, end) {
    this.v.box(0, -1 - LEDGE, (ledge + end) / 2, WORLD.alleyHalf * 2, LEDGE, ledge - end, LEDGE_RED);
    this.redLedge(ledge, 0, 0, LEDGE);
    const info = stageInfo(stage), fill = stage === 1 ? '#2fe6a4' : info.color === 'rainbow' ? RAINBOW : info.color;
    const word = makeTextPlane([{ text: `${info.name} Zone`.toUpperCase(), size: 150, fill, font: FONT_TITLE, weight: 400, stroke: '#0a0a12', strokeWidth: 16, glow: true }], 19);
    word.position.set(0, LEDGE / 2, ledge + 0.5);
    this.scene.add(word);
  }

  buildAlley() {
    const A = WORLD.alleyHalf;
    // where each stage of the track begins (the night walls drop at every one of them)
    this.stageStarts = STAGE_STARTS.slice();
    for (let n = 1; n <= STAGE_STARTS.length; n++) this.buildStage(n);
    // the side walls down the whole track: rock blocks like the hub's (see trackWalls)
    this.trackWalls();
    this.physics.addBox(-A - 30, A + 30, WORLD.alleyEnd - 20, WORLD.alleyEnd);
    // the track's end: a tall block wall right across it after the last stage (where the invisible
    // stop always was), red like the hub's walls with a pink top, and FINAL STAGE on its face. (Built
    // flat: buildTrack lifts it onto the last stage's floor.)
    {
      const endZ = WORLD.alleyEnd - 10, thick = 20, h = 70;
      rockWall(this, 'x', -A - 30, A + 30, endZ, h, thick);
      const sign = makeTextPlane([
        { text: 'FINAL STAGE', size: 120, fill: '#ffe14a', font: FONT_TITLE, weight: 400, stroke: '#5a0a0a', strokeWidth: 14 },
        { text: 'THE END OF THE TRACK', size: 64, fill: '#ffffff', font: FONT_TITLE, weight: 400, stroke: '#5a0a0a', strokeWidth: 10 },
      ], 22);
      sign.position.set(0, h * 0.6, endZ + thick / 2 + 0.4);
      this.scene.add(sign);
    }
  }

  // Where one stage meets the next the floors do not change along a straight line: tongues of each
  // floor reach into the other in a ragged wavy edge, and loose tiles of both are scattered across
  // the border, so the two stages mix. fa: the earlier stage's floor colours, fb: the next one's.
  blendFloors(z, fa, fb) {
    const v = this.v;
    const A = WORLD.alleyHalf;
    let seed = Math.abs(Math.round(z)) * 7 + 3;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const ph = rnd() * 6;
    const col = 3;
    for (let x = -A; x < A; x += col) {
      // the wavy edge: long waves, shorter ripples and a little noise (within about +-18)
      const o = Math.sin(x * 0.045 + ph) * 10 + Math.sin(x * 0.13 + ph * 2) * 5 + (rnd() - 0.5) * 6;
      if (o > 0.5) v.box(x + col / 2, -0.005, z - o / 2, col + 0.05, 0.07, o, rnd() < 0.8 ? fa[0] : fa[1]); // the earlier floor reaching in
      else if (o < -0.5) v.box(x + col / 2, -0.005, z - o / 2, col + 0.05, 0.07, -o, rnd() < 0.8 ? fb[0] : fb[1]); // the next floor reaching back
    }
    // loose tiles of each floor scattered over the border, thinning out away from it
    for (let i = 0; i < 90; i++) {
      const fromA = i % 2 === 0;
      const depth = 6 + rnd() ** 1.6 * 34;                 // how far over the border it lies
      const tz = z + (fromA ? -depth : depth);
      const w = 2 + rnd() * 4;
      v.box(-A + 4 + rnd() * (A * 2 - 8), -0.004, tz, w, 0.068, w * (0.5 + rnd() * 0.6), fromA ? fa[rnd() < 0.75 ? 0 : 1] : fb[rnd() < 0.75 ? 0 : 1]);
    }
  }

  // A round straw nest of twigs (brown and orange) with a hollow for the egg.
  // size: how big the nest is; big: the stage's one big nest (it always holds the stage's big egg)
  addNest(x, z, stage = 1, { size = 1, big = false } = {}) {
    const v = this.v;
    const k = size, t = Math.sqrt(size);
    // from stage 6 on the nests are made of reddish-brown planks (like the video)
    const [base, twigA, twigB, straw] = stage >= 6 ? ['#6a2e1a', '#b4583a', '#8a3e24', '#c86a44'] : ['#7a4a24', '#c8782e', '#9a5420', '#e0a040'];
    v.box(x, -0.2, z, 7 * k, 0.8 * t, 7 * k, base);
    const n = Math.round(12 * t);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      v.box(x + Math.cos(a) * 4 * k, 0, z + Math.sin(a) * 4 * k, 3.6 * k, 1.6 * t, 1.4 * t, i % 3 ? twigA : twigB, { ry: -a + Math.PI / 2, rz: 0.25 });
    }
    const m = Math.round(8 * t);
    for (let i = 0; i < m; i++) {
      const a = (i / m) * Math.PI * 2 + 0.4;
      v.box(x + Math.cos(a) * 5.2 * k, 0, z + Math.sin(a) * 5.2 * k, 2.6 * k, 0.9 * t, 0.8 * t, straw, { ry: -a, rz: -0.3 });
    }
    this.eggSpots.push({ x, z, y: trackY(z), stage, big, nestSize: size, egg: null, label: null, tier: null, size: 1 });
  }

  // A place for one of a stage's lucky blocks: it sits on the floor, a little turned, drawn big in its stage's
  // colour (whatever its rarity), with magic dust and sparkles in its colour swirling round it (built flat:
  // buildTrack lifts the dust's group). The place itself moves every BOX_MOVE_SECONDS (see moveBoxes).
  addBoxSpot({ x, z, turn }, stage) {
    const { slab, spark } = STAGE_BLOCKS[stage];
    const dust = new MagicDust(this.scene, { x, z, height: 12 * BOX_GROW / 1.7, radius: 5.5 * BOX_GROW / 1.7, colors: [spark, '#ffffff', slab[1]], count: 40 });
    this.eggSpots.push({ x, z, y: trackY(z), stage, big: false, nestSize: 1, lift: 0, turn, grow: BOX_GROW, dust, egg: null, label: null, tier: null, size: 1 });
  }

  // The lucky blocks' clock: every BOX_MOVE_SECONDS all of them vanish and pop up somewhere else on their
  // own stage. It runs off the room's clock (cycleT, set by DayNightSystem). now: put them there at once.
  moveBoxes(now = false) {
    const t = this.cycleT ?? 0, slot = Math.floor(t / BOX_MOVE_SECONDS);
    if (slot !== this.boxSlot) {
      this.boxSlot = slot;
      for (let n = 1; n <= STAGE_STARTS.length; n++) {
        const to = boxLayout(n, slot);
        this.eggSpots.filter((s) => s.stage === n).forEach((s, i) => {
          // (one that is there shrinks away first: see update)
          if (s.egg && !now) { s.next = to[i]; s.vanish ||= 0.001; } else this.moveSpot(s, to[i]);
        });
      }
    }
    // the seconds left, over every block: one picture for them all
    const left = Math.ceil((BOX_MOVE_SECONDS - (t % BOX_MOVE_SECONDS)) * 10) / 10;
    this.boxTimer ??= boxTimer();
    this.boxTimer.draw(left);
  }

  // a lucky block's place (and whatever is on it) goes to p
  moveSpot(s, p) {
    s.next = null;
    s.x = s.px = p.x; s.z = s.pz = p.z; s.turn = p.turn; s.y = trackY(p.z);
    if (s.egg) { s.egg.position.set(s.x, s.y, s.z); s.egg.rotation.y = s.turn; }
    s.label?.position.set(s.x, s.y + BOX_LABEL, s.z);
    s.timer?.position.set(s.x, s.y + BOX_LABEL + 3.7, s.z);
    s.dust.group.position.set(s.x, s.y, s.z);
    s.badge?.sprite.position.set(s.x, s.y + 9, s.z);
  }

  // Your plot's back fence and side fences, reaching ext further back than the other plots (the
  // frame pushes them back as it is upgraded). Built on their own mesh, so they can move.
  setMyPlotBack(ext) { this.setPlotBack(MY_PLOT, ext); }

  // Any plot's back fence and side fences (other players' frames grow too): the old fence is taken
  // away, mesh and collision, so nothing of it is left inside the bigger frame.
  setPlotBack(p, ext) {
    this.plotFences ||= [];
    this.plotFenceExt ||= [];
    if (this.plotFences[p] && this.plotFenceExt[p] === ext) return;
    const c = plotCenter(p);
    const hw = PLOT.width / 2, hd = PLOT.depth / 2;
    // (in the plot's own units: the gate side n, the back s, the sides w / e; turned to the world below)
    const x = 0, n = -hd, s = hd + ext, w = -hw, e = hw;
    const W = (lx, lz) => plotToWorld(c, lx, lz);
    const run = (v, x0, z0, x1, z1) => { const a = W(x0, z0), b = W(x1, z1); fenceRun(v, a.x, a.z, b.x, b.z); };
    const old = this.plotFences[p];
    if (old) { this.scene.remove(old); old.geometry.dispose(); }
    const P = this.physics;
    P.boxes = P.boxes.filter((b) => b.plotFence !== p);
    this.plotFenceExt[p] = ext;
    // the first frame (ext 0) has no fence at all: walk in from any side
    if (ext === 0) { this.plotFences[p] = null; if (p === MY_PLOT) this.myFence = null; return; }
    const gate = PLOT.gate;
    const v = new Voxels();
    run(v, w, n, x - gate / 2, n);
    run(v, x + gate / 2, n, e, n);
    run(v, w, s, e, s);
    run(v, w, n, w, s);
    run(v, e, n, e, s);
    const mesh = v.mesh();
    this.plotFences[p] = mesh;
    this.plotFenceExt[p] = ext;
    if (p === MY_PLOT) this.myFence = mesh;
    this.scene.add(mesh);
    for (const [x0, x1, z0, z1] of [[w - 1.2, e + 1.2, s - 1.2, s + 1.2], [w - 1.2, w + 1.2, n, s], [e - 1.2, e + 1.2, n, s],
      [w, x - gate / 2, n - 1.2, n + 1.2], [x + gate / 2, e, n - 1.2, n + 1.2]]) {
      const r = plotRect(c, x0, x1, z0, z1);
      P.addBox(r.minX, r.maxX, r.minZ, r.maxZ, Infinity);
      P.boxes[P.boxes.length - 1].plotFence = p;
    }
  }

  buildPlots() {
    const gate = PLOT.gate;
    for (let p = 0; p < PLOT_COUNT; p++) {
      // (every plot is laid out in its own units, as if it faced north, then turned: see plotToWorld)
      const c = plotCenter(p);
      const W = (lx, lz) => plotToWorld(c, lx, lz);
      const hd = PLOT.depth / 2;
      const n = -hd;                                            // the gate's side
      // (every plot's fence is built on its own: none round the first frame, like the video, and it
      // moves back as the frame grows)
      this.setPlotBack(p, 0);

      const k = PROP_SCALE;
      // the two upgrade boards stand just outside the gate, one either side of the path in, turned
      // to face each other (face to face across the path)
      const off = gate / 2 + 11;                                // (well apart: a wide path between them)
      const bz = n - 4 * k - 4;
      const jb = W(-off, bz), fb = W(off, bz);
      const jBoard = signBoard(new Prop(this, jb.x, jb.z, k, Math.PI / 2 + c.ry), jumpBoard(1, '$625'));
      if (p === MY_PLOT) this.myJumpBoard = jBoard;
      const fBoard = signBoard(new Prop(this, fb.x, fb.z, k, -Math.PI / 2 + c.ry), frameBoard('Lime', '#c0ff2a', '$3K'));
      if (p === MY_PLOT) this.myFrameBoard = fBoard;
      const ti = W(-off + 4, bz), pi = W(off - 4, bz);
      this.interactables.push({ id: `tramp:${p}`, x: ti.x, z: ti.z, r: 7, verb: 'Upgrade', title: 'Trampoline ($625)', plot: p });
      this.interactables.push({ id: `pen:${p}`, x: pi.x, z: pi.z, r: 7, verb: 'Upgrade', title: 'Frame ($3K)', plot: p });
      // the Speed treadmill's board: beside the treadmill (right of the gate, see PowerTreadmill), on its
      // outer side, facing the hub
      const mb = W(47 + 19, n - 24), mi = W(47 + 19, n - 28);
      const mBoard = signBoard(new Prop(this, mb.x, mb.z, k, Math.PI + c.ry), speedBoard(1, '$2K'));
      if (p === MY_PLOT) this.mySpeedBoard = mBoard;
      this.interactables.push({ id: `mill:${p}`, x: mi.x, z: mi.z, r: 7, verb: 'Upgrade', title: 'Treadmill ($2K)', plot: p });

      // where stolen eggs sit: three rows of three on the plain grass (like the video, no pads drawn)
      const pads = [];
      for (let r = 0; r < 3; r++) {
        for (let cc = 0; cc < 3; cc++) pads.push({ ...W((cc - 1) * 20, -6 + r * 20), egg: null });
      }
      if (p === MY_PLOT) {
        this.myPads = pads;
        const icon = houseIcon();
        icon.scale.set(9, 9, 1);
        const at = W(0, n + 8);
        icon.position.set(at.x, 22, at.z); // over the gate
        this.scene.add(icon);
        this.spinners.push({ obj: icon, bob: 1, base: 22, phase: 0 });
      }
      const owner = makeBillboard([{ text: p === MY_PLOT ? 'Your Plot' : 'Empty Plot', size: 44, fill: p === MY_PLOT ? '#ffe14a' : '#ffffff' }], 3.2);
      const lat = W(0, n);
      owner.position.set(lat.x, 9, lat.z);
      this.scene.add(owner);
      (this.plotLabels ??= [])[p] = owner;
    }
  }

  // A night uplight at (x, z): a little dark lamp set in the ground with a lens that glows at night,
  // and a soft beam of `color` shining straight up from it, h tall, r0 wide at the lamp and r1 at
  // the top (see Uplights).
  uplight(x, z, color, h, r1, r0 = 2) {
    this.v.box(x, 0, z, r0 * 1.5, 0.9, r0 * 1.5, '#2a2c34');
    this.v.box(x, 0.9, z, r0 * 1.2, 0.15, r0 * 1.2, '#4a4c58');
    this.nightV.box(x, 1.02, z, r0 * 1.05, 0.12, r0 * 1.05, color);
    this.uplightList.push({ x, y: 1.1, z, r0, h, r1, color });
  }

  // A screen in the air over the start of every stage, like the big one over the track's mouth: the
  // stage's name, and under it the Speed it asks for, how fast its guardian runs, the climb.
  addStageSigns() {
    (this.stageStarts || []).forEach((z, i) => {
      if (!i) return;   // (stage 1 asks for no Speed)
      const { need, guard } = stageSpeed(i + 1);
      const sign = stageScreen(this, i + 1, [
        [need ? `Need ${formatNumber(need)} Speed` : 'No Speed needed!', '#5ff4ff'],
        [`Guardian ${formatNumber(guard)}`, '#ff9a9a'],
        [`Climb ${formatNumber(climbJump(i + 1))} Jump`, '#7dff5a'],
      ], 116);
      // (over the top of the climbing wall, so the wall's own words stay clear)
      const y = Math.max(trackY(z - 8), trackY(z + 8)) + 64 + sign.userData.height / 2;
      sign.position.set(0, y, z - 8);
      this.scene.add(sign);
      (this.stageSigns ||= []).push(sign);
      this.spinners.push({ obj: sign, bob: 0.9, base: y, phase: i * 1.3 });
    });
  }

  // the name over a plot's gate (who owns it)
  setPlotOwner(p, name) {
    const old = this.plotLabels?.[p];
    if (!old) return;
    const label = makeBillboard([{ text: name, size: 44, fill: '#ff8a8a' }], 3.2);
    label.position.copy(old.position);
    this.scene.remove(old);
    old.material?.map?.dispose(); old.material?.dispose();
    this.scene.add(label);
    this.plotLabels[p] = label;
  }

  // The row of places round the track's mouth, like the reference video (see ScpLobby.js).
  buildShops() { buildScpLobby(this, Prop, trackY); }

  // builds props standing dy over the ground (a screen in the air, a sign on one of the track's floors):
  // everything build() makes is moved up
  liftProps(dy, build) {
    const v = this.v, own = Object.hasOwn(v, 'box'), base = v.box, before = new Set(this.scene.children);
    v.box = function (x, y, z, w, h, d, color, opts) { return base.call(this, x, y + dy, z, w, h, d, color, opts); };
    try { build(); } finally { if (own) v.box = base; else delete v.box; }
    for (const o of this.scene.children) if (!before.has(o)) o.position.y += dy;
  }

  // The track: built flat by buildAlley, then lifted onto the staircase (util/trackHeight.js).
  // Every box stands on the floor's height where it is, and so does everything else the stages add
  // to the scene (lanterns, flags, signs, effects).
  buildTrack() {
    const before = new Set(this.scene.children);
    const both = [this.v, this.hillV].map((v) => [v, v.box]);
    for (const [v, base] of both) v.box = function (x, y, z, w, h, d, color, opts) {
      return base.call(this, x, y + trackY(z), z, w, h, d, color, opts);
    };
    try { this.buildAlley(); } finally { for (const [v, base] of both) v.box = base; }
    const lifted = new Map();
    for (const o of this.scene.children) {
      if (before.has(o)) continue;
      let z = o.position.z;
      if (Math.abs(z) < 1e-6 && Math.abs(o.position.x) < 1e-6) {
        // (built in place: where it stands is where its geometry is)
        _box.setFromObject(o);
        if (!_box.isEmpty()) z = (_box.min.z + _box.max.z) / 2;
      }
      const dy = trackY(z);
      if (!dy) continue;
      o.position.y += dy;
      lifted.set(o, dy);
    }
    for (const s of this.spinners) if (lifted.has(s.obj)) s.base = (s.base || 0) + lifted.get(s.obj);
    this.buildFlights();
    // grass and mushrooms along the tops of the track's walls
    wallGarden(this.scene, this.wallRuns.filter((w) => w.to < WORLD.wallZ).map((w) => {
      const floor = trackY((w.from + w.to) / 2);
      return { ...w, floor, top: floor + w.h + 2.2 };
    }));
    // and bigger ones all round the starting place
    wallGarden(this.scene, [...this.wallRuns.filter((w) => w.to >= WORLD.wallZ), ...this.crossRuns.filter((w) => w.at > WORLD.wallZ - 60)]
      .map((w) => ({ ...w, floor: 0, top: w.h + 2.2, size: 21, gap: 84 })));
    this.buildTowerLod();
  }

  // The wall up onto every stage after the first (it gets taller stage by stage: see
  // trackHeight.js): a sheer face in the next stage's checker, a yellow lip along its top, and how
  // much Jump it takes painted big on it; and solid ground under every raised stage, so none of it
  // floats over the sky.
  buildFlights() {
    const v = this.v;
    const A = WORLD.alleyHalf;
    const W = (A + 50) * 2; // reaching into the walls either side
    for (let i = 1; i < STAGE_STARTS.length; i++) {
      const n = i + 1;
      const start = STAGE_STARTS[i];
      const below = stageHeight(i - 1) + LEDGE, top = stageHeight(i);
      const len = STAGE_LENGTHS[i];
      v.box(0, -1, start - len / 2, W, top - 0.02, len, '#8a6a58');
      // the face: a checker of big studded cells
      const [ca, cb] = FACE_OF(n);
      if (n === 2) this.redLedge(start, below, top, top - below);   // (the end of stage 1, like its own ledge)
      const rows = n === 2 ? 0 : Math.max(1, Math.round((top - below) / 8)), ch = (top - below) / rows, cw = 10;
      for (let r = 0; r < rows; r++) {
        for (let x = -A, c = 0; x < A - 0.01; x += cw, c++) {
          const w = Math.min(cw, A - x);
          v.box(x + w / 2, below - 1 + r * ch, start + 0.08, w, ch, 0.16, (r + c) % 2 ? ca : cb);
        }
      }
      if (n !== 2) this.grassLip(start, top - 1);   // the lip (grass, like the picture)
      // how much Jump it takes, big on the face
      const need = climbJump(n);
      const word = makeTextPlane([
        { text: need ? `JUMP ${formatNumber(need)}` : 'JUMP!', size: 120, fill: '#ffe14a', font: FONT_TITLE, weight: 400, stroke: '#3a2a00', strokeWidth: 14, glow: false },
        { text: `to climb to stage ${n}`, size: 56, fill: '#ffffff', font: FONT_TITLE, weight: 400, stroke: '#1a1a22', strokeWidth: 10, glow: false },
      ], Math.min(40, Math.max(7, (top - below) * 0.35)));
      word.position.set(0, (below + top) / 2 - 1, start + 0.4);
      this.scene.add(word);
    }
  }

  // The whole tower of stages, drawn simply (a few big blocks per stage in its colours: the support
  // under the lower field, the raised upper part, the climbing wall's face) with no mist, so from the
  // hub, and from anywhere on the track, you see the stages climbing into the sky far past the draw
  // distance. Every block sits just inside the real track (its top a little under the real floor,
  // its face a little behind the real wall), so close up the real track hides it.
  buildTowerLod() {
    const A = WORLD.alleyHalf;
    const W = (A + TRACK_WALL_T) * 2;   // (the track and its side walls)
    const mats = new Map();
    const mat = (c) => {
      if (!mats.has(c)) mats.set(c, new THREE.MeshLambertMaterial({ color: c, fog: false }));
      return mats.get(c);
    };
    const block = (z0, z1, y1, top, front, side) => {
      const h = Math.max(0.5, y1 - 1.4), d = z0 - z1 - 1;
      const geo = new THREE.BoxGeometry(W, h, d);
      // (+x, -x, +y, -y, +z: towards the hub, -z)
      const m = new THREE.Mesh(geo, [mat(side), mat(side), mat(top), mat(side), mat(front), mat(side)]);
      m.position.set(0, h / 2 - 0.2, (z0 + z1) / 2 - 0.5);
      m.matrixAutoUpdate = false;
      m.updateMatrix();
      this.scene.add(m);
    };
    for (let n = 1; n <= STAGE_STARTS.length; n++) {
      const start = STAGE_STARTS[n - 1], end = start - STAGE_LENGTHS[n - 1], ledge = STAGE_UPPERS[n].z;
      const face = FACE_OF(n), wall = [BRICK_RED];   // (the sides: the walls' red brick)
      if (n > 1) block(start, ledge, stageHeight(n - 1), LOWER_A, face[1], tone(wall[0], 0.8));
      block(ledge, end, STAGE_UPPERS[n].y, LOWER_A, face[0], tone(wall[0], 0.8));
    }
  }

  // magic dust round one of the hub's objects
  addDust(x, z, height, radius, colors, count) {
    (this.dusts ??= []).push(new MagicDust(this.scene, { x, z, height, radius, colors, count }));
  }

  // ---------------------------------------------------------------- eggs in the alley

  spawnEggs(pickTier) {
    this.moveBoxes(true);       // (where the clock has them)
    this.pickTier = pickTier;   // (kept for filling a nest again after its egg is stolen)
    for (const s of this.eggSpots) this.spawnOne(s);
    for (const w of this.growers || []) {
      w.k = w.k0; w.nest.visible = false; // back to normal size
      if (w.guardian) Object.assign(w.guardian.spot, w.gSpot0);
    }
  }

  // a new egg on nest s (it pops up out of the nest)
  spawnOne(s) {
    {
      this.clearSpot(s);
      s.refillIn = null;
      if (s.badge) { this.scene.remove(s.badge.sprite); s.badge.tex.dispose(); s.badge.sprite.material.dispose(); s.badge = null; }
      const tier = this.pickTier(s.stage, s.big);
      s.tier = tier;
      s.size = tier.size || 1; // the big eggs are drawn bigger
      s.px = s.x; s.pz = s.z; // back on its own nest (a growing egg pushes it aside during the day)
      s.egg = createEggMesh(tier, 1.9 * s.size * (s.grow || 1));
      s.egg.position.set(s.x, s.y + (s.lift ?? 1.1), s.z);   // (in the nest's hollow; a lucky block sits on the floor)
      if (s.turn != null) s.egg.rotation.y = s.turn;
      s.label = eggLabel(tier);
      s.label.position.set(s.x, s.y + 4.5 + 5 * s.size * (s.grow || 1), s.z);
      s.labelBase = s.label.scale.clone();
      if (s.size > 1) s.label.scale.multiplyScalar(1 + (s.size - 1) * 0.35);
      s.vanish = 0;
      s.pop = 0;
      s.egg.visible = s.label.visible = Math.hypot(s.x - (this.cullX ?? s.x), s.z - (this.cullZ ?? s.z)) < (this.eggDraw ?? Infinity);
      this.scene.add(s.egg, s.label);
      if (s.lift != null) {
        s.timer = new THREE.Sprite(this.boxTimer.material);
        s.timer.scale.set(9, 3, 1);
        s.timer.renderOrder = 5;
        s.timer.position.set(s.x, s.label.position.y + 3.7, s.z);
        s.timer.visible = false;
        this.scene.add(s.timer);
      }
    }
  }

  // ---------------------------------------------------------------- the growing egg
  // One egg in every stage grows bit by bit through the daylight (5 minutes) until it stands taller
  // than the stage's guardian, and its nest grows with it into one huge nest round the whole
  // cluster, with the other eggs and the guardian standing inside it. The other eggs keep their
  // size. At night every egg vanishes; next morning the egg is back at its normal size.

  // byStage: { stage: Guardian }
  setGuardians(byStage) {
    this.guardiansByStage = byStage;
    for (const w of this.growers || []) this.scene.remove(w.nest);
    this.growers = null;
  }

  makeGrowers() {
    const byStage = new Map();
    for (const s of this.eggSpots) {
      if (s.lift != null) continue;   // (stage 1's lucky blocks have no nest to grow)
      if (!byStage.has(s.stage)) byStage.set(s.stage, []);
      byStage.get(s.stage).push(s);
    }
    const growers = [];
    for (const [stage, spots] of byStage) {
      // the stage's big nest if it has one, otherwise the nest nearest the middle of the cluster
      const cx = spots.reduce((a, s) => a + s.x, 0) / spots.length;
      const cz = spots.reduce((a, s) => a + s.z, 0) / spots.length;
      const spot = spots.find((s) => s.big)
        || spots.reduce((b, s) => (Math.hypot(s.x - cx, s.z - cz) < Math.hypot(b.x - cx, b.z - cz) ? s : b));
      // the grown nest reaches round every other nest of the stage and the guardian's spot
      const g = this.guardiansByStage?.[stage];
      let R = 0;
      for (const o of spots) if (o !== spot) R = Math.max(R, Math.hypot(o.x - spot.x, o.z - spot.z) + 5.6 * o.nestSize);
      if (g) R = Math.max(R, Math.hypot(g.spot.x - spot.x, g.spot.z - spot.z) + 5);
      const k0 = spot.nestSize;
      const nest = this.growingNest(stage);
      nest.position.set(spot.x, spot.y, spot.z);
      nest.visible = false;
      this.scene.add(nest);
      growers.push({ spot, k0, k: k0, kMax: Math.max(k0, R / 5.2), height: g ? g.height : 16, nest,
        others: spots.filter((o) => o !== spot), guardian: g, gSpot0: g ? { ...g.spot } : null });
    }
    return growers;
  }

  // a nest like addNest's (at size 1) that can be scaled up: a round flat floor and a ring of twigs
  growingNest(stage) {
    const [base, twigA, twigB, straw] = stage >= 6 ? ['#6a2e1a', '#b4583a', '#8a3e24', '#c86a44'] : ['#7a4a24', '#c8782e', '#9a5420', '#e0a040'];
    const v = new Voxels();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      v.box(Math.cos(a) * 4, 0, Math.sin(a) * 4, 3.6, 1.6, 1.4, i % 3 ? twigA : twigB, { ry: -a + Math.PI / 2, rz: 0.25 });
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      v.box(Math.cos(a) * 5.2, 0, Math.sin(a) * 5.2, 2.6, 0.9, 0.8, straw, { ry: -a, rz: -0.3 });
    }
    const rim = v.mesh();
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.6, 0.5, 28), new THREE.MeshLambertMaterial({ color: base }));
    floor.position.y = 0.05;
    const nest = new THREE.Group();
    nest.add(floor, rim);
    nest.userData = { floor, rim };
    return nest;
  }

  // g: how far through the daylight it is (0..1), or null at night
  growEggs(g) {
    if (!this.growers) {
      if (!this.eggSpots.length || !this.guardiansByStage) return;
      this.growers = this.makeGrowers();
    }
    for (const w of this.growers) {
      const s = w.spot;
      if (g == null) { w.nest.visible = false; continue; }
      if (s.egg && !s.vanish && s.tier) {
        w.k = w.k0 + (w.kMax - w.k0) * g;
        // from its own size up to a little taller than the guardian (the egg is 2.6 x 1.9 tall per size)
        const s0 = s.tier.size || 1;
        const sMax = Math.max(s0, (w.height + 5) / (2.6 * 1.9));
        s.size = s0 + (sMax - s0) * g;
        s.label.position.y = s.y + 4.5 + 5 * s.size;
        s.label.scale.copy(s.labelBase).multiplyScalar(s.size > 1 ? 1 + (s.size - 1) * 0.35 : 1);
        this.makeRoom(w, sMax);
      }
      // (once the egg is stolen its nest stays the size it had got to)
      w.nest.visible = w.k > w.k0 + 0.04;
      w.nest.userData.floor.scale.set(w.k, 1, w.k);
      w.nest.userData.rim.scale.set(w.k, Math.sqrt(w.k), w.k);
    }
  }

  // Keep clear space round a growing egg: the other eggs of its stage and the guardian are pushed
  // straight out from it so they never overlap it (with a gap), and its nest grows to hold them.
  makeRoom(w, sMax) {
    const s = w.spot;
    const EGG_R = 1.95;                       // an egg's widest radius per unit of size
    const eggR = EGG_R * s.size;              // the growing egg now
    const push = (x, z, clear) => {
      let dx = x - s.x, dz = z - s.z;
      let d = Math.hypot(dx, dz);
      if (d < 0.01) { dx = 1; dz = 0; d = 1; }
      const r = Math.max(Math.hypot(x - s.x, z - s.z), clear);
      return { x: s.x + (dx / d) * r, z: s.z + (dz / d) * r, r };
    };
    let reach = 0, reachMax = 0;
    for (const o of w.others) {
      const oR = EGG_R * (o.size || 1);
      const p = push(o.x, o.z, eggR + oR + 2.5);           // an egg's width apart, plus a gap
      o.px = p.x; o.pz = p.z;
      if (o.egg) { o.egg.position.x = p.x; o.egg.position.z = p.z; }
      if (o.label) { o.label.position.x = p.x; o.label.position.z = p.z; }
      reach = Math.max(reach, p.r + oR + 3);
      reachMax = Math.max(reachMax, push(o.x, o.z, EGG_R * sMax + oR + 2.5).r + oR + 3);
    }
    if (w.guardian) {
      const body = 3.5 * (w.guardian.group.scale.x / 2.3);   // about half his width
      const p = push(w.gSpot0.x, w.gSpot0.z, eggR + body + 3);
      w.guardian.spot.x = p.x; w.guardian.spot.z = p.z;
      reach = Math.max(reach, p.r + body);
      reachMax = Math.max(reachMax, push(w.gSpot0.x, w.gSpot0.z, EGG_R * sMax + body + 3).r + body);
    }
    // the grown nest holds everything that was pushed out to its final place
    w.kMax = Math.max(w.k0, w.kMax, reachMax / 5.2);
  }

  clearSpot(s) {
    if (s.timer) { this.scene.remove(s.timer); s.timer = null; }   // (its picture is shared)
    if (s.next) this.moveSpot(s, s.next);
    if (s.egg) this.scene.remove(s.egg); // shared geometry / material: nothing to dispose
    if (s.label) { this.scene.remove(s.label); s.label.material.map?.dispose(); s.label.material.dispose(); }
    s.egg = s.label = s.tier = null;
    // a stolen egg's nest grows a new egg EGG_REFILL_SECONDS later (the countdown shows meanwhile)
    s.refillIn = EGG_REFILL_SECONDS;
    if (!s.badge) {
      s.badge = refillBadge();
      const k = s.nestSize || 1;
      s.badge.sprite.position.set(s.x, s.y + 6 + 3 * k, s.z);
      s.badge.sprite.scale.setScalar(7 + 2 * (k - 1));
      this.scene.add(s.badge.sprite);
    }
    s.badge.key = '';
  }

  // night: every egg in the alley shrinks away
  vanishEggs() {
    for (const s of this.eggSpots) if (s.egg) { s.vanish = 0.001; s.next = null; }
  }

  update(dt, time) {
    this.trackGrass?.update(time);
    for (const m of this.lobbyFx || []) {
      if (!m.avatar) { m.update(dt, time); continue; }
      // (the fighters and shopkeepers: the far ones move less often, the ones out of sight not at all)
      if (!m.root.visible) continue;
      const at = this.standOf(m), step = animStep(m, at.x, at.z, dt);
      if (step) m.update(step, time);
    }
    updateLuckyBoxGlow(time);
    for (const r of this.rings) {
      const k = 0.5 + 0.5 * Math.sin(time * 3 + r.phase);
      r.halo.material.opacity = 0.25 + 0.35 * k;
      r.ring.scale.setScalar(1 + 0.04 * k);
    }
    const night = this.nightMix || 0;
    for (const a of this.auras || []) if (a.group.visible) a.update(dt, time, night);
    for (const d of this.dusts || []) if (d.group.visible && d.enabled !== false) d.update(dt, time, night);
    for (const l of this.nightLetters || []) l.material.opacity = night;
    const shine = night * (0.78 + 0.1 * Math.sin(time * 2.2));
    if (this.nightGlow) { this.nightGlow.visible = night > 0.02; this.nightGlow.material.opacity = shine; }
    for (const s of this.spinners) {
      if (!s.obj.visible) continue;
      if (s.spin) s.obj.rotation.y += dt * s.spin;
      if (s.bob) s.obj.position.y = s.base + Math.sin(time * 2 + s.phase) * s.bob;
      s.obj.userData.update?.(time);
      if (s.obj.userData.rays) s.obj.userData.rays.rotation.z = Math.sin(time * 0.8) * 0.15;
    }
    // (little question marks floating round the blocks, a stage's at a time)
    this.marks ??= STAGE_STARTS.map((_, i) => new QuestionMarks(this.scene, this.eggSpots.filter((s) => s.stage === i + 1)));
    for (const m of this.marks) m.update(time, this.cullX ?? 0, this.cullZ ?? 0);
    this.moveBoxes();
    for (const s of this.eggSpots) {
      if (s.timer) s.timer.visible = s.label.visible && !s.vanish;
      if (s.dust) {
        // a lucky block's magic dust: only while the block is there and in sight
        const on = !!s.egg && s.egg.visible && !s.vanish;
        s.dust.group.visible = on;
        if (on) s.dust.update(dt, time, this.nightMix || 0);
      }
      if (!s.egg) {
        // an empty nest: count down to its new egg
        if (s.refillIn != null && this.pickTier) {
          s.refillIn -= dt;
          if (s.refillIn <= 0) { this.spawnOne(s); continue; }
          const b = s.badge;
          if (b) {
            const near = Math.hypot(s.x - (this.cullX ?? s.x), s.z - (this.cullZ ?? s.z)) < Math.min(this.eggDraw ?? Infinity, 420);
            b.sprite.visible = near;
            const key = Math.ceil(s.refillIn * 4);                       // (four times a second: a smooth ring)
            if (near && key !== b.key) { b.key = key; drawRefillBadge(b, s.refillIn, EGG_REFILL_SECONDS); }
            b.sprite.position.y = s.y + 6 + 3 * (s.nestSize || 1) + Math.sin(time * 2 + s.x) * 0.3;
          }
        }
        continue;
      }
      if (!s.egg.visible && !s.vanish && s.pop >= 1) continue; // far away: no need to animate it
      if (s.vanish) {
        s.vanish += dt * 2.2;
        const k = Math.max(0, 1 - s.vanish);
        s.egg.scale.setScalar(1.9 * s.size * (s.grow || 1) * k);
        s.egg.rotation.y += dt * 12;
        s.label.material.opacity = k;
        if (k <= 0) {
          // (a lucky block on the move pops up in its next place)
          if (s.next) { this.moveSpot(s, s.next); s.vanish = s.pop = 0; s.label.material.opacity = 1; } else this.clearSpot(s);
        }
        continue;
      }
      if (s.pop < 1) {
        s.pop = Math.min(1, s.pop + dt * 2.5);
        const k = s.pop;
        s.egg.scale.setScalar(1.9 * s.size * (s.grow || 1) * (1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2));
      } else s.egg.scale.setScalar(1.9 * s.size * (s.grow || 1)); // (the growing egg gets bigger all day)
      if (s.lift != null) continue;   // (a lucky block sits still on the floor)
      s.egg.rotation.y += dt * 0.6;
      s.egg.position.y = s.y + 1.1 + Math.sin(time * 2 + s.x) * 0.2;
    }
  }
}

export { EGG_TIERS };
