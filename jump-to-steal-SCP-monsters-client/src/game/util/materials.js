import * as THREE from 'three';
import { studTexture } from './textures.js';
import { WORLD } from '../../shared/gameData.js';

let voxel = null;

// Shared by every Voxels mesh: vertex colors over the stud pattern.
export function voxelMaterial() {
  voxel ??= new THREE.MeshLambertMaterial({ vertexColors: true, map: studTexture() });
  return voxel;
}

export const lambert = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });

// ---------------------------------------------------------------- snow lying on the world
// how much of the world's upward faces is white: 0 none .. 1 (set by DayNightSystem in the snow time)
export const snowCover = { value: 0 };

// ---------------------------------------------------------------- the dream smoke's light
// The smoke high over the whole game (see DreamSmoke) lights what is under it, in its own colours.
export const smokeTime = { value: 0 };
export const smokeGlow = { value: 0 };
// (black, ash, dark red, and orange with yellow)
// the smoke's colour over a place (x, z), melting from one to the next with time; add: further round the colours
export const SMOKE_COLOR = /* glsl */ `
  vec3 smokeColor(vec2 at, float t, float add) {
    float h = fract(t * 0.022 + at.y * 0.0013 + at.x * 0.0009 + add) * 6.0, f = smoothstep(0.0, 1.0, fract(h));
    vec3 coal = vec3(0.035, 0.028, 0.032), ash = vec3(0.29, 0.27, 0.27), blood = vec3(0.50, 0.045, 0.03), fire = vec3(0.96, 0.36, 0.05), gold = vec3(1.00, 0.70, 0.16);
    if (h < 1.0) return mix(coal, ash, f);
    if (h < 2.0) return mix(ash, coal, f);
    if (h < 3.0) return mix(coal, blood, f);
    if (h < 4.0) return mix(blood, mix(fire, gold, 0.35), f);
    if (h < 5.0) return mix(mix(fire, gold, 0.35), blood, f);
    return mix(blood, coal, f);
  }
`;
const SMOKE_LIGHT = /* glsl */ `
  uniform float uSmokeTime, uSmokeGlow;
  ${SMOKE_COLOR}
  vec3 smokeLight(vec3 p, float up) {
    float ax = abs(p.x);
    if (ax > ${(WORLD.halfX + 60).toFixed(1)}) return vec3(0.0);   // (World 2 has no smoke)
    // pools of it wander over the ground as the smoke above folds and thins
    float pool = snowNoise(p.xz * 0.012 + vec2(uSmokeTime * 0.05, -uSmokeTime * 0.08)) * 0.65 + snowNoise(p.xz * 0.034 + vec2(-uSmokeTime * 0.11, -uSmokeTime * 0.16)) * 0.35;
    return smokeColor(p.xz, uSmokeTime, 0.12) * (0.16 + 0.95 * smoothstep(0.3, 0.8, pool)) * uSmokeGlow * (0.5 + 0.5 * clamp(up, 0.0, 1.0));
  }
`;

// Lets snow settle on a material's upward faces: in patches at first, then all over, a little of the
// colour under it still showing through (so every stage keeps its look). Nothing extra is drawn.
export function snowy(material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSnowCover = snowCover;
    shader.uniforms.uSmokeTime = smokeTime;
    shader.uniforms.uSmokeGlow = smokeGlow;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSnowP;\nvarying float vSnowUp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vSnowP = (modelMatrix * vec4(position, 1.0)).xyz;
        vSnowUp = normalize(mat3(modelMatrix) * normal).y;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uSnowCover;
        varying vec3 vSnowP;
        varying float vSnowUp;
        float snowHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float snowNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(snowHash(i), snowHash(i + vec2(1, 0)), f.x), mix(snowHash(i + vec2(0, 1)), snowHash(i + vec2(1, 1)), f.x), f.y);
        }
        ${SMOKE_LIGHT}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += (diffuseColor.rgb * 0.8 + 0.17) * smokeLight(vSnowP, vSnowUp);')
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (uSnowCover > 0.001 && vSnowUp > 0.55) {
          vec2 sq = vSnowP.xz + 4096.0;   // (never under 0: no seam down the middle of the map)
          float drift = snowNoise(sq * 0.07) * 0.65 + snowNoise(sq * 0.31) * 0.35;
          float lies = smoothstep(drift * 0.75, drift * 0.75 + 0.25, uSnowCover) * smoothstep(0.55, 0.85, vSnowUp);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.40, 0.51, 0.72), vec3(0.70, 0.76, 0.86), drift), lies * (0.82 + 0.14 * drift));
        }`);
  };
  return material;
}

let snowyVoxel = null;
// the voxel material for the parts of the world snow settles on (the ground, the track, the hills)
export function snowyVoxelMaterial() {
  snowyVoxel ??= snowy(new THREE.MeshLambertMaterial({ vertexColors: true, map: studTexture() }));
  return snowyVoxel;
}

// ---------------------------------------------------------------- the walls' mist
// Things that stay in sight far past the draw distance (the walls). The ordinary mist
// only lies round their feet: higher up they are clear, and fade out slowly towards uMistFar, where they
// stop being drawn. Their geometry carries aUp: each point's height over the floor there.
export const mistFar = { value: 1800 };
export const setMistReach = (far) => { mistFar.value = far; };
export function misty(material) {
  snowy(material);
  const snow = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    snow(shader, renderer);
    shader.uniforms.uMistFar = mistFar;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aUp;\nvarying float vUp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = aUp;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uMistFar;\nvarying float vUp;')
      .replace('#include <fog_fragment>', `#ifdef USE_FOG
        float low = smoothstep(fogNear, fogFar, vFogDepth) * (1.0 - smoothstep(12.0, 74.0, vUp));
        float off = smoothstep(uMistFar * 0.16, uMistFar * 0.96, vFogDepth);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, max(low, off));
      #endif`);
  };
  material.customProgramCacheKey = () => 'misty';
  return material;
}
let mistyVoxel = null;
export function mistyVoxelMaterial() {
  mistyVoxel ??= misty(new THREE.MeshLambertMaterial({ vertexColors: true, map: studTexture() }));
  return mistyVoxel;
}
