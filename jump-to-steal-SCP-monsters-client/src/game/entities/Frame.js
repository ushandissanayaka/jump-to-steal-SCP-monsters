// The player's frame (their plot), which grows into a tower of floors.
//
//   Every floor (the ground floor of the plain level-0 frame too) is laid out like the video: a
//             lavender deck with a red checkered carpet down the middle from the gate to the back,
//             and on each side of it a row of five slots: a dark frame round a glowing cyan glass pad
//             (where an egg / character stands) and, next to it on the carpet's side, a green
//             "Empty" plate (yellow with what the character earns once it is taken).
//   Level 0   aqua pillars round the deck carrying a beam frame over it.
//   Level 1-5 lime, ultraviolet, magma, glacier, galaxy: a border round the plot and eight tall
//             decorated pillars (three down each side and two either side of the gate) that carry a
//             floor more with every upgrade (2, 3, 4, 5 then 6 floors); level 5 puts a roof with a
//             spire on top. On every upgrade the new floor's slab drops out of the sky and lands on
//             the pillars with a thud (onLand).
//             Highlight lines run up those pillars in the level's glow colour, with a wave of light
//             climbing them (PillarLines.js); every level adds more of them.
//
// From the first upgrade on a great monster's face (MonsterFace.js) looks out from the front of the top
// floor, in the level's light colour: with every upgrade another one, a floor higher (it falls out of the sky
// with the new floor). It is one mesh of its own.
//
// Every upgrade also pushes the back of the plot (its back fence too) further out, for more room: a
// third row of stages comes with the first upgrade and a fourth with the third, on every floor.
// On an upgrade everything on the stages (eggs and characters) is laid out again in the order it was
// brought in: the first one on the first stage of the ground floor, and so on up the floors (onMove
// moves each one). A stolen egg is placed on a
// free stage (hold E), grows there while it hatches, and when it is ready (hold E again) its
// character steps out onto the stage: a plate in the frame's glow colour under their feet and a
// glowing halo over their head. Ladders join the floors, at the two back corners in turn (each one
// runs from a floor up to the next, through a hole in the floor above); W / S climb up and down,
// A / D move along it.
//
// The floors are tall enough for the biggest characters (stage 10's are about 30 high). Everything
// of the frame is two meshes (the solid parts and the glowing parts), rebuilt only on an upgrade.
//
// The plots stand in a row along the safe zone: the frame is built in the
// plot's own units (as if it faced north, its gate at local z -depth/2) inside a group turned to the
// plot's way (see plotToWorld in gameData.js). The spots (pads, waiting spots, ladders) keep world x / z
// for everything outside (and lx / lz, their local place); the physics rectangles are turned to world.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';
import { canvasTexture } from '../util/canvasText.js';
import { PLOT, formatNumber, plotToWorld, plotToLocal, plotRect } from '../../shared/gameData.js';
import { drawOutlinedText, FONT_TITLE } from '../util/canvasText.js';
import { pillarLines } from './PillarLines.js';
import { addFace, headMesh } from './MonsterFace.js';

export const FLOOR_H = 54;     // floor to floor: tall enough for a stage-10 character (~30) floating on their stage under its plate
export const FLOOR_CAP = 8;    // boxes / countries on one floor (its eight slots): when it is full the next floor is needed
export const PED_H = 3.2;      // the glass stages' height (the boxes and countries stand on top)
const W = PLOT.width;
const HEAD_PX = (level) => 2.4 + 0.15 * level;   // how big a 24th of the monster's face over the gate is (so: 60 to 75 wide)
export const BACK_STEP = 18;   // how much further back the plot reaches with every upgrade
// the most: right up to the hub's south wall and no further (the back fence, the railings and the
// level-5 roof's overhang, 3 past the fence, all stay inside the wall's inner face)
export const BACK_MAX = PLOT.backMax;

// main: the frame's colour (a little dark), trim: a lighter shade, glow: the highlight colour
// Every level has its own whole colour scheme, so an upgrade changes the look of the entire frame:
//   main: the pillars, railings, ladders and roof; trim: their bands, caps and rails; glow: the
//   glowing lines; deck / line / edge: the floors' top, its lines and the slab's sides; carpet: the
//   checkered carpet down the middle; base / rim: the stages' bases and the glow round them;
//   main2: the pillars' second colour; line2: the highlight lines down the middle of their faces
export const FRAME_LEVELS = [
  { name: 'Basic', floors: 1, price: 0, main: '#12a4b8', trim: '#8af0f4', glow: '#7af6ff',
    deck: '#cdeaf0', line: '#b0d8e2', edge: '#0a3040', carpet: ['#16b4cc', '#0e8aa6'], base: '#14a8c0', rim: '#a4f8ff' },
  { name: 'Lime', floors: 2, price: 3_000, main: '#6cc818', trim: '#f4ff8a', glow: '#c0ff2a', main2: '#1c7a36', line2: '#fff23a',
    deck: '#e4f4c4', line: '#cce4a0', edge: '#143a18', carpet: ['#ffe22a', '#f0bc14'], base: '#58b81a', rim: '#e4ff8a' },
  { name: 'Ultraviolet', floors: 3, price: 10_000, main: '#6a20e8', trim: '#ff8ae8', glow: '#dc5aff', main2: '#380c92', line2: '#ff5ad8',
    deck: '#e2d2fa', line: '#ccb4f0', edge: '#1c0640', carpet: ['#ff4ccc', '#cc22a4'], base: '#7a2cf5', rim: '#f0a8ff' },
  { name: 'Magma', floors: 4, price: 25_000, main: '#352b33', trim: '#ff8a1e', glow: '#ff5a14', main2: '#5c1c14', line2: '#ffc02a',
    deck: '#6a5c62', line: '#54484e', edge: '#160e12', carpet: ['#ff6a1a', '#c8360c'], base: '#e0400e', rim: '#ffc03a' },
  { name: 'Glacier', floors: 5, price: 75_000, main: '#dceefc', trim: '#5ac4ff', glow: '#4ad0ff', main2: '#7ab8f0', line2: '#1e8cff',
    deck: '#eef8ff', line: '#cfe6f8', edge: '#1c5ea8', carpet: ['#3aa8ff', '#1c7ce0'], base: '#4ab4ff', rim: '#c4f4ff' },
  { name: 'Galaxy', floors: 6, price: 250_000, main: '#1a2080', trim: '#ffe48a', glow: '#ffc82a', main2: '#2c1a8c', line2: '#ff5af0',
    deck: '#c8c6f4', line: '#aeaae6', edge: '#080a30', carpet: ['#8a2cf0', '#3a28c0'], base: '#2a30b8', rim: '#ffd85a' },
];

// the deck: the checkered carpet's width, and the slots either side of it with their plates
const AISLE = 16;              // the carpet's width (about the gate's)
const SLOT_X = 32;             // the slots' middles, either side of the carpet
const SLOT_ROWS = 4;           // four slots down each side, on every floor (eight in all)
const PLATE_DX = 10.5;         // the plate: this far from its slot's middle, towards the carpet
const PLATE_RIM = '#1f6a26';

// Every floor is built like the reference video: a deck with a dark edge, the checkered carpet down
// the middle and eight round white stages on coloured bases (four down each side). The first
// (Basic) frame is just that, low on the grass: no fence, no pillars. From the second frame on,
// floors stack up and up on pillars. Everything takes the level's own colours (FRAME_LEVELS), so
// every upgrade gives the whole frame a new look.
export const BASE_H = 0.8;            // the slab's height (low: you walk straight up onto it)
const STAGE_TOP = '#eef0f4';
const STAGE_RING = '#c8ccd6';

const shade = (hex, k) =>`#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;

export class Frame {
  // c: the plot's middle { x, z, ry } (see plotCenter)
  constructor(scene, physics, c) {
    this.scene = scene;
    this.physics = physics;
    this.c = { x: c.x, z: c.z, ry: c.ry || 0 };
    this.ry = this.c.ry;
    // everything is built in the plot's own units (cx, cz: its middle there) inside this turned group
    this.root = new THREE.Group();
    this.root.position.set(c.x, 0, c.z);
    this.root.rotation.y = this.ry;
    scene.add(this.root);
    this.cx = 0;
    this.cz = 0;
    this.level = 0;
    this.floors = [];      // floors[k] = six pads { x, y, z, floor, egg, hero, halo }
    this.ladders = [];
    this.halos = [];
    this.drop = null;      // the new floor falling into place: { group, t, from }
    this.onLand = null;    // called when it lands
    this.onMove = null;    // (item { egg, hero }, spot): an egg or character laid out on a new spot
    this.seqN = 0;         // the order things were brought in (each filled spot gets spot.seq)
    // the waiting spots: when every stage is full, eggs can still go down on the ground floor
    // between the stages; their characters wait there until an upgrade gives them a stage
    this.extras = [[-4, -30], [4, -30], [-4, -12], [4, -12], [-4, 6], [4, 6], [-4, 24], [4, 24], [0, 40]]   // (down the carpet)
      .map(([dx, dz]) => ({ ...this.w(dx, dz), lx: dx, lz: dz, y: 0, floor: 0, egg: null, hero: null, halo: null, extra: true }));
    this.haloMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    this.haloGeo = new THREE.TorusGeometry(2.2, 0.28, 6, 28);
    this.labelGeo = new THREE.PlaneGeometry(4.6, 10.4);   // the slots' plates ("Empty" / what it earns)
    this.labelGroups = [];
    this.labelT = 0;
    // the stages are solid (the same places on every floor)
    // (the stages are invisible spots now, so they have no collision)
    this.build();
  }

  // local -> world { x, z }; a local rectangle -> its world rectangle; world -> local
  w(lx, lz) { return plotToWorld(this.c, lx, lz); }
  rect(minX, maxX, minZ, maxZ) { return plotRect(this.c, minX, maxX, minZ, maxZ); }
  local(p) { return plotToLocal(this.c, p.x, p.z); }
  // the frame's middle in the world (it moves back as the frame grows), and a point just outside its gate
  get center() { return this.w(0, this.fz); }
  gatePoint(out = 6) { return this.w(0, this.fz - this.D / 2 - out); }

  // (a base skin gives the whole frame its colours: see BASE_SKINS in worldCatalog.js)
  // (the level's own colours still show on it, so an upgrade changes it too: the glowing lines, the
  // stages' rims, the pillars' second colour and lines)
  get def() {
    const lv = FRAME_LEVELS[this.level];
    return this.skin ? { ...lv, ...this.skin.look, ...(this.level ? { glow: lv.glow, rim: lv.rim } : null) } : lv;
  }
  // how far the plot reaches back now, its depth and the middle of it (the front stays put)
  get ext() { return Math.min(BACK_MAX, this.level * BACK_STEP); }
  get D() { return PLOT.depth + this.ext; }
  get fz() { return this.cz + this.ext / 2; }
  get next() { return FRAME_LEVELS[this.level + 1] || null; }
  get pads() { return this.floors.flat(); }
  get spots() { return [...this.pads, ...this.extras]; }
  get stagesFull() { return this.pads.every((p) => p.egg || p.hero); }

  // the slots of a floor: five down each side of the carpet, spread front to back (further apart
  // as the plot reaches further back); front row first, left then right
  padSpots() {
    const out = [];
    const z0 = this.fz - this.D / 2 + 14, z1 = this.fz + this.D / 2 - 14;
    for (let r = 0; r < SLOT_ROWS; r++) {
      const z = z0 + ((z1 - z0) * r) / (SLOT_ROWS - 1);
      for (const s of [-1, 1]) out.push([this.cx + s * SLOT_X, z]);
    }
    return out;
  }

  upgrade() {
    if (!this.next) return false;
    this.level++;
    this.build();
    return true;
  }

  build() {
    const def = this.def;
    const nFloors = def.floors;
    const D = this.D;
    const dropK = this.solid && nFloors > this.floors.length ? nFloors - 1 : -1;   // (not on the first build)
    // what is on the stages and the waiting spots now, in the order it was brought in
    const items = this.spots.filter((p) => p.egg || p.hero).sort((a, b) => (a.seq ?? Infinity) - (b.seq ?? Infinity))
      .map((p) => ({ egg: p.egg, hero: p.hero, seq: p.seq }));
    for (const p of this.spots) {
      if (p.halo) { this.scene.remove(p.halo); this.halos = this.halos.filter((h) => h !== p.halo); }
      p.egg = p.hero = p.halo = null; p.seq = undefined;
    }
    // every floor's stages (the same places on every floor), ground floor first
    const spotsXZ = this.padSpots();
    this.floors = [];
    for (let k = 0; k < nFloors; k++) {
      this.floors.push(spotsXZ.map(([lx, lz]) => ({ ...this.w(lx, lz), lx, lz, y: k * FLOOR_H + PED_H, floor: k, egg: null, hero: null, halo: null })));
    }
    // and back onto them in that order: the first on the first stage, ...; the rest wait on the ground
    // (eight to a floor first, floor by floor; anything over that after them)
    const capped = this.floors.flatMap((f) => f.slice(0, FLOOR_CAP));
    const order = [...capped, ...this.pads.filter((p) => !capped.includes(p)), ...this.extras];
    items.forEach((it, i) => {
      const to = order[i];
      if (!to) return;
      to.egg = it.egg; to.hero = it.hero; to.seq = it.seq;
      this.onMove?.(it, to);
    });
    // the ladders: floor k up to k+1, at the back corners in turn
    this.ladders = [];
    for (let k = 0; k < nFloors - 1; k++) {
      const side = k % 2 === 0 ? -1 : 1;
      const lx = this.cx + side * (W / 2 - 10), lz = this.fz + D / 2 - 3;
      // (world place, and the world ways of its local +z (into the ladder) and +x (along it): see Player.startClimb)
      this.ladders.push({ ...this.w(lx, lz), lx, lz, w: 6, bottom: k * FLOOR_H, top: (k + 1) * FLOOR_H,
        ry: this.ry, fx: Math.sin(this.ry), fz: Math.cos(this.ry), sx: Math.cos(this.ry), sz: -Math.sin(this.ry) });
    }
    // physics: the floors above the ground (with the ladder holes), and the rails over the gate
    this.physics.surfaces = this.physics.surfaces.filter((s) => s.frame !== this);
    this.physics.boxes = this.physics.boxes.filter((b) => b.frame !== this);
    for (let k = 1; k < nFloors; k++) {
      for (const r of this.floorRects(k)) this.physics.surfaces.push({ ...this.rect(r.minX, r.maxX, r.minZ, r.maxZ), height: k * FLOOR_H, ry: 0, frame: this });
      this.physics.boxes.push({ ...this.rect(this.cx - 10, this.cx + 10, this.fz - D / 2 - 1, this.fz - D / 2 + 1), top: Infinity, bottom: k * FLOOR_H - 2, frame: this });
    }
    this.physics.surfaces.push({ ...this.rect(this.cx - W / 2 + 1, this.cx + W / 2 - 1, this.fz - D / 2 + 1, this.fz + D / 2 - 1), height: BASE_H, ry: 0, frame: this });
    // the raised glass stages: you walk into them, and can jump up on top
    for (let k = 0; k < nFloors; k++) {
      const y0 = k * FLOOR_H;
      for (const [x, z] of spotsXZ) {
        const r = this.rect(x - 6.1, x + 6.1, z - 6.1, z + 6.1);
        this.physics.boxes.push({ ...r, top: y0 + PED_H, bottom: y0 - 1, frame: this });
        this.physics.surfaces.push({ ...r, height: y0 + PED_H, ry: 0, frame: this });
      }
    }
    // the meshes
    if (this.solid) { this.root.remove(this.solid, this.glow); this.solid.geometry.dispose(); this.glow.geometry.dispose(); this.glow.material.dispose(); }
    this.dropHead();
    this.endDrop();
    if (this.landed) { this.removeSlab(this.landed); this.landed = null; }   // (the last upgrade's slab: rebuilt below)
    const v = new Voxels(), g = new Voxels();
    const dv = new Voxels(), dg = new Voxels();             // (the floor that drops in)
    const look = def;   // (the whole structure is in the level's colours)
    this.buildStageDeck(v, g, 0, 0);
    this.dropLines();
    if (this.level > 0) this.buildPillars(v, g, look, nFloors);
    for (let k = 1; k < nFloors; k++) {
      if (k === dropK) { this.buildFloor(dv, dg, look, k, 0); this.buildStageDeck(dv, dg, k, 0); }
      else { this.buildFloor(v, g, look, k); this.buildStageDeck(v, g, k, k * FLOOR_H); }
    }
    this.buildLabels(dropK);
    for (const l of this.ladders) this.buildLadder(v, g, look, l);
    if (this.level >= 5) this.buildRoof(v, g, look, nFloors);
    this.solid = v.mesh();
    this.glow = new THREE.Mesh(g.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true }));
    this.root.add(this.solid, this.glow);
    this.haloMat.color.set(def.glow);
    if (nFloors > 1 && dropK < 0) this.root.add((this.head = this.buildHead(look, (nFloors - 1) * FLOOR_H)));
    if (dropK > 0) {
      // the new slab, built round y 0, starts high above its place and falls onto the pillars
      const group = new THREE.Group();
      group.add(dv.mesh(), new THREE.Mesh(dg.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true })), this.buildHead(look, 0));   // (the monster's face comes down with it)
      const at = dropK * FLOOR_H, from = 140;
      group.position.y = at + from;
      this.root.add(group);
      this.drop = { group, t: 0, at, from, landed: false };
    }
  }

  // the dropping floor: falls (faster and faster), lands with a little bounce
  updateDrop(dt) {
    const d = this.drop;
    if (!d) return;
    d.t += dt;
    const fall = 0.9;                                     // seconds to land
    if (d.t < fall) {
      const k = d.t / fall;
      d.group.position.y = d.at + d.from * (1 - k * k);
    } else {
      if (!d.landed) { d.landed = true; this.onLand?.(); this.showLabels(); }
      const b = d.t - fall;                                 // a small bounce, then still
      d.group.position.y = d.at + Math.max(0, Math.sin(b * 12) * 2.2 * Math.exp(-b * 6));
      if (b > 0.8) this.endDrop(true);
    }
  }

  // the drop is over: the slab joins the frame's meshes (keep: leave it where it is)
  // (keep: it has landed: it stays where it is, as part of the frame, until the frame is rebuilt; the
  // rebuilt meshes have that floor in them, so the landed slab is cleared then; it would otherwise
  // stay on in the old level's colours)
  endDrop(keep = false) {
    const d = this.drop;
    if (!d) return;
    this.drop = null;
    this.showLabels();
    if (keep) { d.group.position.y = d.at; this.landed = d.group; return; }
    this.removeSlab(d.group);
  }

  removeSlab(group) {
    this.root.remove(group);
    // (only the glow has its own material: the solid part shares the voxel material)
    for (const m of group.children) { m.geometry.dispose(); if (m.material?.isMeshBasicMaterial) m.material.dispose(); }
  }

  // a floor's slab, as rectangles round the hole of the ladder coming up into it
  floorRects(k) {
    const D = this.D;
    const x0 = this.cx - W / 2, x1 = this.cx + W / 2, z0 = this.fz - D / 2, z1 = this.fz + D / 2;
    const l = this.ladders[k - 1];
    const hx0 = l.lx - 4.5, hx1 = l.lx + 4.5, hz0 = l.lz - 4;
    return [
      { minX: x0, maxX: x1, minZ: z0, maxZ: hz0 },
      { minX: x0, maxX: hx0, minZ: hz0, maxZ: z1 },
      { minX: hx1, maxX: x1, minZ: hz0, maxZ: z1 },
    ];
  }

  // a floor's deck (like the video): an ash-grey top with a black edge and faint tile lines, the red
  // checkered carpet down the middle, and eight round stages: a dark foot, a red base with a glowing
  // rim, a grey ring and a white top; and the plate beside each one. k 0: the ground floor, a low
  // slab on the grass; above it the deck lies on the floor's slab (y: the floor's top as built)
  buildStageDeck(v, g, k, y) {
    const { cx } = this, cz = this.fz, D = this.D;
    const def = this.def;
    const ASH = def.deck, ASH_LINE = def.line, BASE_EDGE = def.edge, CARPET = def.carpet, STAGE_RED = def.base;
    const top = k === 0 ? BASE_H : y;
    const hole = k > 0 ? this.ladders[k - 1] : null;
    if (k === 0) {
      v.box(cx, 0, cz, W, BASE_H, D, BASE_EDGE);                        // the black edge (the slab's sides)
      v.box(cx, BASE_H - 0.02, cz, W - 2.4, 0.06, D - 2.4, ASH);        // the ash-grey top
    } else {
      for (const r of this.floorRects(k)) v.box((r.minX + r.maxX) / 2, y - 0.02, (r.minZ + r.maxZ) / 2, r.maxX - r.minX - 2.4, 0.06, r.maxZ - r.minZ - 2.4, ASH);
      for (const [x, z, w, d] of [[cx, cz - D / 2 + 0.6, W, 1.2], [cx - W / 2 + 0.6, cz, 1.2, D], [cx + W / 2 - 0.6, cz, 1.2, D]]) v.box(x, y - 0.02, z, w, 0.08, d, BASE_EDGE);
      if (!hole) v.box(cx, y - 0.02, cz + D / 2 - 0.6, W, 0.08, 1.2, BASE_EDGE);
    }
    for (let x = cx - W / 2 + 6; x < cx + W / 2 - 3; x += 6) {
      if (Math.abs(x - cx) < AISLE / 2 + 1) continue;
      if (hole && Math.abs(x - hole.lx) < 6) v.box(x, top + 0.04, cz - 5, 0.25, 0.02, D - 14, ASH_LINE);
      else v.box(x, top + 0.04, cz, 0.25, 0.02, D - 4, ASH_LINE);
    }
    for (let z = cz - D / 2 + 6; z < cz + D / 2 - 3; z += 6) {
      if (hole && z > hole.lz - 5) continue;
      for (const sd of [-1, 1]) v.box(cx + sd * (W / 4 + AISLE / 4), top + 0.04, z, W / 2 - AISLE / 2 - 4, 0.02, 0.25, ASH_LINE);
    }
    // the carpet, with a black line down each side
    const zf = cz - D / 2 + 1.2, zb = cz + D / 2 - 1.2, sq = 4;
    v.box(cx, top, (zf + zb) / 2, AISLE, 0.12, zb - zf, CARPET[0]);
    for (let i = 0; zf + i * sq < zb; i++) {
      const z0 = zf + i * sq, len = Math.min(sq, zb - z0);
      for (let j = 0; j < AISLE / sq; j++) if ((i + j) % 2) v.box(cx - AISLE / 2 + j * sq + sq / 2, top + 0.12, z0 + len / 2, sq, 0.02, len, CARPET[1]);
    }
    for (const sd of [-1, 1]) v.box(cx + sd * (AISLE / 2 + 0.3), top, (zf + zb) / 2, 0.6, 0.18, zb - zf, BASE_EDGE);
    // the round stages: twelve thin strips across the middle, turned 15° apart, make a smooth 24-sided disc
    const SEGS = 12, SEG_W = Math.tan(Math.PI / (2 * SEGS));
    const round = (vv, x, y, z, r, h, color) => {
      for (let i = 0; i < SEGS; i++) vv.box(x, y, z, r * 2, h, r * 2 * SEG_W, color, { ry: (i / SEGS) * Math.PI, plain: true });
    };
    for (const [px, pz] of this.padSpots()) {
      const sd = Math.sign(px - cx);
      const st = y + PED_H;                                             // (the stage's top: where things stand)
      round(v, px, top, pz, 6.4, 0.5, BASE_EDGE);                       // a dark foot
      round(v, px, top + 0.5, pz, 6.0, st - top - 1.0, STAGE_RED);      // the red base
      round(v, px, st - 0.5, pz, 6.2, 0.35, STAGE_RING);                // a grey ring
      round(v, px, st - 0.15, pz, 5.5, 0.15, STAGE_TOP);                // the white top
      for (let i = 0; i < 16; i++) {                                    // a glowing rim round the red base
        const a = (i / 16) * Math.PI * 2;
        g.box(px + Math.cos(a) * 6.02, top + 1.0, pz + Math.sin(a) * 6.02, 2.4, 0.25, 0.2, def.rim, { ry: -a + Math.PI / 2 });
      }
      v.box(px - sd * PLATE_DX, top, pz, 5.4, 0.3, 11, PLATE_RIM);      // the plate beside it
    }
  }

  // the plates' text ("Empty", or what the character on the slot earns): a small texture each, in
  // a group per floor (hidden while that floor is still dropping in)
  buildLabels(dropK) {
    this.disposeLabels();
    this.labelGroups = this.floors.map((f, k) => {
      const grp = new THREE.Group();
      grp.visible = k !== dropK;
      const top = k === 0 ? BASE_H : k * FLOOR_H;
      for (const pad of f) {
        const canvas = document.createElement('canvas');
        canvas.width = 96; canvas.height = 216;
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        const m = new THREE.Mesh(this.labelGeo, new THREE.MeshBasicMaterial({ map: tex }));
        m.rotation.x = -Math.PI / 2;
        m.position.set(pad.lx - Math.sign(pad.lx - this.cx) * PLATE_DX, top + 0.32, pad.lz);
        grp.add(m);
        pad.label = { canvas, tex, key: null };
        this.drawLabel(pad);
      }
      this.root.add(grp);
      return grp;
    });
  }

  // the frame is going away (another player left): its plates too
  disposeLabels() {
    for (const grp of this.labelGroups) {
      this.root.remove(grp);
      for (const m of grp.children) { m.material.map.dispose(); m.material.dispose(); }
    }
    this.labelGroups = [];
  }

  // (the floor has landed: its plates show)
  showLabels() { for (const grp of this.labelGroups) grp.visible = true; }

  // a slot's plate: green "Empty", orange "Egg" while one grows there, yellow with what the
  // character on it earns (redrawn only when that changes)
  drawLabel(pad) {
    const L = pad.label;
    if (!L) return;
    // (another player's plot marks its slots with pad.shown: { rate } or 'egg')
    const hero = pad.hero || (pad.shown && pad.shown !== 'egg' ? pad.shown : null);
    const egg = pad.egg || pad.shown === 'egg';
    const rate = hero?.rate;
    const key = hero ? `h${rate || 0}` : egg ? 'egg' : 'empty';
    if (key === L.key) return;
    L.key = key;
    const [bg, text, size, stroke] = hero ? ['#ffd23a', rate ? `$${formatNumber(rate)}/s` : 'Taken', 30, '#6a4a00']
      : egg ? ['#ff9a3a', 'Egg', 46, '#7a3a00'] : ['#3ee04a', 'Empty', 46, '#14501a'];
    const g = L.canvas.getContext('2d'), w = L.canvas.width, h = L.canvas.height;
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.28)';
    g.fillRect(0, 0, w, 10);
    g.save();
    g.translate(w / 2, h / 2);
    g.rotate(-Math.PI / 2);
    drawOutlinedText(g, text, 0, 2, { size, font: FONT_TITLE, weight: 400, fill: '#ffffff', stroke, strokeWidth: 7, glow: false });
    g.restore();
    L.tex.needsUpdate = true;
  }

  // the six main pillars: a stepped plinth, a shaft with trim bands and glowing corner lines, a
  // capital at every floor, and a glowing cap on top
  // three down each side, and two either side of the gate: [x, z, the way out of the plot]
  pillarSpots() {
    const D = this.D, spots = [];
    for (const sx of [-1, 1]) {
      for (const dz of [-D / 2 + 3, 0, D / 2 - 3]) spots.push([this.cx + sx * (W / 2 - 3), this.fz + dz, sx, 0]);
      spots.push([this.cx + sx * (PLOT.gate / 2 + 4), this.fz - D / 2 + 3, 0, -1]);
    }
    return spots;
  }

  pillarTop(nFloors) { return this.level >= 5 ? nFloors * FLOOR_H : (nFloors - 1) * FLOOR_H + 14; }

  dropLines() {
    if (!this.lines) return;
    this.root.remove(this.lines);
    for (const m of this.lines.children) m.geometry.dispose();
    this.lines = null;
  }

  // the pillars, with highlight lines: down the four corners on every level, one down the middle of each
  // face too (two from level 4), rings round the shaft from level 2, arrows pointing up from level 3 and
  // a glowing crown on top at level 4 (level 5 has its roof there)
  buildPillars(v, g, def, nFloors) {
    const L = this.level, top = this.pillarTop(nFloors), n = new Voxels(), a = new Voxels();
    const line = (x, y, z, w, h, d, c, o) => {
      n.box(x, y, z, w, h, d, c, o);
      a.box(x, y - 0.35, z, w + 0.9, h + 0.7, d + 0.9, c, o);
    };
    const FACES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    // (the shaft between the plinth, the capitals and the top, a floor at a time: the lines stop at them)
    const runs = [];
    for (let k = 0; k < nFloors - 1; k++) runs.push([k ? k * FLOOR_H + 0.2 : 2.8, (k + 1) * FLOOR_H - 3.8]);
    runs.push([(nFloors - 1) * FLOOR_H + 0.2, top - 0.2]);
    for (const [x, z] of this.pillarSpots()) {
      v.box(x, 0, z, 7.4, 1.6, 7.4, shade(def.main, 0.6)).box(x, 1.6, z, 6.4, 1.2, 6.4, def.trim);
      line(x, 1.45, z, 7.5, 0.3, 7.5, def.glow);                          // (round the foot)
      v.box(x, 2.8, z, 5, top - 2.8, 5, def.main);
      for (const [y0, y1] of runs) {
        const h = y1 - y0, m = y0 + h / 2;
        for (const [fx, fz] of FACES) {                                   // a sunk panel in the second colour on each face
          v.box(x + fx * 2.5, y0 + 1.6, z + fz * 2.5, fx ? 0.24 : 3.4, h - 3.2, fz ? 0.24 : 3.4, def.main2);
          for (const o of L >= 4 ? [-0.85, 0.85] : [0]) line(x + fx * 2.6 + fz * o, y0 + 2.6, z + fz * 2.6 + fx * o, fx ? 0.24 : 0.5, h - 5.2, fz ? 0.24 : 0.5, def.line2);
          if (L >= 3) for (const q of [0.35, 0.65]) for (const s of [-1, 1]) {   // an arrow: two short bars
            const o = s * 0.85;
            n.box(x + fx * 2.72 + (fz ? o : 0), y0 + h * q, z + fz * 2.72 + (fx ? o : 0), fx ? 0.24 : 2.3, 0.55, fz ? 0.24 : 2.3, def.glow, fx ? { rx: s * 0.7 } : { rz: -s * 0.7 });
          }
        }
        for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) line(x + ox * 2.5, y0, z + oz * 2.5, 0.55, h, 0.55, def.glow);
        if (L >= 2) for (const y of [y0 + 1, y1 - 1.6]) line(x, y, z, 5.7, 0.45, 5.7, def.glow);
        if (L >= 2 && h > 20 && L < 3) line(x, m, z, 5.7, 0.45, 5.7, def.glow);
      }
      for (let k = 1; k < nFloors; k++) {                              // the capitals under each floor
        v.box(x, k * FLOOR_H - 3.4, z, 6.8, 2.2, 6.8, def.trim);
        line(x, k * FLOOR_H - 3.7, z, 7.0, 0.35, 7.0, def.glow);
      }
      v.box(x, top, z, 6.6, 1.4, 6.6, def.trim);
      line(x, top + 0.5, z, 6.8, 0.4, 6.8, def.glow);
      if (L < 5) {                                                     // a stepped cap with a glowing tip
        v.box(x, top + 1.4, z, 4.6, 1.2, 4.6, def.main).box(x, top + 2.6, z, 3, 0.8, 3, def.trim);
        line(x, top + 3.4, z, 1.6, 1.6 + 0.5 * L, 1.6, def.line2, { ry: Math.PI / 4 });
        if (L >= 4) for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) line(x + ox * 2.7, top + 1.4, z + oz * 2.7, 0.6, 3.2, 0.6, def.glow);
      }
      // (no collision: players walk through the frame's pillars)
    }
    this.lines = pillarLines(n, a);
    this.root.add(this.lines);
  }

  // a floor: the slab (round its ladder hole) with an inlaid border, glowing edges, and a railing
  // (y: where its top is built; 0 for the floor that drops in, which is moved into place)
  buildFloor(v, g, def, k, y = k * FLOOR_H) {
    for (const r of this.floorRects(k)) {
      const cx = (r.minX + r.maxX) / 2, cz = (r.minZ + r.maxZ) / 2, w = r.maxX - r.minX, d = r.maxZ - r.minZ;
      v.box(cx, y - 1.4, cz, w, 1.4, d, def.edge);
    }
    // the inlaid border and the glowing edge under the slab
    const { cx } = this, cz = this.fz, D = this.D;
    for (const [x, z, w, d] of [[cx, cz - D / 2 + 2, W - 4, 0.8], [cx - W / 2 + 2, cz, 0.8, D - 4], [cx + W / 2 - 2, cz, 0.8, D - 4]]) v.box(x, y, z, w, 0.06, d, def.trim);
    for (const [x, z, w, d] of [[cx, cz - D / 2, W, 0.3], [cx, cz + D / 2, W, 0.3], [cx - W / 2, cz, 0.3, D], [cx + W / 2, cz, 0.3, D]]) g.box(x, y - 1.0, z, w, 0.3, d, def.glow);
    // the railing: posts and a top rail, a glow line on the rail
    const rail = (x0, z0, x1, z1) => {
      const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(z1 - z0, x1 - x0);
      const n = Math.ceil(len / 8);
      for (let i = 0; i <= n; i++) v.box(x0 + ((x1 - x0) * i) / n, y, z0 + ((z1 - z0) * i) / n, 0.7, 3.6, 0.7, def.main);
      v.box((x0 + x1) / 2, y + 3.6, (z0 + z1) / 2, len, 0.5, 0.8, def.trim, { ry: -ry });
      g.box((x0 + x1) / 2, y + 4.1, (z0 + z1) / 2, len, 0.12, 0.3, def.glow, { ry: -ry });
    };
    const x0 = cx - W / 2 + 0.6, x1 = cx + W / 2 - 0.6, z0 = cz - D / 2 + 0.6, z1 = cz + D / 2 - 0.6;
    rail(x0, z0, cx - 10, z0); rail(cx + 10, z0, x1, z0); // (gap over the gate is closed by the physics rail)
    v.box(cx, y + 3.6, z0, 20, 0.5, 0.8, def.trim);
    rail(x0, z0, x0, z1); rail(x1, z0, x1, z1); rail(x0, z1, x1, z1);
  }

  // the monster's face in front of the top floor (y: that floor's top as built), looking out over the gate
  // and, the same, in at the floor
  buildHead(def, y) {
    const g = new Voxels();
    const z = this.fz - this.D / 2 - (this.level >= 5 ? 5 : 0.8),   // (level 5: in front of the roof's edge)
      look = { size: HEAD_PX(this.level), light: def.glow, horn: def.line2 || def.trim, edge: def.edge };
    addFace(g, this.level + 1, { ...look, at: [this.cx, y - 2, z], out: [0, 0, -1], deep: 0.8 });
    addFace(g, this.level + 1, { ...look, at: [this.cx, y - 2, z], out: [0, 0, 1], deep: 0.4, lite: true });
    return headMesh(g);
  }
  dropHead() {
    if (!this.head) return;
    this.root.remove(this.head);
    this.head.geometry.dispose();
    this.head = null;
  }

  // a ladder against the back, up through the hole in the floor above
  buildLadder(v, g, def, lw) {
    const l = { ...lw, x: lw.lx, z: lw.lz };   // (built in the plot's units)
    const h = l.top - l.bottom + 4;
    for (const s of [-1, 1]) {
      v.box(l.x + s * l.w / 2, l.bottom, l.z, 0.6, h, 0.6, def.main);
      g.box(l.x + s * l.w / 2, l.bottom, l.z - 0.32, 0.14, h, 0.06, def.glow);
    }
    for (let y = l.bottom + 1.5; y < l.top + 3; y += 2.2) v.box(l.x, y, l.z, l.w, 0.35, 0.45, def.trim);
    // a frame round the hole in the floor above
    for (const [x, z, w, d] of [[l.x, l.z - 4, 9, 0.6], [l.x - 4.5, l.z, 0.6, 8], [l.x + 4.5, l.z, 0.6, 8]]) g.box(x, l.top + 0.02, z, w, 0.06, d, def.glow);
  }

  // level 5: a roof over the top floor, stepped up to a spire with a glowing gem
  buildRoof(v, g, def, nFloors) {
    const y = nFloors * FLOOR_H, { cx } = this, cz = this.fz, D = this.D;
    v.box(cx, y, cz, W + 6, 2, D + 6, def.main);
    g.box(cx, y - 0.4, cz, W + 6.4, 0.4, D + 6.4, def.glow);
    let yy = y + 2;
    for (const [w, d, h, col] of [[W - 4, D - 4, 6, def.trim], [W - 22, D - 22, 6, def.main], [W - 40, D - 40, 6, def.trim], [W - 56, D - 56, 5, def.main]]) {
      v.box(cx, yy, cz, w, h, d, col);
      g.box(cx, yy + h, cz, w + 0.4, 0.3, d + 0.4, def.glow);
      yy += h;
    }
    v.box(cx, yy, cz, 3, 14, 3, def.trim);
    g.box(cx, yy + 14, cz, 4, 4, 4, def.glow, { ry: Math.PI / 4, rx: 0.6 });
  }

  // --------------------------------------------------------------- things on the stages
  // a free stage near p on the same floor (dist: how near)
  // where a carried egg can go near p: a free stage, or (only when every stage is full) a free
  // waiting spot on the ground floor
  placeSpotNear(p) {
    const pad = this.freePadNear(p);
    if (pad || !this.stagesFull || p.y > 3) return pad;
    let best = null, bd = 9;
    for (const s of this.extras) {
      if (s.egg || s.hero) continue;
      const d = Math.hypot(p.x - s.x, p.z - s.z);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }

  // how high the snow is kept out: the top floor (or the roof over it); nothing with one open floor
  get coveredTo() {
    const n = this.floors.length;
    return this.level >= 5 ? this.pillarTop(n) : n > 1 ? (n - 1) * FLOOR_H : -1e6;
  }

  // is p inside this frame (any floor)?
  inFrame(p) {
    const q = this.local(p);
    return Math.abs(q.x - this.cx) < W / 2 && Math.abs(q.z - this.fz) < this.D / 2;
  }

  // a free spot for a carried egg anywhere on the floor p stands on, picked at random (the ground
  // floor's waiting spots too, once every stage is full), or null
  // (eight to a floor: once a floor has eight eggs / characters, the next one goes on another floor)
  randomFreeSpot(p) {
    const k = this.floorOf(p);
    if (Math.abs(p.y - k * FLOOR_H) > 4 || !this.floorHasRoom(k)) return null;
    const free = this.floors[k].filter((s) => !s.egg && !s.hero);
    return free.length ? free[Math.floor(Math.random() * free.length)] : null;
  }

  // the floor p is on (or nearest to)
  floorOf(p) { return Math.max(0, Math.min(this.floors.length - 1, Math.round(p.y / FLOOR_H))); }
  floorCount(k) { return (this.floors[k] || []).filter((s) => s.egg || s.hero).length; }
  floorHasRoom(k) { return k >= 0 && k < this.floors.length && this.floorCount(k) < FLOOR_CAP; }
  // the nearest floor to floor k that still has room (above first), or -1 when the frame is full
  roomFloor(k) {
    for (let d = 1; d < this.floors.length; d++) {
      if (this.floorHasRoom(k + d)) return k + d;
      if (this.floorHasRoom(k - d)) return k - d;
    }
    return this.floorHasRoom(k) ? k : -1;
  }
  // every free spot, eight to a floor (for eggs bought in the shop)
  freeSpotsCapped() {
    const out = [];
    this.floors.forEach((f, k) => {
      let room = FLOOR_CAP - this.floorCount(k);
      for (const s of f) if (room > 0 && !s.egg && !s.hero) { out.push(s); room--; }
    });
    return out;
  }
  // where to go from floor k to get to floor m: the ladder up (its foot) or down (its top), or null
  wayToFloor(k, m) {
    if (m > k) { const l = this.ladders[k]; return l ? { ...this.w(l.lx, l.lz - 2.5), up: true } : null; }
    if (m < k) { const l = this.ladders[k - 1]; return l ? { ...this.w(l.lx, l.lz - 6), up: false } : null; }
    return null;
  }

  // After an upgrade: the characters waiting on the ground floor step up onto the free stages
  // (lowest floor first). move(hero, pad) puts a character on its new stage.
  seatWaiting(move) {
    let moved = 0;
    for (const s of this.extras) {
      if (!s.hero) continue;
      const pad = this.pads.find((p) => !p.egg && !p.hero);
      if (!pad) break;
      if (s.halo) { this.scene.remove(s.halo); this.halos = this.halos.filter((h) => h !== s.halo); s.halo = null; }
      pad.hero = s.hero;
      s.hero = null;
      move(pad.hero, pad);
      moved++;
    }
    return moved;
  }

  freePadNear(p, dist = 9) {
    let best = null, bd = dist;
    for (const pad of this.pads) {
      if (pad.egg || pad.hero || Math.abs(p.y - (pad.y - PED_H)) > 4) continue;
      const d = Math.hypot(p.x - pad.x, p.z - pad.z);
      if (d < bd) { bd = d; best = pad; }
    }
    return best;
  }

  // the glowing halo over a character's head (height: how tall they are)
  addHalo(pad, height) {
    const m = new THREE.Mesh(this.haloGeo, this.haloMat);
    m.rotation.x = Math.PI / 2;
    m.position.set(pad.x, pad.y + height + 2.2, pad.z);
    m.scale.setScalar(Math.max(1, height / 14));
    this.scene.add(m);
    pad.halo = m;
    this.halos.push(m);
  }

  // the ladder the player could get on at p: { ladder, at: 'bottom' | 'top' }
  ladderAt(p) {
    const q = this.local(p);
    for (const l of this.ladders) {
      if (Math.abs(p.y - l.bottom) < 1.5 && Math.hypot(q.x - l.lx, q.z - (l.lz - 2.5)) < 4.5) return { ladder: l, at: 'bottom' };
      if (Math.abs(p.y - l.top) < 1.5 && Math.hypot(q.x - l.lx, q.z - (l.lz - 6)) < 5) return { ladder: l, at: 'top' };
    }
    return null;
  }

  // the frame goes away (another player left, or an empty plot is taken): its meshes, plates, halos
  // and colliders
  dispose() {
    this.endDrop();
    if (this.landed) { this.removeSlab(this.landed); this.landed = null; }
    if (this.solid) { this.root.remove(this.solid, this.glow); this.solid.geometry.dispose(); this.glow.geometry.dispose(); this.glow.material.dispose(); }
    this.dropLines();
    this.dropHead();
    for (const h of this.halos) this.scene.remove(h);
    this.halos = [];
    this.disposeLabels();
    this.scene.remove(this.root);
    this.physics.surfaces = this.physics.surfaces.filter((x) => x.frame !== this);
    this.physics.boxes = this.physics.boxes.filter((x) => x.frame !== this);
  }

  update(dt, time) {
    for (const h of this.halos) h.rotation.z = time * 1.2;
    this.labelT += dt;
    if (this.labelT > 0.3) { this.labelT = 0; for (const p of this.pads) this.drawLabel(p); }
    this.updateDrop(dt);
    // a spot just filled (an egg put down) gets the next number: the order things were brought in
    for (const p of this.pads) if ((p.egg || p.hero) && p.seq === undefined) p.seq = ++this.seqN;
    for (const p of this.extras) if ((p.egg || p.hero) && p.seq === undefined) p.seq = ++this.seqN;
    for (const p of this.pads) if (!p.egg && !p.hero) p.seq = undefined;
    for (const p of this.extras) if (!p.egg && !p.hero) p.seq = undefined;
  }
}

// ---------------------------------------------------------------- the sea of clouds
// High up the frame the ground disappears under a sea of clouds, with big clouds drifting out to the
// horizon. It fades in as the player climbs (k: 0 on the ground, 1 high up).
function cloudTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  let s = 9;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 46; i++) {
    const x = rnd() * 256, y = rnd() * 256, r = 26 + rnd() * 44;
    for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.9)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.beginPath(); g.arc(x + ox, y + oy, r, 0, Math.PI * 2); g.fill();
    }
  }
  const t = canvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function puffTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  for (const [x, y, r] of [[64, 74, 44], [38, 70, 30], [92, 68, 32], [58, 48, 32], [80, 50, 26]]) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.6, 'rgba(255,255,255,0.8)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  return canvasTexture(c);
}

export class CloudSea {
  constructor(scene, c) {
    this.group = new THREE.Group();
    this.group.position.set(c.x, 0, c.z);
    this.group.visible = false;
    scene.add(this.group);
    const tex = cloudTexture();
    tex.repeat.set(14, 14);
    this.planeMat = new THREE.MeshBasicMaterial({ map: tex, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, fog: false });
    // two layers a little apart, so it looks thick
    for (const [y, r] of [[16, 0], [22, 0.7]]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), this.planeMat);
      p.rotation.set(-Math.PI / 2, 0, r);
      p.position.y = y;
      this.group.add(p);
    }
    // a solid white floor under it, so nothing of the ground shows through the gaps
    this.baseMat = new THREE.MeshBasicMaterial({ color: '#eef4ff', transparent: true, opacity: 0, depthWrite: false, fog: false });
    const base = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), this.baseMat);
    base.rotation.x = -Math.PI / 2;
    base.position.y = 12;
    this.group.add(base);
    // big clouds out to the horizon
    this.puffMat = new THREE.SpriteMaterial({ map: puffTexture(), transparent: true, opacity: 0, depthWrite: false, fog: false });
    let s = 21;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    this.puffs = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + rnd() * 0.3, r = 260 + rnd() * 700;
      const p = new THREE.Sprite(this.puffMat);
      const sz = 120 + rnd() * 160;
      p.scale.set(sz, sz * 0.55, 1);
      p.position.set(Math.cos(a) * r, 30 + rnd() * 90, Math.sin(a) * r);
      p.userData = { a, r, sp: 0.004 + rnd() * 0.006 };
      this.group.add(p);
      this.puffs.push(p);
    }
    this.k = 0;
  }

  // y: how high the player is
  update(dt, y) {
    const t = Math.min(1, Math.max(0, (y - 50) / 60));
    this.k = t * t * (3 - 2 * t);
    this.group.visible = this.k > 0.01;
    if (!this.group.visible) return;
    this.planeMat.opacity = 0.95 * this.k;
    this.baseMat.opacity = this.k;
    this.puffMat.opacity = this.k;
    // (the clouds stay still)
  }
}
