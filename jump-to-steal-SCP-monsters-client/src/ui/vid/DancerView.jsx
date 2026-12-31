// The dancing block character (game/entities/InviteDancer.js), live in a window: a small 3D view of
// its own, there only while the window is open.

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { InviteDancer } from '../../game/entities/InviteDancer.js';

export function DancerView({ className = '' }) {
  const box = useRef(null);
  useEffect(() => {
    let gl;
    try { gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' }); } catch { return undefined; }   // (no 3D to spare: the window goes without)
    const el = box.current, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    el.append(gl.domElement);
    scene.add(new THREE.HemisphereLight('#ffffff', '#b8d8a0', 2.4));
    const sun = new THREE.DirectionalLight('#fff6e0', 2.4);
    sun.position.set(3, 6, 8);
    scene.add(sun);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.2, 0.5, 40), new THREE.MeshLambertMaterial({ color: '#ffd21f' }));
    pad.position.y = -0.27;
    const dancer = new InviteDancer();
    scene.add(pad, dancer.root);
    const size = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      gl.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      gl.setSize(w, h, false);
      cam.aspect = w / h;
      // far enough back for the pad's width and the raised arms' height
      const d = Math.max(9.4, 7.2 / cam.aspect) / (2 * Math.tan(THREE.MathUtils.degToRad(15)));
      cam.position.set(0, 4.4, d);
      cam.lookAt(0, 3.5, 0);
      cam.updateProjectionMatrix();
    };
    size();
    const watch = new ResizeObserver(size);
    watch.observe(el);
    let last = performance.now(), id = requestAnimationFrame(function tick(now) {
      id = requestAnimationFrame(tick);
      dancer.update(Math.min(0.05, Math.max(0, now - last) / 1000));
      last = now;
      gl.render(scene, cam);
    });
    return () => {
      cancelAnimationFrame(id);
      watch.disconnect();
      pad.geometry.dispose(); pad.material.dispose();
      gl.dispose();
      gl.forceContextLoss();
      gl.domElement.remove();
    };
  }, []);
  return <div ref={box} className={className} aria-hidden="true" />;
}
