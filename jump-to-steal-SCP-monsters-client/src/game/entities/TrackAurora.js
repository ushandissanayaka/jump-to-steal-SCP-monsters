// Night aurora curtains: down both sides of the whole track and all the way round the starting place,
// out past the walls and the mountains (their feet hide behind them). Huge glowing ribbons,
// green at the foot, teal, then violet and pink up high, with drifting patches of gold, a gold
// glint along their glowing seam and gold sparks running up them. They wave slowly in the wind and
// shimmer with moving rays, climb with the track from the hub to the end wall, and only show at
// night. Each ribbon is one long strip along a path, drawn additively in its own shader, so the whole
// thing is a handful of meshes.

import * as THREE from 'three';
import { WORLD } from '../../shared/gameData.js';
import { trackY } from '../util/trackHeight.js';

const STEP = 10;                    // one strip column every 10 units along a path
const HILLS = 14 + 5 * 30 + 10;     // (the track's walls and the mountains past them: see ParadiseMountains)
const HUB_HILLS = 24 + 5 * 30 + 10;
// the track's ribbons: [distance from the track's middle, rise over the floor, height, strength, phase]
const TRACK_LAYERS = [
  [WORLD.alleyHalf + HILLS + 20, 90, 340, 1.0, 0.0],
  [WORLD.alleyHalf + HILLS + 150, 160, 440, 0.75, 2.7],
];
// the hub's: [distance out past the walls, rise, height, strength, phase]
const HUB_LAYERS = [
  [HUB_HILLS + 30, 110, 400, 1.0, 4.1],
  [HUB_HILLS + 170, 180, 500, 0.75, 5.9],
];

const vertex = /* glsl */ `
  attribute float aV;
  attribute float aU;
  attribute vec2 aN;
  uniform float uTime;
  uniform float uPhase;
  varying float vU;
  varying float vV;
  void main() {
    vec3 p = position;
    float u = aU;
    // big slow folds and smaller ripples (more of them higher up, like real curtains), pushed out
    // across the ribbon (aN: its outward direction on the ground)
    float fold = sin(u * 0.009 + uTime * 0.23 + uPhase) * 28.0
               + sin(u * 0.025 - uTime * 0.41 + uPhase * 1.7) * 11.0
               + sin(u * 0.06 + uTime * 0.9) * 3.5 * aV;
    p.xz += aN * fold;
    p.y += sin(u * 0.014 + uTime * 0.31 + uPhase) * 14.0 * aV;
    vU = u;
    vV = aV;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const fragment = /* glsl */ `
  uniform float uTime;
  uniform float uNight;
  uniform float uStrength;
  uniform float uPhase;
  varying float vU;
  varying float vV;
  float hash(float n) { return fract(sin(n) * 43758.5453); }
  float noise(float x) {
    float i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(hash(i), hash(i + 1.0), f);
  }
  void main() {
    float z = vU + uPhase * 97.0;
    // the rays: thin bright streaks that drift along the curtain, over a slow brighter/dimmer swell
    float rays = noise(z * 0.08 + uTime * 0.6) * 0.55 + noise(z * 0.2 - uTime * 0.9) * 0.45;
    rays = pow(rays, 2.2) * 2.2;
    float swell = 0.35 + 0.65 * noise(z * 0.005 + uTime * 0.12);
    // a bright lower edge that fades up into the night
    float v = vV;
    float foot = smoothstep(0.0, 0.06, v);
    float body = pow(1.0 - v, 1.5);
    float hem = exp(-pow((v - 0.1) * 9.0, 2.0)) * 0.9;     // the glowing seam near the bottom
    float k = foot * (body * 0.75 + hem) * (0.25 + rays) * swell;
    // green at the foot, teal, then violet and pink up high (pink shifting along the path)
    vec3 green = vec3(0.20, 1.00, 0.55);
    vec3 teal = vec3(0.10, 0.85, 0.95);
    vec3 violet = vec3(0.55, 0.30, 1.00);
    vec3 pink = vec3(1.00, 0.35, 0.75);
    vec3 gold = vec3(1.00, 0.76, 0.22);
    vec3 top = mix(violet, pink, noise(z * 0.004 - uTime * 0.05));
    vec3 col = mix(green, teal, smoothstep(0.1, 0.45, v));
    col = mix(col, top, smoothstep(0.4, 0.9, v));
    // the gold: slow drifting patches through the middle of the curtain, a glint along the seam,
    // and sparks running up it
    float goldPatch = smoothstep(0.5, 0.82, noise(z * 0.003 + uTime * 0.035 + uPhase));
    col = mix(col, gold, goldPatch * 0.8 * smoothstep(0.05, 0.35, v) * (1.0 - smoothstep(0.65, 0.95, v)));
    col += gold * hem * 0.45;
    float spark = pow(noise(z * 0.45 + uTime * 1.7) * noise(z * 0.13 - v * 6.0 + uTime * 2.3), 6.0) * 9.0;
    vec3 c = col * k + gold * spark * body * foot * 0.6;
    gl_FragColor = vec4(c * uNight * uStrength, 1.0);
  }
`;

// The height the ribbons stand on at z: the track's height there, but taken as the highest point
// near it and smoothed, so the ribbons ramp up before each stage's climbing wall instead of jumping.
function baseHeights(zs) {
  const peak = zs.map((z) => {
    let m = -Infinity;
    for (let d = -140; d <= 140; d += 10) m = Math.max(m, trackY(z + d));
    return m;
  });
  return peak.map((_, i) => {
    let s = 0, n = 0;
    for (let j = Math.max(0, i - 8); j <= Math.min(peak.length - 1, i + 8); j++) { s += peak[j]; n++; }
    return s / n;
  });
}

// A path round the hub, `off` past its walls: from the north side of the track's west ribbons,
// round the west, south and east sides (rounded corners), back to the track's east ribbons (the
// north side over the track is left open). Points { x, z, nx, nz } (n: outward).
function hubPath(off, trackX) {
  const t = 24;
  const x1 = WORLD.halfX + t + off, z0 = WORLD.wallZ - t - off, z1 = WORLD.southZ + t + off;
  const r = Math.min(220, off + 60);
  const pts = [];
  const line = (ax, az, bx, bz, nx, nz) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / STEP));
    for (let i = 0; i < n; i++) pts.push({ x: ax + ((bx - ax) * i) / n, z: az + ((bz - az) * i) / n, nx, nz });
  };
  const arc = (cx, cz, a0, a1) => {
    const n = Math.max(2, Math.round((Math.abs(a1 - a0) * r) / STEP));
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      pts.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, nx: Math.cos(a), nz: Math.sin(a) });
    }
  };
  // (angles: 0 is +x, PI/2 is +z)
  line(-trackX, z0, -x1 + r, z0, 0, -1);
  arc(-x1 + r, z0 + r, -Math.PI / 2, -Math.PI);
  line(-x1, z0 + r, -x1, z1 - r, -1, 0);
  arc(-x1 + r, z1 - r, Math.PI, Math.PI / 2);
  line(-x1 + r, z1, x1 - r, z1, 0, 1);
  arc(x1 - r, z1 - r, Math.PI / 2, 0);
  line(x1, z1 - r, x1, z0 + r, 1, 0);
  arc(x1 - r, z0 + r, 0, -Math.PI / 2);
  line(x1 - r, z0, trackX, z0, 0, -1);
  return pts;
}

export class TrackAurora {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.visible = false;
    this.mats = [];
    // down the track, both sides
    const from = WORLD.wallZ - 20, to = WORLD.alleyEnd + 40;
    const zs = [];
    for (let z = from; z >= to; z -= STEP) zs.push(z);
    const base = baseHeights(zs);
    for (const [dist, rise, height, strength, phase] of TRACK_LAYERS) {
      for (const side of [-1, 1]) {
        const cols = zs.map((z, i) => ({ x: side * dist, z, y: base[i] + rise, nx: side, nz: 0, u: z }));
        this.ribbon(cols, height, strength, phase + (side > 0 ? 1.3 : 0));
      }
    }
    // round the starting place
    HUB_LAYERS.forEach(([off, rise, height, strength, phase], i) => {
      const trackX = TRACK_LAYERS[i][0];
      let u = 9000 + i * 7000;
      const pts = hubPath(off, trackX);
      const cols = pts.map((p, k) => {
        if (k) u += Math.hypot(p.x - pts[k - 1].x, p.z - pts[k - 1].z);
        return { x: p.x, z: p.z, y: rise, nx: p.nx, nz: p.nz, u };
      });
      this.ribbon(cols, height, strength, phase);
    });
    scene.add(this.group);
  }

  // one ribbon standing on a line of columns { x, y, z, nx, nz, u }, `height` tall
  ribbon(cols, height, strength, phase) {
    const n = cols.length;
    const pos = new Float32Array(n * 6), av = new Float32Array(n * 2), au = new Float32Array(n * 2), an = new Float32Array(n * 4);
    cols.forEach((c, i) => {
      pos.set([c.x, c.y, c.z, c.x, c.y + height, c.z], i * 6);
      av.set([0, 1], i * 2);
      au.set([c.u, c.u], i * 2);
      an.set([c.nx, c.nz, c.nx, c.nz], i * 4);
    });
    const index = [];
    for (let i = 0; i < n - 1; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      index.push(a, c, b, b, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aV', new THREE.BufferAttribute(av, 1));
    geo.setAttribute('aU', new THREE.BufferAttribute(au, 1));
    geo.setAttribute('aN', new THREE.BufferAttribute(an, 2));
    geo.setIndex(index);
    geo.computeBoundingSphere();
    const mat = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: {
        uTime: { value: 0 },
        uNight: { value: 0 },
        uPhase: { value: phase },
        uStrength: { value: strength },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;      // (the folds move it past its bounds; it is only a few meshes)
    mesh.renderOrder = -1;
    this.group.add(mesh);
    this.mats.push(mat);
  }

  // night: 0 by day .. 1 at full night
  update(dt, time, night) {
    const k = Math.max(0, Math.min(1, (night - 0.15) / 0.6));
    this.group.visible = k > 0.01;
    if (!this.group.visible) return;
    for (const m of this.mats) {
      m.uniforms.uTime.value = time;
      m.uniforms.uNight.value = k;
    }
  }

  dispose() {
    this.group.removeFromParent();
    this.group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  }
}
