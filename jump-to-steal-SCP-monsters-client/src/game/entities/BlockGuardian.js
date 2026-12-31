// The protectors of the track's ten stages:
//
//   1  SCP-999, a heap of orange slime, and
//   2  SCP-636, a black ball of eyes: smooth things with no legs that move themselves (ScpGuardians.js)
//   3..10  monsters built out of big studded toy blocks (KEEPERS in MonsterLooks.js), each walking on legs of its own
//          (see walk: the feet stay where they are put down, heel first, and roll off over the toes)
//
// Each works like every protector (a CountryGuardian underneath: roam / chase / return, catching a
// thief). Only the body is its own: a few block meshes hung on joints (hips, knees, ankles, toes, shoulders, elbows).
// They face +z; their right hand is at -x.

import * as THREE from 'three';
import { CountryGuardian } from './CountryGuardian.js';
import { LEG, THIGH, SHIN, ANKLE, BALL, HEEL } from './BlockKit.js';
import { monsterGuard } from './Monsters.js';
import { KEEPERS } from './MonsterLooks.js';
import { slime, eyeball } from './ScpGuardians.js';
import { makeBillboard, FONT_TITLE } from '../util/canvasText.js';
import { trackY, STAGE_UPPERS, stageStart } from '../util/trackHeight.js';
import { WORLD } from '../../shared/gameData.js';

// ---------------------------------------------------------------- who guards what
// Each look's build fills `body` (it leans and bobs; its origin is at the hips) and returns the joints:
// { legs: [right, left], arms: [right, left], live(time, rage): the rest of it }, with top: how high it stands over the hips

//   size: its blocks' scale; reach: from its middle to its furthest end (blocks), so it keeps off the walls
const keeper = (name) => (body, root) => monsterGuard(KEEPERS[name], body, root);
const LOOKS = [
  { name: 'SCP-999', build: slime, size: 1.9, reach: 12, colors: ['#ff9a1a', '#ffe04a'] },
  { name: 'SCP-636', build: eyeball, size: 2, reach: 9, colors: ['#8a8cff', '#ffffff'] },
  { name: 'The Handful', build: keeper('handful'), size: 1.75, reach: 13, colors: ['#ff4a6a', '#ffe0b0'] },
  { name: 'Masked Giant', build: keeper('maskgiant'), size: 1.85, reach: 9, colors: ['#ff8a1a', '#ffffff'] },
  { name: 'Two-Neck Jack', build: keeper('twoneck'), size: 1.8, reach: 13, colors: ['#ff3a4a', '#ffffff'] },
  { name: 'Boar King', build: keeper('boarking'), size: 2.05, reach: 10, colors: ['#c88a62', '#ffd23a'] },
  { name: 'Kraken Man', build: keeper('kraken'), size: 2, reach: 14, colors: ['#4ab0f0', '#ffb01e'] },
  { name: 'The Furnace', build: keeper('furnace'), size: 2.2, reach: 10, colors: ['#ff5a1a', '#ffe04a'] },
  { name: 'Beast Medley', build: keeper('medley'), size: 2.05, reach: 14, colors: ['#7ac84a', '#ff5a3a'] },
  { name: 'Hundred-Hand Overlord', build: keeper('overlord'), size: 2.25, reach: 15, colors: ['#ff2a1a', '#ffc21e'] },
];

export class BlockGuardian extends CountryGuardian {
  // stage: 1..10; country: the stage's country (its pets and data keep using it)
  constructor(scene, home, { stage = 1, country = 'Jamaica' } = {}) {
    super(scene, home, { name: country, stage });
    const L = LOOKS[stage - 1];
    this.name = L.name;
    this.colors = L.colors;
    this.size = L.size;
    this.reach = L.reach * L.size;
    this.target = this.pickSpot();   // (again: the first pick was made before its reach was known)
    // (the country's block shape is not used)
    for (const c of [...this.body.children]) { this.body.remove(c); c.geometry?.dispose?.(); }
    this.outline = { visible: false, material: { opacity: 0 } };
    this.rig = new THREE.Group();
    this.rig.scale.setScalar(L.size);
    this.trunk = new THREE.Group();   // (everything over the hips)
    this.trunk.position.y = LEG;
    this.rig.add(this.trunk);
    this.body.add(this.rig);
    this.parts = L.build(this.trunk, this.rig);
    if (this.parts.own) this.trunk.position.y = 0;   // (no legs under it)
    this.bodyHeight = ((this.parts.own ? 0 : LEG) + this.parts.top) * L.size;
    this.width = L.reach * 1.6 * L.size;
    const tag = makeBillboard([{ text: L.name, size: 64, fill: '#ff3b52', font: FONT_TITLE, weight: 400 }], 5);
    tag.position.y = this.bodyHeight + 4;
    this.group.add(tag);
    this.step = 0;      // where in its stride it is (0..1: a step with each leg)
    this.stride = 0;    // 0 standing .. 1 walking
    this.rage = 0;      // 0 calm .. 1 chasing
    this.strike = 0;    // 1 .. 0: the blow that sends a thief flying
    this.animDt = 0;
  }

  get height() { return this.bodyHeight; }

  // (a long one keeps further off the walls and the ledge)
  bounds() {
    const A = WORLD.alleyHalf, r = this.reach + 3;
    return { x0: -A + r, x1: A - r, z0: STAGE_UPPERS[this.stage].z + r, z1: stageStart(this.stage) - r };
  }

  update(dt, time, player, safeZ, onCatch) {
    super.update(dt, time, player, safeZ, (at) => { this.strike = 1; onCatch?.(at); });
    // it walks on the floor (a country floats): off a ledge it drops, up one it leaps
    const g = this.group.position, floorY = trackY(g.z);
    const fy = this.feetY ?? floorY, gap = floorY - fy;
    this.feetY = Math.abs(gap) < 0.05 ? floorY : fy + gap * Math.min(1, dt * 9);
    g.y = this.feetY + (this.hop > 0 ? Math.sin((1 - this.hop) * Math.PI) * 5 : 0);
    this.body.rotation.set(0, 0, 0);
    this.footRing.position.y = floorY + 0.15;
    this.animDt += dt;
    if (this.lite) return;             // (far away: catches up when it is near again)
    this.pose(Math.min(0.12, this.animDt), time);
    this.animDt = 0;
  }

  pose(dt, time) {
    const chase = this.state === 'chase', ease = Math.min(1, dt * 7), { arms } = this.parts;
    this.stride += ((this.speed > 0 ? 1 : 0) - this.stride) * ease;
    this.rage += ((chase ? 1 : 0) - this.rage) * ease;
    this.strike = Math.max(0, this.strike - dt * 2.2);
    if (this.parts.own) { this.parts.pose(dt, time, this); return; }
    this.parts.live?.(time, this.rage);
    const k = this.stride, breath = Math.sin(time * 2), [p, sway] = this.walk(dt);
    const s = Math.cos(p * Math.PI * 2);         // 1: the right foot is out in front .. -1: the left one
    // the chest turns against the hips and hangs over the leg it stands on; it leans into a run
    this.trunk.rotation.set(0.05 * k + 0.2 * this.rage + 0.03 * k * Math.cos(p * Math.PI * 4), s * 0.13 * k, -sway * 0.07);
    // the blow: up, then down hard
    const hit = this.strike > 0 ? Math.sin(Math.min(1, (1 - this.strike) * 2.2) * Math.PI) : 0;
    if (arms) {
      const [r, l] = arms, wave = Math.sin(time * 9) * 0.22 * this.rage;
      // the stick: carried low while it strolls, shaken over its head in the chase
      r.top.rotation.set(s * 0.5 * k * (1 - this.rage) - 0.15 - 1.45 * this.rage + wave + hit * 1.5, 0, -0.14);
      r.low.rotation.x = -0.45 - 0.35 * this.rage;
      l.top.rotation.set(-s * (0.5 + 0.5 * this.rage) * k + breath * 0.05, 0, 0.14);
      l.low.rotation.x = -0.3 - 0.9 * this.rage - 0.25 * k * (1 + s);   // (the elbow gives as the arm comes forward)
    }
  }

  // The legs. Each foot is put down heel first out in front, stays exactly there while the body passes over it,
  // rolls off over the ball of the foot (the toes stay flat) and swings forward again with the knee folded;
  // the stride goes on by the ground really covered, so no foot slides. In the chase it is a run: longer
  // strides, both feet off the ground between them. Returns [where in the stride, how far it leans to a side].
  walk(dt) {
    const k = this.stride, r = this.rage, mix = (a, b) => a + (b - a) * r, TAU = Math.PI * 2;
    const S = mix(2.8, 4.4), down = mix(0.62, 0.36);      // half a step's length; how much of the time a foot is down
    const lift = mix(0.9, 2.6), roll = mix(0.75, 0.95), heel = mix(0.32, 0.12);
    this.step = (this.step + Math.min(3.4, (this.speed * down) / (2 * S * this.size)) * dt) % 1;
    const p = this.step, mid = Math.cos((p - down / 2) * TAU * 2);   // 1: right over a foot
    // the hips: up over the standing leg in a walk, down on it in a run; and over to its side
    const hipY = LEG - k * mix(0.22, 0.7) + k * mid * mix(0.2, -0.4);
    const sway = -Math.cos((p - down / 2) * TAU) * k * mix(0.7, 0.25);
    this.trunk.position.set(sway, hipY + 0.06 * Math.sin(this.step * TAU) * (1 - k), 0);
    this.parts.legs.forEach((l, i) => {
      const q = (p + i * 0.5) % 1;
      let z, tilt, up = 0;                                 // the foot, its tilt (> 0: on its toes), how high it swings
      if (q < down) {
        const u = q / down;
        z = S * (1 - 2 * u);
        tilt = u < 0.18 ? -heel * (1 - u / 0.18) : u > 0.58 ? roll * ((u - 0.58) / 0.42) ** 1.6 : 0;
      } else {
        const u = (q - down) / (1 - down), e = u * u * (3 - 2 * u);
        z = S * (2 * e - 1);
        tilt = roll + (-heel - roll) * Math.min(1, e * 1.15);
        up = lift * Math.sin(Math.PI * u ** 0.8);
      }
      z *= k; tilt *= k; up *= k;
      // the ankle, with the foot tilted over its ball or its heel
      const edge = tilt > 0 ? BALL : HEEL, c = Math.cos(tilt), n = Math.sin(tilt);
      const y = ANKLE * c + edge * n + up - hipY;
      z += edge + ANKLE * n - edge * c;
      // thigh and shin reach for it, the knee forward
      const d = Math.min(THIGH + SHIN - 0.02, Math.hypot(y, z));
      const at = Math.atan2(-z, -y) - Math.acos((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d));
      const bend = Math.PI - Math.acos((THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN));
      l.top.position.set(l.x + sway, hipY, 0);
      l.top.rotation.set(at, 0, -sway / LEG);
      l.low.rotation.x = bend;
      l.foot.rotation.x = tilt - at - bend;
      l.toes.rotation.x = -Math.max(0, tilt);
    });
    return [p, sway];
  }
}
