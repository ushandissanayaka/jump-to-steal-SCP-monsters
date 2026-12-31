// Turns everything plain in a group (meshes with no picture and nothing see-through) into one mesh with
// its colours in the vertices, so a thing that is only looked at costs one draw call instead of dozens.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function flatten(group) {
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert(), m4 = new THREE.Matrix4();
  const take = [], geos = [];
  group.traverse((o) => {
    if (!o.isMesh || o.userData.solid || Array.isArray(o.material) || o.material.map || o.material.transparent) return;
    take.push(o);
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const n = g.attributes.position.count, c = o.material.color, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geos.push(g.applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld)));
  });
  if (!take.length) return null;
  const mesh = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshLambertMaterial({ vertexColors: true }));
  for (const g of geos) g.dispose();
  for (const o of take) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); }
  group.add(mesh);
  return mesh;
}
