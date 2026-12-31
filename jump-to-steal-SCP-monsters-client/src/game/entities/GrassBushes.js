// Small grass bushes for the hub's floor: each one a thick clump of thin curved grass blades (dark
// green at the root, fresh light green at the tip) with a ring of broader folded leaves round its
// foot, all swaying gently in the wind. Every blade and leaf of every bush is one instance of two
// shared meshes, so a field of them costs two draw calls.

import * as THREE from 'three';

// A blade or a leaf, 1 tall, rising up y and curving forward (+z) as it goes. Three columns of
// points across it (the middle one folded back a little, like a leaf's midrib), dark at the root and
// light at the tip.
function stripGeometry({ segments, width, bend, fold, leaf, root, tip }) {
  const pos = [], col = [], idx = [];
  const a = new THREE.Color(root), b = new THREE.Color(tip);
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    // a blade narrows to a point; a leaf swells in the middle and narrows at both ends
    const w = leaf ? width * Math.sin(Math.PI * (0.06 + t * 0.94)) : width * (1 - t) ** 0.85;
    const y = t * Math.cos(bend * t);
    const z = bend * t * t;
    const c = a.clone().lerp(b, t ** 0.8);
    for (const [x, dz] of [[-w / 2, 0], [0, -fold * w], [w / 2, 0]]) {
      pos.push(x, y, z + dz);
      col.push(c.r, c.g, c.b);
    }
    if (i < segments) {
      const r = i * 3, n = r + 3;
      idx.push(r, r + 1, n, r + 1, n + 1, n, r + 1, r + 2, n + 1, r + 2, n + 2, n + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// a double-sided, vertex-coloured material whose tips sway in the wind (more the higher up)
function swayMaterial(uniforms, amount) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float swayH = transformed.y * transformed.y;
        float swayP = instanceMatrix[3][0] * 0.37 + instanceMatrix[3][2] * 0.29;
        transformed.x += sin(uTime * 1.7 + swayP) * ${amount.toFixed(3)} * swayH;
        transformed.z += cos(uTime * 1.2 + swayP * 1.3) * ${(amount * 0.6).toFixed(3)} * swayH;`);
  };
  return m;
}

const BLADES = 70;  // grass blades in one bush
const LEAVES = 18;  // broad leaves round its foot

export class GrassBushes {
  // spots: [{ x, z, s, y }] where the bushes stand, how big each is (about 0.8 .. 1.4) and the
  // floor's height there (0 when left out)
  constructor(scene, spots, rnd = Math.random) {
    this.uniforms = { uTime: { value: 0 } };
    const blades = new THREE.InstancedMesh(
      stripGeometry({ segments: 5, width: 0.32, bend: 0.55, fold: 0.15, leaf: false, root: '#1c5a1a', tip: '#a8e85e' }),
      swayMaterial(this.uniforms, 0.22), spots.length * BLADES);
    const leaves = new THREE.InstancedMesh(
      stripGeometry({ segments: 5, width: 0.9, bend: 0.9, fold: 0.22, leaf: true, root: '#1f6420', tip: '#7fd048' }),
      swayMaterial(this.uniforms, 0.12), spots.length * LEAVES);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
    const tint = new THREE.Color();
    let nb = 0, nl = 0;
    for (const { x, z, s, y = 0 } of spots) {
      for (let i = 0; i < BLADES; i++) {
        const a = rnd() * Math.PI * 2;
        const r = Math.sqrt(rnd()) * 1.7 * s;                   // denser in the middle
        const out = r / (1.7 * s);                               // 0 in the middle, 1 at the edge
        const h = (2.4 + rnd() * 2.8) * s * (1.15 - 0.45 * out); // taller in the middle
        p.set(x + Math.sin(a) * r, y, z + Math.cos(a) * r);
        // facing outward (its curve bends away from the middle), leaning out more at the edge
        e.set(0.1 + out * 0.55 + rnd() * 0.25, a + (rnd() - 0.5) * 0.8, (rnd() - 0.5) * 0.3, 'YXZ');
        q.setFromEuler(e);
        const w = 0.8 + rnd() * 0.7;
        sc.set(w * s, h, h);
        blades.setMatrixAt(nb, m.compose(p, q, sc));
        blades.setColorAt(nb++, tint.setHSL(0.27 + rnd() * 0.06, 0.35 + rnd() * 0.3, 0.75 + rnd() * 0.25));
      }
      for (let i = 0; i < LEAVES; i++) {
        const a = (i / LEAVES) * Math.PI * 2 + rnd() * 0.4;
        const r = (0.6 + rnd() * 0.8) * s;
        const h = (1.5 + rnd() * 1.3) * s;
        p.set(x + Math.sin(a) * r, y + 0.05, z + Math.cos(a) * r);
        e.set(0.75 + rnd() * 0.45, a, (rnd() - 0.5) * 0.4, 'YXZ');
        q.setFromEuler(e);
        sc.set((0.9 + rnd() * 0.5) * s, h, h);
        leaves.setMatrixAt(nl, m.compose(p, q, sc));
        leaves.setColorAt(nl++, tint.setHSL(0.28 + rnd() * 0.05, 0.4 + rnd() * 0.3, 0.7 + rnd() * 0.3));
      }
    }
    for (const mesh of [blades, leaves]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
    this.meshes = [blades, leaves];
  }

  update(time) {
    this.uniforms.uTime.value = time;
  }
}
