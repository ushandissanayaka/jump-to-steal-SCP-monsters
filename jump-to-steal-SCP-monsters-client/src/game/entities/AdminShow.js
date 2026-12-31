// What the Admin Machine brings into the plaza (systems/Machines.js starts it): a crowd of dancing
// characters, a rain of cash to catch, or treasure chests to find. One at a time; it goes away by itself.

import * as THREE from 'three';
import { WORLD } from '../../shared/gameData.js';
import { InviteDancer } from './InviteDancer.js';
import { RAIN_BRICKS, CHESTS } from '../../shared/machineCatalog.js';

const DANCERS = ['Giggle Grin', 'Stringling', 'Grabby Clump', 'Hog Butcher', 'Sunny Stare', 'Octo Man', 'Patch Bunny', 'Swamp Toad'];
// open floor of the plaza, clear of the shops: [x, z] from the middle of the track's mouth
const CHEST_AT = [[-20, 24], [30, 30], [100, 24], [170, 34], [235, 30], [320, 36], [-150, 34], [-215, 30], [-300, 36], [-380, 30]];
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), v3 = new THREE.Vector3();
const lit = (color, glow = 0.25) => new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: glow });

function chest() {
  const g = new THREE.Group();
  const put = (w, h, d, y, mat, z = 0, x = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); g.add(m); return m; };
  const wood = lit('#8a4a1c'), gold = lit('#ffc81e', 0.5), purple = lit('#8a2af0', 0.4);
  put(7, 3.6, 4.6, 1.8, wood); put(7.2, 2, 4.8, 4.6, purple);
  for (const x of [-3.1, 0, 3.1]) put(0.8, 5.9, 5, 2.95, gold, 0, x);
  put(7.4, 0.5, 5, 3.6, gold); put(1.4, 1.6, 0.5, 3.4, gold, 2.6);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.2, 60, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe14a', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = 30; g.add(beam);
  return g;
}

export class AdminShow {
  constructor(scene) { this.scene = scene; this.on = null; }

  start(id, secs, at) {
    this.stop();
    this.on = id; this.left = secs; this.t = 0;
    const root = this.root = new THREE.Group();
    // (out on the open floor in front of the shops)
    const z = Math.max(WORLD.wallZ + 66, Math.min(at.z, WORLD.wallZ + 96));
    if (id === 'party') {
      this.dancers = DANCERS.map((name, i) => {
        const d = new InviteDancer(name, 0), a = (i / DANCERS.length) * Math.PI * 2;
        d.root.position.set(at.x + Math.cos(a) * 21, 0, z + Math.sin(a) * 16);
        d.root.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a) * 0.8);
        root.add(d.root);
        return d;
      });
    } else if (id === 'rain') {
      const mesh = this.bricks = new THREE.InstancedMesh(new THREE.BoxGeometry(5, 1.7, 2.8), lit('#2fc452', 0.35), RAIN_BRICKS);
      const band = this.bands = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 1.85, 2.95), lit('#ffa81a', 0.4), RAIN_BRICKS);
      mesh.frustumCulled = band.frustumCulled = false;
      root.add(mesh, band);
      this.drops = Array.from({ length: RAIN_BRICKS }, (_, i) => ({
        x: at.x + (Math.random() - 0.5) * 130, z: z + (Math.random() - 0.5) * 60, y: 70, wait: (i / RAIN_BRICKS) * (secs - 14), r: Math.random() * 6, got: false,
      }));
    } else {
      this.chests = CHEST_AT.slice(0, CHESTS).map(([x, dz], i) => { const g = chest(); g.position.set(x, 0, WORLD.wallZ + 40 + dz); g.rotation.y = i * 1.3; root.add(g); return g; });
    }
    this.scene.add(root);
  }

  // what the player (p; null: not here) touched this frame: { cash: bricks, chests: chests } or null
  update(dt, p) {
    if (!this.on) return null;
    this.t += dt; this.left -= dt;
    let cash = 0, chests = 0;
    if (this.on === 'party') for (const d of this.dancers) { d.update(dt); d.root.scale.setScalar(Math.min(1, this.t * 2, Math.max(0.01, this.left * 2))); }
    if (this.on === 'rain') {
      this.drops.forEach((d, i) => {
        const falling = this.t > d.wait;
        if (falling && !d.got) {
          d.y = Math.max(1.6, d.y - 34 * dt);
          d.r += dt * (d.y > 1.7 ? 3 : 1.2);
          if (p && Math.hypot(p.x - d.x, p.z - d.z) < 6 && d.y < p.y + 10) { d.got = true; cash++; }
        }
        const seen = falling && !d.got;
        m4.compose(v3.set(d.x, seen ? d.y : -500, d.z), q.setFromEuler(e3.set(d.y > 1.7 ? d.r * 0.6 : 0, d.r, 0)), one);
        this.bricks.setMatrixAt(i, m4); this.bands.setMatrixAt(i, m4);
      });
      this.bricks.instanceMatrix.needsUpdate = this.bands.instanceMatrix.needsUpdate = true;
    }
    if (this.on === 'treasure') {
      for (const c of this.chests) {
        if (!c.visible) continue;
        c.position.y = 0.6 + Math.abs(Math.sin(this.t * 2.4 + c.position.x)) * 1.4;
        c.rotation.y += dt * 0.7;
        if (p && Math.hypot(p.x - c.position.x, p.z - c.position.z) < 8) { c.visible = false; chests++; }
      }
    }
    const done = this.left <= 0 || (this.on === 'rain' && this.drops.every((d) => d.got)) || (this.on === 'treasure' && this.chests.every((c) => !c.visible));
    if (done) this.stop();
    return cash || chests ? { cash, chests } : null;
  }

  stop() {
    if (!this.on) return;
    this.scene.remove(this.root);
    // (the dancers' shapes are shared with the lobby's: only what was made here is thrown away)
    if (this.on !== 'party') this.root.traverse((m) => { m.geometry?.dispose(); m.material?.dispose?.(); });
    this.bricks?.dispose(); this.bands?.dispose();
    this.root = this.dancers = this.drops = this.chests = this.bricks = this.bands = this.on = null;
  }
}
