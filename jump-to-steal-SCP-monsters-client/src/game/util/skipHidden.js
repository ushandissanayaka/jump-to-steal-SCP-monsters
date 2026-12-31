// Before every frame three.js works out where each object of the scene stands, the hidden ones too: here that
// is thousands of objects (the far stages, the closed shops of the night...). With this, a hidden
// object and everything in it is skipped, and catches up by itself in the first frame it shows again.

import * as THREE from 'three';

let drawing = false;
const base = THREE.Object3D.prototype.updateMatrixWorld;
THREE.Object3D.prototype.updateMatrixWorld = function (force) {
  if (drawing && !this.visible) {
    if (force) this.matrixWorldNeedsUpdate = true;   // (what holds it moved: it must follow when it shows)
    return;
  }
  base.call(this, force);
};

// for this scene's own once-a-frame pass only; anyone who asks for one object's place still gets it
export function skipHidden(scene) {
  scene.updateMatrixWorld = function (force) {
    drawing = true;
    try { base.call(this, force); } finally { drawing = false; }
  };
}
