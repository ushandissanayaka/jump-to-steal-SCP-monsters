// The fighting moves of a hero on their round stage in a frame: a fighter's stance, and out of it, one
// after the other, punch combos, kicks, spins, uppercuts, a sword slash, an energy blast and a slam
// down onto the stage. Each move is a few key poses, blended smoothly into each other and back into
// the stance (the arms and legs are straight blocks, so a move turns the shoulders, hips and waist).
//
//   a pose: aL, aR (arms), lL, lR (legs), sp (waist), hd (head): [x, y, z] turns in radians, x- = forward
//           and up; body: [turn, lift, forward, lean] of the whole hero (lift / forward in body units);
//           down: 1 = off the float, feet on the stage
//   hit: when the blow lands (seconds): a flash in front, and the fists burst with light

import * as THREE from 'three';
import { glowMap } from './Effects.js';

const STANCE = {
  aL: [-1.35, 0.25, 0], aR: [-0.95, -0.35, 0], lL: [-0.32, 0, 0.12], lR: [0.34, 0, -0.14],
  sp: [0.1, 0.35, 0], hd: [0, -0.3, 0], body: [0, 0, 0, 0], down: [0],
};
const KEYS = Object.keys(STANCE);
const TAU = Math.PI * 2;

const MOVES = {
  combo: { len: 1.5, hit: [0.14, 0.44, 0.82], keys: [
    [0.14, { aL: [-1.6, 0, 0], sp: [0.1, -0.45, 0], body: [0, 0, 0.35, 0.05] }],
    [0.28, { aL: [-0.9, 0.2, 0], sp: [0.05, 0.1, 0] }],
    [0.44, { aR: [-1.65, 0.1, 0], aL: [-0.8, 0.2, 0], sp: [0.12, 0.65, 0], body: [0.1, 0, 0.55, 0.08] }],
    [0.62, { aR: [-0.7, -0.4, 0], aL: [-1.4, 0.9, 0], sp: [0, 0.6, 0] }],
    [0.82, { aL: [-1.6, -0.7, 0], sp: [0.1, -0.85, 0], body: [-0.35, 0, 0.5, 0.05] }],
    [1.05, { aL: [-1.5, -0.6, 0], sp: [0.1, -0.7, 0], body: [-0.25, 0, 0.3, 0] }],
  ] },
  flurry: { len: 1.5, hit: [0.12, 0.26, 0.4, 0.54, 0.68, 0.82, 0.98], keys: [0.12, 0.26, 0.4, 0.54, 0.68, 0.82, 0.98].map((t, i) => [t, i % 2
    ? { aL: [-1.62, 0, 0], aR: [-0.6, -0.2, 0], sp: [0.15, -0.4, 0], body: [0, 0, 0.4, 0.1] }
    : { aR: [-1.62, 0, 0], aL: [-0.6, 0.2, 0], sp: [0.15, 0.45, 0], body: [0, 0, 0.45, 0.1] }]) },
  kick: { len: 1.35, hit: [0.42], keys: [
    [0.2, { lR: [-0.9, 0, 0], aL: [-1.1, 0.5, 0], sp: [0.1, 0, 0] }],
    [0.42, { lR: [-1.75, 0, 0], lL: [0.15, 0, 0.1], aL: [-0.5, 0, 0.9], aR: [0.3, 0, -0.8], sp: [-0.1, 0.2, 0], body: [0, 0.1, 0.3, -0.3] }],
    [0.62, { lR: [-1.7, 0, 0], lL: [0.15, 0, 0.1], aL: [-0.5, 0, 0.9], aR: [0.3, 0, -0.8], sp: [-0.1, 0.2, 0], body: [0, 0.1, 0.3, -0.28] }],
  ] },
  spin: { len: 1.5, hit: [0.62], keys: [
    [0.22, { aL: [-0.4, 0.6, 0.5], aR: [-0.6, 0.4, -0.3], sp: [0.15, 0.7, 0], body: [0.6, -0.1, 0, 0.05] }],
    [0.62, { lR: [-0.4, 0, -1.45], lL: [0, 0, 0.1], aL: [0, 0, 1.3], aR: [0, 0, -1.1], sp: [0, 0, 0.25], body: [-TAU * 0.55, 0.9, 0, 0] }],
    [0.9, { lR: [-0.2, 0, -0.8], aL: [0, 0, 0.9], aR: [0, 0, -0.8], sp: [0, 0, 0.1], body: [-TAU * 0.92, 0.5, 0, 0] }],
    [1.15, { body: [-TAU, 0, 0, 0] }],
  ], turns: -TAU },
  uppercut: { len: 1.55, hit: [0.52], keys: [
    [0.28, { aR: [0.55, 0, 0], aL: [-1.2, 0.2, 0], lL: [-0.7, 0, 0.15], lR: [0.6, 0, -0.15], sp: [0.35, -0.5, 0], body: [0, -0.35, 0, 0.1] }],
    [0.52, { aR: [-2.85, 0, 0], aL: [-0.2, 0, 0.3], lL: [-0.9, 0, 0.1], lR: [0.35, 0, -0.1], sp: [-0.1, 0.6, 0], hd: [-0.3, 0, 0], body: [0.4, 1.25, 0.2, -0.08] }],
    [0.8, { aR: [-2.9, 0, 0], aL: [-0.1, 0, 0.35], lL: [-0.6, 0, 0.1], lR: [0.4, 0, -0.1], sp: [-0.1, 0.6, 0], hd: [-0.3, 0, 0], body: [0.5, 1.2, 0.2, -0.05] }],
  ] },
  slash: { len: 1.6, hit: [0.4, 0.86], keys: [
    [0.24, { aR: [-2.7, 0, -0.5], aL: [-1.0, 0.2, 0], sp: [-0.1, -0.5, 0], body: [0, 0.1, 0, -0.05] }],
    [0.4, { aR: [-0.75, 0.9, 0], aL: [-0.2, 0, 0.7], sp: [0.35, 0.75, 0], body: [0.2, 0, 0.5, 0.12] }],
    [0.64, { aR: [-1.3, 1.0, 0], aL: [-0.4, 0, 0.6], sp: [0.1, 0.8, 0], body: [0.2, 0, 0.4, 0] }],
    [0.86, { aR: [-1.5, -1.2, 0], aL: [-0.4, 0, 0.6], sp: [0.1, -0.8, 0], body: [-0.3, 0, 0.55, 0.05] }],
    [1.08, { aR: [-1.45, -1.2, 0], aL: [-0.5, 0, 0.5], sp: [0.1, -0.7, 0], body: [-0.25, 0, 0.3, 0] }],
  ] },
  blast: { len: 2.3, hit: [1.12], charge: [0.2, 1.05], keys: [
    [0.3, { aL: [0.5, 0.5, 0.35], aR: [0.5, -0.5, -0.35], lL: [-0.45, 0, 0.3], lR: [0.45, 0, -0.3], sp: [0.25, -0.35, 0], body: [0, -0.25, 0, 0] }],
    [0.98, { aL: [0.65, 0.5, 0.4], aR: [0.65, -0.5, -0.4], lL: [-0.5, 0, 0.32], lR: [0.5, 0, -0.32], sp: [0.3, -0.4, 0], body: [0, -0.3, 0, 0] }],
    [1.12, { aL: [-1.6, -0.3, 0], aR: [-1.6, 0.3, 0], lL: [-0.5, 0, 0.2], lR: [0.6, 0, -0.2], sp: [0.1, 0, 0], hd: [0, 0, 0], body: [0, -0.1, 0.5, 0.05] }],
    [1.75, { aL: [-1.6, -0.3, 0], aR: [-1.6, 0.3, 0], lL: [-0.5, 0, 0.2], lR: [0.6, 0, -0.2], sp: [0.05, 0, 0], hd: [0, 0, 0], body: [0, -0.1, 0.4, 0] }],
  ] },
  slam: { len: 1.7, hit: [0.72], stomp: 0.72, keys: [
    [0.25, { aL: [0.3, 0, 0.3], aR: [0.3, 0, -0.3], lL: [-0.6, 0, 0.2], lR: [-0.3, 0, -0.2], sp: [0.35, 0, 0], hd: [0, 0, 0], body: [0, -0.2, 0, 0] }],
    [0.52, { aL: [-2.8, 0, 0], aR: [-2.8, 0, 0], lL: [-0.8, 0, 0.1], lR: [-0.3, 0, -0.1], sp: [-0.2, 0, 0], hd: [0, 0, 0], body: [0, 1.4, 0, -0.1] }],
    [0.72, { aL: [-0.75, 0, 0.2], aR: [-0.75, 0, -0.2], lL: [-0.8, 0, 0.25], lR: [0.5, 0, -0.25], sp: [0.55, 0, 0], hd: [0.1, 0, 0], body: [0, 0, 0.2, 0.1], down: [1] }],
    [1.1, { aL: [-0.7, 0, 0.2], aR: [-0.7, 0, -0.2], lL: [-0.7, 0, 0.25], lR: [0.45, 0, -0.25], sp: [0.5, 0, 0], hd: [-0.2, 0, 0], body: [0, 0, 0.2, 0.08], down: [1] }],
  ] },
};
const BONES = { aL: 'ArmL_Offset', aR: 'ArmR_Offset', lL: 'LegL_Offset', lR: 'LegR_Offset', sp: 'Spine1', hd: 'Neck1' };

const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _d = new THREE.Quaternion();
const _p = new THREE.Vector3(), _s = new THREE.Vector3();

export class HeroFight {
  // hero: a Hero (Heroes.js) whose avatar has loaded or will
  constructor(hero) {
    this.hero = hero;
    const L = hero.spec.look || {};
    const sword = !!L.held || hero.spec.weapon?.[1] === 'hand';
    this.list = ['combo', 'kick', 'spin', 'uppercut', 'flurry', 'blast', ...(sword ? ['slash', 'slash'] : [])];
    this.rest = 0.4 + Math.random() * 1.4;   // (neighbours never move in step)
    this.n = Math.floor(Math.random() * 3);
    this.move = null;
    this.power = 0;                           // the light on the fists, 0..1
    this.flash = 0;
    this.pose = Object.fromEntries(KEYS.map((k) => [k, STANCE[k].slice()]));
    this.rot = {};
  }

  next() {
    this.n++;
    let name = 'slam';                        // (every fifth move is the slam: the floor shakes)
    if (this.n % 5) do name = this.list[Math.floor(Math.random() * this.list.length)]; while (name === this.last);
    this.last = name;
    this.move = { ...MOVES[name], t: 0, hits: 0 };
  }

  // the pose at time t of the move: between the key before and the key after (quick into each, eased)
  sample(m, t) {
    let a = STANCE, ta = 0, b = null, tb = m.len;
    for (const [kt, pose] of m.keys) { if (kt <= t) { a = pose; ta = kt; } else { b = pose; tb = kt; break; } }
    let u = Math.min(1, (t - ta) / Math.max(0.001, tb - ta));
    u = b ? 1 - (1 - u) ** 2.4 : u * u * (3 - 2 * u);
    for (const k of KEYS) {
      const va = a[k] || STANCE[k], vb = (b && b[k]) || STANCE[k], o = this.pose[k];
      for (let i = 0; i < o.length; i++) o[i] = va[i] + (vb[i] - va[i]) * u;
    }
    // (after a full spin the way back to the stance is no turn at all)
    if (m.turns && !b) this.pose.body[0] = a.body ? a.body[0] - m.turns : 0;
  }

  // turns a bone by [x, y, z] about the body's own axes
  turn(name, r) {
    const av = this.hero.avatar, b = av.bones?.[name];
    if (!b) return;
    let q = this.rot[name];
    if (!q || q.bone !== b) {
      const inv = new THREE.Quaternion();
      const m = av.restInverse?.[name];
      if (m) m.decompose(_p, inv, _s);
      q = this.rot[name] = { bone: b, inv, back: inv.clone().invert() };
    }
    _q.setFromEuler(_e.set(r[0], r[1], r[2], 'YXZ'));
    b.quaternion.multiply(_d.copy(q.inv).multiply(_q).multiply(q.back));
  }

  // after the avatar's own update. Returns { lift, down }: how far the body is up (world units), and
  // how much it has come down off its float (0..1)
  update(dt, time) {
    const h = this.hero, av = h.avatar;
    this.power = Math.max(0, this.power - dt * 2.6);
    this.flash = Math.max(0, this.flash - dt * 5);
    if (!this.move) {
      this.rest -= dt;
      if (this.rest <= 0) this.next();
      for (const k of KEYS) this.pose[k].forEach((v, i, o) => { o[i] = STANCE[k][i]; });
    }
    const m = this.move;
    if (m) {
      m.t += dt;
      this.sample(m, m.t);
      if (m.charge && m.t > m.charge[0] && m.t < m.charge[1]) this.power = Math.max(this.power, (m.t - m.charge[0]) / (m.charge[1] - m.charge[0]));
      while (m.hits < m.hit.length && m.t >= m.hit[m.hits]) { m.hits++; this.power = 1; this.flash = 1; this.big = !!m.charge || !!m.stomp; }
      if (m.stomp && !m.stomped && m.t >= m.stomp) { m.stomped = true; h.onStomp?.(h); }
      if (m.t >= m.len) { this.move = null; this.rest = 0.35 + Math.random() * 0.9; }
    }
    // the stance bounces lightly on its toes
    const P = this.pose, bob = Math.sin(time * 6.5 + h.baseRy + h.scale * 5);
    for (const k of Object.keys(BONES)) this.turn(BONES[k], P[k]);
    if (!m) { this.turn('ArmL_Offset', [bob * 0.07, 0, 0]); this.turn('ArmR_Offset', [-bob * 0.07, 0, 0]); }
    const [yaw, lift, fwd, lean] = P.body;
    av.inner.rotation.set(lean, yaw, 0, 'YXZ');
    av.inner.position.z = fwd;
    this.showFlash(P, m);
    return { lift: (lift + (m ? 0 : Math.abs(bob) * 0.06)) * h.scale, down: P.down[0] };
  }

  // the burst of light where a blow lands, in the hero's own colour
  showFlash(P, m) {
    const h = this.hero;
    if (this.flash <= 0 && !(m?.charge && this.power > 0)) { if (this.spark) this.spark.visible = false; return; }
    if (!this.spark) {
      this.spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap(), color: h.spec.aura || '#ffd86a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      h.group.add(this.spark);
    }
    const s = this.spark, charging = m?.charge && !m.hits;
    s.visible = true;
    if (charging) { s.position.set(0, 2.7, -0.9); s.scale.setScalar(1 + 2.4 * this.power); s.material.opacity = 0.75; return; }
    s.position.set(0, m?.stomp ? 0.4 : 3.6, m?.stomp ? 0.8 : 2.9 + P.body[2]);
    s.scale.setScalar((this.big ? 7 : 3.4) * (1.25 - 0.5 * this.flash));
    s.material.opacity = this.flash;
  }
}
