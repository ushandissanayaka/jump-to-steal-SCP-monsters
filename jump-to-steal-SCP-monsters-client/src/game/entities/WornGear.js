// What you bought for your feet, really worn by your character:
//
//   a coil   a spring in its own colour under each foot (the character stands on them): squeezed flat when
//            you land, stretched as it throws you up
//   shoes    red sneakers with a yellow flash (Speed Shoes), or white ones with a blade (Ice Skates)
//
// They follow the shins of the Bloxity rig (its LegL2 / LegR2 bones and the sole at their _leaf), so they
// go with every walk and jump. The local player only.

import * as THREE from 'three';
import { flatten } from '../util/flatten.js';

const COIL_H = 1.15;        // a spring at rest (world units; the character is about 5.5 tall)
const LEG = 1.19, DEEP = 1.36;   // a leg is this wide and this deep, its middle OUT further out than its bone
const OUT = 0.085;
const _hip = new THREE.Vector3(), _sole = new THREE.Vector3(), _up = new THREE.Vector3(), _z = new THREE.Vector3(), _x = new THREE.Vector3();
const _m = new THREE.Matrix4();

const box = (w, h, d, color, x, y, z, rx = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
  m.position.set(x, y, z); m.rotation.x = rx;
  return m;
};

// one shoe round a foot: its sole's underside at y 0, toes to +z
function shoe(kind) {
  const g = new THREE.Group(), red = kind === 'shoes';
  const main = red ? '#ff2a4a' : '#f2f8ff', trim = red ? '#ffd22e' : '#5ac8ff', w = LEG + 0.12;
  g.add(box(w + 0.1, 0.2, DEEP + 0.5, '#ffffff', 0, 0.02, 0.22));
  g.add(box(w, 0.62, DEEP + 0.12, main, 0, 0.42, 0));
  g.add(box(w, 0.34, 0.5, main, 0, 0.28, DEEP / 2 + 0.2));
  g.add(box(w + 0.04, 0.14, DEEP + 0.16, trim, 0, 0.74, 0));
  for (const s of [-1, 1]) g.add(box(0.05, 0.16, 0.95, trim, s * (w / 2 + 0.02), 0.42, 0.1, -0.45));
  for (const [y, z] of [[0.48, 0.34], [0.5, 0.14]]) g.add(box(w * 0.6, 0.07, 0.1, '#ffffff', 0, y, DEEP / 2 + z));
  if (!red) g.add(box(0.12, 0.26, DEEP + 0.55, '#b8d8ea', 0, -0.18, 0.22));   // (the blade)
  flatten(g);
  return g;
}

// a spring from y 0 down to y -1 (its scale.y is its length)
function spring(color) {
  const g = new THREE.Group(), pts = [];
  for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 7; pts.push(new THREE.Vector3(Math.cos(a) * 0.4, -0.1 - (i / 40) * 0.8, Math.sin(a) * 0.4)); }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.095, 6), new THREE.MeshLambertMaterial({ color })));
  for (const y of [-0.06, -0.94]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.12, 14), new THREE.MeshLambertMaterial({ color: new THREE.Color(color).multiplyScalar(0.55) }));
    m.position.y = y; g.add(m);
  }
  flatten(g);
  return g;
}

export class WornGear {
  constructor(player) {
    this.player = player;
    this.coil = null; this.feet = null;          // (what is on: the coil's colour, 'shoes' | 'skates')
    this.group = new THREE.Group();
    player.group.add(this.group);
    this.sides = ['L', 'R'].map((k) => { const g = new THREE.Group(); g.matrixAutoUpdate = false; this.group.add(g); return { k, g, shoe: null, coil: null }; });
    this.len = 1; this.v = 0;                    // the springs' length (1: at rest) and how fast it changes
    this.wasDown = true;
  }

  // coil: its colour or null; feet: 'shoes', 'skates' or null
  wear(coil, feet) {
    if (coil === this.coil && feet === this.feet) return;
    const drop = (o) => { if (!o) return; o.removeFromParent(); o.traverse((m) => { m.geometry?.dispose(); m.material?.dispose(); }); };
    for (const s of this.sides) {
      if (feet !== this.feet) { drop(s.shoe); s.shoe = feet ? shoe(feet) : null; if (s.shoe) { s.shoe.position.x = s.k === 'L' ? OUT : -OUT; s.g.add(s.shoe); } }
      if (coil !== this.coil) { drop(s.coil); s.coil = coil ? spring(coil) : null; if (s.coil) { s.coil.position.x = s.k === 'L' ? OUT : -OUT; s.g.add(s.coil); } }
      if (s.coil) s.coil.position.y = feet === 'skates' ? -0.3 : feet ? -0.06 : 0;
    }
    this.coil = coil; this.feet = feet;
    if (coil) this.squash();
  }

  // landed or sprung up: the springs go flat and shoot out again
  squash(k = 0.35) { this.len = k; this.v = 0; }

  // after the player's own update
  update(dt) {
    const P = this.player, a = P.avatar;
    if (!this.coil && !this.feet) { a.root.position.y = 0; return; }
    const down = P.grounded || !!P.climb;
    if (down && !this.wasDown) this.squash();
    this.wasDown = down;
    // a damped spring back to its rest (a little longer in the air)
    const step = Math.min(dt, 1 / 30);
    this.v += ((down ? 1 : 1.25) - this.len) * 420 * step;
    this.v *= Math.exp(-11 * step);
    this.len = Math.max(0.25, Math.min(1.6, this.len + this.v * step));
    const long = COIL_H * this.len, sole = this.feet === 'skates' ? 0.3 : this.feet ? 0.08 : 0;
    a.root.position.y = P.climb ? 0 : (this.coil ? long : 0) + sole;
    P.group.updateMatrixWorld(true);
    for (const s of this.sides) {
      const knee = a.bones[`Leg${s.k}2`] || a.bones[`Leg${s.k}_Offset`], leaf = a.bones[`Leg${s.k}2_leaf`];
      s.g.visible = !!knee;
      if (!knee) continue;
      P.group.worldToLocal(knee.getWorldPosition(_hip));
      if (leaf) P.group.worldToLocal(leaf.getWorldPosition(_sole));
      else P.group.worldToLocal(_sole.set(0, -2.4, 0).applyMatrix4(knee.matrixWorld));
      // along the shin, toes forward
      _up.subVectors(_hip, _sole).normalize();
      _x.crossVectors(_up, _z.set(0, 0, 1)).normalize();
      _z.crossVectors(_x, _up);
      s.g.matrix.copy(_m.makeBasis(_x, _up, _z)).setPosition(_sole);
      s.g.matrixWorldNeedsUpdate = true;
      if (s.coil) s.coil.scale.set(1 + (1 - Math.min(1, this.len)) * 0.25, long, 1 + (1 - Math.min(1, this.len)) * 0.25);
    }
  }
}
