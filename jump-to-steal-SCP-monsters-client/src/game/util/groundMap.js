// How high what lies on the ground really is, everywhere a player can walk: the plank trails, the
// walkways, the stalls' mats, the kerbs, the steps. The guide arrows lie on top of it, so none of them
// is ever hidden under something.
//
// Built once from the world's own meshes: every upward face no higher than LOW over the floor is drawn
// into a grid of CELL squares (each keeps the highest). Taller things (flowers, floating blocks, up to
// TALL) are walked round, not over: hides(x, z) is true near one, and the route keeps clear (guidePath.js).

import * as THREE from 'three';

const CELL = 2, LOW = 3, TALL = 6.5, ROOM = 5;   // ROOM: an arrow's half-width
const _p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], _box = new THREE.Box3();

export class GroundMap {
  // areas: [{ x0, x1, z0, z1 }]; objects: what to look at; floor(x, z): the floor's height there
  constructor(areas, objects, floor) {
    this.floor = floor;
    this.areas = areas.map((a) => {
      const w = Math.ceil((a.x1 - a.x0) / CELL) + 1, h = Math.ceil((a.z1 - a.z0) / CELL) + 1;
      return { ...a, w, h, up: new Float32Array(w * h), tall: new Uint8Array(w * h) };
    });
    for (const o of objects) { o.updateWorldMatrix(true, true); o.traverse((m) => this.add(m)); }
    // (and the room an arrow needs beside them)
    const n = Math.ceil(ROOM / CELL);
    for (const A of this.areas) {
      const near = new Uint8Array(A.tall.length);
      for (let j = 0; j < A.h; j++) for (let i = 0; i < A.w; i++) if (A.tall[j * A.w + i]) {
        for (let b = Math.max(0, j - n); b <= Math.min(A.h - 1, j + n); b++) for (let a = Math.max(0, i - n); a <= Math.min(A.w - 1, i + n); a++) near[b * A.w + a] = 1;
      }
      A.tall = near;
    }
  }

  hides(x, z) {
    for (const A of this.areas) if (x >= A.x0 && x <= A.x1 && z >= A.z0 && z <= A.z1) return A.tall[Math.round((z - A.z0) / CELL) * A.w + Math.round((x - A.x0) / CELL)] === 1;
    return false;
  }

  add(m) {
    const pos = m.isMesh && !m.isInstancedMesh && !m.isSkinnedMesh && m.geometry?.attributes.position;
    if (!pos || (Array.isArray(m.material) ? m.material[0] : m.material)?.transparent) return;
    _box.setFromBufferAttribute(pos).applyMatrix4(m.matrixWorld);
    const ix = m.geometry.index, n = ix ? ix.count : pos.count, [a, b, c] = _p;
    for (const A of this.areas) {
      if (_box.max.x < A.x0 || _box.min.x > A.x1 || _box.max.z < A.z0 || _box.min.z > A.z1) continue;
      for (let i = 0; i < n; i += 3) {
        for (let k = 0; k < 3; k++) _p[k].fromBufferAttribute(pos, ix ? ix.getX(i + k) : i + k).applyMatrix4(m.matrixWorld);
        const ux = b.x - a.x, uz = b.z - a.z, vx = c.x - a.x, vz = c.z - a.z, D = ux * vz - uz * vx;
        if (D > -0.02) continue;   // (upright, or facing down)
        const x0 = Math.max(0, Math.ceil((Math.min(a.x, b.x, c.x) - A.x0) / CELL)), x1 = Math.min(A.w - 1, Math.floor((Math.max(a.x, b.x, c.x) - A.x0) / CELL));
        const z0 = Math.max(0, Math.ceil((Math.min(a.z, b.z, c.z) - A.z0) / CELL)), z1 = Math.min(A.h - 1, Math.floor((Math.max(a.z, b.z, c.z) - A.z0) / CELL));
        for (let j = z0; j <= z1; j++) for (let k = x0; k <= x1; k++) {
          const px = A.x0 + k * CELL, pz = A.z0 + j * CELL, s = ((px - a.x) * vz - (pz - a.z) * vx) / D, t = (ux * (pz - a.z) - uz * (px - a.x)) / D;
          if (s < -0.001 || t < -0.001 || s + t > 1.001) continue;
          const up = a.y + s * (b.y - a.y) + t * (c.y - a.y) - this.floor(px, pz), at = j * A.w + k;
          if (up > LOW && up < TALL) A.tall[at] = 1;
          else if (up <= LOW && up > A.up[at]) A.up[at] = up;
        }
      }
    }
  }

  // the height of the highest thing lying under an arrow at (x, z) pointing along (dx, dz) (a unit
  // vector): `ahead` before it, `behind` it and `wide` to each side
  top(x, z, dx, dz, ahead, behind, wide) {
    const r = Math.max(ahead, behind, wide);
    let y = this.floor(x, z);
    for (const [f, s] of [[ahead, 0], [-behind, wide], [-behind, -wide], [0, wide], [0, -wide]]) y = Math.max(y, this.floor(x + dx * f - dz * s, z + dz * f + dx * s));
    for (const A of this.areas) {
      if (x < A.x0 || x > A.x1 || z < A.z0 || z > A.z1) continue;
      const i0 = Math.max(0, Math.floor((x - r - A.x0) / CELL)), i1 = Math.min(A.w - 1, Math.ceil((x + r - A.x0) / CELL));
      const j0 = Math.max(0, Math.floor((z - r - A.z0) / CELL)), j1 = Math.min(A.h - 1, Math.ceil((z + r - A.z0) / CELL));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const up = A.up[j * A.w + i];
        if (!up) continue;
        const gx = A.x0 + i * CELL, gz = A.z0 + j * CELL, f = (gx - x) * dx + (gz - z) * dz, s = Math.abs((gz - z) * dx - (gx - x) * dz);
        if (f <= ahead + CELL && f >= -behind - CELL && s <= wide + CELL) y = Math.max(y, this.floor(gx, gz) + up);
      }
      break;
    }
    return y;
  }
}
