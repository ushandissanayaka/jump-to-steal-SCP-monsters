// Where the guide's arrows lead (see Game.updateGuide): a big green arrow bouncing over the very box, shop
// or machine to go to, and a ring closing in on the ground under it. It grows with the distance, so it can
// be seen from far off.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const COLOR = '#2aff3a', EDGE = '#077a14';

// an arrow pointing down, its tip at 0
function arrow() {
  const s = new THREE.Shape([[0, 0], [2.6, 3], [1.15, 3], [1.15, 6], [-1.15, 6], [-1.15, 3], [-2.6, 3]].map(([x, y]) => new THREE.Vector2(x, y)));
  const paint = (g, color) => {
    const c = new THREE.Color(color), n = g.attributes.position.count;
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
    return g;
  };
  const face = new THREE.ExtrudeGeometry(s, { depth: 1.1, bevelEnabled: false }).translate(0, 0, -0.55);
  const edge = new THREE.ExtrudeGeometry(s, { depth: 0.7, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.38, bevelSegments: 1 }).translate(0, 0, -0.35);
  return mergeGeometries([paint(face, COLOR), paint(edge, EDGE)]);
}

export class GuideMarker {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.visible = false;
    const look = { toneMapped: false, fog: false };
    this.arrow = new THREE.Mesh(arrow(), new THREE.MeshBasicMaterial({ vertexColors: true, ...look }));
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: COLOR, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...look }));
    this.ring.position.y = 0.4;
    this.ring.renderOrder = 1;
    this.group.add(this.arrow, this.ring);
    scene.add(this.group);
    this.t = 0;
  }

  // target: { x, z, up: how high over the ground the arrow hangs } or null; y: the ground there
  update(dt, target, y, eye) {
    this.group.visible = !!target;
    if (!target) return;
    this.t += dt;
    const k = Math.max(1, Math.min(4, Math.hypot(target.x - eye.x, target.z - eye.z) / 80));
    this.group.position.set(target.x, y, target.z);
    this.arrow.position.y = (target.up ?? 13) + (1.2 + Math.abs(Math.sin(this.t * 3.4)) * 2.4) * k;
    this.arrow.scale.setScalar(k);
    this.arrow.rotation.y = Math.atan2(eye.x - target.x, eye.z - target.z) + Math.sin(this.t * 2) * 0.5;
    const c = (this.t * 0.8) % 1;
    this.ring.scale.setScalar(11 - 6 * c);
    this.ring.material.opacity = Math.sin(c * Math.PI);
  }
}
