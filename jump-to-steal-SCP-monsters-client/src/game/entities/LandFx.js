// Landing from a jump: two rings of magic light burst out over the ground round your feet, one
// after the other, and a ring of sparkles flies up and out. The higher the fall, the bigger.
//
// Cheap: three of these are made once at the start and used again and again (a landing takes a free
// one, or the oldest), so landing never makes anything new; how many sparkles show follows the
// effects level.

import * as THREE from 'three';

const POOL = 3;
const SPARKS = 28;
const LIFE = 0.75;
const COUNT = { low: 8, medium: 14, high: 22, ultra: 28 };
const COLORS = [['#8ff8ff', '#c45bff'], ['#ffe36a', '#ff7ad8'], ['#9dff7a', '#4ab4ff']];

let _ring = null;
function ringTexture() {
  if (_ring) return _ring;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 36, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,0)');
  gr.addColorStop(0.7, 'rgba(255,255,255,0.35)');
  gr.addColorStop(0.88, 'rgba(255,255,255,1)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  // little runes round the ring
  g.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.beginPath(); g.arc(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50, 2.5, 0, Math.PI * 2); g.fill();
  }
  _ring = new THREE.CanvasTexture(c);
  _ring.colorSpace = THREE.SRGBColorSpace;
  return _ring;
}

function sparkTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.4, 'rgba(255,255,255,0.5)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

export class LandFx {
  constructor(scene) {
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
    const plane = new THREE.PlaneGeometry(1, 1);
    const sparkMap = sparkTexture();
    this.level = 'high';
    this.pool = Array.from({ length: POOL }, () => {
      const group = new THREE.Group();
      group.visible = false;
      const rings = [0, 1].map(() => {
        const m = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: ringTexture(), ...add, opacity: 0 }));
        m.rotation.x = -Math.PI / 2;
        group.add(m);
        return m;
      });
      const pos = new Float32Array(SPARKS * 3), col = new Float32Array(SPARKS * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const sparks = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.9, map: sparkMap, vertexColors: true, ...add }));
      sparks.frustumCulled = false;
      group.add(sparks);
      scene.add(group);
      return { group, rings, sparks, vel: new Float32Array(SPARKS * 3), t: LIFE, k: 1, n: 0 };
    });
    this.next = 0;
  }

  // the effects level ('low' .. 'ultra'): how many sparkles
  setLevel(level) { this.level = level; }

  // a landing at p (the feet); k: how hard (1 a normal jump, more from higher up)
  burst(p, k = 1) {
    const fx = this.pool.find((f) => f.t >= LIFE) || this.pool[this.next];
    this.next = (this.next + 1) % POOL;
    fx.t = 0;
    fx.k = Math.min(2.2, k);
    fx.group.visible = true;
    fx.group.position.set(p.x, p.y + 0.12, p.z);
    const [c1, c2] = COLORS[Math.floor(Math.random() * COLORS.length)];
    fx.rings[0].material.color.set(c1);
    fx.rings[1].material.color.set(c2);
    fx.n = COUNT[this.level] ?? COUNT.high;
    const pos = fx.sparks.geometry.attributes.position, col = fx.sparks.geometry.attributes.color;
    const a1 = new THREE.Color(c1), a2 = new THREE.Color(c2), w = new THREE.Color('#ffffff');
    for (let i = 0; i < SPARKS; i++) {
      if (i >= fx.n) { pos.setXYZ(i, 0, -999, 0); continue; }
      const a = (i / fx.n) * Math.PI * 2 + Math.random() * 0.3;
      const sp = (5 + Math.random() * 6) * fx.k;
      pos.setXYZ(i, Math.cos(a) * 0.8, 0.3, Math.sin(a) * 0.8);
      fx.vel[i * 3] = Math.cos(a) * sp;
      fx.vel[i * 3 + 1] = (4 + Math.random() * 6) * Math.sqrt(fx.k);
      fx.vel[i * 3 + 2] = Math.sin(a) * sp;
      const c = i % 3 === 0 ? w : i % 2 ? a1 : a2;
      col.setXYZ(i, c.r, c.g, c.b);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
  }

  update(dt) {
    for (const fx of this.pool) {
      if (fx.t >= LIFE) continue;
      fx.t += dt;
      const t = fx.t;
      fx.rings.forEach((r, i) => {
        const kk = Math.max(0, Math.min(1, (t - i * 0.12) / 0.55));
        r.scale.setScalar((1.5 + kk * 11) * fx.k);
        r.material.opacity = kk > 0 ? (1 - kk) * 0.95 : 0;
        r.rotation.z = t * (i ? -2 : 2);
      });
      const pos = fx.sparks.geometry.attributes.position;
      for (let i = 0; i < fx.n; i++) {
        fx.vel[i * 3 + 1] -= 22 * dt;
        pos.setXYZ(i, pos.getX(i) + fx.vel[i * 3] * dt, Math.max(0.2, pos.getY(i) + fx.vel[i * 3 + 1] * dt), pos.getZ(i) + fx.vel[i * 3 + 2] * dt);
      }
      pos.needsUpdate = true;
      fx.sparks.material.opacity = Math.max(0, 1 - t / LIFE);
      if (fx.t >= LIFE) fx.group.visible = false;
    }
  }
}
