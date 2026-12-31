// The egg guardian of the first stage: a big Bloxity character (the platform's own avatar rig and
// skin) dressed up with a huge spiky white mane, a long open coat with a fur collar worn over the
// shoulders, and a sash. He stands still by his nests and only moves when someone steals an egg. A shining ring of light runs
// round his feet, and a dashed glowing line marks the edge of his territory on the ground.
//
// If someone carrying an egg is inside his territory he charges; if he reaches them the egg is
// knocked out of their hands (it vanishes) and they are thrown back. Past the SAFE ZONE they are safe.

import * as THREE from 'three';
import { BloxityAvatar } from './BloxityAvatar.js';
import { Voxels } from '../util/bake.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { glowTexture } from '../util/textures.js';
import { canvasTexture } from '../util/canvasText.js';
import { trackY } from '../util/trackHeight.js';

const SIZE = 2.3;          // times a normal player
const PATROL_SPEED = 7;
const CHASE_SPEED = 30;
const CATCH = 5;
const KICK = 0.45;         // seconds of the kick when he catches a thief

const _m = new THREE.Matrix4();

// The anime anger mark: a red cross of bulging veins, shown over his head while he is angry.
let angerTex = null;
function angerTexture() {
  if (angerTex) return angerTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.translate(64, 64);
  g.lineCap = 'round';
  for (let k = 0; k < 4; k++) {
    g.save();
    g.rotate(k * Math.PI / 2 + Math.PI / 4);
    // one bulging vein: a thick curve with a dark outline, bending outwards
    for (const [w, col] of [[26, '#5a0008'], [17, '#ff2a3a']]) {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.beginPath(); g.moveTo(-26, -14); g.quadraticCurveTo(0, -42, 26, -14); g.stroke();
    }
    g.restore();
  }
  angerTex = canvasTexture(c);
  return angerTex;
}

// how long the slam takes: wind up (arms over the head), the hit, then the chase starts
const SLAM_HIT = 0.55;
const SLAM_END = 1.05;

// The hair: black anime spikes (like the reference picture). Sharp four-sided shards with flat
// shading, a big crown of them sweeping up and back, longer ones down the back, spikes over the
// ears and a jagged fringe falling over the forehead. A smooth cap covers the head under them.
// Built in the head's frame: neck at y 0, head 0..1.36 tall, ±0.68 wide and deep, face towards +z.
const _up = new THREE.Vector3(0, 1, 0);

function spike(list, x, y, z, dx, dy, dz, len, w) {
  const g = new THREE.ConeGeometry(w, len, 4, 1);
  g.translate(0, len / 2, 0); // base at the root
  const dir = new THREE.Vector3(dx, dy, dz).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(_up, dir);
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 0.62));
  // flatten the shard across its own sideways axis, then place it
  g.applyMatrix4(m);
  list.push(g.toNonIndexed());
}

function mane(color = '#16171f', gold = false) {
  const list = [];
  let seed = 33;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // the cap over the top, back and sides of the head
  // (the top only over the forehead, so the eyes stay clear; the back half comes further down)
  const cap = new THREE.SphereGeometry(0.86, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.34);
  cap.scale(1.02, 0.95, 1.05);
  cap.translate(0, 0.78, -0.08);
  list.push(cap.toNonIndexed());
  const back = new THREE.SphereGeometry(0.86, 10, 8, Math.PI, Math.PI, 0, Math.PI * 0.7);
  back.scale(1.02, 0.95, 1.05);
  back.translate(0, 0.78, -0.08);
  list.push(back.toNonIndexed());
  // the crown: spikes sweeping up and back, in rings from the front of the head to the back
  for (let ring = 0; ring < 5; ring++) {
    const zt = 0.45 - ring * 0.3;               // from the forehead back
    const count = 4 + (ring % 2);
    for (let k = 0; k < count; k++) {
      const xt = (k / (count - 1) - 0.5) * 1.3;
      const len = 1.1 + rnd() * 0.8 - Math.abs(xt) * 0.3 + (ring === 1 || ring === 2 ? 0.35 : 0);
      spike(list, xt, 1.15, zt, xt * 1.3 + (rnd() - 0.5) * 0.4, 1.1, -0.55 - ring * 0.18 + (rnd() - 0.5) * 0.3, len, 0.4 + rnd() * 0.1);
    }
  }
  // long spikes down the back of the head
  for (let k = 0; k < 5; k++) {
    const xt = (k / 4 - 0.5) * 1.3;
    spike(list, xt, 0.75 - (k % 2) * 0.2, -0.65, xt * 0.8, -0.15 + rnd() * 0.3, -1, 1.0 + rnd() * 0.5, 0.38);
  }
  // spikes over the ears, pointing out and back
  for (const sd of [-1, 1]) {
    spike(list, sd * 0.66, 0.95, -0.1, sd, 0.35, -0.5, 1.0, 0.36);
    spike(list, sd * 0.66, 0.55, -0.25, sd, -0.1, -0.6, 0.9, 0.32);
    spike(list, sd * 0.6, 0.45, 0.35, sd * 0.4, -1, 0.15, 0.6, 0.18); // sideburn
  }
  // the jagged fringe falling over the forehead
  for (let k = 0; k < 4; k++) {
    const xt = (k / 3 - 0.5) * 1.1;
    spike(list, xt, 1.38, 0.6, xt * 0.6 + (rnd() - 0.5) * 0.3, -0.8, 0.6, 0.38 + rnd() * 0.12, 0.28);
  }
  const geo = mergeGeometries(list, false);
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: gold ? 0.35 : 0.45, metalness: gold ? 0.25 : 0.15, flatShading: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

// the coat, worn over the shoulders: a wide back panel behind the torso and arms, open lapels in
// front with a gold edge, shoulder pads and a big white fur collar. (Avatar parts: torso x ±1.19,
// z ±0.68, y 2.04..4.08; arms x 1.19..2.22; head ±0.68, y 4.08..5.44. Origin here: the neck, y 4.08.)
function coat() {
  const v = new Voxels();
  const red = '#b4232e', lining = '#6a1018', fur = '#f4f2ec', gold = '#ffcf33';
  v.box(0, -3.4, -0.84, 4.7, 3.5, 0.24, red);                 // back panel, down past the hips
  v.box(-2.3, -2.9, -0.2, 0.22, 3.0, 1.3, red).box(2.3, -2.9, -0.2, 0.22, 3.0, 1.3, red); // sides
  v.box(-0.92, -2.2, 0.76, 0.55, 2.2, 0.12, lining).box(0.92, -2.2, 0.76, 0.55, 2.2, 0.12, lining); // lapels
  v.box(-0.62, -2.2, 0.8, 0.1, 2.2, 0.1, gold).box(0.62, -2.2, 0.8, 0.1, 2.2, 0.1, gold);
  v.box(-1.7, -0.3, 0, 1.4, 0.45, 1.65, red).box(1.7, -0.3, 0, 1.4, 0.45, 1.65, red);       // shoulder pads
  v.box(-1.7, -0.36, 0, 1.46, 0.12, 1.7, gold).box(1.7, -0.36, 0, 1.46, 0.12, 1.7, gold);
  for (let i = 0; i < 18; i++) {
    const a = Math.PI * (-0.05 + (i / 17) * 1.1);
    v.box(Math.cos(a) * 1.15, -0.2 + (i % 2) * 0.12, -Math.sin(a) * 0.95 + 0.1, 0.7, 0.75, 0.7, fur, { ry: a });
  }
  return v.mesh();
}

// a dark shirt over the chest (covers the default skin's shirt), open at the neck
function shirt() {
  const v = new Voxels();
  v.box(0, -2.1, 0, 2.5, 2.12, 1.5, '#23243a');
  v.box(0, -0.95, 0.76, 0.55, 0.95, 0.04, '#f2c9a0');
  return v.mesh();
}

// a red coat sleeve down the whole arm (hung from the shoulder) with a gold cuff
function sleeve() {
  const v = new Voxels();
  v.box(0, -1.9, 0, 1.18, 1.95, 1.5, '#b4232e');
  v.box(0, -2.0, 0, 1.24, 0.28, 1.56, '#ffcf33');
  return v.mesh();
}

// baggy blue pants with a white cuff, one per leg (hung from the hip)
function pantLeg() {
  const v = new Voxels();
  v.box(0, -1.9, 0, 1.32, 1.92, 1.5, '#2f6bd8');
  v.box(0, -2.08, 0, 1.38, 0.3, 1.56, '#f4f4f4');
  return v.mesh();
}

// a sash tied round the waist with a hanging end
function sash() {
  const v = new Voxels();
  v.box(0, -0.25, 0, 2.6, 0.6, 1.6, '#6a2ab8');
  v.box(0.55, -1.4, 0.8, 0.4, 1.25, 0.12, '#7a3ad8').box(0.9, -1.25, 0.8, 0.35, 1.05, 0.12, '#ffcf33');
  return v.mesh();
}

function dashedRingTexture(color = '#5ff4ff') {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.strokeStyle = color;
  g.lineWidth = 6;
  g.setLineDash([18, 14]);
  g.shadowColor = color;
  g.shadowBlur = 12;
  g.beginPath();
  g.arc(128, 128, 110, 0, Math.PI * 2);
  g.stroke();
  return canvasTexture(c);
}

// ---------------------------------------------------------------- the stage 2 guardian: a dancer
// A sharp stage outfit: a white fedora with a black band over short black hair, a black jacket with a
// white shirt and a thin black tie, white trousers and shiny black shoes. (Same avatar frame as above.)
function fedora() {
  const v = new Voxels();
  // short black hair under the hat: back and sides, a little fringe swept to one side
  v.box(0, 0.45, -0.62, 1.44, 0.95, 0.24, '#101014');
  v.box(-0.7, 0.55, -0.05, 0.12, 0.85, 1.25, '#101014').box(0.7, 0.55, -0.05, 0.12, 0.85, 1.25, '#101014');
  v.box(-0.25, 1.0, 0.66, 0.75, 0.3, 0.1, '#101014', { rz: 0.25 });
  // the hat
  v.box(0, 1.28, 0, 2.5, 0.12, 2.3, '#f4f4f6');                    // brim
  v.box(0, 1.24, 0.95, 2.1, 0.12, 0.5, '#e8e8ec', { rx: -0.18 });  // brim dips at the front
  v.box(0, 1.38, 0, 1.6, 0.85, 1.45, '#f4f4f6');                   // crown
  v.box(0, 2.15, 0, 1.2, 0.14, 1.1, '#e6e6ea');                    // pinched top
  v.box(0, 2.13, 0, 0.18, 0.12, 1.12, '#cfcfd6');                  // the crease
  v.box(0, 1.38, 0, 1.64, 0.26, 1.49, '#141418');                  // black band
  return v.mesh();
}
function dancerJacket() {
  const v = new Voxels();
  v.box(0, -2.1, 0, 2.5, 2.12, 1.5, '#141418');                    // the jacket
  v.box(0, -1.25, 0.76, 0.75, 1.25, 0.04, '#f4f4f4');               // white shirt in the V
  v.box(0, -1.35, 0.79, 0.16, 1.2, 0.04, '#0a0a0c');               // thin black tie
  v.box(-0.5, -1.4, 0.78, 0.28, 1.3, 0.05, '#26262c', { rz: 0.25 }).box(0.5, -1.4, 0.78, 0.28, 1.3, 0.05, '#26262c', { rz: -0.25 }); // lapels
  for (const y of [-1.75, -2.05]) v.box(0.32, y, 0.78, 0.12, 0.12, 0.04, '#c8ccd6');
  v.box(0, -2.1, 0, 2.56, 0.18, 1.56, '#202028');                  // a belt line
  return v.mesh();
}
function dancerSleeve() {
  const v = new Voxels();
  v.box(0, -1.9, 0, 1.18, 1.95, 1.5, '#141418');
  v.box(0, -2.02, 0, 1.22, 0.22, 1.54, '#f4f4f4');                  // white cuff
  return v.mesh();
}
function dancerLeg() {
  const v = new Voxels();
  v.box(0, -1.75, 0, 1.32, 1.76, 1.5, '#ecebf2');                  // white trousers
  v.box(0, -1.95, 0, 1.3, 0.22, 1.48, '#ffffff');                   // white sock
  v.box(0, -2.08, 0.15, 1.36, 0.36, 1.8, '#0c0c10');               // black shoe
  return v.mesh();
}

// ---------------------------------------------------------------- the stage 3 guardian: a hero
// A big muscular hero: golden spiky hair, a navy suit with a red-and-white chevron across the chest,
// a gold belt, gold gloves and gold boots.
function heroChest() {
  const v = new Voxels();
  v.box(0, -2.12, 0, 2.62, 2.16, 1.6, '#16267a');                       // the suit, a bit broader
  v.box(0, -0.45, 0.8, 2.3, 0.3, 0.06, '#ffffff', { rz: 0 });
  for (const s of [-1, 1]) {                                            // the chevron
    v.box(s * 0.62, -0.95, 0.81, 1.3, 0.32, 0.06, '#e01e2e', { rz: s * 0.6 });
    v.box(s * 0.62, -1.3, 0.81, 1.3, 0.2, 0.06, '#ffffff', { rz: s * 0.6 });
  }
  v.box(0, -1.65, 0.82, 0.5, 0.5, 0.06, '#e01e2e', { rz: Math.PI / 4 }); // a red badge at the point
  v.box(0, -2.12, 0, 2.7, 0.3, 1.66, '#e0b020');                       // gold belt
  v.box(0, -2.1, 0.84, 0.5, 0.36, 0.06, '#ffd84a');
  return v.mesh();
}
function heroSleeve() {
  const v = new Voxels();
  v.box(0, -1.9, 0, 1.22, 1.95, 1.55, '#16267a');
  v.box(0, -0.6, 0, 1.26, 0.25, 1.59, '#ffffff').box(0, -0.85, 0, 1.26, 0.2, 1.59, '#e01e2e'); // stripes
  v.box(0, -2.1, 0, 1.3, 0.9, 1.62, '#e0b020');                         // gold glove
  return v.mesh();
}
function heroLeg() {
  const v = new Voxels();
  v.box(0, -1.75, 0, 1.34, 1.76, 1.55, '#16267a');
  v.box(0, -0.4, 0.78, 0.3, 1.2, 0.06, '#e01e2e');                       // a red stripe down the front
  v.box(0, -2.08, 0.05, 1.4, 1.1, 1.65, '#e0b020');                     // gold boot
  return v.mesh();
}

// ---------------------------------------------------------------- stage 4: the hunter
// Messy blond hair under a horned viking helmet, a white shirt with the sleeves pushed up, a thin
// black tie, black trousers, and a big round shield on his back.
function hunterShirt() {
  const v = new Voxels();
  v.box(0, -2.1, 0, 2.5, 2.12, 1.5, '#f4f4f6');
  v.box(0, -1.4, 0.77, 0.16, 1.35, 0.04, '#101014');               // tie
  v.box(0, -0.35, 0.77, 0.4, 0.25, 0.05, '#101014');               // knot
  v.box(-0.35, -0.2, 0.74, 0.4, 0.3, 0.06, '#ffffff', { rz: 0.4 }).box(0.35, -0.2, 0.74, 0.4, 0.3, 0.06, '#ffffff', { rz: -0.4 }); // collar
  v.box(0, -2.1, 0, 2.56, 0.22, 1.56, '#2a2a30');                   // belt
  return v.mesh();
}
function hunterSleeve() {
  const v = new Voxels();
  v.box(0, -1.0, 0, 1.18, 1.05, 1.5, '#f4f4f6');                    // pushed-up sleeve, bare forearm below
  v.box(0, -1.1, 0, 1.22, 0.25, 1.54, '#e4e4ea');
  return v.mesh();
}
function hunterLeg() {
  const v = new Voxels();
  v.box(0, -1.85, 0, 1.32, 1.86, 1.5, '#16161c');
  v.box(0, -2.08, 0.12, 1.36, 0.36, 1.76, '#0a0a0c');
  return v.mesh();
}

// A viking helmet (in the head's frame: neck at y 0, head 0..1.36 tall, face towards +z): a
// stepped steel dome on a bronze band, a ridge over the top, a nose guard, rivets round the band,
// and two big curved horns sweeping out and up.
function vikingHelmet() {
  const v = new Voxels();
  const STEEL = '#a8b0bc', STEEL_D = '#7a828e', BRONZE = '#c88a2a', HORN = '#f2e8cc', HORN_T = '#c8b48a';
  v.box(0, 0.78, 0, 1.6, 0.36, 1.6, BRONZE);                            // the band round the brow
  for (const [y, s, col] of [[1.14, 1.52, STEEL], [1.4, 1.34, STEEL_D], [1.6, 1.06, STEEL], [1.76, 0.72, STEEL_D], [1.88, 0.36, STEEL]]) {
    v.box(0, y - 0.02, 0, s, 0.3, s, col);                              // the dome, in steps
  }
  v.box(0, 1.12, 0, 0.2, 0.86, 1.64, BRONZE);                           // the ridge, front to back
  v.box(0, 1.12, 0, 1.64, 0.86, 0.2, BRONZE);                           // and side to side
  v.box(0, 0.28, 0.82, 0.2, 0.7, 0.1, BRONZE);                          // the nose guard
  for (let i = 0; i < 12; i++) {                                         // rivets round the band
    const a = (i / 12) * Math.PI * 2;
    v.box(Math.sin(a) * 0.81, 0.9, Math.cos(a) * 0.81, 0.12, 0.12, 0.12, '#f4d28a');
  }
  // the horns: out of the sides, curving up (each a chain of shrinking blocks)
  for (const sx of [-1, 1]) {
    const pts = [[0.82, 1.0, 0.42], [1.12, 1.12, 0.38], [1.38, 1.34, 0.33], [1.56, 1.62, 0.28], [1.66, 1.94, 0.23], [1.68, 2.24, 0.18], [1.64, 2.5, 0.13]];
    pts.forEach(([x, y, s], i) => {
      const next = pts[Math.min(i + 1, pts.length - 1)], prev = pts[Math.max(i - 1, 0)];
      const rz = -sx * Math.atan2(next[0] - prev[0], next[1] - prev[1]);
      v.box(sx * x, y - s / 2, 0.05, s, s * 1.5, s, i >= pts.length - 2 ? HORN_T : HORN, { rz });
    });
    v.box(sx * 0.84, 0.86, 0.05, 0.22, 0.52, 0.52, BRONZE);             // the horn's bronze collar
  }
  return v.mesh();
}

// A big round shield worn on the back (in the chest's frame: shoulders at y 0, the back at z -0.75):
// rings of red, silver and blue round a gold egg emblem, a steel rim, and a leather strap across the chest.
function backShield() {
  const group = new THREE.Group();
  const disc = new THREE.Group();
  const lam = (color) => new THREE.MeshLambertMaterial({ color });
  // the rings, each a little further out than the one under it
  [[1.55, '#c8ccd6', 0.16], [1.42, '#c42630', 0.2], [1.12, '#eef0f6', 0.24], [0.84, '#c42630', 0.28], [0.58, '#1c3478', 0.32]].forEach(([r, col, t]) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, t, 32), lam(col));
    m.rotation.x = Math.PI / 2;
    m.position.z = -t / 2;
    disc.add(m);
  });
  // the gold egg in the middle
  const egg = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), new THREE.MeshLambertMaterial({ color: '#ffd23a', emissive: '#6a4a00' }));
  egg.scale.set(0.85, 1.15, 0.5);
  egg.position.z = -0.34;
  disc.add(egg);
  // (the rings stand out towards -z: away from his back)
  disc.position.set(0, -1.15, -0.8);
  disc.rotation.z = 0.18;
  group.add(disc);
  // the strap across his chest, from the left shoulder to the right hip
  const v = new Voxels();
  v.box(0, -1.25, 0.77, 0.26, 2.7, 0.06, '#5a3a1e', { rz: 0.62 });
  v.box(0, -1.25, -0.77, 0.26, 2.7, 0.06, '#5a3a1e', { rz: -0.62 });
  v.box(0.3, -0.95, 0.8, 0.34, 0.3, 0.06, '#c88a2a', { rz: 0.62 });   // a bronze buckle
  group.add(v.mesh());
  return group;
}

// ---------------------------------------------------------------- stage 5: the warlord
// Long wild black hair down the back, red lacquered armour plates over a dark suit.
function longHair() {
  const v = new Voxels();
  for (let i = 0; i < 9; i++) {
    const x = (i / 8 - 0.5) * 1.5;
    v.box(x, -2.6 + (i % 2) * 0.3, -0.82, 0.32, 3.6, 0.3, '#121216', { rz: x * 0.15 });
  }
  return v.mesh();
}
function armourChest() {
  const v = new Voxels();
  const red = '#8a1a24', dk = '#5a0e16';
  v.box(0, -2.1, 0, 2.5, 2.12, 1.5, '#1a1c2a');                     // dark suit
  v.box(0, -2.05, 0, 2.6, 1.6, 1.6, red);                           // breastplate
  for (let k = 0; k < 3; k++) v.box(0, -2.05 + k * 0.5, 0.81, 2.5, 0.08, 0.04, dk);
  v.box(0, -2.4, 0, 2.7, 0.5, 1.7, dk);                              // the skirt plates start
  for (const s of [-1, 1]) v.box(s * 1.75, -0.75, 0, 1.5, 0.9, 1.9, red, { rz: -s * 0.25 }); // shoulder plates
  return v.mesh();
}
function armourLeg() {
  const v = new Voxels();
  v.box(0, -1.85, 0, 1.32, 1.86, 1.5, '#1a1c2a');
  v.box(0, -0.9, 0, 1.4, 0.95, 1.6, '#8a1a24');                     // thigh plates
  v.box(0, -2.08, 0.1, 1.36, 0.5, 1.7, '#3a2a20');                  // sandals
  return v.mesh();
}
function armourSleeve() {
  const v = new Voxels();
  v.box(0, -1.9, 0, 1.18, 1.95, 1.5, '#1a1c2a');
  v.box(0, -1.8, 0, 1.26, 0.8, 1.58, '#8a1a24');                    // bracer
  return v.mesh();
}

// ---------------------------------------------------------------- stage 6: the brute
// A huge pale-white brute: a wild white mane, a white face with narrow black eyes and a wide toothy
// grin, a bare white muscular chest with a bead necklace, dark grey baggy trousers with a dark sash,
// and dark wraps round the wrists.
const BRUTE_SKIN = '#eeeef2';
function bruteHead() {
  const v = new Voxels();
  v.box(0, -0.03, 0, 1.46, 1.44, 1.46, BRUTE_SKIN);                                 // covers the head
  for (const s of [-1, 1]) {
    v.box(s * 0.3, 0.82, 0.74, 0.34, 0.1, 0.04, '#141418', { rz: s * 0.25 });       // narrow eyes
    v.box(s * 0.3, 0.6, 0.74, 0.06, 0.22, 0.04, '#9a9aa8');                          // lines under them
  }
  v.box(0, 0.28, 0.74, 0.96, 0.26, 0.04, '#141418');                                // the grin
  for (let k = 0; k < 7; k++) v.box(-0.39 + k * 0.13, 0.32, 0.765, 0.09, 0.16, 0.03, '#ffffff');
  return v.mesh();
}
function bruteChest() {
  const v = new Voxels();
  const line = '#c8c8d4';
  v.box(0, -2.1, 0, 2.66, 2.14, 1.62, BRUTE_SKIN);                                  // bare chest
  for (const s of [-1, 1]) v.box(s * 0.55, -0.85, 0.82, 1.0, 0.08, 0.04, line);     // pecs
  v.box(0, -1.9, 0.82, 0.08, 1.1, 0.04, line);                                       // abs
  for (const y of [-1.2, -1.5, -1.8]) v.box(0, y, 0.82, 0.9, 0.06, 0.04, line);
  for (let k = 0; k < 11; k++) {                                                     // the bead necklace
    const a = Math.PI * (0.1 + (k / 10) * 0.8);
    v.box(Math.cos(a) * 0.85, -0.25 - Math.sin(a) * 0.35, 0.72 + Math.sin(a) * 0.12, 0.16, 0.16, 0.16, k % 2 ? '#9aa0b0' : '#5a6070');
  }
  v.box(0, -2.3, 0, 2.76, 0.6, 1.72, '#22242c');                                     // the sash
  v.box(0, -3.2, 0.86, 1.0, 1.1, 0.08, '#2a2c34');                                   // its hanging front
  return v.mesh();
}
function bruteSleeve() {
  const v = new Voxels();
  v.box(0, -1.9, 0, 1.26, 1.95, 1.58, BRUTE_SKIN);
  v.box(0, -1.95, 0, 1.32, 0.4, 1.64, '#24262e');                                    // wrist wrap
  return v.mesh();
}
function bruteLeg() {
  const v = new Voxels();
  v.box(0, -1.95, 0, 1.52, 1.98, 1.72, '#3a3c46');                                   // baggy trousers
  for (const x of [-0.35, 0.35]) v.box(x, -1.7, 0.87, 0.06, 1.6, 0.04, '#2a2c34');   // folds
  v.box(0, -2.08, 0.1, 1.3, 0.3, 1.6, BRUTE_SKIN);                                   // bare feet
  return v.mesh();
}

// ---------------------------------------------------------------- stage 7: the shadow
// Messy black hair, a dark mark on one cheek, a long black coat with a high collar worn open over a
// white shirt, black trousers and shoes.
function shadowFace() {
  const v = new Voxels();
  v.box(0.36, 0.42, 0.7, 0.08, 0.42, 0.04, '#141418', { rz: 0.3 });
  v.box(0.44, 0.62, 0.7, 0.2, 0.08, 0.04, '#141418');
  return v.mesh();
}
function shadowCoat() {
  const v = new Voxels();
  const coatC = '#141418';
  v.box(0, -2.1, 0, 2.5, 2.12, 1.5, '#f2f2f4');                                      // white shirt
  for (const s of [-1, 1]) v.box(s * 0.86, -2.1, 0.76, 0.8, 2.12, 0.1, coatC);       // coat fronts, open
  v.box(0, -4.0, -0.84, 2.8, 4.0, 0.24, coatC);                                      // long back, to the knees
  for (const s of [-1, 1]) v.box(s * 1.3, -4.0, -0.1, 0.22, 4.0, 1.5, coatC);        // sides
  v.box(0, -0.15, -0.1, 2.7, 0.75, 1.5, '#1c1c24');                                  // high collar
  v.box(0, -2.1, 0, 2.56, 0.2, 1.56, '#202028');                                     // belt
  return v.mesh();
}
function shadowSleeve() {
  const v = new Voxels();
  v.box(0, -1.9, 0, 1.24, 1.95, 1.56, '#141418');
  v.box(0, -2.0, 0, 1.28, 0.2, 1.6, '#26262e');
  return v.mesh();
}
function shadowLeg() {
  const v = new Voxels();
  v.box(0, -1.85, 0, 1.32, 1.86, 1.5, '#18181e');
  v.box(0, -2.08, 0.12, 1.36, 0.36, 1.76, '#0a0a0c');
  return v.mesh();
}

// ---------------------------------------------------------------- stage 8: the pale fighter
// A huge bald fighter with pale grey-blue skin, a stern face, a red sleeveless top with a black
// panel down the chest, a wide white belt, black trousers and white boots.
const FIGHTER_SKIN = '#c8d0e4';
function fighterHead() {
  const v = new Voxels();
  v.box(0, -0.03, 0, 1.46, 1.44, 1.46, FIGHTER_SKIN);                               // bald head
  for (const s of [-1, 1]) {
    v.box(s * 0.3, 0.78, 0.74, 0.32, 0.16, 0.04, '#101018');                        // eyes
    v.box(s * 0.32, 0.98, 0.74, 0.42, 0.1, 0.05, '#7a8498', { rz: s * 0.3 });      // frowning brows
  }
  v.box(0, 0.32, 0.74, 0.4, 0.07, 0.04, '#5a6478');                                // a flat mouth
  return v.mesh();
}
function fighterChest() {
  const v = new Voxels();
  v.box(0, -2.12, 0, 2.66, 2.16, 1.64, '#d8202e');                                  // red top
  v.box(0, -2.1, 0.83, 1.1, 2.0, 0.04, '#141418');                                  // black chest panel
  v.box(0, -2.1, -0.83, 1.1, 2.0, 0.04, '#141418');
  for (const s of [-1, 1]) v.box(s * 0.85, -0.25, 0, 0.9, 0.3, 1.7, '#b01822');     // shoulder edges
  v.box(0, -2.4, 0, 2.8, 0.6, 1.76, '#f4f4f6');                                     // wide white belt
  return v.mesh();
}
function fighterSleeve() {
  const v = new Voxels();
  v.box(0, -1.9, 0, 1.28, 1.95, 1.6, FIGHTER_SKIN);                                 // bare muscular arm
  v.box(0, -2.0, 0, 1.34, 0.36, 1.66, '#141418');                                   // black wristband
  return v.mesh();
}
function fighterLeg() {
  const v = new Voxels();
  v.box(0, -1.85, 0, 1.4, 1.86, 1.6, '#16161c');                                    // black trousers
  v.box(0, -2.1, 0.1, 1.44, 0.75, 1.76, '#f4f4f6');                                  // white boots
  return v.mesh();
}

// ---------------------------------------------------------------- stage 9: the crimson giant
// A towering giant of bare crimson muscle: dark red lines marking the muscles all over, a long bony
// face with a wide grin of teeth, deep-set glowing eyes and no hair.
const GIANT_RED = '#c83848', GIANT_LINE = '#8a1e2c';
function giantHead() {
  const v = new Voxels();
  v.box(0, -0.03, 0, 1.46, 1.5, 1.46, GIANT_RED);
  for (const s of [-1, 1]) {
    v.box(s * 0.28, 0.85, 0.72, 0.3, 0.2, 0.04, '#3a0a10');                         // deep-set eyes
    v.box(s * 0.28, 0.88, 0.75, 0.12, 0.1, 0.03, '#ffe066');                        // glowing pupils
    v.box(s * 0.62, 0.4, 0.6, 0.12, 0.7, 0.3, GIANT_LINE);                          // jaw muscle
  }
  v.box(0, 0.6, 0.73, 0.14, 0.24, 0.04, '#b05a60');                                 // nose
  v.box(0, 0.22, 0.72, 0.9, 0.26, 0.04, '#3a0a10');                                 // the grin
  for (let k = 0; k < 8; k++) v.box(-0.38 + k * 0.11, 0.24, 0.745, 0.08, 0.22, 0.03, '#f4f0e8');
  return v.mesh();
}
function giantChest() {
  const v = new Voxels();
  v.box(0, -2.12, 0, 2.7, 2.18, 1.7, GIANT_RED);
  for (const s of [-1, 1]) {
    v.box(s * 0.6, -1.0, 0.86, 1.1, 0.1, 0.04, GIANT_LINE);                         // pecs
    v.box(s * 0.6, -0.55, 0.86, 0.1, 0.9, 0.04, GIANT_LINE, { rz: s * 0.4 });
    for (const y of [-1.35, -1.65, -1.95]) v.box(s * 0.3, y, 0.86, 0.5, 0.08, 0.04, GIANT_LINE); // abs
    v.box(s * 0.85, -1.6, 0.86, 0.08, 1.0, 0.04, GIANT_LINE, { rz: -s * 0.2 });
  }
  v.box(0, -1.7, 0.86, 0.08, 1.2, 0.04, GIANT_LINE);
  for (let k = 0; k < 5; k++) v.box(0, -0.4 - k * 0.38, -0.86, 2.2 - k * 0.2, 0.08, 0.04, GIANT_LINE); // back
  return v.mesh();
}
function giantSleeve() {
  const v = new Voxels();
  v.box(0, -1.9, 0, 1.3, 1.95, 1.62, GIANT_RED);
  for (const y of [-0.7, -1.3]) v.box(0, y, 0.82, 1.0, 0.08, 0.04, GIANT_LINE, { rz: 0.3 });
  v.box(0.4, -1.9, 0, 0.08, 1.6, 1.64, GIANT_LINE);
  return v.mesh();
}
function giantLeg() {
  const v = new Voxels();
  v.box(0, -1.95, 0, 1.42, 1.98, 1.66, GIANT_RED);
  v.box(0, -0.9, 0.84, 0.08, 1.4, 0.04, GIANT_LINE);
  v.box(0, -1.25, 0.84, 1.0, 0.08, 0.04, GIANT_LINE);
  return v.mesh();
}

// ---------------------------------------------------------------- stage 10: the black swordsman
// Spiky black hair with one white streak, black plate armour over a black suit with a black emblem
// on a dark steel plate on the chest, a long tattered black cape, and a huge dark sword strapped
// across his back with the hilt over his right shoulder.
const SW_BLACK = '#121216', SW_PLATE = '#22222c', SW_EDGE = '#34344a';
function swordsmanStreak() {
  const v = new Voxels();
  v.box(0.42, 1.2, 0.35, 0.22, 0.75, 0.22, '#f4f4f8', { rz: -0.5, rx: 0.3 });
  v.box(0.55, 1.75, 0.3, 0.16, 0.5, 0.16, '#e4e4ec', { rz: -0.9 });
  return v.mesh();
}
function swordsmanChest() {
  const v = new Voxels();
  v.box(0, -2.12, 0, 2.62, 2.16, 1.6, SW_BLACK);                                    // black suit
  v.box(0, -1.85, 0, 2.7, 1.6, 1.7, SW_PLATE);                                      // breastplate
  for (let k = 0; k < 3; k++) v.box(0, -2.2 + k * 0.32, 0, 2.76, 0.12, 1.76, SW_EDGE); // plate lines (waist)
  // the black emblem on a dark steel plate: a jagged mark of three strokes
  v.box(0, -1.35, 0.86, 1.1, 1.0, 0.06, '#5a5a6a');
  v.box(0, -1.25, 0.9, 0.16, 0.8, 0.04, '#050507');
  v.box(-0.22, -1.1, 0.9, 0.14, 0.55, 0.04, '#050507', { rz: 0.6 });
  v.box(0.22, -1.1, 0.9, 0.14, 0.55, 0.04, '#050507', { rz: -0.6 });
  v.box(0, -0.6, 0.9, 0.5, 0.12, 0.04, '#050507');
  // layered spiky shoulder plates
  for (const s of [-1, 1]) {
    v.box(s * 1.7, -0.6, 0, 1.6, 0.8, 1.9, SW_PLATE, { rz: -s * 0.25 });
    v.box(s * 1.85, -0.9, 0, 1.5, 0.5, 1.8, SW_EDGE, { rz: -s * 0.35 });
    v.box(s * 1.9, 0.1, -0.2, 0.25, 0.7, 0.25, SW_PLATE, { rz: -s * 0.6 });
  }
  // the long tattered cape from the shoulders down the back
  for (let i = 0; i < 9; i++) {
    const x = (i / 8 - 0.5) * 2.9;
    const l = 4.2 + ((i * 5) % 4) * 0.35;
    v.box(x, -l, -0.95 - Math.abs(x) * 0.08, 0.36, l, 0.12, i % 2 ? '#0c0c10' : '#18181e', { rz: x * 0.06 });
    v.box(x + 0.1, -l - 0.4, -0.95, 0.16, 0.45, 0.1, '#0c0c10', { rz: 0.3 });     // torn ends
  }
  v.box(0, -0.3, -0.2, 2.9, 0.6, 1.5, '#16161c');                                   // collar of the cape
  // the huge sword across his back (blade down to his left, hilt up over his right shoulder)
  const t = -0.62, cx = 0.2, cy = -1.3, z = -1.15;
  const along = (s, w, h, d, col) => v.box(cx + Math.sin(t) * s, cy + Math.cos(t) * s - h / 2, z, w, h, d, col, { rz: -t });
  along(-0.9, 1.0, 5.6, 0.22, '#2a2438');                                          // the blade
  along(-0.9, 0.24, 5.4, 0.26, '#4a3a6a');                                         // its purple-grey fuller
  along(-3.75, 0.7, 0.3, 0.22, '#2a2438');                                         // the point
  along(2.0, 1.7, 0.28, 0.5, '#5a5a6a');                                           // the guard
  along(2.75, 0.32, 1.3, 0.32, '#4a2e1e');                                         // the grip
  along(3.45, 0.5, 0.3, 0.5, '#6a6a7a');                                           // the pommel
  v.box(0.3, -2.2, -0.86, 2.9, 0.22, 0.12, '#2a1e16', { rz: 0.6 });                // the strap
  return v.mesh();
}
function swordsmanSleeve() {
  const v = new Voxels();
  v.box(0, -1.9, 0, 1.22, 1.95, 1.55, SW_BLACK);
  v.box(0, -2.05, 0, 1.32, 1.0, 1.64, SW_PLATE);                                    // gauntlet
  for (const y of [-1.3, -1.7]) v.box(0, y, 0, 1.36, 0.1, 1.68, SW_EDGE);
  return v.mesh();
}
function swordsmanLeg() {
  const v = new Voxels();
  v.box(0, -1.85, 0, 1.34, 1.86, 1.55, SW_BLACK);
  v.box(0, -1.15, 0.05, 1.42, 0.6, 1.66, SW_PLATE);                                 // knee plate
  v.box(0, -2.08, 0.12, 1.44, 0.85, 1.8, SW_PLATE);                                  // steel boot
  return v.mesh();
}

const OUTFIT_SIZE = { hero: 1.25, brute: 1.45, shadow: 1.1, fighter: 1.45, giant: 2.3, swordsman: 1.4 }; // times SIZE

export { mane };

export class Guardian {
  // home: { x, z, spot? } the middle of his nests (spot: where he stands guard, if not just behind
  // them); radius: his territory; outfit: who he is (pirate, dancer, hero, hunter, warlord, brute, shadow, fighter, giant)
  constructor(scene, home, radius, outfit = 'pirate') {
    this.outfit = outfit;
    this.scene = scene;
    this.home = { x: home.x, z: home.z };
    this.radius = radius;
    this.avatar = new BloxityAvatar({});
    this.group = this.avatar.root;
    this.group.scale.setScalar(SIZE * (OUTFIT_SIZE[outfit] || 1));
    this.spot = home.spot ? { ...home.spot } : { x: home.x, z: home.z - 6 }; // where he stands guard
    this.group.position.set(this.spot.x, 0, this.spot.z);
    this.group.rotation.y = 0;
    scene.add(this.group);
    this.avatar.ready?.then(() => this.dress()).catch(() => this.dress());

    // the shining ring of light round his feet (it follows him)
    const ringMat = new THREE.MeshBasicMaterial({ map: dashedRingTexture('#8ff8ff'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.footRing = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ringMat);
    this.footRing.rotation.x = -Math.PI / 2;
    this.footRing.scale.setScalar(9);
    scene.add(this.footRing);
    const glowMat = new THREE.SpriteMaterial({ map: glowTexture(), color: '#7ff0ff', transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending });
    this.aura = new THREE.Sprite(glowMat);
    this.aura.scale.set(12, 18, 1);
    scene.add(this.aura);

    // the dashed shining line round his territory
    const terrMat = new THREE.MeshBasicMaterial({ map: dashedRingTexture('#5ff4ff'), transparent: true, opacity: 0.9, depthWrite: false });
    this.territory = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), terrMat);
    this.territory.rotation.x = -Math.PI / 2;
    this.territory.position.set(home.x, 0.15, home.z);
    this.territory.scale.setScalar(radius * 2 * 1.16);
    scene.add(this.territory);

    // the anger mark over his head (shown while he is angry)
    this.anger = new THREE.Sprite(new THREE.SpriteMaterial({ map: angerTexture(), transparent: true, depthWrite: false }));
    this.anger.visible = false;
    scene.add(this.anger);
    this.onSlam = null; // (guardian, x, z): his fists hit the ground

    this.state = 'patrol';
    this.angle = 0;
    this.cooldown = 0;
    this.speed = 0;
  }

  // Put the mane, coat and sash on the avatar's bones. Positions are in the avatar's own frame
  // (feet at 0, a normal-size Bloxity avatar): hips at y 2.04, shoulders / neck at 4.08, top of
  // the head at 5.46. Each piece keeps that place relative to its bone, so it moves with the body.
  dress() {
    const a = this.avatar;
    const b = a.bones || {};
    a.anim = 'idle';
    a.update?.(0);
    a.root.updateMatrixWorld(true);
    const attach = (boneName, obj, x, y, z, k = 1) => {
      const bone = b[boneName];
      const holder = new THREE.Group();
      holder.add(obj);
      obj.scale.setScalar(k);
      if (!bone) { holder.position.set(x, y, z); a.root.add(holder); return; }
      holder.matrixAutoUpdate = false;
      holder.matrix.copy(bone.matrixWorld).invert().multiply(a.root.matrixWorld).multiply(_m.makeTranslation(x, y, z));
      bone.add(holder);
    };
    if (this.outfit === 'swordsman') {
      attach('Neck1', mane('#101016'), 0, 4.08, 0, 0.95);
      attach('Neck1', swordsmanStreak(), 0, 4.08, 0);
      attach('Spine2', swordsmanChest(), 0, 4.08, 0);
      attach('ArmL1', swordsmanSleeve(), 1.705, 4.09, 0);
      attach('ArmR1', swordsmanSleeve(), -1.705, 4.09, 0);
      attach('LegL1', swordsmanLeg(), 0.595, 2.04, 0);
      attach('LegR1', swordsmanLeg(), -0.595, 2.04, 0);
      return;
    }
    if (this.outfit === 'fighter' || this.outfit === 'giant') {
      const f = this.outfit === 'fighter';
      attach('Neck1', f ? fighterHead() : giantHead(), 0, 4.08, 0);
      attach('Spine2', f ? fighterChest() : giantChest(), 0, 4.08, 0);
      attach('ArmL1', f ? fighterSleeve() : giantSleeve(), 1.705, 4.09, 0);
      attach('ArmR1', f ? fighterSleeve() : giantSleeve(), -1.705, 4.09, 0);
      attach('LegL1', f ? fighterLeg() : giantLeg(), 0.595, 2.04, 0);
      attach('LegR1', f ? fighterLeg() : giantLeg(), -0.595, 2.04, 0);
      return;
    }
    if (this.outfit === 'brute') {
      attach('Neck1', bruteHead(), 0, 4.08, 0);
      attach('Neck1', mane('#f2f2f6'), 0, 4.08, 0, 1.15);
      attach('Spine2', bruteChest(), 0, 4.08, 0);
      attach('ArmL1', bruteSleeve(), 1.705, 4.09, 0);
      attach('ArmR1', bruteSleeve(), -1.705, 4.09, 0);
      attach('LegL1', bruteLeg(), 0.595, 2.04, 0);
      attach('LegR1', bruteLeg(), -0.595, 2.04, 0);
      return;
    }
    if (this.outfit === 'shadow') {
      attach('Neck1', mane('#101016'), 0, 4.08, 0, 0.9);
      attach('Neck1', shadowFace(), 0, 4.08, 0);
      attach('Spine2', shadowCoat(), 0, 4.08, 0);
      attach('ArmL1', shadowSleeve(), 1.705, 4.09, 0);
      attach('ArmR1', shadowSleeve(), -1.705, 4.09, 0);
      attach('LegL1', shadowLeg(), 0.595, 2.04, 0);
      attach('LegR1', shadowLeg(), -0.595, 2.04, 0);
      return;
    }
    if (this.outfit === 'hunter') {
      attach('Neck1', mane('#e8a64a', true), 0, 4.08, 0, 0.72);   // (his hair, under the helmet)
      attach('Neck1', vikingHelmet(), 0, 4.08, 0);
      attach('Spine2', hunterShirt(), 0, 4.08, 0);
      attach('Spine2', backShield(), 0, 4.08, 0);
      attach('ArmL1', hunterSleeve(), 1.705, 4.09, 0);
      attach('ArmR1', hunterSleeve(), -1.705, 4.09, 0);
      attach('LegL1', hunterLeg(), 0.595, 2.04, 0);
      attach('LegR1', hunterLeg(), -0.595, 2.04, 0);
      return;
    }
    if (this.outfit === 'warlord') {
      attach('Neck1', mane('#121216'), 0, 4.08, 0, 1.15);
      attach('Neck1', longHair(), 0, 5.2, 0);
      attach('Spine2', armourChest(), 0, 4.08, 0);
      attach('ArmL1', armourSleeve(), 1.705, 4.09, 0);
      attach('ArmR1', armourSleeve(), -1.705, 4.09, 0);
      attach('LegL1', armourLeg(), 0.595, 2.04, 0);
      attach('LegR1', armourLeg(), -0.595, 2.04, 0);
      return;
    }
    if (this.outfit === 'hero') {
      attach('Neck1', mane('#ffd23a', true), 0, 4.08, 0, 1.1);
      attach('Spine2', heroChest(), 0, 4.08, 0);
      attach('ArmL1', heroSleeve(), 1.705, 4.09, 0);
      attach('ArmR1', heroSleeve(), -1.705, 4.09, 0);
      attach('LegL1', heroLeg(), 0.595, 2.04, 0);
      attach('LegR1', heroLeg(), -0.595, 2.04, 0);
      return;
    }
    if (this.outfit === 'dancer') {
      attach('Neck1', fedora(), 0, 4.08, 0);
      attach('Spine2', dancerJacket(), 0, 4.08, 0);
      attach('ArmL1', dancerSleeve(), 1.705, 4.09, 0);
      attach('ArmR1', dancerSleeve(), -1.705, 4.09, 0);
      attach('LegL1', dancerLeg(), 0.595, 2.04, 0);
      attach('LegR1', dancerLeg(), -0.595, 2.04, 0);
      return;
    }
    attach('Neck1', mane(), 0, 4.08, 0, 1);
    attach('Spine2', shirt(), 0, 4.08, 0);
    attach('ArmL1', sleeve(), 1.705, 4.09, 0);
    attach('ArmR1', sleeve(), -1.705, 4.09, 0);
    attach('LegL1', pantLeg(), 0.595, 2.04, 0);
    attach('LegR1', pantLeg(), -0.595, 2.04, 0);
    attach('Spine2', coat(), 0, 4.08, 0);
    attach('Spine1', sash(), 0, 2.1, 0);
  }

  // how tall he stands (a Bloxity avatar is ~5.5 tall at scale 1)
  get height() { return 5.5 * this.group.scale.y; }

  // player: { pos, carried }; onCatch(): called when he reaches a thief
  update(dt, time, player, safeZ, onCatch) {
    const g = this.group.position;
    const p = player.pos;
    const inside = Math.hypot(p.x - this.home.x, p.z - this.home.z) < this.radius && p.z < safeZ;
    this.cooldown = Math.max(0, this.cooldown - dt);
    // once a thief has an egg in his territory he hunts them all the way down the track, until they
    // reach the SAFE ZONE in the hub (or lose the egg)
    const thief = !!player.carried && p.z < safeZ && this.cooldown <= 0 && (inside || this.hunting);
    this.hunting = thief;
    // the moment his egg is stolen he gets angry and smashes the ground, then chases the thief
    if (thief && !this.wasThief && !this.slam) this.slam = { t: 0, hit: false };
    this.wasThief = thief;
    if (!thief && this.slam && this.slam.hit) this.slam = null;

    let tx, tz, speed;
    if (this.slam) {
      this.state = 'slam';
      tx = g.x; tz = g.z; speed = 0;
    } else if (thief) {
      this.state = 'chase';
      tx = p.x; tz = p.z; speed = this.chaseSpeed ?? CHASE_SPEED;   // (his stage's Speed: see Game)
    } else {
      // nobody is stealing: stand still on his spot by the nests (walk back to it after a chase)
      this.state = 'guard';
      tx = this.spot.x; tz = this.spot.z; speed = PATROL_SPEED * 2;
    }
    const dx = tx - g.x, dz = tz - g.z;
    const d = Math.hypot(dx, dz);
    const step = Math.min(d, speed * dt);
    if (this.slam) {
      // stand and face the thief while winding up
      const face = Math.atan2(p.x - g.x, p.z - g.z);
      this.group.rotation.y += Math.atan2(Math.sin(face - this.group.rotation.y), Math.cos(face - this.group.rotation.y)) * Math.min(1, dt * 10);
    } else if (d > 0.3) {
      g.x += (dx / d) * step;
      g.z += (dz / d) * step;
      const face = Math.atan2(dx, dz);
      let diff = face - this.group.rotation.y;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.group.rotation.y += diff * Math.min(1, dt * 8);
    } else if (!thief) {
      // standing still: turn to look at the player when they come close
      const face = Math.atan2(p.x - g.x, p.z - g.z);
      if (Math.hypot(p.x - g.x, p.z - g.z) < 30) this.group.rotation.y += Math.atan2(Math.sin(face - this.group.rotation.y), Math.cos(face - this.group.rotation.y)) * Math.min(1, dt * 3);
    }
    this.speed = d > 0.3 ? speed : 0;
    this.avatar.anim = this.speed > 0 ? (thief ? 'run' : 'walk') : 'idle';
    this.avatar.speed = this.speed;
    // (far away or a skipped Low-quality frame: the body animation waits, and catches up next time)
    this.animDt = (this.animDt || 0) + dt;
    if (!this.lite || this.slam) { this.avatar.update?.(this.animDt); this.animDt = 0; }

    // the slam: arms swing up over the head and he rises a little, then they smash down in front
    // of him as he drops into a crouch; at the hit the ground erupts (onSlam)
    if (this.slam) {
      const s = this.slam;
      s.t += dt;
      const a = this.avatar;
      let arms, lean, y;
      if (s.t < SLAM_HIT) {
        const k = s.t / SLAM_HIT;
        const e = k < 0.7 ? Math.sin((k / 0.7) * Math.PI / 2) : 1;       // up, then hold at the top
        const drop = k < 0.7 ? 0 : ((k - 0.7) / 0.3) ** 2;              // then whip down
        arms = -3.0 * e * (1 - drop) - 1.3 * drop;
        lean = 0.25 * e * (1 - drop) - 0.5 * drop;
        y = 1.2 * e * (1 - drop);
      } else {
        const k = Math.min(1, (s.t - SLAM_HIT) / (SLAM_END - SLAM_HIT));
        arms = -1.3 * (1 - k);
        lean = -0.5 * (1 - k);
        y = -1.0 * Math.sin(Math.min(1, k * 2) * Math.PI) * (1 - k);
        if (!s.hit) {
          s.hit = true;
          const fx = g.x + Math.sin(this.group.rotation.y) * 3 * (this.group.scale.x / SIZE);
          const fz = g.z + Math.cos(this.group.rotation.y) * 3 * (this.group.scale.x / SIZE);
          this.onSlam?.(this, fx, fz);
        }
      }
      a._swing?.('ArmL_Offset', arms);
      a._swing?.('ArmR_Offset', arms);
      a._swing?.('Spine1', -lean);
      g.y = trackY(g.z) + Math.max(-0.5, y);
      if (s.t >= SLAM_END) { this.slam = null; g.y = trackY(g.z); }
    } else g.y = trackY(g.z); // (the track is a staircase: stand on its floor)

    // the anger mark bobs over his head while he is angry (slamming or chasing)
    const angry = !!this.slam || this.state === 'chase';
    this.anger.visible = angry && this.group.visible;
    if (angry) {
      const h = this.height;
      this.anger.position.set(g.x + Math.cos(this.group.rotation.y) * h * 0.18, g.y + h * 1.08, g.z - Math.sin(this.group.rotation.y) * h * 0.18);
      this.anger.scale.setScalar(h * 0.38 * (1 + 0.15 * Math.abs(Math.sin(time * 9))));
    }

    // he reaches the thief (a big guardian reaches further): a kick that sends them flying
    const reach = CATCH * Math.max(1, this.group.scale.x / SIZE);
    if (thief && !this.slam && Math.hypot(p.x - g.x, p.z - g.z) < reach) { // (no catch during the slam: the thief gets a head start)
      this.cooldown = 2.5;
      this.kickT = KICK;
      onCatch?.(g);
    }
    // the kick: his right leg swings up and out, then back
    if (this.kickT > 0) {
      this.kickT = Math.max(0, this.kickT - dt);
      const k = 1 - this.kickT / KICK;
      this.avatar._swing?.('LegR_Offset', -1.9 * Math.sin(k * Math.PI));
      this.avatar._swing?.('Spine1', 0.25 * Math.sin(k * Math.PI));
    }

    // the shine
    this.footRing.position.set(g.x, 0.2, g.z);
    this.footRing.rotation.z = time * 1.5;
    const pulse = 0.5 + 0.5 * Math.sin(time * 4);
    const fk = this.group.scale.x / SIZE; // (bigger guardians in later stages: bigger rings and glow)
    this.footRing.scale.setScalar((9 + pulse * 1.2 + (thief ? 3 : 0)) * fk);
    this.footRing.material.color.set(thief ? '#ff5a5a' : '#ffffff');
    this.aura.position.set(g.x, 7 * fk, g.z);
    this.aura.scale.set(12 * fk, 18 * fk, 1);
    this.aura.material.opacity = 0.25 + pulse * 0.2 + (thief ? 0.25 : 0);
    this.aura.material.color.set(thief ? '#ff6a6a' : '#7ff0ff');
    this.territory.rotation.z = -time * 0.15;
    this.territory.material.color.set(thief ? '#ff7a7a' : '#ffffff');
  }
}
