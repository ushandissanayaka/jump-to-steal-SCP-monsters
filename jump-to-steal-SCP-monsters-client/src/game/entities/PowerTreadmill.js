// The Speed treadmill, in front of every owned plot on the right of the gate (the trampoline stands on
// the left): there from the start, and it can be upgraded 5 times (levels 1 to 6). Running on its
// belt trains Speed, more at every level.
//
// It is built heavy, like a power machine: a thick steel plinth on hydraulic pistons, armoured side
// rails with glowing strips, big rollers, a belt with glowing chevrons that race backwards, and a
// tall front gantry with a screen (its level) and a glowing lightning emblem on top. Every level has
// its own look (THEMES: Aqua, Lime, Ultraviolet, Magma, Glacier, Galaxy: the frame's and the trampoline's too) and adds more:
//   2+  Tesla coils at the four corners, sparking lightning between them
//   3+  spiked armour plates down the sides
//   4+  glowing energy arches over the belt
//   5+  fins and exhaust vents at the back
//   6   gold everywhere, a crown on the emblem
//
// Lightning crackles between the coils, more often while training. An upgrade is a storm: lightning
// strikes all round it out of the sky, a flash, and the upgrade magic in the new colours. The lightning
// is in the treadmill's own colour (its level's glow). (No smoke round it.)
//
// Everything is a handful of draw calls; the bolts are short-lived lines.

import * as THREE from 'three';
import { Solid } from '../util/solid.js';
import { makeBillboard, FONT_TITLE } from '../util/canvasText.js';
import { glowTexture } from '../util/textures.js';
import { flatten } from '../util/flatten.js';
import { UpgradeMagic } from './Treadmill.js';

export const TM_MAX = 6;            // level 1 + 5 upgrades
export const TM_TOP = 1.8;          // the belt's height (low enough to walk onto)
const BW = 8, BL = 22;              // the belt
const W = 16, L = 30;               // the whole deck
const FRONT = -BL / 2 - 2;          // the front gantry (the runner faces -z)

const THEMES = [
  { name: 'Aqua', frame: '#12b4c8', dark: '#0a3a52', trim: '#ffffff', glow: '#3ff4ff', bolt: '#dcffff' },
  { name: 'Lime', frame: '#7cd41a', dark: '#17421e', trim: '#fff23a', glow: '#b6ff2a', bolt: '#f2ffc0' },
  { name: 'Ultraviolet', frame: '#7426f2', dark: '#22084e', trim: '#ff5ad8', glow: '#d04aff', bolt: '#f8d0ff' },
  { name: 'Magma', frame: '#3a3038', dark: '#1a1216', trim: '#ffb02a', glow: '#ff5a14', bolt: '#ffd8a0' },
  { name: 'Glacier', frame: '#eaf6ff', dark: '#2a78d0', trim: '#7ae0ff', glow: '#5ad4ff', bolt: '#ffffff' },
  { name: 'Galaxy', frame: '#1c2288', dark: '#0a0c3a', trim: '#ffd23a', glow: '#ff5af0', bolt: '#ffe8ff' },
];
export const millTheme = (level) => THEMES[Math.max(0, Math.min(THEMES.length - 1, level - 1))];
// what the next level costs, and the Speed a second of running gives at a level
export const millPrice = (level) => [0, 2_000, 12_000, 60_000, 250_000, 1_000_000][level] ?? Infinity;
export const millGain = (level) => [0, 10, 30, 80, 200, 450, 1_000][Math.max(1, Math.min(TM_MAX, level))];

let _glow = null;
const glowMap = () => (_glow ??= glowTexture());

// ---------------------------------------------------------------- textures
// the belt: dark rubber with glowing chevrons pointing forward (they scroll backwards)
function beltTexture(th) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#101014'; g.fillRect(0, 0, 128, 256);
  g.fillStyle = 'rgba(255,255,255,0.05)';
  for (let y = 0; y < 256; y += 16) g.fillRect(0, y, 128, 3);
  g.strokeStyle = th.glow; g.lineWidth = 10; g.lineJoin = 'round';
  g.shadowColor = th.glow; g.shadowBlur = 14;
  for (const y of [40, 168]) { g.beginPath(); g.moveTo(18, y + 40); g.lineTo(64, y); g.lineTo(110, y + 40); g.stroke(); }
  g.shadowBlur = 0;
  g.fillStyle = th.trim;
  g.fillRect(0, 0, 8, 256); g.fillRect(120, 0, 8, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, BL / BW);
  return t;
}

// the gantry's screen: the level, a lightning bolt and SPEED
function screenTexture(th, level) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#05070c'; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = th.glow; g.lineWidth = 10; g.strokeRect(8, 8, 496, 240);
  g.shadowColor = th.glow; g.shadowBlur = 18;
  g.fillStyle = th.trim;
  g.beginPath();
  for (const [x, y] of [[96, 30], [44, 136], [84, 136], [64, 226], [146, 104], [104, 104], [132, 30]]) g.lineTo(x, y);
  g.closePath(); g.fill();
  g.fillStyle = '#ffffff';
  g.font = `900 92px ${FONT_TITLE}`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(`LV ${level}`, 330, 100);
  g.fillStyle = th.glow;
  g.font = `900 54px ${FONT_TITLE}`;
  g.fillText(level >= TM_MAX ? 'MAX SPEED' : 'SPEED', 330, 190);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------------------------------------------------------- lightning
// A jagged bolt from a to b: a bright core line and a glow, re-jagged every few hundredths of a
// second for a flicker, gone after `life` seconds.
class Bolt {
  constructor(parent, a, b, color, life = 0.35, jag = 1) {
    this.parent = parent; this.a = a.clone(); this.b = b.clone(); this.life = life; this.t = 0; this.jag = jag;
    const n = 14;
    this.n = n;
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    this.core = new THREE.Line(this.geo, new THREE.LineBasicMaterial({ color: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.45), ...add }));
    this.glowLine = new THREE.Line(this.geo, new THREE.LineBasicMaterial({ color, ...add }));
    this.glowLine.scale.set(1.02, 1, 1.02);
    this.sprites = [];
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap(), color, ...add, opacity: 0.8 }));
      this.sprites.push(s);
      parent.add(s);
    }
    parent.add(this.core, this.glowLine);
    this.len = a.distanceTo(b);
    this.rejag();
  }

  rejag() {
    const arr = this.geo.attributes.position.array, n = this.n, k = this.len * 0.09 * this.jag;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), off = Math.sin(u * Math.PI) * k;
      arr[i * 3] = this.a.x + (this.b.x - this.a.x) * u + (i && i < n - 1 ? (Math.random() - 0.5) * off * 2 : 0);
      arr[i * 3 + 1] = this.a.y + (this.b.y - this.a.y) * u + (i && i < n - 1 ? (Math.random() - 0.5) * off : 0);
      arr[i * 3 + 2] = this.a.z + (this.b.z - this.a.z) * u + (i && i < n - 1 ? (Math.random() - 0.5) * off * 2 : 0);
    }
    this.geo.attributes.position.needsUpdate = true;
    this.sprites.forEach((s, j) => {
      const i = Math.round(((j + 0.5) / this.sprites.length) * (n - 1));
      s.position.set(arr[i * 3], arr[i * 3 + 1], arr[i * 3 + 2]);
      s.scale.setScalar(this.len * 0.12 + 1.5);
    });
  }

  // false when it is gone
  update(dt) {
    this.t += dt;
    if (this.t >= this.life) { this.dispose(); return false; }
    if (Math.random() < 0.5) this.rejag();
    const k = 1 - this.t / this.life;
    const on = Math.random() < 0.85 ? 1 : 0.3;   // flicker
    this.core.material.opacity = k * on;
    this.glowLine.material.opacity = k * on;
    for (const s of this.sprites) s.material.opacity = 0.7 * k * on;
    return true;
  }

  dispose() {
    this.parent.remove(this.core, this.glowLine, ...this.sprites);
    this.geo.dispose();
    this.core.material.dispose(); this.glowLine.material.dispose();
    for (const s of this.sprites) s.material.dispose();
  }
}

// ---------------------------------------------------------------- the treadmill
export class PowerTreadmill {
  // physics: to stand on (leave it out for another player's, which is only looked at)
  // ry: how it is turned (the plots down the side walls turn it to face the middle)
  // lite: an empty plot's: the same look standing still, in a few draw calls
  constructor(scene, x, z, level = 1, physics = null, tier = 'high', ry = 0, lite = false) {
    this.scene = scene;
    this.x = x; this.z = z;
    this.tier = tier;
    this.lite = lite;
    this.level = Math.max(1, Math.min(TM_MAX, level | 0));
    this.group = new THREE.Group();
    this.group.position.set(x, 0, z);
    this.ry = ry;
    this.group.rotation.y = ry;
    scene.add(this.group);
    this.body = null;
    this.bolts = [];
    this.magic = [];
    this.run = 0;          // 0..1: how hard someone is running on it
    this.storm = 0;        // seconds left of an upgrade's lightning storm
    this.flash = 0;
    this.boltIn = 1;
    if (physics) {
      const side = Math.abs(Math.sin(ry)) > 0.5;   // (a quarter turn: long the other way)
      const hx = side ? L / 2 : W / 2, hz = side ? W / 2 : L / 2;
      physics.addSurface(x - hx, x + hx, z - hz, z + hz, TM_TOP, Math.PI + ry);
      this.surface = physics.surfaces[physics.surfaces.length - 1];
    }
    this.arches = []; this.vents = [];
    if (lite) { this.build(); return; }
    // the flash of a strike / an upgrade (one big glow over it)
    this.flashSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap(), color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.flashSprite.position.y = 12;
    this.flashSprite.scale.setScalar(70);
    this.group.add(this.flashSprite);
    this.build();
  }

  get theme() { return millTheme(this.level); }

  // the machine itself, rebuilt for every level
  build() {
    if (this.body) {
      this.group.remove(this.body);
      this.body.traverse((o) => {
        o.geometry?.dispose?.();
        const m = o.material;
        if (m && m.map && m.map !== _glow) m.map.dispose();
        m?.dispose?.();
      });
    }
    if (this.label) { this.group.remove(this.label); this.label.material.map?.dispose(); this.label.material.dispose(); }
    const th = this.theme, Lv = this.level;
    const body = new THREE.Group();
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    const glowMat = new THREE.MeshBasicMaterial({ color: th.glow, toneMapped: false });
    const glowBox = (x, y, z, w, h, d, mat = glowMat, rot = null) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y + h / 2, z);
      if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
      body.add(m);
      return m;
    };
    const metal = '#b8c0cc', steel = '#6a7280';
    const TRIM = Lv >= TM_MAX ? '#ffd23a' : th.trim;
    const v = new Solid();   // (rounded shapes: steel where it is bare, glossy paint elsewhere)
    const S = { f: 'metal' }, G = { f: 'gold' };

    // the plinth on hydraulic pistons
    v.box(0, 0, 0, W + 1, 0.5, L + 1, th.dark);
    v.box(0, 0.5, 0, W, 0.7, L, th.frame);
    v.box(0, 1.2, 0, W - 0.6, 0.6, L - 0.6, th.dark);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      v.cyl(sx * (W / 2 + 0.5), 0, sz * (L / 2 - 2), 1, 1.5, steel, S).cyl(sx * (W / 2 + 0.5), 1.5, sz * (L / 2 - 2), 0.5, 0.7, metal, S);   // pistons
      v.ring(sx * (W / 2 + 0.5), 1.5, sz * (L / 2 - 2), 0.9, 0.14, TRIM, { ...G, rx: Math.PI / 2, seg: 18 });
    }
    // the armoured side rails, with bolts and a trim stripe
    for (const s of [-1, 1]) {
      const rx = s * (BW / 2 + 1.9);
      v.box(rx, 1.2, 0, 3.4, 0.6, L - 1, th.frame);
      v.box(s * (W / 2 - 0.2), 1.2, 0, 0.5, 1.4, L - 1, th.dark);                  // the outer lip
      v.box(rx, 1.79, 0, 3.4, 0.06, L - 1.4, TRIM);
      for (let i = 0; i < 9; i++) v.ball(s * (W / 2 - 0.2), 2.6, -L / 2 + 2 + i * 3.25, 0.24, metal, { ...S, seg: 8 }); // bolts
      glowBox(s * (BW / 2 + 0.15), 1.72, 0, 0.3, 0.14, BL);                           // the glowing inner strip
      glowBox(s * (W / 2 + 0.05), 0.7, 0, 0.12, 0.2, L - 2);                          // a glow line low on the side
    }
    // the rollers at both ends of the belt
    for (const sz of [-1, 1]) {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, BW + 0.6, 18), new THREE.MeshStandardMaterial({ color: metal, metalness: 0.8, roughness: 0.3 }));
      r.rotation.z = Math.PI / 2;
      r.position.set(0, TM_TOP - 0.8, sz * (BL / 2));
      body.add(r);
    }
    // the belt (it scrolls)
    this.beltTex = beltTexture(th);
    const belt = new THREE.Mesh(new THREE.PlaneGeometry(BW, BL), new THREE.MeshBasicMaterial({ map: this.beltTex }));
    belt.rotation.x = -Math.PI / 2;
    belt.position.y = TM_TOP + 0.02;
    body.add(belt);

    // the front gantry: two big posts, a crossbar, a screen and handlebars
    const postX = BW / 2 + 1.6;
    for (const s of [-1, 1]) {
      v.lathe(s * postX, 1.2, FRONT, [[1.3, 0], [1.3, 0.6], [0.85, 1.2], [0.85, 9.6], [1, 10]], th.frame, { seg: 18 });
      for (const y of [3, 6.5, 10]) v.ring(s * postX, y + 0.15, FRONT, 0.92, 0.17, TRIM, { ...G, rx: Math.PI / 2, seg: 20 });
      v.box(s * postX, 1.2, FRONT, 2.4, 0.8, 2.4, th.dark);                          // the foot
      // the handrail: a bent steel tube with a rubber grip, down to the deck; a power cable up the post
      v.pipe([[s * postX, 5.2, FRONT + 0.6], [s * postX, 5.3, FRONT + 4], [s * postX, 5.2, FRONT + 8.4], [s * postX, 4.2, FRONT + 10], [s * postX, 1.8, FRONT + 10.4]], 0.24, metal, S);
      v.rod([s * postX, 5.3, FRONT + 2.6], [s * postX, 5.27, FRONT + 6.6], 0.38, '#1c1c24', { f: 'rubber', seg: 14 });
      v.pipe([[s * (postX + 0.9), 1.4, FRONT - 0.6], [s * (postX + 1.3), 5, FRONT - 0.7], [s * (postX + 0.8), 9, FRONT - 0.6], [s * (postX + 0.6), 11, FRONT - 0.4]], 0.18, '#1c1c24', { f: 'rubber', seg: 8 });
      // a flywheel motor at its foot
      v.rod([s * (postX + 0.9), 3, FRONT], [s * (postX + 2.1), 3, FRONT], 1.5, steel, { ...S, seg: 22 }).rod([s * (postX + 2), 3, FRONT], [s * (postX + 2.3), 3, FRONT], 0.9, TRIM, { ...G, seg: 18 });
      glowBox(s * postX, 4.0, FRONT + 0.82, 0.3, 4.5, 0.05);                       // glow down the post
    }
    v.box(0, 10.4, FRONT, postX * 2 + 2, 1.6, 1.8, th.frame);
    v.box(0, 10.3, FRONT, postX * 2 + 2.2, 0.25, 1.95, TRIM).box(0, 11.9, FRONT, postX * 2 + 2.2, 0.25, 1.95, TRIM);
    v.box(0, 5.4, FRONT, 8.4, 4.4, 0.9, th.dark, { r: 0.12 });                       // the screen's housing
    ['#ff3a3a', '#ffd23a', '#3aff5a'].forEach((c, i) => v.cyl(-1.6 + i * 1.6, 4.9, FRONT + 0.6, 0.42, 0.35, c, { f: 'glow', rx: 0.5, seg: 14 }));
    v.box(0, 4.3, FRONT + 0.5, 6.4, 0.6, 1.6, steel, { ...S, rx: 0.5 });             // its console
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 3.8), new THREE.MeshBasicMaterial({ map: screenTexture(th, Lv), toneMapped: false }));
    screen.position.set(0, 7.6, FRONT + 0.47);
    body.add(screen);
    const screenBack = screen.clone();
    screenBack.rotation.y = Math.PI;
    screenBack.position.z = FRONT - 0.47;
    body.add(screenBack);

    // the lightning emblem over the gantry (glowing, with a halo)
    const emblem = new THREE.Group();
    const emMat = new THREE.MeshBasicMaterial({ color: TRIM, toneMapped: false });
    for (const [x, y, w, h, rz] of [[0.35, 2.1, 0.7, 2.2, -0.45], [-0.1, 1.0, 1.6, 0.5, 0], [-0.4, -0.1, 0.7, 2.2, -0.45]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.5), emMat);
      m.position.set(x, y, 0); m.rotation.z = rz;
      emblem.add(m);
    }
    if (Lv >= TM_MAX) {   // a crown on it
      const cm = new THREE.MeshBasicMaterial({ color: '#ffd23a', toneMapped: false });
      for (const x of [-0.9, 0, 0.9]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.4, x ? 0.8 : 1.2, 0.4), cm); p.position.set(x, 3.9 + (x ? 0 : 0.2), 0); emblem.add(p); }
      const band = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.4, 0.5), cm); band.position.y = 3.4; emblem.add(band);
    }
    emblem.position.set(0, 13.6, FRONT);
    emblem.scale.setScalar(1.3);
    body.add(emblem);
    this.emblem = emblem;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap(), color: th.glow, ...add, opacity: 0.6 }));
    halo.position.set(0, 15, FRONT);
    halo.scale.setScalar(9 + Lv);
    body.add(halo);
    this.halo = halo;

    // 2+: Tesla coils at the four corners
    this.coilTops = [];
    if (Lv >= 2) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const cx = sx * (W / 2 - 1.2), cz = sz * (L / 2 - 1.2);
        v.box(cx, 1.8, cz, 1.6, 0.6, 1.6, th.dark);
        for (let i = 0; i < 7; i++) v.ring(cx, 2.7 + i * 0.62, cz, 0.72 - i * 0.05, 0.15, i % 2 ? TRIM : '#e08a4a', { ...S, rx: Math.PI / 2, seg: 16 });
        v.cyl(cx, 2.4, cz, 0.34, 4.6, steel, S);
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10), glowMat);
        ball.position.set(cx, 7.6, cz);
        body.add(ball);
        const bh = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap(), color: th.glow, ...add, opacity: 0.7 }));
        bh.position.copy(ball.position);
        bh.scale.setScalar(4);
        body.add(bh);
        this.coilTops.push(ball.position.clone());
      }
    }
    // 3+: spiked armour plates down the sides
    if (Lv >= 3) {
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
        const z0 = -L / 2 + 5.5 + i * 5.5;
        v.box(s * (W / 2 + 0.5), 0.4, z0, 0.6, 2.4, 3.6, th.frame, { rz: s * 0.15 });
        v.cyl(s * (W / 2 + 0.9), 1.5, z0, 0.42, 1.8, metal, { ...S, r2: 0.03, seg: 10, rz: -s * 0.9 });   // a spike
      }
    }
    // 4+: glowing energy arches over the belt
    this.arches = [];
    if (Lv >= 4) {
      for (const zz of [-BL / 2 + 4, 0, BL / 2 - 4]) {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(BW / 2 + 1.9, 0.22, 6, 32, Math.PI), new THREE.MeshBasicMaterial({ color: th.glow, ...add, opacity: 0.85 }));
        arch.position.set(0, TM_TOP, zz);
        body.add(arch);
        this.arches.push(arch);
      }
    }
    // 5+: fins and exhaust vents at the back
    this.vents = [];
    if (Lv >= 5) {
      for (const s of [-1, 1]) {
        v.box(s * (W / 2 - 1.5), 1.8, L / 2 - 0.8, 0.5, 5, 3, th.frame, { rx: 0.5 });
        v.box(s * 3, 1.2, L / 2 + 0.4, 2, 1.4, 1.2, steel);
        const vent = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap(), color: th.trim, ...add, opacity: 0.7 }));
        vent.position.set(s * 3, 1.9, L / 2 + 1.4);
        vent.scale.setScalar(3);
        body.add(vent);
        this.vents.push(vent);
      }
    }
    // a soft glow on the ground under it
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, L * 1.6), new THREE.MeshBasicMaterial({ map: glowMap(), color: th.glow, ...add, opacity: 0.35 }));
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.08;
    body.add(pool);

    const mesh = v.mesh();
    this.body = body;
    this.group.add(body);
    if (this.lite) flatten(body);   // (before the voxel mesh goes in: that one is a single mesh already)

    body.add(mesh);

    // what a second of running gives, floating over it
    this.label = makeBillboard([
      { text: `${th.name.toUpperCase()} TREADMILL`, size: 50, fill: th.trim, font: FONT_TITLE, weight: 400 },
      { text: `+${millGain(Lv)} Speed / sec`, size: 44, fill: '#5ff4ff' },
    ], 3.4);
    this.label.position.set(0, 21, FRONT);
    this.group.add(this.label);
  }

  // ---------------------------------------------------------------- lightning
  zap(a, b, life, jag) {
    if (this.bolts.length > 14) return;
    this.bolts.push(new Bolt(this.group, a, b, this.theme.glow, life, jag));   // (in the treadmill's colour)
  }

  // a spark between two coils (or across the belt from rail to rail at level 1)
  ambientZap() {
    const c = this.coilTops;
    if (c.length >= 2) {
      const i = Math.floor(Math.random() * c.length);
      let j = Math.floor(Math.random() * (c.length - 1)); if (j >= i) j++;
      this.zap(c[i], c[j], 0.22, 0.6);
    } else {
      const z = (Math.random() - 0.5) * BL;
      this.zap(new THREE.Vector3(-W / 2, 2, z), new THREE.Vector3(W / 2, 2, z + (Math.random() - 0.5) * 4), 0.18, 0.8);
    }
  }

  // a strike out of the sky onto the ground round it
  strike() {
    const a = Math.random() * Math.PI * 2, r = Math.max(W, L) * 0.6 + Math.random() * 8;
    const to = new THREE.Vector3(Math.cos(a) * r * 0.7, 0.3, Math.sin(a) * r);
    const from = to.clone().add(new THREE.Vector3((Math.random() - 0.5) * 12, 55 + Math.random() * 20, (Math.random() - 0.5) * 12));
    this.zap(from, to, 0.4, 1.3);
    this.flash = Math.max(this.flash, 0.6);
  }

  // ---------------------------------------------------------------- levels
  setLevel(level) {
    const Lv = Math.max(1, Math.min(TM_MAX, level | 0));
    if (Lv === this.level) return;
    this.level = Lv;
    this.build();
  }

  // upgraded: the next look, with a lightning storm, a flash and magic
  upgrade() {
    if (this.level >= TM_MAX) return;
    this.level++;
    this.build();
    const th = this.theme;
    this.magic.push(new UpgradeMagic(this.group, [th.glow, th.trim, th.bolt], this.tier, { W: W + 4, L: L + 4, H: 26 + this.level * 2, x: 0, z: 0 }));
    this.storm = 2.2;
    this.flash = 1;
  }

  // is p (the feet) on the belt?
  isOn(p) {
    const dx = p.x - this.x, dz = p.z - this.z, cs = Math.cos(this.ry), sn = Math.sin(this.ry);
    const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;   // (in its own units)
    return Math.abs(lx) < BW / 2 + 0.5 && Math.abs(lz) < BL / 2 && Math.abs(p.y - TM_TOP) < 0.6;
  }

  // running: is someone running on it now; su: the magic's size on screen
  update(dt, time, running = false, su = 600) {
    if (this.lite) return;
    this.run += ((running ? 1 : 0) - this.run) * Math.min(1, dt * 3);
    const Lv = this.level;
    // the belt races backwards (faster while running)
    if (this.beltTex) this.beltTex.offset.y -= dt * (0.35 + 1.6 * this.run) * (1 + 0.15 * Lv);
    if (this.emblem) {
      this.emblem.rotation.y = Math.sin(time * 1.2) * 0.4;
      this.emblem.position.y = 13.6 + Math.sin(time * 2) * 0.3;
    }
    if (this.halo) this.halo.material.opacity = 0.45 + 0.2 * Math.sin(time * 3) + 0.25 * this.run;
    this.arches.forEach((a, i) => {
      a.material.opacity = 0.5 + 0.35 * Math.sin(time * 4 - i * 1.2) + 0.2 * this.run;
      a.scale.setScalar(1 + 0.04 * Math.sin(time * 4 - i * 1.2));
    });
    for (const vnt of this.vents) vnt.scale.setScalar((2.6 + Math.random() * 1.2) * (1 + this.run));

    // lightning: sparks between the coils now and then (often while training), a storm on upgrade
    this.boltIn -= dt * (1 + this.run * 4) * (0.5 + 0.25 * Lv);
    if (this.boltIn <= 0) { this.boltIn = 1 + Math.random() * 2; if (Lv >= 2 || this.run > 0.3) this.ambientZap(); }
    if (this.storm > 0) {
      this.storm -= dt;
      if (Math.random() < dt * 9) this.strike();
      if (Math.random() < dt * 6) this.ambientZap();
    }
    if (this.bolts.length) this.bolts = this.bolts.filter((b) => b.update(dt));
    this.flash = Math.max(0, this.flash - dt * 2.5);
    this.flashSprite.material.opacity = this.flash * 0.9;
    this.flashSprite.material.color.set(this.theme.glow);

    if (this.label) this.label.position.y = 21 + Math.sin(time * 2) * 0.4;
    if (this.magic.length) this.magic = this.magic.filter((m) => m.update(dt, su));
  }

  dispose(physics) {
    for (const m of this.magic) m.dispose?.();
    for (const b of this.bolts) b.dispose();
    this.scene.remove(this.group);
    this.group.traverse((o) => {
      o.geometry?.dispose?.();
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of mats) { if (m.map && m.map !== _glow) m.map.dispose?.(); m.dispose?.(); }
    });
    if (physics && this.surface) physics.surfaces = physics.surfaces.filter((s) => s !== this.surface);
  }
}
