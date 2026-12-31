// Joins the meshes of a group that share one material into a single mesh each, so an object built from
// dozens of little parts costs a few draw calls instead of dozens. It looks exactly the same: every
// part keeps its material, and a material that shines or pulses still does.
//
// Only for parts that never move by themselves: pass the ones that do in `keep`.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function mergeSame(group, keep = []) {
  const skip = new Set(keep), byMat = new Map(), m4 = new THREE.Matrix4();
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert();
  const walk = (o) => {
    if (skip.has(o)) return;
    if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.children.length) {
      const k = `${o.material.uuid}:${o.castShadow}:${o.receiveShadow}:${o.renderOrder}`;
      if (!byMat.has(k)) byMat.set(k, []);
      byMat.get(k).push(o);
    }
    for (const c of o.children) walk(c);
  };
  for (const c of group.children) walk(c);
  for (const parts of byMat.values()) {
    if (parts.length < 2) continue;
    const useUv = !!parts[0].material.map;
    const geos = parts.map((o) => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && !(k === 'uv' && useUv) && !(k === 'color' && o.material.vertexColors)) g.deleteAttribute(k);
      return g.applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld));
    });
    const joined = mergeGeometries(geos);
    for (const g of geos) g.dispose();
    if (!joined) continue;   // (parts that do not fit together: left as they are)
    const mesh = new THREE.Mesh(joined, parts[0].material);
    mesh.castShadow = parts[0].castShadow; mesh.receiveShadow = parts[0].receiveShadow; mesh.renderOrder = parts[0].renderOrder;
    for (const o of parts) { o.removeFromParent(); o.geometry.dispose(); }
    group.add(mesh);
  }
  return group;
}
