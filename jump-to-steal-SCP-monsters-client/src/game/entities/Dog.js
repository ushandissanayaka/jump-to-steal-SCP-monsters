// The little block dog that keeps you company (the Pets button calls it and sends it away): a shiba
// made of boxes, with a red collar and a gold bell. It trots at your side a step behind, runs when
// you run, hops up steps after you, and when you stand still it sits down, looks round at you and
// wags its tail. Left far behind (a high wall, a portal) it pops up next to you again.
//
// Seven small meshes (body, head, tail, four legs), their shapes shared by every dog.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';
import { trackY } from '../util/trackHeight.js';

const FUR = '#f0983a', DARK = '#d87a22', CREAM = '#fff4e0', INK = '#1c1820', RED = '#e8283c', GOLD = '#ffd23a', PINK = '#ff8fa8';
const SIDE = 3.1, BACK = 1.5;      // where it walks: right of you, a bit behind
const LOST = 38;                   // farther than this it pops up next to you
const SIT_AFTER = 1.6;             // seconds standing still
const SIZE = 0.8;                  // knee-high to a player
const HIP = 0.95;                  // the legs' length

let shapes = null;
function dogShapes() {
  if (shapes) return shapes;
  const P = { plain: true };
  const make = (fn) => { const v = new Voxels(); fn((x, y, z, w, h, d, c, o) => v.box(x, y, z, w, h, d, c, { ...P, ...o })); return v.geometry(); };
  shapes = {
    // (it faces +z; the body turns about its middle, the head about the neck, the tail and legs about their tops)
    body: make((b) => {
      b(0, -0.55, 0, 1.3, 1.15, 2.3, FUR);
      b(0, -0.6, 0.02, 0.95, 0.3, 2.1, CREAM);               // the belly
      b(0, -0.45, 1.13, 0.95, 0.85, 0.12, CREAM);            // the chest
      b(0, 0.2, 1.0, 1.16, 0.26, 0.5, RED);                  // the collar
      b(0, -0.04, 1.26, 0.3, 0.3, 0.2, GOLD);                // its bell
    }),
    head: make((b) => {
      b(0, -0.1, 0.15, 1.5, 1.3, 1.25, FUR);
      b(0, -0.12, 0.74, 1.2, 0.5, 0.12, CREAM);              // the cheeks
      b(0, -0.06, 1.0, 0.75, 0.52, 0.6, CREAM);              // the snout
      b(0, 0.32, 1.27, 0.34, 0.24, 0.14, INK);               // the nose
      b(0, -0.2, 1.12, 0.32, 0.16, 0.34, PINK);              // the tongue
      for (const s of [-1, 1]) {
        b(s * 0.42, 0.5, 0.78, 0.24, 0.32, 0.06, INK);       // the eyes, with a glint
        b(s * 0.42 + 0.05, 0.68, 0.8, 0.09, 0.1, 0.06, '#ffffff');
        b(s * 0.42, 0.92, 0.76, 0.26, 0.1, 0.06, CREAM);     // the light brows
        b(s * 0.52, 1.18, 0.05, 0.42, 0.5, 0.3, DARK);       // the ears
        b(s * 0.52, 1.2, 0.2, 0.22, 0.32, 0.04, PINK);
      }
    }),
    tail: make((b) => {
      b(0, 0, -0.1, 0.36, 0.75, 0.36, FUR);                  // curled up over its back
      b(0, 0.6, 0.12, 0.36, 0.36, 0.5, CREAM);
    }),
    leg: make((b) => {
      b(0, -HIP + 0.24, 0, 0.42, HIP - 0.2, 0.42, FUR);
      b(0, -HIP, 0.05, 0.46, 0.28, 0.54, CREAM);             // the paw
    }),
  };
  return shapes;
}

let mat = null;
const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

export class Dog {
  constructor(scene) {
    this.scene = scene;
    const g = dogShapes();
    mat ??= new THREE.MeshLambertMaterial({ vertexColors: true });
    const part = (geo, x, y, z, parent) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      parent.add(m);
      return m;
    };
    this.group = new THREE.Group();
    this.body = part(g.body, 0, HIP + 0.5, 0, this.group);
    this.head = part(g.head, 0, 0.55, 1.05, this.body);
    this.tail = part(g.tail, 0, 0.45, -1.1, this.body);
    this.legs = [[-0.4, 0.75], [0.4, 0.75], [-0.4, -0.75], [0.4, -0.75]].map(([x, z]) => part(g.leg, x, HIP, z, this.group));
    this.group.visible = false;
    scene.add(this.group);
    this.pos = this.group.position;
    this.ry = 0;
    this.t = Math.random() * 10;
    this.step = 0;       // the legs' swing
    this.gait = 0;       // 0 standing .. 1 running
    this.sit = 0;        // 0 up .. 1 sitting
    this.still = 0;
    this.grow = 0;       // it pops up from nothing
    this.air = 0;        // a hop
    this.on = false;
  }

  // the spot at the side of p (facing: the way they look)
  spot(p, facing, out) {
    const f = Math.sin(facing), c = Math.cos(facing);
    return out.set(p.x - c * SIDE - f * BACK, p.y, p.z + f * SIDE - c * BACK);
  }

  // the floor under it: never far over the feet of whoever it follows (they stand under a wall)
  floor(physics, y) {
    const s = physics?.surfaceAt(this.pos.x, this.pos.z, y), t = trackY(this.pos.z);
    const h = Math.max(s ? s.height : -Infinity, t > y + 2 ? -Infinity : t);
    return h === -Infinity ? y : h;
  }

  // on: called or sent away; p, facing: whoever it belongs to. Returns 'came' when it pops up.
  update(dt, on, p, facing, grounded, physics) {
    let came = null;
    this.t += dt;
    if (on && !this.on) { this.place(p, facing, physics); this.grow = 0; came = 'came'; }
    this.on = on;
    this.grow = Math.max(0, Math.min(1, this.grow + (on ? dt * 3.2 : -dt * 5)));
    this.group.visible = this.grow > 0 && this.shown !== false;
    if (!this.grow) return came;

    const to = this.spot(p, facing, _to), dx = to.x - this.pos.x, dz = to.z - this.pos.z, d = Math.hypot(dx, dz);
    if (on && (Math.hypot(p.x - this.pos.x, p.z - this.pos.z) > LOST || (grounded && Math.abs(p.y - this.pos.y) > 9))) {
      this.place(p, facing, physics);
      this.grow = 0.2;
    }
    // it sets off once you are a few steps away, and gets up to any speed you run at
    if (d > (this.moving ? 0.5 : 2.2)) this.moving = true; else this.moving = false;
    const go = this.moving ? Math.min(d, Math.max(6, d * 5.5) * dt) : 0;
    if (go > 0) {
      this.pos.x += (dx / d) * go;
      this.pos.z += (dz / d) * go;
      this.ry = turnTo(this.ry, Math.atan2(dx, dz), Math.min(1, dt * 11));
      this.still = 0;
    } else {
      this.still += dt;
      this.ry = turnTo(this.ry, facing, Math.min(1, dt * 3));
    }
    const y = this.floor(physics, Math.max(this.pos.y, grounded ? p.y : this.pos.y) + 0.5);
    if (Math.abs(y - this.pos.y) > 0.9 && this.air <= 0) this.air = 0.32;
    this.pos.y += (y - this.pos.y) * Math.min(1, dt * 12);
    this.air = Math.max(0, this.air - dt);

    // ---- how it moves its body
    const speed = dt > 0 ? go / dt : 0, k = Math.min(1, dt * 9);
    this.gait += (Math.min(1, speed / 16) - this.gait) * k;
    this.sit += ((this.still > SIT_AFTER ? 1 : 0) - this.sit) * Math.min(1, dt * 6);
    this.step += dt * (7 + Math.min(14, speed * 0.45)) * (this.gait > 0.03 ? 1 : 0);
    const run = this.gait, s = this.sit, hop = this.air > 0 ? Math.sin((1 - this.air / 0.32) * Math.PI) * 1.3 : 0;
    const bob = Math.abs(Math.sin(this.step)) * 0.28 * run, breath = Math.sin(this.t * 2.6) * 0.02;
    const pop = this.grow < 1 && on ? 1 + Math.sin(this.grow * Math.PI) * 0.25 : 1;
    this.group.scale.setScalar(Math.max(0.001, this.grow * pop * SIZE));
    this.group.rotation.y = this.ry;
    this.body.position.y = HIP + 0.5 + bob + hop + breath - s * 0.32;
    this.body.position.z = -s * 0.1;
    this.body.rotation.x = -s * 0.5 + Math.sin(this.step * 2) * 0.06 * run;
    this.legs.forEach((leg, i) => {
      const back = i > 1, w = Math.sin(this.step + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.85 * run;
      leg.position.y = HIP + bob * 0.5 + hop - (back ? s * 0.62 : 0);
      leg.position.z = (back ? -0.75 : 0.75) + (back ? s * 0.12 : -s * 0.05);
      leg.rotation.x = w * (1 - s) - (back ? s * 1.35 : 0);
    });
    // sitting, it looks round at you, its head tilted now and then
    const look = s * (0.55 + Math.sin(this.t * 0.7) * 0.25);
    this.head.rotation.set(s * 0.42 - run * 0.08 + Math.sin(this.t * 2.6) * 0.03, look, s * Math.max(0, Math.sin(this.t * 0.9)) * 0.28);
    this.tail.rotation.set(-0.25 * run, 0, Math.sin(this.t * (9 + 5 * s)) * (0.35 + 0.25 * s));
    return came;
  }

  place(p, facing, physics) {
    this.spot(p, facing, this.pos);
    this.pos.y = this.floor(physics, p.y + 0.5);
    this.ry = facing;
    this.still = 0;
    this.moving = false;
  }

  dispose() { this.scene.remove(this.group); }   // (its shapes and material are every dog's)
}

const _to = new THREE.Vector3();
