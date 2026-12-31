// The magic round a featured egg on its pedestal (the eggs themselves stand still, they only bob).
//
//   ALWAYS   a soft pulsing shine behind the egg, little star sparkles twinkling round it, and magic
//            dust in the egg's colours drifting up round it in a slow swirl.
//   BURSTS   every several seconds: two tongues of fire in the egg's colours spiral round the egg
//            from the bottom to the top, a ring of smoke puffs out from its foot and spreads, and
//            lightning cracks down round it a few times, each strike with a bright flash.

import * as THREE from 'three';
import { canvasTexture } from '../util/canvasText.js';

function tex(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  return canvasTexture(c);
}

let _flame, _smoke, _star, _glow;
// a flame: a soft teardrop, white hot in the middle (tinted by the sprite colour)
const flameTex = () => (_flame ??= tex(128, (g, s) => {
  g.translate(s / 2, s * 0.62);
  g.scale(1, 1.7);
  const r = g.createRadialGradient(0, 0, 0, 0, 0, s * 0.34);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.35, 'rgba(255,255,255,0.75)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.beginPath(); g.arc(0, 0, s * 0.34, 0, Math.PI * 2); g.fill();
}));
// a puff of smoke: a lumpy soft cloud
const smokeTex = () => (_smoke ??= tex(128, (g, s) => {
  for (const [x, y, r] of [[64, 70, 40], [44, 60, 28], [84, 58, 30], [62, 44, 30], [50, 82, 24], [82, 82, 24]]) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,0.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
}));
// a four-pointed sparkle star
const starTex = () => (_star ??= tex(64, (g, s) => {
  const c = s / 2;
  const gr = g.createRadialGradient(c, c, 0, c, c, c);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.25, 'rgba(255,255,255,0.4)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, s, s);
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(c, 0); g.lineTo(c + 3, c - 3); g.lineTo(s, c); g.lineTo(c + 3, c + 3);
  g.lineTo(c, s); g.lineTo(c - 3, c + 3); g.lineTo(0, c); g.lineTo(c - 3, c - 3);
  g.closePath(); g.fill();
}));
// a round soft glow
const glowTex = () => (_glow ??= tex(128, (g, s) => {
  const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.3, 'rgba(255,255,255,0.45)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, s, s);
}));

// Magic dust round one of the hub's objects (the shops, the machines, the leaderboard...): glowing
// specks in the object's colours drifting up round it in a slow swirl, with a few twinkling
// sparkles and a soft shine at its foot. Glowing (unlit) so it shows at night, where it gets
// brighter and bigger. night: 0 by day .. 1 at night.
//
// The specks and the sparkles are one Points mesh, moved in the shader: nothing to do per speck, and one
// draw call (and one material for all the dust in the game).
const STARS = 5;
let _dustMat = null;
const dustMat = () => (_dustMat ??= new THREE.ShaderMaterial({
  uniforms: {
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: { value: 0 }, uNight: { value: 0 }, uH: { value: 720 }, uStars: { value: STARS },
    glowMap: { value: glowTex() }, starMap: { value: starTex() },
  },
  vertexShader: `
    attribute vec4 aSeed;   // specks: angle, distance, height, rise; sparkles: number, distance, phase, speed
    attribute vec3 aMore;   // specks: turn, 0, how high they go; sparkles: seed, 1, how high
    attribute vec3 aColor;
    uniform float uTime, uNight, uH, uStars;
    varying vec3 vC; varying float vA, vStar;
    #include <fog_pars_vertex>
    float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
    void main() {
      vec3 p; float px;
      vStar = aMore.y;
      if (aMore.y < 0.5) {
        float y = mod(aSeed.z + aSeed.w * uTime, aMore.z), a = aSeed.x + aMore.x * uTime, r = aSeed.y * (1.0 - 0.2 * y / aMore.z);
        p = vec3(cos(a) * r, y, sin(a) * r);
        px = 1.1 + uNight * 0.9;
        vA = 0.75 + uNight * 0.25;
      } else {
        // a sparkle: it twinkles, and each time comes up somewhere else
        float ph = uTime * aSeed.w + aSeed.z, n = mod(floor(ph / 6.28318), 97.0) + aMore.x;
        float a = hash(n) * 6.28318, r = aSeed.y * (0.8 + hash(n + 3.7) * 0.4), k = max(0.0, sin(ph));
        p = vec3(cos(a) * r, hash(n + 7.3) * aMore.z, sin(a) * r);
        px = aSeed.x < uStars ? (1.6 + uNight * 1.2) * k * k * k * projectionMatrix[1][1] : 0.0;
        vA = 1.0;
      }
      vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
      gl_Position = px > 0.0 ? projectionMatrix * mvPosition : vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = px * uH * 0.5 / max(0.1, -mvPosition.z);
      vC = aColor;
      #include <fog_vertex>
    }`,
  fragmentShader: `
    uniform sampler2D glowMap, starMap;
    varying vec3 vC; varying float vA, vStar;
    #include <common>
    #include <fog_pars_fragment>
    void main() {
      vec4 g = texture2D(glowMap, gl_PointCoord), s = texture2D(starMap, gl_PointCoord), t = vStar > 0.5 ? s : g;
      gl_FragColor = vec4(vC * t.rgb, t.a * vA);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true,
}));

export class MagicDust {
  constructor(scene, { x, y = 0, z, height, radius, colors = ['#ffe36a', '#8ff8ff', '#ff9af0'], count = 70 }) {
    Object.assign(this, { height, radius, count });
    this.group = new THREE.Group();
    this.group.position.set(x, y, z);
    scene.add(this.group);
    const cols = colors.map((c) => new THREE.Color(c)), n = STARS + count;
    const seed = new Float32Array(n * 4), more = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const k = i - STARS;   // (the sparkles first)
      if (k < 0) {
        seed.set([i, radius, Math.random() * 10, 1 + Math.random() * 1.4], i * 4);
        more.set([Math.random() * 50, 1, height], i * 3);
      } else {
        seed.set([Math.random() * Math.PI * 2, radius * (0.8 + Math.random() * 0.5), Math.random() * height, 0.5 + Math.random() * 1.4], i * 4);
        more.set([(Math.random() < 0.5 ? -1 : 1) * (0.15 + Math.random() * 0.35), 0, height], i * 3);
      }
      const c = cols[(k < 0 ? i : k) % cols.length];
      col.set(k < 0 && i % 2 ? [1, 1, 1] : [c.r, c.g, c.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
    geo.setAttribute('aMore', new THREE.BufferAttribute(more, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, height / 2, 0), Math.hypot(radius * 1.3, height / 2) + 2);   // (out of view: not drawn)
    this.points = new THREE.Points(geo, dustMat());
    this.points.onBeforeRender = (r) => { const u = dustMat().uniforms; u.uTime.value = (performance.now() / 1000) % 3600; u.uH.value = r.domElement.height; };
    this.group.add(this.points);
    this.shine = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: cols[0], opacity: 0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.shine.position.y = height * 0.35;
    this.shine.scale.setScalar(radius * 2.6);
    this.group.add(this.shine);
    this.update(0, 0, 0);
  }

  // fewer specks and sparkles on the lower levels (see DUST_SHARE)
  setLevel(level) {
    this.enabled = true;
    this.group.userData.off = false;
    this.group.visible = true;
    this.points.geometry.setDrawRange(0, STARS + Math.max(6, Math.ceil(this.count * (DUST_SHARE[level] ?? 1))));
    dustMat().uniforms.uStars.value = level === 'low' ? 1 : level === 'medium' ? 2 : level === 'high' ? 4 : STARS;
  }

  update(dt, time, night = 0) {
    dustMat().uniforms.uNight.value = night;
    const pulse = 0.5 + 0.5 * Math.sin(time * 1.8 + this.radius);
    this.shine.material.opacity = (0.06 + pulse * 0.06) + night * (0.25 + pulse * 0.15);
  }
}

// how much of the magic dust each quality tier draws: it shows on every device, the weakest
// included; only how much of it there is changes
const DUST_SHARE = { low: 0.25, medium: 0.5, high: 0.8, ultra: 1 };

const _up = new THREE.Vector3(0, 1, 0);
const _d = new THREE.Vector3();
const segGeo = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true);

export class EggAura {
  // x, y, z: the egg's foot; height / radius: its size; colors: its colours (the first is the main one)
  constructor(scene, { x, y, z, height, radius, colors, every = [7, 10], first = 2 }) {
    Object.assign(this, { scene, height, radius, colors: colors.map((c) => new THREE.Color(c)), every });
    this.origin = new THREE.Vector3(x, y, z);
    this.group = new THREE.Group();
    this.group.position.copy(this.origin);
    scene.add(this.group);
    const add = (blend = THREE.AdditiveBlending) => ({ transparent: true, depthWrite: false, blending: blend });

    // the shine
    this.shine = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: this.colors[0], opacity: 0.5, ...add() }));
    this.shine.position.y = height * 0.5;
    this.shine.scale.setScalar(radius * 4.2);
    this.group.add(this.shine);

    // the twinkling sparkles
    this.stars = [];
    for (let i = 0; i < 12; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex(), color: i % 3 ? '#ffffff' : this.colors[i % this.colors.length], ...add() }));
      this.placeStar(s);
      s.userData.phase = Math.random() * 10;
      s.userData.speed = 1.2 + Math.random() * 1.5;
      this.group.add(s);
      this.stars.push(s);
    }

    // the magic dust
    const N = 160;
    this.dust = [];
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const d = { a: Math.random() * Math.PI * 2, r: radius * (0.9 + Math.random() * 0.8), y: Math.random() * height * 1.3, v: 0.6 + Math.random() * 1.6, w: (Math.random() < 0.5 ? -1 : 1) * (0.2 + Math.random() * 0.4) };
      this.dust.push(d);
      const c = this.colors[i % this.colors.length];
      col.set([c.r, c.g, c.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.dustPoints = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTex(), size: radius * 0.16, vertexColors: true, ...add() }));
    this.dustPoints.frustumCulled = false;
    this.group.add(this.dustPoints);
    this.updateDust(0);

    // the bursts
    this.flames = [];   // live flame sprites
    this.smoke = [];    // live smoke puffs
    this.bolts = [];    // live lightning bolts
    this.flashes = [];
    this.burst = -1;    // seconds into the current burst (-1: none)
    this.wait = first;
    this.flameMat = this.colors.map((c) => new THREE.SpriteMaterial({ map: flameTex(), color: c, ...add() }));
    this.boltCore = new THREE.MeshBasicMaterial({ color: '#ffffff', ...add() });
    this.boltGlow = new THREE.MeshBasicMaterial({ color: this.colors[0], opacity: 0.55, ...add() });
  }

  // low: only the shine (no dust, no sparkles, no bursts); medium: half the dust and smaller bursts
  // (fewer flames, no smoke, two strikes); high: everything
  setLevel(level) {
    this.level = level;
    this.dustPoints.visible = true;
    this.dustPoints.geometry.setDrawRange(0, Math.max(10, Math.ceil(this.dust.length * (DUST_SHARE[level] ?? 1))));
    const stars = level === 'low' ? 3 : level === 'medium' ? 6 : this.stars.length;
    this.stars.forEach((s, i) => { s.visible = i < stars; });
  }

  placeStar(s) {
    const a = Math.random() * Math.PI * 2;
    const y = Math.random() * this.height * 1.1;
    const r = this.radius * (1.0 + Math.random() * 0.5);
    s.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
  }

  updateDust(dt) {
    const p = this.dustPoints.geometry.attributes.position;
    const top = this.height * 1.35;
    for (let i = 0; i < this.dust.length; i++) {
      const d = this.dust[i];
      d.y += d.v * dt * (this.burst >= 0 ? 2.2 : 1);
      d.a += d.w * dt * (this.burst >= 0 ? 2.5 : 1);
      if (d.y > top) { d.y = 0; d.r = this.radius * (0.9 + Math.random() * 0.8); }
      const r = d.r * (1 - 0.25 * (d.y / top));
      p.setXYZ(i, Math.cos(d.a) * r, d.y, Math.sin(d.a) * r);
    }
    p.needsUpdate = true;
  }

  startBurst() {
    this.burst = 0;
    this.spin0 = Math.random() * Math.PI * 2;
    this.strikes = (this.level === 'medium' ? [0.3, 1.2] : [0.15, 0.55, 1.0, 1.7]).map((t) => t + Math.random() * 0.15);
    if (this.level === 'medium') return; // no smoke ring
    // the ring of smoke from the egg's foot
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + Math.random() * 0.3;
      const tint = new THREE.Color('#c8c4d4').lerp(this.colors[0], 0.35);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex(), color: tint, opacity: 0, transparent: true, depthWrite: false }));
      s.position.set(Math.cos(a) * this.radius * 0.8, this.radius * 0.2, Math.sin(a) * this.radius * 0.8);
      s.userData = { vx: Math.cos(a) * (2 + Math.random() * 3) * this.radius * 0.18, vz: Math.sin(a) * (2 + Math.random() * 3) * this.radius * 0.18, vy: (0.5 + Math.random()) * this.radius * 0.12, age: -Math.random() * 0.4, life: 2.6 + Math.random(), spin: (Math.random() - 0.5) * 0.8 };
      s.material.rotation = Math.random() * 6;
      this.group.add(s);
      this.smoke.push(s);
    }
  }

  // a jagged bolt from the sky down to the ground beside the egg, with a branch
  strike() {
    const a = Math.random() * Math.PI * 2;
    const R = this.radius;
    const from = new THREE.Vector3(Math.cos(a) * R * 0.6, this.height + R * 2.2, Math.sin(a) * R * 0.6);
    const to = new THREE.Vector3(Math.cos(a + 0.4) * R * 1.7, -this.origin.y + 0.2, Math.sin(a + 0.4) * R * 1.7);
    const bolt = new THREE.Group();
    const path = (p0, p1, n, jag) => {
      const pts = [p0];
      for (let i = 1; i < n; i++) {
        const p = p0.clone().lerp(p1, i / n);
        p.x += (Math.random() - 0.5) * jag; p.z += (Math.random() - 0.5) * jag; p.y += (Math.random() - 0.5) * jag * 0.3;
        pts.push(p);
      }
      pts.push(p1);
      return pts;
    };
    const line = (pts, w) => {
      for (let i = 0; i < pts.length - 1; i++) {
        _d.subVectors(pts[i + 1], pts[i]);
        const len = _d.length();
        for (const [mat, k] of [[this.boltGlow, 3.2], [this.boltCore, 1]]) {
          const m = new THREE.Mesh(segGeo, mat);
          m.position.copy(pts[i]).addScaledVector(_d, 0.5);
          m.quaternion.setFromUnitVectors(_up, _d.clone().normalize());
          m.scale.set(w * k, len, w * k);
          bolt.add(m);
        }
      }
    };
    const main = path(from, to, 9, R * 0.9);
    line(main, R * 0.035);
    const b0 = main[3 + Math.floor(Math.random() * 3)];
    line(path(b0, b0.clone().add(new THREE.Vector3((Math.random() - 0.5) * R * 2, -R * 1.6, (Math.random() - 0.5) * R * 2)), 4, R * 0.6), R * 0.022);
    bolt.userData.age = 0;
    this.group.add(bolt);
    this.bolts.push(bolt);
    // the flash where it hits, and the whole egg lights up
    const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    f.position.copy(to);
    f.position.y = R * 0.4;
    f.scale.setScalar(R * 2.5);
    f.userData.age = 0;
    this.group.add(f);
    this.flashes.push(f);
    this.flash = 1;
  }

  update(dt, time, night = 0) {
    // the shine and the sparkles (always; the dust is bigger and brighter at night)
    this.dustPoints.material.size = this.radius * (0.16 + night * 0.1);
    this.flash = Math.max(0, (this.flash || 0) - dt * 3);
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.2);
    this.shine.material.opacity = 0.35 + pulse * 0.2 + this.flash * 0.5 + (this.burst >= 0 ? 0.15 : 0);
    this.shine.scale.setScalar(this.radius * (4 + pulse * 0.5 + this.flash * 1.5));
    for (const s of this.stars) {
      const k = Math.max(0, Math.sin(time * s.userData.speed + s.userData.phase));
      s.scale.setScalar(this.radius * 0.35 * k ** 3 + 0.01);
      if (k < 0.02 && !s.userData.moved) { this.placeStar(s); s.userData.moved = true; }
      if (k > 0.5) s.userData.moved = false;
    }
    this.updateDust(dt);

    // the bursts
    if (this.burst < 0) {
      this.wait -= dt;
      if (this.wait <= 0 && this.level !== 'low') this.startBurst();
    } else {
      const T = 2.4;
      this.burst += dt;
      // two tongues of fire spiral up round the egg
      if (this.burst < T) {
        const u = this.burst / T;
        for (let arm = 0; arm < 2; arm++) {
          for (let n = 0; n < (this.level === 'medium' ? 1 : 3); n++) {
            const a = this.spin0 + arm * Math.PI + u * Math.PI * 4 - n * 0.12;
            const y = u * this.height * 1.05;
            const r = this.radius * (1.25 - 0.45 * u ** 2);
            const f = new THREE.Sprite(this.flameMat[(arm + n) % this.flameMat.length]);
            f.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
            f.userData = { age: 0, life: 0.55 + Math.random() * 0.25, size: this.radius * (0.55 + Math.random() * 0.35) };
            this.group.add(f);
            this.flames.push(f);
          }
        }
      }
      while (this.strikes.length && this.burst >= this.strikes[0]) { this.strikes.shift(); this.strike(); }
      if (this.burst >= T + 1.2) {
        this.burst = -1;
        this.wait = this.every[0] + Math.random() * (this.every[1] - this.every[0]);
      }
    }

    // flames rise, shrink and fade
    this.flames = this.flames.filter((f) => {
      const d = f.userData;
      d.age += dt;
      const k = d.age / d.life;
      if (k >= 1) { this.group.remove(f); return false; }
      f.position.y += dt * this.radius * 0.9;
      f.scale.set(d.size * (1 - k * 0.6), d.size * 1.5 * (1 - k * 0.4), 1);
      return true;
    });
    // (the flame sprites share one material per colour, so they fade by shrinking instead)

    // smoke puffs spread, grow and fade
    this.smoke = this.smoke.filter((s) => {
      const d = s.userData;
      d.age += dt;
      if (d.age < 0) return true;
      const k = d.age / d.life;
      if (k >= 1) { this.group.remove(s); s.material.dispose(); return false; }
      s.position.x += d.vx * dt * (1 - k * 0.7);
      s.position.z += d.vz * dt * (1 - k * 0.7);
      s.position.y += d.vy * dt;
      s.material.rotation += d.spin * dt;
      s.material.opacity = Math.min(1, k * 6) * (1 - k) * 0.8;
      s.scale.setScalar(this.radius * (0.8 + k * 1.6));
      return true;
    });

    // lightning flickers then goes
    this.bolts = this.bolts.filter((b) => {
      b.userData.age += dt;
      if (b.userData.age > 0.32) { this.group.remove(b); return false; }
      b.visible = Math.sin(b.userData.age * 90) > -0.4;
      return true;
    });
    this.flashes = this.flashes.filter((f) => {
      f.userData.age += dt;
      const k = f.userData.age / 0.45;
      if (k >= 1) { this.group.remove(f); f.material.dispose(); return false; }
      f.material.opacity = 1 - k;
      f.scale.setScalar(this.radius * (2.5 + k * 2));
      return true;
    });
  }
}
