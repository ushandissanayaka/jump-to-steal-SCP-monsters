// The blast of a guardian's aura when he smashes the ground: his power fire bursts out in a huge wave
// all round him, flames licking up as it spreads and fades, a tall column of fire where he struck, and
// a shining ring racing out over the ground. In his aura's colours.
//
// Cheap: the flames are one Points draw call (how many follows the quality tier), the column and
// the ring two more meshes; it all cleans itself up after a second and a half.

import * as THREE from 'three';
import { trackY } from '../util/trackHeight.js';
import { glowTexture } from '../util/textures.js';

const FLAMES = { low: 60, medium: 120, high: 200, ultra: 280 };

let _glow = null;
let _ring = null;
function ringTexture() {
  if (_ring) return _ring;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 30, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,0)');
  gr.addColorStop(0.7, 'rgba(255,255,255,0.35)');
  gr.addColorStop(0.9, 'rgba(255,255,255,1)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  _ring = new THREE.CanvasTexture(c);
  _ring.colorSpace = THREE.SRGBColorSpace;
  return _ring;
}

// soft flames: bright in the middle, the colour round the edge, drawn in the shader
const flameMaterial = () => new THREE.ShaderMaterial({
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
      gl_FragColor = vec4(mix(vColor, vec3(1.0), (1.0 - smoothstep(0.0, 0.4, d)) * 0.7), a);
    }`,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});

export class AuraBlast {
  // x, z: where he struck; size: how big (1 for a normal guardian); colors: his aura's colours
  constructor(scene, { x, z, size = 1, colors = ['#ffb04a', '#ff5a1a'], level = 'high' }) {
    this.scene = scene;
    this.t = 0;
    this.size = size;
    this.group = new THREE.Group();
    this.group.position.set(x, trackY(z), z);
    scene.add(this.group);
    const cols = colors.map((c) => new THREE.Color(c));
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    // the flames: a ring of them bursting out from where he struck, rising as they go
    const n = FLAMES[level] || FLAMES.high;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), sz = new Float32Array(n);
    this.vel = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.2;
      const r = Math.random() * 2 * size;
      pos.set([Math.cos(a) * r, 0.5 + Math.random() * 2 * size, Math.sin(a) * r], i * 3);
      const c = i % 6 === 0 ? new THREE.Color('#ffffff') : cols[i % cols.length];
      col.set([c.r, c.g, c.b], i * 3);
      sz[i] = (1.2 + Math.random() * 1.8) * size;
      const sp = (26 + Math.random() * 30) * size;
      this.vel.push(new THREE.Vector3(Math.cos(a) * sp, (4 + Math.random() * 14) * size, Math.sin(a) * sp));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sz, 1));
    this.flames = new THREE.Points(geo, flameMaterial());
    this.flames.frustumCulled = false;
    this.group.add(this.flames);
    // the column of fire where he struck
    this.columnMat = new THREE.MeshBasicMaterial({ color: cols[0], ...add, side: THREE.DoubleSide });
    this.column = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.6, 1, 16, 1, true), this.columnMat);
    this.group.add(this.column);
    // the ring racing out over the ground, and a flash
    this.ringMat = new THREE.MeshBasicMaterial({ map: ringTexture(), color: cols[cols.length - 1], ...add, side: THREE.DoubleSide });
    this.ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.ringMat);
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = 0.5;
    this.group.add(this.ring);
    this.flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: (_glow ??= glowTexture()), color: cols[0], ...add }));
    this.flash.position.y = 6 * size;
    this.group.add(this.flash);
  }

  // scaleUniform: pixels per world unit at distance 1 (for the flames). Returns false when done.
  update(dt, scaleUniform = 400) {
    this.t += dt;
    const t = this.t, s = this.size;
    const p = this.flames.geometry.attributes.position;
    for (let i = 0; i < this.vel.length; i++) {
      const v = this.vel[i];
      v.x *= 1 - dt * 2.2; v.z *= 1 - dt * 2.2;   // the wave slows as it spreads
      v.y += 6 * dt * s;                            // flames rise
      p.setXYZ(i, p.getX(i) + v.x * dt, p.getY(i) + v.y * dt, p.getZ(i) + v.z * dt);
    }
    p.needsUpdate = true;
    this.flames.material.uniforms.uScale.value = scaleUniform;
    this.flames.material.uniforms.uFade.value = Math.max(0, Math.min(1, (1.5 - t) / 0.7));
    const ck = Math.min(1, t / 0.6);
    this.column.scale.set((3 + ck * 4) * s, (4 + ck * 40) * s, (3 + ck * 4) * s);
    this.column.position.y = this.column.scale.y / 2;
    this.columnMat.opacity = Math.sin(ck * Math.PI) * 0.75;
    const rk = Math.min(1, t / 0.9);
    this.ring.scale.setScalar((6 + rk * 90) * s);
    this.ringMat.opacity = (1 - rk) ** 1.5;
    this.flash.material.opacity = Math.max(0, 1 - t / 0.4);
    this.flash.scale.setScalar((10 + t * 60) * s);
    if (t > 1.5) { this.dispose(); return false; }
    return true;
  }

  dispose() {
    this.scene.remove(this.group);
    this.flames.geometry.dispose(); this.flames.material.dispose();
    this.column.geometry.dispose(); this.columnMat.dispose();
    this.ring.geometry.dispose(); this.ringMat.dispose();
    this.flash.material.dispose();
  }
}
