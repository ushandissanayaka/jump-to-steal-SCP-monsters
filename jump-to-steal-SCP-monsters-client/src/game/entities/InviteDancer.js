// The block characters who dance for the Invite Friends spot in the lobby (InviteSpot.js) and in its
// window (ui/vid/DancerView.jsx). Each goes through the same few dances, one after another, to one beat.

import * as THREE from 'three';
import { MonsterBody } from './Monsters.js';
import { SUPERS } from './BlockHeroes.js';

const BEAT = 6.2;    // the beat (radians a second: one step left and right each turn)
const EACH = 5;      // seconds of each dance
const mix = (a, b, k) => a + (b - a) * k;

// a dance sets these: arms out to the side (0 down .. 2.8 straight up) and forward, elbows, legs up in
// front, knees, the chest's lean and twist, the hop. [right, left] each.
const DANCES = [
  // hands in the air, waving from side to side
  (s) => ({ out: [2.35 + s * 0.35, 2.35 - s * 0.35], fwd: [0, 0], el: [-0.3, -0.3], leg: [Math.max(0, s) * 0.5, Math.max(0, -s) * 0.5], tilt: s * 0.16, twist: 0, hop: 0.5 }),
  // disco: one hand points up, the other down across, then the other way round
  (s) => ({ out: [mix(0.25, 2.5, (s + 1) / 2), mix(2.5, 0.25, (s + 1) / 2)], fwd: [mix(-0.7, 0, (s + 1) / 2), mix(0, -0.7, (s + 1) / 2)], el: [-0.2, -0.2], leg: [0, 0], tilt: s * 0.12, twist: s * 0.3, hop: 0.25 }),
  // running man: knees high, arms pumping
  (s) => ({ out: [0.2, 0.2], fwd: [-1.1 - s * 0.8, -1.1 + s * 0.8], el: [-1.3, -1.3], leg: [Math.max(0, s) * 1.15, Math.max(0, -s) * 1.15], tilt: 0, twist: s * 0.12, hop: 0.6 }),
  // the twist
  (s) => ({ out: [0.7, 0.7], fwd: [-0.7, -0.7], el: [-1.2, -1.2], leg: [0.12, 0.12], tilt: Math.cos(s * 1.5) * 0.06, twist: s * 0.6, hop: 0.12 }),
];

export class InviteDancer {
  // name: whose dance it is (a name of BlockHeroes.js); offset: seconds ahead in the dances
  constructor(name = 'Giggle Grin', offset = 0) {
    this.body = new MonsterBody((SUPERS.find((h) => h.name === name) || SUPERS[0]).look);
    this.body.root.scale.setScalar(5.5 / this.body.tall);
    this.root = new THREE.Group();   // placed by the caller; the character hops and turns inside it
    this.root.add(this.body.root);
    this.t = offset;
  }

  update(dt) {
    this.t += dt;
    const t = this.t, n = DANCES.length, i = Math.floor(t / EACH) % n;
    const s = Math.sin(t * BEAT), a = DANCES[i](s), b = DANCES[(i + 1) % n](s);
    const k = Math.max(0, Math.min(1, ((t % EACH) - EACH + 0.5) / 0.5));   // (the last half second flows into the next dance)
    const v = (f) => mix(f(a), f(b), k);
    const body = this.body, B = body.bones;
    body.update(dt);
    B.ArmR_Offset.rotation.set(v((d) => d.fwd[0]), 0, -v((d) => d.out[0]));
    B.ArmL_Offset.rotation.set(v((d) => d.fwd[1]), 0, v((d) => d.out[1]));
    body.elbows.forEach((e, j) => { e.rotation.x = v((d) => d.el[j]); });
    ['LegR_Offset', 'LegL_Offset'].forEach((bone, j) => {
      const up = v((d) => d.leg[j]);
      B[bone].rotation.set(-up, 0, 0);
      body.knees[j].rotation.x = 0.04 + up * 1.35;
    });
    B.Spine1.rotation.set(0, v((d) => d.twist), v((d) => d.tilt));
    body.root.position.y = Math.abs(Math.cos(t * BEAT)) * v((d) => d.hop);
    body.root.rotation.y = Math.sin(t * 0.9) * 0.4;
  }
}
