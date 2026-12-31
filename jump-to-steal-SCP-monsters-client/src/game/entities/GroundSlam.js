// The ground slam: a guardian whose egg was just stolen smashes his fists into the ground.
//
//   a white flash where the fists hit, glowing magic shock rings racing out over the ground, a
//   magic circle that flares and fades, cracks splitting the ground, chunks of the floor flying up
//   and tumbling back down, a ring of dust, and magic sparks rising.
//
// How much of it is drawn follows the quality tier ('low' | 'medium' | 'high' | 'ultra'), so a weak
// device or a weak connection gets a lighter version (fewer chunks, no dust or sparks) and never
// stutters. Each slam cleans itself up when it is done.

import * as THREE from 'three';
import { trackY } from '../util/trackHeight.js';
import { canvasTexture } from '../util/canvasText.js';

function tex(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  return canvasTexture(c);
}
let _glow, _ring, _crack, _circle, _puff;
const glowTex = () => (_glow ??= tex(128, (g, s) => {
  const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.3, 'rgba(255,255,255,0.5)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, s, s);
}));
// a bright ring with a soft inner edge (the shock wave)
const ringTex = () => (_ring ??= tex(256, (g, s) => {
  const r = g.createRadialGradient(s / 2, s / 2, s * 0.3, s / 2, s / 2, s / 2);
  r.addColorStop(0, 'rgba(255,255,255,0)');
  r.addColorStop(0.75, 'rgba(255,255,255,0.35)');
  r.addColorStop(0.9, 'rgba(255,255,255,1)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, s, s);
}));
// dark jagged cracks spreading from the middle
const crackTex = () => (_crack ??= tex(512, (g, s) => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.strokeStyle = 'rgba(20,14,12,0.9)';
  g.lineCap = 'round';
  const branch = (x, y, a, len, w) => {
    g.lineWidth = w;
    g.beginPath(); g.moveTo(x, y);
    for (let i = 0; i < 6 && len > 6; i++) {
      a += (rnd() - 0.5) * 0.7;
      x += Math.cos(a) * len / 6; y += Math.sin(a) * len / 6;
      g.lineTo(x, y);
      if (rnd() < 0.22) { g.stroke(); branch(x, y, a + (rnd() < 0.5 ? 0.8 : -0.8), len * 0.45, w * 0.6); g.lineWidth = w; g.beginPath(); g.moveTo(x, y); }
    }
    g.stroke();
  };
  for (let k = 0; k < 9; k++) branch(s / 2, s / 2, (k / 9) * Math.PI * 2 + rnd() * 0.4, s * (0.32 + rnd() * 0.15), 7);
  const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s * 0.12);
  r.addColorStop(0, 'rgba(20,14,12,0.8)');
  r.addColorStop(1, 'rgba(20,14,12,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, s, s);
}));
// a magic circle: two rings, runes between them and a six-point star
const circleTex = () => (_circle ??= tex(512, (g, s) => {
  const c = s / 2;
  g.strokeStyle = '#ffffff';
  g.shadowColor = '#ffffff';
  g.shadowBlur = 10;
  g.lineWidth = 6;
  g.beginPath(); g.arc(c, c, s * 0.46, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 3;
  g.beginPath(); g.arc(c, c, s * 0.38, 0, Math.PI * 2); g.stroke();
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    const x = c + Math.cos(a) * s * 0.42, y = c + Math.sin(a) * s * 0.42;
    g.save(); g.translate(x, y); g.rotate(a);
    g.strokeRect(-5, -7, 10, 14);
    g.beginPath(); g.moveTo(-5, 0); g.lineTo(5, k % 2 ? -7 : 7); g.stroke();
    g.restore();
  }
  g.lineWidth = 4;
  for (const off of [0, Math.PI / 3]) {
    g.beginPath();
    for (let k = 0; k <= 3; k++) {
      const a = off + (k / 3) * Math.PI * 2 - Math.PI / 2;
      const x = c + Math.cos(a) * s * 0.36, y = c + Math.sin(a) * s * 0.36;
      k ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  }
}));
const puffTex = () => (_puff ??= tex(128, (g) => {
  for (const [x, y, r] of [[64, 70, 40], [44, 60, 28], [84, 58, 30], [62, 44, 30]]) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,0.6)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
}));

// how much each tier draws
const LEVEL = {
  low: { chunks: 8, rings: 1, dust: 3, sparks: 20, circle: false },
  medium: { chunks: 18, rings: 1, dust: 6, sparks: 40, circle: true },
  high: { chunks: 34, rings: 2, dust: 12, sparks: 60, circle: true },
  ultra: { chunks: 50, rings: 3, dust: 16, sparks: 110, circle: true },
};

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();
const cubeGeo = new THREE.BoxGeometry(1, 1, 1);
const flatGeo = new THREE.PlaneGeometry(1, 1);

export class GroundSlam {
  // x, z: where the fists hit; size: how big the guardian is; color: his magic colour;
  // ground: colours for the chunks of floor
  constructor(scene, { x, z, size = 1, color = '#7ff0ff', ground = ['#8a7a6a', '#6a5a4a', '#a8988a'], level = 'high' }) {
    this.scene = scene;
    this.L = LEVEL[level] || LEVEL.high;
    this.size = size;
    this.t = 0;
    this.group = new THREE.Group();
    this.group.position.set(x, trackY(z), z);
    scene.add(this.group);
    const col = new THREE.Color(color);
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false };
    const flat = (map, c, sc, y, blend = add) => {
      const m = new THREE.Mesh(flatGeo, new THREE.MeshBasicMaterial({ map, color: c, ...blend }));
      m.rotation.x = -Math.PI / 2;
      m.position.y = y;
      m.scale.setScalar(sc);
      this.group.add(m);
      return m;
    };

    // the flash
    this.flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#ffffff', ...add }));
    this.flash.position.y = 3 * size;
    this.group.add(this.flash);
    // the cracks (dark, normal blending) and the magic circle
    this.crack = flat(crackTex(), '#ffffff', 30 * size, 0.08, { transparent: true, depthWrite: false });
    this.circle = this.L.circle ? flat(circleTex(), col, 34 * size, 0.12) : null;
    // the shock rings
    this.rings = [];
    for (let i = 0; i < this.L.rings; i++) this.rings.push({ m: flat(ringTex(), i % 2 ? '#ffffff' : col, 1, 0.2 + i * 0.02), delay: i * 0.12 });

    // the chunks of floor: one instanced mesh, each with its own flight
    const n = this.L.chunks;
    this.chunks = new THREE.InstancedMesh(cubeGeo, new THREE.MeshLambertMaterial(), n);
    this.chunks.castShadow = level === 'high' || level === 'ultra';
    this.chunkData = [];
    const gc = ground.map((c) => new THREE.Color(c));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (8 + Math.random() * 16) * Math.sqrt(size);
      const magic = i % 6 === 0;
      this.chunks.setColorAt(i, magic ? col : gc[i % gc.length]);
      this.chunkData.push({
        p: new THREE.Vector3(Math.cos(a) * (1 + Math.random() * 4) * size, 0.3, Math.sin(a) * (1 + Math.random() * 4) * size),
        v: new THREE.Vector3(Math.cos(a) * sp, (14 + Math.random() * 18) * Math.sqrt(size), Math.sin(a) * sp),
        r: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        w: new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14),
        s: (0.6 + Math.random() * 1.4) * Math.sqrt(size),
        bounced: 0,
      });
    }
    this.chunks.instanceColor.needsUpdate = true;
    this.group.add(this.chunks);

    // the dust ring
    this.dust = [];
    for (let i = 0; i < this.L.dust; i++) {
      const a = (i / this.L.dust) * Math.PI * 2;
      const d = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), color: '#d8ccc0', transparent: true, depthWrite: false, opacity: 0 }));
      d.position.set(Math.cos(a) * 3 * size, 1.5 * size, Math.sin(a) * 3 * size);
      d.userData = { vx: Math.cos(a) * 12 * size, vz: Math.sin(a) * 12 * size, spin: (Math.random() - 0.5) };
      this.group.add(d);
      this.dust.push(d);
    }

    // magic sparks rising
    if (this.L.sparks) {
      const N = this.L.sparks;
      const pos = new Float32Array(N * 3);
      this.sparkV = [];
      for (let i = 0; i < N; i++) {
        const a = Math.random() * Math.PI * 2, r = Math.random() * 10 * size;
        pos.set([Math.cos(a) * r, 0.5, Math.sin(a) * r], i * 3);
        this.sparkV.push(new THREE.Vector3(Math.cos(a) * 3, 6 + Math.random() * 14, Math.sin(a) * 3));
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      this.sparks = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTex(), color: col, size: 1.2 * Math.sqrt(size), ...add }));
      this.sparks.frustumCulled = false;
      this.group.add(this.sparks);
    }
    this.update(0);
  }

  // returns false once it is finished (and removed)
  update(dt) {
    this.t += dt;
    const t = this.t, S = this.size;
    // flash
    const f = Math.max(0, 1 - t / 0.35);
    this.flash.material.opacity = f;
    this.flash.scale.setScalar((10 + t * 50) * S);
    // cracks and circle
    this.crack.material.opacity = Math.min(1, t * 10) * Math.max(0, Math.min(1, (2.6 - t) / 0.8));
    this.crack.scale.setScalar(30 * S * Math.min(1, 0.4 + t * 6));
    if (this.circle) {
      this.circle.material.opacity = Math.min(1, t * 6) * Math.max(0, 1 - t / 1.4);
      this.circle.rotation.z = t * 1.5;
      this.circle.scale.setScalar(34 * S * (0.8 + Math.min(0.3, t * 0.6)));
    }
    // shock rings
    for (const r of this.rings) {
      const k = Math.max(0, (t - r.delay) / 0.8);
      r.m.visible = k > 0 && k < 1;
      r.m.scale.setScalar((4 + k * 60) * S);
      r.m.material.opacity = (1 - k) * 0.95;
    }
    // chunks fly, bounce once, then shrink away
    for (let i = 0; i < this.chunkData.length; i++) {
      const c = this.chunkData[i];
      if (dt) {
        c.v.y -= 50 * dt;
        c.p.addScaledVector(c.v, dt);
        if (c.p.y < c.s / 2) {
          c.p.y = c.s / 2;
          if (c.bounced++ < 1) { c.v.y *= -0.35; c.v.x *= 0.5; c.v.z *= 0.5; } else c.v.set(0, 0, 0);
        }
        c.r.addScaledVector(c.w, dt * (c.v.lengthSq() > 0 ? 1 : 0));
      }
      const fade = Math.max(0, Math.min(1, (2.4 - t) / 0.6));
      _q.setFromEuler(_e.set(c.r.x, c.r.y, c.r.z));
      _m.compose(_p.copy(c.p), _q, _s.setScalar(c.s * fade + 0.001));
      this.chunks.setMatrixAt(i, _m);
    }
    this.chunks.instanceMatrix.needsUpdate = true;
    // dust
    for (const d of this.dust) {
      const k = t / 1.8;
      d.position.x += d.userData.vx * dt * Math.max(0, 1 - k);
      d.position.z += d.userData.vz * dt * Math.max(0, 1 - k);
      d.position.y += dt * 1.5;
      d.material.rotation += d.userData.spin * dt;
      d.material.opacity = Math.min(1, t * 8) * Math.max(0, 1 - k) * 0.8;
      d.scale.setScalar((4 + k * 8) * S);
    }
    // sparks
    if (this.sparks) {
      const p = this.sparks.geometry.attributes.position;
      for (let i = 0; i < this.sparkV.length; i++) {
        const v = this.sparkV[i];
        p.setXYZ(i, p.getX(i) + v.x * dt, p.getY(i) + v.y * dt, p.getZ(i) + v.z * dt);
        v.y -= 4 * dt;
      }
      p.needsUpdate = true;
      this.sparks.material.opacity = Math.max(0, 1 - t / 2);
    }
    if (t > 2.6) { this.dispose(); return false; }
    return true;
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse((o) => {
      if (o.material) { o.material.dispose(); }
      if (o.geometry && o.geometry !== cubeGeo && o.geometry !== flatGeo) o.geometry.dispose();
    });
    this.chunks.dispose();
  }
}
