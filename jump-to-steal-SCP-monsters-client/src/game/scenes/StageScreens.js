// The screens over the track's stages (each stage's name, what it asks for, the day / snow / night clock)
// and the V.I.P panel on the track's wall.

import * as THREE from 'three';
import { flatten } from '../util/flatten.js';
import { canvasTexture, drawOutlinedText, FONT_TITLE, FONT_UI, RAINBOW } from '../util/canvasText.js';
import { CYCLE, CYCLE_LENGTH, stageInfo } from '../../shared/gameData.js';

const fx = (place) => (place.lobbyFx ??= []);
const pad2 = (n) => String(n).padStart(2, '0');
const clockText = (secs) => { const s = Math.max(0, Math.floor(secs)); return `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`; };
const shadeOf = (hex, k) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;
function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
}
function pill(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

// Each screen says the name of its stage, huge and in the stage's own colours. In its right corner a small clock: whether it
// is day, snow or night (five minutes each), and how long that still lasts.
const FRAME = '#8e4a5e', NAVY = '#17123a';
const NAME_W = 1536, NAME_H = 216, CLOCK = { x: 1246, y: 38, w: 260, h: 140 };   // (px on the picture)
const mixHex = (a, b, k) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;
export function stageLook(stage) {
  const info = stageInfo(stage), rainbow = info.color === 'rainbow', color = stage === 1 ? '#2fe6a4' : rainbow ? '#ff6ad5' : info.color;
  return { name: info.name.toUpperCase(), color, stroke: '#0d0830', fill: rainbow ? RAINBOW : { gradient: [[0, '#ffffff'], [0.42, mixHex(color, '#ffffff', 0.25)], [1, color]] } };
}
function nameTexture(stage) {
  const { name, color, stroke, fill } = stageLook(stage);
  return canvasTexture(canvas(NAME_W, NAME_H, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, w, 0);
    bg.addColorStop(0, mixHex(NAVY, color, 0.34)); bg.addColorStop(0.5, NAVY); bg.addColorStop(1, mixHex(NAVY, color, 0.22));
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    // light rays from behind the name, and toy-block studs
    g.save(); g.translate(w * 0.49, h / 2); g.fillStyle = color; g.globalAlpha = 0.13;
    for (let k = 0; k < 18; k++) { const a = (k * Math.PI) / 9; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * w, Math.sin(a) * w); g.lineTo(Math.cos(a + 0.17) * w, Math.sin(a + 0.17) * w); g.fill(); }
    g.restore();
    g.fillStyle = 'rgba(255,255,255,0.05)';
    for (let x = 27; x < w; x += 54) for (let y = 27; y < h; y += 54) g.fillRect(x - 11, y - 11, 22, 22);
    g.strokeStyle = color; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
    // the stage's number, on a plate of its colour
    pill(g, 34, 34, 232, 148, 26); g.fillStyle = color; g.fill(); g.strokeStyle = stroke; g.lineWidth = 9; g.stroke();
    const o = { font: FONT_UI, weight: 700, glow: false, stroke, fill: '#ffffff' };
    drawOutlinedText(g, 'STAGE', 150, 66, { ...o, size: 46, strokeWidth: 9 });
    drawOutlinedText(g, String(stage), 150, 132, { ...o, size: 96, strokeWidth: 13 });
    // its name
    let size = 178;
    const room = CLOCK.x - 266 - 90, mid = (266 + CLOCK.x) / 2;
    const wide = () => { g.font = `400 ${size}px ${FONT_TITLE}`; return g.measureText(name).width; };
    while (wide() > room && size > 60) size -= 4;
    drawOutlinedText(g, name, mid, h / 2 + 6, { font: FONT_TITLE, weight: 400, glow: false, size, fill, stroke, strokeWidth: 20 });
  }));
}
// the three times of the clock: its words, its colours (letters, edge, the plate top to bottom)
const TIMES = {
  day: { name: 'DAY TIME', color: '#ffe14a', edge: '#ffb81e', plate: ['#2f7fd8', '#123a86'] },
  snow: { name: 'SNOW TIME', color: '#c8f2ff', edge: '#8fe0ff', plate: ['#4a86b8', '#1a3a66'] },
  night: { name: 'NIGHT TIME', color: '#d9c2ff', edge: '#a07aff', plate: ['#2a1a62', '#0d0830'] },
};
// which of them it is t seconds into the cycle, and the whole seconds left of it (as DayNightSystem counts them)
function timeOf(t) {
  const snowEnd = CYCLE.day + CYCLE.snow;
  const [id, end] = t < CYCLE.day ? ['day', CYCLE.day] : t < snowEnd ? ['snow', snowEnd] : ['night', CYCLE_LENGTH];
  return { id, left: Math.max(1, Math.ceil(end - t)) };
}
// a sun, a snowflake or a moon round (x, y), r big
function timeIcon(g, id, x, y, r) {
  g.save(); g.translate(x, y); g.lineCap = 'round';
  const { color } = TIMES[id];
  const both = (path) => { for (const [col, w] of [['#0d0830', r * 0.62], [color, r * 0.24]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); path(); g.stroke(); } };
  const spokes = (n, draw) => { for (let i = 0; i < n; i++) { g.save(); g.rotate((i * Math.PI * 2) / n); draw(); g.restore(); } };
  if (id === 'day') {
    both(() => spokes(8, () => { g.moveTo(0, -r * 0.78); g.lineTo(0, -r); }));
    g.beginPath(); g.arc(0, 0, r * 0.55, 0, 7); g.fillStyle = color; g.fill();
  } else if (id === 'snow') {
    both(() => spokes(6, () => { g.moveTo(0, 0); g.lineTo(0, -r); g.moveTo(-r * 0.3, -r * 0.88); g.lineTo(0, -r * 0.58); g.lineTo(r * 0.3, -r * 0.88); }));
  } else {
    g.beginPath(); g.arc(0, 0, r * 0.95, 0.35, 4.36); g.quadraticCurveTo(-r * 0.12, r * 0.12, r * 0.95 * Math.cos(0.35), r * 0.95 * Math.sin(0.35)); g.closePath();
    g.strokeStyle = '#0d0830'; g.lineWidth = r * 0.36; g.lineJoin = 'round'; g.stroke(); g.fillStyle = color; g.fill();
  }
  g.restore();
}
// the clock: one small picture for every screen, drawn again each second
function clockTexture(place) {
  if (place.clockTex) return place.clockTex;
  const c = canvas(CLOCK.w, CLOCK.h, () => {}), tex = canvasTexture(c), g = c.getContext('2d');
  let shown = '';
  const draw = () => {
    const { id, left } = timeOf(place.clockTime?.() ?? 0), now = TIMES[id], t = clockText(left);
    if (id + t === shown) return;
    shown = id + t;
    g.clearRect(0, 0, CLOCK.w, CLOCK.h);
    pill(g, 5, 5, CLOCK.w - 10, CLOCK.h - 10, 24); const k = g.createLinearGradient(0, 0, 0, CLOCK.h); k.addColorStop(0, now.plate[0]); k.addColorStop(1, now.plate[1]);
    g.fillStyle = k; g.fill(); g.strokeStyle = now.edge; g.lineWidth = 6; g.stroke();
    const o = { font: FONT_UI, weight: 700, glow: false, stroke: '#0d0830' };
    timeIcon(g, id, 38, 37, 19);
    drawOutlinedText(g, now.name, 151, 38, { ...o, size: 32, strokeWidth: 6, fill: now.color });
    drawOutlinedText(g, t, CLOCK.w / 2, 90, { ...o, size: 76, strokeWidth: 9, fill: '#ffffff' });
    tex.needsUpdate = true;
  };
  draw();
  fx(place).push({ update: draw });
  return (place.clockTex = tex);
}
// the face of a screen, w x h: the name and the clock (fog would wash the colours out)
function nameFace(place, stage, w, h, map = nameTexture(stage)) {
  const face = new THREE.Group();
  const add = (tex, fw, fh, x, y, z, opts) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), new THREE.MeshBasicMaterial({ map: tex, fog: false, ...opts })); m.position.set(x, y, z); face.add(m); };
  add(map, w, h, 0, 0, 0);
  const kx = w / NAME_W, ky = h / NAME_H;
  add(clockTexture(place), CLOCK.w * kx, CLOCK.h * ky, (CLOCK.x + CLOCK.w / 2 - NAME_W / 2) * kx, (NAME_H / 2 - CLOCK.y - CLOCK.h / 2) * ky, w * 0.003, { transparent: true });
  return face;
}

// The screen over the start of a stage, W wide, round its middle: the stage's name, and under it a line about
// it. words: [[text, colour] ...] from left to right. Its face is on both sides (you come home under it too).
export function stageScreen(place, stage, words, W) {
  const w = W * 0.925, top = (w * 216) / 1536, low = (w * 120) / 1536, H = top + low + W * 0.055, D = W * 0.05;
  const group = new THREE.Group();
  const slab = (y, sw, sh, sd, color) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sd), new THREE.MeshLambertMaterial({ color })); m.position.y = y; group.add(m); return m; };
  slab(0, W, H, D, FRAME);
  slab(-H / 2, W * 1.023, W * 0.015, D * 1.23, shadeOf(FRAME, 0.8)); slab(H / 2, W * 1.023, W * 0.015, D * 1.23, shadeOf(FRAME, 1.15));
  for (const s of [-1, 1]) slab(H / 2 + W * 0.03, W * 0.068, W * 0.05, D * 0.86, FRAME).position.x = s * W * 0.29;
  flatten(group);
  const info = canvasTexture(canvas(1536, 120, (g) => {
    g.fillStyle = NAVY; g.fillRect(0, 0, 1536, 120);
    let size = 62;
    const gap = 44, wide = () => { g.font = `700 ${size}px ${FONT_UI}`; return words.reduce((a, [t]) => a + g.measureText(t).width, gap * (words.length - 1)); };
    while (wide() > 1440 && size > 30) size -= 2;
    let x = (1536 - wide()) / 2;
    for (const [t, fill] of words) {
      g.font = `700 ${size}px ${FONT_UI}`;
      const tw = g.measureText(t).width;
      drawOutlinedText(g, t, Array.isArray(fill) ? x + tw / 2 : x, 54, { font: FONT_UI, weight: 700, glow: false, align: Array.isArray(fill) ? 'center' : 'left', size, fill, stroke: '#0d0830', strokeWidth: 9 });
      x += tw + gap;
    }
  }));
  const map = nameTexture(stage), sides = { 1: [], [-1]: [] };   // (only the side you can see is drawn: see StartingPlace.cull)
  for (const s of [1, -1]) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(w, low), new THREE.MeshBasicMaterial({ map: info, fog: false }));
    for (const [m, y] of [[nameFace(place, stage, w, top, map), low / 2], [line, -top / 2]]) {
      m.position.set(0, y, s * (D / 2 + 0.05));
      if (s < 0) m.rotation.y = Math.PI;
      group.add(m);
      sides[s].push(m);
    }
  }
  Object.assign(group.userData, { height: H, sides });
  return group;
}

// VIP: a tan panel with big yellow letters on the track's wall
let vipTex = null;
export function vipPanel(p) {
  vipTex ??= canvasTexture(canvas(512, 420, (g, w, h) => {
    const k = g.createLinearGradient(0, 0, w, 0);
    k.addColorStop(0, 'rgba(196,120,40,0.72)'); k.addColorStop(1, 'rgba(214,140,56,0.72)');
    g.fillStyle = k; g.fillRect(0, 0, w, h);
    drawOutlinedText(g, 'VIP', w / 2, h / 2 + 8, { size: 220, skewX: -0.14, font: '"Montserrat", "Fredoka", sans-serif', weight: 900, fill: '#ffe61c', stroke: '#15111c', strokeWidth: 26, glow: false });
  }));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(26, 21), new THREE.MeshBasicMaterial({ map: vipTex, transparent: true, depthWrite: false }));
  p.add(m, 0, 13, 0);
}
