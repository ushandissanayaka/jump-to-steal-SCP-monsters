// The Invite Friends spot in the lobby: a golden stage with three of the game's block characters
// dancing on it, cash floating round them and a turning ring of lights. Walking up to it opens the
// Invite Friends window (Game.openShop('invite')); the tutorial's tour of the shops ends here.

import * as THREE from 'three';
import { makeBillboard, FONT_TITLE } from '../util/canvasText.js';
import { Voxels } from '../util/bake.js';
import { FRIEND_BOOST } from '../../shared/worldCatalog.js';
import { InviteDancer } from './InviteDancer.js';

export const INVITE_RADIUS = 9;   // the stage's
const H = 1.4;                    // its height
const LIGHTS = 20;
const CREW = [['Giggle Grin', 0, 1.2, 2.1, 0], ['Stringling', -5, -1.4, 1.5, 0.12], ['Grabby Clump', 5, -1.4, 1.5, -0.12]];   // name, x, z, size, turn

export class InviteSpot {
  // physics: its stage is solid
  constructor(scene, physics, x, z, ry = 0) {
    this.group = new THREE.Group();
    this.group.position.set(x, 0, z);
    this.group.rotation.y = ry;
    scene.add(this.group);
    physics.addCircle(x, z, INVITE_RADIUS);

    const disc = (r, h, y, color) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 40), new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
      m.position.y = y + h / 2;
      m.receiveShadow = true;
      this.group.add(m);
    };
    disc(INVITE_RADIUS, H * 0.6, 0, '#ff5ac8');
    disc(INVITE_RADIUS - 0.7, H * 0.4, H * 0.6, '#ffd21f');
    // the lights round its edge: a wave runs through them
    this.lights = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), LIGHTS);
    const m = new THREE.Matrix4();
    for (let i = 0; i < LIGHTS; i++) {
      const a = (i / LIGHTS) * Math.PI * 2;
      this.lights.setMatrixAt(i, m.makeTranslation(Math.cos(a) * (INVITE_RADIUS - 0.35), H * 0.6 + 0.2, Math.sin(a) * (INVITE_RADIUS - 0.35)));
      this.lights.setColorAt(i, new THREE.Color('#ffffff'));
    }
    this.group.add(this.lights);

    const sign = makeBillboard([
      { text: 'INVITE FRIENDS', size: 84, fill: '#ffd21f', font: FONT_TITLE, weight: 400 },
      { text: `+${FRIEND_BOOST.invite}% Cash and +10% Luck`, size: 50, fill: '#7dff3f' },
    ], 5.2);
    sign.position.y = 21;
    this.group.add(sign);

    this.dancers = CREW.map(([name, dx, dz, k, turn]) => {
      const d = new InviteDancer(name);   // (all to one beat)
      d.root.position.set(dx, H, dz);
      d.root.scale.setScalar(k);
      d.root.rotation.y = turn;
      this.group.add(d.root);
      return d;
    });

    // stacks of cash floating round them
    const v = new Voxels();
    v.box(0, -1.1, 0, 3.2, 1.1, 1.9, '#3fcf4b').box(0, 0, 0, 3.2, 1.1, 1.9, '#5ae065').box(0, -1.12, 0, 0.8, 2.25, 1.95, '#ffd21f');
    const first = v.mesh({ castShadow: false });
    this.stacks = Array.from({ length: 6 }, (_, i) => {
      const s = i ? new THREE.Mesh(first.geometry, first.material) : first;
      s.scale.setScalar(0.7);
      this.group.add(s);
      return s;
    });
    this.c = new THREE.Color();
  }

  update(dt, time) {
    for (const d of this.dancers) d.update(dt);
    this.stacks.forEach((s, i) => {
      const a = (i / this.stacks.length) * Math.PI * 2 + time * 0.5;
      s.position.set(Math.cos(a) * 10.5, 7 + (i % 3) * 3 + Math.sin(time * 1.6 + i * 2) * 0.8, Math.sin(a) * 10.5);
      s.rotation.set(Math.sin(time + i) * 0.5, time * 0.8 + i, 0);
    });
    for (let i = 0; i < LIGHTS; i++) this.lights.setColorAt(i, this.c.setHSL((i / LIGHTS + time * 0.25) % 1, 1, 0.5 + 0.25 * Math.max(0, Math.sin(time * 6 - i * 1.2))));
    this.lights.instanceColor.needsUpdate = true;
  }
}
