// A character's stomp on the frame's floor: a ring of dust and light racing out over the floor, a
// cracked patch flashing under the foot, and bits of the floor jumping up and falling back. Small
// and quick (half a second), a few meshes, sized by the character.

import * as THREE from 'three';

const CHIPS = { low: 3, medium: 5, high: 8, ultra: 10 };
const chipGeo = new THREE.BoxGeometry(1, 1, 1);

let _ring = null;
function ringTexture() {
  if (_ring) return _ring;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 34, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,0)');
  gr.addColorStop(0.72, 'rgba(255,255,255,0.75)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  _ring = new THREE.CanvasTexture(c);
  _ring.colorSpace = THREE.SRGBColorSpace;
  return _ring;
}

export class StompFx {
  // x, y, z: where the foot lands; k: the character's size (scale / 2.3); color: the frame's glow;
  // floorColor: the chips' colour; level: the effects tier
  constructor(scene, { x, y, z, k = 1, color = '#ffe14a', floorColor = '#8a8a98', level = 'high' }) {
    this.scene = scene;
    this.t = 0;
    this.k = k;
    this.group = new THREE.Group();
    this.group.position.set(x, y + 0.15, z);
    scene.add(this.group);
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
    this.ringMat = new THREE.MeshBasicMaterial({ map: ringTexture(), color, ...add });
    this.ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.ringMat);
    this.ring.rotation.x = -Math.PI / 2;
    this.dustMat = new THREE.MeshBasicMaterial({ map: ringTexture(), color: '#e8e0d0', transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.6 });
    this.dust = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.dustMat);
    this.dust.rotation.x = -Math.PI / 2;
    this.dust.position.y = 0.05;
    this.group.add(this.ring, this.dust);
    this.chipMat = new THREE.MeshLambertMaterial({ color: floorColor, transparent: true });
    this.chips = [];
    const n = CHIPS[level] ?? CHIPS.high;
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(chipGeo, this.chipMat);
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
      m.scale.setScalar((0.35 + Math.random() * 0.4) * k);
      m.position.set(Math.cos(a) * 1.2 * k, 0.2, Math.sin(a) * 1.2 * k);
      m.userData.v = new THREE.Vector3(Math.cos(a) * (5 + Math.random() * 6) * k, (7 + Math.random() * 6) * Math.sqrt(k), Math.sin(a) * (5 + Math.random() * 6) * k);
      this.group.add(m);
      this.chips.push(m);
    }
  }

  // false when done
  update(dt) {
    this.t += dt;
    const t = this.t, k = this.k;
    const rk = Math.min(1, t / 0.5);
    this.ring.scale.setScalar((2 + rk * 16) * k);
    this.ringMat.opacity = (1 - rk) * 0.9;
    const dk = Math.min(1, t / 0.75);
    this.dust.scale.setScalar((3 + dk * 10) * k);
    this.dustMat.opacity = (1 - dk) * 0.5;
    for (const m of this.chips) {
      const v = m.userData.v;
      v.y -= 40 * dt;
      m.position.addScaledVector(v, dt);
      if (m.position.y < 0.15) { m.position.y = 0.15; v.set(v.x * 0.4, 0, v.z * 0.4); }
      m.rotation.x += dt * 9; m.rotation.z += dt * 7;
    }
    this.chipMat.opacity = Math.max(0, 1 - Math.max(0, t - 0.5) / 0.3);
    if (t > 0.8) { this.dispose(); return false; }
    return true;
  }

  dispose() {
    this.scene.remove(this.group);
    this.ring.geometry.dispose(); this.dust.geometry.dispose();
    this.ringMat.dispose(); this.dustMat.dispose(); this.chipMat.dispose();
  }
}
