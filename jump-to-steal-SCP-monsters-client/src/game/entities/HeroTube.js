// The glass tube a superhero stands in, on the spot in a frame where their box was opened:
//
//   podium     a round stepped stage at the bottom (dark metal, a silver step, glowing rings)
//   glass      a clear tube in its own colour (every tube in a frame a different colour), with
//              silver rims and four thin bars; closed at the top by a metal cap with a dome
//   lightning  bolts crackle down the inside of the glass from the cap to the podium every second or
//              two, lighting the tube up with a flash
//   glow       a soft column of light inside, a glow on the floor round it, and the rings; all of it
//              unlit, so it shines at night (stronger at night: HeroTube.night, 0 day .. 1 night)
//
// A new tube builds itself: the podium spreads out and the glass grows up, then the lid drops down
// onto it from above and shuts with a clunk and a flash (HeroTube.onClose), and the lightning starts.
// A tube that was already there (a save loaded, a frame laid out again) is put up closed: settle().
//
// The hero's name stands over the cap (Game / RemotePlot put the hero's own label at labelY).
// Cheap: a handful of meshes, the lightning is two small ribbon meshes whose points are rewritten
// only while a strike flickers; nothing moves while the tube is out of sight.

import * as THREE from 'three';
import { glowTexture } from '../util/textures.js';

let _glow = null;
const glowMap = () => (_glow ??= glowTexture());
const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

// one colour per tube (a frame's eight spots on a floor never share one)
export const TUBE_COLORS = ['#38d8ff', '#ff3ad2', '#ffd23a', '#4dff6a', '#ff7a2a', '#a35cff', '#ff3a52', '#2f7bff', '#3affd0', '#f4f4ff'];

const SEG = 14;       // points down each bolt
const BOLTS = 3;
const _c = new THREE.Color();
const WHITE = new THREE.Color('#ffffff');
const LID_TIME = 0.75;   // seconds for the lid to drop, bounce and settle

export class HeroTube {
  // 0 by day, 1 at night (Game sets it every frame)
  static night = 0;
  // called once when a new tube's lid shuts (Game plays the clunk if it is near you)
  static onClose = null;

  // x, y, z: the spot (y: the floor); scale / height: the hero's; color: the glass colour;
  // maxTop: the highest the cap may reach over the floor (under the next floor's slab)
  constructor(scene, { x, y, z, scale = 2.3, height = 12, color = '#38d8ff', maxTop = Infinity }) {
    this.scene = scene;
    const k = scale / 2.3;
    this.k = k;
    const R = this.R = Math.min(12.5, 1.6 + 2.3 * scale);
    const baseH = this.baseH = 1.1 + 0.55 * k;
    const capH = 0.9 + 0.35 * k;
    const want = height + (0.8 + 0.25 * scale) + 1.5 * scale + 2;
    const H = this.H = Math.max(height + 1, Math.min(want, maxTop - baseH - capH * 2));
    this.top = baseH + H + capH;          // (the cap's top, over the floor)
    this.crown = this.top + R * 0.55 * 0.32 + 1.1 * k;   // (the dome and the light on it)
    this.room = H - height;               // the headroom over the hero standing on the podium
    this.group = new THREE.Group();
    this.group.position.set(x, y, z);
    scene.add(this.group);
    const col = this.color = new THREE.Color(color);
    const bright = col.clone().lerp(new THREE.Color('#ffffff'), 0.35);

    // ---- the podium: three round steps with glowing rings
    const dark = new THREE.MeshStandardMaterial({ color: '#1d2130', metalness: 0.55, roughness: 0.35 });
    const silver = new THREE.MeshStandardMaterial({ color: '#c8d2e4', metalness: 0.85, roughness: 0.22 });
    this.mats = [dark, silver];
    const disc = (r, h, yb, mat, seg = 56) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.02, h, seg), mat);
      m.position.y = yb + h / 2;
      m.castShadow = true; m.receiveShadow = true;
      this.group.add(m);
      return m;
    };
    const h1 = baseH * 0.45, h2 = baseH * 0.33, h3 = baseH - h1 - h2;
    disc(R + 1.9 * k, h1, 0, dark);
    disc(R + 0.9 * k, h2, h1, silver);
    disc(R + 0.35 * k, h3, h1 + h2, dark);
    this.lineMat = new THREE.MeshBasicMaterial({ color: bright });
    const ring = (r, t, yy, mat = this.lineMat) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 72), mat);
      m.rotation.x = Math.PI / 2; m.position.y = yy;
      this.group.add(m);
      return m;
    };
    ring(R + 1.9 * k, 0.16 * k, h1);
    ring(R + 0.9 * k, 0.12 * k, h1 + h2);

    // ---- the glass: back faces first, then the front, both faintly lit in its colour
    const glassGeo = new THREE.CylinderGeometry(R, R, H, 56, 1, true);
    const glass = (side, opacity, order) => {
      const mat = new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity, roughness: 0.06, metalness: 0.25, emissive: col, emissiveIntensity: 0.12, side, depthWrite: false });
      const m = new THREE.Mesh(glassGeo, mat);
      m.position.y = baseH + H / 2;
      m.renderOrder = order;
      this.group.add(m);
      return mat;
    };
    this.glassBack = glass(THREE.BackSide, 0.16, 6);
    this.glassFront = glass(THREE.FrontSide, 0.22, 8);
    // the glass's shine: a bright streak down one side (unlit), turned to the front
    this.sheenMat = new THREE.MeshBasicMaterial({ color: '#ffffff', ...ADD, opacity: 0.18, side: THREE.DoubleSide });
    const sheen = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.004, R * 1.004, H * 0.92, 8, 1, true, -0.55, 0.22), this.sheenMat);
    sheen.position.y = baseH + H / 2;
    sheen.renderOrder = 9;
    this.group.add(sheen);
    // silver rims at the bottom and top of the glass, and four thin bars up it
    ring(R, 0.32 * k, baseH + 0.15 * k, silver);
    ring(R, 0.32 * k, baseH + H - 0.15 * k, silver);
    ring(R * 1.012, 0.1 * k, baseH + 0.75 * k);
    ring(R * 1.012, 0.1 * k, baseH + H - 0.75 * k);
    const barGeo = new THREE.CylinderGeometry(0.13 * k, 0.13 * k, H, 6);
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      const b = new THREE.Mesh(barGeo, silver);
      b.position.set(Math.cos(a) * R * 1.01, baseH + H / 2, Math.sin(a) * R * 1.01);
      this.group.add(b);
    }

    // ---- the cap: a silver lid, a dark dome on it with a light on top, a glowing ring under it
    const capY = baseH + H;
    const before = this.group.children.length;
    disc(R + 0.75 * k, capH * 0.55, capY, silver);
    disc(R + 0.2 * k, capH * 0.45, capY + capH * 0.55, dark);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(R * 0.55, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), dark);
    dome.scale.y = 0.32;
    dome.position.y = capY + capH;
    this.group.add(dome);
    this.beaconMat = new THREE.MeshBasicMaterial({ color: bright });
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.55 * k, 12, 8), this.beaconMat);
    beacon.position.y = capY + capH + R * 0.55 * 0.32 + 0.2 * k;
    this.group.add(beacon);
    ring(R + 0.75 * k, 0.12 * k, capY + capH * 0.55);
    // the emitter under the cap (where the lightning comes from)
    this.emitMat = new THREE.MeshBasicMaterial({ map: glowMap(), color: col, ...ADD, opacity: 0.6, side: THREE.DoubleSide });
    const emit = new THREE.Mesh(new THREE.CircleGeometry(R * 0.95, 32), this.emitMat);
    emit.rotation.x = Math.PI / 2; emit.position.y = capY - 0.08;
    this.group.add(emit);
    // all of the cap in one piece (the lid), so it can drop down onto the glass
    this.lid = new THREE.Group();
    for (const o of this.group.children.slice(before)) this.lid.add(o);
    this.group.add(this.lid);
    this.lid.visible = false;
    this.lidDrop = Math.min(H * 0.6, 4 + 6 * k);   // how far over the glass it starts
    this.lid.position.y = this.lidDrop;
    this.lidT = 0;
    this.closeFlash = 0;

    // ---- the glows: a column of light inside, the podium's top and the floor round it
    this.innerMat = new THREE.MeshBasicMaterial({ color: col, ...ADD, opacity: 0.07, side: THREE.DoubleSide });
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.95, R * 0.95, H * 0.98, 32, 1, true), this.innerMat);
    inner.position.y = baseH + H / 2;
    this.group.add(inner);
    this.topMat = new THREE.MeshBasicMaterial({ map: glowMap(), color: col, ...ADD, opacity: 0.55 });
    const top = new THREE.Mesh(new THREE.PlaneGeometry(R * 2.2, R * 2.2), this.topMat);
    top.rotation.x = -Math.PI / 2; top.position.y = baseH + 0.04;
    this.floorMat = new THREE.MeshBasicMaterial({ map: glowMap(), color: col, ...ADD, opacity: 0.4 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(R * 4.6, R * 4.6), this.floorMat);
    floor.rotation.x = -Math.PI / 2; floor.position.y = 0.06;
    this.group.add(top, floor);

    // ---- the lightning: a white-hot core and a wider glow in the tube's colour, as crossed ribbons
    this.span = { y0: baseH + 0.4, y1: capY - 0.2 };
    this.core = this.ribbons(0.09 * k, '#ffffff', 0.95);
    this.halo = this.ribbons(0.55 * k, bright, 0.5);
    this.core.mesh.visible = this.halo.mesh.visible = false;
    this.strike = null;
    this.nextStrike = 0.25;   // (one right away: the hero has just come out)

    this.pop = 0;
    this.group.scale.set(0.01, 0.01, 0.01);
  }

  // already standing and shut (no growing, no lid drop)
  settle() {
    this.pop = 1;
    this.group.scale.set(1, 1, 1);
    this.lidT = 1;
    this.lidHit = true;
    this.lid.position.y = 0;
    this.lid.visible = true;
  }

  // where the hero stands (the podium's top) and where their name goes (over the cap)
  get standY() { return this.group.position.y + this.baseH; }
  labelY(boost = 1) { return this.group.position.y + this.crown + 1.75 * boost + 0.4; }

  ribbons(width, color, opacity) {
    const n = BOLTS * (SEG + 1) * 4;
    const pos = new Float32Array(n * 3);
    const idx = [];
    for (let b = 0; b < BOLTS; b++) {
      for (let r = 0; r < 2; r++) {
        const base = (b * 2 + r) * (SEG + 1) * 2;
        for (let i = 0; i < SEG; i++) {
          const a = base + i * 2;
          idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({ color, ...ADD, opacity, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 10;
    this.group.add(mesh);
    return { mesh, mat, pos, width, opacity };
  }

  // new jagged paths for the bolts: from under the cap down the inside of the glass to the podium,
  // winding round the hero (never through them)
  reshape() {
    const { y0, y1 } = this.span, R = this.R;
    const pts = [];
    for (let b = 0; b < BOLTS; b++) {
      const a0 = Math.random() * Math.PI * 2, turn = (Math.random() - 0.5) * 1.6;
      const r0 = R * (0.72 + Math.random() * 0.16);
      const line = [];
      for (let i = 0; i <= SEG; i++) {
        const t = i / SEG, jit = i === 0 || i === SEG ? 0.2 : 1;
        const a = a0 + turn * t + (Math.random() - 0.5) * 0.28 * jit;
        const r = Math.min(R * 0.93, r0 + (Math.random() - 0.5) * R * 0.22 * jit);
        line.push([Math.cos(a) * r, y1 - (y1 - y0) * t + (Math.random() - 0.5) * 0.6 * jit, Math.sin(a) * r]);
      }
      pts.push(line);
    }
    for (const rb of [this.core, this.halo]) {
      const p = rb.pos;
      let o = 0;
      for (const line of pts) {
        for (let r = 0; r < 2; r++) {
          for (let i = 0; i <= SEG; i++) {
            const [x, y, z] = line[i];
            const w = rb.width * (1 - 0.45 * (i / SEG));
            const dx = r === 0 ? w : 0, dz = r === 0 ? 0 : w;
            p[o++] = x - dx; p[o++] = y; p[o++] = z - dz;
            p[o++] = x + dx; p[o++] = y; p[o++] = z + dz;
          }
        }
      }
      rb.mesh.geometry.attributes.position.needsUpdate = true;
    }
  }

  // near: close enough to be seen (nothing is moved otherwise)
  update(dt, time, near = true) {
    if (this.pop < 1) {
      // it rises out of the floor: the podium spreads out, then the glass grows up to the cap
      this.pop = Math.min(1, this.pop + dt * 1.6);
      const k = this.pop;
      const s = 1 + 2.2 * (Math.min(1, k * 1.4) - 1) ** 3 + 1.2 * (Math.min(1, k * 1.4) - 1) ** 2;
      this.group.scale.set(s, Math.max(0.01, 1 - (1 - k) ** 3), s);
    }
    // then the lid drops onto the glass (faster and faster), shuts, bounces a hair and settles
    if (this.pop >= 1 && this.lidT < 1) {
      this.lid.visible = true;
      this.lidT = Math.min(1, this.lidT + dt / LID_TIME);
      const t = this.lidT;
      if (t < 0.6) { const u = t / 0.6; this.lid.position.y = this.lidDrop * (1 - u * u); }
      else { const u = (t - 0.6) / 0.4; this.lid.position.y = this.lidDrop * 0.07 * Math.sin(u * Math.PI) * (1 - u); }
      if (t >= 0.6 && !this.lidHit) {
        this.lidHit = true;
        this.closeFlash = 1;
        this.nextStrike = 0.12;   // (the lightning starts as soon as it is shut)
        HeroTube.onClose?.(this);
      }
      if (t >= 1) this.lid.position.y = 0;
    }
    this.group.visible = near;
    if (!near) return;
    const n = HeroTube.night;
    const pulse = 0.82 + 0.18 * Math.sin(time * 2.2 + this.group.position.x * 0.1);

    // the lightning: a strike every second or two, flickering a few times, then dark again
    if (this.lidHit) this.nextStrike -= dt;   // (no lightning until the lid is on)
    if (!this.strike && this.nextStrike <= 0) {
      this.strike = { t: 0, len: 0.22 + Math.random() * 0.3, next: 0 };
      this.nextStrike = 0.7 + Math.random() * (2.4 - 0.9 * n);
    }
    let flash = 0;
    const st = this.strike;
    if (st) {
      st.t += dt;
      st.next -= dt;
      if (st.next <= 0) { this.reshape(); st.next = 0.045 + Math.random() * 0.04; st.on = Math.random() > 0.22; }
      const fade = 1 - st.t / st.len;
      flash = st.on ? Math.max(0, fade) : 0.15;
      if (st.t >= st.len) { this.strike = null; flash = 0; }
    }
    const show = flash > 0.01;
    this.core.mesh.visible = this.halo.mesh.visible = show;
    if (show) {
      const b = 0.7 + 0.3 * n;
      this.core.mat.opacity = this.core.opacity * flash * b;
      this.halo.mat.opacity = this.halo.opacity * flash * b;
    }

    // the lid shutting: one big flash that fades
    if (this.closeFlash > 0) { flash = Math.max(flash, this.closeFlash); this.closeFlash = Math.max(0, this.closeFlash - dt * 2.2); }
    // the glows (brighter at night, a flash with every strike)
    this.innerMat.opacity = (0.05 + 0.06 * n) * pulse + 0.22 * flash;
    this.emitMat.opacity = (0.45 + 0.35 * n) * pulse + 0.4 * flash;
    this.topMat.opacity = (0.45 + 0.35 * n) * pulse + 0.3 * flash;
    this.floorMat.opacity = (0.25 + 0.45 * n) * pulse + 0.35 * flash;
    this.sheenMat.opacity = 0.14 + 0.08 * n;
    const glassGlow = 0.1 + 0.32 * n + 0.35 * flash;
    this.glassFront.emissiveIntensity = glassGlow;
    this.glassBack.emissiveIntensity = glassGlow * 0.8;
    _c.copy(this.color).lerp(WHITE, 0.35 + 0.4 * flash);
    this.lineMat.color.copy(_c);
    this.beaconMat.color.copy(_c).multiplyScalar(0.75 + 0.25 * Math.sin(time * 4 + this.group.position.z));
  }

  // solid: nobody walks through the glass; the cap can be stood on
  addCollider(physics) {
    if (!physics) return;
    this.physics = physics;
    const p = this.group.position, R = this.R + 0.9 * this.k, s = this.R * 0.7;
    this.circle = { x: p.x, z: p.z, r: R, active: true, bottom: p.y - 1, top: p.y + this.top };
    this.capSurface = { minX: p.x - s, maxX: p.x + s, minZ: p.z - s, maxZ: p.z + s, height: p.y + this.top, ry: 0 };
    physics.circles.push(this.circle);
    physics.surfaces.push(this.capSurface);
  }

  dispose() {
    if (this.physics) {
      this.physics.circles = this.physics.circles.filter((c) => c !== this.circle);
      this.physics.surfaces = this.physics.surfaces.filter((x) => x !== this.capSurface);
      this.physics = null;
    }
    this.scene.remove(this.group);
    const seen = new Set();
    this.group.traverse((o) => {
      if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
      if (o.material && !seen.has(o.material)) { seen.add(o.material); o.material.dispose(); }
    });
  }
}

// ---- a hero in a frame gets a tube on their spot (Game.arrangeCrew and RemotePlot use these)
export const TUBE_LABEL_BOOST = 1.8;   // the name over a tube: bigger than a normal tag

// the tube for the hero on `spot` in `frame`: where it stands, its colour (by the spot's place on
// its floor: the eight on a floor all differ) and a key that changes when any of that changes
export function tubeSpot(frame, spot, FLOOR_H) {
  const floorY = spot.extra ? 0 : spot.floor * FLOOR_H;
  let i = spot.extra ? 8 + frame.extras.indexOf(spot) : (frame.floors[spot.floor] || []).indexOf(spot);
  if (i < 0) i = 0;
  const color = TUBE_COLORS[(i + (spot.floor || 0) * 3) % TUBE_COLORS.length];
  const lx = spot.lx ?? (spot.x - frame.cx);                    // (its place across the plot)
  const ry = (lx < 0 ? Math.PI / 2 : -Math.PI / 2) + (frame.ry || 0);   // (facing the carpet down the middle)
  return { x: spot.x, y: floorY, z: spot.z, color, ry, maxTop: FLOOR_H - 3.5 * TUBE_LABEL_BOOST - 4.5, key: `${spot.x}|${floorY}|${spot.z}|${color}` };
}

export function makeTube(scene, at, hero, physics = null) {
  const t = new HeroTube(scene, { x: at.x, y: at.y, z: at.z, scale: hero.scale, height: hero.height, color: at.color, maxTop: at.maxTop });
  t.key = at.key;
  t.addCollider(physics);
  return t;
}

// the hero onto the tube's podium, facing the middle, their name over the cap; in a tight tube no
// floating up and no arm raised over the head
export function seatInTube(hero, tube, at) {
  const lift = 0.8 + 0.25 * hero.scale;
  hero.noLift = tube.room < lift + 1.3 * hero.scale;
  hero.noWave = tube.room < (hero.noLift ? 0 : lift) + 1.3 * hero.scale;
  hero.setStage(at.x, tube.standY, at.z, at.ry);
  hero.setLabelAt(tube.labelY(TUBE_LABEL_BOOST), TUBE_LABEL_BOOST);
}
