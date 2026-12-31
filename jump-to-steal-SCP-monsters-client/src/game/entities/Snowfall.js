// The snow falling in the snow time: six-armed snowflakes, slowly turning, drifting down round the camera, swaying in a light
// wind, some near and big, most small. They hang in the world (they do not move with you): a box of
// flakes follows the camera and each one wraps round to the other side as it leaves the box. All of it
// is worked out on the graphics card in one draw call, and it is hidden when it is not snowing.
// No snow falls under the floors of your own frame (see setRoof).

import * as THREE from 'three';
import { canvasTexture } from '../util/canvasText.js';

const COUNT = { low: 700, medium: 1100, high: 1500, ultra: 1800 };
const BOX = [120, 76, 120];

// one snowflake: six arms with little branches. Red: the white flake, alpha: the flake and the blue edge
// round it (so it shows against white ground too)
function flakeTexture() {
  const c = document.createElement('canvas'), N = 128;
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.translate(N / 2, N / 2);
  g.lineCap = g.lineJoin = 'round';
  const draw = (color, w) => {
    g.strokeStyle = color; g.lineWidth = w;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.moveTo(0, 0); g.lineTo(0, -52);
      for (const [y, l] of [[-22, 13], [-37, 12]]) { g.moveTo(-l, y - l * 0.8); g.lineTo(0, y); g.lineTo(l, y - l * 0.8); }
      g.stroke();
      g.rotate(Math.PI / 3);
    }
  };
  draw('#000000', 17);
  draw('#ffffff', 8.5);
  const t = canvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

const vertex = /* glsl */ `
  attribute float aSeed;
  uniform float uTime, uK, uScale;
  uniform vec3 uCam;
  uniform vec4 uRoof;       // your frame: middle x, middle z, half width, half depth
  uniform vec3 uRoofTurn;   // cos, sin of the way it is turned; the height of its top floor
  varying float vA;
  varying vec2 vTurn;
  const vec3 B = vec3(${BOX.map((n) => n.toFixed(1)).join(', ')});
  void main() {
    float s = fract(aSeed * 7.31), t = uTime * (0.8 + s * 0.5);
    vec3 p = position * B;
    p.y -= uTime * (6.5 + s * 5.0);
    p.x += uTime * 1.6 + sin(t + aSeed * 40.0) * 1.4;
    p.z += uTime * 0.7 + cos(t * 0.8 + aSeed * 57.0) * 1.4;
    vec3 d = mod(p - uCam, B) - B * 0.5;       // round the camera
    vec3 w = uCam + d;
    vec2 r = w.xz - uRoof.xy;
    r = vec2(r.x * uRoofTurn.x - r.y * uRoofTurn.y, r.x * uRoofTurn.y + r.y * uRoofTurn.x);
    float under = step(abs(r.x), uRoof.z) * step(abs(r.y), uRoof.w) * step(w.y, uRoofTurn.z);
    vec4 mv = viewMatrix * vec4(w, 1.0);
    gl_Position = projectionMatrix * mv;
    float dist = length(d), size = 0.6 + 0.9 * s * s;
    float turn = aSeed * 6.283 + uTime * (s - 0.5) * 1.6;
    vTurn = vec2(cos(turn), sin(turn));
    // (thin at the edge of the box and right in front of the eye, so none pops in or fills the screen)
    vA = uK * (1.0 - under) * (1.0 - smoothstep(40.0, 59.0, length(d.xz))) * (1.0 - smoothstep(28.0, 37.0, abs(d.y))) * smoothstep(2.0, 7.0, dist);
    gl_PointSize = vA > 0.003 ? clamp(size * uScale / max(0.5, -mv.z), 5.0, 56.0) : 0.0;
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uColor;
  uniform sampler2D uFlake;
  varying float vA;
  varying vec2 vTurn;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    if (dot(p, p) > 0.25) discard;
    vec4 t = texture2D(uFlake, vec2(p.x * vTurn.x - p.y * vTurn.y, p.x * vTurn.y + p.y * vTurn.x) + 0.5);
    float a = t.a * vA;
    if (a < 0.02) discard;
    gl_FragColor = vec4(uColor * mix(vec3(0.22, 0.5, 0.86), vec3(1.0), t.r), a);
    #include <colorspace_fragment>
  }
`;

export class Snowfall {
  constructor(scene) {
    const n = COUNT.ultra, pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos.set([Math.random(), Math.random(), Math.random()], i * 3);
      seed[i] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    this.mat = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: {
        uFlake: { value: flakeTexture() }, uTime: { value: 0 }, uK: { value: 0 }, uScale: { value: 600 }, uCam: { value: new THREE.Vector3() }, uColor: { value: new THREE.Color('#ffffff') },
        uRoof: { value: new THREE.Vector4() }, uRoofTurn: { value: new THREE.Vector3(1, 0, -1e6) },
      },
      transparent: true,
      depthWrite: false,
      fog: false,
    });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    this.points.visible = true;   // (seen once while loading, so its shader is ready: see Game.prewarm)
    scene.add(this.points);
    this.setLevel('high');
  }

  // how many flakes: the effects' level (see Game.fxLevel)
  setLevel(level) { this.points.geometry.setDrawRange(0, COUNT[level] ?? COUNT.high); }

  // your frame: { x, z, ry }, its width and depth, its middle's local z, and how high its top floor is
  setRoof(c, width, depth, lz, top) {
    const cos = Math.cos(c.ry || 0), sin = Math.sin(c.ry || 0);
    this.mat.uniforms.uRoof.value.set(c.x + sin * lz, c.z + cos * lz, width / 2, depth / 2);
    this.mat.uniforms.uRoofTurn.value.set(cos, sin, top);
  }

  // k: 0 none .. 1 snowing; dark: 0 by day .. 1 at night; scale: pixels a unit takes up at distance 1
  update(dt, k, dark, camera, scale) {
    const u = this.mat.uniforms;
    this.points.visible = k > 0.01;
    if (!this.points.visible) return;
    u.uTime.value = (u.uTime.value + dt) % 3600;
    u.uK.value = k * 0.95;
    u.uScale.value = scale;
    u.uCam.value.copy(camera.position);
    u.uColor.value.setRGB(1 - 0.35 * dark, 1 - 0.3 * dark, 1 - 0.1 * dark);
  }
}
