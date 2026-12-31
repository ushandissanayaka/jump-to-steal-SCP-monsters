// A rival egg thief: another player in the server (played by the game until the multiplayer room is
// built). Each one owns a plot, carries a weapon (the Sword) and goes round:
//
//   rest   waits a moment at home
//   toEgg  runs out through the hub into the alley to an egg on a nest of the first stages
//   grab   holds it for a moment, then lifts it over their head
//   home   runs back home with it (slower, egg over the head) and keeps it
//   chase  when you run past carrying an egg (outside your own plot), they chase you and swing at
//          you: hit often enough (2 sword hits) and your egg flies over to them
//   down   knocked down: they fall over for a moment, then get up and go again
//
// Hit them yourself (sword: twice) and they are knocked down; the egg they carried flies
// over onto your head (Game does that with what hit() returns).

import * as THREE from 'three';
import { BloxityAvatar } from './BloxityAvatar.js';
import { createNameTag } from './NameTag.js';
import { makeWeapon, WEAPONS } from './Weapons.js';
import { createEggMesh } from '../scenes/StartingPlace.js';
import { PLOT, WORLD, START_POINT, plotCenter, plotToWorld, plotToLocal } from '../../shared/gameData.js';

const RUN = 30;           // as fast as a player running
const RUN_CARRY = 23;     // slower with an egg (you can catch them)
const CHASE_START = 60;   // they come for you when you are this near with an egg
const CHASE_GIVE_UP = 110;
const REACH = 5.5;        // how close they get to swing at you
const HIT_MEMORY = 3;     // seconds a hit counts towards knocking someone down
const EGG_Y = 6.5 * WORLD.avatarScale + 1.4;
const TAG_Y = 6.5 * WORLD.avatarScale + 1.2;

export class Rival {
  // plot: the plot index they own; weapon: 'sword'
  constructor(scene, { name, plot, weapon, effects }) {
    this.scene = scene;
    this.name = name;
    this.plot = plot;
    this.weapon = WEAPONS[weapon] ? weapon : 'sword';
    this.fx = effects;
    this.avatar = new BloxityAvatar({});
    this.group = new THREE.Group();
    this.group.add(this.avatar.root);
    scene.add(this.group);
    this.tag = createNameTag(name);
    this.tag.position.y = TAG_Y;
    this.group.add(this.tag);
    this.avatar.setTool(makeWeapon(this.weapon));
    this.eggGroup = new THREE.Group();
    this.eggGroup.position.set(0, EGG_Y, 0.2);
    this.group.add(this.eggGroup);

    const home = plotCenter(plot);
    this.plotC = home;
    this.home = { x: home.x, z: home.z };
    this.gate = plotToWorld(home, 0, -PLOT.depth / 2 - 10);
    this.pos = this.group.position;
    const start = plotToWorld(home, (Math.random() - 0.5) * 20, 0);
    this.pos.set(start.x, 0, start.z);
    this.facing = Math.PI + (home.ry || 0);
    this.state = 'rest';
    this.timer = 2 + Math.random() * 4;
    this.path = [];
    this.egg = null;          // { tier, size, mesh }
    this.target = null;       // the egg spot they are going for
    this.hitsTaken = 0; this.hitT = 0;
    this.attackCd = 0;
    this.downT = 0;
  }

  get def() { return WEAPONS[this.weapon]; }
  get stunned() { return this.state === 'down'; }
  // inside their own frame nobody can hit them (or take the egg they carry)
  get safe() { const q = plotToLocal(this.plotC, this.pos.x, this.pos.z); return Math.abs(q.x) < PLOT.width / 2 && Math.abs(q.z) < PLOT.depth / 2; }
  // is (x, z) inside their plot (past its gate)?
  inPlot(x, z) { const q = plotToLocal(this.plotC, x, z); return Math.abs(q.x) < PLOT.width / 2 && q.z > -PLOT.depth / 2 - 2; }

  // the way through the hub mouth into the alley (or back out), then on to (x, z)
  pathTo(x, z) {
    const mouthX = THREE.MathUtils.clamp(this.pos.x, -WORLD.alleyHalf + 25, WORLD.alleyHalf - 25);
    const inAlley = this.pos.z < WORLD.wallZ, toAlley = z < WORLD.wallZ;
    const out = [];
    // out of their own plot through its gate (not through the fence)
    const inPlot = this.inPlot(this.pos.x, this.pos.z), toPlot = this.inPlot(x, z);
    if (inPlot && !toPlot) out.push({ x: this.gate.x, z: this.gate.z });
    if (inAlley !== toAlley) {
      const mx = THREE.MathUtils.clamp(toAlley ? x : this.pos.x, -WORLD.alleyHalf + 25, WORLD.alleyHalf - 25);
      out.push({ x: inAlley ? mouthX : mx, z: inAlley ? WORLD.wallZ - 14 : WORLD.wallZ + 16 });
      out.push({ x: inAlley ? mouthX : mx, z: inAlley ? WORLD.wallZ + 16 : WORLD.wallZ - 14 });
    }
    if (!toAlley && !inPlot && toPlot && Math.hypot(this.pos.x - this.gate.x, this.pos.z - this.gate.z) > 4) out.push({ x: this.gate.x, z: this.gate.z });
    out.push({ x, z });
    this.path = out;
  }

  goHome() { this.state = 'home'; const h = plotToWorld(this.plotC, (Math.random() - 0.5) * 16, 0); this.pathTo(h.x, h.z); }

  // pick an egg on a nest of the first two stages that no other rival is going for
  pickEgg(spots, rivals) {
    const taken = new Set(rivals.map((r) => r.target).filter(Boolean));
    const free = spots.filter((s) => s.egg && s.tier && !s.vanish && s.stage <= 2 && !taken.has(s));
    if (!free.length) return false;
    this.target = free[Math.floor(Math.random() * free.length)];
    this.state = 'toEgg';
    this.pathTo(this.target.px ?? this.target.x, (this.target.pz ?? this.target.z) + 3);
    return true;
  }

  carry(tier, size) {
    this.dropEgg();
    const mesh = createEggMesh(tier, 1);
    mesh.scale.setScalar(size * 0.85);
    this.eggGroup.add(mesh);
    this.egg = { tier, size, mesh };
  }

  dropEgg() {
    const e = this.egg;
    if (!e) return null;
    this.eggGroup.remove(e.mesh);
    this.egg = null;
    return e;
  }

  // walk along the path; true when there
  follow(dt, speed) {
    const wp = this.path[0];
    if (!wp) return true;
    const dx = wp.x - this.pos.x, dz = wp.z - this.pos.z, d = Math.hypot(dx, dz);
    if (d < 2) { this.path.shift(); return this.path.length === 0; }
    this.moveTowards(dt, dx / d, dz / d, speed, d);
    return false;
  }

  moveTowards(dt, ux, uz, speed, d = Infinity) {
    const step = Math.min(d, speed * dt);
    this.pos.x += ux * step;
    this.pos.z += uz * step;
    this.turnTo(Math.atan2(ux, uz), dt);
    this.moving = speed;
  }

  turnTo(target, dt) {
    let diff = target - this.facing;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.facing += diff * Math.min(1, dt * 12);
  }

  // You hit them with weapon def from (x, z). Returns the egg they carried if this hit knocked them
  // down (it is no longer theirs), true if knocked down without an egg, or null.
  hit(def, from) {
    if (this.stunned) return null;
    if (this.hitT <= 0) this.hitsTaken = 0;
    this.hitsTaken++;
    this.hitT = HIT_MEMORY;
    const dx = this.pos.x - from.x, dz = this.pos.z - from.z, d = Math.hypot(dx, dz) || 1;
    this.push = { x: (dx / d) * 14, z: (dz / d) * 14 };
    const head = this.pos.clone().setY(EGG_Y + 1);
    if (this.hitsTaken < def.hits) {
      this.fx?.floatText(`${this.hitsTaken}/${def.hits}`, head, '#ffe14a', 1.1);
      this.fx?.burst(this.pos.clone().setY(3), def.color, 8, 10);
      return null;
    }
    // knocked down
    this.hitsTaken = 0;
    this.state = 'down';
    this.downT = 1.6;
    this.target = null;
    this.push = { x: (dx / d) * 26, z: (dz / d) * 26 };
    this.fx?.floatText('KO!', head, '#ff4a4a', 1.5);
    this.fx?.burst(this.pos.clone().setY(3), def.color, 18, 16);
    this.fx?.smoke(this.pos.clone().setY(1), '#ffffff', 8, 5);
    return this.dropEgg() || true;
  }

  // ctx: { dt, player, playerSafe, spots, rivals, wallDown, onSwingAt(rival) }
  update(ctx) {
    const { dt, player } = ctx;
    this.moving = 0;
    this.hitT -= dt;
    this.attackCd -= dt;
    // a push from a hit slides them back
    if (this.push) {
      this.pos.x += this.push.x * dt; this.pos.z += this.push.z * dt;
      this.push.x *= 1 - dt * 6; this.push.z *= 1 - dt * 6;
      if (Math.abs(this.push.x) + Math.abs(this.push.z) < 0.5) this.push = null;
    }
    // the night wall: anyone in the alley is put back out in the hub
    if (ctx.wallDown && this.pos.z < WORLD.wallZ) {
      this.pos.set(START_POINT.x + (Math.random() - 0.5) * 16, 0, START_POINT.z + (Math.random() - 0.5) * 16);   // (back to the starting point)
      this.target = null;
      if (this.state !== 'down') this.goHome();
    }

    const dPlayer = Math.hypot(player.pos.x - this.pos.x, player.pos.z - this.pos.z);
    const hunt = player.carried && !ctx.playerSafe && !this.egg && player.pos.y < 6;

    switch (this.state) {
      case 'rest':
        this.timer -= dt;
        if (hunt && dPlayer < CHASE_START) this.state = 'chase';
        else if (this.timer <= 0 && !this.pickEgg(ctx.spots, ctx.rivals)) this.timer = 3;
        break;
      case 'toEgg': {
        if (hunt && dPlayer < CHASE_START) { this.state = 'chase'; this.target = null; break; }
        const t = this.target;
        if (!t || !t.egg || t.vanish) { this.target = null; if (!this.pickEgg(ctx.spots, ctx.rivals)) this.goHome(); break; }
        if (this.follow(dt, RUN)) { this.state = 'grab'; this.timer = 1.1; }
        break;
      }
      case 'grab': {
        const t = this.target;
        this.turnTo(Math.atan2((t?.px ?? t?.x ?? 0) - this.pos.x, (t?.pz ?? t?.z ?? 0) - this.pos.z), dt);
        this.timer -= dt;
        if (!t || !t.egg || t.vanish) { this.target = null; if (!this.pickEgg(ctx.spots, ctx.rivals)) this.goHome(); break; }
        if (this.timer <= 0) {
          this.carry(t.tier, 1.9 * (t.size || 1));
          ctx.place.clearSpot(t);
          this.target = null;
          this.goHome();
        }
        break;
      }
      case 'home':
        if (this.follow(dt, this.egg ? RUN_CARRY : RUN)) {
          if (this.egg) { ctx.onDeliver?.(this, this.egg); this.dropEgg(); }
          this.state = 'rest';
          this.timer = 4 + Math.random() * 6;
        } else if (hunt && dPlayer < CHASE_START) this.state = 'chase';
        break;
      case 'chase': {
        if (!hunt || dPlayer > CHASE_GIVE_UP) { this.state = 'rest'; this.timer = 1; this.goHome(); break; }
        const ux = (player.pos.x - this.pos.x) / (dPlayer || 1), uz = (player.pos.z - this.pos.z) / (dPlayer || 1);
        if (dPlayer > REACH - 1) this.moveTowards(dt, ux, uz, RUN, dPlayer - (REACH - 1.5));
        else this.turnTo(Math.atan2(ux, uz), dt);
        if (dPlayer < REACH && this.attackCd <= 0) {
          this.attackCd = this.def.cooldown + 0.55;
          this.avatar.punch();
          ctx.onSwingAt?.(this);
        }
        break;
      }
      case 'down':
        this.downT -= dt;
        if (this.downT <= 0) { this.state = 'rest'; this.timer = 0.6; }
        break;
      default:
        break;
    }

    // the body: knocked over while down, otherwise running / idle, the egg up over the head
    const fall = this.state === 'down' ? Math.min(1, (1.6 - this.downT) / 0.25) * Math.min(1, this.downT / 0.3) : 0;
    this.group.rotation.set(-fall * 1.35, this.facing, 0, 'YXZ');
    const a = this.avatar;
    a.speed = this.moving;
    a.anim = this.moving > 20 ? 'run' : this.moving > 1 ? 'walk' : 'idle';
    a.holding = !!this.egg;
    a.holdUp = true;
    if (ctx.animate) a.update(dt);
    if (this.egg) this.egg.mesh.rotation.y += dt * 0.8;
    this.tag.visible = ctx.animate;
  }

  dispose() {
    this.scene.remove(this.group);
    this.avatar.dispose?.();
  }
}
