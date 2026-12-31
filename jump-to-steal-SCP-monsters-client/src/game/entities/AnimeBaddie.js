// The baddie who guards stage 1 (like the reference video's anime swordswoman, but a character of our
// own): long violet hair swept over one eye with a gold moon pin, a white top over a dark laced bodice,
// one white sleeve painted with violet flames and one dark one, a pleated skirt, long flame-painted coat
// tails and a long violet katana. Built from the same rounded pieces as the other protectors and hung on
// the same bones (see AnimeBody.js, which fits what baddiePieces returns onto the avatar).
//
// Every piece is round its bone: the head from the neck up (0 .. 1.5), the torso from the neck down
// (0 .. -2.1), arms and legs from their joint down (0 .. -2.1); the face looks towards +z.

import * as THREE from 'three';
import { Sculpt, shade } from './AnimeBody.js';
import { canvasTexture } from '../util/canvasText.js';

// ---------------------------------------------------------------- her face (every baddie's)
// L.mark: what is painted under her eye; L.mouth: 'smirk' | 'smile' | 'calm' | 'fang'
export function faceTexture(L) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.scale(2, 2);
  g.lineCap = g.lineJoin = 'round';
  for (const s of [-1, 1]) {
    g.save();
    g.translate(128, 0); g.scale(s, 1);
    // blush, under the eye
    g.fillStyle = 'rgba(255,110,140,0.34)'; g.beginPath(); g.ellipse(76, 176, 24, 10, 0, 0, 7); g.fill();
    // a big anime eye: the white, a tall shining iris, the pupil, two lights
    const eye = () => { g.beginPath(); g.moveTo(22, 132); g.quadraticCurveTo(30, 96, 66, 94); g.quadraticCurveTo(98, 96, 100, 122); g.quadraticCurveTo(96, 158, 62, 160); g.quadraticCurveTo(32, 160, 22, 132); g.closePath(); };
    eye(); g.fillStyle = '#ffffff'; g.fill();
    g.save(); eye(); g.clip();
    const iris = g.createLinearGradient(0, 94, 0, 162);
    iris.addColorStop(0, shade(L.eye, 0.28)); iris.addColorStop(0.5, L.eye); iris.addColorStop(1, '#ffd6ff');
    g.fillStyle = iris; g.beginPath(); g.ellipse(60, 128, 25, 33, 0, 0, 7); g.fill();
    g.fillStyle = '#1a0f30'; g.beginPath(); g.ellipse(60, 126, 9, 15, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(30,10,60,0.35)'; g.fillRect(10, 90, 100, 15);             // the lashes' shadow
    g.restore();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(60 - s * 10, 114, 8, 10, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(60 + s * 9, 145, 4.5, 5.5, 0, 0, 7); g.fill();
    // the lashes: thick, winged at the outer end; a fine lower line and a thin cool brow
    g.strokeStyle = '#1c1030'; g.lineWidth = 9;
    g.beginPath(); g.moveTo(20, 130); g.quadraticCurveTo(30, 93, 66, 91); g.quadraticCurveTo(94, 92, 108, 112); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(98, 104); g.lineTo(118, 94); g.moveTo(102, 114); g.lineTo(120, 109); g.stroke();
    g.lineWidth = 2.6; g.beginPath(); g.moveTo(40, 160); g.quadraticCurveTo(66, 166, 90, 150); g.stroke();
    g.strokeStyle = shade(L.hair[0], 0.7); g.lineWidth = 6; g.beginPath(); g.moveTo(26, 82); g.quadraticCurveTo(62, 66, 104, 72); g.stroke();
    g.restore();
  }
  // a tiny nose and a knowing half smile
  g.strokeStyle = 'rgba(170,80,80,0.55)'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(128, 172); g.lineTo(125, 180); g.stroke();
  g.strokeStyle = '#a8344e'; g.lineWidth = 6; g.beginPath();
  const mouth = L.mouth || 'smirk';
  if (mouth === 'smirk') { g.moveTo(108, 206); g.quadraticCurveTo(130, 214, 152, 199); g.stroke(); }
  else if (mouth === 'calm') { g.moveTo(114, 205); g.quadraticCurveTo(128, 208, 142, 205); g.stroke(); }
  else {   // open, smiling; fang: a little sharp tooth
    g.moveTo(106, 198); g.quadraticCurveTo(128, 205, 150, 198); g.quadraticCurveTo(144, 221, 128, 221); g.quadraticCurveTo(112, 221, 106, 198); g.closePath();
    g.fillStyle = '#8a1a34'; g.fill(); g.lineWidth = 4; g.stroke();
    g.fillStyle = '#ff8a9a'; g.beginPath(); g.ellipse(128, 216, 9, 4, 0, 0, 7); g.fill();
    if (mouth === 'fang') { g.fillStyle = '#fff'; for (const x of [113, 137]) { g.beginPath(); g.moveTo(x, 201); g.lineTo(x + 7, 202); g.lineTo(x + 3.5, 212); g.fill(); } }
  }
  g.strokeStyle = 'rgba(224,90,120,0.5)'; g.lineWidth = 5; if (mouth === 'smirk' || mouth === 'calm') g.beginPath(); g.moveTo(120, 216); g.quadraticCurveTo(131, 219, 140, 213); g.stroke();
  paintMark(g, L);
  return canvasTexture(c);
}

// the mark under an eye (or on both cheeks)
function paintMark(g, L) {
  const mark = L.mark || 'diamond';
  g.fillStyle = g.strokeStyle = L.trim; g.lineWidth = 5;
  const poly = (...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
  if (mark === 'diamond') poly(52, 186, 58, 196, 52, 206, 46, 196);
  if (mark === 'drop') for (const x of [40, 52, 64]) { g.beginPath(); g.arc(x, 188 + (x === 52 ? 6 : 0), 4.5, 0, 7); g.fill(); }
  if (mark === 'star') { const p = []; for (let i = 0; i < 10; i++) p.push(50 + Math.sin(i * 0.628) * (i % 2 ? 5 : 12), 194 - Math.cos(i * 0.628) * (i % 2 ? 5 : 12)); poly(...p); }
  if (mark === 'stripes') { poly(30, 184, 62, 188, 60, 194, 32, 191); poly(34, 197, 58, 200, 56, 206, 36, 203); }
  if (mark === 'whiskers') for (const s of [-1, 1]) for (const y of [0, 11, 22]) { g.beginPath(); g.moveTo(128 + s * 66, 186 + y * 0.8); g.lineTo(128 + s * 96, 181 + y); g.stroke(); }
  if (mark === 'scales') for (const s of [-1, 1]) for (const [x, y] of [[92, 180], [80, 188], [94, 196]]) poly(128 + s * x, y - 6, 128 + s * (x + 6), y, 128 + s * x, y + 6, 128 + s * (x - 6), y);
  if (mark === 'demon') for (const s of [-1, 1]) poly(128 + s * 54, 168, 128 + s * 66, 168, 128 + s * 60, 214);
  if (mark === 'scar') { g.strokeStyle = '#a84a3a'; g.beginPath(); g.moveTo(168, 88); g.lineTo(204, 190); g.stroke(); }
}

// a man's face in the same hand: narrower, sharper eyes under strong brows (the men from the blocks: HeroForge.js)
export function manFace(L) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.scale(2, 2);
  g.lineCap = g.lineJoin = 'round';
  for (const s of [-1, 1]) {
    g.save();
    g.translate(128, 0); g.scale(s, 1);
    const eye = () => { g.beginPath(); g.moveTo(22, 128); g.quadraticCurveTo(34, 107, 66, 103); g.quadraticCurveTo(98, 102, 104, 114); g.quadraticCurveTo(98, 146, 64, 149); g.quadraticCurveTo(34, 149, 22, 128); g.closePath(); };
    eye(); g.fillStyle = '#ffffff'; g.fill();
    g.save(); eye(); g.clip();
    const iris = g.createLinearGradient(0, 100, 0, 152);
    iris.addColorStop(0, shade(L.eye, 0.3)); iris.addColorStop(0.55, L.eye); iris.addColorStop(1, '#ffffff');
    g.fillStyle = iris; g.beginPath(); g.ellipse(62, 126, 20, 26, 0, 0, 7); g.fill();
    g.fillStyle = '#14101f'; g.beginPath(); g.ellipse(62, 125, 7, 12, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(20,10,40,0.35)'; g.fillRect(10, 98, 100, 14);
    g.restore();
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(62 - s * 8, 117, 6, 7, 0, 0, 7); g.fill();
    g.strokeStyle = '#17101f'; g.lineWidth = 9; g.beginPath(); g.moveTo(20, 127); g.quadraticCurveTo(34, 104, 68, 101); g.quadraticCurveTo(96, 100, 110, 113); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.moveTo(44, 150); g.quadraticCurveTo(68, 154, 92, 142); g.stroke();
    g.strokeStyle = shade(L.hair[1], 0.62); g.lineWidth = 11; g.beginPath(); g.moveTo(20, 97); g.quadraticCurveTo(62, 74, 108, 79); g.stroke();
    g.restore();
  }
  g.strokeStyle = 'rgba(140,70,60,0.6)'; g.lineWidth = 4; g.beginPath(); g.moveTo(129, 162); g.lineTo(123, 181); g.lineTo(131, 183); g.stroke();
  const mouth = L.mouth || 'smirk';
  g.strokeStyle = '#6a2a2a'; g.lineWidth = 6; g.beginPath();
  if (mouth === 'calm') { g.moveTo(108, 208); g.lineTo(146, 207); g.stroke(); }
  else if (mouth === 'smirk') { g.moveTo(106, 208); g.quadraticCurveTo(132, 214, 156, 198); g.stroke(); }
  else {   // a grin, all teeth
    g.moveTo(100, 199); g.quadraticCurveTo(128, 206, 156, 197); g.quadraticCurveTo(150, 221, 128, 222); g.quadraticCurveTo(106, 221, 100, 199); g.closePath();
    g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 5; g.stroke();
    if (mouth === 'fang') { g.fillStyle = '#6a2a2a'; g.beginPath(); g.moveTo(116, 222); g.lineTo(122, 208); g.lineTo(134, 208); g.lineTo(140, 222); g.fill(); }
  }
  if (L.mark) paintMark(g, L);
  return canvasTexture(c);
}

// ---------------------------------------------------------------- her cloth: violet flames
// (from a pale top down into deep violet; dark: the coat tails' night version)
const prints = new Map();
function flameCloth(dark) {
  if (prints.has(dark)) return prints.get(dark);
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, 256);
  if (dark) { bg.addColorStop(0, '#1d1640'); bg.addColorStop(1, '#2c1d78'); } else { bg.addColorStop(0, '#f8f5ff'); bg.addColorStop(1, '#d9ccff'); }
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
  // tongues of flame licking up from the hem, each layer lower and darker (or brighter)
  const layers = dark ? [['#3d2aa8', 150], ['#5b3fe0', 105], ['#a48bff', 58]] : [['#9d84ff', 165], ['#5a3be0', 118], ['#2a1a80', 66]];
  layers.forEach(([color, h], li) => {
    g.fillStyle = color;
    g.beginPath(); g.moveTo(0, 256);
    const n = 5;
    for (let i = 0; i < n; i++) {
      const w = 256 / n, x = i * w, tall = h * (0.7 + 0.45 * Math.abs(Math.sin(i * 2.3 + li * 1.7)));
      g.bezierCurveTo(x + w * 0.05, 256 - tall * 0.45, x + w * 0.62, 256 - tall * 0.5, x + w * 0.42, 256 - tall);
      g.bezierCurveTo(x + w * 0.95, 256 - tall * 0.72, x + w * 0.98, 256 - tall * 0.35, x + w, 256 - h * 0.25);
    }
    g.lineTo(256, 256); g.closePath(); g.fill();
  });
  g.strokeStyle = dark ? 'rgba(190,170,255,0.55)' : 'rgba(110,80,220,0.5)'; g.lineWidth = 4;
  for (const [x, y] of [[50, 60], [150, 36], [212, 84]]) { g.beginPath(); g.arc(x, y, 14, 0.4, 5); g.arc(x + 4, y, 7, 5, 1.5, true); g.stroke(); }   // curls of smoke
  const m = new THREE.MeshLambertMaterial({ map: canvasTexture(c) });
  prints.set(dark, m);
  return m;
}
// a piece of cloth painted with a picture (material), widening towards its hem by flare
export function painted(x, y, z, w, h, d, material, { rx = 0, rz = 0, flare = 1 } = {}) {
  const g = new THREE.BoxGeometry(w, h, d, 1, 3, 1), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const k = 1 + (flare - 1) * (0.5 - p.getY(i) / h);   // (wider towards the hem)
    p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * (d > 0.4 ? k : 1));
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material);
  m.position.set(x, y, z); m.rotation.set(rx, 0, rz);
  m.castShadow = m.receiveShadow = true;
  return m;
}

// ---------------------------------------------------------------- head and hair
function headPiece(L) {
  const k = new Sculpt(), [h, dk, tip] = L.hair;
  k.box(0, 0.7, 0, 1.52, 1.46, 1.48, L.skin, { r: 0.26, foot: 0.86 });
  k.box(0, -0.12, -0.04, 0.68, 0.5, 0.68, shade(L.skin, 0.93), { r: 0.2 });
  // the crown and the back of the head
  k.box(0, 1.2, -0.1, 1.78, 0.78, 1.72, h, { r: 0.36 }).box(0, 0.5, -0.62, 1.74, 1.7, 0.62, h, { r: 0.24 });
  for (const s of [-1, 1]) k.box(s * 0.82, 0.62, -0.22, 0.26, 1.5, 1.1, s > 0 ? h : dk, { r: 0.12 });
  // the fringe, parted on her left and swept across, its long lock over one eye
  [[0.36, -0.12, 0.62, 0.24], [0.2, -0.42, 0.72, 0.27], [0.02, -0.52, 0.86, 0.29], [-0.18, -0.46, 1.04, 0.3], [-0.4, -0.3, 1.24, 0.3], [-0.62, -0.14, 1.4, 0.26]].forEach(([x, lean, len, r], i) => {
    k.spike([x, 1.46, 0.6], [lean, -1, 0.3 - i * 0.018], len, r, i % 2 ? dk : h, { tip, bend: -0.05 });
  });
  [[0.5, 0.36, 0.78, 0.25], [0.68, 0.24, 1.1, 0.24]].forEach(([x, lean, len, r], i) => k.spike([x, 1.42, 0.56], [lean, -1, 0.24], len, r, i ? h : dk, { tip }));
  // locks framing her face, down to the chest
  for (const s of [-1, 1]) {
    k.spike([s * 0.84, 1.1, 0.46], [s * 0.05, -1, 0.06], 2.5, 0.22, h, { tip });
    k.spike([s * 0.92, 0.9, 0.12], [s * 0.12, -1, 0.0], 2.1, 0.24, dk, { tip });
  }
  // long hair pouring down her back in two layers, fanning out into points
  for (let row = 0; row < 2; row++) for (let i = 0; i < 7; i++) {
    const x = -0.72 + i * 0.24, a = (i - 3) * 0.075;
    k.spike([x, 1.0 - row * 0.5, -0.74 - row * 0.12], [a, -1, -0.2 + row * 0.05], 4.3 - Math.abs(i - 3) * 0.3 - row * 0.4, 0.36, (i + row) % 2 ? h : dk, { tip });
  }
  // a couple of stray hairs on top
  k.spike([0.12, 1.55, 0.05], [0.5, 1, 0.15], 0.6, 0.08, h, { tip, bend: -0.28 }).spike([0.02, 1.55, -0.05], [-0.4, 1, -0.1], 0.45, 0.08, h, { tip, bend: -0.2 });
  // the moon pin with its ribbons
  k.put(new THREE.TorusGeometry(0.27, 0.075, 8, 18, Math.PI * 1.35).rotateZ(-0.4).rotateY(1.15).translate(0.9, 1.22, 0.42), L.gold);
  k.box(0.94, 1.2, 0.4, 0.12, 0.16, 0.16, L.trim, { r: 0.05, rx: 0.78 });
  for (const [z, rz] of [[0.3, 0.2], [0.12, 0.34]]) k.cloth(1.02, 0.72, z, 0.07, 0.9, 0.2, L.trim, { r: 0.03, rz });
  const g = k.done();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 1.34), new THREE.MeshLambertMaterial({ map: faceTexture(L), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
  face.position.set(0, 0.68, 0.752);
  g.add(face);
  return g;
}

// ---------------------------------------------------------------- the body
function torsoPiece(L) {
  const k = new Sculpt();
  k.box(0, -0.2, 0, 2.3, 0.42, 0.96, L.skin, { r: 0.2 });                                   // shoulders
  k.box(0, -0.78, 0.02, 2.2, 0.92, 1.24, L.white, { r: 0.26, foot: 0.86 });                 // the white top
  k.box(0, -0.86, 0.5, 1.72, 0.6, 0.46, L.white, { r: 0.22 });
  k.box(0, -0.4, 0.06, 2.24, 0.13, 1.26, L.gold, { r: 0.05 });
  k.cloth(0, -1.52, 0, 1.72, 0.94, 1.08, L.dark, { r: 0.2, foot: 1.06 });                     // the laced bodice
  k.box(0, -1.14, 0.04, 1.9, 0.13, 1.18, L.trim, { r: 0.05 });
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) k.box(0, -1.32 - i * 0.2, 0.56, 0.46, 0.045, 0.05, L.gold, { r: 0.02, rz: s * 0.42 });
  for (const s of [-1, 1]) k.box(s * 0.58, -1.52, 0.5, 0.07, 0.9, 0.12, L.trim, { r: 0.03, rz: s * 0.06 });
  // the collar: a dark ruffle with a violet gem
  k.put(new THREE.TorusGeometry(0.5, 0.12, 8, 24).rotateX(Math.PI / 2).translate(0, 0.0, 0), L.dark);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; k.spike([Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5], [Math.sin(a), -0.5, Math.cos(a)], 0.42, 0.16, i % 2 ? L.dark : L.white, { sides: 4 }); }
  k.box(0, -0.14, 0.72, 0.22, 0.22, 0.12, L.trim, { r: 0.05, rz: Math.PI / 4 });
  // the belt, its buckle and a charm hanging off it
  k.cloth(0, -2.04, 0, 2.02, 0.28, 1.28, shade(L.dark, 0.7), { r: 0.1 }).box(0, -2.04, 0.66, 0.42, 0.34, 0.1, L.gold, { r: 0.05 });
  // the scabbard at her hip
  k.box(1.2, -2.15, -0.5, 0.24, 0.34, 3.6, shade(L.dark, 0.8), { r: 0.1, rx: 0.3 }).box(1.2, -1.72, 0.92, 0.3, 0.4, 0.2, L.gold, { r: 0.06, rx: 0.3 }).box(1.2, -2.66, -2.12, 0.3, 0.4, 0.24, L.gold, { r: 0.06, rx: 0.3 });
  return k.done();
}

// a pleated skirt with a light hem over dark shorts (round the hips)
function skirtPiece(L) {
  const k = new Sculpt();
  k.box(0, -0.12, 0, 1.96, 0.5, 1.2, shade(L.dark, 0.75), { r: 0.16 });
  const n = 18;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, x = Math.sin(a) * 1.13, z = Math.cos(a) * 0.82;
    k.cloth(x, -0.38, z, 0.46, 0.8, 0.12, i % 2 ? L.dark : shade(L.dark, 1.5), { r: 0.04, ry: a, rz: 0 });
    k.box(x * 1.02, -0.74, z * 1.02, 0.47, 0.09, 0.14, L.trim, { r: 0.03, ry: a });
  }
  return k.done();
}

// s 1: her left arm (the dark sleeve and the bladed shoulder), -1: her right (the painted sleeve, the sword)
function armPiece(L, s) {
  const k = new Sculpt(), x = -s * 0.3;
  k.box(x, -0.36, 0, 0.8, 0.9, 0.86, L.skin, { r: 0.3 }).box(x, -1.2, 0, 0.7, 1.4, 0.76, L.skin, { r: 0.24 });
  k.box(x, -0.72, 0, 0.96, 0.16, 1.02, L.gold, { r: 0.06 });
  k.box(x, -2.02, 0.03, 0.62, 0.46, 0.66, s > 0 ? shade(L.dark, 0.8) : L.skin, { r: 0.16 });
  if (s > 0) {
    k.cloth(x, -1.28, 0, 1.12, 1.1, 1.2, L.dark, { r: 0.16, foot: 1.24 }).box(x, -1.8, 0, 1.44, 0.13, 1.26, L.trim, { r: 0.05 });
    // three curved blades over the shoulder
    k.box(x + 0.16, 0.06, 0, 0.92, 0.24, 1.0, L.dark, { r: 0.09, rz: -0.25 });
    [[-0.32, 1.25, L.white], [0.02, 1.6, L.trim], [0.34, 1.15, L.white]].forEach(([z, len, c]) => k.spike([x + 0.3, 0.1, z], [0.75, 1, z * 0.9 - 0.2], len, 0.2, c, { tip: L.dark, bend: 0.35, sides: 4 }));
  }
  const g = k.done();
  if (s < 0) {
    g.add(painted(x, -1.3, 0, 1.0, 1.14, 1.06, flameCloth(false), { flare: 1.36 }));
  }
  return g;
}

function legPiece(L, s) {
  const k = new Sculpt(), w = 0.92;
  k.box(0, -0.5, 0, w, 1.2, 1.0, L.skin, { r: 0.24 });
  if (s > 0) {   // a high dark stocking
    k.cloth(0, -0.92, 0, w + 0.06, 1.0, 1.06, L.dark, { r: 0.18 }).box(0, -0.46, 0, w + 0.12, 0.13, 1.12, L.trim, { r: 0.05 });
  } else {       // a gold garter and a lower one
    k.box(0, -0.62, 0, w + 0.08, 0.1, 1.08, L.gold, { r: 0.04 });
    k.cloth(0, -1.2, 0, w + 0.05, 0.56, 1.05, L.white, { r: 0.16 }).box(0, -0.96, 0, w + 0.1, 0.1, 1.1, L.trim, { r: 0.04 });
  }
  // tall boots on a heel
  k.cloth(0, -1.52, 0.0, w + 0.14, 0.72, 1.14, shade(L.dark, 0.85), { r: 0.16, foot: 0.94 }).box(0, -1.2, 0, w + 0.2, 0.11, 1.2, L.gold, { r: 0.05 });
  k.box(0, -1.84, 0.2, w + 0.1, 0.32, 1.44, shade(L.dark, 0.85), { r: 0.14 }).box(0, -2.02, 0.3, w + 0.14, 0.12, 1.32, L.trim, { r: 0.04 });
  k.box(0, -1.96, -0.38, 0.6, 0.26, 0.34, shade(L.dark, 0.55), { r: 0.06 });
  return k.done();
}

// a long curved katana along +y from the grip
function katana(L) {
  const k = new Sculpt();
  k.box(0, -0.2, 0, 0.2, 1.5, 0.22, '#1a1430', { r: 0.07 });
  for (let i = 0; i < 5; i++) k.box(0, -0.75 + i * 0.27, 0, 0.23, 0.07, 0.25, L.white, { r: 0.03, rx: i % 2 ? 0.4 : -0.4 });
  k.put(new THREE.TorusGeometry(0.36, 0.09, 8, 20).rotateX(Math.PI / 2).translate(0, 0.6, 0), L.gold);
  const N = 9, step = 0.56;
  for (let i = 0; i < N; i++) {
    const t = i / N, z = -0.62 * t * t, rx = -0.24 * t, w = 0.34 - t * 0.08;
    k.box(0, 0.9 + i * step, z, 0.1, step + 0.08, w, i % 2 ? '#4a30d8' : '#6a4cf4', { r: 0.02, rx }).box(0, 0.9 + i * step, z + w * 0.52, 0.06, step + 0.08, 0.13, '#efe8ff', { r: 0.02, rx });
  }
  k.spike([0, 0.86 + (N - 0.55) * step, -0.58], [0, 1, -0.3], 0.7, 0.16, '#efe8ff', { sides: 4 });
  return k.done();
}

// [bone, x, y, z, what, group] (see piecesOf in AnimeBody.js; 'cape': it sways)
export function baddiePieces(L) {
  const out = [
    ['Neck1', 0, 4.08, 0, '', headPiece(L)],
    ['Spine2', 0, 4.08, 0, '', torsoPiece(L)],
    ['Spine1', 0, 2.04, 0, '', skirtPiece(L)],
    ['ArmL1', 1.705, 4.09, 0, '', armPiece(L, 1)],
    ['ArmR1', -1.705, 4.09, 0, '', armPiece(L, -1)],
    ['LegL1', 0.595, 2.04, 0, '', legPiece(L, 1)],
    ['LegR1', -0.595, 2.04, 0, '', legPiece(L, -1)],
  ];
  // the coat tails: a long one behind each hip
  for (const s of [-1, 1]) {
    const tail = new THREE.Group();
    tail.userData.pivotZ = -0.62;
    tail.add(painted(s * 0.74, -0.92, 0, 1.0, 1.84, 0.1, flameCloth(true), { flare: 1.3, rz: s * 0.14 }));
    out.push(['Spine1', 0, 2.04, 0, 'cape', tail]);
  }
  // the sword in her right hand, trailing low behind her
  const g = new THREE.Group(), sw = katana(L);
  sw.position.set(0.3, -2.02, 0.05); sw.rotation.set(-1.78, 0, -0.32);
  g.add(sw);
  out.push(['ArmR1', -1.705, 4.09, 0, '', g]);
  return out;
}
