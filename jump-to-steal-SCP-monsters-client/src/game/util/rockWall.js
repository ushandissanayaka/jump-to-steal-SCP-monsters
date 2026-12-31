// The walls round the starting place and down the track: rows of big rough-hewn rock blocks, each its own length,
// tone and chiselled face, with dark gaps between them. They stay in sight far off (see misty in materials.js).

import * as THREE from 'three';
import { misty } from './materials.js';
import { canvasTexture } from './canvasText.js';

export const ROCK_DEEP = 3;      // how far the gaps go in behind the blocks' faces
const TONES = ['#8a3222', '#752619', '#9a3e2b', '#6a2320', '#7f2f2b', '#5e1d18', '#8b3a34'].map((c) => new THREE.Color(c));
const GAP = new THREE.Color('#2a0c0a');
const _c = new THREE.Color();

let mat = null;
function rockMaterial() {
  if (mat) return mat;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const g = cv.getContext('2d');
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#ececec'; g.fillRect(0, 0, 256, 256);
  // (whatever crosses an edge comes in again on the other side)
  const wrap = (draw) => { for (const x of [-256, 0, 256]) for (const y of [-256, 0, 256]) { g.save(); g.translate(x, y); draw(); g.restore(); } };
  for (let i = 0; i < 150; i++) {
    const x = rnd() * 256, y = rnd() * 256, r = 4 + rnd() * 20, q = rnd() * 3, light = rnd() < 0.5;
    wrap(() => { g.fillStyle = light ? 'rgba(255,255,255,0.22)' : 'rgba(90,70,80,0.13)'; g.beginPath(); g.ellipse(x, y, r, r * 0.55, q, 0, 7); g.fill(); });
  }
  for (let i = 0; i < 420; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(50,30,40,0.28)' : 'rgba(255,255,255,0.4)'; g.fillRect(rnd() * 254, rnd() * 254, 2, 2); }
  for (let i = 0; i < 9; i++) {
    const pts = [[rnd() * 256, rnd() * 256]];
    for (let k = 0; k < 4; k++) pts.push([pts[k][0] + (rnd() - 0.5) * 60, pts[k][1] + (rnd() - 0.3) * 40]);
    wrap(() => { g.strokeStyle = 'rgba(50,20,25,0.4)'; g.lineWidth = 2; g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x, y)); g.stroke(); });
  }
  const map = canvasTexture(cv);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return (mat = misty(new THREE.MeshLambertMaterial({ map, vertexColors: true })));
}

// Several faces of rock as one mesh. Its origin is on the floor; a face is given from there.
export class RockWall {
  constructor(seed = 1) {
    this.seed = 1 + (Math.abs(Math.round(seed * 97)) % 2147483000);
    this.pos = []; this.nor = []; this.uv = []; this.col = []; this.up = [];
  }

  rnd() { return (this.seed = (this.seed * 16807) % 2147483647) / 2147483647; }

  // (x, z): the middle of the face's foot; n: the way it looks, [x, z]; len long, h high; size: the blocks' size
  face(x, z, [nx, nz], len, h, size = 1) {
    const rx = nz, rz = -nx;                              // (to the right, looking at it)
    const at = (u, y, d) => [x + rx * u + nx * d, y, z + rz * u + nz * d];
    const tri = (a, b, c, color, k = 1) => {
      const [A, B, C] = [at(...a), at(...b), at(...c)];
      const p = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], q = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l = Math.hypot(...n) || 1;
      [[a, A], [b, B], [c, C]].forEach(([s, P]) => {
        this.pos.push(...P); this.nor.push(n[0] / l, n[1] / l, n[2] / l); this.uv.push(s[0] / 17, s[1] / 17);
        this.col.push(color.r * k, color.g * k, color.b * k); this.up.push(P[1]);
      });
    };
    const L = len / 2, D = -ROCK_DEEP;
    tri([-L, 0, D], [L, 0, D], [L, h, D], GAP); tri([-L, 0, D], [L, h, D], [-L, h, D], GAP);
    const rows = Math.max(1, Math.round(h / (9.5 * size))), rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let u = -L;
      while (u < L - 0.01) {
        let w = (10 + this.rnd() * 11) * size;
        if (L - u - w < 7 * size) w = L - u;
        // (now and then two flat ones where one would be)
        const parts = this.rnd() < 0.16 && w > 11 * size ? [[0, 0.5], [0.5, 1]] : [[0, 1]];
        for (const [a, b] of parts) this.block(tri, u + 0.22, u + w - 0.22, (r + a) * rh + 0.2, (r + b) * rh - 0.2, D);
        u += w;
      }
    }
    return this;
  }

  // one block: its sides slope in to a face of four planes round a point, no two alike
  block(tri, u0, u1, y0, y1, D) {
    const R = (k) => this.rnd() * k, out = -R(1.1), b = Math.min(1.3, (y1 - y0) * 0.2);
    const foot = [[u0, y0, D], [u1, y0, D], [u1, y1, D], [u0, y1, D]];
    const top = [[u0 + b * (0.5 + R(1)), y0 + b * (0.5 + R(1))], [u1 - b * (0.5 + R(1)), y0 + b * (0.5 + R(1))], [u1 - b * (0.5 + R(1)), y1 - b * (0.5 + R(1))], [u0 + b * (0.5 + R(1)), y1 - b * (0.5 + R(1))]]
      .map(([u, y]) => [u, y, Math.min(-0.1, out - R(0.9))]);
    const peak = [u0 + (u1 - u0) * (0.3 + R(0.4)), y0 + (y1 - y0) * (0.35 + R(0.3)), Math.min(0, out + 0.2)];
    const color = _c.copy(TONES[Math.floor(R(TONES.length))]).multiplyScalar(0.88 + R(0.24));
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      tri(top[i], top[j], peak, color, 0.96 + R(0.1));
      const k = i === 2 ? 1.12 : i === 0 ? 0.55 : 0.75;   // (lit along the top edge, dark under it)
      tri(foot[i], foot[j], top[j], color, k); tri(foot[i], top[j], top[i], color, k);
    }
  }

  mesh() {
    const g = new THREE.BufferGeometry();
    for (const [name, list, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['uv', this.uv, 2], ['color', this.col, 3], ['aUp', this.up, 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
    const m = new THREE.Mesh(g, rockMaterial());
    m.receiveShadow = true;
    m.userData.far = true;
    return m;
  }
}
