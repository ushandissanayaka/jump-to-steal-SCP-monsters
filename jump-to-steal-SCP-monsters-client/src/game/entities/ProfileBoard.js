// The player's profile board over the gate of their plot, in front of their frame: two tall posts
// with a big board between them, high enough to walk under. It shows the owner's profile picture
// and name, and their cash, earnings a second, frame level and how many characters they have. It
// reads the right way round from both sides, and it is unlit so it shines at night too.

import * as THREE from 'three';
import { Voxels } from '../util/bake.js';
import { canvasTexture, drawOutlinedText, FONT_TITLE, FONT_UI, measure } from '../util/canvasText.js';
import { PLOT, formatNumber, plotRect } from '../../shared/gameData.js';

const BW = 38, BH = 14;         // the board, world units
const CH = 512, CW = Math.round(CH * BW / BH); // the canvas (same shape as the board, so nothing stretches)
const BOTTOM = 15;              // the board's lower edge (walk under it)
const WOOD = '#6a3a1e', DARK = '#4a2814', STONE = '#8a8a98', GOLD = '#ffd23a';

function loadPicture(url) {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';               // (keeps the canvas usable as a texture)
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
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

export class ProfileBoard {
  // c: the plot's middle { x, z }; profile: { name, pfp, tag } (tag: the badge under the picture,
  // 'YOUR PLOT' unless told)
  constructor(scene, physics, cw, profile) {
    this.scene = scene;
    // built in the plot's own units (its gate towards local -z), in a group turned the plot's way
    this.root = new THREE.Group();
    this.root.position.set(cw.x, 0, cw.z);
    this.root.rotation.y = cw.ry || 0;
    scene.add(this.root);
    const c = { x: 0, z: 0 };
    this.physics = physics;
    this.profile = profile;
    const boxesBefore = physics.boxes.length;
    this.img = null;
    this.key = '';
    const n = c.z - PLOT.depth / 2;              // the front fence (the gate is in it)
    const z = n - 2;
    const px = BW / 2 + 1.5;                    // (the posts stand just outside the board's ends)

    // the posts: a stone foot, a wooden post with gold bands, a cap with a gold knob on top
    const v = new Voxels();
    for (const s of [-1, 1]) {
      const x = c.x + s * px;
      v.box(x, 0, z, 3.6, 1.6, 3.6, STONE).box(x, 1.6, z, 3, 1, 3, '#9a9aa8');
      v.box(x, 2.6, z, 2.2, BOTTOM + BH + 1 - 2.6, 2.2, WOOD);
      for (const y of [6, 11]) v.box(x, y, z, 2.5, 0.6, 2.5, GOLD);
      v.box(x, BOTTOM + BH + 1, z, 3, 1, 3, DARK).box(x, BOTTOM + BH + 2, z, 1.4, 1.4, 1.4, GOLD);
      const r = plotRect(cw, x - 1.8, x + 1.8, z - 1.8, z + 1.8);
      physics.addBox(r.minX, r.maxX, r.minZ, r.maxZ);
    }
    // the board's wooden frame (the painted faces go on either side of it)
    v.box(c.x, BOTTOM - 0.8, z, BW + 1.6, BH + 1.6, 0.8, DARK);
    v.box(c.x, BOTTOM + BH + 0.8, z, BW + 2.4, 0.6, 1.4, GOLD);
    v.box(c.x, BOTTOM - 1.4, z, BW + 2.4, 0.6, 1.4, GOLD);
    this.frame = v.mesh();
    this.root.add(this.frame);
    this.posts = physics.boxes.slice(boxesBefore);   // (taken away again by dispose)
    this.faces = [];

    // the painted face, on both sides
    this.canvas = document.createElement('canvas');
    this.canvas.width = CW; this.canvas.height = CH;
    this.tex = canvasTexture(this.canvas);
    const mat = new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false });
    for (const side of [-1, 1]) {
      const face = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), mat);
      face.position.set(c.x, BOTTOM + BH / 2, z + side * 0.45);
      face.rotation.y = side < 0 ? Math.PI : 0;   // (out towards the path, and in towards the frame)
      this.root.add(face);
      this.faces.push(face);
    }

    this.draw({ cash: 0, perSecond: 0, frame: 'Basic', characters: 0 });
    loadPicture(profile.pfp).then((img) => { if (this.disposed) return; this.img = img; this.key = ''; this.draw(this.last); });
  }

  // a new name / picture (signing in or out)
  setProfile(profile) {
    this.profile = profile;
    this.img = null;
    this.key = '';
    if (this.last) this.draw(this.last);
    loadPicture(profile.pfp).then((img) => { if (this.disposed || this.profile !== profile) return; this.img = img; this.key = ''; this.draw(this.last); });
  }

  // stats: { cash, perSecond, frame (its name), frameColor, characters }; redrawn only when they change
  update(stats) {
    const key = `${formatNumber(stats.cash)}|${stats.perSecond}|${stats.frame}|${stats.characters}`;
    if (key === this.key) return;
    this.key = key;
    this.draw(stats);
  }

  draw(stats) {
    this.last = stats;
    const g = this.canvas.getContext('2d');
    g.clearRect(0, 0, CW, CH);
    // the panel: dark with a green edge, a soft glow at the top
    roundRect(g, 10, 10, CW - 20, CH - 20, 48);
    const bg = g.createLinearGradient(0, 0, 0, CH);
    bg.addColorStop(0, '#2a2f48');
    bg.addColorStop(1, '#14162a');
    g.fillStyle = bg;
    g.fill();
    g.lineWidth = 14;
    g.strokeStyle = '#46e24a';
    g.stroke();

    // the profile picture in a gold ring
    const cx = 190, cy = 220, r = 135;
    g.save();
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fillStyle = '#dfe6ee'; g.fill();
    g.clip();
    if (this.img) g.drawImage(this.img, cx - r, cy - r, r * 2, r * 2);
    else drawOutlinedText(g, (this.profile.name || '?')[0].toUpperCase(), cx, cy + 8, { size: 150, font: FONT_TITLE, weight: 400, glow: false, strokeWidth: 6 });
    g.restore();
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2);
    g.lineWidth = 12; g.strokeStyle = GOLD; g.stroke();
    // "YOUR PLOT" under the picture
    roundRect(g, cx - 120, cy + r + 18, 240, 64, 32);
    g.fillStyle = '#46e24a'; g.fill();
    drawOutlinedText(g, this.profile.tag || 'YOUR PLOT', cx, cy + r + 52, { size: 38, font: FONT_TITLE, weight: 400, glow: false, strokeWidth: 5 });

    // the name, as big as fits
    const name = this.profile.name || 'Player';
    let size = 92;
    while (size > 44 && measure(name, size, FONT_TITLE, 400) > CW - 420) size -= 4;
    drawOutlinedText(g, name, 370, 92, { size, font: FONT_TITLE, weight: 400, align: 'left', fill: '#ffffff', glow: false, strokeWidth: 7 });

    // the stats, one row each
    const rows = [
      ['💰', 'Cash', `$${formatNumber(stats.cash)}`, '#5dff4a'],
      ['⚡', 'Earning', `$${formatNumber(stats.perSecond)}/s`, '#ffe14a'],
      ['🏰', 'Frame', stats.frame, stats.frameColor || '#8ad8ff'],
      ['⭐', 'Characters', `${stats.characters}`, '#ff8ad8'],
    ];
    rows.forEach(([icon, label, value, col], i) => {
      const y = 180 + i * 84;
      roundRect(g, 360, y - 36, CW - 400, 70, 22);
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.fill();
      g.font = `56px ${FONT_UI}`;
      g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillText(icon, 376, y + 2);
      drawOutlinedText(g, label, 450, y, { size: 40, font: FONT_UI, weight: 700, align: 'left', fill: '#ffffff', glow: false, strokeWidth: 5 });
      drawOutlinedText(g, value, CW - 66, y, { size: 46, font: FONT_TITLE, weight: 400, align: 'right', fill: col, glow: false, strokeWidth: 6 });
    });
    this.tex.needsUpdate = true;
  }

  // takes the board away (another player's board, when they leave)
  dispose() {
    this.root.remove(this.frame, ...this.faces);
    this.scene.remove(this.root);
    this.frame.geometry.dispose();
    this.faces[0]?.material.dispose();
    for (const f of this.faces) f.geometry.dispose();
    this.tex.dispose();
    this.physics.boxes = this.physics.boxes.filter((b) => !this.posts.includes(b));
    this.disposed = true;   // (a picture still loading is not drawn)
  }
}
