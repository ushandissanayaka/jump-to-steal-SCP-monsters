// The track's lucky blocks (like the reference video's): a cube in two colours, a thick frame of shining toy blocks
// round sunken sides in the other colour, each with a big raised question mark. All ten stages have the same block,
// each stage in its own two colours (STAGE_BLOCKS in gameData.js; a tier carries its stage's as `look`). One geometry for them all and
// one painted picture a stage, made once and shared. Origin: the bottom middle; 2.3 a side at scale 1.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture } from '../util/canvasText.js';

const S = 2.3, H = S / 2;
const QUESTION = ['.###.', '#...#', '....#', '..##.', '..#..', '.....', '..#..'];

// ---------------------------------------------------------------- the shine every lucky block shares
export const boxGlow = { value: 0 };
export function shining(material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGlow = boxGlow;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * uGlow;');
  };
  return material;
}

// ---------------------------------------------------------------- the picture
// one block of the frame (the left half); the question mark's colour, its shadow's and the sides' (the right half)
const CELL = { panel: [0, 0], mark: [0.5, 0], shadow: [2 / 3, 0], side: [5 / 6, 0] };
function picture(c) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 256;
  const g = cv.getContext('2d'), k = g.createLinearGradient(0, 0, 90, 256);
  c.slab.forEach((s, i) => k.addColorStop(i / (c.slab.length - 1), s));
  g.fillStyle = k; g.fillRect(0, 0, 256, 256);
  // its worn edges: light along the top and left, dark along the bottom and right; a soft glint
  const b = 26;
  g.fillStyle = `rgba(255,255,255,${c.shine ?? 0.4})`; g.fillRect(0, 0, 256, b); g.fillRect(0, 0, b, 256);
  g.globalAlpha = 0.5; g.fillStyle = c.shadow; g.fillRect(0, 256 - b, 256, b); g.fillRect(256 - b, 0, b, 256); g.globalAlpha = 1;
  // the raised square stud in its middle: its shadow, its lit edge, its top
  g.globalAlpha = 0.45; g.fillStyle = c.shadow; g.fillRect(84, 88, 100, 100); g.globalAlpha = 1;
  g.fillStyle = `rgba(255,255,255,${(c.shine ?? 0.4) + 0.15})`; g.fillRect(72, 72, 100, 100);
  g.fillStyle = c.slab[1]; g.fillRect(82, 82, 90, 90);
  g.fillStyle = c.mark; g.fillRect(256, 0, 86, 256);
  g.fillStyle = c.shadow; g.fillRect(342, 0, 85, 256);
  const side = g.createLinearGradient(0, 0, 0, 256);
  (c.panel || c.slab).forEach((s, i, a) => side.addColorStop(i / (a.length - 1), s));
  g.fillStyle = side; g.fillRect(427, 0, 85, 256);
  return canvasTexture(cv);
}

// ---------------------------------------------------------------- the shape
class Pieces {
  constructor() { this.list = []; }
  box(x, y, z, w, h, d, cell) {
    const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z), uv = g.getAttribute('uv');
    const [cx] = CELL[cell], flat = cell !== 'panel';
    for (let i = 0; i < uv.count; i++) uv.setXY(i, cx + (flat ? 0.08 : 0.004 + uv.getX(i) * 0.492), flat && cell !== 'side' ? 0.5 : 0.008 + uv.getY(i) * 0.984);
    this.list.push(g);
    return this;
  }
  done() { return mergeGeometries(this.list); }
}

// every face: put(u, v, out, w, h, depth, cell) lays a box on it, u right, v up from its middle
const FACES = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0]];
function onFace(k, [nx, ny, nz]) {
  return (u, v, out, w, h, depth, cell) => {
    const o = H + out;
    if (ny) return k.box(u, H + o * ny, -v, w, depth, h, cell);
    if (nz) return k.box(u * nz, H + v, o * nz, w, h, depth, cell);
    return k.box(o * nx, H + v, -u * nx, depth, h, w, cell);
  };
}

function question(put, p, out, depth) {
  const cols = 5, rows = QUESTION.length;
  QUESTION.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch !== '#') return;
    const u = (c - (cols - 1) / 2) * p, v = ((rows - 1) / 2 - r) * p;
    put(u + p * 0.32, v - p * 0.32, out, p, p, depth, 'shadow');
    put(u, v, out + 0.045, p, p, depth, 'mark');
  }));
}

function blockBox() {
  const k = new Pieces(), F = 0.4, E = H - F / 2, n = 3, L = (S - F * 2) / n;   // F: how thick the frame is
  k.box(0, H, 0, S - 0.2, S - 0.2, S - 0.2, 'side');
  // the frame: a block on every corner, three along every edge between them
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    for (const c of [-1, 1]) k.box(a * E, H + b * E, c * E, F + 0.08, F + 0.08, F + 0.08, 'panel');
    for (let i = 0; i < n; i++) {
      const at = (i - (n - 1) / 2) * L, l = L - 0.05;
      k.box(at, H + a * E, b * E, l, F, F, 'panel').box(a * E, H + at, b * E, F, l, F, 'panel').box(a * E, H + b * E, at, F, F, l, 'panel');
    }
  }
  for (const f of FACES) question(onFace(k, f), 0.19, -0.07, 0.12);
  return k.done();
}

let shape = null;
const looks = new Map();
// { geometry, material } of a tier's look (shared: never dispose them)
export function luckyLook({ look }) {
  if (!looks.has(look)) looks.set(look, { geometry: (shape ??= blockBox()), material: shining(new THREE.MeshLambertMaterial({ map: picture(look) })) });
  return looks.get(look);
}

// ---------------------------------------------------------------- the little question marks round them
// Three glowing question marks drift up round every block (like the video): all of a stage's in one draw.
const PER = 3;
export class QuestionMarks {
  // spots: the stage's box spots ({ x, y, z, egg, vanish, tier })
  constructor(scene, spots) {
    this.spots = spots;
    const n = spots.length * PER, geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 3).fill(-9999);
    this.col = new Float32Array(n * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const g = cv.getContext('2d');
    g.font = '900 54px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 10; g.lineJoin = 'round'; g.strokeStyle = '#6a4a10'; g.strokeText('?', 32, 34);
    g.fillStyle = '#ffffff'; g.fillText('?', 32, 34);
    this.points = new THREE.Points(geo, new THREE.PointsMaterial({ map: canvasTexture(cv), size: 4.6, vertexColors: true, transparent: true, depthWrite: false, alphaTest: 0.05 }));
    this.points.frustumCulled = false;
    this.scene = scene;
    this.color = new THREE.Color();
  }

  update(time, x, z) {
    const near = this.spots.some((s) => s.egg?.visible && Math.hypot(s.x - x, s.z - z) < 260);
    // (put in the scene only now: while the world is built, StartingPlace would lift and cull it as scenery)
    if (!this.points.parent) this.scene.add(this.points);
    this.points.visible = near;
    if (!near) return;
    this.spots.forEach((s, i) => {
      const on = s.egg && s.egg.visible && !s.vanish;
      this.color.set(s.tier?.look?.spark || '#ffe14a');
      for (let j = 0; j < PER; j++) {
        const k = (i * PER + j) * 3;
        if (!on) { this.pos[k + 1] = -9999; continue; }
        const t = (time * 0.22 + j / PER + i * 0.37) % 1, a = j * 2.1 + i + time * 0.5, r = 10.4 + Math.sin(t * Math.PI) * 1.4;
        this.pos[k] = s.x + Math.cos(a) * r;
        this.pos[k + 1] = s.y + 3 + t * 13;
        this.pos[k + 2] = s.z + Math.sin(a) * r;

        this.col[k] = this.color.r; this.col[k + 1] = this.color.g; this.col[k + 2] = this.color.b;
      }
    });
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }
}
