// The stage a lined-up character stands on in a frame: a big square pedestal with a glowing edge and a
// glowing top, and over the character a square plate whose underside glows. Between them a soft
// square column of light, so the character is lit from below and above in the frame's highlight
// colour, and magic dust rising from the stage up to the plate. The glow pulses gently.
//
// Cheap: the solid parts are one mesh, the glowing lines one more, the soft glows (top, column, floor)
// three, the dust one Points; the dust only moves while the stage is near enough to be seen, and how
// much of it there is follows the quality (Game passes dust).

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';
import { glowTexture } from '../util/textures.js';

let _glow = null;
const glowMap = () => (_glow ??= glowTexture());
const _c = new THREE.Color();

export class CrewStage {
  // x, y, z: the stage's spot (y: the floor); height: the character's height; k: their size
  // (scale / 2.3); color: the frame's highlight colour; dark / trim: the frame's own colours;
  // maxTop: the highest the plate may go over the floor (under the next floor's slab);
  // dust: how many motes of magic dust rise from it
  constructor(scene, { x, y, z, height, k = 1, color = '#ffe14a', dark = '#3a3a48', trim = '#9a9aa8', maxTop = Infinity, dust = 20 }) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.position.set(x, y, z);
    scene.add(this.group);
    const S = 9 * Math.min(k, 2), H = 1.6 * k;          // the pedestal: S wide (big, but never crowding the next), H high
    this.H = H;
    const plateY = Math.min(H + height + 3.6 * k, maxTop - 1.4 * k);
    const P = S * 1.08;                                 // the plate overhead
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

    // the solid parts: a stepped square pedestal and the plate, with trim
    const v = new Voxels();
    v.box(0, 0, 0, S + 1.2 * k, H * 0.45, S + 1.2 * k, dark);
    v.box(0, H * 0.45, 0, S, H * 0.35, S, trim);
    v.box(0, H * 0.8, 0, S - 0.6 * k, H * 0.2, S - 0.6 * k, dark);
    for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) v.box(cx * (S / 2 + 0.2 * k), 0, cz * (S / 2 + 0.2 * k), 1.1 * k, H * 1.05, 1.1 * k, trim);   // corner posts
    v.box(0, plateY + 0.15 * k, 0, P, 0.8 * k, P, dark);
    v.box(0, plateY + 0.95 * k, 0, P * 0.86, 0.35 * k, P * 0.86, trim);
    this.solid = v.mesh();
    this.group.add(this.solid);

    // the glowing lines: round the pedestal's top edge, the corner posts' tops, the plate's rim and
    // its underside (unlit, so they shine)
    const g = new Voxels();
    const e = 0.22 * k;
    for (const s of [-1, 1]) {
      g.box(0, H - e, s * (S / 2 - 0.3 * k), S - 0.6 * k, e, e, color);
      g.box(s * (S / 2 - 0.3 * k), H - e, 0, e, e, S - 0.6 * k, color);
      g.box(0, plateY - e * 0.5, s * (P / 2), P + e, e * 1.4, e, color);
      g.box(s * (P / 2), plateY - e * 0.5, 0, e, e * 1.4, P + e, color);
    }
    for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.box(cx * (S / 2 + 0.2 * k), H * 1.05, cz * (S / 2 + 0.2 * k), 0.7 * k, 0.5 * k, 0.7 * k, color);
    g.box(0, plateY - 0.06, 0, P * 0.84, 0.06, P * 0.84, color);      // the underside
    this.lines = new THREE.Mesh(g.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true }));
    this.group.add(this.lines);

    // the soft glows: on the pedestal's top, the column of light, and on the floor round it
    this.topMat = new THREE.MeshBasicMaterial({ map: glowMap(), color, ...add, opacity: 0.7 });
    const top = new THREE.Mesh(new THREE.PlaneGeometry(S * 1.1, S * 1.1), this.topMat);
    top.rotation.x = -Math.PI / 2; top.position.y = H + 0.05;
    this.beamMat = new THREE.MeshBasicMaterial({ color, ...add, opacity: 0.13, side: THREE.DoubleSide });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(P * 0.5, S * 0.5, plateY - H, 4, 1, true), this.beamMat);
    beam.rotation.y = Math.PI / 4;                       // (four sides: a square column)
    beam.scale.set(Math.SQRT2, 1, Math.SQRT2);
    beam.position.y = H + (plateY - H) / 2;
    this.floorMat = new THREE.MeshBasicMaterial({ map: glowMap(), color, ...add, opacity: 0.45 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(S * 2.6, S * 2.6), this.floorMat);
    floor.rotation.x = -Math.PI / 2; floor.position.y = 0.07;
    this.group.add(top, beam, floor);

    // the magic dust rising from the stage up to the plate
    this.dustN = Math.max(0, dust | 0);
    this.span = { r: S * 0.42, y0: H + 0.3, y1: plateY - 0.6 };
    if (this.dustN) {
      const pos = new Float32Array(this.dustN * 3), col = new Float32Array(this.dustN * 3);
      this.motes = [];
      for (let i = 0; i < this.dustN; i++) {
        this.motes.push({ a: Math.random() * Math.PI * 2, r: Math.random() * this.span.r, t: Math.random(), sp: 0.25 + Math.random() * 0.3, spin: (Math.random() - 0.5) * 1.6 });
        _c.set(i % 3 === 0 ? '#ffffff' : color);
        col.set([_c.r, _c.g, _c.b], i * 3);
      }
      const dg = new THREE.BufferGeometry();
      dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      dg.setAttribute('color', new THREE.BufferAttribute(col, 3));
      this.dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.75 * k, map: glowMap(), vertexColors: true, ...add }));
      this.dust.frustumCulled = false;
      this.group.add(this.dust);
      this.moveDust(0);
    }
    this.pop = 0;
    this.group.scale.setScalar(0.01);
  }

  // the top of the pedestal (where the character stands)
  get standY() { return this.group.position.y + this.H; }

  moveDust(dt) {
    const p = this.dust.geometry.attributes.position, { r, y0, y1 } = this.span;
    this.motes.forEach((m, i) => {
      m.t += dt * m.sp;
      if (m.t > 1) { m.t -= 1; m.a = Math.random() * Math.PI * 2; m.r = Math.random() * r; }
      m.a += dt * m.spin;
      p.setXYZ(i, Math.cos(m.a) * m.r, y0 + (y1 - y0) * m.t, Math.sin(m.a) * m.r);
    });
    p.needsUpdate = true;
  }

  // near: close enough to be seen (the dust only moves then)
  update(dt, time, near = true) {
    if (this.pop < 1) {
      this.pop = Math.min(1, this.pop + dt * 2.2);
      const k = this.pop;
      this.group.scale.setScalar(1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2);
    }
    this.group.visible = near;
    if (!near) return;
    const pulse = 0.8 + 0.2 * Math.sin(time * 2.4 + this.group.position.x);
    this.topMat.opacity = 0.7 * pulse;
    this.beamMat.opacity = 0.13 * pulse;
    this.floorMat.opacity = 0.45 * pulse;
    if (this.dust) this.moveDust(dt);
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse((o) => { o.geometry?.dispose(); if (o !== this.solid) o.material?.dispose?.(); });   // (the solid part shares the voxel material)
  }
}
