// What grows along the grass tops of the walls, the track's and the starting place's: tufts of long grass and big spotted mushrooms standing
// together in twos and threes. One mesh for each stretch of wall, in sight as far off as the walls.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { misty } from '../util/materials.js';

const CAPS = [['#e8242c', '#fff4e4'], ['#8a3cf0', '#f4e2ff'], ['#ff8a1a', '#fff2d0'], ['#1c9cf0', '#e2f8ff'], ['#f03c9c', '#ffe6f4']];
const BLADES = ['#5ccb38', '#46b02c', '#7ce24c', '#3a9a28'].map((c) => new THREE.Color(c));
const CAP = [[0, 1], [0.34, 0.94], [0.66, 0.74], [0.9, 0.42], [1, 0.1], [0.94, -0.06]], UNDER = [[0.94, -0.06], [0.55, 0.06], [0.16, 0.02]];
const lathe = (pts, n) => new THREE.LatheGeometry([...pts].reverse().map(([x, y]) => new THREE.Vector2(x, y)), n);

function paint(g, color) {
  const c = new THREE.Color(color), n = g.getAttribute('position').count, list = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) list.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(list, 3));
  return g;
}

// a mushroom h tall, its foot at the origin
function mushroom(h, [cap, dot], turn, lean) {
  const r = h * 0.5, y = h * 0.62, k = h * 0.4;
  const list = [
    paint(lathe([[0.24, 0.66], [0.17, 0.4], [0.2, 0.15], [0.29, 0]], 7).scale(h * 0.62, h, h * 0.62), '#fbeed2'),
    paint(lathe(CAP, 14).scale(r, k, r).translate(0, y, 0), cap),
    paint(lathe(UNDER, 14).scale(r, k, r).translate(0, y, 0), '#e8cfa6'),
  ];
  // the spots, lying on the cap
  const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  for (const [a, x, s] of [[0, 0.08, 0.2], [0.4, 0.56, 0.17], [1.5, 0.6, 0.14], [2.6, 0.54, 0.18], [3.8, 0.6, 0.15], [5.1, 0.55, 0.17], [1, 0.88, 0.11], [3.2, 0.88, 0.12], [4.5, 0.88, 0.11], [5.9, 0.88, 0.1]]) {
    let i = 1;
    while (CAP[i][0] < x) i++;
    const [x0, y0] = CAP[i - 1], [x1, y1] = CAP[i], yy = y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    const n = new THREE.Vector3(Math.sin(a) * (y0 - y1) * k, (x1 - x0) * r, Math.cos(a) * (y0 - y1) * k).normalize();
    list.push(paint(new THREE.SphereGeometry(s * r, 8, 2, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.35, 1).applyQuaternion(q.setFromUnitVectors(up, n))
      .translate(Math.sin(a) * x * r, y + yy * k - 0.05, Math.cos(a) * x * r), dot));
  }
  return mergeGeometries(list).rotateY(turn).rotateZ(lean);
}

function tuft(list, x, y, z, s, rnd) {
  for (let i = 0; i < 4; i++) {
    const h = s * (1.6 + rnd() * 2.2), a = rnd() * 6.3;
    list.push(paint(new THREE.ConeGeometry(0.42 * s, h, 3, 1, true).translate(0, h / 2, 0).rotateZ((rnd() - 0.5) * 0.9).rotateY(a), BLADES[Math.floor(rnd() * 4)])
      .translate(x + Math.sin(a) * 0.7 * s, y, z + Math.cos(a) * 0.7 * s));
  }
}

let mat = null;
// walls: the stretches of wall along z (along: along x), [{ from, to, at, top, floor, t }]; top: the grass's height,
// floor: the ground's beside it; size: how tall the smallest big mushroom is, gap: from one group to the next
export function wallGarden(scene, walls) {
  mat ??= misty(new THREE.MeshLambertMaterial({ vertexColors: true }));
  let seed = 4321, n = 0;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const { from, to, at: line, top, floor, t, along, size = 14, gap = 62 } of walls) {
    const list = [], len = to - from, groups = Math.max(1, Math.round(len / gap)), at = along ? -line : line;
    for (let g = 0; g < groups; g++) {
      const mid = from + (len * (g + 0.5 + (rnd() - 0.5) * 0.3)) / groups, big = size * (1 + rnd() * 0.43), side = rnd() < 0.5 ? 1 : -1;
      const sizes = n++ % 2 ? [big, big * 0.62, big * 0.46] : [big, big * 0.66];   // (three together, then two ...)
      sizes.forEach((h, i) => {
        const z = mid + (i === 0 ? 0 : (i === 1 ? side : -side) * (big * 0.34 + h * 0.4));
        list.push(mushroom(h, CAPS[(n + i * 2) % CAPS.length], rnd() * 6, (rnd() - 0.5) * 0.16).translate(at + (i ? (rnd() - 0.5) * t * 0.35 : 0), top - 0.3, z));
        tuft(list, at + (rnd() - 0.5) * 4, top, z + h * 0.24, 1.1, rnd);
      });
    }
    for (let z = from + 2; z < to - 1; z += 4.5 + rnd() * 5) for (const s of [-1, 1]) tuft(list, at + s * (t / 2 - 0.4 - rnd() * 2.5), top - 0.1, z + rnd() * 2, 0.8 + rnd() * 0.5, rnd);
    for (const g of list) g.deleteAttribute('uv');
    const geo = mergeGeometries(list);
    if (along) geo.rotateY(Math.PI / 2);   // (made along z, then turned along x)
    const p = geo.getAttribute('position'), up = new Float32Array(p.count);
    for (let i = 0; i < up.length; i++) up[i] = p.getY(i) - floor;
    geo.setAttribute('aUp', new THREE.BufferAttribute(up, 1));
    const m = new THREE.Mesh(geo, mat);
    m.userData.far = true;
    scene.add(m);
  }
}
