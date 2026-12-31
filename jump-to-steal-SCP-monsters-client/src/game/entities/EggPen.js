// A stolen egg put down in your frame, growing until its character hatches out:
//
//   landing   it flies from over your head down onto its spot and lands with a puff of magic
//   growing   the egg itself grows bigger and bigger (from a small egg to a big one), standing in a
//             glowing ring in its own colour; waves of light keep spreading out round it and magic dust
//             spirals up. Over it: its name, the time left and a bar filling up.
//   ready     fully grown: it shakes (it wants out!), a beam of light rises from it and the label says
//             "READY! Hold E to Hatch"
//   bursting  hold E: it swells and cracks open, the shell flies apart with a flash and a big wave;
//             then done() (the character steps out, see Game.hatchPad)
//
// Cheap: the egg shares its geometry, the waves are three rings reused, the dust is one Points draw.

import * as THREE from 'three';
import { createVoxelEgg } from './VoxelEgg.js';
import { canvasTexture, drawOutlinedText, FONT_TITLE } from '../util/canvasText.js';

import { glowTexture } from '../util/textures.js';

const HOVER = 2.4;   // how high a placed box floats over its slot

// every box placed in a frame grows for 30 seconds before it can be opened (the 2x Hatch / VIP
// passes still make it quicker: Game.growMult)
export const BOX_GROW_SECONDS = 30;
export const hatchTime = () => BOX_GROW_SECONDS;

const SCALE_FROM = 2.2, SCALE_TO = 4.4;   // the box's size as it grows in the pen (~2.6 tall per scale): big on its glass stage
const WAVE_EVERY = 1.1;
const DUST = 36;

let _glow = null;
const glowMap = () => (_glow ??= glowTexture());

function dynamicLabel(width = 512, height = 240, worldH = 4.8) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const tex = canvasTexture(c);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sprite.scale.set(worldH * (width / height), worldH, 1);
  sprite.renderOrder = 5;
  let last = '';
  // lines: [{ text, fill, size, font }]; bar: 0..1 (a progress bar under them) or null
  sprite.userData.draw = (lines, bar = null, barColor = '#5dff4a') => {
    const key = JSON.stringify([lines, bar == null ? null : Math.round(bar * 60)]);
    if (key === last) return;
    last = key;
    const g = c.getContext('2d');
    g.clearRect(0, 0, width, height);
    lines.forEach((l, i) => drawOutlinedText(g, l.text, width / 2, 46 + i * 70, { size: l.size || 54, fill: l.fill || '#ffffff', font: l.font, weight: l.font ? 400 : 700, glow: false, strokeWidth: 7 }));
    if (bar != null) {
      const bx = 96, by = 46 + lines.length * 70 - 14, bw = width - 192, bh = 26;
      g.fillStyle = '#14141a'; roundRect(g, bx - 4, by - 4, bw + 8, bh + 8, 16); g.fill();
      g.fillStyle = '#2a2e44'; roundRect(g, bx, by, bw, bh, 12); g.fill();
      if (bar > 0.01) { g.fillStyle = barColor; roundRect(g, bx, by, Math.max(bh, bw * bar), bh, 12); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,0.35)'; roundRect(g, bx + 4, by + 3, Math.max(0, bw * bar - 8), 7, 4); g.fill();
    }
    tex.needsUpdate = true;
  };
  return sprite;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

const tierColor = (tier) => (tier.color === '#1a1a22' ? '#4dffa6' : tier.color);

export class HatchPod {
  // x, z: its spot; opts: { y: the floor it stands on, from: Vector3 where it flies in from (world) }
  constructor(scene, x, z, tier, { y = 0, from = null } = {}) {
    this.scene = scene;
    this.tier = tier;
    this.x = x;
    this.z = z;
    this.y = y;
    this.t = 0;
    this.total = hatchTime(tier);
    this.state = from ? 'landing' : 'growing';   // landing | growing | ready | bursting | done
    this.landT = 0;
    this.from = from ? from.clone() : null;
    this.group = new THREE.Group();
    this.group.position.set(x, y, z);
    scene.add(this.group);
    const color = new THREE.Color(tierColor(tier));
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

    // the glowing ring it stands in, and a soft glow on the ground (children[0])
    this.base = new THREE.Group();
    const ringMat = new THREE.MeshBasicMaterial({ color, ...add, opacity: 0.9, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(5.2, 6, 48), ringMat);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.12;
    const glowMat = new THREE.MeshBasicMaterial({ map: glowMap(), color, ...add, opacity: 0.55 });
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), glowMat);
    glow.rotation.x = -Math.PI / 2; glow.position.y = 0.1;
    this.base.add(ring, glow);
    this.base.userData = { ringMat, glowMat };
    this.group.add(this.base);

    // the egg itself (it grows)
    this.eggHolder = new THREE.Group();
    this.egg = createVoxelEgg(tier, 1);
    this.eggHolder.add(this.egg);
    this.eggHolder.scale.setScalar(SCALE_FROM);
    this.group.add(this.eggHolder);
    if (this.from) this.eggHolder.position.copy(this.from).sub(this.group.position);   // (the group is not turned or scaled)

    // the waves of light spreading out round it (three rings, reused)
    this.waves = [0, 1, 2].map((i) => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 48), new THREE.MeshBasicMaterial({ color: i === 1 ? '#ffffff' : color, ...add, side: THREE.DoubleSide, opacity: 0 }));
      m.rotation.x = -Math.PI / 2; m.position.y = 0.2;
      m.userData.t = -i * (WAVE_EVERY / 3) - 0.01;
      this.group.add(m);
      return m;
    });

    // the magic dust spiralling up round it
    const pos = new Float32Array(DUST * 3), col = new Float32Array(DUST * 3);
    this.dust = [];
    const white = new THREE.Color('#ffffff'), gold = new THREE.Color('#ffe14a');
    for (let i = 0; i < DUST; i++) {
      this.dust.push({ a: Math.random() * Math.PI * 2, r: 2.5 + Math.random() * 3.5, y: Math.random() * 12, sp: 1.5 + Math.random() * 2.5, spin: 0.6 + Math.random() * 0.8 });
      const c = i % 4 === 0 ? white : i % 5 === 0 ? gold : color;
      col.set([c.r, c.g, c.b], i * 3);
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    dg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.dustPts = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.9, map: glowMap(), vertexColors: true, ...add, sizeAttenuation: true }));
    this.dustPts.frustumCulled = false;
    this.group.add(this.dustPts);

    // the beam of light once it is ready
    this.beamMat = new THREE.MeshBasicMaterial({ color, ...add, opacity: 0, side: THREE.DoubleSide });
    this.beam = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.2, 40, 20, 1, true), this.beamMat);
    this.beam.position.y = 20;
    this.beam.visible = false;
    this.group.add(this.beam);

    this.label = dynamicLabel();
    this.group.add(this.label);
    this.shell = [];
  }

  get ready() { return this.state === 'ready'; }

  // moved to another spot (when the frame lays its eggs out again)
  moveTo(x, y, z) {
    this.x = x; this.z = z; this.y = y;
    this.group.position.set(x, y, z);
  }

  // the egg bursts open; done() is called when the pieces are gone
  hatch(done) {
    if (this.state !== 'ready') return;
    this.state = 'bursting';
    this.burstT = 0;
    this.onDone = done;
    // the shell: chunks of it fly apart
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const cols = ['#ffffff', tierColor(this.tier), '#fff4d8'];
    const h = 2.6 * SCALE_TO;
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: cols[i % 3], transparent: true }));
      const a = (i / 16) * Math.PI * 2;
      m.position.set(Math.cos(a) * 1.5, h * (0.25 + Math.random() * 0.6), Math.sin(a) * 1.5);
      m.scale.setScalar(0.8 + Math.random() * 0.9);
      m.userData.vel = new THREE.Vector3(Math.cos(a) * (12 + Math.random() * 10), 10 + Math.random() * 16, Math.sin(a) * (12 + Math.random() * 10));
      this.group.add(m);
      this.shell.push(m);
    }
    this.shellGeo = geo;
    this.flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap(), color: tierColor(this.tier), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.flash.position.y = h * 0.5;
    this.group.add(this.flash);
    for (const w of this.waves) w.userData.t = 0;           // one big wave all at once
  }

  update(dt, time) {
    if (this.state === 'done') return;
    const tier = this.tier;
    const name = `${tier.name} Egg`, nameFill = tierColor(tier);
    let grow = Math.min(1, this.t / this.total);

    if (this.state === 'landing') {
      // flying in from over the player's head in an arc, then a little squash on landing
      this.landT += dt;
      const k = Math.min(1, this.landT / 0.55);
      const e = 1 - (1 - k) ** 2;
      const from = this.from.clone().sub(this.group.position);
      this.eggHolder.position.set(from.x * (1 - e), from.y * (1 - e) + HOVER * e + Math.sin(k * Math.PI) * 6, from.z * (1 - e));
      if (k >= 1) {
        this.eggHolder.position.set(0, HOVER, 0);
        this.state = 'growing';
        this.squash = 0.35;
        for (const w of this.waves) w.userData.t = Math.max(w.userData.t, 0);   // a puff of waves as it lands
      }
    } else if (this.state === 'growing') {
      this.t += dt;
      grow = Math.min(1, this.t / this.total);
      if (this.t >= this.total) this.state = 'ready';
    }

    // the egg's size: it grows smoothly, breathing a little; a squash when it lands
    const ease = grow * grow * (3 - 2 * grow);
    let s = SCALE_FROM + (SCALE_TO - SCALE_FROM) * ease;
    s *= 1 + Math.sin(time * 3) * 0.025;
    this.squash = Math.max(0, (this.squash || 0) - dt * 1.6);
    const sq = Math.sin(this.squash * 9) * this.squash * 0.5;
    if (this.state !== 'bursting') {
      this.eggHolder.scale.set(s * (1 + sq), s * (1 - sq), s * (1 + sq));
      this.egg.rotation.y += dt * 0.5;
    }

    // it floats a little over its slot, bobbing gently
    if (this.state === 'growing') this.eggHolder.position.y = HOVER + Math.sin(time * 1.8 + this.x) * 0.45;
    if (this.state === 'ready') {
      // it shakes in little bursts: it wants out
      const burst = (time % 1.3) < 0.5 ? 1 : 0.25;
      this.eggHolder.rotation.z = Math.sin(time * 26) * 0.12 * burst;
      this.eggHolder.rotation.x = Math.cos(time * 21) * 0.06 * burst;
      this.eggHolder.position.y = HOVER + Math.sin(time * 1.8 + this.x) * 0.45 + Math.abs(Math.sin(time * 8)) * 0.4 * burst;
      this.beam.visible = true;
      this.beamMat.opacity = 0.18 + 0.12 * Math.sin(time * 4);
      this.beam.rotation.y += dt;
    }

    // the waves keep spreading out (faster and brighter once it is ready)
    const every = this.state === 'ready' ? WAVE_EVERY * 0.7 : WAVE_EVERY;
    const reach = this.state === 'bursting' ? 22 : 11;
    for (const w of this.waves) {
      w.userData.t += dt;
      if (w.userData.t > every && this.state !== 'bursting') w.userData.t -= every;
      const k = Math.max(0, Math.min(1, w.userData.t / every));
      w.scale.setScalar(1.5 + k * reach);
      w.material.opacity = w.userData.t < 0 ? 0 : (1 - k) * (this.state === 'ready' ? 0.9 : 0.6);
    }

    // the dust spirals up round it
    const p = this.dustPts.geometry.attributes.position;
    const up = this.state === 'ready' ? 1.8 : 1;
    this.dust.forEach((d, i) => {
      d.y += dt * d.sp * up;
      d.a += dt * d.spin * up;
      if (d.y > 14) { d.y = 0.3; d.r = 2.5 + Math.random() * 3.5; }
      p.setXYZ(i, Math.cos(d.a) * d.r, d.y, Math.sin(d.a) * d.r);
    });
    p.needsUpdate = true;

    // the ring and the glow pulse
    const pulse = 0.5 + 0.5 * Math.sin(time * (this.state === 'ready' ? 7 : 3));
    this.base.userData.ringMat.opacity = 0.6 + pulse * 0.35;
    this.base.userData.glowMat.opacity = 0.35 + pulse * 0.3 + (this.state === 'ready' ? 0.2 : 0);

    // the label over it
    const eggTop = 2.6 * this.eggHolder.scale.y;
    this.label.position.y = HOVER + eggTop + 4.5;
    if (this.state === 'landing' || this.state === 'growing') {
      const left = Math.max(0, Math.ceil(this.total - this.t));
      this.label.userData.draw([{ text: name, fill: nameFill, size: 52 }, { text: `Growing... ${left}s`, fill: '#ffffff', size: 44 }], grow, grow > 0.8 ? '#5dff4a' : '#ffe14a');
    } else if (this.state === 'ready') {
      this.label.userData.draw([{ text: 'READY!', fill: '#5dff4a', size: 66, font: FONT_TITLE }, { text: 'Hold E to Hatch', fill: '#ffffff', size: 46 }]);
      this.label.scale.set(4.8 * (512 / 240) * (1 + pulse * 0.06), 4.8 * (1 + pulse * 0.06), 1);
    }

    if (this.state === 'bursting') {
      this.burstT += dt;
      const k = Math.min(1, this.burstT / 1.0);
      // the egg swells and flashes, then it is gone and the shell flies apart
      const sw = SCALE_TO * (1 + Math.min(1, k * 3) * 0.25);
      this.eggHolder.scale.setScalar(sw);
      this.eggHolder.rotation.z = Math.sin(this.burstT * 60) * 0.15 * (1 - k);
      this.eggHolder.visible = k < 0.28;
      this.label.visible = false;
      this.beam.visible = false;
      this.flash.material.opacity = Math.max(0, 1 - k * 2);
      this.flash.scale.setScalar(8 + k * 40);
      for (const m of this.shell) {
        m.visible = k >= 0.25;
        if (k < 0.25) continue;
        m.userData.vel.y -= 40 * dt;
        m.position.addScaledVector(m.userData.vel, dt);
        if (m.position.y < 0.4) { m.position.y = 0.4; m.userData.vel.multiplyScalar(0.5); m.userData.vel.y *= -0.4; }
        m.rotation.x += dt * 8; m.rotation.z += dt * 6;
        m.material.opacity = Math.max(0, 1 - (k - 0.25) / 0.75);
      }
      if (k >= 1) {
        this.state = 'done';
        this.dispose();
        this.onDone?.();
      }
    }
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse((o) => {
      if (o === this.egg) return;                          // (the egg's geometry is shared)
      o.geometry?.dispose();
      if (o.material && o.material.map !== _glow) o.material.map?.dispose?.();
      o.material?.dispose?.();
    });
  }
}
