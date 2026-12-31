// The cage "Jail Guards for 15s" drops over a guardian: dark steel bars with a floor and a roof, as wide and
// tall as the guardian it holds. It falls from above, stands while the time runs, and goes up again.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';

const STEEL = '#3a3f4c', EDGE = '#23262f', BOLT = '#8a93a6';
let mat = null;

export class GuardCage {
  constructor(scene, guard) {
    this.scene = scene;
    this.guard = guard;
    const w = Math.min(46, Math.max(16, (guard.width || 16) + 7)), h = (guard.height || 24) + 5, v = new Voxels();
    for (const y of [0, h - 1.6]) {
      for (const s of [-1, 1]) {
        v.box(0, y, (s * w) / 2, w + 1.8, 1.6, 1.8, EDGE, { plain: true });
        v.box((s * w) / 2, y, 0, 1.8, 1.6, w - 1.8, EDGE, { plain: true });
        for (const t of [-1, 1]) v.box((s * w) / 2, y + 0.3, (t * w) / 2, 2.5, 1, 2.5, BOLT, { plain: true });
      }
    }
    const n = Math.max(4, Math.round(w / 4.4));
    for (let i = 0; i <= n; i++) {
      const k = -w / 2 + (w * i) / n;
      v.box(k, h - 1.2, 0, 0.8, 0.8, w, STEEL, { plain: true });                 // (the roof)
      for (const s of [-1, 1]) {
        v.box(k, 1, (s * w) / 2, 0.85, h - 2, 0.85, STEEL, { plain: true });
        if (i && i < n) v.box((s * w) / 2, 1, k, 0.85, h - 2, 0.85, STEEL, { plain: true });
      }
    }
    mat ||= new THREE.MeshLambertMaterial({ vertexColors: true });
    this.mesh = new THREE.Mesh(v.geometry(), mat);
    this.mesh.visible = false;
    scene.add(this.mesh);
    this.fall = 0;      // 0 high above .. 1 down on the floor
  }

  // on: the guardian is locked in; true while any of the cage is to be seen
  update(dt, time, on, far) {
    const g = this.guard.group;
    this.fall = Math.min(1, Math.max(0, this.fall + (on ? dt * 3.2 : -dt * 1.8)));
    this.mesh.visible = this.fall > 0 && !far;
    if (!this.mesh.visible) return this.fall > 0;
    if (on) this.at = [g.position.x, this.guard.feetY ?? g.position.y - 1, g.position.z, g.rotation.y];
    const [x, y, z, r] = this.at || [g.position.x, g.position.y, g.position.z, 0];
    // (it rattles now and then: the guardian wants out)
    const shake = on && this.fall >= 1 ? Math.max(0, Math.sin(time * 1.7)) ** 6 * Math.sin(time * 46) * 0.012 : 0;
    this.mesh.position.set(x, y + (1 - this.fall ** 2) * 46, z);
    this.mesh.rotation.set(0, r, shake);
    return true;
  }

  dispose() { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); }
}
