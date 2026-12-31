// The local player: the signed-in player's own Bloxity character (the platform's player.glb rig with
// their equipped skin, parts and accessories and their body proportions, see BloxityAvatar.js).
// A guest gets the default Bloxity character. When the player changes their look in the Bloxity
// customizer or shop (onAvatarChanged / onProportionsChanged), the character updates at once.
//
// Walks, runs and jumps with a camera-relative WASD / joystick, and holds a stolen egg up in both
// hands in front of the chest.

import * as THREE from 'three';
import { BloxityAvatar } from './BloxityAvatar.js';
import { createNameTag } from './NameTag.js';
import { bloxity } from '../../bloxity/bloxity.js';
import { ledgeAhead } from '../util/trackHeight.js';
import { GRAVITY } from '../systems/PhysicsWorld.js';
import { WORLD, CARRY_SLOW } from '../../shared/gameData.js';

const WALK_SPEED = 34;
const CLIMB_SPEED = 18;
const JUMP = 38;
const TAG_HEIGHT = 6.5 * WORLD.avatarScale + 1.2;
// the held egg rests on both hands, out in front of the chest (the character faces +Z)
const HELD_EGG = new THREE.Vector3(0, 3.95 * WORLD.avatarScale / 0.78, 2.9 * WORLD.avatarScale / 0.78);
// a stolen egg is held up high over the head in both raised hands (its bottom rests on the hands)
const OVER_HEAD = new THREE.Vector3(0, 6.5 * WORLD.avatarScale + 0.7, 0.2);
const _to = new THREE.Vector3();

export class LocalPlayer {
  constructor(scene, name = 'You') {
    this.avatar = new BloxityAvatar({
      equipped: bloxity.equipped,
      proportions: bloxity.proportions,
      skinUrl: bloxity.skinTextureUrl?.(),
    });
    this.group = new THREE.Group();
    this.group.add(this.avatar.root);
    scene.add(this.group);
    this.setName(name);

    this.carriedGroup = new THREE.Group();
    this.carriedGroup.position.copy(HELD_EGG);
    this.group.add(this.carriedGroup);

    // keep the character in step with the player's Bloxity look
    this.offAvatar = bloxity.onAvatar?.(({ equipped, proportions }) => {
      this.avatar.setEquipped(equipped || {}, bloxity.skinTextureUrl?.());
      this.avatar.setProportions(proportions || {});
    });

    this.pos = this.group.position;
    this.vel = new THREE.Vector3();
    this.radius = 1.3;
    this.grounded = true;
    this.facing = Math.PI;
    this.carried = null; // { mesh, tier }: the one on top
    this.stack = [];     // the ones under it (see the Carry shop)
    this.speedMul = 1;
    this.jumpMul = 1;   // more Jump (from the trampoline): higher jumps
    // a coil (Gear Shop): after a jump you bounce on by yourself this many more times, each lower;
    // 0: no bounces (no coil, or Auto Bounce switched off). onBounce(n) says when (n: 1, 2, ...)
    this.coilBounces = 0;
    this.bounceLeft = 0;
    this.bounceN = 0;
    this.onBounce = null;
    this._dir = new THREE.Vector3();
  }

  setName(name) {
    if (this.tag && this.name === name) return;
    if (this.tag) this.group.remove(this.tag);
    this.name = name;
    this.tag = createNameTag(name);
    this.tag.position.y = TAG_HEIGHT;
    this.group.add(this.tag);
  }

  // move: Vector2 (x right, y forward) relative to the camera yaw
  update(dt, move, cameraYaw, wantJump, physics) {
    if (this.climb) { this.updateClimb(dt, move, wantJump); return; }
    const len = Math.min(1, move.length());
    const d = this._dir.set(0, 0, 0);
    if (len > 0.05) {
      const fx = -Math.sin(cameraYaw), fz = -Math.cos(cameraYaw);   // forward on the ground
      const rx = Math.cos(cameraYaw), rz = -Math.sin(cameraYaw);    // right
      d.set(fx * move.y + rx * move.x, 0, fz * move.y + rz * move.x).normalize().multiplyScalar(len);
      const target = Math.atan2(d.x, d.z);
      let diff = target - this.facing;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.facing += diff * Math.min(1, dt * 14);
    }
    const speed = WALK_SPEED * this.speedMul * (this.carried ? this.carrySlow ?? CARRY_SLOW : 1);
    const accel = 1 - Math.exp(-dt * (this.grounded ? 16 : 5));
    this.vel.x += (d.x * speed - this.vel.x) * accel;
    this.vel.z += (d.z * speed - this.vel.z) * accel;
    if (wantJump && (this.grounded || this.flying)) {   // (on the Magic Carpet: in the air too)
      if (this.grounded) { this.bounceLeft = this.coilBounces || 0; this.bounceN = 0; }
      this.vel.y = JUMP * this.jumpMul;
      // (in front of a stage's ledge: always high enough to get onto it)
      const ledge = this.grounded ? ledgeAhead(this.pos.y, this.pos.z) : 0;
      if (ledge) this.vel.y = Math.max(this.vel.y, Math.sqrt(2 * GRAVITY * (ledge + 2.5)));
      this.grounded = false;
    }
    const inAir = !this.grounded;
    physics.step(this, dt);
    // the coil: landing from a jump springs you up again (lower each time) until its bounces run out
    if (inAir && this.grounded && this.bounceLeft > 0 && !this.flying && !this.climb) {
      if (!this.coilBounces) this.bounceLeft = 0;   // (switched off mid-air)
      else {
        this.bounceN++;
        this.bounceLeft--;
        this.vel.y = JUMP * this.jumpMul * Math.max(0.4, 0.82 - 0.16 * (this.bounceN - 1));
        this.grounded = false;
        this.onBounce?.(this.bounceN);
      }
    }
    this.group.rotation.y = this.facing;

    // the avatar's own animations
    const ground = Math.hypot(this.vel.x, this.vel.z);
    const a = this.avatar;
    a.speed = ground;
    a.anim = !this.grounded ? (this.vel.y > 0 ? 'jump' : 'fall') : ground > 20 ? 'run' : ground > 1.5 ? 'walk' : 'idle';
    // on the treadmill's belt (standing still on it): running in place, facing the front of the treadmill
    if (this.onTreadmill && this.grounded && ground < 1.5) {
      a.anim = 'run';
      a.speed = 40;
      const want = this.treadmillFacing ?? Math.PI;   // (the treadmill's front: the plots are turned)
      const diff = Math.atan2(Math.sin(want - this.facing), Math.cos(want - this.facing));
      this.facing += diff * Math.min(1, dt * 8);
      this.group.rotation.y = this.facing;
    }
    a.holding = !!this.carried;
    a.holdUp = true; // hands raised over the head
    a.update(dt);
    if (this.carried) {
      // the egg rises over the head in the first moment, then bobs a little as you run
      this.carriedGroup.position.copy(OVER_HEAD);
      this.carriedGroup.position.y += Math.sin(this.avatar.walkPhase * 2 || 0) * 0.15;
      for (const c of [...this.stack, this.carried]) {
        c.lift = Math.min(1, c.lift + dt / 0.45);
        const k = 1 - (1 - c.lift) ** 3;
        c.mesh.position.lerpVectors(c.from, _to.set(0, c.y, 0), k);
        c.mesh.position.y += Math.sin(k * Math.PI) * 2.5; // a little arc on the way up
        c.mesh.rotation.y += dt * 0.8;
      }
    }
  }

  // on a ladder: { ladder } (see Frame.ladderAt). The ladder stands at the back of the plot and the
  // climber faces it (its fx / fz: the world way into it; sx / sz: the way along it; the plots are
  // turned, so these are not always +z / +x).
  startClimb(ladder, down = false) {
    this.climb = { ladder, s: 0 };
    this.vel.set(0, 0, 0);
    const l = ladder, fx = l.fx ?? 0, fz = l.fz ?? 1;
    this.pos.set(l.x - fx * 1.6, down ? l.top - 1.2 : l.bottom + 0.2, l.z - fz * 1.6);
    this.facing = l.ry || 0;
  }

  updateClimb(dt, move, wantJump) {
    const l = this.climb.ladder;
    const p = this.pos;
    const fx = l.fx ?? 0, fz = l.fz ?? 1, sx = l.sx ?? 1, sz = l.sz ?? 0;
    p.y += move.y * CLIMB_SPEED * dt;
    const c = this.climb;
    c.s = Math.max(-l.w / 2 + 1, Math.min(l.w / 2 - 1, c.s + move.x * 8 * dt));
    // where on the ladder: s along it, back from it by the given distance
    const at = (back) => { p.x = l.x + sx * c.s - fx * back; p.z = l.z + sz * c.s - fz * back; };
    at(1.6);
    this.vel.set(0, 0, 0);
    this.facing = l.ry || 0;
    this.group.rotation.y = this.facing;
    if (p.y >= l.top) { p.y = l.top; at(6.5); this.climb = null; this.grounded = true; }       // onto the floor above
    else if (p.y <= l.bottom) { p.y = l.bottom; at(3.5); this.climb = null; this.grounded = true; } // back down
    else if (wantJump) { this.climb = null; this.vel.set(-fx * 14, 10, -fz * 14); }            // let go
    const a = this.avatar;
    a.speed = Math.abs(move.y) * 14;
    a.anim = Math.abs(move.y) > 0.1 ? 'walk' : 'idle';
    a.holding = !!this.carried;
    a.update(dt);
  }

  // size: the egg's size in the world (the same as it was in the nest); from: where it was (world),
  // it flies up from there to over the player's head, on top of any already there
  carry(mesh, tier, { size = 1.9, from = null } = {}) {
    const under = this.carried;
    if (under) this.stack.push(under);
    // the player group is not scaled, so a world size is just that size
    mesh.scale.setScalar(size);
    mesh.position.set(0, 0, 0);
    const h = new THREE.Box3().setFromObject(mesh).getSize(_to).y;
    const start = (from ? this.group.worldToLocal(from.clone()) : HELD_EGG.clone()).sub(OVER_HEAD);
    this.carried = { mesh, tier, size, lift: 0, h, y: under ? under.y + under.h + 0.15 : 0, from: start };
    mesh.position.copy(start);
    this.carriedGroup.add(mesh);
    this.carriedGroup.position.copy(OVER_HEAD);
  }

  get carriedCount() { return this.stack.length + (this.carried ? 1 : 0); }

  // lets go of the one on top
  drop() {
    const c = this.carried;
    if (!c) return null;
    this.carriedGroup.remove(c.mesh);
    this.carried = this.stack.pop() || null;
    return c;
  }

  dispose() {
    this.offAvatar?.();
    this.avatar.dispose?.();
  }
}
