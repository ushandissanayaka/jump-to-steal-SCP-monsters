// The dream smoke: a dark sky of black and ash smoke with red, orange and yellow fire glowing in it, high over the whole game, the starting place and the track
// all the way to its end, open only over the frames (every plot has clear sky above it). It lies in sheets one
// over another, folding and mixing slowly while its colours melt into each other, and long veils hang out of
// it, pouring from top to bottom. Embers come and go in it, and stars rain out of it: each one falls all the way
// to the ground, going out and lighting up again as it falls; one in ten is a quick shooting star with a tail.
//
// It keeps the same height (OVER) over the floor everywhere: on the track it climbs with the stages, sweeping
// up ahead of every wall. Its light falls on everything below in the same colours (see smokeLight in materials.js).
//
// Past the smoke lies a layer of clouds: puffy banks of mist over it and all round it, sinking behind the walls
// on every side, so the smoke melts into cloud instead of ending in the open sky.
//
// One mesh of clouds and one of puffs, one of sheets drawn in 1 to 3 layers, one of veils, one of points; everything moves on the graphics
// card. The noise is a small tiling picture, so it stays cheap.

import * as THREE from 'three';
import { WORLD, PLOT, PLOT_COUNT } from '../../shared/gameData.js';
import { trackY } from '../util/trackHeight.js';
import { SMOKE_COLOR, smokeTime, smokeGlow, mistFar } from '../util/materials.js';

export const OVER = 215;    // from the floor to the smoke (the walls are 56 to 117 tall)
const VEIL = 92;            // how far the veils hang down
const EDGE = 240;           // the smoke reaches this far past the walls, thinning out
const LAYER_GAP = 24;       // between two sheets
const CLOUD_UP = 75;        // the clouds lie this far over the smoke
const CLOUD_OUT = 1150;     // ... reach this far past the walls
const CLOUD_DROP = 330;     // ... and sink this much on the way out

// how high the smoke lies at z: the floor's height, taken ahead of every step up and smoothed
const heights = new Map();
export function smokeY(z) {
  const at = (i) => {
    if (!heights.has(i)) { let m = 0; for (let d = -100; d <= 100; d += 10) m = Math.max(m, trackY(i * 10 + d)); heights.set(i, m); }
    return heights.get(i);
  };
  const smooth = (i) => { let s = 0; for (let j = -9; j <= 9; j++) s += at(i + j); return s / 19; };
  const i = Math.floor(z / 10), f = z / 10 - i;
  return OVER + smooth(i) * (1 - f) + smooth(i + 1) * f;
}

// where the smoke is: over the starting place and the track, soft at the edges, not over the frames
// (one opening over the whole row of frames, at their biggest)
const HOLE = { z: PLOT.z + PLOT.backMax / 2, hx: ((PLOT_COUNT - 1) / 2) * (PLOT.width + PLOT.gap) + PLOT.width / 2, hz: (PLOT.depth + PLOT.backMax) / 2 };
const HUB = { z: (WORLD.southZ + WORLD.wallZ) / 2, hx: WORLD.halfX + EDGE, hz: (WORLD.southZ - WORLD.wallZ) / 2 + EDGE };
const TRACK = { z: (WORLD.alleyEnd + WORLD.wallZ) / 2 + 30, hx: WORLD.alleyHalf + EDGE, hz: (WORLD.wallZ - WORLD.alleyEnd) / 2 + EDGE };
const boxDist = (x, z, b) => { const a = Math.abs(x) - b.hx, c = Math.abs(z - b.z) - b.hz; return Math.hypot(Math.max(a, 0), Math.max(c, 0)) + Math.min(Math.max(a, c), 0); };
const overFrame = (x, z) => boxDist(x, z, HOLE) < 12;
const f1 = (n) => n.toFixed(1);
const COVER = /* glsl */ `
  float boxDist(vec2 p, vec2 h) { vec2 e = abs(p) - h; return length(max(e, 0.0)) + min(max(e.x, e.y), 0.0); }
  float cover(vec2 p, float rag) {
    float d = min(boxDist(p - vec2(0.0, ${f1(HUB.z)}), vec2(${f1(HUB.hx)}, ${f1(HUB.hz)})), boxDist(p - vec2(0.0, ${f1(TRACK.z)}), vec2(${f1(TRACK.hx)}, ${f1(TRACK.hz)})));
    float hole = boxDist(p - vec2(0.0, ${f1(HOLE.z)}), vec2(${f1(HOLE.hx)}, ${f1(HOLE.hz)}));
    return (1.0 - smoothstep(-${f1(EDGE * 0.8)}, 0.0, d + rag * 110.0)) * smoothstep(0.0, 42.0, hole + rag * 24.0);
  }
`;

// Four soft tiling noises in one picture (r, g: billows; b: fine wisps; a: slow swells)
function noiseTexture() {
  const N = 256, data = new Uint8Array(N * N * 4);
  let seed = 4711;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const layer = (first, octaves, channel) => {
    const sum = new Float32Array(N * N);
    let amp = 1, cells = first;
    for (let o = 0; o < octaves; o++, cells *= 2, amp *= 0.5) {
      const grid = Float32Array.from({ length: cells * cells }, rnd), k = cells / N;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const gx = x * k, gy = y * k, ix = Math.floor(gx), iy = Math.floor(gy), s = (t) => t * t * t * (t * (t * 6 - 15) + 10), fx = s(gx - ix), fy = s(gy - iy);
        const at = (a, b) => grid[((iy + b) % cells) * cells + ((ix + a) % cells)];
        sum[y * N + x] += amp * ((at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy);
      }
    }
    let lo = Infinity, hi = -Infinity;
    for (const v of sum) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    for (let i = 0; i < sum.length; i++) data[i * 4 + channel] = ((sum[i] - lo) / (hi - lo)) * 255;
  };
  layer(4, 3, 0); layer(4, 3, 1); layer(8, 4, 2); layer(2, 3, 3);
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

const FADE = /* glsl */ `
  uniform float uMistFar;
  float farFade(float d) { return 1.0 - smoothstep(uMistFar * 0.35, uMistFar * 0.92, d); }
`;
const FACING = 'smoothstep(0.03, 0.35, abs(dot(normalize(cross(dFdx(vP), dFdy(vP)) + 1e-7), normalize(cameraPosition - vP))))';   // (a fold seen edge on is not a bright line)
const NEAR = 'smoothstep(6.0, 70.0, vDist)';   // (it thins out round you when a high jump takes you up into it)
const sheetVertex = /* glsl */ `
  uniform float uTime, uLayer;
  varying vec3 vP;
  varying float vDist;
  void main() {
    vec3 p = position;
    p.y += (uLayer - 1.0) * ${f1(LAYER_GAP)} + sin(p.x * 0.013 + uTime * 0.21 + uLayer * 2.0) * 7.0 + sin(p.z * 0.017 - uTime * 0.26 + uLayer) * 6.0;
    vP = p;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    vDist = length(mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
// what both share: a = slow wide smoke, b and c = smaller ones pushed about by it -> thickness, brighter veils, colour
const MIX = /* glsl */ `
  uniform sampler2D uNoise;
  uniform float uTime, uLayer, uNight, uDense;
  varying vec3 vP;
  varying float vDist;
  ${SMOKE_COLOR}
  ${FADE}
  ${COVER}
  vec4 smoke(float d, float silk, float hue, float blend, float far) {
    vec3 col = mix(smokeColor(vP.xz, uTime, hue), smokeColor(vP.xz, uTime, hue + 0.17), smoothstep(0.2, 0.8, blend));
    // where it burns, its finest veils are yellow; the black and the ash stay dark
    float burn = smoothstep(0.15, 0.7, col.r - col.b);
    col = mix(col, vec3(1.0, 0.80, 0.28), silk * 0.55 * burn) + vec3(0.10, 0.095, 0.095) * silk * (1.0 - burn);
    col *= 0.7 + 0.5 * smoothstep(0.2, 0.8, blend);
    float alpha = (1.0 - exp(-d * uDense * 1.55)) * far;
    // (by day it covers a little of the sky behind it, at night it shines)
    vec3 shine = col * (silk * 0.3 + 0.35) * min(d, 1.0) * far * mix(0.08, 0.3, uNight);
    return vec4(col * alpha * mix(1.0, 0.8, uNight) + shine, alpha * mix(0.98, 0.86, uNight));
  }
`;
const sheetFragment = /* glsl */ `
  ${MIX}
  void main() {
    float far = farFade(vDist);
    if (far < 0.004) discard;
    vec2 p = vP.xz / 860.0 + vec2(uLayer * 0.37, uLayer * 0.61);
    float t = uTime * (0.0085 + 0.002 * uLayer);
    vec4 a = texture2D(uNoise, p * 0.8 + vec2(t * 0.4, -t * 0.7));
    float in_ = cover(vP.xz, a.b - 0.5);
    if (in_ < 0.004) discard;
    vec2 push = (a.rg - 0.5) * 0.46;
    vec4 b = texture2D(uNoise, p * 1.7 + push + vec2(-t * 0.5, -t * 1.3));
    vec4 c = texture2D(uNoise, p * 2.9 - push.yx * 1.2 + b.rg * 0.2 + vec2(t * 0.6, -t * 1.9));
    float swell = smoothstep(0.15, 0.8, texture2D(uNoise, p * 0.45 + vec2(-t * 0.5, t * 0.4)).a);
    float billow = b.r * 0.6 + c.g * 0.4, silk = pow(1.0 - abs(2.0 * c.r - 1.0), 3.0) * 0.55 + pow(1.0 - abs(2.0 * b.g - 1.0), 3.5) * 0.45;
    float d = (0.3 + 0.95 * smoothstep(0.14, 0.66, billow + silk * 0.12 + (c.b - 0.5) * 0.14)) * (0.66 + 0.5 * swell) * in_ * ${NEAR};
    gl_FragColor = smoke(d, silk, push.x * 1.1 + (b.g - 0.5) * 0.34 + uLayer * 0.07, c.g, far);
  }
`;
const veilVertex = /* glsl */ `
  attribute vec3 aAt;      // how far along, how far up (0 foot .. 1 in the smoke), its ends (0 .. 1)
  attribute vec2 aN;
  uniform float uTime;
  varying vec3 vAt, vP;
  varying float vDist;
  void main() {
    vec3 p = position;
    float loose = 1.0 - 0.45 * aAt.y;   // (it swings most at its foot)
    p.xz += aN * (sin(aAt.x * 0.012 + uTime * 0.17) * 24.0 + (sin(aAt.x * 0.031 - uTime * 0.29) * 8.0 + sin(aAt.x * 0.07 + uTime * 0.41) * 2.5) * loose);
    p.y += sin(aAt.x * 0.024 + uTime * 0.23) * 12.0 * (1.0 - aAt.y);
    vAt = aAt; vP = p;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    vDist = length(mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const veilFragment = /* glsl */ `
  varying vec3 vAt;
  ${MIX}
  void main() {
    float far = farFade(vDist);
    if (far < 0.004) discard;
    vec2 p = vec2(vAt.x / 480.0, vP.y / 330.0);
    float t = uTime * 0.02;
    // it pours down (its picture is read ever higher up), pushed about by a slower, wider smoke
    vec4 a = texture2D(uNoise, p * vec2(1.0, 0.7) + vec2(t * 0.35, t * 0.8));
    vec2 push = (a.rg - 0.5) * 0.34;
    vec4 b = texture2D(uNoise, p * vec2(2.0, 0.8) + push + vec2(-t * 0.3, t * 1.7));
    vec4 c = texture2D(uNoise, p * vec2(3.2, 1.0) - push.yx * 1.1 + b.rg * 0.16 + vec2(t * 0.25, t * 2.5));
    float swell = smoothstep(0.2, 0.75, texture2D(uNoise, vec2(p.x * 0.9, t * 0.5)).a);
    float v = vAt.y, shape = smoothstep(0.02, 0.85, v + (b.b - 0.5) * 0.4) * (1.0 - smoothstep(0.82, 1.0, v));
    float billow = b.r * 0.6 + c.g * 0.4, silk = pow(1.0 - abs(2.0 * c.r - 1.0), 3.0) * 0.55 + pow(1.0 - abs(2.0 * b.g - 1.0), 3.5) * 0.45;
    float d = smoothstep(0.06, 0.6, billow + silk * 0.14) * shape * (0.5 + 0.75 * swell) * cover(vP.xz, 0.0) * vAt.z * ${NEAR} * ${FACING};
    if (d < 0.003) discard;
    gl_FragColor = smoke(d, silk, push.x * 1.1 + (b.g - 0.5) * 0.34 + v * 0.16 + 0.1, c.g, far);
  }
`;

const starVertex = /* glsl */ `
  attribute vec4 aSeed;    // x, y: its place across and up, z: its own clock, w: what it is and how big
  uniform float uTime, uScale;
  varying float vA, vKind, vTurn;   // vKind: 0 an ember, 1 a falling star, 2 a shooting star
  varying vec3 vCol;
  ${FADE}
  float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  void main() {
    vKind = step(0.25, aSeed.w) + step(0.9, aSeed.w);
    float ember = step(vKind, 0.5), shoot = step(1.5, vKind);
    // one life after another: each time it comes back somewhere else
    float secs = mix(mix(8.0, 15.0, aSeed.z), mix(2.6, 4.6, aSeed.z), shoot);
    float clock = uTime / secs + aSeed.z * 17.0 + aSeed.x * 5.0, life = fract(clock), n = floor(clock);
    float r1 = hash(aSeed.x * 91.0 + n), r2 = hash(aSeed.y * 57.0 + n * 1.7), swirl = uTime * 0.5 + aSeed.z * 40.0;
    vec3 p = position;
    // an ember hangs about in the smoke; a star falls out of it, all the way down to the ground
    p.y += mix(12.0 - life * ${f1(OVER + 14)}, mix(26.0, -60.0, r1) - life * 20.0, ember);
    p.xz += (vec2(r2, hash(r1 + r2)) - 0.5) * 46.0 + vec2(sin(swirl), cos(swirl * 0.83)) * 5.0 * (1.0 - shoot);
    vec4 mv = viewMatrix * vec4(p, 1.0);
    float dist = -mv.z;
    // it goes out and lights up again, over and over, each at its own pace
    float wave = sin(uTime * (2.2 + 4.0 * aSeed.x) + aSeed.y * 50.0);
    float blink = mix(mix(0.03 + 0.97 * smoothstep(-0.45, 0.55, wave), 0.72 + 0.28 * wave, ember), 0.8 + 0.2 * wave, shoot);
    float shown = mix(smoothstep(0.0, 0.06, life) * (1.0 - smoothstep(0.94, 1.0, life)), pow(sin(life * 3.14159), 1.6), ember);
    vA = shown * blink * farFade(dist) * smoothstep(8.0, 30.0, dist);
    vTurn = (aSeed.y * 1.2 + uTime * 0.25 * (aSeed.x - 0.5)) * (1.0 - shoot);
    vec3 warm = r1 < 0.45 ? vec3(1.0, 0.86, 0.42) : (r1 < 0.75 ? vec3(1.0, 0.58, 0.16) : (r1 < 0.88 ? vec3(1.0, 0.26, 0.12) : vec3(1.0, 0.96, 0.86)));
    vCol = mix(warm, vec3(1.0, 0.42, 0.10), ember * 0.6);
    float size = ember > 0.5 ? 2.2 + aSeed.w * 6.0 : (shoot > 0.5 ? 34.0 : 6.0 + (aSeed.w - 0.25) * 9.0);
    gl_PointSize = vA < 0.01 ? 0.0 : clamp(size * mix(0.75 + 0.25 * blink, 1.0, shoot) * uScale / max(1.0, dist), 2.0, mix(80.0, 190.0, shoot));
    gl_Position = vA < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
  }
`;
const starFragment = /* glsl */ `
  uniform float uNight;
  varying float vA, vKind, vTurn;
  varying vec3 vCol;
  void main() {
    vec2 q = gl_PointCoord * 2.0 - 1.0;
    float k;
    if (vKind > 1.5) {
      // a shooting star: a bright head low down, its tail thinning out above it
      vec2 h = q - vec2(0.0, 0.72);
      float up = clamp(-h.y / 1.6, 0.0, 1.0);
      float tail = step(h.y, 0.0) * exp(-abs(h.x) * mix(26.0, 60.0, up)) * pow(1.0 - up, 1.8);
      h = abs(h);
      k = tail * 0.9 + exp(-dot(h, h) * 260.0) * 1.2 + (exp(-h.x * 60.0) * exp(-h.y * 11.0) + exp(-h.y * 60.0) * exp(-h.x * 11.0)) * 0.7 * (1.0 - smoothstep(0.15, 0.27, max(h.x, h.y)));
    } else {
      float r = length(q);
      if (r > 1.0) discard;
      float edge = 1.0 - smoothstep(0.55, 1.0, r), dust = exp(-r * r * 5.0);
      float c = cos(vTurn), s = sin(vTurn);
      q = abs(mat2(c, -s, s, c) * q);
      // four thin rays, a bright heart
      float rays = exp(-q.x * 15.0) * exp(-q.y * 2.4) + exp(-q.y * 15.0) * exp(-q.x * 2.4);
      k = mix(dust, rays + exp(-r * r * 22.0) + dust * 0.26, vKind) * edge;
    }
    k = min(k * vA, 1.3);
    if (k < 0.004) discard;
    gl_FragColor = vec4(mix(vCol, vec3(1.0, 0.98, 0.9), clamp(k - 0.45, 0.0, 1.0)) * k * mix(1.0, 1.2, uNight), k * mix(0.6, 0.25, uNight));
  }
`;

// a cloud's colour (black and ash), from its shade to its bright side, by day, in the snow and at night
const CLOUD_COLOR = /* glsl */ `
  uniform float uNight, uSnow;
  vec3 cloudColor(float light) {
    vec3 day = mix(vec3(0.07, 0.055, 0.06), vec3(0.34, 0.30, 0.30), light), snow = mix(vec3(0.14, 0.13, 0.14), vec3(0.46, 0.44, 0.45), light), night = mix(vec3(0.03, 0.025, 0.03), vec3(0.20, 0.17, 0.18), light);
    return mix(mix(day, snow, uSnow), night, uNight);
  }
`;
// the puffs: soft round heaps of cloud past the walls, always turned to you
const puffVertex = /* glsl */ `
  attribute vec4 aPuff;    // x, y, z: its middle, w: its size
  attribute vec2 aRand;
  uniform float uTime;
  varying vec2 vQ, vRand;
  varying float vDist;
  varying vec3 vMid;
  void main() {
    vec3 mid = aPuff.xyz + vec3(sin(uTime * 0.05 + aRand.x * 40.0) * 26.0, sin(uTime * 0.09 + aRand.y * 40.0) * 8.0, cos(uTime * 0.04 + aRand.y * 30.0) * 26.0);
    vec4 mv = viewMatrix * vec4(mid, 1.0);
    vDist = length(mv.xyz);
    mv.xy += position.xy * aPuff.w * vec2(1.5, 0.8);
    vQ = position.xy * 2.0; vRand = aRand; vMid = mid;
    gl_Position = projectionMatrix * mv;
  }
`;
const puffFragment = /* glsl */ `
  uniform sampler2D uNoise;
  uniform float uTime, uPuff;
  varying vec2 vQ, vRand;
  varying float vDist;
  varying vec3 vMid;
  ${SMOKE_COLOR}
  ${CLOUD_COLOR}
  float heap(vec2 q) {
    vec2 p = q * vec2(0.30, 0.17) + vRand * 7.0, drift = vec2(uTime * 0.003, -uTime * 0.0016);
    float a = texture2D(uNoise, p + drift).r, b = texture2D(uNoise, p * 2.3 + a * 0.12 - drift).b;
    return a * 0.62 + b * 0.38 + 0.62 - dot(q, q) * 1.15 - max(0.0, -q.y - 0.25) * 0.5;
  }
  void main() {
    if (dot(vQ, vQ) > 0.98) discard;
    float d = heap(vQ), alpha = smoothstep(0.42, 0.98, d) * (1.0 - smoothstep(0.7, 1.0, length(vQ)));
    alpha *= 0.86 * uPuff * (1.0 - smoothstep(1500.0, 2600.0, vDist)) * smoothstep(60.0, 220.0, vDist);
    if (alpha < 0.004) discard;
    float light = clamp(0.52 + (d - heap(vQ + vec2(0.10, 0.26))) * 0.9 + vQ.y * 0.3, 0.0, 1.0);
    vec3 col = mix(cloudColor(light), smokeColor(vMid.xz, uTime, 0.08) * mix(1.0, 0.65, uNight), 0.10 + 0.2 * smoothstep(-0.2, 0.9, vQ.y));
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;
const cloudVertex = /* glsl */ `
  attribute float aOut;    // 0 over the game .. 1 at the clouds' far edge
  uniform float uTime;
  varying vec3 vP;
  varying float vDist, vOut;
  void main() {
    vec3 p = position;
    p.y += sin(p.x * 0.006 + uTime * 0.08) * 14.0 + sin(p.z * 0.007 - uTime * 0.07) * 12.0;
    vP = p; vOut = aOut;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    vDist = length(mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const cloudFragment = /* glsl */ `
  uniform sampler2D uNoise;
  uniform float uTime;
  varying vec3 vP;
  varying float vDist, vOut;
  ${SMOKE_COLOR}
  ${CLOUD_COLOR}
  ${COVER}
  // how thick the cloud is at p: great banks, puffs on them, a curly edge
  float puff(vec2 p, vec2 drift) {
    vec4 a = texture2D(uNoise, p * 0.55 + drift * 0.6);
    vec4 b = texture2D(uNoise, p * 1.5 + (a.rg - 0.5) * 0.12 + drift);
    float c = texture2D(uNoise, p * 4.2 + drift * 1.7).b;
    return a.a * 0.42 + b.r * 0.4 + c * 0.18;
  }
  void main() {
    float edge = (1.0 - smoothstep(0.72, 1.0, vOut)) * (1.0 - smoothstep(1500.0, 2600.0, vDist)) * ${NEAR};
    float hole = boxDist(vP.xz - vec2(0.0, ${f1(HOLE.z)}), vec2(${f1(HOLE.hx)}, ${f1(HOLE.hz)}));   // (clear sky over the frames)
    edge *= smoothstep(10.0, 110.0, hole);
    // (seen edge on the layer would end in a straight line, like a hill: it thins out there, and the puffs take over)
    edge *= smoothstep(0.015, 0.24, abs(dot(normalize(cross(dFdx(vP), dFdy(vP)) + 1e-7), normalize(cameraPosition - vP))));
    if (edge < 0.004) discard;
    vec2 p = vP.xz / 1050.0, drift = vec2(uTime * 0.0022, uTime * 0.0013);
    float d = puff(p, drift), lit = puff(p + vec2(0.022, -0.034), drift);   // (and a little nearer the sun)
    // thickest just past the smoke; over it, open enough that the sky still shows here and there
    float thick = mix(0.40, 0.27, smoothstep(0.0, 0.25, vOut));
    float body = smoothstep(thick, thick + 0.26, d), mist = 0.34 * smoothstep(0.03, 0.3, vOut);
    float alpha = clamp(body * 0.95 + mist * (1.0 - body), 0.0, 0.96) * edge;
    float light = clamp(0.62 + (d - lit) * 3.4 + (1.0 - body) * 0.3, 0.0, 1.0);   // bright rims, soft shade below
    vec3 col = cloudColor(light);
    // the smoke's colours glow into the clouds next to it
    col = mix(col, smokeColor(vP.xz, uTime, 0.08) * mix(1.0, 0.62, uNight), 0.3 * (1.0 - smoothstep(0.05, 0.5, vOut)));
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

const LAYERS = { rescue: 1, lite: 1, low: 1, medium: 2, high: 3 }, STARS = { rescue: 0.25, lite: 0.35, low: 0.45, medium: 0.7, high: 1 }, PUFFS = { rescue: 0.16, lite: 0.24, low: 0.3, medium: 0.6, high: 1 };
const DENSE = [1.35, 0.95, 0.75];   // (fewer layers: each a little thicker, so it looks as full)

// a flat grid over x -hx .. hx, z z0 .. z1, lying at the smoke's height
function sheet(pos, idx, hx, z0, z1, step) {
  const nx = Math.ceil((hx * 2) / 45), nz = Math.ceil((z1 - z0) / step), base = pos.length / 3;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const z = z0 + ((z1 - z0) * j) / nz; pos.push(-hx + (hx * 2 * i) / nx, smokeY(z), z); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = base + j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
}

export class DreamSmoke {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.name = 'dreamSmoke';
    scene.add(this.group);
    const { wallZ, southZ, alleyEnd, halfX, alleyHalf } = WORLD, seam = wallZ - EDGE;
    // (colour already times alpha: it can cover and shine at once)
    const blend = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
    const noise = { value: noiseTexture() };
    this.night = { value: 0 }; this.dense = { value: 1 }; this.scale = { value: 600 };
    const shared = { uTime: smokeTime, uMistFar: mistFar, uNight: this.night, uNoise: noise, uDense: this.dense };
    const show = (o, order) => { o.frustumCulled = false; o.renderOrder = order; this.group.add(o); return o; };   // (before the names and signs in front of it)

    // the clouds: over everything, bending down past the walls on every side
    const cp = [], co = [], ci = [], X = halfX + CLOUD_OUT, z0 = alleyEnd - CLOUD_OUT, z1 = southZ + CLOUD_OUT, cols = 44, rows = 130;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
      const x = -X + (X * 2 * i) / cols, z = z0 + ((z1 - z0) * j) / rows;
      const out = Math.min(1, Math.max(0, Math.min(boxDist(x, z, { z: (southZ + wallZ) / 2, hx: halfX, hz: (southZ - wallZ) / 2 }), boxDist(x, z, { z: (alleyEnd + wallZ) / 2, hx: alleyHalf, hz: (wallZ - alleyEnd) / 2 }))) / CLOUD_OUT);
      const s = Math.min(1, out / 0.8);
      cp.push(x, smokeY(z) + CLOUD_UP - CLOUD_DROP * s * s * (3 - 2 * s), z); co.push(out);
      if (i < cols && j < rows) { const a = j * (cols + 1) + i, b = a + cols + 1; ci.push(a, b, a + 1, b, b + 1, a + 1); }
    }
    const cg = new THREE.BufferGeometry();
    cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3));
    cg.setAttribute('aOut', new THREE.Float32BufferAttribute(co, 1));
    cg.setIndex(ci);
    this.snow = { value: 0 };
    this.clouds = show(new THREE.Mesh(cg, new THREE.ShaderMaterial({ ...blend, uniforms: { ...shared, uSnow: this.snow }, vertexShader: cloudVertex, fragmentShader: cloudFragment })), -4);

    // the puffs: heaps of cloud just past the walls, round the starting place and up both sides of the track
    const puffs = [], add = (x, z) => puffs.push([x, smokeY(z) - OVER + 80 + Math.random() * 190, z, 230 + Math.random() * 230]), away = () => 130 + Math.random() ** 1.4 * 520, every = 30;
    for (let x = -halfX - 200; x < halfX + 200; x += every) add(x, southZ + away());
    for (let z = wallZ - 60; z < southZ + 200; z += every) for (const s of [-1, 1]) add(s * (halfX + away()), z);
    for (let z = wallZ - 160; z > alleyEnd - 300; z -= every) for (const s of [-1, 1]) add(s * (alleyHalf + away()), z);
    for (let x = -alleyHalf - 200; x < alleyHalf + 200; x += every) add(x, alleyEnd - away());
    puffs.sort(() => Math.random() - 0.5);   // (so fewer of them are still spread evenly)
    const pg = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1);
    pg.setAttribute('position', quad.attributes.position); pg.setIndex(quad.index);
    pg.setAttribute('aPuff', new THREE.InstancedBufferAttribute(new Float32Array(puffs.flat()), 4));
    pg.setAttribute('aRand', new THREE.InstancedBufferAttribute(Float32Array.from({ length: puffs.length * 2 }, Math.random), 2));
    this.puffCount = pg.instanceCount = puffs.length;
    this.puffs = show(new THREE.Mesh(pg, new THREE.ShaderMaterial({ ...blend, uniforms: { ...shared, uSnow: this.snow, uPuff: (this.puffDense = { value: 1 }) }, vertexShader: puffVertex, fragmentShader: puffFragment })), -3.8);

    // the sheets: over the starting place, then on over the track (finer: it climbs)
    const pos = [], idx = [];
    sheet(pos, idx, halfX + EDGE, seam, southZ + EDGE, 45);
    sheet(pos, idx, alleyHalf + EDGE, alleyEnd - EDGE, seam, 14);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    this.layers = [1, 0, 2].map((k, i) => show(new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...blend, uniforms: { ...shared, uLayer: { value: k } }, vertexShader: sheetVertex, fragmentShader: sheetFragment })), -3 + i * 0.1));

    // the veils: two down the whole track, three across the starting place
    const vp = [], va = [], vn = [], vi = [];
    const veil = (ax, az, bx, bz, from) => {
      const len = Math.hypot(bx - ax, bz - az), n = Math.round(len / 9), R = 5, nx = (bz - az) / len, nz = -(bx - ax) / len;
      for (let i = 0; i <= n; i++) {
        const k = i / n, x = ax + (bx - ax) * k, z = az + (bz - az) * k, top = smokeY(z) + 6, end = Math.min(1, (Math.min(k, 1 - k) * len) / 90);
        for (let r = 0; r <= R; r++) { vp.push(x, top - VEIL * (1 - r / R), z); va.push(from + k * len, r / R, end); vn.push(nx, nz); }
        if (i < n) for (let r = 0; r < R; r++) { const a = vp.length / 3 - R - 1 + r, b = a + R + 1; vi.push(a, b, a + 1, b, b + 1, a + 1); }
      }
    };
    for (const s of [-1, 1]) veil(s * 100, wallZ + 60, s * 100, alleyEnd, s * 700 + 900);
    veil(-halfX, wallZ + 20, halfX, wallZ + 20, 5000); veil(halfX, 60, -halfX, 60, 7000);
    const vg = new THREE.BufferGeometry();
    vg.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3));
    vg.setAttribute('aAt', new THREE.Float32BufferAttribute(va, 3));
    vg.setAttribute('aN', new THREE.Float32BufferAttribute(vn, 2));
    vg.setIndex(vi);
    this.veils = show(new THREE.Mesh(vg, new THREE.ShaderMaterial({ ...blend, uniforms: { ...shared, uLayer: { value: 1 } }, vertexShader: veilVertex, fragmentShader: veilFragment })), -2.6);

    // the dust and the stars, in no order (so fewer of them are still spread evenly); none over the frames
    const hubArea = halfX * 2 * (southZ - wallZ), trackArea = alleyHalf * 2 * (wallZ - alleyEnd), count = this.count = 5200, sp = new Float32Array(count * 3), ss = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      let x, z;
      do {
        const hub = Math.random() < hubArea / (hubArea + trackArea);
        x = (Math.random() * 2 - 1) * (hub ? halfX : alleyHalf); z = hub ? wallZ + Math.random() * (southZ - wallZ) : alleyEnd + Math.random() * (wallZ - alleyEnd);
      } while (overFrame(x, z));
      sp.set([x, smokeY(z), z], i * 3); ss.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    sg.setAttribute('aSeed', new THREE.BufferAttribute(ss, 4));
    this.stars = show(new THREE.Points(sg, new THREE.ShaderMaterial({ ...blend, uniforms: { ...shared, uScale: this.scale }, vertexShader: starVertex, fragmentShader: starFragment })), -2.5);
    this.setLevel('high');
  }

  // the effects level: fewer layers, puffs and stars on weaker devices
  setLevel(level) {
    const k = LAYERS[level] || 3;
    this.layers.forEach((m, i) => { m.visible = i < k; });
    this.dense.value = DENSE[k - 1];
    this.puffs.geometry.instanceCount = Math.round(this.puffCount * (PUFFS[level] || 1));
    this.puffDense.value = { rescue: 1.2, lite: 1.15, low: 1.12, medium: 1.05 }[level] || 1;
    this.veils.visible = level !== 'rescue';
    this.clouds.visible = k > 1;   // (the layer over the smoke is hardly seen through it: weak devices keep the puffs only)
    this.stars.geometry.setDrawRange(0, Math.round(this.count * (STARS[level] || 1)));
  }

  // night, snow: how much of each it is, 0 .. 1; pixels: the picture's height
  update(dt, night, pixels, snow = 0) {
    this.snow.value = snow;
    smokeTime.value += Math.min(dt, 0.1);
    this.night.value = night;
    smokeGlow.value = 0.42 + 0.85 * night;   // (its light on the ground)
    if (pixels) this.scale.value = pixels * 0.7;
  }
}
