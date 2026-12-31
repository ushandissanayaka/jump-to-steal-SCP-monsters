// Night uplights round the starting place: from little lamps set in the ground by the shops, round
// the Battle Tower, under the anime fighters and in front of the leaderboards, soft beams of
// coloured light shine straight up, brightest at the lamp and fading as they rise, their edges soft
// (brighter where you look through more of the beam), with a slow shimmer. They fade in with the
// night and are hidden by day.
//
// Light: no real lights; every beam is one instance of a single open cone, so all of them are one
// draw call.

import * as THREE from 'three';

const vertex = /* glsl */ `
  attribute vec3 aPos;
  attribute vec3 aSize;     // (bottom radius, height, top radius)
  attribute vec3 aColor;
  attribute float aSeed;
  varying float vV;
  varying vec3 vColor;
  varying float vSeed;
  varying vec3 vN;
  varying vec3 vView;
  void main() {
    vV = position.y;                       // 0 at the lamp .. 1 at the top
    vColor = aColor;
    vSeed = aSeed;
    float r = mix(aSize.x, aSize.z, position.y);
    vec3 p = aPos + vec3(position.x * r, position.y * aSize.y, position.z * r);
    vec4 mv = viewMatrix * vec4(p, 1.0);
    vN = normalize((viewMatrix * vec4(normal, 0.0)).xyz);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const fragment = /* glsl */ `
  uniform float uNight;
  uniform float uTime;
  varying float vV;
  varying vec3 vColor;
  varying float vSeed;
  varying vec3 vN;
  varying vec3 vView;
  void main() {
    float edge = pow(abs(dot(vN, vView)), 1.4);          // (soft edges)
    float fade = pow(1.0 - vV, 1.7) * smoothstep(0.0, 0.03, vV);
    float shimmer = 0.85 + 0.15 * sin(uTime * 1.7 + vSeed * 12.0 + vV * 6.0);
    float k = edge * fade * shimmer * uNight * 0.55;
    gl_FragColor = vec4(vColor * k, 1.0);
  }
`;

export class Uplights {
  // beams: [{ x, y, z, r0, h, r1, color }]
  constructor(scene, beams) {
    const cone = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true);
    cone.translate(0, 0.5, 0);
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = cone.index;
    geo.setAttribute('position', cone.getAttribute('position'));
    geo.setAttribute('normal', cone.getAttribute('normal'));
    const n = beams.length;
    const pos = new Float32Array(n * 3), size = new Float32Array(n * 3), col = new Float32Array(n * 3), seed = new Float32Array(n);
    const c = new THREE.Color();
    beams.forEach((b, i) => {
      pos.set([b.x, b.y || 0.2, b.z], i * 3);
      size.set([b.r0, b.h, b.r1], i * 3);
      c.set(b.color);
      col.set([c.r, c.g, c.b], i * 3);
      seed[i] = (i * 0.37) % 1;
    });
    geo.setAttribute('aPos', new THREE.InstancedBufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.InstancedBufferAttribute(size, 3));
    geo.setAttribute('aColor', new THREE.InstancedBufferAttribute(col, 3));
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1));
    geo.instanceCount = n;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: { uNight: { value: 0 }, uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false,
    });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 3;
    scene.add(this.mesh);
  }

  // night: 0 by day .. 1 at night
  update(time, night = 0) {
    const k = Math.max(0, Math.min(1, (night - 0.15) / 0.55));
    this.mesh.visible = k > 0.01;
    this.mat.uniforms.uNight.value = k;
    this.mat.uniforms.uTime.value = time;
  }
}
