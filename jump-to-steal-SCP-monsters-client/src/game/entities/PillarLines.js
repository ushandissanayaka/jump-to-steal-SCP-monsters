// The highlight lines on a frame's pillars (see Frame.buildPillars): neon strips with a wave of light
// running up them, and a soft glow round them, brighter at night. A frame's lines are two meshes.
//
// The materials are shared by every frame: dispose only the geometries.

import * as THREE from 'three';

const uTime = { value: 0 }, uNight = { value: 0 };
let _line = null, _aura = null;

// once a frame (night: 0 by day .. 1 at night)
export function tickPillarLines(time, night) {
  uTime.value = time;
  uNight.value = night;
}

const vertex = /* glsl */ `
  varying vec3 vC;
  varying float vY;
  #include <fog_pars_vertex>
  void main() {
    vC = color;
    vY = position.y;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;
const material = (aura) => new THREE.ShaderMaterial({
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime, uNight },
  vertexShader: vertex,
  fragmentShader: /* glsl */ `
    uniform float uTime;
    uniform float uNight;
    varying vec3 vC;
    varying float vY;
    #include <fog_pars_fragment>
    void main() {
      // the wave: a bright head going up with a tail fading out under it
      float f = fract(vY / 42.0 - uTime * 0.45), w = pow(f, 4.0) * (1.0 - smoothstep(0.86, 1.0, f));
      ${aura
    ? 'gl_FragColor = vec4(vC, 0.12 + 0.14 * uNight + 0.3 * w);\n#ifdef USE_FOG\n#ifdef FOG_EXP2\ngl_FragColor.a *= exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);\n#else\ngl_FragColor.a *= 1.0 - smoothstep(fogNear, fogFar, vFogDepth);\n#endif\n#endif'
    : 'gl_FragColor = vec4(mix(vC, vec3(1.0), 0.08 + 0.7 * w), 1.0);'}
      #include <colorspace_fragment>
      ${aura ? '' : '#include <fog_fragment>'}
    }
  `,
  vertexColors: true, fog: true,
  ...(aura ? { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } : null),
});

// lines, aura: Voxels
export function pillarLines(lines, aura) {
  const group = new THREE.Group();
  const a = new THREE.Mesh(aura.geometry(), (_aura ??= material(true)));
  a.renderOrder = 2;
  group.add(new THREE.Mesh(lines.geometry(), (_line ??= material(false))), a);
  return group;
}
