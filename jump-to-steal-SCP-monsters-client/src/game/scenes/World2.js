// WORLD 2 (the portal in the hub that leads there: worldsPortal in LuckyLobby.js), the place itself (an orange desert dimension
// far to the east of the hub, past its mist: see WORLD2 in gameData.js), where Raid Coins for the
// RAID SHOP lie about.
//
// The builders take a Prop (see StartingPlace.js): local units, facing +z.

import * as THREE from 'three';
import { snowyVoxelMaterial } from '../util/materials.js';
import { Voxels } from '../util/bake.js';
import { canvasTexture, FONT_UI } from '../util/canvasText.js';
import { WORLD2 } from '../../shared/gameData.js';

const STONE = ['#8f86d0', '#857bc6', '#9a92d8'];
const NAVY = '#2e2c7c', ORANGE = '#d8602a', CURB = '#e8854e', CURB_DARK = '#c05a36';
const COIN_REFILL = 45;      // seconds until a picked-up coin is back
const COIN_REACH = 5;

// the swirl: tan, with fat amber and burnt orange arms and two thin white ones (the edge is all one
// colour, so it can turn inside the arch without its corners showing)
export function swirlTexture([base, fat, dark, thin]) {
  const S = 512, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d'), m = S / 2;
  g.fillStyle = base;
  g.fillRect(0, 0, S, S);
  g.lineCap = 'round';
  const arm = (start, color, width, r1, turns) => {
    g.strokeStyle = color;
    for (let i = 0, last = null; i <= 90; i++) {
      const q = i / 90, a = start + q * Math.PI * 2 * turns, r = 6 + q * (r1 - 6);
      const pt = [m + Math.cos(a) * r, m + Math.sin(a) * r];
      if (last) { g.lineWidth = width * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, q * 0.9 + 0.1))); g.beginPath(); g.moveTo(...last); g.lineTo(...pt); g.stroke(); }
      last = pt;
    }
  };
  arm(0, dark, 74, m - 44, 1.35);
  arm(Math.PI, fat, 74, m - 44, 1.35);
  arm(0.75, thin, 13, m - 60, 1.4);
  arm(Math.PI + 0.75, thin, 17, m - 50, 1.4);
  return canvasTexture(c);
}

// an arch: straight sides h tall, half w wide, a half circle over them
function archShape(w, h, y0 = 0) {
  const s = new THREE.Shape();
  s.moveTo(-w, y0);
  s.lineTo(w, y0);
  s.lineTo(w, h);
  s.absarc(0, h, w, 0, Math.PI, false);
  s.lineTo(-w, y0);
  return s;
}

// A portal: a lavender stone arch edged in navy on a stepped foot, an orange frame round a turning
// swirl, and in front of it a patch of grass inside an eight-sided terracotta kerb.
// title / sub: the words floating over it; id: which way it leads (see Game.updatePortals).
export function worldPortal(p, { id, title, sub, titleFill, swirl = ['#cfa050', '#d0a01e', '#c25a1c', '#f0e4dc'], grass = '#8cc83a' }) {
  const place = p.place;
  const W = 4, H = 5.4, RING = 2.1, Y = 1.2;      // the opening, the ring's thickness, the foot's height
  const lam = (color) => new THREE.MeshLambertMaterial({ color });
  const g = new THREE.Group();
  const slab = (outer, inner, depth, z, color) => {
    const s = archShape(outer, H);
    if (inner) s.holes.push(archShape(inner, H));
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 28 }), lam(color));
    m.position.set(0, Y, z);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  };
  slab(W + RING + 0.35, W + RING - 0.1, 2.5, -1.25, NAVY);     // the outer edge
  slab(W + RING, W + 0.05, 1.9, -0.95, NAVY);                  // the joints between the stones
  slab(W + 0.1, W - 0.55, 2.3, -1.15, ORANGE);                 // the inner frame
  // the stones: three up each side and wedges round the top, in both faces
  const stone = (shape, i) => {
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 2.2, bevelEnabled: false, curveSegments: 6 }), lam(STONE[i % STONE.length]));
    m.position.set(0, Y, -1.1);
    m.castShadow = true;
    g.add(m);
  };
  const r0 = W + 0.18, r1 = W + RING - 0.12;
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {
    const y0 = (i * H) / 3 + 0.06, y1 = ((i + 1) * H) / 3 - 0.06, a = sx < 0 ? -r1 : r0, b = sx < 0 ? -r0 : r1;
    const s = new THREE.Shape();
    s.moveTo(a, y0); s.lineTo(b, y0); s.lineTo(b, y1); s.lineTo(a, y1); s.closePath();
    stone(s, i + (sx > 0 ? 1 : 0));
  }
  const N = 9;
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI + 0.012, a1 = ((i + 1) / N) * Math.PI - 0.012;
    const s = new THREE.Shape();
    s.absarc(0, H, r1, a0, a1, false);
    s.absarc(0, H, r0, a1, a0, true);
    s.closePath();
    stone(s, i);
  }
  // the swirl, filling the opening (both faces)
  const tex = swirlTexture(swirl);
  tex.center.set(0.5, 0.5);
  const geo = new THREE.ShapeGeometry(archShape(W, H), 28);
  const pos = geo.getAttribute('position'), uv = geo.getAttribute('uv');
  const size = W * 2.15, cy = (H + W) / 2;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / size + 0.5, (pos.getY(i) - cy) / size + 0.5);
  const face = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  face.position.y = Y;
  g.add(face);
  p.add(g);
  (place.lobbyFx ??= []).push({ update: (dt) => { tex.rotation -= dt * 0.9; } });

  // the stepped foot
  p.box(0, 0, 0, 15, 0.6, 4.2, NAVY).box(0, 0.6, 0, 14, 0.6, 3.4, STONE[2]);
  // the kerb and the grass in it
  const R = 6.6, cz = 8.1, sides = 8, side = 2 * R * Math.tan(Math.PI / sides);
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    if (i === sides / 2) continue;                              // (open where it meets the foot)
    p.box(Math.sin(a) * R, 0, cz + Math.cos(a) * R, side + 0.3, 0.5, 0.8, CURB_DARK, { ry: a });
    p.box(Math.sin(a) * R, 0.5, cz + Math.cos(a) * R, side + 0.36, 0.14, 0.92, CURB, { ry: a });
  }
  const lawn = new THREE.Mesh(new THREE.CircleGeometry(R / Math.cos(Math.PI / sides), sides, Math.PI / sides), lam(grass));
  lawn.rotation.order = 'YXZ';
  lawn.rotation.x = -Math.PI / 2;
  lawn.receiveShadow = true;
  p.add(lawn, 0, 0.05, cz);

  p.label([
    { text: title, size: 120, fill: titleFill, font: FONT_UI, stroke: '#101014', strokeWidth: 15, skewX: -0.18, glow: false },
    { text: sub, size: 58, fill: { gradient: [[0, '#ffffff'], [1, '#aeb2bc']] }, font: FONT_UI, stroke: '#101014', strokeWidth: 9, glow: false },
  ], 4.4, 14.6, 0, 1.5);

  // solid all along the arch; walking up to the swirl takes you through (see Game.updatePortals)
  for (let x = -6.6; x <= 6.61; x += 1.1) p.round(1, x, 0);
  (place.portals ??= []).push({ id, x: p.wx(0, 2), z: p.wz(0, 2), r: 3.4 * p.k });
}

// a Raid Coin: a thick crimson and gold disc with a star on both faces
let coinGeo = null;
function coinMesh() {
  if (!coinGeo) {
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.42 : 0.95;
      if (i) star.lineTo(Math.cos(a) * r, Math.sin(a) * r); else star.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    coinGeo = {
      rim: new THREE.CylinderGeometry(1.7, 1.7, 0.5, 28).rotateX(Math.PI / 2),
      disc: new THREE.CylinderGeometry(1.35, 1.35, 0.6, 28).rotateX(Math.PI / 2),
      star: new THREE.ExtrudeGeometry(star, { depth: 0.74, bevelEnabled: false }).translate(0, 0, -0.37),
      gold: new THREE.MeshLambertMaterial({ color: '#ffc83a', emissive: '#8a5a00', emissiveIntensity: 0.6 }),
      red: new THREE.MeshLambertMaterial({ color: '#d8243a', emissive: '#6a0010', emissiveIntensity: 0.6 }),
    };
  }
  const g = new THREE.Group();
  g.add(new THREE.Mesh(coinGeo.rim, coinGeo.gold), new THREE.Mesh(coinGeo.disc, coinGeo.red), new THREE.Mesh(coinGeo.star, coinGeo.gold));
  g.scale.setScalar(1.25);
  return g;
}

export class World2 {
  constructor(place, Prop) {
    this.place = place;
    this.coins = [];
    const { x: X, z: Z, half: H } = WORLD2;
    // its own mesh, not the hub's chunks (those are cut along z only, so they would reach from the
    // hub all the way here and never be culled)
    const hubV = place.v, v = (place.v = new Voxels());
    const at = (lx, lz, k = 1, ry = 0) => new Prop(place, X + lx, Z + lz, k, ry);
    let seed = 41;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

    // the floor: sand tiles in two shades on a floating slab of red rock, a low rock rim round it
    const T = 25;
    for (let ix = -H + T / 2; ix < H; ix += T) for (let iz = -H + T / 2; iz < H; iz += T) {
      v.box(X + ix, -1, Z + iz, T, 1, T, (Math.round((ix + iz) / T) & 1) ? '#f0b458' : '#e8a848');
    }
    v.box(X, -13, Z, H * 2 + 20, 12, H * 2 + 20, '#a8502e');
    v.box(X, -30, Z, H * 1.4, 17, H * 1.4, '#8a3e26');
    for (let a = -H; a <= H; a += 13) {
      for (const [ox, oz] of [[a, -H - 5], [a, H + 5], [-H - 5, a], [H + 5, a]]) {
        const h = 9 + rnd() * 15;
        v.box(X + ox, 0, Z + oz, 13 + rnd() * 3, h, 12 + rnd() * 3, ['#c05a36', '#b04e30', '#d06a40'][Math.floor(rnd() * 3)]);
        if (rnd() < 0.35) v.box(X + ox, h, Z + oz, 9, 3 + rnd() * 4, 9, '#e08a50');
      }
    }

    // the way back, in the middle of the south side, and where you arrive in front of it
    const back = at(0, H - 24, 3.2, Math.PI);
    worldPortal(back, {
      id: 'hub', title: 'WORLD 1', sub: 'Back to the lobby!', titleFill: { gradient: [[0, '#d8ff8a'], [1, '#2ac83a']] },
      swirl: ['#7ac0e0', '#3a9ae0', '#2a5ac8', '#ffffff'], grass: '#e0b050',
    });

    // spires, crystals and cacti about the sand (never where you arrive, or on one another)
    const solid = [];
    const free = (x, z, r) => !(Math.abs(x) < 34 && z > H - 130) && solid.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + r);
    const scatter = (n, r, build) => {
      for (let i = 0, tries = 0; i < n && tries < 400; tries++) {
        const x = (rnd() * 2 - 1) * (H - 16), z = (rnd() * 2 - 1) * (H - 16);
        if (!free(x, z, r + 8)) continue;
        solid.push({ x, z, r });
        build(x, z);
        place.physics.addCircle(X + x, Z + z, r);
        i++;
      }
    };
    scatter(8, 9, (x, z) => {                                   // stacked rock spires
      let y = 0, w = 17;
      for (let i = 0; i < 5; i++) {
        const h = 8 + rnd() * 6;
        v.box(X + x + (rnd() - 0.5) * 3, y, Z + z + (rnd() - 0.5) * 3, w, h, w, i % 2 ? '#e08a50' : '#c8623a', { ry: rnd() });
        y += h; w *= 0.78;
      }
    });
    const crystal = new THREE.MeshLambertMaterial({ color: '#a07aff', emissive: '#5a2ad8', emissiveIntensity: 0.7 });
    scatter(9, 4, (x, z) => {                                   // violet crystals
      for (let i = 0; i < 4; i++) {
        const h = 6 + rnd() * 9, m = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), crystal);
        m.scale.set(1.7, h, 1.7);
        m.position.set(X + x + (rnd() - 0.5) * 5, h * 0.55, Z + z + (rnd() - 0.5) * 5);
        m.rotation.set((rnd() - 0.5) * 0.6, rnd() * 3, (rnd() - 0.5) * 0.6);
        m.castShadow = true;
        place.scene.add(m);
      }
    });
    scatter(12, 2, (x, z) => {                                  // cacti
      const c = '#4a9a4a', h = 9 + rnd() * 5;
      v.box(X + x, 0, Z + z, 2.6, h, 2.6, c);
      for (const s of [-1, 1]) {
        const y = 3 + rnd() * 2.5;
        v.box(X + x + s * 2.6, y, Z + z, 3, 1.8, 1.8, c).box(X + x + s * 3.6, y + 1.8, Z + z, 1.8, 3.4, 1.8, '#5aae58');
      }
    });

    // the Raid Coins, spread about between them
    for (let tries = 0; this.coins.length < WORLD2.coins && tries < 2000; tries++) {
      const x = (rnd() * 2 - 1) * (H - 12), z = (rnd() * 2 - 1) * (H - 50);
      if (!free(x, z, 5) || this.coins.some((c) => Math.hypot(c.x - X - x, c.z - Z - z) < 22)) continue;
      const mesh = coinMesh();
      mesh.position.set(X + x, 3.4, Z + z);
      place.scene.add(mesh);
      this.coins.push({ mesh, x: X + x, z: Z + z, gone: 0 });
    }

    const land = v.mesh();
    land.material = snowyVoxelMaterial();   // (snow settles here too)
    place.scene.add(land);
    place.v = hubV;
  }

  // Turns the coins and brings back the ones picked up a while ago; returns how many the player at
  // pos just picked up (null: not here).
  update(dt, time, pos) {
    let got = 0;
    for (const c of this.coins) {
      if (c.gone > 0) {
        c.gone -= dt;
        if (c.gone <= 0) c.mesh.userData.off = false;           // (shown again by the culling)
      } else if (pos && pos.y < 10 && Math.hypot(pos.x - c.x, pos.z - c.z) < COIN_REACH) {
        got++;
        c.gone = COIN_REFILL;
        c.mesh.userData.off = true;                              // (StartingPlace.cull keeps it hidden)
        c.mesh.visible = false;
      } else if (c.mesh.visible) {
        c.mesh.rotation.y = time * 2.2 + c.x;
        c.mesh.position.y = 3.4 + Math.sin(time * 2.4 + c.z) * 0.5;
      }
    }
    return got;
  }

  // the nearest coin still there, for the guide arrows
  nearestCoin(pos) {
    let best = null, d = Infinity;
    for (const c of this.coins) {
      const q = Math.hypot(pos.x - c.x, pos.z - c.z);
      if (c.gone <= 0 && q < d) { d = q; best = c; }
    }
    return best && { x: best.x, z: best.z };
  }
}
