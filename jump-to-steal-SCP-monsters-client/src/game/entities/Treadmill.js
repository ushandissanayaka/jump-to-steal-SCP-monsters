// The player's treadmill (like the video). It is not there at the start: it appears in the plot when
// the player buys it at the "Buy Treadmill" board ($1K).
//
//   Level 1   a dark red wooden frame with a glowing blue belt whose chevrons run backwards, cyan glow
//             strips, a tall blue panel at the front between two posts with yellow lamps, a skull flag.
//   Level 2+  each upgrade rebuilds it in a grander look with its own colours (5 of them, levels 2-6):
//             a stepped frame with trim stripes, a dark belt with two glowing wavy lines running
//             backwards, glowing cube lights at the corners and along the sides, a front arch of two
//             pillars and a beam with a skull emblem and gold caps, and two lanterns hanging at the
//             front, one on each side.
//
// Every upgrade plays a magic effect: glowing frames rise up round the treadmill, light shoots up at
// its corners, and magic dust bursts out of it and drifts down. How much dust follows the quality
// tier, and it all cleans itself up, so it never makes the game stutter.
//
// At every level two tall pillars stand either side of it (in that level's colours), each with a
// lantern hanging off an arm, swaying a little and glowing. Round it all, soft smoke and magic dust
// drift up all the time (more of it while someone runs), and every time the runner's Speed passes
// another 100 a ring of magic spreads out over the ground with a burst of power scattering round it.
// All of it is a few draw calls and cleans itself up.
//
// Stepping onto the belt starts training: the player runs in place and gains Speed every step
// (+2/step at level 1, more after upgrades). Stop Training (or jumping / walking back) steps off.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';
import { canvasTexture } from '../util/canvasText.js';
import { glowTexture } from '../util/textures.js';

const K = 1.5;          // drawn this many times its local size
const BELT_W = 5;
const BELT_L = 12;
const BELT_Y = 1.1;
const FZ = -BELT_L / 2 - 0.8; // the front (the runner faces -z)

// The five upgrade looks (level 2 to 6; past that it keeps the last one).
//   frame / dark: the frame's main and shadow colour, trim: stripes and caps, belt: the belt colour,
//   lines: the two wavy lines on the belt, light: the corner cube lights, lamp: the front lanterns
const THEMES = [
  { name: 'Crimson', frame: '#c0202a', dark: '#7a1018', trim: '#ffcf33', belt: '#0e0e1e', lines: ['#4ff4ff', '#ff2a3a'], light: '#4ff4ff', lamp: '#ffd23a' },
  { name: 'Emerald', frame: '#18a050', dark: '#0c5a2c', trim: '#f0fff4', belt: '#04201a', lines: ['#9dff4a', '#ffffff'], light: '#9dff4a', lamp: '#d8ff6a' },
  { name: 'Amethyst', frame: '#6a20c8', dark: '#3a0a7a', trim: '#ff6ad8', belt: '#10042a', lines: ['#ff6ad8', '#b07aff'], light: '#ff6ad8', lamp: '#ff9af0' },
  { name: 'Golden', frame: '#1c1c22', dark: '#0a0a0e', trim: '#ffcf33', belt: '#181000', lines: ['#ffcf33', '#ff7a1a'], light: '#ffcf33', lamp: '#ffe066' },
  { name: 'Celestial', frame: '#e8f2ff', dark: '#9ab4d8', trim: '#3aa8ff', belt: '#04102a', lines: ['#5ff4ff', '#ff5bd8'], light: '#ffffff', lamp: '#8ff8ff' },
];
export const themeFor = (level) => (level <= 1 ? null : THEMES[Math.min(level - 2, THEMES.length - 1)]);

function chevronTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#1a5cff';
  g.fillRect(0, 0, 64, 128);
  g.strokeStyle = '#7ad8ff';
  g.lineWidth = 9;
  g.lineJoin = 'miter';
  for (const y of [32, 96]) {
    g.beginPath();
    g.moveTo(10, y - 14);
    g.lineTo(32, y + 12);
    g.lineTo(54, y - 14);
    g.stroke();
  }
  const t = canvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 3);
  return t;
}

// a dark belt with two glowing wavy lines (they tile top to bottom, so the belt can scroll)
function wavyTexture(th) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = th.belt;
  g.fillRect(0, 0, 64, 256);
  g.fillStyle = 'rgba(255,255,255,0.05)';
  for (let y = 0; y < 256; y += 16) g.fillRect(0, y, 64, 2);
  th.lines.forEach((col, i) => {
    g.strokeStyle = col;
    g.shadowColor = col;
    g.shadowBlur = 8;
    g.lineWidth = 4;
    g.beginPath();
    for (let y = 0; y <= 256; y += 4) {
      const x = (i ? 44 : 20) + Math.sin((y / 256) * Math.PI * 2 * 2 + i * 2.2) * 7;
      y ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  });
  const t = canvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 1.5);
  return t;
}

function skullFlagTexture() {
  const fc = document.createElement('canvas');
  fc.width = 96; fc.height = 64;
  const fg = fc.getContext('2d');
  fg.fillStyle = '#f4f4f4'; fg.fillRect(0, 0, 96, 64);
  fg.fillStyle = '#d8262e'; fg.fillRect(0, 0, 96, 8); fg.fillRect(0, 56, 96, 8);
  fg.fillStyle = '#16161c';
  fg.beginPath(); fg.arc(48, 30, 14, 0, Math.PI * 2); fg.fill();
  fg.fillStyle = '#f4f4f4';
  fg.beginPath(); fg.arc(42, 28, 4, 0, Math.PI * 2); fg.arc(54, 28, 4, 0, Math.PI * 2); fg.fill();
  fg.fillStyle = '#e0b020'; fg.fillRect(30, 14, 36, 5);
  return canvasTexture(fc);
}

// the round white emblem with a skull on the front beam
function emblemTexture(th) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f4f4';
  g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2); g.fill();
  g.strokeStyle = th.trim; g.lineWidth = 4;
  g.beginPath(); g.arc(32, 32, 28, 0, Math.PI * 2); g.stroke();
  g.fillStyle = '#16161c';
  g.beginPath(); g.arc(32, 28, 13, 0, Math.PI * 2); g.fill();
  g.fillRect(24, 34, 16, 10);
  g.fillStyle = '#f4f4f4';
  g.beginPath(); g.arc(26, 27, 4, 0, Math.PI * 2); g.arc(38, 27, 4, 0, Math.PI * 2); g.fill();
  return canvasTexture(c);
}

let _glow = null;
const glowMap = () => (_glow ??= glowTexture());

// soft round dots drawn in the shader (one draw call for all of the dust)
const dotMaterial = () => new THREE.ShaderMaterial({
  uniforms: { uScale: { value: 400 }, uFade: { value: 1 } },
  vertexShader: `
    attribute float size; attribute vec3 color; uniform float uScale; varying vec3 vColor;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = size * uScale / max(0.1, -mv.z);
      gl_Position = projectionMatrix * mv;
      vColor = color;
    }`,
  fragmentShader: `
    uniform float uFade; varying vec3 vColor;
    void main() {
      float d = length(gl_PointCoord * 2.0 - 1.0);
      float a = (1.0 - smoothstep(0.0, 1.0, d)) * uFade;
      if (a < 0.01) discard;
      gl_FragColor = vec4(mix(vColor, vec3(1.0), (1.0 - smoothstep(0.0, 0.35, d)) * 0.6), a);
    }`,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});

const DUST = { low: 30, medium: 80, high: 160, ultra: 240 };

// The magic of an upgrade: rising glowing frames, light shooting up at the corners and a burst of
// magic dust. In the treadmill's own (unscaled) frame. Returns false when done.
export class UpgradeMagic {
  // box: { W, L, H, x, z } (W x L: the rectangle it rises round, H: how high; x, z: where)
  constructor(parent, colors, level = 'high', box = {}) {
    this.parent = parent;
    this.t = 0;
    this.H = box.H ?? 16;
    this.sz = (box.W ?? BELT_W + 4) / (BELT_W + 4);
    this.group = new THREE.Group();
    this.group.position.set(box.x ?? 0, box.y ?? 0, box.z ?? 0);
    parent.add(this.group);
    const cols = colors.map((c) => new THREE.Color(c));
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    // the rising frames: rectangles of glowing bars round the treadmill
    this.frames = [];
    const W = box.W ?? BELT_W + 4, L = box.L ?? BELT_L + 5;
    for (let f = 0; f < 3; f++) {
      const mat = new THREE.MeshBasicMaterial({ color: cols[f % cols.length], ...add });
      const fr = new THREE.Group();
      for (const [x, z, w, d] of [[0, -L / 2, W, 0.3], [0, L / 2, W, 0.3], [-W / 2, 0, 0.3, L], [W / 2, 0, 0.3, L]]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), mat);
        bar.position.set(x, 0, z);
        fr.add(bar);
      }
      fr.userData = { mat, delay: f * 0.25 };
      this.group.add(fr);
      this.frames.push(fr);
    }
    // the light shooting up at the corners
    this.beams = [];
    const beamMat = new THREE.MeshBasicMaterial({ color: cols[0], ...add, opacity: 0 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 1, 8, 1, true), beamMat);
      b.position.set(sx * W / 2, 0, sz * L / 2);
      this.group.add(b);
      this.beams.push(b);
    }
    this.beamMat = beamMat;
    // the flash
    this.flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap(), color: cols[0], ...add }));
    this.flash.position.y = 4;
    this.group.add(this.flash);
    // the dust
    const n = DUST[level] || DUST.high;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n);
    this.vel = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * 3 * this.sz;
      pos.set([Math.cos(a) * r, 1 + Math.random() * 2, Math.sin(a) * r * 1.8], i * 3);
      const c = i % 4 === 0 ? new THREE.Color('#ffffff') : cols[i % cols.length];
      col.set([c.r, c.g, c.b], i * 3);
      size[i] = 0.25 + Math.random() * 0.45;
      this.vel.push(new THREE.Vector3(Math.cos(a) * (2 + Math.random() * 6) * this.sz, (6 + Math.random() * 12) * Math.sqrt(this.sz), Math.sin(a) * (2 + Math.random() * 8) * this.sz));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(size, 1));
    this.dust = new THREE.Points(geo, dotMaterial());
    this.dust.frustumCulled = false;
    this.group.add(this.dust);
  }

  update(dt, scaleUniform) {
    this.t += dt;
    const t = this.t;
    for (const fr of this.frames) {
      const k = Math.max(0, Math.min(1, (t - fr.userData.delay) / 1.4));
      fr.visible = k > 0 && k < 1;
      fr.position.y = k * this.H;
      fr.scale.setScalar(1 + k * 0.25);
      fr.userData.mat.opacity = Math.sin(k * Math.PI);
    }
    const bk = Math.min(1, t / 1.6);
    const bh = 1 + bk * this.H * 1.6;
    for (const b of this.beams) { b.scale.set(this.sz, bh, this.sz); b.position.y = bh / 2; }
    this.beamMat.opacity = Math.sin(bk * Math.PI) * 0.8;
    const f = Math.max(0, 1 - t / 0.6);
    this.flash.material.opacity = f;
    this.flash.scale.setScalar((6 + t * 30) * this.sz);
    const p = this.dust.geometry.attributes.position;
    for (let i = 0; i < this.vel.length; i++) {
      const v = this.vel[i];
      v.y -= 9 * dt;
      v.multiplyScalar(1 - dt * 0.8);
      p.setXYZ(i, p.getX(i) + v.x * dt, Math.max(0.3, p.getY(i) + v.y * dt), p.getZ(i) + v.z * dt);
    }
    p.needsUpdate = true;
    this.dust.material.uniforms.uScale.value = scaleUniform;
    this.dust.material.uniforms.uFade.value = Math.max(0, Math.min(1, (2.6 - t) / 0.8));
    if (t > 2.6) { this.dispose(); return false; }
    return true;
  }

  dispose() {
    this.parent.remove(this.group);
    this.group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  }
}

// a soft round puff (the smoke), drawn in the shader: one draw call for all of it
const smokeMaterial = () => new THREE.ShaderMaterial({
  uniforms: { uScale: { value: 400 } },
  vertexShader: `
    attribute float size; attribute float alpha; uniform float uScale; varying float vAlpha;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = size * uScale / max(0.1, -mv.z);
      gl_Position = projectionMatrix * mv;
      vAlpha = alpha;
    }`,
  fragmentShader: `
    varying float vAlpha;
    void main() {
      float d = length(gl_PointCoord * 2.0 - 1.0);
      float a = (1.0 - smoothstep(0.2, 1.0, d)) * vAlpha;
      if (a < 0.01) discard;
      gl_FragColor = vec4(mix(vec3(0.82, 0.84, 0.95), vec3(1.0), 1.0 - d), a);
    }`,
  transparent: true,
  depthWrite: false,
});

const AMBIENT = { low: [14, 5], medium: [28, 8], high: [44, 12], ultra: [60, 16] }; // [dust, smoke]

// Soft smoke and magic dust drifting up round the treadmill all the time (in its own frame).
class Ambience {
  constructor(parent, colors, tier = 'high') {
    this.group = new THREE.Group();
    parent.add(this.group);
    const [nd, ns] = AMBIENT[tier] || AMBIENT.high;
    this.cols = colors.map((c) => new THREE.Color(c));
    // the dust: little sparks spiralling up round it
    const dpos = new Float32Array(nd * 3), dcol = new Float32Array(nd * 3), dsize = new Float32Array(nd);
    this.d = [];
    for (let i = 0; i < nd; i++) {
      this.d.push({ a: Math.random() * Math.PI * 2, r: 4 + Math.random() * 3.5, y: Math.random() * 12, sp: 0.8 + Math.random() * 1.6, spin: (Math.random() < 0.5 ? -1 : 1) * (0.2 + Math.random() * 0.4) });
      const c = i % 5 === 0 ? new THREE.Color('#ffffff') : this.cols[i % this.cols.length];
      dcol.set([c.r, c.g, c.b], i * 3);
      dsize[i] = 0.18 + Math.random() * 0.3;
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
    dg.setAttribute('color', new THREE.BufferAttribute(dcol, 3));
    dg.setAttribute('size', new THREE.BufferAttribute(dsize, 1));
    this.dust = new THREE.Points(dg, dotMaterial());
    this.dust.frustumCulled = false;
    this.group.add(this.dust);
    // the smoke: big soft puffs rising slowly from the base, swelling and fading
    const spos = new Float32Array(ns * 3), ssize = new Float32Array(ns), salpha = new Float32Array(ns);
    this.s = [];
    for (let i = 0; i < ns; i++) this.s.push({ t: Math.random(), a: Math.random() * Math.PI * 2, r: 3.5 + Math.random() * 3, life: 3 + Math.random() * 2 });
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(spos, 3));
    sg.setAttribute('size', new THREE.BufferAttribute(ssize, 1));
    sg.setAttribute('alpha', new THREE.BufferAttribute(salpha, 1));
    this.smoke = new THREE.Points(sg, smokeMaterial());
    this.smoke.frustumCulled = false;
    this.smoke.renderOrder = 1;
    this.group.add(this.smoke);
  }

  // running: someone is training (more and faster magic)
  update(dt, running, scaleUniform) {
    const boost = running ? 2.2 : 1;
    const dp = this.dust.geometry.attributes.position;
    this.d.forEach((p, i) => {
      p.y += dt * p.sp * boost;
      p.a += dt * p.spin * boost;
      if (p.y > 13) { p.y = 0.5; p.r = 4 + Math.random() * 3.5; }
      dp.setXYZ(i, Math.cos(p.a) * p.r, p.y, Math.sin(p.a) * p.r * 1.6);
    });
    dp.needsUpdate = true;
    this.dust.material.uniforms.uScale.value = scaleUniform;
    this.dust.material.uniforms.uFade.value = running ? 1 : 0.7;
    const sp = this.smoke.geometry.attributes.position, ss = this.smoke.geometry.attributes.size, sa = this.smoke.geometry.attributes.alpha;
    this.s.forEach((p, i) => {
      p.t += (dt * boost * 0.7) / p.life;
      if (p.t >= 1) { p.t = 0; p.a = Math.random() * Math.PI * 2; p.r = 3.5 + Math.random() * 3; }
      const k = p.t;
      sp.setXYZ(i, Math.cos(p.a) * (p.r + k * 1.5), 0.5 + k * 7, Math.sin(p.a) * (p.r + k * 1.5) * 1.6);
      ss.setX(i, 2.5 + k * 5);
      sa.setX(i, Math.sin(k * Math.PI) * 0.28);
    });
    sp.needsUpdate = ss.needsUpdate = sa.needsUpdate = true;
    this.smoke.material.uniforms.uScale.value = scaleUniform;
  }

  dispose() {
    this.group.parent?.remove(this.group);
    for (const o of [this.dust, this.smoke]) { o.geometry.dispose(); o.material.dispose(); }
  }
}

let _ringTex = null;
// a glowing ring (bright edge, soft inside) for the speed burst
function ringTexture() {
  if (_ringTex) return _ringTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 30, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,0)');
  gr.addColorStop(0.62, 'rgba(255,255,255,0.15)');
  gr.addColorStop(0.86, 'rgba(255,255,255,1)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  _ringTex = canvasTexture(c);
  return _ringTex;
}

const BURST = { low: 24, medium: 50, high: 80, ultra: 110 };

// The runner's Speed passed another 100: two rings of magic spread out over the ground, a ring rises
// round the runner, a flash, and a burst of power scatters round it (in the treadmill's own frame).
// Returns false when done.
class SpeedBurst {
  constructor(parent, colors, tier = 'high') {
    this.parent = parent;
    this.t = 0;
    this.group = new THREE.Group();
    parent.add(this.group);
    const cols = colors.map((c) => new THREE.Color(c));
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
    this.rings = [0, 0.18].map((delay, i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ringTexture(), color: cols[i % cols.length], ...add }));
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.4 + i * 0.05;
      m.userData.delay = delay;
      this.group.add(m);
      return m;
    });
    this.halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ringTexture(), color: cols[0], ...add }));
    this.halo.rotation.x = -Math.PI / 2;
    this.group.add(this.halo);
    this.flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap(), color: cols[0], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.flash.position.set(0, 4, 1);
    this.group.add(this.flash);
    // the power: sparks flying out and up all round
    const n = BURST[tier] || BURST.high;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n);
    this.vel = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.3;
      pos.set([Math.cos(a) * 1.5, 1 + Math.random() * 4, Math.sin(a) * 1.5 + 1], i * 3);
      const c = i % 4 === 0 ? new THREE.Color('#ffffff') : cols[i % cols.length];
      col.set([c.r, c.g, c.b], i * 3);
      size[i] = 0.3 + Math.random() * 0.4;
      const sp = 9 + Math.random() * 10;
      this.vel.push(new THREE.Vector3(Math.cos(a) * sp, 3 + Math.random() * 9, Math.sin(a) * sp));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(size, 1));
    this.sparks = new THREE.Points(geo, dotMaterial());
    this.sparks.frustumCulled = false;
    this.group.add(this.sparks);
  }

  update(dt, scaleUniform) {
    this.t += dt;
    const t = this.t;
    for (const r of this.rings) {
      const k = Math.max(0, Math.min(1, (t - r.userData.delay) / 0.9));
      r.visible = k > 0 && k < 1;
      r.scale.setScalar(3 + k * 34);
      r.material.opacity = (1 - k) * (1 - k);
    }
    const hk = Math.min(1, t / 0.8);
    this.halo.scale.setScalar(6 + hk * 4);
    this.halo.position.y = 1 + hk * 12;
    this.halo.material.opacity = 1 - hk;
    this.flash.material.opacity = Math.max(0, 1 - t / 0.35);
    this.flash.scale.setScalar(6 + t * 26);
    const p = this.sparks.geometry.attributes.position;
    for (let i = 0; i < this.vel.length; i++) {
      const v = this.vel[i];
      v.y -= 14 * dt;
      v.multiplyScalar(1 - dt * 1.6);
      p.setXYZ(i, p.getX(i) + v.x * dt, Math.max(0.3, p.getY(i) + v.y * dt), p.getZ(i) + v.z * dt);
    }
    p.needsUpdate = true;
    this.sparks.material.uniforms.uScale.value = scaleUniform;
    this.sparks.material.uniforms.uFade.value = Math.max(0, Math.min(1, (1.3 - t) / 0.5));
    if (t > 1.3) { this.dispose(); return false; }
    return true;
  }

  dispose() {
    this.parent.remove(this.group);
    this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  }
}

// While someone runs on the treadmill, every 3 seconds a pulse of magic goes out round it: two rings
// spread over the ground, a thin ring rises round the runner, and magic dust spirals up and out.
// level ('low' | 'medium' | 'high' | 'ultra': the quality tier, a step lower on a poor connection)
// sets how much dust; on 'low' it is just the rings and a little dust. Returns false when done.
const PULSE_DUST = { low: 12, medium: 28, high: 48, ultra: 70 };
class TrainPulse {
  constructor(parent, colors, level = 'high') {
    this.parent = parent;
    this.t = 0;
    this.group = new THREE.Group();
    parent.add(this.group);
    const cols = colors.map((c) => new THREE.Color(c));
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
    this.rings = [0, 0.22].map((delay, i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ringTexture(), color: cols[i % cols.length], ...add, opacity: 0 }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(0, 0.35 + i * 0.05, 1);
      m.userData.delay = delay;
      this.group.add(m);
      return m;
    });
    this.halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ringTexture(), color: cols[1 % cols.length], ...add, opacity: 0 }));
    this.halo.rotation.x = -Math.PI / 2;
    this.halo.position.z = 1;
    this.group.add(this.halo);
    // the dust: from round the base, spiralling up and out
    const n = PULSE_DUST[level] ?? PULSE_DUST.high;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n);
    this.dust = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      this.dust.push({ a, r: 3 + Math.random() * 1.5, y: 0.4 + Math.random() * 1.5, out: 3 + Math.random() * 5, up: 3 + Math.random() * 6, spin: 0.8 + Math.random() });
      const c = i % 4 === 0 ? new THREE.Color('#ffffff') : cols[i % cols.length];
      col.set([c.r, c.g, c.b], i * 3);
      size[i] = 0.2 + Math.random() * 0.3;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(size, 1));
    this.points = new THREE.Points(geo, dotMaterial());
    this.points.frustumCulled = false;
    this.group.add(this.points);
  }

  update(dt, scaleUniform) {
    this.t += dt;
    const t = this.t;
    for (const r of this.rings) {
      const k = Math.max(0, Math.min(1, (t - r.userData.delay) / 1.2));
      r.visible = k > 0 && k < 1;
      r.scale.setScalar(4 + k * 22);
      r.material.opacity = (1 - k) * 0.85;
    }
    const hk = Math.min(1, t / 1.1);
    this.halo.scale.setScalar(7 + hk * 2);
    this.halo.position.y = 0.5 + hk * 9;
    this.halo.material.opacity = Math.sin(hk * Math.PI) * 0.7;
    const p = this.points.geometry.attributes.position;
    this.dust.forEach((d, i) => {
      d.a += dt * d.spin;
      d.r += dt * d.out;
      d.y += dt * d.up;
      p.setXYZ(i, Math.cos(d.a) * d.r, d.y, 1 + Math.sin(d.a) * d.r * 1.4);
    });
    p.needsUpdate = true;
    this.points.material.uniforms.uScale.value = scaleUniform;
    this.points.material.uniforms.uFade.value = Math.max(0, Math.min(1, (1.5 - t) / 0.6));
    if (t > 1.5) { this.dispose(); return false; }
    return true;
  }

  dispose() {
    this.parent.remove(this.group);
    this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  }
}

export class Treadmill {
  // x, z: the middle of the belt; the runner faces -z (towards the front panel)
  // tier: the quality tier (how much smoke and dust)
  constructor(scene, physics, x, z, tier = 'high') {
    this.tier = tier;
    this.scene = scene;
    this.x = x;
    this.z = z;
    this.level = 1;
    this.group = new THREE.Group();
    this.group.position.set(x, 0, z);
    this.group.scale.setScalar(K);
    scene.add(this.group);
    this.magic = [];
    this.lamps = [];
    this.build();

    // a pop-in when it appears
    this.pop = 0;
    this.group.scale.setScalar(0.01);

    // the belt is a raised floor; the front panel is solid
    const hw = (BELT_W / 2) * K, hl = (BELT_L / 2) * K;
    physics.addSurface(x - hw, x + hw, z - hl, z + hl, BELT_Y * K, Math.PI);
    physics.addBox(x - hw - 2 * K, x + hw + 2 * K, z + FZ * K - 0.6 * K, z + FZ * K + 0.6 * K);
    this.belt = { minX: x - hw, maxX: x + hw, minZ: z - hl, maxZ: z + hl, y: BELT_Y * K };
  }

  // (re)build the treadmill's look for its level
  build() {
    if (this.body) {
      this.group.remove(this.body);
      this.body.traverse((o) => { if (o.userData.own) { o.geometry?.dispose(); if (o.material?.map && o.material.map !== _glow) o.material.map.dispose(); o.material?.dispose(); } else o.geometry?.dispose(); });
    }
    this.body = new THREE.Group();
    this.group.add(this.body);
    this.lamps = [];
    this.lanterns = [];
    const th = themeFor(this.level);
    if (th) this.buildFancy(th); else this.buildBasic();
    // the smoke and magic dust round it, in this level's colours
    this.ambience?.dispose();
    this.ambience = new Ambience(this.group, this.colors, this.tier);
  }

  // this level's magic colours
  get colors() {
    const th = themeFor(this.level);
    return th ? [th.light, th.lamp, th.trim, th.lines[1]] : ['#4ff4ff', '#ffe23a', '#7ad8ff'];
  }

  // the runner's Speed passed another 100: a ring of magic and a burst of power
  // (at most one every 2 seconds: with a high-level treadmill and a trail, Speed passes another 100
  // nearly every step, and making a burst that often stalled the game)
  speedBurst() {
    const now = performance.now();
    if (now - (this.lastBurst || 0) < 2000) return;
    if (this.magic.filter((m) => m instanceof SpeedBurst).length >= 2) return;   // (never too many at once)
    this.lastBurst = now;
    this.magic.push(new SpeedBurst(this.group, this.colors, this.tier));
  }

  // the pulse of magic every 3 seconds while someone runs (level: how much, see TrainPulse)
  trainPulse(level = this.tier) {
    if (this.magic.filter((m) => m instanceof TrainPulse).length >= 2) return;   // (never piling up)
    this.magic.push(new TrainPulse(this.group, this.colors, level));
  }

  own(obj) { obj.userData.own = true; this.body.add(obj); return obj; }

  // The two tall pillars either side of it (by the middle of the belt), each with a lantern hanging
  // off an arm out to the side. p: { main, dark, trim, glow, lamp } (the level's colours)
  buildPillars(v, p) {
    const PX = BELT_W / 2 + 4.4, PZ = 1.5, H = 14;
    for (const s of [-1, 1]) {
      const x = s * PX;
      v.box(x, 0, PZ, 2.8, 1, 2.8, p.dark).box(x, 1, PZ, 2.3, 0.6, 2.3, p.trim);     // the plinth
      v.box(x, 1.6, PZ, 1.7, H - 1.6, 1.7, p.main);                                     // the shaft
      for (const y of [4, 7.5, 11]) v.box(x, y, PZ, 1.95, 0.35, 1.95, p.trim);          // trim bands
      v.box(x, H, PZ, 2.4, 0.8, 2.4, p.dark).box(x, H + 0.8, PZ, 1.6, 0.5, 1.6, p.trim); // the cap
      // the arm out to the side, a bracket under it, and the chain down to the lantern
      v.box(x + s * 1.9, H - 1.6, PZ, 3, 0.5, 0.5, p.dark);
      v.box(x + s * 1.2, H - 2.6, PZ, 0.4, 1.2, 0.4, p.dark, { rz: s * 0.7 });
      v.box(x + s * 3.1, H - 3.1, PZ, 0.16, 1.5, 0.16, '#2a2a30');
    }
    // the knobs on top, the glow strips up the shafts, and the lanterns
    const glowMat = new THREE.MeshBasicMaterial({ color: p.glow });
    const lampMat = new THREE.MeshBasicMaterial({ color: p.lamp });
    const capMat = new THREE.MeshLambertMaterial({ color: p.dark });
    for (const s of [-1, 1]) {
      const x = s * PX;
      const knob = this.own(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), glowMat));
      knob.position.set(x, H + 1.75, PZ);
      knob.rotation.set(0.6, 0.8, 0);
      for (const dz of [-1, 1]) {
        const strip = this.own(new THREE.Mesh(new THREE.BoxGeometry(0.18, H - 2.4, 0.18), glowMat));
        strip.position.set(x - s * 0.86, 1.6 + (H - 2.4) / 2, PZ + dz * 0.86);
      }
      // the lantern: a glowing body between a roof and a base, swinging from the chain's end
      const lantern = new THREE.Group();
      lantern.position.set(x + s * 3.1, H - 3.1, PZ);       // (the pivot: the chain's end)
      const bodyM = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.5, 1.2), lampMat);
      bodyM.position.y = -1;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.05, 0.7, 4), capMat);
      roof.position.y = -0.05; roof.rotation.y = Math.PI / 4;
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.3, 1.4), capMat);
      base.position.y = -1.9;
      lantern.add(bodyM, roof, base);
      for (const [bx, bz] of [[-0.62, -0.62], [0.62, -0.62], [-0.62, 0.62], [0.62, 0.62]]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 0.14), capMat);
        bar.position.set(bx, -1, bz);
        lantern.add(bar);
      }
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap(), color: p.lamp, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
      glow.position.y = -1;
      glow.scale.setScalar(5.5);
      lantern.add(glow);
      lantern.traverse((o) => { o.userData.own = true; });
      this.body.add(lantern);
      this.lamps.push(glow);
      this.lanterns.push(lantern);
    }
  }

  buildBasic() {
    const v = new Voxels();
    const wood = '#7a2a1c', dark = '#4a160e', navy = '#1a1e3a';
    v.box(0, 0, 0, BELT_W + 2, 0.9, BELT_L + 1, navy);
    v.box(-(BELT_W / 2 + 0.6), 0, 0, 1.2, 1.4, BELT_L + 1.2, wood).box(BELT_W / 2 + 0.6, 0, 0, 1.2, 1.4, BELT_L + 1.2, wood);
    v.box(0, 0, BELT_L / 2 + 0.4, BELT_W + 2.4, 1.2, 1, wood);
    v.box(0, 0.2, -BELT_L / 2, BELT_W, 0.8, 0.8, dark).box(0, 0.2, BELT_L / 2, BELT_W, 0.8, 0.8, dark);
    for (const s of [-1, 1]) {
      v.box(s * (BELT_W / 2 + 0.7), 0, FZ, 1.3, 9.5, 1.3, wood);
      v.box(s * (BELT_W / 2 + 0.7), 9.5, FZ, 1.6, 0.5, 1.6, dark);
      v.box(s * (BELT_W / 2 + 0.7), 0, FZ + 1.6, 1.0, 3.2, 1.0, wood);
      v.box(s * (BELT_W / 2 + 0.7), 3.2, FZ + 2.2, 0.8, 0.6, 2.4, dark);
    }
    v.box(0, 1.4, FZ, BELT_W + 0.2, 7.6, 0.5, '#1a3cff');
    v.box(0, 1.4, FZ - 0.2, BELT_W + 0.2, 7.6, 0.2, navy);
    v.box(0, 9, FZ, BELT_W + 2.8, 1, 1.4, wood);
    v.box(0, 2.6, FZ + 0.3, 2, 1.2, 0.4, '#ffffff').box(0, 2.9, FZ + 0.5, 1.2, 0.6, 0.2, '#1a3cff');
    for (const s of [-1, 1]) v.box(s * (BELT_W / 2 + 1.6), 0, BELT_L / 2 + 1.4, 1.4, 1.8, 1.4, '#6a3a1c');
    this.buildPillars(v, { main: wood, dark, trim: '#1a3cff', glow: '#4ff4ff', lamp: '#ffe23a' });
    this.body.add(v.mesh());

    this.beltTex = chevronTexture();
    const belt = this.own(new THREE.Mesh(new THREE.PlaneGeometry(BELT_W, BELT_L), new THREE.MeshBasicMaterial({ map: this.beltTex })));
    belt.rotation.x = -Math.PI / 2;
    belt.position.y = BELT_Y;
    const glow = new THREE.MeshBasicMaterial({ color: '#4ff4ff' });
    for (const s of [-1, 1]) {
      const strip = this.own(new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, BELT_L + 0.6), glow));
      strip.position.set(s * (BELT_W / 2 + 0.05), BELT_Y + 0.12, 0);
      const side = this.own(new THREE.Mesh(new THREE.BoxGeometry(0.25, 7.4, 0.25), glow));
      side.position.set(s * (BELT_W / 2 - 0.05), 5.2, FZ + 0.3);
    }
    const lampMat = new THREE.MeshBasicMaterial({ color: '#ffe23a' });
    for (const s of [-1, 1]) {
      const lamp = this.own(new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), lampMat));
      lamp.position.set(s * (BELT_W / 2 + 1.45), 6.5, FZ);
    }
    const flag = this.own(new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.4), new THREE.MeshBasicMaterial({ map: skullFlagTexture(), side: THREE.DoubleSide })));
    flag.position.set(0, 11.4, FZ);
  }

  // the upgraded look (see the top of the file), in the theme's colours
  buildFancy(th) {
    const v = new Voxels();
    const RX = BELT_W / 2 + 0.8; // the side rails
    // the base and the stepped side rails (blocks jutting out along them)
    v.box(0, 0, 0, BELT_W + 2, 0.9, BELT_L + 1.4, th.dark);
    for (const s of [-1, 1]) {
      v.box(s * RX, 0, 0, 1.6, 1.6, BELT_L + 1.6, th.frame);
      v.box(s * RX, 1.6, 0, 1.7, 0.25, BELT_L + 1.7, th.trim);
      for (const zz of [-3.2, 0.6, 4.2]) v.box(s * (RX + 1.1), 0, zz, 1.2, 1.2, 2.2, th.frame).box(s * (RX + 1.1), 1.2, zz, 1.3, 0.2, 2.3, th.dark);
      v.box(s * RX, 0, BELT_L / 2 + 0.9, 1.8, 1.2, 1.6, th.dark);                     // the back corner blocks
    }
    v.box(0, 0, BELT_L / 2 + 0.7, BELT_W + 1, 0.9, 1.2, th.frame);                       // the back step
    // the front arch: two pillars with trim stripes, a beam with gold caps
    for (const s of [-1, 1]) {
      const px = s * (BELT_W / 2 + 0.9);
      v.box(px, 0, FZ, 1.8, 10.5, 1.8, th.frame);
      for (const y of [2.5, 5, 7.5]) v.box(px, y, FZ, 1.9, 0.35, 1.9, th.trim);
      v.box(px, 0, FZ + 1.6, 1.2, 3.4, 1.2, th.frame);                                 // handle posts
      v.box(px, 3.4, FZ + 2.4, 1.0, 0.6, 2.6, th.dark);
      v.box(s * (BELT_W / 2 + 2.6), 10.2, FZ, 1.4, 1.6, 2.2, th.trim);                  // the beam's end caps
      v.box(s * (BELT_W / 2 + 2.4), 7.6, FZ, 1.6, 0.5, 0.5, th.dark);                  // lantern arms
    }
    v.box(0, 10.2, FZ, BELT_W + 4.6, 1.4, 2, th.dark);
    v.box(0, 11.6, FZ, BELT_W + 4.6, 0.4, 2.2, th.trim);
    v.box(0, 1.4, FZ - 0.2, BELT_W + 0.2, 8.8, 0.4, th.dark);                           // the dark panel
    this.buildPillars(v, { main: th.frame, dark: th.dark, trim: th.trim, glow: th.light, lamp: th.lamp });
    this.body.add(v.mesh());

    // the belt with its wavy lines
    this.beltTex = wavyTexture(th);
    const belt = this.own(new THREE.Mesh(new THREE.PlaneGeometry(BELT_W, BELT_L), new THREE.MeshBasicMaterial({ map: this.beltTex })));
    belt.rotation.x = -Math.PI / 2;
    belt.position.y = BELT_Y;
    // the emblem on the beam
    const emb = this.own(new THREE.Mesh(new THREE.CircleGeometry(1.3, 24), new THREE.MeshBasicMaterial({ map: emblemTexture(th) })));
    emb.position.set(0, 10.9, FZ + 1.05);
    // glowing cube lights at the corners and along the sides, and strips up the panel's edges
    const lightMat = new THREE.MeshBasicMaterial({ color: th.light });
    const cube = new THREE.BoxGeometry(0.9, 0.9, 0.9);
    for (const s of [-1, 1]) {
      for (const zz of [-BELT_L / 2 + 0.6, BELT_L / 2 + 0.9]) {
        const c = this.own(new THREE.Mesh(cube, lightMat));
        c.position.set(s * (RX + 0.2), 2.1, zz);
      }
      for (const zz of [-1.3, 2.4]) {
        const c = this.own(new THREE.Mesh(cube, lightMat));
        c.scale.setScalar(0.6);
        c.position.set(s * (RX + 1.1), 1.7, zz);
      }
      const strip = this.own(new THREE.Mesh(new THREE.BoxGeometry(0.22, 8.4, 0.22), lightMat));
      strip.position.set(s * (BELT_W / 2 - 0.05), 5.6, FZ + 0.1);
      const rail = this.own(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, BELT_L + 0.4), lightMat));
      rail.position.set(s * (BELT_W / 2 + 0.05), BELT_Y + 0.1, 0);
    }
    // the two lanterns at the front, one on each side, with a soft glow
    const lampMat = new THREE.MeshBasicMaterial({ color: th.lamp });
    const capMat = new THREE.MeshLambertMaterial({ color: '#16161c' });
    for (const s of [-1, 1]) {
      const lx = s * (BELT_W / 2 + 3.3);
      const body = this.own(new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.5, 1.2), lampMat));
      body.position.set(lx, 6.6, FZ);
      for (const dy of [-0.95, 0.95]) {
        const cap = this.own(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.4, 1.5), capMat));
        cap.position.set(lx, 6.6 + dy, FZ);
      }
      const glow = this.own(new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap(), color: th.lamp, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })));
      glow.position.set(lx, 6.6, FZ);
      glow.scale.setScalar(5);
      this.lamps.push(glow);
    }
  }

  get perStep() { return 2 * this.level; }

  // upgrade to the next level: the new look, with the magic (tier: the quality tier)
  upgrade(tier = 'high') {
    this.tier = tier;
    this.level++;
    this.build();
    const th = themeFor(this.level);
    this.magic.push(new UpgradeMagic(this.group, th ? [th.light, th.trim, th.lines[1]] : ['#4ff4ff', '#ffffff'], tier));
    this.pop = 0.35; // a little bounce
  }

  // where the runner stands while training, and where they step off (behind the back step)
  get runSpot() { return { x: this.x, y: this.belt.y, z: this.z + 1.2 }; }
  get exitSpot() { return { x: this.x, z: this.belt.maxZ + 4.5 }; }

  isOn(p) {
    const b = this.belt;
    return p.x > b.minX && p.x < b.maxX && p.z > b.minZ && p.z < b.maxZ && p.y >= b.y - 0.3;
  }

  // scaleUniform: pixels per world unit at distance 1 (for the magic dust), set by Game
  update(dt, running, time = 0, scaleUniform = 400) {
    if (this.pop < 1) {
      this.pop = Math.min(1, this.pop + dt * 2.5);
      const k = this.pop;
      this.group.scale.setScalar(K * (1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2));
    }
    this.beltTex.offset.y -= dt * (running ? 2.4 : 0.25);
    for (const l of this.lamps) l.material.opacity = 0.45 + 0.2 * Math.sin(time * 3 + (l.parent?.position.x || 0));
    this.lanterns.forEach((l, i) => { l.rotation.z = Math.sin(time * 1.6 + i * 1.3) * 0.08; l.rotation.x = Math.sin(time * 1.1 + i) * 0.05; });
    this.ambience?.update(dt, running, scaleUniform / K);
    if (this.magic.length) this.magic = this.magic.filter((m) => m.update(dt, scaleUniform / K));
  }
}

// what the treadmill costs: to buy it (level 0), then each upgrade from the level it is at; each
// upgrade a bit dearer than the last ($1K, then $5K, $12.5K, $31K, $78K, ...)
export const treadmillPrice = (level) => (level <= 0 ? 1000 : Math.round(5000 * 2.5 ** (level - 1)));
