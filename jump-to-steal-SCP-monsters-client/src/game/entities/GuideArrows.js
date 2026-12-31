// A long line of bright green chevrons on the ground, flowing from the player along the way to what
// to do next (a route round everything solid: see util/guidePath.js; the line bends round its corners).
// Each chevron has a dark outline and a soft glow, so it stands out on any ground, and a wave of light
// runs along the line. All of them are one instanced mesh: one draw call, however long the line.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glowMap } from './Effects.js';

const COUNT = 40;        // arrows in the pool (the longest line: on the track)
const SHOWN = 24;        // arrows in a normal line
const SPACING = 8.5;
const START = 5;        // first arrow this far ahead of the player
const STOP_SHORT = 7;   // no arrows this close to the target
const SPEED = 9;        // units per second the arrows flow
const HEIGHT = 0.35;
const SIZE = 1.45;
const AHEAD = 3.4, BEHIND = 4.6, WIDE = 5;   // how far an arrow reaches from its middle (its size counted in)
const COLOR = '#12f01a';
const OUTLINE = '#0aa012';

function chevronGeometry(grow = 0) {
  const s = new THREE.Shape();
  s.moveTo(0, 2 + grow * 1.6);
  s.lineTo(3 + grow, -1);
  s.lineTo(3 + grow, -2.7 - grow);
  s.lineTo(0, 0.3 - grow * 0.4);
  s.lineTo(-3 - grow, -2.7 - grow);
  s.lineTo(-3 - grow, -1);
  s.closePath();
  const g = new THREE.ShapeGeometry(s);
  g.rotateX(-Math.PI / 2); // flat on the ground, pointing at -Z
  return g;
}

// the three layers in one geometry, drawn in this order: glow, outline, arrow
function arrowGeometry() {
  const layer = (g, y, color, glow) => {
    g.translate(0, y, 0);
    const n = g.attributes.position.count, c = new THREE.Color(color);
    g.setAttribute('aColor', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
    g.setAttribute('aGlow', new THREE.Float32BufferAttribute(new Array(n).fill(glow), 1));
    return g;
  };
  return mergeGeometries([
    layer(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), -0.04, COLOR, 1),
    layer(chevronGeometry(0.55), -0.02, OUTLINE, 0),
    layer(chevronGeometry(), 0, COLOR, 0),
  ]);
}

const vertex = /* glsl */ `
  attribute vec3 aColor;
  attribute float aGlow;
  attribute vec2 iLight;   // how solid this arrow is, and how bright
  varying vec3 vC; varying float vG; varying vec2 vUv; varying vec2 vL;
  void main() {
    vC = aColor; vG = aGlow; vUv = uv; vL = iLight;
    vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    // (its depth a little nearer than it is: a box or a machine it passes close by does not hide its edge)
    vec4 near = projectionMatrix * vec4(mv.xy, min(mv.z + 4.0, -0.5), 1.0);
    gl_Position.z = near.z / near.w * gl_Position.w;
  }
`;
const fragment = /* glsl */ `
  uniform sampler2D map;
  varying vec3 vC; varying float vG; varying vec2 vUv; varying vec2 vL;
  void main() {
    // (premultiplied: the glow only adds light, the arrow and its outline cover)
    if (vG > 0.5) { float t = texture2D(map, vUv).a * vL.x * 0.06 * vL.y; gl_FragColor = vec4(vC * t, 0.0); }
    else gl_FragColor = vec4(vC * min(1.0, 0.75 + 0.25 * vL.y), 1.0);
    #include <colorspace_fragment>
    if (vG < 0.5) gl_FragColor = vec4(gl_FragColor.rgb * vL.x, vL.x);
  }
`;

export class GuideArrows {
  constructor(scene) {
    const geo = arrowGeometry();
    this.light = new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 2), 2);
    geo.setAttribute('iLight', this.light);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({
      uniforms: { map: { value: glowMap() } }, vertexShader: vertex, fragmentShader: fragment,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    }), COUNT);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.mesh.count = 0;
    scene.add(this.mesh);
    this.at = new THREE.Object3D();
    this.at.scale.setScalar(SIZE);
    this.flow = 0;
    this.time = 0;
  }

  // path: [{ x, z }, ...] from the player to the goal (or null: no line)
  // floorY: the height of the floor the line lies on (0: the ground; a frame's upper floors)
  // topAt(x, z, dx, dz, ahead, behind, wide): optional, the height of the highest thing under an arrow
  // when the line lies on the ground (see util/groundMap.js), so no arrow is hidden under it
  // opts: count: how many arrows long the line may be; open: the route goes on past its last point
  // (planned only so far ahead), so it does not stop short there
  update(dt, path, floorY = 0, topAt = null, { count = SHOWN, open = false } = {}) {
    this.time += dt;
    this.flow = (this.flow + dt * SPEED) % SPACING;
    this.mesh.count = 0;
    const pts = path && path.length > 1 ? path : null;
    if (!pts) return;
    // the length along the route to each corner
    const acc = [0];
    for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
    const total = acc[acc.length - 1];
    if (total <= START + (open ? 0 : STOP_SHORT)) return;
    const n = Math.min(COUNT - 1, count);
    const end = Math.min(open ? total : total - STOP_SHORT, START + n * SPACING);
    let seg = 1, k = 0;
    for (let i = 0; i <= n; i++) {
      const along = START + i * SPACING + this.flow;
      if (along >= end) break;
      while (seg < pts.length - 1 && acc[seg] < along) seg++;
      const a = pts[seg - 1], b = pts[seg];
      const t = (along - acc[seg - 1]) / (acc[seg] - acc[seg - 1] || 1);
      const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
      const l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      this.at.position.set(x, (floorY || (topAt ? topAt(x, z, (b.x - a.x) / l, (b.z - a.z) / l, AHEAD, BEHIND, WIDE) : 0)) + HEIGHT, z);
      this.at.rotation.y = Math.atan2(-(b.x - a.x), -(b.z - a.z));
      this.at.updateMatrix();
      this.mesh.setMatrixAt(k, this.at.matrix);
      // fade in near the player and out at the far end of the line; the wave of light runs ahead
      const fade = Math.max(0, Math.min(1, (along - START) / SPACING, (end - along) / SPACING));
      this.light.setXY(k, fade, 0.8 + 0.5 * Math.max(0, Math.sin(this.time * 6 - along * 0.09)));
      k++;
    }
    this.mesh.count = k;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.light.needsUpdate = true;
  }
}
