// The power aura round a guardian's body: tongues of fire in his own colours licking up round him
// from his feet, dark smoke rolling up through it, and magic dust swirling round him. When he is
// angry (slamming / chasing) it flares up bigger and faster.
//
// Built to stay smooth on any device: all of it is two particle clouds per guardian (the fire and
// dust in one draw call, the smoke in another), with fixed buffers (nothing is created while it
// runs), drawn with a tiny shader that gives every particle its own size and fade. The quality tier
// decides how many particles are used (setLevel), and Game only updates the auras of guardians that
// are near enough to be drawn.

import * as THREE from 'three';
import { trackY } from '../util/trackHeight.js';

// one shared shader for every guardian: per-particle size (in world units) and alpha. The shapes
// are drawn in the shader itself (no texture): a teardrop flame with a white-hot core, or a soft
// round puff of smoke.
const scaleUniform = { value: 500 }; // pixels per world unit at distance 1 (set by Game each frame)
const SHAPE = {
  flame: 'float d = length(vec2(p.x * (1.0 + p.y * 0.7), (p.y + 0.25) * 0.62)); float a = 1.0 - smoothstep(0.05, 0.72, d); vec3 c = mix(vColor, vec3(1.0), (1.0 - smoothstep(0.0, 0.32, d)) * 0.75);',
  smoke: 'float d = length(p); float a = (1.0 - smoothstep(0.15, 1.0, d)) * 0.85; vec3 c = vColor;',
};
function particleMaterial(kind, additive) {
  return new THREE.ShaderMaterial({
    uniforms: { uScale: scaleUniform },
    vertexShader: `
      attribute float size; attribute float alpha; attribute vec3 color;
      uniform float uScale; varying float vAlpha; varying vec3 vColor;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = size * uScale / max(0.1, -mv.z);
        gl_Position = projectionMatrix * mv;
        vAlpha = alpha; vColor = color;
      }`,
    fragmentShader: `
      varying float vAlpha; varying vec3 vColor;
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        p.y = -p.y;
        ${SHAPE[kind]}
        a *= vAlpha;
        if (a < 0.01) discard;
        gl_FragColor = vec4(c, a);
      }`,
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
}
let fireMat = null, smokeMat = null;

// how many particles each tier uses (fire, dust, smoke); the buffers are made for the largest
const LEVEL = {
  low: { fire: 12, dust: 10, smoke: 0 },
  medium: { fire: 26, dust: 18, smoke: 5 },
  high: { fire: 44, dust: 36, smoke: 10 },
  ultra: { fire: 64, dust: 60, smoke: 16 },
};
const MAX = LEVEL.ultra;

export class GuardianAura {
  // height: how tall he is; colors: [main, second] fire colours
  constructor(scene, { height, colors }) {
    fireMat ??= particleMaterial('flame', false); // (solid colours: it shows on light walls as well as dark)
    smokeMat ??= particleMaterial('smoke', false);
    this.h = height;
    this.R = height * 0.34;          // round his body (outside it, so it is not hidden inside him)
    this.c1 = new THREE.Color(colors[0]);
    this.c2 = new THREE.Color(colors[1] || colors[0]);
    this.hot = new THREE.Color('#ffffff');
    this.smokeC = new THREE.Color('#2a2834').lerp(this.c1, 0.25);
    this.group = new THREE.Group();
    scene.add(this.group);

    const make = (n, mat) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(n), 1));
      g.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array(n), 1));
      const p = new THREE.Points(g, mat);
      p.frustumCulled = false;
      p.renderOrder = 3;
      this.group.add(p);
      return p;
    };
    this.fire = make(MAX.fire + MAX.dust, fireMat);   // flames first, then the dust
    this.smoke = make(MAX.smoke, smokeMat);
    this.smoke.renderOrder = 2;

    // particle state: phase-based (each loops over its own life), so nothing is created later
    const r = Math.random;
    this.flames = Array.from({ length: MAX.fire }, () => ({ a: r() * 6.28, rr: 0.55 + r() * 0.55, life: 0.6 + r() * 0.5, t: r(), w: (r() - 0.5) * 2 }));
    this.dusts = Array.from({ length: MAX.dust }, () => ({ a: r() * 6.28, rr: 1.1 + r() * 0.8, y: r(), v: 0.12 + r() * 0.2, w: (r() < 0.5 ? -1 : 1) * (0.6 + r() * 0.9), ph: r() * 6 }));
    this.smokes = Array.from({ length: MAX.smoke }, () => ({ a: r() * 6.28, rr: 0.3 + r() * 0.6, life: 1.8 + r() * 1.2, t: r(), spin: r() * 6 }));
    this.setLevel('high');
  }

  setLevel(level) {
    this.L = LEVEL[level] || LEVEL.high;
    this.level = level;
    // (the dust sits after the flames in the buffer, so it is only drawn when the tier has some)
    this.fire.geometry.setDrawRange(0, MAX.fire);
    this.smoke.visible = this.L.smoke > 0;
  }

  // x, z: his feet; angry: flare up
  update(dt, time, x, z, angry) {
    this.group.position.set(x, trackY(z), z);
    const L = this.L, h = this.h, R = this.R;
    const boost = angry ? 1.5 : 1;
    const speed = angry ? 1.6 : 1;
    const fp = this.fire.geometry.attributes;
    // the flames: rise from the feet round the body, narrowing in as they climb, shrinking away
    for (let i = 0; i < MAX.fire; i++) {
      const f = this.flames[i];
      if (i >= L.fire) { fp.alpha.array[i] = 0; continue; }
      f.t += (dt * speed) / f.life;
      if (f.t >= 1) { f.t -= 1; f.a = Math.random() * 6.28; f.rr = 0.55 + Math.random() * 0.55; }
      const k = f.t;
      const a = f.a + k * f.w;
      const r = R * f.rr * (1 - 0.45 * k);
      const y = k * h * (0.95 + 0.25 * boost) - h * 0.02;
      fp.position.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
      // white hot at the root, his colour as it rises, the second colour at the tips
      const c = k < 0.25 ? this.hot.clone().lerp(this.c1, k / 0.25) : this.c1.clone().lerp(this.c2, (k - 0.25) / 0.75);
      fp.color.setXYZ(i, c.r, c.g, c.b);
      fp.size.array[i] = R * (1.9 + 0.9 * boost) * (1 - k) ** 0.6 * (0.8 + 0.4 * Math.sin(time * 9 + i));
      fp.alpha.array[i] = Math.min(1, k * 8) * (1 - k) * (angry ? 1 : 0.85);
    }
    // the magic dust: specks swirling up round him, twinkling
    for (let j = 0; j < MAX.dust; j++) {
      const i = MAX.fire + j;
      const d = this.dusts[j];
      if (j >= L.dust) { fp.alpha.array[i] = 0; continue; }
      d.y += dt * d.v * speed;
      if (d.y > 1) d.y -= 1;
      d.a += dt * d.w * speed;
      const r = R * d.rr * (1.1 - 0.3 * d.y);
      fp.position.setXYZ(i, Math.cos(d.a) * r, d.y * h * 1.2, Math.sin(d.a) * r);
      const c = j % 3 === 0 ? this.hot : j % 3 === 1 ? this.c1 : this.c2;
      fp.color.setXYZ(i, c.r, c.g, c.b);
      fp.size.array[i] = R * 0.32 * (0.6 + 0.6 * Math.abs(Math.sin(time * 4 + d.ph)));
      fp.alpha.array[i] = Math.sin(d.y * Math.PI) * 0.95;
    }
    this.fire.geometry.setDrawRange(0, L.dust > 0 ? MAX.fire + L.dust : L.fire);
    fp.position.needsUpdate = fp.color.needsUpdate = fp.size.needsUpdate = fp.alpha.needsUpdate = true;

    // the smoke: dark puffs rolling up through the fire and spreading
    if (L.smoke) {
      const sp = this.smoke.geometry.attributes;
      for (let i = 0; i < MAX.smoke; i++) {
        const s = this.smokes[i];
        if (i >= L.smoke) { sp.alpha.array[i] = 0; continue; }
        s.t += (dt * speed) / s.life;
        if (s.t >= 1) { s.t -= 1; s.a = Math.random() * 6.28; }
        const k = s.t;
        const r = R * s.rr * (1 + k * 1.2);
        sp.position.setXYZ(i, Math.cos(s.a + k) * r, h * (0.1 + k * 1.15), Math.sin(s.a + k) * r);
        sp.color.setXYZ(i, this.smokeC.r, this.smokeC.g, this.smokeC.b);
        sp.size.array[i] = R * (2.2 + k * 3.2);
        sp.alpha.array[i] = Math.min(1, k * 5) * (1 - k) * 0.55 * (angry ? 1.2 : 1);
      }
      this.smoke.geometry.setDrawRange(0, L.smoke);
      sp.position.needsUpdate = sp.color.needsUpdate = sp.size.needsUpdate = sp.alpha.needsUpdate = true;
    }
  }

  set visible(v) { this.group.visible = v; }

  // Game sets this every frame (the screen's height and the camera's field of view)
  static setView(heightPx, fovDeg) {
    scaleUniform.value = heightPx / (2 * Math.tan((fovDeg * Math.PI) / 360));
  }
}
