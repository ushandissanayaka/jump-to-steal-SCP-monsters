// The starting place, built from the reference video (Screen Recording 2026-12-31 051535). Standing on the
// starting point and looking at the track, from the right round to the left:
//
//   east wall     TOP LIKES (yellow), TOP PLAYTIME (blue), TOP CASH (green)
//   north wall    the SCP Machine, the Group Chest, the Like + Join board, the grinning yellow face
//   track mouth   VIP on the right wall, the limited SCP on its emblem, the green invite emblem, Upgrade Carry,
//                 Upgrade Jump, the likes board; the clock's great screen in the air over them
//   north wall    the Craft Machine
//   west wall     a rock in the corner, the SCP Market
//   on the grass  the broken path of tan bricks, brick flowers, green stalks; trees on top of the walls
//
// Every builder takes a Prop (see StartingPlace.js): local units, facing +z, k times as big in the world.
// What moves goes in place.lobbyFx ({ update(dt, time) }).
// (LuckyLobby.js holds the lobby before this one, with the shops the video does not show.)

import * as THREE from 'three';
import { canvasTexture, drawOutlinedText, FONT_UI } from '../util/canvasText.js';
import { solidNight } from '../util/solid.js';
import { glowTexture } from '../util/textures.js';
import { WORLD, CYCLE, CYCLE_LENGTH, formatNumber } from '../../shared/gameData.js';
import { FRIEND_BOOST } from '../../shared/worldCatalog.js';
import { ADMIN_EVENTS } from '../../shared/machineCatalog.js';
import { COMMUNITY_GIFT_SPEED, COMMUNITY_GIFT_CASH } from '../../shared/shopCatalog.js';
import { vipPanel } from './StageScreens.js';
import { solid, glass, fx, canvas, words, sheet, decal, block, eye, clockText, INK, WHITE } from './lobbyKit.js';

const TAU = Math.PI * 2;
const HUB_WALL_TOP = 78;   // (the grass on the hub's walls: see StartingPlace)
const name = (text, size, fill) => ({ text, size, fill, font: FONT_UI, weight: 700, stroke: '#0c0c10', strokeWidth: size * 0.15, glow: false });
// the same numbers every time, so everyone sees the same place
const dice = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const shade = (hex, k) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;
let glowTex = null;
const glowMap = () => (glowTex ??= glowTexture());

// ---------------------------------------------------------------- toy bricks

const PITCH = 1.45;   // one stud and its gap (the floor's, at k = 2)
const studBox = (w, h, d) => new THREE.BoxGeometry(w, h, d);
// A toy brick: a box with studs on its front ('f'), top ('t'), left ('l') and right ('r').
// x, z: the middle, y: the bottom. o.rx leans it about its middle.
function brick(s, x, y, z, w, h, d, color, faces = 'ft', o = {}) {
  const rx = o.rx || 0, cy = y + h / 2, c = Math.cos(rx), n = Math.sin(rx), col = o.stud || shade(color, 0.84), f = o.f || 'plastic';
  s.at(studBox(w, h, d), x, cy, z, color, { f, rx });
  const count = (l) => Math.max(1, Math.floor(l / PITCH + 0.2)), S = 0.74, T = 0.16;
  const put = (a, b, e, gw, gh, gd) => s.at(studBox(gw, gh, gd), x + a, cy + b * c - e * n, z + b * n + e * c, col, { f, rx });
  const grid = (l1, l2, each) => { const a = count(l1), b = count(l2); for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) each(((i + 0.5) / a - 0.5) * l1, ((j + 0.5) / b - 0.5) * l2); };
  if (faces.includes('f')) grid(w, h, (a, b) => put(a, b, d / 2 + T / 2, S, S, T));
  if (faces.includes('t')) grid(w, d, (a, b) => put(a, h / 2 + T / 2, b, S, T, S));
  for (const [k, side] of [['l', -1], ['r', 1]]) if (faces.includes(k)) grid(h, d, (a, b) => put(side * (w / 2 + T / 2), a, b, T, S, S));
  return s;
}

// a soft light lying on the grass or against a wall
function shine(p, w, h, color, x, y, z, { flat = false, opacity = 0.7 } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: glowMap(), color, transparent: true, opacity, depthWrite: false, blending: flat ? THREE.NormalBlending : THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  if (flat) m.geometry.rotateX(-Math.PI / 2);
  m.renderOrder = 2;
  return p.add(m, x, y, z);
}

// the box of light in front of a shop: bright at the grass, gone at its top
let riseTex = null;
function glowPad(p, w, d, color, z, h = 2.6) {
  riseTex ??= canvasTexture(canvas(8, 64, (g) => { const k = g.createLinearGradient(0, 0, 0, 64); k.addColorStop(0, 'rgba(255,255,255,0)'); k.addColorStop(1, 'rgba(255,255,255,0.95)'); g.fillStyle = k; g.fillRect(0, 0, 8, 64); }));
  const mat = new THREE.MeshBasicMaterial({ map: riseTex, color, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  const g = new THREE.Group();
  for (const [x, zz, ry, l] of [[0, d / 2, 0, w], [0, -d / 2, 0, w], [-w / 2, 0, Math.PI / 2, d], [w / 2, 0, Math.PI / 2, d]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), mat);
    m.position.set(x, h / 2, zz); m.rotation.y = ry; m.renderOrder = 3; g.add(m);
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.4, depthWrite: false }));
  floor.position.y = 0.09; floor.renderOrder = 2; g.add(floor);
  p.add(g, 0, 0, z);
  fx(p.place, (dt, t) => { mat.opacity = 0.8 + 0.2 * Math.sin(t * 2.6); });
}

// ---------------------------------------------------------------- the leaderboards (east wall)
const BOARDS = [
  { key: 'likes', title: 'TOP LIKES', icon: '👍', fmt: (n) => formatNumber(n), empty: 'No likes yet', frame: '#f0b80c', panel: '#e2d4fa', page: '#e3c481' },
  { key: 'play', title: 'TOP PLAYTIME', icon: '⏰', fmt: clockText, empty: 'No times yet', frame: '#4c9cec', panel: '#22d4fa', page: '#0fdcf2' },
  { key: 'cash', title: 'TOP CASH', icon: '💸', fmt: (n) => `$${formatNumber(n)}`, empty: 'No cash yet', frame: '#389a1c', panel: '#3a9c1c', page: '#2f7c1a' },
];
const HEAD = { family: '"Montserrat", "Fredoka", sans-serif' };
const italic = (g, text, x, y, size, fill = '#ffffff') => drawOutlinedText(g, text, x, y, { size, fill, stroke: '#0c0c10', strokeWidth: size * 0.13, glow: false, font: HEAD.family, weight: 900, align: 'center', skewX: -0.12 });

// setRows([{ name, value }]) (see Game.refreshLeaderboard)
class ScpBoard {
  constructor(p, spec) {
    Object.assign(this, spec);
    const { frame, panel } = spec, W = 13.4, H = 15.6;   // (the page)
    solid(p, (s) => {
      for (const x of [-1, 1]) brick(s, x * (W / 2 + 0.95), 1.3, 0, 1.9, H + 0.6, 2.2, frame, 'flr').at(studBox(2.7, 1.4, 3), x * (W / 2 + 1.1), 0.7, 0.1, frame, { f: 'plastic' });
      brick(s, 0, 0, 0, W, 1.4, 2.4, frame, 'f').at(studBox(W, H, 1), 0, 1.4 + H / 2, -0.4, shade(frame, 0.8), { f: 'plastic' });
      // the head: every step reaches further out
      brick(s, 0, H + 1.4, 0.1, W + 5.2, 1.5, 2.6, frame, 'flr'); brick(s, 0, H + 2.9, 0.2, W + 7.6, 1.5, 3, frame, 'flr'); brick(s, 0, H + 4.4, 0.3, W + 9.6, 3, 3.4, frame, 'flrt'); brick(s, 0, H + 7.4, 0.2, W + 7.4, 1.5, 3, frame, 'flrt');
      brick(s, 0, H + 3.1, 1.2, W + 2.6, 4.1, 2, panel, 'f');
    });
    const head = canvasTexture(canvas(1024, 240, (g) => italic(g, `${spec.icon}${spec.title}${spec.icon}`, 512, 124, spec.title.length > 9 ? 88 : 112)));
    sheet(p, W + 2.6, 3.75, head, 0, H + 5.15, 2.42, { transparent: true, depthWrite: false }).renderOrder = 3;
    p.label([{ ...name(`${spec.icon}${spec.title}${spec.icon}`, 80, '#ffffff'), font: HEAD.family, weight: 900 }], 2.7, H + 11.4);
    this.canvas = canvas(640, 744);
    this.texture = canvasTexture(this.canvas);
    sheet(p, W, H, this.texture, 0, 1.4 + H / 2, 0.16);
    p.solid(-W / 2 - 2.4, W / 2 + 2.4, -1.6, 1.8);
    this.setRows([]);
  }

  setRows(rows) {
    const key = rows.map((r) => `${r.name}|${this.fmt(r.value)}`).join();
    if (key === this.shown) return;   // (nothing new to draw)
    this.shown = key;
    this.onRows?.(rows);
    const g = this.canvas.getContext('2d'), w = this.canvas.width, h = this.canvas.height;
    g.fillStyle = this.page; g.fillRect(0, 0, w, h);
    for (let x = 32; x < w; x += 64) for (let y = 31; y < h; y += 62) { g.fillStyle = 'rgba(0,0,0,0.09)'; g.fillRect(x - 14, y - 12, 32, 32); g.fillStyle = 'rgba(255,255,255,0.13)'; g.fillRect(x - 17, y - 16, 31, 31); }
    if (!rows.length) words(g, this.empty, w / 2, h / 2, 50, '#ffffff');
    const RANK = ['#ffe02a', '#e8e4ff', '#e0402a'];
    rows.slice(0, 9).forEach((r, i) => {
      const y = 48 + i * 81;
      if (i % 2 === 0) { g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(10, y - 38, w - 20, 77); }
      words(g, `#${i + 1}`, 52, y, 42, RANK[i] || '#ffffff');
      const hue = [...r.name].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 360;   // a little face in a circle
      g.save(); g.beginPath(); g.arc(130, y, 32, 0, TAU); g.fillStyle = `hsl(${hue} 45% 22%)`; g.fill(); g.clip();
      g.fillStyle = `hsl(${hue} 65% 45%)`; g.fillRect(104, y + 16, 52, 30); g.fillStyle = '#ffd9b8'; g.fillRect(112, y - 14, 36, 32);
      g.fillStyle = `hsl(${(hue + 140) % 360} 45% 25%)`; g.fillRect(108, y - 22, 44, 14); g.fillStyle = INK; g.fillRect(120, y, 5, 8); g.fillRect(135, y, 5, 8); g.restore();
      const value = this.fmt(r.value), long = value.length > 7;
      words(g, r.name.slice(0, long ? 10 : 12), 174, y, long ? 34 : 38, '#ffffff', { align: 'left' });
      words(g, value, w - 32, y, long ? 31 : 38, '#ffffff', { align: 'right' });
    });
    this.texture.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- the north wall, right of the track

const LILAC = '#a878ba', PURPLE = '#33264c', RED = '#ff1c30';
// the SCP Machine: a tank with green slime running down into red light, and its terminal
function scpMachine(p) {
  solid(p, (s) => {
    // the dark foot, stepping forward in the middle
    brick(s, -5, 0, -0.6, 21, 2, 10, PURPLE, 'ft'); brick(s, -5, 0, 1.2, 15, 1.7, 9, PURPLE, 'ft'); brick(s, -5, 0, 2.4, 10, 1.4, 9, PURPLE, 'ft');
    // the pillars, the back, the sill
    for (const x of [-13, 3]) { brick(s, x, 2, -0.6, 4.4, 10.6, 8.4, LILAC, 'ftlr'); brick(s, x, 12.6, -1, 3, 0.7, 4, PURPLE, 't'); s.box(x, 13.3, -1, 2.4, 2.5, 3, RED, { f: 'glow', r: 0.2 }); }
    s.box(-5, 2, -4.2, 12, 11, 1.2, '#3a0a1c', { f: 'matte' });
    brick(s, -5, 1.7, 2.2, 12.4, 2.6, 6.6, LILAC, 'ft');
    s.box(-5, 1.95, 5.5, 5.2, 2.1, 0.35, PURPLE).box(-5, 2.25, 5.65, 4.5, 1.5, 0.35, RED, { f: 'glow' });
    s.box(-13, 5, 3.6, 2.2, 5.8, 0.35, PURPLE).box(-13, 5.3, 3.75, 1.6, 5.2, 0.35, RED, { f: 'glow' });
    // the tank's floor, its hood
    s.cyl(-5, 4.3, 0, 4.8, 0.7, PURPLE, { f: 'plastic', seg: 28 }).cyl(-5, 5, 0, 4.3, 0.25, RED, { f: 'glow', seg: 28 });
    brick(s, -5, 12, 0, 13.6, 1.8, 10, PURPLE, 'ftlr'); brick(s, -5, 13.8, -0.2, 12.4, 3.6, 8.6, PURPLE, 'ftlr');
    // the slime
    s.cyl(-5, 11.5, 0, 4.7, 0.6, '#1fd890', { f: 'glow', seg: 24 });
    for (const [x, z, l, r] of [[-7.6, 3.4, 4.2, 0.5], [-5.4, 4, 3.3, 0.62], [-6.5, 3.8, 1.4, 0.4], [-3.8, 3.9, 1.2, 0.36], [-2, 3, 2, 0.4]]) s.cyl(x, 11.7 - l, z, r, l, '#1fe094', { f: 'glow', r2: r * 0.8, seg: 10 }).ball(x, 11.7 - l, z, r * 1.25, '#1fe094', { f: 'glow', seg: 10 });
    // the terminal and the black pipe over to it
    brick(s, 11.4, 0.9, -1, 11.6, 11.4, 7, LILAC, 'ftlr'); s.box(11.4, 0, -1, 12.2, 1, 7.6, PURPLE);
    s.box(11.4, 1.7, 2.6, 9.4, 9.9, 0.8, PURPLE, { r: 0.2 }).box(11.4, 10.6, 3, 6.6, 0.8, 0.5, RED, { f: 'glow' });
    for (const x of [6.4, 16.4]) for (const y of [3, 7]) s.box(x, y, 2.9, 1.9, 3, 1.2, PURPLE, { r: 0.15 }).box(x, y + 0.45, 3.3, 1.2, 2.1, 1, RED, { f: 'glow', r: 0.1 });
    s.box(8.2, 13.9, -1.4, 8, 1.2, 1.6, '#17131f').box(12.6, 12.3, -1.4, 1.6, 2.8, 1.6, '#17131f').box(12.6, 12.3, -1.4, 2.4, 0.8, 2.4, PURPLE);
  });
  glass(p, new THREE.CylinderGeometry(4.6, 4.6, 7, 28, 1, true), -5, 8.4, 0);
  const least = Math.min(...ADMIN_EVENTS.map((e) => e.least));
  sheet(p, 7, 8.2, canvasTexture(canvas(448, 525, (g, w, h) => {
    g.fillStyle = '#0b0912'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(120,80,150,0.16)'; g.lineWidth = 3; for (let x = 37; x < w; x += 75) for (let y = 37; y < h; y += 75) g.strokeRect(x - 16, y - 16, 32, 32);
    const o = { stroke: '#000000', glow: false, font: FONT_UI, weight: 700 };
    drawOutlinedText(g, 'SCP TERMINAL', 22, 50, { ...o, size: 46, fill: '#ff2438', align: 'left' }); drawOutlinedText(g, 'SPAWN AN SCP EVENT', 24, 94, { ...o, size: 25, fill: '#ffffff', align: 'left' }); drawOutlinedText(g, 'SCP', w - 24, 142, { ...o, size: 34, fill: '#ff2438', align: 'right' });
    words(g, `Cost: from $${formatNumber(least)}`, w / 2, 342, 43, '#ffffff'); words(g, 'Spawn', w / 2, 438, 54, '#ffffff');
  })), 11.4, 6.2, 3.42);
  const lights = [shine(p, 58, 44, '#ff1020', -2, 13, -6.25, { opacity: 1 }), shine(p, 46, 26, '#e8641c', 0, 0.12, 8, { flat: true, opacity: 0.75 }), shine(p, 13, 9, '#ff1c40', -5, 7.6, 3.4, { opacity: 0.6 })];
  const full = lights.map((l) => l.material.opacity);
  fx(p.place, (dt, t) => { const k = 0.82 + 0.18 * Math.sin(t * 2.4); lights.forEach((l, i) => { l.material.opacity = full[i] * k; }); });
  p.solid(-15.6, 17.6, -5.6, 5.6);
  p.label([name('SCP Machine!', 90, '#22e4ff')], 3.4, 22, -1);
}

function groupChest(p) {
  const G = '#f09a10', R = '#6a0e12', B = '#5a3a86';
  const lid = [];
  solid(p, (s) => {
    s.box(0, 0, 0, 14.6, 0.7, 9.6, B);
    brick(s, 0, 0.7, 0, 12.6, 5.6, 7.8, R, 'flr'); brick(s, 0, 0.7, 0.1, 13.6, 1.4, 8.6, G, 'flr'); brick(s, 0, 5.2, 0.1, 13.6, 1.4, 8.6, G, 'flr');
    for (const x of [-6, 0, 6]) brick(s, x, 0.7, 0.2, x ? 2 : 3, 5.9, 8.8, G, 'flr');
  });
  const top = solid(p, (s) => {
    brick(s, 0, 0, 3.9, 12.6, 3, 7.8, R, 'ftlr'); brick(s, 0, 3, 3.7, 12, 1.2, 5.6, R, 'ft');
    for (const x of [-6, 0, 6]) { brick(s, x, 0, 4, x ? 2 : 3, 3.4, 8.8, G, 'ftlr'); brick(s, x, 3, 3.8, x ? 2 : 3, 1.7, 6.6, G, 'ft'); }
    brick(s, 0, 0, 4.1, 13.6, 1.1, 8.8, G, 'flr');
    s.box(0, -1.9, 8.6, 2.4, 3, 0.5, INK, { r: 0.1 }).box(0, -0.6, 8.8, 0.9, 1, 0.5, G, { f: 'glow', r: 0.1 }).box(0, -1.5, 8.8, 0.45, 1, 0.5, G, { f: 'glow', r: 0.05 });
  }, 0, 6.6, -3.9);
  lid.push(top);
  // (the lid rattles now and then: something wants out)
  fx(p.place, (dt, t) => { const k = t % 5; top.rotation.x = k < 0.9 ? -Math.abs(Math.sin(k * 14)) * 0.13 * (1 - k / 0.9) : 0; });
  shine(p, 22, 16, '#ffb01c', 0, 0.12, 3, { flat: true, opacity: 0.3 });
  p.solid(-7.2, 7.2, -4.8, 4.8);
  p.label([name('Group Chest', 90, '#ffb224'), name('Free Rewards!', 50, '#ffffff')], 4, 15.4);
}

function likeBoard(p) {
  const W = 20, H = 15, Y = 2.6;
  solid(p, (s) => { s.box(0, Y - 0.7, -0.5, W + 1.4, H + 1.4, 0.9, '#a86a52', { r: 0.1 }); s.box(0, Y, -0.1, W, H, 0.6, '#f0980e', { r: 0.05 }); });
  sheet(p, W, H, canvasTexture(canvas(1000, 750, (g, w, h) => {
    g.fillStyle = '#f0980e'; g.fillRect(0, 0, w, h);
    for (let x = 36; x < w; x += 72) for (let y = 37; y < h; y += 75) { g.fillStyle = 'rgba(120,60,0,0.3)'; g.fillRect(x - 14, y - 12, 35, 35); g.fillStyle = '#f7a624'; g.fillRect(x - 17, y - 16, 34, 34); }
    const t = (text, x, y, size, fill) => drawOutlinedText(g, text, x, y, { ...name(text, size, fill), align: 'center' });
    t('Like the game +', w / 2, 130, 106, '#ffffff'); t('Join group for', w / 2, 266, 106, '#ffffff');
    t(`+${COMMUNITY_GIFT_SPEED.toLocaleString('en-US')} Speed`, w * 0.265, 406, 66, '#2cf02c'); t(`+${COMMUNITY_GIFT_CASH.toLocaleString('en-US')} Cash`, w * 0.745, 406, 66, '#fff04a');
    g.fillStyle = '#ffffff'; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.rect(w / 2 - 175, 508, 350, 128); g.fill(); g.stroke();
    t('Claim', w / 2, 574, 76, '#ffffff');
  })), 0, Y + H / 2, 0.24);
  p.solid(-W / 2 - 0.7, W / 2 + 0.7, -1.4, 0.8);
}

// the great yellow face, all teeth
function grin(p) {
  const tex = canvasTexture(canvas(2048, 1024, (g, w, h) => {
    const r = dice(77);
    g.fillStyle = '#f4dc14'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? 'rgba(196,164,0,0.07)' : 'rgba(255,246,110,0.09)'; g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 90, 10 + r() * 46, r() * 3, 0, TAU); g.fill(); }
    g.translate(w * 0.25, h * 0.5);   // (the middle of the side that faces +z)
    for (const x of [-1, 1]) {
      const k = g.createRadialGradient(x * 70, -110, 10, x * 70, -110, 78); k.addColorStop(0, 'rgba(120,30,0,0.85)'); k.addColorStop(1, 'rgba(160,60,0,0)');
      g.fillStyle = k; g.fillRect(x * 70 - 80, -200, 160, 180); g.fillStyle = '#0c0608'; g.beginPath(); g.ellipse(x * 68, -116, 24, 52, 0, 0, TAU); g.fill();
    }
    const mouth = () => { g.beginPath(); g.moveTo(-236, -66); g.quadraticCurveTo(-150, 22, 0, 24); g.quadraticCurveTo(150, 22, 236, -66); g.quadraticCurveTo(196, 196, 0, 204); g.quadraticCurveTo(-196, 196, -236, -66); g.closePath(); };
    mouth(); g.fillStyle = '#0c0608'; g.fill(); g.strokeStyle = '#0c0608'; g.lineWidth = 16; g.lineJoin = 'round'; g.stroke();
    g.save(); mouth(); g.clip();
    for (let row = 0; row < 2; row++) for (let i = -6; i <= 6; i++) {   // the teeth follow the bend of the lips
      const x = i * 32, bend = (x / 200) ** 2, y = (row ? 112 : 42) - bend * (row ? 74 : 52);
      g.fillStyle = i % 2 ? '#f2ecff' : '#ffffff'; g.beginPath(); g.roundRect(x - 14, y, 28, 62 - bend * 16, 10); g.fill();
    }
    g.restore();
    g.lineWidth = 9; for (const x of [-1, 1]) { g.beginPath(); g.moveTo(x * 252, -92); g.quadraticCurveTo(x * 246, -40, x * 204, 0); g.stroke(); }
  }));
  const ball = p.add(new THREE.Mesh(new THREE.SphereGeometry(6, 40, 26), new THREE.MeshLambertMaterial({ map: tex })), 0, 8.6, 0);
  ball.castShadow = true;
  const y0 = ball.position.y, r0 = ball.rotation.y;
  fx(p.place, (dt, t) => { ball.position.y = y0 + Math.sin(t * 1.5) * 0.35 * p.k; ball.rotation.y = r0 + Math.sin(t * 0.6) * 0.32; ball.rotation.z = Math.sin(t * 1.1) * 0.05; });
}

// ---------------------------------------------------------------- the track's mouth

// the emblem on the grass: a broken outer line with three feet, a ring, three arrows pointing in
function emblem(p, size, color, opacity = 1) {
  const tex = canvasTexture(canvas(512, 512, (g) => {
    g.translate(256, 256); g.strokeStyle = g.fillStyle = color; g.lineJoin = 'miter';
    g.lineWidth = 34; g.beginPath(); g.arc(0, 0, 138, 0, TAU); g.stroke();
    const at = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
    g.lineWidth = 13; g.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i * TAU) / 3 + Math.PI / 3, w = 0.27;   // (a foot stands between two arrows' tails)
      const from = a - TAU / 3 + w, to = a - w;
      for (let k = 0; k <= 16; k++) { const q = at(206, from + ((to - from) * k) / 16); if (!i && !k) g.moveTo(...q); else g.lineTo(...q); }
      g.lineTo(...at(244, a - w * 0.72)); g.lineTo(...at(244, a + w * 0.72));
    }
    g.closePath(); g.stroke();
    for (let i = 0; i < 3; i++) { g.save(); g.rotate((i * TAU) / 3 + Math.PI / 3); g.fillRect(-12, -186, 24, 112); g.beginPath(); g.moveTo(-42, -92); g.lineTo(42, -92); g.lineTo(0, -22); g.closePath(); g.fill(); g.restore(); }
  }));
  const m = decal(p, size, size, tex, 0, 0.12, 0);
  m.material.opacity = opacity;
  return m;
}

// the limited SCP: thin as a rake, arms down to its knees, a smile full of teeth
function limitedScp(p) {
  emblem(p, 17, '#16181a', 0.88);
  const F = '#8c5148', D = '#663832', o = { f: 'matte', seg: 12 };
  const body = solid(p, (s) => {
    for (const x of [-1, 1]) {
      s.pipe([[x * 0.75, 6.6, 0], [x * 0.95, 3.9, 0.25], [x * 0.85, 2, 0], [x * 0.9, 0.3, 0]], 0.33, F, { ...o, steps: 18 }).ball(x * 0.93, 3.7, 0.2, 0.42, D, o).box(x * 0.92, 0, 0.45, 0.7, 0.35, 1.7, D, { f: 'matte', r: 0.15 });
      s.pipe([[x * 1.25, 10.6, 0], [x * 2, 8.8, 0], [x * 2.5, 7, 0.25], [x * 3.1, 5, 0.5]], 0.24, F, { ...o, steps: 18 }).ball(x * 1.3, 10.5, 0, 0.5, F, o).ball(x * 2.45, 7.1, 0.2, 0.3, D, o).ball(x * 3.15, 4.8, 0.5, 0.33, F, o);
      for (const k of [-1, 0, 1]) s.rod([x * 3.15 + k * 0.16, 4.7, 0.5 + k * 0.12], [x * 3.4 + k * 0.32, 3.3, 0.75 + k * 0.2], 0.075, D, { f: 'matte', seg: 6, r2: 0.04 });
    }
    s.ball(0, 6.8, 0, 1.05, F, { ...o, sy: 0.8, sz: 0.72 }).lathe(0, 6.8, 0, [[0.9, 0], [0.68, 1.1], [0.95, 2.2], [1.3, 3.2], [1.2, 3.9], [0.5, 4.3], [0.36, 4.5]], F, { f: 'matte', seg: 18, sz: 0.68 });
    for (let i = 0; i < 4; i++) for (const x of [-1, 1]) s.rod([x * 0.12, 8.9 + i * 0.42, 0.74 + i * 0.05], [x * 0.95, 8.7 + i * 0.44, 0.5], 0.07, D, { f: 'matte', seg: 6 });   // ribs
    s.cyl(0, 11, 0, 0.36, 1.3, F, o);
  });
  const head = solid(p, (s) => {
    s.ball(0, 1.05, 0, 0.95, F, { ...o, sy: 1.22, sz: 0.95 }).ball(0, 0.35, 0.22, 0.7, F, { ...o, sy: 0.9 });
    for (const x of [-1, 1]) s.ball(x * 0.38, 1.25, 0.72, 0.3, '#0a0608', { ...o, sy: 1.15, sz: 0.5 }).ball(x * 0.38, 1.25, 0.9, 0.05, '#ffffff', { f: 'glow', seg: 6 });
    s.ball(0, 0.32, 0.78, 0.5, '#0a0608', { ...o, sy: 0.62, sz: 0.4 });
    for (let i = -2; i <= 2; i++) for (const y of [0.34, 0.1]) s.box(i * 0.16, y, 0.93 - Math.abs(i) * 0.05, 0.14, 0.2, 0.08, '#f4ecdc', { f: 'plastic', r: 0.02 });
  }, 0, 12.1, 0.1);
  fx(p.place, (dt, t) => { body.rotation.z = Math.sin(t * 0.9) * 0.02; head.rotation.z = Math.sin(t * 0.7) * 0.16; head.rotation.y = p.ry + Math.sin(t * 0.45) * 0.6; });
  p.round(1.8);
  p.label([name('Verity', 84, '#a93cff'), name('Limited SCP', 74, '#e4e4ea')], 3.6, 17);
}

function inviteSpot(p) {
  const m = emblem(p, 15, '#1cff3a');
  shine(p, 20, 20, '#1cff3a', 0, 0.1, 0, { flat: true, opacity: 0.35 });
  fx(p.place, (dt, t) => { m.rotation.y = t * 0.35; m.material.opacity = 0.8 + 0.2 * Math.sin(t * 3); });
  p.label([name(`Invite for ${FRIEND_BOOST.invite}%`, 76, '#3cff3c'), name('Cash Boost!', 76, '#3cff3c')], 3.4, 7.4);
}

// A market stall of red bricks on purple feet under a striped roof, a box of light before it.
// spec: { stripe, pad: the light, title: the label's lines }
const POST = '#a63a38', FOOT = '#4a4190';
function stall(p, { stripe, pad, title }, keeper) {
  const W = 15, D = 8, X = W / 2 - 0.9, Z = D / 2 - 0.9;
  solid(p, (s) => {
    for (const x of [-X, X]) for (const z of [-Z, Z]) { s.box(x, 0, z, 2, 2.8, 2, FOOT, { f: 'plastic', r: 0.1 }); brick(s, x, 2.8, z, 1.8, 9, 1.8, POST, 'flr'); }
    brick(s, 0, 5, Z + 0.3, W + 0.8, 1.4, 1.6, POST, 'ft'); brick(s, 0, 5, -Z, W, 1.4, 1, POST, 'ft'); brick(s, 0, 1.6, -Z, W - 2, 1.4, 0.8, POST, 'f'); brick(s, 0, 1.6, Z - 0.3, W - 2, 1.2, 0.8, POST, 'f');
    for (const x of [-X, X]) s.box(x, 5, 0, 1.2, 1.4, D - 2, POST, { f: 'plastic', r: 0.05 });
    // the roof: five stripes, each with a lip hanging over the front (and a shorter one behind)
    for (let i = 0; i < 5; i++) {
      const c = i % 2 ? '#d4ccec' : stripe, w = (W + 2.6) / 5, x = (i - 2) * w;
      brick(s, x, 13, 2.7, w - 0.05, 0.9, 6.2, c, 't', { rx: 0.3 }); brick(s, x, 13.9, -2.1, w - 0.05, 0.9, 4.4, c, 't'); brick(s, x, 10.9, 5.5, w - 0.05, 1.7, 0.8, c, 'f'); brick(s, x, 12.6, -4.4, w - 0.05, 2.1, 0.8, c, 't');
    }
  });
  const who = solid(p, keeper, 0, 0, -0.4), y0 = who.position.y;
  fx(p.place, (dt, t) => { who.position.y = y0 + Math.sin(t * 2.2) * 0.12 * p.k; who.rotation.y = p.ry + Math.sin(t * 0.8) * 0.22; });
  glowPad(p, W, 5.4, pad, D / 2 + 2.4);
  p.solid(-W / 2, W / 2, -D / 2, D / 2 + 0.6);
  p.label(title, title.length > 1 ? 4.6 : 2.9, title.length > 1 ? 19.6 : 18.4);
}
// a spring standing up: r wide, h high
const spring = (s, x, y, z, r, h, color, turns = 4.5, w = 0.2) => s.pipe(Array.from({ length: Math.round(turns * 12) + 1 }, (_, i) => { const a = (i / 12) * TAU; return [x + Math.cos(a) * r, y + (i / (turns * 12)) * h, z + Math.sin(a) * r]; }), w, color, { f: 'plastic', seg: 8 });
// the Gear Shop's goods: a coil of every colour on the counter, and a big one over each corner of the roof
function coils(p) {
  solid(p, (s) => {
    [['#b8693a', -5.2], ['#1ab48a', -3.4], ['#2a5aff', 3.4], ['#d8324a', 5.2]].forEach(([c, x]) => spring(s, x, 6.5, 4.1, 0.62, 2, c));
    for (const x of [-5.6, 5.6]) spring(s, x, 14.6, 1.6, 1.3, 4.6, x < 0 ? '#c44aff' : '#ff4ab4', 4.5, 0.4);
  });
}
const KEEPERS = {
  // a robot on a spring
  spring(s) {
    const M = '#8a94a6', D = '#4a5264';
    s.box(0, 0, 0, 3.2, 0.7, 2.6, D, { f: 'plastic', r: 0.2 }); spring(s, 0, 0.7, 0, 1, 3.4, '#c44aff', 4, 0.26);
    block(s, 0, 4.1, 0, 3.6, 3.4, 2.2, M); block(s, 0, 5, 1.1, 1.8, 1.4, 0.3, '#ffd23a');
    for (const x of [-1, 1]) { block(s, x * 2.5, 5, 0.2, 1.1, 2.4, 1.3, D); block(s, x * 2.5, 4.4, 1.1, 1.2, 1.1, 2.2, M); s.ball(x * 0.65, 9.2, 1.25, 0.42, '#5affff', { f: 'glow', seg: 10 }); }
    block(s, 0, 7.8, 0, 3, 2.6, 2.4, '#a8b2c4'); block(s, 0, 8.05, 1.2, 1.7, 0.4, 0.2, INK); spring(s, 0, 10.4, 0, 0.3, 1.3, '#c44aff', 3, 0.12); s.ball(0, 12, 0, 0.42, '#ff4ab4', { f: 'glow', seg: 10 });
  },
  // a strong man in a blue vest and dark glasses
  strong(s) {
    const SKIN = '#e8b84a', V = '#2f8fd8', P = '#3c4a34';
    for (const x of [-1, 1]) { block(s, x * 1, 0, 0, 1.6, 3.8, 1.7, P); block(s, x * 1, 0, 0.3, 1.8, 0.8, 2.4, '#b8d04a'); block(s, x * 2.7, 5.6, 0, 1.6, 2.6, 1.8, SKIN); block(s, x * 2.5, 5, 1.3, 1.5, 1.3, 2.4, SKIN); }
    block(s, 0, 3.8, 0, 3.8, 4.4, 2.2, V); block(s, 0, 6.6, 1.05, 2, 1.6, 0.3, SKIN); block(s, 0, 8.2, 0, 2.6, 2.4, 2.4, SKIN); block(s, 0, 9.2, 1.15, 2.5, 0.7, 0.4, INK); block(s, 0, 8.6, 1.25, 0.9, 0.35, 0.3, '#8a5a1c'); block(s, 0, 10.4, 0, 2.8, 0.7, 2.6, V);
  },
  // nothing but a black shadow with two white eyes
  shadow(s) {
    const K = '#07070a', o = { f: 'matte', seg: 10 };
    for (const x of [-1, 1]) s.pipe([[x * 0.5, 4.9, 0], [x * 0.95, 2.6, 0.3], [x * 0.75, 0.2, 0]], 0.36, K, o).pipe([[x * 0.9, 8, 0], [x * 1.9, 6.4, 0.2], [x * 1.5, 4.7, 0.9]], 0.3, K, o).ball(x * 0.34, 10, 0.86, 0.15, '#ffffff', { f: 'glow', seg: 8 });
    s.lathe(0, 4.7, 0, [[0.7, 0], [0.62, 1.2], [1.1, 3], [0.9, 3.8], [0.3, 4.2]], K, o).ball(0, 9.9, 0, 1.02, K, { ...o, sy: 1.15 });
  },
  // a black gown under a white star of a head with a single eye
  star(s) {
    const K = '#101014', o = { f: 'matte', seg: 14 }, pts = Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * TAU + Math.PI / 2, r = i % 2 ? 0.85 : 2.1 + (i % 4 ? 0.35 : 0); return [Math.cos(a) * r, Math.sin(a) * r]; });
    s.lathe(0, 0.9, 0, [[1.9, 0], [1.5, 2.4], [1.15, 5], [1.3, 6.4], [0.5, 7.2]], K, o);
    for (const x of [-1, 1]) s.pipe([[x * 1.1, 7.2, 0], [x * 2, 5.8, 0.4], [x * 2.2, 4.4, 1]], 0.42, K, o).ball(x * 2.25, 4.1, 1.1, 0.4, '#e8e2f4', { ...o, seg: 8 }).box(x * 0.8, 0, 0.6, 0.9, 0.9, 1.5, INK, { f: 'matte' });
    s.plate(pts, 0.7, 0, 9.4, -0.1, '#f4eef4', { f: 'plastic', bevel: 0.15 }).ball(0, 9.4, 0.62, 0.62, '#ffffff', { f: 'plastic', seg: 12, sz: 0.5 }).ball(0, 9.4, 0.88, 0.28, '#6a2ca8', { f: 'glow', seg: 10, sz: 0.5 });
  },
};

// the likes board: how many likes the bases have got, and the next goal
function goalBoard(p) {
  const W = 21, H = 12.6, L = '#8f80b8';
  solid(p, (s) => {
    brick(s, 0, 0, 0, W, 2, 2, L, 'ft'); brick(s, 0, H - 2, 0, W + 1.4, 2, 2.2, L, 'ftlr');
    for (const x of [-1, 1]) { brick(s, x * (W / 2 - 1), 2, 0, 2, H - 4, 2, L, 'flr'); for (const y of [2.4, H - 2.9]) s.rod([x * (W / 2 - 0.2), y, 0.3], [x * (W / 2 + 1.7), y, 0.3], 0.85, '#ffc81c', { f: 'plastic', seg: 14 }); }
    s.box(0, 2, -0.3, W - 3, H - 4, 1, '#cfc6e6', { f: 'plastic', r: 0.05 });
  });
  const c = canvas(960, 456), tex = canvasTexture(c), g = c.getContext('2d');
  sheet(p, W - 4, H - 4.05, tex, 0, H / 2, 0.24);
  const draw = (likes) => {
    const goal = [10, 50, 100, 250, 500, 1000, 2500, 5000, 10_000].find((n) => n > likes) || Math.ceil((likes + 1) / 10_000) * 10_000, t = (text, y, size, fill) => drawOutlinedText(g, text, 480, y, name(text, size, fill));
    g.fillStyle = '#cfc6e6'; g.fillRect(0, 0, 960, 456);
    for (let x = 40; x < 960; x += 80) for (let y = 38; y < 456; y += 76) { g.fillStyle = 'rgba(70,50,120,0.15)'; g.fillRect(x - 16, y - 13, 38, 38); g.fillStyle = '#d6cdec'; g.fillRect(x - 19, y - 17, 37, 37); }
    t('👍 Like the BASES!', 92, 92, '#ffe11c'); t('Reach the next GOAL together', 192, 54, '#ff9a1c');
    g.beginPath(); g.roundRect(90, 262, 780, 138, 66); g.fillStyle = '#33441a'; g.fill(); g.save(); g.clip(); const k = g.createLinearGradient(0, 262, 0, 400); k.addColorStop(0, '#a6d42a'); k.addColorStop(1, '#5c9c10'); g.fillStyle = k; g.fillRect(90, 262, Math.max(60, 780 * Math.min(1, likes / goal)), 138); g.restore();
    g.strokeStyle = INK; g.lineWidth = 16; g.stroke();
    t(`${likes.toLocaleString('en-US')}/${goal.toLocaleString('en-US')}`, 334, 68, '#ffffff');
    tex.needsUpdate = true;
  };
  draw(0);
  p.solid(-W / 2 - 0.6, W / 2 + 0.6, -1.1, 1.3);
  return (rows) => draw(Math.floor(rows.reduce((a, r) => a + r.value, 0)));
}

// The great screen in the air over the track's mouth: how long until the night comes, or the fresh blocks.
function skyClock(p) {
  const W = 150, H = 26, F = '#8e4a5e';
  const box = p.add(new THREE.Group());
  solid({ add: (m) => box.add(m) }, (s) => {
    s.box(0, -H / 2, 0, W, H, 7, F, { f: 'plastic', r: 0.4 }).box(0, -H / 2 - 1.6, 0, W + 5, 3, 9, shade(F, 0.85), { f: 'plastic', r: 0.4 }).box(0, H / 2 - 1.4, 0, W + 5, 3, 9, shade(F, 1.12), { f: 'plastic', r: 0.4 });
    for (const x of [-44, 44]) s.box(x, H / 2 + 1.4, 0, 11, 7, 6, F, { f: 'plastic', r: 0.4 });
  });
  const c = canvas(1536, 224), tex = canvasTexture(c), g = c.getContext('2d');
  for (const z of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(W - 8, H - 5), new THREE.MeshBasicMaterial({ map: tex, fog: false })); m.position.z = z * 3.6; if (z < 0) m.rotation.y = Math.PI; box.add(m); }
  box.position.y = 112;
  let shown = '';
  const draw = () => {
    const t = p.place.clockTime?.() ?? 0, dusk = CYCLE.day + CYCLE.snow, night = t >= dusk, left = clockText(Math.ceil((night ? CYCLE_LENGTH : dusk) - t)).slice(3);
    if (left === shown) return;
    shown = left;
    g.fillStyle = '#17123a'; g.fillRect(0, 0, 1536, 224);
    g.fillStyle = 'rgba(110,90,220,0.1)'; for (let x = 32; x < 1536; x += 64) for (let y = 28; y < 224; y += 56) g.fillRect(x - 15, y - 15, 30, 30);
    const o = { font: FONT_UI, weight: 700, glow: false, align: 'left', skewX: -0.1 };
    drawOutlinedText(g, left, 44, 114, { ...o, size: 168, fill: '#17123a', stroke: '#5a4cff', strokeWidth: 9 });
    drawOutlinedText(g, night ? 'until NEW Lucky Blocks!' : 'until NIGHTMARE Night!', 500, 118, { ...o, size: 90, fill: '#4a3cff', stroke: '#0a0630', strokeWidth: 12 });
    tex.needsUpdate = true;
  };
  draw();
  fx(p.place, draw);
}

// ---------------------------------------------------------------- the west side

function craftMachine(p) {
  const C = '#4b4470', L = '#736c94', K = '#15131f';
  solid(p, (s) => {
    // two side walls, the back, the grille leaning over the black mouth
    for (const x of [-1, 1]) { brick(s, x * 6.6, 0, 0, 2.2, 11.6, 10.4, C, 'flr'); s.box(x * 5.2, 5.4, 4.7, 0.5, 6, 0.6, '#e6e0ff', { f: 'glow', r: 0.1 }); }
    s.box(0, 0, -1, 11.2, 11.6, 8, K, { f: 'matte', r: 0.05 }); brick(s, 0, 0, 3.6, 11.2, 1.3, 2.4, C, 'ft');
    s.box(0, 4.6, 3.1, 11, 7, 0.6, '#3a3456');
    for (let i = 0; i < 5; i++) s.box(-4.4 + i * 2.2, 4.4, 3.7, 1.25, 7.2, 1.1, C, { f: 'plastic', r: 0.1 });
    // the top steps in; the lamps, the great yellow light
    brick(s, 0, 11.6, 0, 15.8, 1.5, 10.8, L, 'ftlr'); brick(s, 0, 13.1, -1.2, 13, 1.3, 7.4, C, 'ftlr');
    for (const [x, c] of [[-4.6, '#22f03a'], [-1.8, '#5cf0ff'], [1, '#ff2430']]) s.cyl(x, 13.1, 3.6, 0.95, 0.3, K, { f: 'plastic' }).cyl(x, 13.3, 3.6, 0.72, 1, c, { f: 'glow' }).ball(x, 14.3, 3.6, 0.72, c, { f: 'glow', seg: 12 });
    s.cyl(3.6, 14.4, -1.4, 2, 0.6, K, { f: 'plastic' }).cyl(3.6, 15, -1.4, 1.6, 4.4, '#ffc414', { f: 'glow', seg: 20 }).ball(3.6, 19.4, -1.4, 1.6, '#ffc414', { f: 'glow' });
    // the switch box on its left side
    s.box(-9, 1, 1, 2.6, 8.2, 5, K, { r: 0.2 }).box(-9.2, 0, 1, 3.4, 1.2, 6, C).box(-9, 9.2, 1, 1.4, 1.2, 3.4, K).cyl(-9, 10.2, 0, 0.35, 2.8, K, { r2: 0.2 }).cyl(-9, 10.2, 2, 0.35, 2, K, { r2: 0.2 });
    ['#ff2430', '#22a4ff', '#22f03a', '#ff2430', '#22a4ff'].forEach((c, i) => s.box(-9, 2 + i * 1.35, 3.5, 1.9, 0.7, 0.3, c, { f: 'glow' }));
  });
  glowPad(p, 15.4, 6, '#ffb41c', 7.6);
  p.solid(-10.6, 7.8, -5.4, 5);
  p.label([name('Craft Machine', 90, '#fff08a'), name('4 heroes = 1 block', 56, '#ffffff')], 5, 25.4);
}

function rock(p) {
  const geo = new THREE.DodecahedronGeometry(5, 0), m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: '#5d529c', flatShading: true }));
  m.scale.set(1.25, 0.7, 1); m.rotation.set(0.2, 0.5, 0.08); m.castShadow = m.receiveShadow = true;
  p.add(m, 0, 1.6, 0);
  p.round(5);
}

// ---------------------------------------------------------------- on the grass and on the walls (place.v)

// The path of tan bricks: it runs in a bow before the shops, with arms towards the bases; most of its bricks are gone.
const PATH = [
  [[-128, 2], [-92, 26], [-44, 42], [0, 48], [44, 40], [82, 20], [104, -4]],
  [[-104, 34], [-150, 58]], [[-26, 48], [-52, 96]], [[30, 46], [66, 100]], [[92, 26], [146, 50]],
];
function brickPath(place) {
  const r = dice(4711), T = ['#cf9450', '#c08443', '#dca362', '#b67a3c'];
  let n = 0;
  for (const run of PATH) for (let i = 1; i < run.length; i++) {
    const [ax, az] = run[i - 1], [bx, bz] = run[i], len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
    for (let d = 0; d < len; d += 2.7) {
      if (Math.sin(d * 0.15 + i * 2.1) < -0.72) continue;   // (a gap)
      for (let j = 0; j < 2; j++) {
        const off = (r() + r() - 1) * 12, w = 4.4 + Math.floor(r() * 3) * 1.6, l = 3 + Math.floor(r() * 2) * 2.4;
        const x = ax + dx * d - dz * off, z = az + dz * d + dx * off, h = 0.16 + (n % 7) * 0.05, c = T[n++ % 4], turn = -Math.atan2(dz, dx) + (r() - 0.5) * 0.5, cc = Math.cos(turn), ss = Math.sin(turn);
        place.v.box(x, 0, z, w, h, l, c, { ry: turn, plain: true });
        for (const u of w > 6 ? [-0.32, 0, 0.32] : [-0.24, 0.24]) for (const q of l > 4 ? [-0.24, 0.24] : [0]) place.v.box(x + u * w * cc + q * l * ss, h, z - u * w * ss + q * l * cc, 1, 0.13, 1, shade(c, 0.86), { ry: turn, plain: true });
      }
    }
  }
}

// a flower of toy bricks, some of its petals on the grass
function flower(v, x, z, k = 1) {
  const G = '#14702c', b = (dx, y, dz, w, h, d, c) => { v.box(x + dx * k, y * k, z + dz * k, w * k, h * k, d * k, c, { plain: true }); if (h < 1.4) v.box(x + dx * k, (y + h) * k, z + dz * k, w * 0.6 * k, 0.2 * k, d * 0.6 * k, shade(c, 1.12), { plain: true }); };
  b(0, 0, 0, 1.3, 5, 1.3, G); b(-1.5, 0, 0.6, 1.3, 2.4, 1.3, G); b(1.9, 0, -0.3, 1.2, 2.8, 1.2, G);
  b(0, 5, 0, 3, 1, 2.6, '#e8301c'); b(-2.2, 3.5, -0.8, 3, 1, 2.6, '#f2b01c'); b(-1.4, 2.5, 1.6, 3.2, 1.1, 2.4, '#1c7cf4'); b(3.2, 0.1, 2.4, 2.8, 0.9, 2, '#f26a1c'); b(-4.6, 0.1, 3.2, 3.2, 0.9, 2.2, '#8a1cf0'); b(4.2, 0.1, -2.4, 2.4, 0.7, 1.8, '#2c94ff'); b(-6.2, 0.1, -1.6, 2.4, 0.7, 1.8, '#f0ecff');
}
// green stalks
function stalks(v, x, z, y = 0) {
  for (const [dx, dz, n] of [[0, 0, 5], [3, 1.4, 3], [-2.4, 1.8, 2]]) for (let i = 0; i < n; i++) { v.box(x + dx, y + i * 2.1, z + dz, 1.4, 1.95, 1.4, '#157a22', { plain: true }); if (i % 2) v.box(x + dx + 1.1, y + i * 2.1 + 0.4, z + dz, 1.4, 0.7, 0.7, '#22982c', { plain: true }); }
}
function tree(v, x, z, y, k = 1) {
  const G = '#2f9a3a', D = '#25822f', b = (dx, h0, dz, w, h, d, c) => v.box(x + dx * k, y + h0 * k, z + dz * k, w * k, h * k, d * k, c);
  b(0, 0, 0, 2.6, 9, 2.6, '#7c4a42'); b(2.2, 5, 0, 3.4, 1.6, 1.6, '#7c4a42');
  b(0, 8.6, 0, 15, 4.4, 12, G); b(-1, 13, 0.6, 11, 4, 9, D); b(4.6, 11, -1, 8, 4, 8, G); b(0.6, 17, 0, 6.4, 2.4, 5.6, G);
}

// ---------------------------------------------------------------- where everything stands (x, z in the world)

export function buildScpLobby(place, Prop, trackY) {
  const { halfX, wallZ: N, alleyHalf: A, southZ } = WORLD, v = place.v;
  const E = -Math.PI / 2, W = Math.PI / 2;   // (against the east wall facing west; against the west wall facing east)
  const at = (x, z, k = 2, ry = 0) => new Prop(place, x, z, k, ry);

  fx(place, () => solidNight(place.nightMix || 0));

  // the east wall, from the corner
  place.leaderboards = BOARDS.map((spec, i) => new ScpBoard(at(halfX - 4, N + 36 + i * 49, 1.9, E), spec));

  // the north wall, from the corner to the track
  const scp = at(418, N + 14, 2.1); scpMachine(scp); scp.spot('admin', 'Open', 'SCP Machine', 6, 0, 10);
  const chest = at(334, N + 12, 1.9); groupChest(chest); chest.spot('chest', 'Open', 'Group Chest', 5, 0, 9);
  const like = at(276, N + 2.4, 2.1); likeBoard(like); like.spot('free', 'Claim', 'Like + Join Reward', 5.5, 0, 8);
  grin(at(218, N + 14, 2.1));

  // before the track (the middle stays clear: everyone runs through it)
  const M = N + 25;
  const goal = at(-138, M, 2); place.leaderboards[0].onRows = goalBoard(goal); goal.spot('quests', 'View', 'Quests', 5, 0, 7);
  const jump = at(-90, M, 2); stall(jump, { stripe: '#e01828', pad: '#ff7a14', title: [name('Upgrade Jump!', 90, '#ff2a34')] }, KEEPERS.strong); jump.spot('gemshop', 'Open', 'Upgrade Jump', 5, 0, 8.5);
  const carry = at(-48, M, 2); stall(carry, { stripe: '#2adcf0', pad: '#4af4ff', title: [name('Upgrade Carry!', 90, '#2ae4ff')] }, KEEPERS.shadow); carry.spot('carry', 'Open', 'Upgrade Carry', 5, 0, 8.5);
  const party = at(48, M + 1, 1.7); inviteSpot(party); party.spot('invite', 'Invite', 'Invite a Friend', 7);
  limitedScp(at(108, M + 2, 2));
  const gear = at(158, M, 2); stall(gear, { stripe: '#9a2cf4', pad: '#d25aff', title: [name('Gear Shop', 90, '#cf6aff'), name('Buy Coils', 90, '#cf6aff')] }, KEEPERS.spring); coils(gear); gear.spot('gears', 'Open', 'Gear Shop', 5, 0, 8.5);
  skyClock(at(0, N - 34, 1));
  // VIP on the track's right wall (again on later stages, each on its own floor)
  for (const z of [N - 60, N - 420, N - 800, N - 1250]) { const p = at(A - 0.6, z, 2.2, E); place.liftProps(trackY(z), () => vipPanel(p)); }

  // the north wall, from the track to the west corner; the west wall
  const craft = at(-246, N + 18, 2.1); craftMachine(craft); craft.spot('craft', 'Open', 'Craft Machine', 6, 0, 10);
  rock(at(-halfX + 22, N + 20, 2));
  const market = at(-halfX + 16, N + 84, 2, W); stall(market, { stripe: '#5cc83c', pad: '#7cff14', title: [name('SCP Market', 90, '#22f02c'), name('Sell SCPs', 90, '#22f02c')] }, KEEPERS.star); market.spot('sell', 'Open', 'SCP Market', 5.5, 0, 8.5);

  // the grass
  brickPath(place);
  for (const [x, z, k] of [[176, 14, 1.1], [-196, 20, 1.1], [-390, 24, 1.1], [356, 62, 1], [-286, 84, 1], [250, 88, 1]]) flower(v, x, z, k);
  for (const [x, z] of [[190, -40], [-halfX + 78, -34], [-196, -38], [-352, 4], [312, 40], [halfX - 24, 112]]) stalks(v, x, z);
  // the tops of the walls
  const top = HUB_WALL_TOP, back = N - 13;
  [-470, -388, -292, -204, 206, 300, 372, 462].forEach((x, i) => tree(v, x, back, top, 1.5 + (i % 3) * 0.25));
  for (const s of [-1, 1]) [20, 118, 220, 316].forEach((z, i) => tree(v, s * (halfX + 12), z, top, 1.4 + ((i + (s > 0 ? 1 : 0)) % 3) * 0.25));
  [-400, -240, -60, 130, 290, 440].forEach((x, i) => tree(v, x, southZ + 12, top, 1.5 + (i % 2) * 0.3));
  for (const [x, z] of [[-430, back], [-248, back], [250, back], [418, back], [-halfX - 12, 70], [halfX + 12, 70]]) stalks(v, x, z, top);
}
