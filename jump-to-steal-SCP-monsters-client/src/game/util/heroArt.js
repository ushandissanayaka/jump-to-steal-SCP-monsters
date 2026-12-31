// 3D pictures of the characters for the popups (Shop, Index, Daily Rewards): each one's own model, rendered
// once into an image and cached. 'char:<stage>:<i>' is the character ROSTER[stage][i] of Heroes.js. Two
// framings: 'full' (the whole body, a little from the side) and 'bust' (the face, like a portrait).
//
// Like petArt.js they are drawn with the GAME's renderer into an offscreen target, one at a time in
// idle moments, so a popup never freezes the game. Until a
// picture is ready heroPic() returns '' (the popup shows a placeholder); onHeroPic() says when.

import * as THREE from 'three';
import { Hero, ROSTER } from '../entities/Heroes.js';
import { sideWork } from './sideWork.js';

const SIZE = 256;
const DRAW = SIZE * 2;        // drawn twice as big and scaled down: smooth edges without MSAA
const cache = new Map();
const queue = [];
const queued = new Set();
const listeners = new Set();
let renderer = null;
let target = null, scene = null, camera = null, pixels = null;
let working = 0;              // models being dressed at this moment (mostly waiting for their pictures)
let hands = 3, gap = 60;      // (how many at once, and the rest between two, ms)
// a weak device draws them one at a time with long rests, so the game does not stutter meanwhile
export const setArtPace = (weak) => { hands = weak ? 1 : 3; gap = weak ? 700 : 60; };

export function heroArtRenderer(r) {
  renderer = r;
  work();
}

function setup() {
  target = new THREE.WebGLRenderTarget(DRAW, DRAW, { colorSpace: THREE.SRGBColorSpace });
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#a8aec0', 2.9));
  const key = new THREE.DirectionalLight('#ffffff', 2.3);
  key.position.set(5, 9, 8);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#bcd8ff', 1.4);   // a cool light from behind: the edges glow
  rim.position.set(-6, 6, -8);
  scene.add(rim);
  camera = new THREE.PerspectiveCamera(26, 1, 0.1, 500);
  pixels = new Uint8Array(DRAW * DRAW * 4);
}

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

// the model for a key (dressed, standing still)
async function build(kind, arg) {
  const [stage, i] = arg.split(':').map(Number);
  const spec = ROSTER[stage]?.[i] || ROSTER[1][0];
  const holder = new THREE.Scene();
  const h = new Hero(holder, spec, 1, 0, 0, 0);
  await h.avatar.ready?.catch(() => null);
  if (!spec.sup) await wait(350);             // (an avatar's skin loads after its rig; blocks are there at once)
  const k = Math.min(1, 5.7 / (h.avatar.tall || 5.5));   // (the tall monsters: all of them in the picture)
  h.group.userData.faceY = (h.avatar.faceY ?? 5) * k;
  h.group.scale.setScalar(k);
  h.avatar.anim = 'idle';
  h.avatar.update?.(0);
  holder.remove(h.group);
  return h.group;
}

// both pictures of one hero from one model: the asked one first, then the other
async function draw(id) {
  const [kind, view, ...rest] = id.split('|');
  try {
    if (!target) setup();
    const model = await build(kind, rest.join('|'));
    await shoot(model, id, view);
    const other = view === 'bust' ? 'full' : 'bust', id2 = [kind, other, ...rest].join('|');
    if (!cache.has(id2)) await shoot(model, id2, other);
  } catch (err) {
    console.warn('[heroArt] could not draw', id, err);
    if (!cache.has(id)) done(id, '');
  }
}

function done(id, url) {
  cache.set(id, url);
  queued.delete(id);
  const i = queue.indexOf(id);
  if (i >= 0) queue.splice(i, 1);
  listeners.forEach((fn) => fn(id));
}

// (everything up to the picture's file happens at once, so two heroes never share the scene)
async function shoot(model, id, view) {
  const turn = new THREE.Group();
  turn.add(model);
  turn.rotation.y = view === 'bust' ? 0.28 : 0.42;
  scene.add(turn);
  turn.updateMatrixWorld(true);
  // framed on the body itself (the Bloxity rig: feet at 0, the top of the head at about 5.5, big hair over 7), not
  // on its bounds: a sword or a cape on the back would pull the picture off centre
  const H = 6.9;
  if (view === 'bust') {
    // the face, from a little below
    const y = model.userData.faceY ?? 5;
    camera.position.set(0.6, y - 0.25, 9.4);
    camera.lookAt(0, y, 0);
  } else {
    camera.position.set(H * 0.2, H * 0.56, H * 2.12);
    camera.lookAt(0, H * 0.42, 0);
  }

  const before = renderer.getRenderTarget();
  const clear = renderer.getClearColor(new THREE.Color());
  const alpha = renderer.getClearAlpha();
  const shadows = renderer.shadowMap.enabled;
  renderer.shadowMap.enabled = false;
  renderer.setRenderTarget(target);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(scene, camera);
  // (read back at once: one small picture now and then, only while a popup wants it; the async
  // read can stall on some GPUs and software renderers and the picture would never come)
  renderer.readRenderTargetPixels(target, 0, 0, DRAW, DRAW, pixels);
  renderer.setRenderTarget(before);
  renderer.setClearColor(clear, alpha);
  renderer.shadowMap.enabled = shadows;
  scene.remove(turn);
  sideWork();

  const big = document.createElement('canvas');
  big.width = big.height = DRAW;
  big.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pixels), DRAW, DRAW), 0, 0);
  const small = document.createElement('canvas');
  small.width = small.height = SIZE;
  const g = small.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.translate(0, SIZE);   // the pixels come back bottom row first
  g.scale(1, -1);
  g.drawImage(big, 0, 0, SIZE, SIZE);
  sideWork();
  const blob = await new Promise((ok) => small.toBlob(ok, 'image/png'));
  done(id, blob ? URL.createObjectURL(blob) : '');
}

const idle = (fn) => setTimeout(() => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 1500 }) : fn()), gap);

function work() {
  if (working >= hands || !queue.length || !renderer) return;
  working++;
  idle(async () => {
    const id = queue.shift();
    if (id) await draw(id);
    working--;
    work();
  });
  work();
}

function request(id) {
  if (cache.has(id) || queued.has(id)) return;
  queued.add(id);
  queue.push(id);
  work();
}

// key: 'char:<stage>:<i>'; view: 'full' | 'bust'
export function heroPicId(key, view = 'full') {
  const [kind, ...rest] = key.split(':');
  return `${kind}|${view}|${rest.join(':')}`;
}

// The picture's URL if it is ready, '' otherwise (it is then queued; onHeroPic fires when it is).
export function heroPic(key, view = 'full') {
  const id = heroPicId(key, view);
  if (cache.has(id)) return cache.get(id);
  request(id);
  return '';
}

export function onHeroPic(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// the hatchable hero of an egg kind, as a key
export function charKey(stage, index) { return `char:${stage}:${index}`; }
