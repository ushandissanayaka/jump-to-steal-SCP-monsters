// The protectors of the first two stages, like the reference video's: smooth, wet, living things (no toy blocks).
//
//   slime     SCP-999: a melting heap of orange pulp with arms of slime along the floor, black sockets round
//             burning eyes and a huge mouth full of fangs that opens wide in the chase
//   eyeball   SCP-636: a lumpy black furred ball that rolls along, eyes all round it, each blinking on its own
//
// BlockGuardian runs them like the others; each returns { own, top, pose(dt, time, guard) }: `own` means it has no
// legs of its blocks to walk on and moves itself. Built with its foot at 0, facing +z.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bones, spike } from './BlockKit.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const bell = (d, w) => Math.exp(-(d * d) / (w * w));

// ---------------------------------------------------------------- eyes that blink
// Any number of them in three draws: the balls, and the upper and lower lids (they close over the ball).
//   list: [{ at: [x, y, z], dir: [x, y, z], r, roll }]; c: { white, iris, pupil, lid }
const _o = new THREE.Object3D(), _m = new THREE.Matrix4(), _lid = new THREE.Matrix4(), _z = new THREE.Vector3();
class Eyes {
  constructor(parent, list, c, open = 0.75) {
    this.open = open;
    this.wide = 0;                                        // 1: wide open (it is angry)
    const cap = (r, a, color) => {
      const g = a ? new THREE.SphereGeometry(r, 20, 3, 0, Math.PI * 2, 0, a).rotateX(Math.PI / 2) : new THREE.SphereGeometry(r, r < 0.5 ? 8 : 20, r < 0.5 ? 6 : 12);
      const k = new THREE.Color(color), n = g.getAttribute('position').count, col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) col.set([k.r, k.g, k.b], i * 3);
      return g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    };
    this.list = list.map((e, i) => {
      _o.position.set(...e.at);
      _o.rotation.set(0, 0, 0);
      _o.lookAt(_z.set(...e.at).add(new THREE.Vector3(...e.dir)));
      _o.rotateZ(e.roll || 0);
      _o.scale.setScalar(e.r);
      _o.updateMatrix();
      return { m: _o.matrix.clone(), wait: 0.4 + i * 0.37 % 3, shut: 0 };
    });
    const balls = this.list.flatMap(({ m }) => [cap(1, 0, c.white), cap(1.015, 0.56, c.iris), cap(1.03, 0.3, c.pupil),
      cap(0.13, 0, '#ffffff').translate(0.2, 0.26, 0.92)].map((g) => g.applyMatrix4(m)));
    parent.add(new THREE.Mesh(mergeGeometries(balls), new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: '#666666'})));
    const mat = new THREE.MeshPhongMaterial({ color: c.lid, shininess: 40, specular: c.shine || '#333333', side: THREE.DoubleSide });
    this.lids = [0, Math.PI].map((from) => {
      const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1.1, 18, 5, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(from), mat, list.length);
      mesh.frustumCulled = false;
      parent.add(mesh);
      return mesh;
    });
    this.update(0);
  }

  update(dt) {
    const open = this.open + 0.3 * this.wide;
    this.list.forEach((e, i) => {
      e.wait -= dt;
      if (e.wait < 0) { e.shut += dt * 5.5; if (e.shut >= 1) { e.shut = 0; e.wait = Math.random() < 0.2 ? 0.08 : 1 + Math.random() * 3.4; } }
      const a = open * (1 - Math.min(1, Math.sin(e.shut * Math.PI) * 1.25));
      this.lids.forEach((mesh, k) => mesh.setMatrixAt(i, _m.multiplyMatrices(e.m, _lid.makeRotationX(k ? a * 0.72 : -a))));
    });
    for (const mesh of this.lids) mesh.instanceMatrix.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- stage 1: the slime
// its outline from the crown down to the floor: [height, how far out]
const HEAP = [[12.6, 0], [12.45, 1.5], [11.8, 3.1], [10.6, 4.3], [9, 5], [7.2, 5.5], [5.4, 6.1], [3.8, 7], [2.5, 8.1], [1.5, 9.2], [0.8, 9.9], [0.3, 10], [0, 9.3]];
// the arms of slime: [where round it, how wide, how far]
const ARMS = [[0.2, 0.17, 1.9], [0.72, 0.21, 3.6], [1.2, 0.15, 2.1], [1.7, 0.24, 4.3], [2.3, 0.17, 2.4], [2.85, 0.24, 3.9], [3.4, 0.16, 2.2], [3.95, 0.22, 3.7], [4.5, 0.22, 4.4], [5, 0.15, 2], [5.45, 0.21, 3.8], [5.95, 0.15, 2.3]];
// warts and drips on it: [round, height, size, how far out]
const WARTS = [[0.95, 6.4, 0.9, 1.3], [1.5, 8.6, 1, 1.4], [2.2, 5, 1.1, 1.3], [2.9, 8, 1.2, 1.4], [3.7, 6, 1, 1.5], [4.4, 9, 0.9, 1.2], [5, 5.4, 1.1, 1.5], [5.45, 7.4, 0.8, 1.2], [0.7, 3.4, 1, 1.2], [5.7, 3, 0.9, 1.2], [0.1, 2.6, 1.1, 0.9], [1.3, 3.6, 1, 1.2], [2.6, 10.4, 0.9, 1], [3.2, 3.8, 1.2, 1.3], [4.2, 3.2, 1, 1.2], [1.9, 7, 0.8, 1.2], [4.8, 7.6, 0.8, 1.1], [6, 1.8, 0.8, 0.8]];
const EYE = [2.35, 9.7], MOUTH = { y: 5.5, w: 4.1 };
const round = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// a point of the heap (u: 0 the crown .. 1 the floor; a: round it, 0 in front) with the mouth `gape` tall
function pulp(u, a, gape, out) {
  const k = u * (HEAP.length - 1), i = Math.min(HEAP.length - 2, Math.floor(k)), f = k - i;
  let y = HEAP[i][0] + (HEAP[i + 1][0] - HEAP[i][0]) * f, r = HEAP[i][1] + (HEAP[i + 1][1] - HEAP[i][1]) * f;
  const low = smooth(0.42, 0.85, u), mid = smooth(0.12, 0.4, u);
  let arm = 0;
  for (const [at, w, len] of ARMS) arm += len * bell(round(a, at), w);
  r += (arm - 0.9) * low * low;
  if (u < 0.92) y += arm * 0.32 * low * (1 - low * 0.55);
  // folds running down it, like melting wax
  const fold = 0.46 * Math.sin(a * 7 + Math.sin(y * 0.55) * 1.6) + 0.38 * Math.sin(a * 13 + 2 + y * 0.6) + 0.22 * Math.sin(y * 1.5 + a * 4);
  r += fold * mid;
  for (const [at, h, s, len] of WARTS) r += len * bell(round(a, at) * r, s) * bell(y - h, s * 1.3);
  let x = Math.sin(a) * r, z = Math.cos(a) * r, hole = 0, ring = 0, socket = 0;
  if (z > 0) {
    // the mouth, a wide grin sunk deep into it, a thick lip round it
    const e = Math.hypot(x / MOUTH.w, (y - MOUTH.y - x * x * 0.085) / gape);
    hole = 1 - smooth(0.78, 1.02, e); ring = bell(e - 1.17, 0.17);
    z += ring * 0.75 - hole * 3.4;
    // the eyes' sockets, a heavy brow over each
    const d = Math.hypot(Math.abs(x) - EYE[0], (y - EYE[1]) * 1.05);
    socket = 1 - smooth(1.5, 2.05, d);
    z += bell(d - 2.3, 0.45) * (y > EYE[1] ? 0.75 : 0.2) - socket * 0.35;
  }
  return Object.assign(out, { x, y, z, fold, hole, ring, socket });
}

function heap(gape) {
  const N = 128, M = 72, pos = [], col = [], idx = [], p = {}, c = new THREE.Color();
  const top = new THREE.Color('#ffbe1c'), base = new THREE.Color('#ff6a0c'), deep = new THREE.Color('#d83c04'), black = new THREE.Color('#0c0709'), maw = new THREE.Color('#5a0410');
  for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) {
    pulp(j / M, (i / N) * Math.PI * 2, gape, p);
    pos.push(p.x, p.y, p.z);
    c.copy(base).lerp(top, smooth(0.5, 11, p.y)).lerp(deep, clamp(-p.fold * 0.75)).lerp(maw, smooth(0.05, 0.5, p.hole)).lerp(black, Math.max(p.socket, smooth(0.6, 1, p.hole) * 0.75));
    col.push(c.r, c.g, c.b);
    if (j < M) { const a = j * N + i, b = j * N + ((i + 1) % N); idx.push(a, a + N, b, b, a + N, b + N); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// how far out (z) its front is at (x, y): where a tooth or an eye goes
function front(x, y, gape) {
  const p = {};
  let best = 9, z = 5;
  for (let j = 10; j < 60; j++) for (let i = -34; i <= 34; i++) {
    pulp(j / 72, i * 0.03, gape, p);
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < best) { best = d; z = p.z; }
  }
  return z;
}

export function slime(body) {
  const SHUT = 1.7, WIDE = 2.8, geo = heap(SHUT), open = heap(WIDE);
  geo.morphAttributes.position = [open.getAttribute('position')];
  geo.morphAttributes.normal = [open.getAttribute('normal')];
  const mat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 75, specular: '#5a4028', emissive: '#ff6a00', emissiveIntensity: 0.1 });
  // its skirts of slime creep and swell (its face stays still)
  const flow = { value: 0 };
  mat.onBeforeCompile = (s) => {
    s.uniforms.uFlow = flow;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uFlow;')
      .replace('#include <morphtarget_vertex>', `#include <morphtarget_vertex>
        float skirt = 1.0 - smoothstep(0.5, 4.5, position.y), way = atan(position.x, position.z);
        transformed.xz *= 1.0 + skirt * (0.05 * sin(uFlow * 2.6 + way * 3.0) + 0.03 * sin(uFlow * 4.1 - way * 5.0));`);
  };
  const skin = new THREE.Mesh(geo, mat);
  skin.updateMorphTargets();
  skin.castShadow = skin.receiveShadow = true;
  body.add(skin);
  // the fangs: big uneven ones along both lips
  const upper = [], lower = [];
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.8, bow = MOUTH.y + x * x * 0.085, edge = Math.sqrt(1 - (x / MOUTH.w) ** 2) * SHUT * 0.98;
    const z = front(x, bow + edge + 0.35, SHUT) - 0.65, zl = front(x, bow - edge - 0.35, SHUT) - 1.1;
    spike(upper, x, bow + edge + 0.15, z, 0.44, i % 2 ? 1.25 : 1.9, [0, -1, 0.05]);
    if (Math.abs(i) < 4) spike(lower, x + 0.4, bow - edge - 0.15, zl, 0.4, i % 2 ? 1.5 : 0.95, [0, 1, 0.05]);
  }
  const up = bones(upper), low = bones(lower), tongue = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshPhongMaterial({ color: '#e8284a', shininess: 90, specular: '#885560' }));
  tongue.scale.set(2, 0.5, 1.7);
  tongue.position.set(0, MOUTH.y - 1.25, front(0, MOUTH.y - SHUT - 0.35, SHUT) - 2.1);
  body.add(up, low, tongue);
  const ez = front(EYE[0], EYE[1], SHUT) - 0.25;
  const eyes = new Eyes(body, [-1, 1].map((s) => ({ at: [s * EYE[0], EYE[1], ez], dir: [s * 0.3, -0.05, 1], r: s < 0 ? 1.3 : 1.15, roll: s * 0.3 })), { white: '#fff3b0', iris: '#ff2a0a', pupil: '#0a0406', lid: '#2a0c06' }, 0.8);
  let gape = 0, beat = 0;
  return {
    own: true, top: 12.8,
    pose(dt, time, g) {
      flow.value = time;
      eyes.wide = g.rage;
      eyes.update(dt);
      // it drags itself along: it swells up, then slumps forward
      beat += dt * (2.4 + 5 * g.stride + 4 * g.rage);
      const s = Math.sin(beat), hit = Math.sin(g.strike * Math.PI), k = 0.035 + 0.05 * g.stride + 0.03 * g.rage;
      const tall = 1 + s * k + hit * 0.2;
      body.scale.set(1 / Math.sqrt(tall), tall, 1 / Math.sqrt(tall));
      body.rotation.set(g.stride * (0.03 + 0.04 * s) + 0.08 * g.rage + hit * 0.18, Math.sin(beat * 0.5) * 0.06, Math.sin(beat * 0.5) * 0.035);
      const want = clamp(0.12 + 0.1 * Math.sin(time * 1.7) + g.rage * (0.65 + 0.3 * Math.sin(time * 9)) + hit);
      gape += (want - gape) * Math.min(1, dt * 12);
      skin.morphTargetInfluences[0] = gape;
      up.position.y = gape * (WIDE - SHUT); low.position.y = -up.position.y; tongue.position.y = MOUTH.y - 1.25 - up.position.y * 0.8;
    },
  };
}

// ---------------------------------------------------------------- stage 2: the ball of eyes
export function eyeball(body) {
  const R = 8, GOLD = Math.PI * (3 - Math.sqrt(5)), dir = new THREE.Vector3();
  const spread = (n, wob = 0) => Array.from({ length: n }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * GOLD + 0.6;
    return new THREE.Vector3(Math.sin(a) * r + Math.sin(i * 5.1) * wob, y + Math.sin(i * 3.7) * wob, Math.cos(a) * r + Math.cos(i * 4.3) * wob).normalize();
  });
  const looks = spread(17, 0.1), lumps = spread(46, 0.12);
  // its skin: lumps all over, and a swollen bag round every eye
  const far = (d) => {
    let r = R - 0.5;
    lumps.forEach((l, i) => { r += (0.55 + 0.4 * Math.sin(i * 2.3)) * bell(d.angleTo(l), 0.23); });
    let bag = 0;
    for (const e of looks) bag = Math.max(bag, bell(d.angleTo(e), 0.36));
    return r + bag * 1.1;
  };
  const N = 96, M = 64, pos = [], col = [], idx = [], c = new THREE.Color(), dark = new THREE.Color('#08080d'), lit = new THREE.Color('#2b2c3c');
  for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) {
    const t = (j / M) * Math.PI, a = (i / N) * Math.PI * 2;
    dir.set(Math.sin(t) * Math.sin(a), Math.cos(t), Math.sin(t) * Math.cos(a));
    const r = far(dir);
    pos.push(dir.x * r, dir.y * r, dir.z * r);
    c.copy(dark).lerp(lit, smooth(R - 0.5, R + 1.2, r));
    col.push(c.r, c.g, c.b);
    if (j < M) { const p = j * N + i, q = j * N + ((i + 1) % N); idx.push(p, p + N, q, q, p + N, q + N); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const ball = new THREE.Group(), skin = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 28, specular: '#3a3c52' }));
  skin.castShadow = skin.receiveShadow = true;
  // tufts of stiff black fur between the eyes
  const fur = [];
  spread(260, 0.06).forEach((d, i) => {
    if (looks.some((e) => e.angleTo(d) < 0.42)) return;
    const r = far(d) - 0.35;
    spike(fur, d.x * r, d.y * r, d.z * r, 0.42, 1.2 + (i % 3) * 0.4, [d.x + Math.sin(i) * 0.45, d.y - 0.2, d.z + Math.cos(i) * 0.45]);
  });
  ball.add(skin, bones(fur, '#101018'));
  const eyes = new Eyes(ball, looks.map((d, i) => {
    const size = 2 + (i % 3) * 0.35, r = far(d) - size * 0.86;
    return { at: [d.x * r, d.y * r, d.z * r], dir: [d.x, d.y, d.z], r: size, roll: Math.sin(i * 2.7) * 0.7 };
  }), { white: '#f2ecff', iris: '#08080c', pupil: '#08080c', lid: '#15151d', shine: '#3a3c52' }, 0.62);
  const mid = R + 0.4;
  ball.position.y = mid;
  body.add(ball);
  let beat = 0;
  return {
    own: true, top: R * 2 + 1.4,
    pose(dt, time, g) {
      eyes.wide = g.rage;
      eyes.update(dt);
      // it rolls by the ground it covers; standing, it rocks a little; in the chase it bounds
      ball.rotation.x = (ball.rotation.x + (g.speed * dt) / (mid * g.size)) % (Math.PI * 2);
      ball.rotation.z = Math.sin(time * 1.1) * 0.12;
      beat += dt * (3 + g.rage * 6);
      const hop = Math.abs(Math.sin(beat)) * g.rage, hit = Math.sin(g.strike * Math.PI), tall = 1 + 0.02 * Math.sin(time * 2.4) + 0.12 * (hop - 0.5) * g.rage - hit * 0.12;
      body.position.y = hop * 2;
      body.scale.set(1 / Math.sqrt(tall), tall, 1 / Math.sqrt(tall));
      body.position.z = hit * 2.5;
    },
  };
}
