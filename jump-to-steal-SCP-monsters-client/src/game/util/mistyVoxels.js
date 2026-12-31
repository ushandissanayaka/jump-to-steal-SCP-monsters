// The walls' grass tops: drawn much further than the rest of the world (see misty in materials.js).

import * as THREE from 'three';
import { Voxels } from './bake.js';
import { trackY } from './trackHeight.js';

const CHUNK = 240;                // a chunk's length along z

// Boxes of toy blocks that also carry their height over the floor (floor: see box), by chunk and side.
export class MistyVoxels {
  constructor() { this.chunks = new Map(); }
  box(x, y, z, w, h, d, color, opts = {}) {
    const key = `${x < 0 ? 0 : 1}|${Math.floor(z / CHUNK)}`;
    let c = this.chunks.get(key);
    if (!c) { this.chunks.set(key, (c = new Voxels())); c.up = []; }
    const from = c.positions.length, floor = opts.floor ?? trackY(z);
    c.box(x, y, z, w, h, d, color, opts);
    for (let i = from + 1; i < c.positions.length; i += 3) c.up.push(c.positions[i] - floor);
    return this;
  }
  geometries() {
    return [...this.chunks.values()].map((c) => { const g = c.geometry(); g.setAttribute('aUp', new THREE.Float32BufferAttribute(c.up, 1)); return g; });
  }
}
