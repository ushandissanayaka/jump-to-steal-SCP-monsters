// The lanterns up on a frame's main pillars (they come with its first upgrade: see Frame.buildLamps).
//
//   Hanging: round ribbed paper lanterns with a dark cap, a star on two sides and a tassel. All of a
//            frame's hang in one instanced mesh, swaying in the wind (in the shader: nothing to do per lantern).
//   Glows:   a soft halo round each, one Points mesh a frame, brighter at night.
//
// The geometry, the textures and both materials are shared by every frame: dispose only the meshes.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glowTexture } from '../util/textures.js';

const uTime = { value: 0 }, uGlow = { value: 1 };
let _geo = null, _mat = null, _halo = null;

// once a frame: the wind and the light (night: 0 by day .. 1 at night)
export function tickLanterns(time, night) {
  uTime.value = time;
  uGlow.value = 1 + 0.35 * night + 0.05 * Math.sin(time * 5) + 0.03 * Math.sin(time * 13);
  if (_halo) _halo.opacity = 0.22 + 0.4 * night + 0.04 * Math.sin(time * 4);
}

// the paper: ribs, lighter in the middle, a star on two sides (the top-left corner stays plain white: the other parts use it)
function paperTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 128);
  for (const [k, col] of [[0, '#b0b0b0'], [0.3, '#f4f4f4'], [0.5, '#ffffff'], [0.7, '#f4f4f4'], [1, '#a8a8a8']]) gr.addColorStop(k, col);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  g.fillStyle = 'rgba(0,0,0,0.2)';
  for (let y = 12; y < 128; y += 15) g.fillRect(0, y, 256, 3);
  for (const x of [64, 192]) {
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 14 : 33; g.lineTo(x + Math.cos(a) * r, 64 + Math.sin(a) * r); }
    g.closePath();
    g.fillStyle = '#fffdf0'; g.fill();
    g.lineWidth = 5; g.strokeStyle = 'rgba(40,10,30,0.75)'; g.stroke();
  }
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 6, 6);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// one lantern, hanging from (0,0,0): about 3.4 wide and 6.6 long
function lanternGeo() {
  if (_geo) return _geo;
  const parts = [];
  const add = (geo, col, tint) => {
    const n = geo.attributes.position.count, c = new THREE.Color(col), cols = new Float32Array(n * 3), t = new Float32Array(n).fill(tint);
    for (let i = 0; i < n; i++) cols.set([c.r, c.g, c.b], i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.setAttribute('aTint', new THREE.BufferAttribute(t, 1));
    if (!tint) for (let i = 0; i < n; i++) geo.attributes.uv.setXY(i, 0.008, 0.99);
    parts.push(geo);
  };
  const body = [[0.95, -4.7], [1.4, -4.2], [1.68, -3.5], [1.74, -2.95], [1.68, -2.4], [1.4, -1.7], [0.95, -1.2]].map(([x, y]) => new THREE.Vector2(x, y));
  add(new THREE.LatheGeometry(body, 12), '#ffffff', 1);
  add(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 4).translate(0, -0.45, 0), '#3a2418', 0);
  add(new THREE.CylinderGeometry(0.75, 1.1, 0.4, 8).translate(0, -1.05, 0), '#2a1626', 0);
  add(new THREE.CylinderGeometry(1.12, 1.12, 0.14, 8).translate(0, -1.27, 0), '#ffd24a', 0);
  add(new THREE.CylinderGeometry(1.1, 0.75, 0.4, 8).translate(0, -4.85, 0), '#2a1626', 0);
  add(new THREE.CylinderGeometry(1.12, 1.12, 0.14, 8).translate(0, -4.62, 0), '#ffd24a', 0);
  add(new THREE.CylinderGeometry(0.16, 0.36, 1.5, 6).translate(0, -5.8, 0), '#ffd24a', 0);
  _geo = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return _geo;
}

function lanternMat() {
  if (_mat) return _mat;
  _mat = new THREE.MeshBasicMaterial({ map: paperTexture(), vertexColors: true });
  _mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = uTime; s.uniforms.uGlow = uGlow;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aTint;\nuniform float uTime;\nuniform float uGlow;')
      .replace('#include <color_vertex>', 'vColor = color * mix(vec3(1.0), instanceColor * uGlow, aTint);')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float ph = instanceMatrix[3].x * 0.21 + instanceMatrix[3].z * 0.13 + instanceMatrix[3].y * 0.07;
        transformed.x += sin(uTime * 1.5 + ph) * 0.085 * position.y;
        transformed.z += cos(uTime * 1.15 + ph) * 0.06 * position.y;`);
  };
  return _mat;
}

// spots: [{ x, y, z, s, color, ry }], y: where the cord is tied
export function hangingLanterns(spots) {
  const m = new THREE.InstancedMesh(lanternGeo(), lanternMat(), spots.length);
  const o = new THREE.Object3D(), c = new THREE.Color();
  spots.forEach((p, i) => {
    o.position.set(p.x, p.y, p.z); o.rotation.y = p.ry || 0; o.scale.setScalar(p.s); o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, c.set(p.color));
  });
  m.computeBoundingSphere();
  return m;
}

export function lanternGlows(spots) {
  if (!_halo) {
  _halo = new THREE.PointsMaterial({ map: glowTexture(), size: 17, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.3 });
  // (a light that adds must fade out in the fog, not turn into the fog's colour)
  _halo.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', `
      #ifdef USE_FOG
        #ifdef FOG_EXP2
          gl_FragColor.rgb *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
        #else
          gl_FragColor.rgb *= 1.0 - smoothstep(fogNear, fogFar, vFogDepth);
        #endif
      #endif`);
  };
  }
  const g = new THREE.BufferGeometry(), c = new THREE.Color();
  g.setAttribute('position', new THREE.Float32BufferAttribute(spots.flatMap((p) => [p.x, p.y, p.z]), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(spots.flatMap((p) => c.set(p.color).toArray()), 3));
  return new THREE.Points(g, _halo);
}
