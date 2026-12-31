// Real 3D shapes for the starting place: rounded boxes, turned posts, pipes, gears and tiled roofs, each with
// its own finish (wood with a grain, brushed metal, gold, stone, glossy paint, a light). A whole shop or
// machine becomes one mesh: the colours and finishes are in the vertices, one material draws them all.
//
//   const s = new Solid(); s.box(...).cyl(...); p.add(s.mesh());

import * as THREE from 'three';
import { snowy } from './materials.js';

// finish: [roughness, metalness, glow, grain] (grain > 0: wood; < 0: worn, like stone or old metal)
export const FINISH = {
  paint: [0.3, 0.1, 0, -0.12], plastic: [0.38, 0, 0, 0], matte: [0.85, 0, 0, 0], wood: [0.62, 0, 0, 1], stone: [0.9, 0, 0, -0.8],
  metal: [0.3, 0.85, 0, -0.3], gold: [0.2, 0.9, 0, 0], tile: [0.42, 0.05, 0, -0.35], ice: [0.14, 0.15, 0.06, -0.3], glow: [0.6, 0, 0.9, 0], rubber: [0.75, 0, 0, 0],
};

// what the metal and the paint mirror: a bright sky over a pale horizon and green ground
let envTex = null;
function skyMirror() {
  if (envTex) return envTex;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d'), sky = g.createLinearGradient(0, 0, 0, 128);
  [[0, '#5fa8ee'], [0.36, '#b4dcff'], [0.49, '#ffffff'], [0.52, '#8a9a80'], [1, '#48702e']].forEach(([t, col]) => sky.addColorStop(t, col));
  g.fillStyle = sky; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#ffffff';
  for (const [x, y, w, h] of [[20, 18, 46, 12], [104, 26, 34, 9], [176, 14, 52, 14]]) g.fillRect(x, y, w, h);
  envTex = new THREE.CanvasTexture(c);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;
  return envTex;
}

let solidMat = null, glassMat = null;
function solidMaterial() {
  if (solidMat) return solidMat;
  const m = snowy(new THREE.MeshStandardMaterial({ vertexColors: true, envMap: skyMirror(), envMapIntensity: 0.48 })), snow = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    snow(shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aFinish;\nattribute vec2 aGrain;\nvarying vec4 vFinish;\nvarying vec2 vGrain;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinish = aFinish;\nvGrain = aGrain;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vFinish;\nvarying vec2 vGrain;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float streak = 0.5;
        if (vFinish.w > 0.01) {
          float bend = snowNoise(vGrain * vec2(0.35, 0.8)) * 2.2;
          streak = snowNoise(vec2(vGrain.x * 0.5, vGrain.y * 6.0 + bend)) * 0.6 + snowNoise(vec2(vGrain.x * 1.4, vGrain.y * 17.0)) * 0.4;
          diffuseColor.rgb *= mix(1.0, 0.62 + 0.62 * streak, vFinish.w);
        } else if (vFinish.w < -0.01) {
          streak = snowNoise(vGrain * 1.3) * 0.55 + snowNoise(vGrain * 5.0) * 0.45;
          diffuseColor.rgb *= mix(1.0, 0.72 + 0.5 * streak, -vFinish.w);
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(vFinish.x + (streak - 0.5) * 0.25 * abs(vFinish.w), 0.05, 1.0);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vFinish.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vFinish.z;');
  };
  m.customProgramCacheKey = () => 'solid';
  m.dispose = () => {};   // (every shop and machine shares it: one that is rebuilt must not throw it away)
  return (solidMat = m);
}
export function glassMaterial() {
  return (glassMat ??= new THREE.MeshStandardMaterial({ color: '#d8f4ff', envMap: skyMirror(), envMapIntensity: 1, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.26, depthWrite: false }));
}
// the mirrored sky goes dark with the night (n: 0 day .. 1 night)
export function solidNight(n) {
  if (solidMat) solidMat.envMapIntensity = 0.48 - 0.34 * n;
  if (glassMat) glassMat.envMapIntensity = 1 - 0.7 * n;
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _o = new THREE.Vector3(), _c = new THREE.Color(), _n3 = new THREE.Matrix3();
const UP = new THREE.Vector3(0, 1, 0);

// a box w x h x d with its edges and corners rounded off by r
export function roundedBox(w, h, d, r) {
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), pos = g.attributes.position, nor = g.attributes.normal, half = [w / 2 - r, h / 2 - r, d / 2 - r];
  for (let i = 0; i < pos.count; i++) {
    const at = [pos.getX(i), pos.getY(i), pos.getZ(i)], dir = at.map((a) => (a > 0.4 ? 1 : a < -0.4 ? -1 : 0)), l = Math.hypot(...dir);
    nor.setXYZ(i, dir[0] / l, dir[1] / l, dir[2] / l);
    pos.setXYZ(i, ...at.map((a, k) => Math.sign(a) * half[k] + (dir[k] / l) * r));
  }
  return g;
}

export class Solid {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.fin = []; this.grain = []; this.idx = []; this.n = 0; }

  // any geometry, placed by a matrix. f: a FINISH name
  put(geo, matrix, color, f = 'paint') {
    const pos = geo.attributes.position, nor = geo.attributes.normal, F = FINISH[f], base = this.pos.length / 3;
    _c.set(color); _n3.getNormalMatrix(matrix);
    geo.computeBoundingBox();
    geo.boundingBox.getSize(_v);
    const long = _v.x >= _v.y && _v.x >= _v.z ? 0 : _v.y >= _v.z ? 1 : 2, shift = (this.n++ * 7.31) % 50;   // (the wood's grain runs along the longest side)
    for (let i = 0; i < pos.count; i++) {
      const at = [pos.getX(i), pos.getY(i), pos.getZ(i)];
      this.grain.push(at[long] + shift, at[(long + 1) % 3] + at[(long + 2) % 3] * 0.8 + shift);
      _v.fromArray(at).applyMatrix4(matrix); this.pos.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(nor, i).applyMatrix3(_n3).normalize(); this.nor.push(_v.x, _v.y, _v.z);
      this.col.push(_c.r, _c.g, _c.b); this.fin.push(...F);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) this.idx.push(base + geo.index.getX(i));
    else for (let i = 0; i < pos.count; i++) this.idx.push(base + i);
    geo.dispose();
    return this;
  }
  at(geo, x, y, z, color, { f, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
    return this.put(geo, _m.compose(_o.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _w.set(sx, sy, sz)), color, f);
  }

  // x, z: the middle, y: the bottom
  box(x, y, z, w, h, d, color, o = {}) {
    const least = Math.min(w, h, d);
    return this.at(roundedBox(w, h, d, Math.min(o.r ?? least * 0.18, least * 0.49)), x, y + h / 2, z, color, o);
  }
  // an upright post from y up; r2: its top's radius
  cyl(x, y, z, r, h, color, o = {}) { return this.at(new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.seg || 16), x, y + h / 2, z, color, o); }
  // a disc or button facing +z, its back at z
  disc(x, y, z, r, t, color, o = {}) { return this.at(new THREE.CylinderGeometry(o.r2 ?? r, r, t, o.seg || 20), x, y, z + t / 2, color, { ...o, rx: Math.PI / 2 }); }
  ball(x, y, z, r, color, o = {}) { return this.at(new THREE.SphereGeometry(r, o.seg || 16, Math.ceil((o.seg || 16) * 0.65)), x, y, z, color, o); }
  // a ring facing +z
  ring(x, y, z, R, t, color, o = {}) { return this.at(new THREE.TorusGeometry(R, t, t < 0.2 ? 5 : 10, o.seg || 32, o.arc), x, y, z, color, o); }
  rod(a, b, r, color, o = {}) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), dir = B.clone().sub(A), len = dir.length();
    _q.setFromUnitVectors(UP, dir.normalize());
    return this.put(new THREE.CylinderGeometry(o.r2 ?? r, r, len, o.seg || 10), _m.compose(A.add(B).multiplyScalar(0.5), _q, _w.set(1, 1, 1)), color, o.f);
  }
  // a pipe along points; bent: a smooth bend through them
  pipe(points, r, color, o = {}) {
    const curve = new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q)), !!o.closed, 'catmullrom', o.tension ?? 0.5);
    return this.at(new THREE.TubeGeometry(curve, o.steps || points.length * 7, r, o.seg || 10, !!o.closed), 0, 0, 0, color, o);
  }
  // a turned shape: [[radius, height], ...] from the bottom up
  lathe(x, y, z, profile, color, o = {}) { return this.at(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), o.seg || 20), x, y, z, color, o); }
  // an outline [[x, y], ...] cut out of a plate t thick, facing +z, its back at z
  plate(points, t, x, y, z, color, o = {}) {
    const shape = new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a, b))), bevel = o.bevel ?? t * 0.2;
    if (o.hole) shape.holes.push(new THREE.Path().absarc(0, 0, o.hole, 0, Math.PI * 2, true));
    return this.at(new THREE.ExtrudeGeometry(shape, { depth: t - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 12 }).translate(0, 0, bevel), x, y, z, color, o);
  }
  gear(x, y, z, r, teeth, t, color, o = {}) {
    const pts = [];
    for (let i = 0; i < teeth; i++) for (const [k, q] of [[0, 0.82], [0.22, 1], [0.5, 1], [0.72, 0.82]]) { const a = ((i + k) / teeth) * Math.PI * 2; pts.push([Math.cos(a) * r * q, Math.sin(a) * r * q]); }
    return this.plate(pts, t, x, y, z, color, { f: 'metal', hole: r * 0.24, ...o }).ring(x, y, z + t, r * 0.55, t * 0.16, color, { f: 'metal' });
  }
  // round-headed bolts in a plate's corners, facing +z
  bolts(x, y, z, w, h, color = '#c8ccd8', r = 0.22) {
    for (const s of [-1, 1]) for (const t of [-1, 1]) this.ball(x + (s * w) / 2, y + (t * h) / 2, z, r, color, { f: 'metal', seg: 8, sz: 0.6 });
    return this;
  }

  // A hipped roof of real tiles: w x d at the eaves (at y), tw x td at the top, h high. colors: the tiles'
  // columns in turn. trim: its ridges and corners.
  roof(y, w, d, tw, td, h, colors, { trim = '#ffc23a', under = '#6e3a1c', tile = 1.25, thick = 1 } = {}) {
    // the boards under the tiles
    const deck = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), dp = deck.attributes.position;
    for (let i = 0; i < dp.count; i++) { const top = dp.getY(i) > 0; dp.setXYZ(i, Math.sign(dp.getX(i)) * (top ? tw : w) * 0.5, top ? h : 0, Math.sign(dp.getZ(i)) * (top ? td : d) * 0.5); }
    deck.computeVertexNormals();
    this.at(deck, 0, y, 0, under, { f: 'wood' });
    for (const s of [-1, 1]) this.box(0, y - 0.55, (s * d) / 2, w + 0.5, 0.8, 0.5, under, { f: 'wood' }).box((s * w) / 2, y - 0.55, 0, 0.5, 0.8, d + 0.5, under, { f: 'wood' });
    for (const [ox, oz, eave, top, out, outTop] of [[0, 1, w, tw, d, td], [0, -1, w, tw, d, td], [1, 0, d, td, w, tw], [-1, 0, d, td, w, tw]]) {
      const run = (out - outTop) / 2, L = Math.hypot(run, h), n = Math.max(3, Math.round(eave / tile)), cw = eave / n;
      const Y = new THREE.Vector3((-ox * run) / L, h / L, (-oz * run) / L), Z = new THREE.Vector3((ox * h) / L, run / L, (oz * h) / L), X = Y.clone().cross(Z);
      for (let i = 0; i < n; i++) {
        const a = -eave / 2 + (i + 0.5) * cw, reach = eave === top ? 1 : Math.min(1, (eave / 2 - Math.abs(a)) / ((eave - top) / 2) + 0.06), rows = Math.max(1, Math.round((L * reach) / 1.9)), len = (L * reach) / rows;
        for (let j = 0; j < rows; j++) {
          const t = (j + 0.5) * len - 0.15, o = new THREE.Vector3((ox * out) / 2, y, (oz * out) / 2).addScaledVector(X, a).addScaledVector(Y, t).addScaledVector(Z, 0.05);
          _m.makeBasis(X, Y, Z).setPosition(o);
          this.put(new THREE.CylinderGeometry(cw * 0.43, cw * 0.54, len * 1.12, 6, 1, false, -Math.PI / 2, Math.PI), _m, colors[i % colors.length], 'tile');
        }
      }
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {   // the ridges down to turned-up corners
      const e = [(sx * w) / 2, y + 0.2, (sz * d) / 2], t = [(sx * tw) / 2, y + h + 0.2, (sz * td) / 2];
      this.pipe([t, [(e[0] + t[0]) / 2, (e[1] + t[1]) / 2 + 0.15, (e[2] + t[2]) / 2], [e[0], e[1] + 0.3 * thick, e[2]], [e[0] + sx * 0.9 * thick, e[1] + 1.3 * thick, e[2] + sz * 0.9 * thick]], 0.42 * thick, trim, { f: 'gold', steps: 14, seg: 8 });
      this.ball(e[0] + sx * 0.95 * thick, e[1] + 1.5 * thick, e[2] + sz * 0.95 * thick, 0.6 * thick, trim, { f: 'gold', seg: 10 });
    }
    return this.box(0, y + h - 0.1, 0, tw + 0.9 * thick, 0.8 * thick, td + 0.9 * thick, trim, { f: 'gold' });
  }

  mesh() {
    const g = new THREE.BufferGeometry();
    for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['color', this.col, 3], ['aFinish', this.fin, 4], ['aGrain', this.grain, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    g.setIndex(this.idx);
    const m = new THREE.Mesh(g, solidMaterial());
    m.castShadow = m.receiveShadow = true;
    m.userData.solid = true;   // (one mesh already: see flatten)
    return m;
  }
}
