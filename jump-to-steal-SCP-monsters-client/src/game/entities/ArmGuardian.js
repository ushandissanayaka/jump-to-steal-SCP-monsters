// Stage 1's guardian (like the reference video): a big Bloxity character in a long black coat,
// black trousers and gloves, slicked black hair and round red-lensed sunglasses, with four long
// segmented steel arms growing out of his back. Each arm ends in a three-fingered claw with a red
// light in its palm. The arms sway and curl slowly while he walks his field; when someone steals a
// lucky block he hops with anger, the arms swing forward and the claws snap open and shut as he
// chases the thief.
//
// He works exactly like the country guardians (it is a CountryGuardian underneath: roam / chase /
// return, the red circle, the difficulty tag), only his body is a person, and he walks on the floor
// instead of floating.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CountryGuardian } from './CountryGuardian.js';
import { BloxityAvatar } from './BloxityAvatar.js';
import { Voxels } from '../util/bake.js';
import { trackY } from '../util/trackHeight.js';

const S = 4.6;               // times a normal player (a large protector)
const SKIN = '#dcb88e';
const COAT = '#17191b';
const COAT_DARK = '#0c0d0f';
const SHIRT = '#23332a';
const HAIR = '#121214';
const LENS = '#a8101c';

const SEGS = 10;             // segments in one steel arm
const SEG_L = 0.62;          // (in the arms' own units: the rig is scaled with him)
const _m = new THREE.Matrix4();

// ---------------------------------------------------------------- his clothes (avatar frame)
// Built like the other guardians' outfits: in the avatar's own frame (feet at 0, neck at 4.08),
// each piece relative to the bone it hangs on.
function head() {
  const v = new Voxels();
  v.box(0, -0.03, 0, 1.46, 1.44, 1.46, SKIN);                                       // the face
  v.box(0, 1.1, -0.04, 1.56, 0.42, 1.58, HAIR);                                    // slicked hair on top
  v.box(0, 0.98, 0.72, 1.52, 0.2, 0.14, HAIR);                                     // the hairline
  v.box(0, 0.35, -0.74, 1.56, 0.95, 0.16, HAIR);                                   // the back
  for (const s of [-1, 1]) v.box(s * 0.75, 0.45, -0.12, 0.12, 0.75, 1.2, HAIR);    // over the ears
  for (const s of [-1, 1]) v.box(s * 0.3, 1.0, 0.745, 0.42, 0.09, 0.04, '#3a2a20', { rz: -s * 0.18 }); // a stern frown
  // round sunglasses: dark red lenses in a black rim, a bridge and the arms back to the ears
  for (const s of [-1, 1]) {
    v.box(s * 0.32, 0.6, 0.75, 0.5, 0.42, 0.06, '#0a0a0c');
    v.box(s * 0.32, 0.64, 0.79, 0.4, 0.32, 0.04, LENS);
    v.box(s * 0.32 - 0.08, 0.72, 0.815, 0.12, 0.1, 0.02, '#ff6a6a');               // a glint
    v.box(s * 0.75, 0.74, 0.42, 0.06, 0.07, 0.66, '#0a0a0c');
  }
  v.box(0, 0.78, 0.77, 0.2, 0.07, 0.05, '#0a0a0c');
  v.box(0, 0.26, 0.745, 0.44, 0.07, 0.04, '#6a3e2e');                              // a flat, grim mouth
  return v.mesh();
}
function chest() {
  const v = new Voxels();
  v.box(0, -2.14, 0, 2.76, 2.2, 1.74, COAT);                                       // the coat
  v.box(0, -2.1, 0.86, 0.56, 1.95, 0.05, SHIRT);                                   // the shirt showing down the front
  for (const s of [-1, 1]) {
    v.box(s * 0.42, -0.9, 0.89, 0.46, 1.0, 0.06, COAT_DARK, { rz: s * 0.32 });     // the lapels
    v.box(s * 0.9, -0.2, 0, 0.95, 0.3, 1.8, COAT_DARK);                            // shoulder seams
  }
  for (let k = 0; k < 3; k++) v.box(0.4, -1.5 - k * 0.42, 0.89, 0.12, 0.12, 0.04, '#3a3d42');   // buttons
  v.box(0, -0.15, -0.35, 2.3, 0.55, 1.15, COAT_DARK);                               // a high collar at the back
  v.box(0, -2.3, 0, 2.86, 0.32, 1.82, '#0a0a0c');                                   // the belt
  v.box(0, -2.28, 0.92, 0.45, 0.3, 0.04, '#6a6e78');                               // its buckle
  return v.mesh();
}
function sleeve() {
  const v = new Voxels();
  v.box(0, -1.9, 0, 1.36, 1.95, 1.68, COAT);
  v.box(0, -1.25, 0, 1.4, 0.24, 1.72, COAT_DARK);                                  // the cuff
  v.box(0, -2.05, 0, 1.3, 0.8, 1.62, '#0c0c0e');                                   // black gloves
  return v.mesh();
}
function leg() {
  const v = new Voxels();
  v.box(0, -1.85, 0, 1.42, 1.88, 1.62, '#121316');                                 // trousers
  v.box(0, -2.1, 0.12, 1.46, 0.45, 1.82, '#060608');                               // shoes
  return v.mesh();
}
// the coat's long skirt, hanging from the waist to the knees (open a little at the front)
function tails() {
  const v = new Voxels();
  v.box(0, -1.3, -0.08, 2.9, 1.36, 1.7, COAT);
  for (const s of [-1, 1]) v.box(s * 0.85, -1.3, 0.8, 1.1, 1.36, 0.14, COAT_DARK);
  return v.mesh();
}

// ---------------------------------------------------------------- the steel arms
let parts = null;
function armParts() {
  if (parts) return parts;
  const metal = new THREE.MeshStandardMaterial({ color: '#4a4f58', metalness: 0.65, roughness: 0.32 });
  const dark = new THREE.MeshStandardMaterial({ color: '#25282e', metalness: 0.55, roughness: 0.45 });
  const red = new THREE.MeshBasicMaterial({ color: '#ff2a2a' });
  // one segment: a steel tube with a ridged collar at its joint (one geometry, two materials)
  const tube = new THREE.CylinderGeometry(0.17, 0.2, SEG_L, 10).translate(0, SEG_L / 2, 0);
  const ring = new THREE.CylinderGeometry(0.25, 0.25, 0.14, 10).translate(0, 0.07, 0);
  const seg = mergeGeometries([tube, ring], true);
  const hub = new THREE.CylinderGeometry(0.3, 0.22, 0.42, 10).translate(0, 0.21, 0);
  // a claw finger: a long tapered blade and a hooked tip
  const finger = mergeGeometries([
    new THREE.BoxGeometry(0.12, 0.62, 0.2).translate(0, 0.31, 0),
    new THREE.BoxGeometry(0.1, 0.34, 0.14).rotateX(0.9).translate(0, 0.7, 0.12),
  ]);
  const light = new THREE.SphereGeometry(0.13, 10, 8);
  parts = { metal, dark, red, seg, hub, finger, light };
  return parts;
}

// one arm: a chain of segments, each hanging on the one before it; a claw at the end
function buildArm() {
  const P = armParts();
  const root = new THREE.Group();
  const segs = [];
  let parent = root;
  for (let i = 0; i < SEGS; i++) {
    const g = new THREE.Group();
    if (i) g.position.y = SEG_L;
    const m = new THREE.Mesh(P.seg, [P.metal, P.dark]);
    m.castShadow = true;
    const k = 1 - i * 0.035;          // (thinner towards the claw)
    m.scale.set(k, 1, k);
    g.add(m);
    parent.add(g);
    segs.push(g);
    parent = g;
  }
  const claw = new THREE.Group();
  claw.position.y = SEG_L;
  parent.add(claw);
  claw.add(new THREE.Mesh(P.hub, P.dark));
  const light = new THREE.Mesh(P.light, P.red);
  light.position.y = 0.42;
  claw.add(light);
  const fingers = [];
  for (let f = 0; f < 3; f++) {
    const pivot = new THREE.Group();
    pivot.position.y = 0.38;
    pivot.rotation.y = (f / 3) * Math.PI * 2;
    const fm = new THREE.Mesh(P.finger, P.metal);
    fm.position.z = 0.2;
    const tilt = new THREE.Group();
    tilt.add(fm);
    pivot.add(tilt);
    claw.add(pivot);
    fingers.push(tilt);
  }
  return { root, segs, fingers };
}

export class ArmGuardian extends CountryGuardian {
  constructor(scene, home, { stage = 1, name = 'Iron Arms' } = {}) {
    super(scene, home, { name: 'Jamaica', stage });
    this.name = name;
    this.colors = ['#ff3a3a', '#3a3d44'];
    // (the country's block shape is not used: he is a person)
    for (const c of [...this.body.children]) { this.body.remove(c); c.geometry?.dispose?.(); }
    this.outline = { visible: false, material: { opacity: 0 } };
    this.avatar = new BloxityAvatar({});
    this.avatar.root.scale.setScalar(S);
    this.body.add(this.avatar.root);
    this.bodyHeight = 5.5 * S;
    this.width = 7.1 * S;
    this.tag.position.y = this.bodyHeight + 5;
    this.avatar.ready?.then(() => this.dress()).catch(() => this.dress());

    // the four steel arms, out of his back between the shoulder blades
    this.rig = new THREE.Group();
    this.rig.position.set(0, 3.55, -0.95);
    this.rig.scale.setScalar(1);
    this.avatar.root.add(this.rig);
    const P = armParts();
    const pack = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 0.5), P.dark);   // the harness they grow from
    pack.position.set(0, 0, 0.15);
    this.rig.add(pack);
    for (const s of [-1, 1]) {
      const dot = new THREE.Mesh(P.light, P.red);
      dot.position.set(s * 0.45, 0.3, -0.12);
      dot.scale.setScalar(0.7);
      this.rig.add(dot);
    }
    // [side, spread (how far out and down), phase]
    this.arms = [[-1, 0.75, 0], [1, 0.75, 1.7], [-1, 1.85, 3.1], [1, 1.85, 4.6]].map(([side, spread, phase]) => {
      const a = buildArm();
      a.root.position.set(side * 0.45, spread > 1 ? -0.25 : 0.25, -0.15);
      this.rig.add(a.root);
      return { ...a, side, spread, phase };
    });
    this.reach = 0;      // 0 calm .. 1 reaching for a thief
    this.animDt = 0;
    this.groundY = trackY(home.z);
  }

  get height() { return this.bodyHeight; }

  dress() {
    const a = this.avatar;
    const b = a.bones || {};
    a.anim = 'idle';
    a.update?.(0);
    this.group.updateMatrixWorld(true);
    const attach = (boneName, obj, x, y, z) => {
      const bone = b[boneName];
      obj.castShadow = true;
      const holder = new THREE.Group();
      holder.add(obj);
      if (!bone) { holder.position.set(x, y, z); a.root.add(holder); return; }
      holder.matrixAutoUpdate = false;
      holder.matrix.copy(bone.matrixWorld).invert().multiply(a.root.matrixWorld).multiply(_m.makeTranslation(x, y, z));
      bone.add(holder);
    };
    attach('Neck1', head(), 0, 4.08, 0);
    attach('Spine2', chest(), 0, 4.08, 0);
    attach('ArmL1', sleeve(), 1.705, 4.09, 0);
    attach('ArmR1', sleeve(), -1.705, 4.09, 0);
    attach('LegL1', leg(), 0.595, 2.04, 0);
    attach('LegR1', leg(), -0.595, 2.04, 0);
    attach(b.Spine1 ? 'Spine1' : 'Spine2', tails(), 0, 2.04, 0);
  }

  update(dt, time, player, safeZ, onCatch) {
    super.update(dt, time, player, safeZ, onCatch);
    const g = this.group.position;
    const floorY = trackY(g.z);
    // he walks on the floor (a country floats): only the angry hop lifts him
    const hopY = this.hop > 0 ? Math.sin((1 - this.hop) * Math.PI) * 5 : 0;
    g.y = floorY + hopY;
    const chase = this.state === 'chase';
    this.body.rotation.x = chase ? 0.1 : 0;
    this.body.rotation.z = 0;
    this.footRing.position.y = floorY + 0.15;
    this.footRing.scale.setScalar(7.5);

    this.avatar.anim = this.hop > 0.05 ? 'jump' : this.speed > 0 ? (this.speed > 16 ? 'run' : 'walk') : 'idle';
    this.avatar.speed = chase ? 10 : 0;   // (a calm, heavy stride; longer steps in the chase)
    this.animDt += dt;
    if (this.lite) return;   // (far away: the body and the arms catch up when he is near again)
    const t = time, step = this.animDt;
    this.animDt = 0;
    this.avatar.update?.(step);

    // the arms: they sway and curl slowly; reaching for a thief they swing forward over his
    // shoulders and the claws snap open and shut
    this.reach += ((chase ? 1 : 0) - this.reach) * Math.min(1, step * 3);
    const r = this.reach;
    for (const a of this.arms) {
      const s = a.side;
      a.root.rotation.set(-0.55 + r * 1.25, 0, -s * (a.spread * (1 - r * 0.35) + Math.sin(t * 0.9 + a.phase) * 0.12));
      a.segs.forEach((g2, i) => {
        if (!i) return;
        const w = Math.sin(t * 1.6 + a.phase + i * 0.55);
        g2.rotation.z = s * (0.07 + w * 0.09) * (1 - r * 0.5);
        g2.rotation.x = Math.cos(t * 1.3 + a.phase + i * 0.4) * 0.06 + r * 0.05 - (a.spread > 1 ? 0.03 : 0.06);
      });
      const open = chase ? 0.25 + 0.45 * Math.abs(Math.sin(t * 7 + a.phase)) : 0.35 + 0.12 * Math.sin(t * 1.2 + a.phase);
      for (const f of a.fingers) f.rotation.x = open;
    }
  }
}
