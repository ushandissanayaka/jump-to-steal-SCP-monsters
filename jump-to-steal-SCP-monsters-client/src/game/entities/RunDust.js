// Magic dust kicked up behind the player's feet while they run: little glowing motes (white, gold and
// cyan, more colourful the faster you go) that puff out, rise and fade. One Points draw call; the
// motes are a fixed ring buffer, so running never makes anything new. How many there are follows the
// effects level (quality and connection): see setLevel.

import * as THREE from 'three';

const MAX = { low: 14, medium: 30, high: 52, ultra: 72 };
const LIFE = 0.75;
const COLORS = ['#ffffff', '#ffe36a', '#8ff8ff', '#ff9af0', '#9dff7a'];

const material = () => new THREE.ShaderMaterial({
  uniforms: { uScale: { value: 400 } },
  vertexShader: `
    attribute float size; attribute float alpha; attribute vec3 color; uniform float uScale;
    varying float vAlpha; varying vec3 vColor;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = size * uScale / max(0.1, -mv.z);
      gl_Position = projectionMatrix * mv;
      vAlpha = alpha; vColor = color;
    }`,
  fragmentShader: `
    varying float vAlpha; varying vec3 vColor;
    void main() {
      float d = length(gl_PointCoord * 2.0 - 1.0);
      float a = (1.0 - smoothstep(0.0, 1.0, d)) * vAlpha;
      if (a < 0.01) discard;
      gl_FragColor = vec4(mix(vColor, vec3(1.0), (1.0 - smoothstep(0.0, 0.4, d)) * 0.6), a);
    }`,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});

export class RunDust {
  constructor(scene) {
    this.scene = scene;
    this.n = MAX.ultra;                       // the buffer is made once at the biggest size
    this.active = MAX.high;                   // how many of them are used (setLevel)
    this.pos = new Float32Array(this.n * 3);
    this.vel = new Float32Array(this.n * 3);
    this.age = new Float32Array(this.n).fill(LIFE);
    const col = new Float32Array(this.n * 3), size = new Float32Array(this.n), alpha = new Float32Array(this.n);
    const c = new THREE.Color();
    for (let i = 0; i < this.n; i++) {
      c.set(COLORS[i % COLORS.length]);
      col.set([c.r, c.g, c.b], i * 3);
      size[i] = 0.35 + Math.random() * 0.4;
      this.pos[i * 3 + 1] = -1000;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('size', new THREE.BufferAttribute(size, 1));
    g.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1));
    this.alpha = alpha;
    this.points = new THREE.Points(g, material());
    this.points.frustumCulled = false;
    this.points.renderOrder = 2;
    scene.add(this.points);
    this.next = 0;
    this.carry = 0;
    this.live = 0;
  }

  // the effects level ('low' .. 'ultra'): how many motes may be out at once
  setLevel(level) { this.active = MAX[level] ?? MAX.high; }

  // p: the player's feet; speed: how fast they move on the ground (0 when standing or in the air);
  // fast: how many times quicker than the start they run (more and brighter dust)
  update(dt, p, speed, fast, scaleUniform) {
    // new motes, more the faster you go
    if (speed > 10) {
      this.carry += dt * Math.min(this.active / LIFE, speed * 0.55 * Math.min(2, fast));
      while (this.carry >= 1) {
        this.carry -= 1;
        const i = this.next;
        this.next = (this.next + 1) % this.active;
        const a = Math.random() * Math.PI * 2;
        this.pos[i * 3] = p.x + Math.cos(a) * 0.8;
        this.pos[i * 3 + 1] = p.y + 0.3 + Math.random() * 0.6;
        this.pos[i * 3 + 2] = p.z + Math.sin(a) * 0.8;
        this.vel[i * 3] = Math.cos(a) * (1 + Math.random() * 2);
        this.vel[i * 3 + 1] = 2 + Math.random() * 3 * Math.min(2, fast);
        this.vel[i * 3 + 2] = Math.sin(a) * (1 + Math.random() * 2);
        this.age[i] = 0;
      }
    } else this.carry = 0;
    // move and fade the live ones (nothing to do once they have all faded)
    let live = 0;
    for (let i = 0; i < this.n; i++) {
      if (this.age[i] >= LIFE) { if (this.alpha[i] !== 0) { this.alpha[i] = 0; live++; } continue; }
      this.age[i] += dt;
      this.pos[i * 3] += this.vel[i * 3] * dt;
      this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt;
      this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      this.vel[i * 3 + 1] -= 2 * dt;
      const k = this.age[i] / LIFE;
      this.alpha[i] = Math.min(1, k * 6) * (1 - k);
      live++;
    }
    if (!live && !this.live) return;
    this.live = live;
    const g = this.points.geometry.attributes;
    g.position.needsUpdate = true;
    g.alpha.needsUpdate = true;
    this.points.material.uniforms.uScale.value = scaleUniform;
  }
}
