// The jump trampoline (like the video), in front of every owned pen, left of the gate beside the
// Upgrade Jump board. It is there as soon as the player has a pen: no need to buy it.
//
//   A dark octagonal mat with a glowing pattern on a rim of blocks, standing on short legs, with a
//   glowing ring round it on the ground and "+N Jump" floating over it.
//
// It can be upgraded 5 times (levels 1 to 6). Every level has its own colours (THEMES: Aqua,
// Lime, Ultraviolet, Magma, Glacier, Galaxy: the frame's and the treadmill's too), and the higher the level the more it shines:
//   - the rim, legs and mat pattern glow brighter (emissive),
//   - more glowing rings round it on the ground (one more at levels 3 and 5), turning,
//   - from level 2 a column of light rises off the mat, taller every level,
//   - from level 3 gems spin on its corners,
//   - sparkles float up round it, more of them every level,
//   - Galaxy (6) drifts through its colours, blue to pink.
// An upgrade rebuilds it in the next look with magic (rising glowing frames, light shooting up and
// a burst of dust in the new colours) and a pop.
//
// Stepping onto the mat bounces the player up, higher at every level, again and again while they
// stay on it, and every bounce adds to their Jump (how high they jump everywhere else).

import * as THREE from 'three';
import { makeBillboard, FONT_TITLE } from '../util/canvasText.js';
import { glowTexture } from '../util/textures.js';
import { flatten } from '../util/flatten.js';
import { Solid, roundedBox } from '../util/solid.js';
import { mergeSame } from '../util/mergeSame.js';
import { UpgradeMagic } from './Treadmill.js';

export const TRAMP_R = 13.5;       // the mat's radius (big: a wide mat from the start)
export const TRAMP_TOP = 1.8;      // the mat's height (low enough to walk straight onto)
export const TRAMP_MAX = 6;         // level 1 + 5 upgrades

// rim: the rim blocks in turn, mat / pattern: the mat and the glowing lines on it, ring: the glow on
// the ground, leg: the legs, spark: the sparkles
const THEMES = [
  { name: 'Aqua', rim: ['#12b4c8', '#ffffff', '#0e7ea8'], mat: '#06202c', pattern: '#3ff4ff', ring: '#3ff4ff', leg: '#e8fbff', spark: '#c8fcff' },
  { name: 'Lime', rim: ['#7cd41a', '#fff23a', '#1f8a3a'], mat: '#0a2010', pattern: '#c4ff3a', ring: '#a4ff2a', leg: '#fff23a', spark: '#f0ffb0' },
  { name: 'Ultraviolet', rim: ['#7426f2', '#ff5ad8', '#4a12b8'], mat: '#160632', pattern: '#e06aff', ring: '#c03aff', leg: '#ff8ae6', spark: '#f6c8ff' },
  { name: 'Magma', rim: ['#3a3038', '#ff6a1a', '#ffb02a'], mat: '#160c0c', pattern: '#ff7a1e', ring: '#ff5a14', leg: '#ffb02a', spark: '#ffd49a' },
  { name: 'Glacier', rim: ['#eaf6ff', '#5ac8ff', '#2a86e8'], mat: '#0c2a50', pattern: '#9aeaff', ring: '#6ad8ff', leg: '#ffffff', spark: '#ffffff' },
  { name: 'Galaxy', rim: ['#1c2288', '#ff5af0', '#ffd23a', '#7a3aff', '#3ab4ff'], mat: '#0a0a34', pattern: '#ffffff', ring: '#ff5af0', leg: '#ffd23a', spark: '#ffffff', drift: true },
];
export const trampTheme = (level) => THEMES[Math.max(0, Math.min(THEMES.length - 1, level - 1))];

// what the next level costs, what one bounce gives, and how fast a bounce throws the player up
// (78 at level 1, about 28 high; 134 at level 6, about 80 high)
const lv = (level) => Math.max(1, Math.min(TRAMP_MAX, level | 0)) - 1;
export const trampPrice = (level) => [0, 625, 6_000, 40_000, 200_000, 1_000_000][level] ?? Infinity;
export const trampGain = (level) => [1, 5, 11, 19, 29, 40][lv(level)];
export const trampBounceSpeed = (level) => [78, 92, 104, 116, 126, 134][lv(level)];
// a level of the old 10-level trampoline as the new one that is at least as strong
export const trampFromOld = (old) => [1, 2, 2, 3, 3, 4, 4, 5, 5, 6][Math.max(1, Math.min(10, old | 0)) - 1];

let _glow = null;
const glowMap = () => (_glow ??= glowTexture());

// the mat's top: dark, with glowing rings, spokes and a star in the middle
function matTexture(th) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d'), m = 128;
  g.fillStyle = th.mat;
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = th.pattern;
  g.shadowColor = th.pattern;
  g.shadowBlur = 10;
  g.lineWidth = 5;
  for (const r of [112, 78, 44]) { g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.stroke(); }
  g.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.beginPath(); g.moveTo(m + Math.cos(a) * 48, m + Math.sin(a) * 48); g.lineTo(m + Math.cos(a) * 108, m + Math.sin(a) * 108); g.stroke();
  }
  g.fillStyle = th.pattern;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 14 : 34;
    g.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r);
  }
  g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export class Trampoline {
  // physics: to stand on (leave it out for another player's, which is only looked at)
  // lite: an empty plot's: the same look standing still, in a few draw calls
  constructor(scene, x, z, level = 1, physics = null, tier = 'high', lite = false) {
    this.scene = scene;
    this.x = x;
    this.z = z;
    this.tier = tier;
    this.lite = lite;
    this.level = Math.max(1, Math.min(TRAMP_MAX, level | 0));
    this.group = new THREE.Group();
    this.group.position.set(x, 0, z);
    scene.add(this.group);
    this.squash = 0;
    this.pop = 0;
    this.magic = [];
    this.build();
    if (physics) {
      const r = TRAMP_R * 0.82;
      physics.addSurface(x - r, x + r, z - r, z + r, TRAMP_TOP, 0);
      this.surface = physics.surfaces[physics.surfaces.length - 1];
    }
  }

  get theme() { return trampTheme(this.level); }
  // how grand it looks: 1 at level 1 .. 10 at the top level
  get power() { return 1 + ((this.level - 1) * 9) / (TRAMP_MAX - 1); }

  // (re)builds the whole look for the level
  build() {
    if (this.body) {
      this.group.remove(this.body);
      this.body.traverse((o) => {
        o.geometry?.dispose?.();
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        for (const m of mats) { if (m.map !== _glow) m.map?.dispose?.(); m.dispose?.(); }
      });
    }
    const th = this.theme;
    const L = this.power;
    const shine = (this.level - 1) / (TRAMP_MAX - 1); // 0 at level 1 .. 1 at the top level
    const body = this.body = new THREE.Group();
    this.group.add(body);
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    // the mat, with its glowing pattern on top
    this.mat = new THREE.Group();
    const tex = matTexture(th);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(TRAMP_R, TRAMP_R, 0.25, 8), [
      new THREE.MeshStandardMaterial({ color: th.mat, roughness: 0.6 }),
      new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.45 + 0.8 * shine, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ color: th.mat }),
    ]);
    top.rotation.y = Math.PI / 8;
    this.mat.add(top);
    this.mat.position.y = TRAMP_TOP - 0.12;
    body.add(this.mat);
    // the rim blocks and the corner blocks, glowing more every level; the legs
    this.rimMats = [];
    const edge = 2 * TRAMP_R * Math.sin(Math.PI / 8);
    // (one material a colour, so the blocks can be drawn together; on Galaxy every block drifts through
    // the colours by itself)
    const shared = new Map();
    const rimMat = (col) => {
      if (!th.drift && shared.has(col)) return shared.get(col);
      const m = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.12 + 0.6 * shine, roughness: 0.35, metalness: 0.1 });
      this.rimMats.push(m);
      shared.set(col, m);
      return m;
    };
    const legMat = new THREE.MeshStandardMaterial({ color: th.leg, emissive: th.leg, emissiveIntensity: 0.1 + 0.3 * shine });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = TRAMP_R * Math.cos(Math.PI / 8) + 0.9;
      const b = new THREE.Mesh(roundedBox(edge + 0.8, 1.2 + 0.05 * L, 2, 0.45), rimMat(th.rim[i % th.rim.length]));
      b.position.set(Math.cos(a) * r, TRAMP_TOP - 0.3, Math.sin(a) * r);
      b.rotation.y = -a + Math.PI / 2;
      body.add(b);
      const ca = a + Math.PI / 8, cr = TRAMP_R + 1.1;
      const c = new THREE.Mesh(roundedBox(2.5, 1.5 + 0.08 * L, 2.5, 0.6), rimMat(th.rim[(i + 1) % th.rim.length]));
      c.position.set(Math.cos(ca) * cr, TRAMP_TOP - 0.25, Math.sin(ca) * cr);
      c.rotation.y = -ca;
      body.add(c);
      if (this.level >= 3) {                                  // (glowing gems on the corners from level 3)
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.45 + 0.03 * L), new THREE.MeshBasicMaterial({ color: th.pattern }));
        gem.position.set(Math.cos(ca) * cr, TRAMP_TOP + 1.2 + 0.03 * L, Math.sin(ca) * cr);
        gem.userData.spin = true;
        body.add(gem);
      }
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, TRAMP_TOP - 0.6, 8), legMat);
      leg.position.set(Math.cos(ca) * (cr - 0.3), (TRAMP_TOP - 0.6) / 2, Math.sin(ca) * (cr - 0.3));
      body.add(leg);
    }
    mergeSame(body, body.children.filter((o) => o === this.mat || o.userData.spin));
    // the glowing rings on the ground: one, two from level 3, three from level 5 (turning, dashed)
    this.rings = [];
    const nRings = this.level >= 5 ? 3 : this.level >= 3 ? 2 : 1;
    for (let k = 0; k < nRings; k++) {
      const r0 = TRAMP_R + 2.2 + k * 2.6, w = 1.2 - k * 0.25;
      const mat = new THREE.MeshBasicMaterial({ color: k === 1 ? th.pattern : th.ring, ...add, side: THREE.DoubleSide, opacity: 0.85 });
      const geo = k === 0 ? new THREE.RingGeometry(r0, r0 + w, 64) : new THREE.RingGeometry(r0, r0 + w, 64, 1, 0, Math.PI * 1.6);
      const ring = new THREE.Mesh(geo, mat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.15 + k * 0.02;
      ring.userData.spin = k === 0 ? 0 : k % 2 ? 0.6 : -0.45;
      body.add(ring);
      this.rings.push(ring);
    }
    // a soft glow on the ground under it all
    this.groundGlow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowMap(), color: th.ring, ...add, opacity: 0.25 + 0.4 * shine }));
    this.groundGlow.rotation.x = -Math.PI / 2;
    this.groundGlow.position.y = 0.12;
    this.groundGlow.scale.setScalar((TRAMP_R + 6 + nRings * 2) * 2);
    body.add(this.groundGlow);
    // from level 2: a column of light rising off the mat, taller every level
    this.column = null;
    if (this.level >= 2) {
      const h = 8 + 3 * L;
      const colMat = new THREE.MeshBasicMaterial({ color: th.pattern, ...add, side: THREE.DoubleSide, opacity: 0.06 + 0.1 * shine });
      this.column = new THREE.Mesh(new THREE.CylinderGeometry(TRAMP_R * 0.75, TRAMP_R * 0.9, h, 24, 1, true), colMat);
      this.column.position.y = TRAMP_TOP + h / 2;
      body.add(this.column);
    }
    if (this.lite) { flatten(body); body.add(this.buildFrame()); this.buildLabel(); return; }
    body.add(this.buildFrame());
    // sparkles floating up round it: more every level
    const n = Math.round(6 + 7 * L);
    const pos = new Float32Array(n * 3);
    this.sparkData = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * (TRAMP_R + 2);
      this.sparkData.push({ a, r, y: Math.random() * (10 + 2 * L), sp: 2 + Math.random() * 3 });
      pos.set([Math.cos(a) * r, 0, Math.sin(a) * r], i * 3);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.sparks = new THREE.Points(sg, new THREE.PointsMaterial({ map: glowMap(), color: th.spark, size: 0.9 + 0.08 * L, ...add, opacity: 0.9 }));
    body.add(this.sparks);
    this.buildLabel();
  }

  // its steel: a tube round the mat, springs pulling the mat tight, coils under the corners, bolts
  buildFrame() {
    const s = new Solid(), steel = '#b8c0cc', f = 'metal', y = TRAMP_TOP + 0.28, at = (i, r) => { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
    for (let i = 0; i < 8; i++) {
      const A = at(i, TRAMP_R + 0.1), B = at(i + 1, TRAMP_R + 0.1), C = at(i, TRAMP_R - 1.5), D = at(i + 1, TRAMP_R - 1.5), mid = (p, q, k) => p.map((v, j) => v + (q[j] - v) * k);
      s.rod(A, B, 0.26, steel, { f }).ball(...A, 0.36, steel, { f, seg: 10 });
      for (let k = 1; k < 7; k++) s.rod(mid(C, D, k / 7), mid(A, B, k / 7), 0.13, k % 2 ? steel : '#8a92a2', { f, seg: 6 });
      const [x, , z] = at(i, TRAMP_R + 0.8);
      for (let k = 0; k < 4; k++) s.ring(x, 0.25 + k * 0.32, z, 0.95, 0.13, steel, { f, rx: Math.PI / 2, seg: 18 });
      const [bx, , bz] = at(i, TRAMP_R + 1.1);
      s.cyl(bx, TRAMP_TOP + 0.45 + 0.04 * this.power, bz, 0.6, 0.3, '#ffc23a', { f: 'gold', seg: 6 });
    }
    return s.mesh();
  }

  // "+N Jump" over it, in the level's colour
  buildLabel() {
    if (this.gainLabel) {
      this.group.remove(this.gainLabel);
      this.gainLabel.material.map.dispose(); this.gainLabel.material.dispose();
    }
    const th = this.theme;
    this.gainLabel = makeBillboard([
      { text: `+${trampGain(this.level)} Jump`, size: 64, font: FONT_TITLE, weight: 400, fill: th.drift ? '#ffb0f8' : th.pattern },
      { text: `${th.name} Trampoline`, size: 34, fill: '#ffffff' },
    ], 6.5);
    this.gainLabel.position.set(0, TRAMP_TOP + 10 + 0.4 * this.power, 0);
    this.group.add(this.gainLabel);
  }

  // a new level without the show (a save put back, another player's plot)
  setLevel(level) {
    const L = Math.max(1, Math.min(TRAMP_MAX, level | 0));
    if (L === this.level) return;
    this.level = L;
    this.build();
  }

  // upgraded: the next look, with magic in its colours and a pop
  upgrade() {
    if (this.level >= TRAMP_MAX) return;
    this.level++;
    this.build();
    const th = this.theme;
    const W = TRAMP_R * 2 + 5;
    this.magic.push(new UpgradeMagic(this.group, [th.pattern, th.rim[0], th.spark], this.tier, { W, L: W, H: 18 + this.level, x: 0, z: 0 }));
    this.pop = 1;
  }

  // is p (the feet) on the mat?
  isOn(p) {
    return Math.hypot(p.x - this.x, p.z - this.z) < TRAMP_R * 0.82 && Math.abs(p.y - TRAMP_TOP) < 0.5;
  }

  bounce() { this.squash = 1; }

  // su: the dust's size on screen (see UpgradeMagic)
  update(dt, time, su = 600) {
    if (this.lite) return;
    const th = this.theme, L = this.power;
    this.squash = Math.max(0, this.squash - dt * 4);
    this.pop = Math.max(0, this.pop - dt * 1.6);
    const s = this.squash;
    this.mat.position.y = TRAMP_TOP - 0.12 - 0.6 * Math.sin(s * Math.PI);
    const pop = 1 + 0.25 * Math.sin(this.pop * Math.PI) * this.pop;
    this.body.scale.set(pop, 1 + (pop - 1) * 1.5, pop);
    // the rings turn and breathe, brighter on a bounce
    this.rings.forEach((r, k) => {
      r.rotation.z += (r.userData.spin || 0) * dt;
      r.material.opacity = 0.6 + 0.25 * Math.sin(time * 3 + k) + 0.3 * s;
      if (k === 0) r.scale.setScalar(1 + 0.08 * s);
    });
    if (this.column) this.column.material.opacity = (0.06 + 0.1 * (L - 1) / 9) * (0.75 + 0.25 * Math.sin(time * 2.2)) + 0.15 * s;
    // Galaxy drifts from blue over violet to pink and back
    if (th.drift) {
      const hue = (k) => 0.74 + 0.17 * Math.sin(k * Math.PI * 2);
      this.rimMats.forEach((m, i) => { m.color.setHSL(hue(time * 0.2 + i / 8), 1, 0.58); m.emissive.copy(m.color); });
      for (const r of this.rings) r.material.color.setHSL(hue(time * 0.2), 1, 0.65);
      this.sparks.material.color.setHSL(hue(time * 0.35), 1, 0.8);
    }
    // the gems spin, the sparkles float up (and start again at the bottom)
    for (const o of this.body.children) if (o.userData.spin === true) o.rotation.y += dt * 2;
    const arr = this.sparks.geometry.attributes.position.array, top = 10 + 2 * L;
    this.sparkData.forEach((p, i) => {
      p.y += p.sp * dt * (1 + 2 * s);
      if (p.y > top) { p.y = 0; p.a = Math.random() * Math.PI * 2; }
      p.a += dt * 0.4;
      arr[i * 3] = Math.cos(p.a) * p.r; arr[i * 3 + 1] = TRAMP_TOP + p.y; arr[i * 3 + 2] = Math.sin(p.a) * p.r;
    });
    this.sparks.geometry.attributes.position.needsUpdate = true;
    this.gainLabel.position.y = TRAMP_TOP + 10 + 0.4 * L + Math.sin(time * 2) * 0.4;
    if (this.magic.length) this.magic = this.magic.filter((m) => m.update(dt, su));
  }

  dispose(physics) {
    for (const m of this.magic) m.dispose?.();
    this.scene.remove(this.group);
    this.group.traverse((o) => {
      o.geometry?.dispose?.();
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of mats) { if (m.map !== _glow) m.map?.dispose?.(); m.dispose?.(); }
    });
    if (physics && this.surface) physics.surfaces = physics.surfaces.filter((s) => s !== this.surface);
  }
}
