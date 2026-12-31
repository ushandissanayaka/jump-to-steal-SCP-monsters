// The baddie who guards stage 2 (in the style of the reference video's scythe bearer, but a character of our
// own): short silver hair streaked with black and a thin tail down her back, a black rose in it, a white
// tailcoat with black and crimson thorned cuffs over a grey waistcoat, dark painted trousers, and a great
// crimson scythe slung across her back. Built like stage 1's baddie (see AnimeBaddie.js).
//
// Every piece is round its bone, as there: +x is her left, the face looks towards +z.

import * as THREE from 'three';
import { Sculpt, shade } from './AnimeBody.js';
import { faceTexture, painted } from './AnimeBaddie.js';
import { canvasTexture } from '../util/canvasText.js';

// ---------------------------------------------------------------- her painted cloth
let cloths = null;
function cloth(L) {
  if (cloths) return cloths;
  const make = (draw) => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    draw(c.getContext('2d'));
    return new THREE.MeshLambertMaterial({ map: canvasTexture(c) });
  };
  // a row of thorns standing on the hem, h tall
  const thorns = (g, color, h, n) => {
    g.fillStyle = color; g.beginPath(); g.moveTo(0, 256);
    for (let i = 0; i < n; i++) {
      const w = 256 / n, x = i * w, t = h * (i % 2 ? 0.62 : 1);
      g.lineTo(x, 256 - h * 0.35); g.quadraticCurveTo(x + w * 0.42, 256 - h * 0.4, x + w * 0.5, 256 - t); g.quadraticCurveTo(x + w * 0.58, 256 - h * 0.4, x + w, 256 - h * 0.35);
    }
    g.lineTo(256, 256); g.closePath(); g.fill();
  };
  return (cloths = {
    // the coat: white with soft lilac folds, black thorns and a crimson line at the hem
    coat: make((g) => {
      const bg = g.createLinearGradient(0, 0, 0, 256);
      bg.addColorStop(0, '#fbf9ff'); bg.addColorStop(1, '#ddd6ee');
      g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
      g.strokeStyle = 'rgba(120,104,160,0.28)'; g.lineWidth = 6; g.lineCap = 'round';
      for (const [x, y, x2, y2] of [[50, 0, 70, 150], [130, 10, 118, 170], [205, 0, 190, 140]]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 22, (y + y2) / 2, x2, y2); g.stroke(); }
      thorns(g, L.trim, 100, 6); thorns(g, L.dark, 86, 6);
      g.fillStyle = L.trim; g.fillRect(0, 232, 256, 9);
    }),
    // the trousers: near black with pale feathered swirls, crimson at the foot
    trousers: make((g) => {
      const bg = g.createLinearGradient(0, 0, 0, 256);
      bg.addColorStop(0, '#221c30'); bg.addColorStop(0.75, '#15111f'); bg.addColorStop(1, '#5a0a1a');
      g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
      g.fillStyle = '#b9aed8';
      for (const [x, y, k] of [[60, 40, 1], [170, 78, 0.8]]) {   // feathers curling across the thigh
        g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 50 * k, y - 10, x + 76 * k, y + 34 * k, x + 40 * k, y + 96 * k);
        g.bezierCurveTo(x + 54 * k, y + 52 * k, x + 34 * k, y + 26 * k, x, y); g.fill();
      }
      g.strokeStyle = 'rgba(185,174,216,0.6)'; g.lineWidth = 4;
      g.beginPath(); g.arc(70, 130, 26, 2.6, 6.2); g.stroke();
      thorns(g, L.trim, 34, 8);
    }),
  });
}

// ---------------------------------------------------------------- head and hair
function headPiece(L) {
  const k = new Sculpt(), [h, dk, tip] = L.hair, ink = '#1d1826';
  k.box(0, 0.7, 0, 1.52, 1.46, 1.48, L.skin, { r: 0.26, foot: 0.86 });
  k.box(0, -0.12, -0.04, 0.68, 0.5, 0.68, shade(L.skin, 0.93), { r: 0.2 });
  k.box(0, 1.22, -0.1, 1.78, 0.76, 1.72, h, { r: 0.36 }).box(0, 0.62, -0.62, 1.74, 1.36, 0.6, h, { r: 0.24 });
  for (const s of [-1, 1]) k.box(s * 0.82, 0.78, -0.24, 0.26, 1.1, 1.06, s > 0 ? h : dk, { r: 0.12 });
  // the fringe swept across from her left, two black locks in it
  [[0.42, -0.2, 0.6, 0.24, h], [0.24, -0.5, 0.74, 0.27, ink], [0.06, -0.62, 0.86, 0.28, h], [-0.16, -0.52, 0.98, 0.29, dk], [-0.38, -0.34, 1.1, 0.28, h], [-0.6, -0.16, 1.24, 0.25, ink]].forEach(([x, lean, len, r, c], i) => {
    k.spike([x, 1.46, 0.6], [lean, -1, 0.3 - i * 0.018], len, r, c, { tip: c === ink ? '#4a1024' : tip, bend: -0.05 });
  });
  [[0.56, 0.42, 0.8, 0.25], [0.72, 0.26, 1.05, 0.23]].forEach(([x, lean, len, r], i) => k.spike([x, 1.42, 0.54], [lean, -1, 0.22], len, r, i ? h : dk, { tip }));
  // the sides and back: a short choppy cut, flicking out at the jaw
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    k.spike([s * 0.8, 1.0 - i * 0.04, 0.42 - i * 0.3], [s * (0.24 + i * 0.05), -1, 0.05 - i * 0.06], 1.3 - i * 0.05, 0.25, i === 1 ? ink : i % 2 ? dk : h, { tip: i === 1 ? '#4a1024' : tip, bend: 0.14 });
  }
  for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) {
    const x = -0.68 + i * 0.27;
    k.spike([x, 0.95 - row * 0.42, -0.72], [x * 0.4, -1, -0.42 + row * 0.1], 1.12, 0.3, (i + row) % 2 ? h : dk, { tip, bend: 0.12 });
  }
  // tufts standing up on the crown
  for (const [x, z, dx, len] of [[-0.4, -0.1, -0.8, 0.62], [0.1, -0.2, 0.25, 0.55], [0.5, -0.15, 0.95, 0.6]]) k.spike([x, 1.46, z], [dx, 0.8, -0.35], len, 0.24, h, { tip, bend: -0.22 });
  // the thin tail down her back, tied in crimson, its end dipped in black
  k.box(0, 0.02, -0.98, 0.3, 0.24, 0.26, L.trim, { r: 0.07 });
  for (const [x, len, c] of [[-0.09, 3.3, h], [0.1, 3.0, dk]]) k.spike([x, 0.0, -0.98], [x * 0.5, -1, -0.03], len, 0.2, c, { tip: ink });
  // a black rose over her ear
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; k.box(0.98, 1.1 + Math.sin(a) * 0.17, 0.32 + Math.cos(a) * 0.17, 0.14, 0.24, 0.24, i % 2 ? ink : '#33283f', { r: 0.06, rx: a }); }
  k.box(1.05, 1.1, 0.32, 0.12, 0.17, 0.17, L.trim, { r: 0.05, rx: 0.78 });
  const g = k.done();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 1.34), new THREE.MeshLambertMaterial({ map: faceTexture(L), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
  face.position.set(0, 0.68, 0.752);
  g.add(face);
  return g;
}

// ---------------------------------------------------------------- the body
function torsoPiece(L) {
  const k = new Sculpt();
  // the shirt and the grey waistcoat
  k.box(0, -0.5, 0.04, 1.9, 0.9, 1.14, L.white, { r: 0.2 });
  k.box(0, -1.3, 0.05, 1.76, 1.4, 1.12, L.grey, { r: 0.18 });
  for (const s of [-1, 1]) {
    k.box(s * 0.36, -0.82, 0.56, 0.62, 0.62, 0.16, L.grey, { r: 0.05, rz: s * 0.5 });
    k.box(s * 0.24, -1.96, 0.56, 0.46, 0.34, 0.12, L.grey, { r: 0.04, rz: s * -0.5 });         // (its two points)
  }
  for (let i = 0; i < 3; i++) k.box(0, -1.14 - i * 0.28, 0.65, 0.11, 0.11, 0.06, L.trim, { r: 0.03 });
  // the white coat: the back, the open fronts with wide lapels, the shoulders, a standing collar
  k.box(0, -1.05, -0.24, 2.3, 2.1, 0.94, L.white, { r: 0.2, foot: 0.9 });
  for (const s of [-1, 1]) {
    k.box(s * 0.94, -1.05, 0.36, 0.46, 2.1, 0.8, L.white, { r: 0.12, rz: s * -0.05 });
    k.box(s * 0.68, -0.72, 0.68, 0.36, 1.0, 0.12, '#cfc6e4', { r: 0.05, rz: s * -0.34 });       // lapels
    k.box(s * 0.76, -1.24, 0.74, 0.06, 1.7, 0.06, L.trim, { r: 0.02, rz: s * -0.05 });
    k.box(s * 0.72, -0.08, -0.04, 0.96, 0.36, 1.1, L.white, { r: 0.15, rz: -s * 0.16 });
    k.box(s * 0.42, 0.08, -0.12, 0.16, 0.42, 0.86, L.white, { r: 0.06, rz: -s * 0.24 });
    k.spike([s * 1.02, 0.02, 0], [s, 0.55, -0.1], 0.6, 0.2, L.dark, { tip: L.trim, sides: 4 });   // a thorn on each shoulder
  }
  // the crimson bow at her throat with its gem
  for (const [dx, dy, len] of [[-1, 0.3, 0.52], [1, 0.3, 0.52], [-0.6, -1, 0.66], [0.6, -1, 0.66]]) k.spike([0, -0.26, 0.72], [dx, dy, 0.08], len, 0.16, L.trim, { tip: shade(L.trim, 0.45), sides: 4 });
  k.box(0, -0.26, 0.78, 0.22, 0.22, 0.14, '#ff6a7a', { r: 0.05, rz: Math.PI / 4 });
  k.box(0, -2.06, 0, 1.94, 0.26, 1.24, L.dark, { r: 0.08 }).box(0, -2.06, 0.64, 0.36, 0.28, 0.08, L.trim, { r: 0.04 });
  // the scythe's strap across her
  k.box(0, -1.0, 0.82, 0.13, 2.3, 0.05, L.dark, { r: 0.02, rz: -0.72 });
  return k.done();
}

function armPiece(L, s) {
  const k = new Sculpt(), x = -s * 0.24;
  k.box(x, -0.3, 0, 0.98, 0.84, 1.04, L.white, { r: 0.26 });
  // black gloves with crimson claws
  k.box(x, -1.84, 0.02, 0.72, 0.62, 0.78, L.dark, { r: 0.14 }).box(x, -1.62, 0.02, 0.86, 0.12, 0.92, L.trim, { r: 0.04 });
  for (let i = 0; i < 3; i++) k.spike([x + (i - 1) * 0.22, -2.06, 0.2], [0, -1, 0.35], 0.34, 0.1, L.dark, { tip: L.trim, sides: 4 });
  const g = k.done();
  g.add(painted(x, -0.98, 0, 1.0, 1.24, 1.06, cloth(L).coat, { flare: 1.2 }));
  return g;
}

function legPiece(L) {
  const k = new Sculpt();
  k.box(0, -0.12, 0, 1.0, 0.4, 1.08, '#221c30', { r: 0.14 });
  k.box(0, -1.78, 0.14, 1.04, 0.4, 1.42, L.dark, { r: 0.13 }).box(0, -2.0, 0.2, 1.08, 0.13, 1.44, L.trim, { r: 0.04 });
  k.box(0, -1.92, -0.44, 0.66, 0.3, 0.32, L.trim, { r: 0.05 });
  k.spike([0, -1.66, 0.76], [0, 0.35, 1], 0.36, 0.16, L.dark, { tip: L.trim, sides: 4 });
  const g = k.done();
  g.add(painted(0, -0.9, 0, 1.0, 1.52, 1.1, cloth(L).trousers, { flare: 1.06 }));
  return g;
}

// ---------------------------------------------------------------- the scythe
// Laid out as it hangs, seen from the front, round the middle of her back: the shaft from low on her right up
// past her left shoulder, the blade sweeping out from there and down.
const HEAD = [2.15, 2.35];
function scythe(L) {
  const k = new Sculpt(), ink = '#17121d', [hx, hy] = HEAD, lean = -0.68, len = 7.4;
  const along = (d) => [hx + Math.sin(lean) * d, hy - Math.cos(lean) * d];   // (a point down the shaft)
  const [mx, my] = along(len / 2);
  k.box(mx, my, 0, 0.2, len, 0.2, ink, { r: 0.07, rz: lean });
  for (let i = 0; i < 7; i++) { const [x, y] = along(0.9 + i * 0.86); k.box(x, y, 0, 0.29, 0.16, 0.29, i % 2 ? '#3a2f48' : L.trim, { r: 0.05, rz: lean }); }
  // the spear point at its foot
  const [fx, fy] = along(len - 0.1), down = [Math.sin(lean), -Math.cos(lean), 0];
  k.spike([fx, fy, 0], down, 0.95, 0.24, L.trim, { tip: '#ff8a8a', sides: 4 });
  for (const s of [-1, 1]) k.spike([fx, fy, 0], [down[0] + s * 0.9, down[1] + s * 0.7, 0], 0.5, 0.13, ink, { sides: 4 });
  // the head: a crimson heart in a crown of black thorns
  k.box(hx, hy, 0, 0.78, 0.78, 0.52, ink, { r: 0.12, rz: 0.3 }).box(hx, hy, 0, 0.44, 0.44, 0.66, '#ff3a50', { r: 0.08, rz: 0.78 });
  for (const [dx, dy, l, r] of [[-0.9, 0.9, 1.5, 0.27], [-0.35, 1, 1.75, 0.27], [0.3, 1, 1.35, 0.25], [-1, 0.2, 1.05, 0.24], [0.2, -1, 0.9, 0.22]]) k.spike([hx + dx * 0.2, hy + dy * 0.2, 0], [dx, dy, 0], l, r, ink, { tip: L.trim, sides: 4, bend: dy > 0.5 ? -0.25 : 0 });
  // the blade: a long crescent; its black back a little thicker than its glowing edge
  const crescent = (a, b, c, d, depth) => {
    const sh = new THREE.Shape();
    sh.moveTo(hx + 0.1, hy + a); sh.quadraticCurveTo(hx + 2.7, hy + b, hx + 3.35, hy - 4.1);
    sh.quadraticCurveTo(hx + c, hy + d, hx + 0.1, hy - 0.42 + (a < 0.4 ? 0 : 0.55));
    return new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -depth / 2);
  };
  k.put(crescent(0.62, 0.75, 2.2, 0.35, 0.26), ink);
  // thorns along its back
  for (const t of [0.22, 0.42, 0.6]) {
    const q = 1 - t, x = q * q * 0.1 + 2 * q * t * 2.7 + t * t * 3.35, y = q * q * 0.62 + 2 * q * t * 0.75 - t * t * 4.1;
    k.spike([hx + x - 0.08, hy + y - 0.08, 0], [0.5 + t * 0.7, 1 - t * 0.8, 0], 0.85 - t * 0.5, 0.2, ink, { tip: L.trim, sides: 4 });
  }
  const g = k.done();
  const edge = new THREE.Mesh(crescent(0.3, 0.3, 1.55, -0.2, 0.16), new THREE.MeshLambertMaterial({ color: '#f01830', emissive: '#c00818', emissiveIntensity: 0.55 }));
  edge.castShadow = true;
  g.add(edge);
  return g;
}

// [bone, x, y, z, what, group] (see piecesOf in AnimeBody.js; 'cape': it sways)
export function reaperPieces(L) {
  const out = [
    ['Neck1', 0, 4.08, 0, '', headPiece(L)],
    ['Spine2', 0, 4.08, 0, '', torsoPiece(L)],
    ['ArmL1', 1.705, 4.09, 0, '', armPiece(L, 1)],
    ['ArmR1', -1.705, 4.09, 0, '', armPiece(L, -1)],
    ['LegL1', 0.595, 2.04, 0, '', legPiece(L)],
    ['LegR1', -0.595, 2.04, 0, '', legPiece(L)],
  ];
  // the long tails of the coat, and a short flap over each hip
  for (const s of [-1, 1]) {
    const tail = new THREE.Group();
    tail.userData.pivotZ = -0.6;
    tail.add(painted(s * 0.6, -0.72, 0, 1.0, 1.72, 0.1, cloth(L).coat, { flare: 1.25, rz: s * 0.1 }));
    out.push(['Spine1', 0, 2.04, 0, 'cape', tail]);
    out.push(['Spine1', 0, 2.04, 0, '', painted(s * 1.1, -0.22, -0.06, 0.1, 0.8, 0.96, cloth(L).coat, { rz: s * 0.16 })]);
  }
  const g = new THREE.Group(), sc = scythe(L);
  sc.position.set(0, -1.3, -1.36);
  g.add(sc);
  out.push(['Spine2', 0, 4.08, 0, '', g]);
  return out;
}
