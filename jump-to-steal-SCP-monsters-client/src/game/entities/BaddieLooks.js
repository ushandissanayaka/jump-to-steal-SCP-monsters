// The baddies' looks: big-haired anime girls in chunky toy
// blocks, like the reference video. Each is the regular Bloxity base character with these pieces fitted
// onto its bones by CostumedHero (see SuperheroCostume.js): a head with a painted anime face, hair,
// what she wears on her head, a top with a skirt or shorts, big sleeves, legs and boots.
//
// Coordinates are in the avatar's frame, each piece round the bone it hangs from: the head from y 0 up
// (about 1.5 tall), the torso from y 0 down to -2.1, arms and legs from y 0 down to -2.1.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';
import { canvasTexture } from '../util/canvasText.js';

const SKIN = '#ffe2d4';

// hair, style ('long' | 'bob'), eyes; hat: 'santa' | 'cat' | 'panda' | null; bow, glasses, phones;
// top, trim (its edges), under (what shows in the open front), skirt, hem; sleeve, cuff; leg, boot, fur
export const BADDIES = {
  // the Christmas baddie: white hair, a Santa hat with a big red bow, red with white fur
  noelle: { baddie: true, hair: '#f4f2fb', lock: '#dcd8ee', style: 'long', eyes: '#2f9bff', hat: 'santa', bow: '#d0101e', top: '#b8121e', trim: '#ffd23a', under: '#f8f4fb', skirt: '#c01522', hem: '#f8f4fb', ruffle: '#1a1418', sleeve: '#b8121e', cuff: '#f8f4fb', leg: '#ffe2d4', boot: '#17131a', fur: '#f8f4fb' },
  // Mint: sky-blue hair with cat ears and headphones, a black jacket, big white sleeves
  mint: { baddie: true, hair: '#2cc3f2', lock: '#1a9fd0', style: 'long', eyes: '#19c7d8', hat: 'cat', ear: '#f4f6fb', phones: '#15151c', top: '#17171f', trim: '#6af0e0', under: '#f4f6fb', skirt: '#17171f', hem: '#3a3a4a', sleeve: '#f4f6fb', cuff: '#17171f', leg: '#f4f6fb', boot: '#17171f', fur: '#d8a84a' },
  // the Carry stall's keeper: long white hair over a black suit
  snow: { baddie: true, hair: '#f6f6fb', lock: '#d4d6e4', style: 'long', eyes: '#6a7090', hat: null, top: '#121218', trim: '#e8e8f2', under: '#f6f6fb', skirt: '#121218', hem: '#2c2c38', sleeve: '#121218', cuff: '#e8e8f2', leg: '#121218', boot: '#1c1c24', fur: '#e8e8f2' },
  // the Jump stall's keeper: dark red hair, a black jacket over a grey top, denim shorts
  ruby: { baddie: true, hair: '#7a1420', lock: '#5a0c16', style: 'bob', eyes: '#d83a3a', hat: null, top: '#141419', trim: '#8a8a98', under: '#3a3a46', skirt: '#4a5674', hem: '#8a96b4', sleeve: '#141419', cuff: '#2a2a34', leg: '#ffe2d4', boot: '#141419', fur: '#5a5a68' },
  // the Baddie Market's keeper: pale fluffy hair, panda ears with bows, glasses, a black coat
  panda: { baddie: true, hair: '#f3e9f6', lock: '#d9c8e2', style: 'bob', eyes: '#6a5a8a', hat: 'panda', ear: '#17131a', bow: '#17131a', glasses: '#17131a', top: '#131318', trim: '#f3e9f6', under: '#f8f4fb', skirt: '#131318', hem: '#34343e', sleeve: '#131318', cuff: '#f8f4fb', leg: '#f3eef8', boot: '#e4dcf0', fur: '#131318' },
};

const dim = (hex, k) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;

// smooth boxes (no studs: cloth, skin and hair)
class Smooth extends Voxels {
  box(x, y, z, w, h, d, c, o = {}) { return super.box(x, y, z, w, h, d, c, { plain: true, ...o }); }
}

const faces = new Map();
function faceTexture(eyes) {
  if (faces.has(eyes)) return faces.get(eyes);
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = SKIN; g.fillRect(0, 0, 256, 256);
  for (const s of [-1, 1]) {
    const x = 128 + s * 56, y = 136;
    // the eye: white, a tall coloured iris, a dark pupil, two lights
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y, 34, 40, 0, 0, 7); g.fill();
    const iris = g.createLinearGradient(0, y - 38, 0, y + 38);
    iris.addColorStop(0, dim(eyes, 0.35)); iris.addColorStop(0.55, eyes); iris.addColorStop(1, '#d8f6ff');
    g.fillStyle = iris; g.beginPath(); g.ellipse(x - s * 4, y + 3, 24, 34, 0, 0, 7); g.fill();
    g.fillStyle = '#14101c'; g.beginPath(); g.ellipse(x - s * 4, y + 2, 9, 15, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(x - 12, y - 13, 9, 11, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(x + 9, y + 17, 5, 6, 0, 0, 7); g.fill();
    // the lashes: a thick line over it, flicked up at the outer end; a thin brow
    g.strokeStyle = '#1a1220'; g.lineCap = 'round'; g.lineWidth = 11;
    g.beginPath(); g.moveTo(x - s * 32, y - 24); g.quadraticCurveTo(x, y - 52, x + s * 38, y - 20); g.stroke();
    g.lineWidth = 7; g.beginPath(); g.moveTo(x + s * 36, y - 22); g.lineTo(x + s * 50, y - 36); g.stroke();
    g.fillStyle = 'rgba(255,120,130,0.42)'; g.beginPath(); g.ellipse(x + s * 10, y + 54, 22, 11, 0, 0, 7); g.fill();
  }
  g.strokeStyle = '#a8424e'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.arc(128, 200, 14, 0.35, Math.PI - 0.35); g.stroke();
  const t = canvasTexture(c);
  faces.set(eyes, t);
  return t;
}

function head(c) {
  const v = new Smooth();
  v.box(0, -0.02, 0, 1.54, 1.52, 1.54, SKIN);
  const g = new THREE.Group();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 1.5), new THREE.MeshLambertMaterial({ map: faceTexture(c.eyes), emissive: '#ffffff', emissiveMap: faceTexture(c.eyes), emissiveIntensity: 0.25 }));
  face.position.set(0, 0.74, 0.79);
  g.add(v.mesh(), face);
  return g;
}

function hair(c) {
  const v = new Smooth(), h = c.hair, l = c.lock;
  v.box(0, 1.28, -0.06, 1.84, 0.4, 1.84, h).box(0, 1.6, -0.1, 1.44, 0.22, 1.4, h);           // the crown
  v.box(0, -0.1, -0.86, 1.84, 1.6, 0.34, h);                                                  // the back
  for (const s of [-1, 1]) v.box(s * 0.88, 0.1, -0.12, 0.24, 1.35, 1.5, h);
  // the fringe: uneven pointed locks, longer at the sides
  [[-0.72, 0.62, 0.3], [-0.42, 0.44, 0.1], [-0.08, 0.36, -0.08], [0.26, 0.46, 0.06], [0.56, 0.4, -0.12], [0.78, 0.66, -0.3]].forEach(([x, len, rz], i) => v.box(x, 1.42 - len, 0.86, 0.36, len, 0.2, i % 2 ? l : h, { rz }));
  for (const s of [-1, 1]) v.box(s * 0.92, -0.75, 0.66, 0.26, 1.7, 0.34, s < 0 ? h : l, { rz: s * 0.06 });   // locks framing the face
  if (c.style === 'long') {
    // down the back in waves, wider, then coming to points
    v.box(0, -1.5, -1.0, 2.1, 1.5, 0.36, h).box(0, -2.6, -1.06, 2.3, 1.2, 0.34, h);
    [-0.86, -0.3, 0.28, 0.84].forEach((x, i) => v.box(x, -3.3 - (i % 2) * 0.3, -1.08, 0.5, 1.0, 0.3, i % 2 ? l : h, { rz: x * 0.12 }));
    for (const s of [-1, 1]) v.box(s * 1.12, -1.9, 0.72, 0.34, 1.5, 0.3, h, { rz: s * 0.1 });
  } else {
    // short and fluffy: tufts out all round at the neck
    for (const x of [-0.8, -0.28, 0.28, 0.8]) v.box(x, -0.6, -0.9, 0.52, 0.8, 0.42, x < 0 ? l : h, { rz: x * 0.3, rx: 0.25 });
    for (const s of [-1, 1]) v.box(s * 1.0, -0.4, -0.2, 0.3, 0.7, 1.0, h, { rz: s * 0.35 });
  }
  return v.mesh();
}

function bow(v, x, y, z, k, color) {
  for (const s of [-1, 1]) {
    v.box(x + s * 0.42 * k, y - 0.2 * k, z, 0.66 * k, 0.6 * k, 0.24 * k, color, { rz: s * 0.45 });
    v.box(x + s * 0.24 * k, y - 0.75 * k, z, 0.24 * k, 0.62 * k, 0.14 * k, dim(color, 0.8), { rz: s * 0.3 });
  }
  v.box(x, y - 0.08 * k, z + 0.1 * k, 0.3 * k, 0.36 * k, 0.26 * k, dim(color, 0.85));
}

function onHead(c) {
  const v = new Smooth();
  if (c.hat === 'santa') {
    v.box(0, 1.34, 0, 2.08, 0.42, 2.08, '#ffffff');
    // the red cloth, folding over to one side down to its bobble
    v.box(0, 1.7, 0, 1.8, 0.5, 1.8, c.top).box(0.12, 2.12, -0.05, 1.45, 0.45, 1.45, c.top, { rz: -0.12 });
    v.box(0.45, 2.42, -0.1, 1.1, 0.4, 1.0, c.top, { rz: -0.45 }).box(1.0, 2.1, -0.1, 0.8, 0.38, 0.7, dim(c.top, 0.85), { rz: -1.0 });
    v.box(1.36, 1.3, -0.1, 0.62, 0.62, 0.62, '#ffffff', { rz: 0.5 }).box(1.36, 1.3, -0.1, 0.62, 0.62, 0.62, '#ffffff', { rx: 0.7 });
  }
  if (c.hat === 'cat') {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) v.box(s * (0.62 + i * 0.05), 1.62 + i * 0.2, -0.05, 0.62 - i * 0.15, 0.22, 0.34, c.hair, { rz: -s * 0.12 });
      for (let i = 0; i < 3; i++) v.box(s * (0.62 + i * 0.05), 1.66 + i * 0.19, 0.13, 0.36 - i * 0.11, 0.2, 0.06, c.ear, { rz: -s * 0.12 });
    }
  }
  if (c.hat === 'panda') {
    for (const s of [-1, 1]) {
      v.box(s * 0.74, 1.6, -0.05, 0.62, 0.56, 0.36, c.hair).box(s * 0.74, 1.6, -0.05, 0.56, 0.56, 0.38, c.hair, { rz: Math.PI / 4 });
      v.box(s * 0.74, 1.7, 0.16, 0.34, 0.32, 0.06, c.ear);
      bow(v, s * 0.78, 1.52, 0.86, 0.55, c.bow);
    }
  }
  if (c.bow && c.hat === 'santa') bow(v, -0.25, 1.85, 1.08, 1.5, c.bow);
  if (c.phones) {
    v.box(0, 1.62, 0.2, 2.0, 0.16, 0.3, c.phones);
    for (const s of [-1, 1]) v.box(s * 1.04, 0.5, 0.2, 0.26, 0.8, 0.7, c.phones).box(s * 1.19, 0.66, 0.2, 0.06, 0.46, 0.4, c.trim).box(s * 1.0, 1.2, 0.2, 0.16, 0.5, 0.3, c.phones);
  }
  if (c.glasses) {
    for (const s of [-1, 1]) {
      for (const [dx, dy, w, h] of [[0, 0.22, 0.56, 0.07], [0, -0.2, 0.56, 0.07], [-0.26, 0.01, 0.07, 0.46], [0.26, 0.01, 0.07, 0.46]]) v.box(s * 0.34 + dx, 0.62 + dy - h / 2 + 0.03, 0.86, w, h, 0.06, c.glasses);
    }
    v.box(0, 0.66, 0.86, 0.16, 0.07, 0.06, c.glasses);
  }
  return v.mesh();
}

function torso(c) {
  const v = new Smooth();
  v.box(0, -2.1, 0, 2.42, 2.1, 1.42, c.under);
  v.box(0, -2.1, -0.1, 2.52, 2.14, 1.4, c.top);
  for (const s of [-1, 1]) {
    v.box(s * 0.83, -2.1, 0.66, 0.86, 2.14, 0.24, c.top);                         // the open jacket
    v.box(s * 0.4, -2.1, 0.74, 0.1, 2.14, 0.14, c.trim);
    v.box(s * 0.62, -0.3, 0.42, 0.66, 0.36, 0.96, c.hem === '#f8f4fb' ? c.hem : c.top, { rz: s * 0.2 });   // the collar
    v.box(s * 0.85, -1.2, 0.8, 0.46, 0.08, 0.05, c.trim);
  }
  v.box(0, -0.1, 0.1, 0.9, 0.22, 1.2, SKIN);
  v.box(0, -1.95, 0, 2.62, 0.3, 1.62, dim(c.top, 0.6)).box(0, -1.96, 0.84, 0.46, 0.34, 0.06, c.trim);     // the belt
  // the skirt (or shorts), flaring out in two tiers
  v.box(0, -2.2, 0, 2.74, 0.34, 1.74, c.skirt).box(0, -2.5, 0, 2.96, 0.34, 1.96, c.skirt);
  if (c.ruffle) for (let x = -1.3; x <= 1.31; x += 0.52) v.box(x, -2.5, 1.0, 0.3, 0.3, 0.06, c.ruffle, { rz: Math.PI / 4 });
  v.box(0, -2.64, 0, 3.08, 0.18, 2.08, c.hem);
  return v.mesh();
}

function sleeve(c) {
  const v = new Smooth();
  v.box(0, -1.72, 0, 1.46, 1.84, 1.64, c.sleeve).box(0, -0.12, 0, 1.3, 0.24, 1.46, c.sleeve);
  v.box(0, -1.86, 0, 1.68, 0.44, 1.86, c.cuff).box(0, -1.42, 0, 1.52, 0.08, 1.7, c.trim);
  v.box(0, -2.16, 0, 1.06, 0.36, 1.2, SKIN);
  return v.mesh();
}

function leg(c) {
  const v = new Smooth();
  v.box(0, -1.9, 0, 1.12, 1.92, 1.3, c.leg);
  v.box(0, -2.08, 0.04, 1.24, 1.0, 1.5, c.boot).box(0, -2.1, 0.14, 1.3, 0.26, 1.74, dim(c.boot, 0.7));
  v.box(0, -1.14, 0.04, 1.34, 0.18, 1.6, c.fur);
  return v.mesh();
}

// attach(bone, piece, x, y, z): puts a piece on a bone (see CostumedHero.dress)
export function dressBaddie(c, attach) {
  attach('Neck1', head(c), 0, 4.08, 0);
  attach('Neck1', hair(c), 0, 4.08, 0);
  if (c.hat || c.phones || c.glasses) attach('Neck1', onHead(c), 0, 4.08, 0);
  attach('Spine2', torso(c), 0, 4.08, 0);
  attach('ArmL1', sleeve(c), 1.8, 4.09, 0);
  attach('ArmR1', sleeve(c), -1.8, 4.09, 0);
  attach('LegL1', leg(c), 0.7, 2.04, 0);
  attach('LegR1', leg(c), -0.7, 2.04, 0);
}
