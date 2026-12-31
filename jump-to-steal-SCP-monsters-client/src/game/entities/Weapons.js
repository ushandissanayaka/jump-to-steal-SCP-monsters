// The weapon on the hotbar, for knocking a thief down and taking the egg they carry:
//
//   1  Sword       two hits knock them down (quick, with a bright slash)
//
// The models are built in world units with the grip at the origin and the head / blade pointing up
// (+y), the way BloxityAvatar.setTool wants a tool. SwingFx is the flash of a swing: a glowing arc in
// front of the swinger. Everything is a few meshes that clean themselves up.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';

export const WEAPONS = {
  sword: { id: 'sword', name: 'Sword', hits: 2, range: 9.5, cooldown: 0.42, color: '#5ff4ff', glow: '#bff8ff' },
};

// glowing parts: unlit, in their own colours
const glowMesh = (v) => new THREE.Mesh(v.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true }));

// A long sword: a purple wrapped grip with a glowing gem pommel, a gold guard, a bright steel blade
// with a glowing cyan edge and fuller, and a sharp tip.
export function makeSword() {
  // (a long blade on a longer grip)
  const g = new THREE.Group();
  const v = new Voxels(), w = new Voxels();
  const GRIP = '#3a2a6a', GOLD = '#ffc83a', BLADE = '#e4ecf6', BLADE_D = '#b8c4d4';
  v.box(0, -1.5, 0, 0.32, 2.4, 0.32, GRIP);                               // the grip
  for (const y of [-1.2, -0.5, 0.2]) v.box(0, y, 0, 0.38, 0.14, 0.38, '#5a4a9a');
  w.box(0, -1.85, 0, 0.5, 0.5, 0.5, '#ff4ad8');                           // the gem pommel
  v.box(0, 0.9, 0, 2.2, 0.34, 0.5, GOLD);                                 // the guard
  for (const sx of [-1, 1]) v.box(sx * 1.15, 0.82, 0, 0.36, 0.5, 0.56, GOLD);
  v.box(0, 1.24, 0, 0.72, 6.4, 0.16, BLADE);                              // the blade (long)
  v.box(0, 1.24, 0, 0.18, 6.1, 0.2, BLADE_D);                             // the fuller
  v.box(0, 7.5, 0, 0.52, 0.52, 0.16, BLADE, { rz: Math.PI / 4 });        // the tip
  for (const sx of [-1, 1]) w.box(sx * 0.37, 1.3, 0, 0.06, 6.3, 0.18, '#5ff4ff'); // glowing edges
  w.box(0, 1.5, 0, 0.08, 5.6, 0.22, '#bff8ff');                           // glowing fuller line
  g.add(v.mesh(), glowMesh(w));
  return g;
}

// The hotbar's wooden bat: a thin wrapped grip with a knob, swelling to a thick studded end.
export function makeBat() {
  const v = new Voxels(), g = new THREE.Group();
  v.box(0, -1.5, 0, 0.62, 0.3, 0.62, '#7a4a22').box(0, -1.2, 0, 0.36, 1.9, 0.36, '#2a2430');
  for (const y of [-0.9, -0.4, 0.1]) v.box(0, y, 0, 0.42, 0.14, 0.42, '#e0141e');
  [[0.7, 1.2, 0.5], [1.9, 1.2, 0.72], [3.1, 1.5, 0.94], [4.6, 1.3, 1.02]].forEach(([y, h, w], i) => v.box(0, y, 0, w, h, w, i % 2 ? '#c98643' : '#d8934e'));
  v.box(0, 5.9, 0, 0.8, 0.26, 0.8, '#b8773a');
  g.add(v.mesh());
  return g;
}

export const makeWeapon = (id) => (id === 'sword' ? makeSword() : null);

// The flash of a swing at pos (the swinger's feet), facing angle ry (like rotation.y). update()
// returns false when it is over.
export class SwingFx {
  constructor(scene, pos, ry, weaponId) {
    this.scene = scene;
    this.t = 0;
    const def = WEAPONS[weaponId] || WEAPONS.sword;
    this.group = new THREE.Group();
    this.group.position.copy(pos);
    this.group.rotation.y = ry;
    scene.add(this.group);
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
    // the arc of the swing, in front, round the swinger
    this.arcMat = new THREE.MeshBasicMaterial({ color: def.glow, ...add });
    this.arc = new THREE.Mesh(new THREE.RingGeometry(3.2, 5.4, 28, 1, -Math.PI * 0.35, Math.PI * 0.7), this.arcMat);
    this.arc.rotation.x = -Math.PI / 2.6;            // a sword slashes across
    this.arc.position.set(0, 3.6, 1.2);
    this.group.add(this.arc);
  }

  update(dt) {
    this.t += dt;
    const t = this.t;
    const k = Math.min(1, t / 0.28);
    this.arcMat.opacity = (1 - k) * 0.9;
    this.arc.scale.setScalar(0.85 + k * 0.35);
    if (t > 0.3) { this.dispose(); return false; }
    return true;
  }

  dispose() {
    this.scene.remove(this.group);
    this.arc.geometry.dispose(); this.arcMat.dispose();
  }
}
