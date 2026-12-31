// The sky dome over the hub: always dark. By day black and ash over a glowing red horizon, a burning orange
// evening, an ash grey sky while it snows, and a black night with stars and a big moon. All of it is drawn in the dome's own shader,
// so it adds no meshes. DayNightSystem drives setMix(evening, night, snow) and setCelestial().

import * as THREE from 'three';
import { WORLD } from '../../shared/gameData.js';
import { STAGE_STARTS, STAGE_UPPERS, stageHeight } from '../util/trackHeight.js';

// The moon always stands above everything on the track, however high you climb: its height in the
// sky follows the tallest thing ahead of the camera (the stages' climbing walls and upper parts and
// the end wall, each a little taller than it is for the side walls on it), plus a margin, never
// lower than it hangs from the hub and never so high it leaves the view.
const MOON_MIN = 27 * Math.PI / 180;
const MOON_MAX = 64 * Math.PI / 180;
const MOON_OVER = 9 * Math.PI / 180;     // how far over the skyline it stays
const SKYLINE = (() => {
  const pts = [];
  STAGE_STARTS.forEach((z, i) => {
    pts.push([z, stageHeight(i) + 30]);                       // the top of the wall up onto the stage
    const up = STAGE_UPPERS[i + 1];
    if (up) pts.push([up.z, up.y + 30]);                      // its upper part (and the walls on it)
  });
  const last = STAGE_UPPERS[STAGE_STARTS.length];
  pts.push([WORLD.alleyEnd - 10, (last?.y || 0) + 75]);        // the end wall
  return pts;
})();

const fragment = /* glsl */ `
  varying vec3 vDir;
  uniform float uTime;
  uniform float uEvening;  // 0..1
  uniform float uNight;    // 0..1
  uniform float uSnow;     // 0..1: snow clouds over the whole sky
  uniform vec3 uSunDir;
  uniform vec3 uMoonDir;
  uniform int uFine;       // how finely its clouds are drawn: 5 .. 2 on weak devices

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { if (i >= uFine) { v += a * 0.98; break; } v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }

  void main() {
    vec3 dir = normalize(vDir);
    // mirrored below the horizon, so past the walls there is only open sky (blue with clouds), no ground
    float ay = abs(dir.y);
    float up = clamp(ay, 0.0, 1.0);

    // day: a red glow low down (the mist's colour: see LIGHT in DayNightSystem), dark ash over it, black overhead (linear values)
    vec3 dayH = vec3(0.065, 0.0144, 0.0103);
    vec3 dayM = vec3(0.030, 0.012, 0.011);
    vec3 dayZ = vec3(0.007, 0.005, 0.006);
    vec3 day = mix(dayH, dayM, smoothstep(0.0, 0.18, up));
    day = mix(day, dayZ, smoothstep(0.15, 0.7, up));

    // evening: orange horizon, red middle, black top; brighter on the sun's side
    float sunSide = clamp(dot(normalize(dir.xz + 1e-4), normalize(uSunDir.xz + 1e-4)) * 0.5 + 0.5, 0.0, 1.0);
    vec3 eveH = mix(vec3(0.30, 0.055, 0.018), vec3(0.62, 0.19, 0.03), sunSide);
    vec3 eveM = vec3(0.16, 0.022, 0.014);
    vec3 eveZ = vec3(0.012, 0.007, 0.008);
    vec3 eve = mix(eveH, eveM, smoothstep(0.0, 0.25, up));
    eve = mix(eve, eveZ, smoothstep(0.2, 0.9, up));

    vec3 color = mix(day, eve, uEvening);

    // the sun with a warm halo (bigger and redder in the evening)
    float sd = acos(clamp(dot(dir, uSunDir), -1.0, 1.0));
    float size = mix(0.045, 0.07, uEvening);
    vec3 sunCol = mix(vec3(1.0, 0.50, 0.12), vec3(1.0, 0.34, 0.08), uEvening);
    vec3 sun = sunCol * smoothstep(size, size - 0.006, sd)
      + mix(vec3(0.55, 0.16, 0.04), vec3(0.7, 0.18, 0.05), uEvening) * (exp(-sd * 8.0) * 0.6 + exp(-sd * 2.5) * 0.25 * (0.5 + uEvening));
    color += sun * (1.0 - uNight) * (1.0 - uSnow * 0.75);

    // clouds: ash and black, lit red underneath in the evening
    if (ay > 0.005) {
      vec2 uv = dir.xz / (ay + 0.2) * 1.4 + vec2(uTime * 0.01, uTime * 0.004);
      float n = fbm(uv);
      float cloud = smoothstep(0.5, 0.74, n);
      float shade = smoothstep(0.5, 0.9, fbm(uv + 0.35));
      vec3 cDay = mix(vec3(0.075, 0.062, 0.062), vec3(0.018, 0.014, 0.015), shade);
      vec3 cEve = mix(vec3(0.34, 0.09, 0.03), vec3(0.05, 0.016, 0.014), shade);
      vec3 cNight = mix(vec3(0.05, 0.042, 0.044), vec3(0.018, 0.015, 0.017), shade);
      vec3 cc = mix(mix(cDay, cEve, uEvening), cNight, uNight);
      color = mix(color, cc, cloud * smoothstep(0.005, 0.12, ay) * 0.95 * (1.0 - uNight * 0.85));   // (a clear night: the moon and the green haze show)
    }

    // the snow clouds: a soft ash grey cover (red at dusk), lighter low down
    if (uSnow > 0.001 && uNight < 0.999) {
      vec2 suv = dir.xz / (ay + 0.35) * 0.9 + vec2(uTime * 0.008, uTime * 0.003);
      vec3 milk = mix(vec3(0.056, 0.045, 0.045), vec3(0.022, 0.019, 0.021), smoothstep(0.0, 0.75, up));
      milk = mix(milk, vec3(0.13, 0.115, 0.118), smoothstep(0.42, 0.75, fbm(suv)) * 0.6);
      milk = mix(milk, eve * 0.8, uEvening * 0.7);
      color = mix(color, milk, uSnow * 0.92);
    }

    if (uNight > 0.001) {
      // the night sky: black, a little red low down near the horizon
      vec3 night = mix(vec3(0.040, 0.014, 0.010), vec3(0.005, 0.004, 0.005), pow(up, 0.45));
      // stars in three layers: a few big bright ones, more middling ones and a dust of faint ones,
      // some a little blue, some a little warm, each twinkling gently at its own pace
      vec2 sph = vec2(atan(dir.x, dir.z), asin(clamp(dir.y, -1.0, 1.0)));
      vec3 stars = vec3(0.0);
      for (int L = 0; L < 3; L++) {
        float fl = float(L);
        vec2 sp = sph * (55.0 + fl * 75.0);
        vec2 cell = floor(sp);
        float h = hash(cell + fl * 17.3);
        vec2 off = vec2(hash(cell + 7.3 + fl), hash(cell + 3.1 + fl)) * 0.6 + 0.2;
        float thr = 0.985 - fl * 0.02;
        float size = 0.13 - fl * 0.03;
        float st = step(thr, h) * smoothstep(size, 0.0, length(fract(sp) - off));
        st *= (1.0 - fl * 0.3) * (0.7 + 0.3 * sin(uTime * (1.2 + h * 2.5) + h * 60.0));
        vec3 tint = mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.9, 0.75), hash(cell + 9.1));
        stars += tint * st;
      }
      night += stars * smoothstep(0.03, 0.2, ay);
      color = mix(color, night, uNight);

      // the moon: a real-looking full moon. Its face is lit like a ball (a little darker towards
      // the rim), with the big grey "seas", craters great and small and bright specks; a soft halo
      // of light round it fades smoothly out into the sky (no dark ring at the edge)
      const float R = 0.15;                                   // its size in the sky (radians)
      float md = acos(clamp(dot(dir, uMoonDir), -1.0, 1.0));
      vec3 t1 = normalize(cross(uMoonDir, vec3(0.0, 1.0, 0.0)));
      vec3 t2 = cross(t1, uMoonDir);
      vec2 q = vec2(dot(dir, t1), dot(dir, t2)) / sin(R);    // -1..1 across the face
      float r = length(q);
      float disc = 1.0 - smoothstep(0.975, 1.0, r);           // (a soft, anti-aliased edge)
      float zz = sqrt(max(0.0, 1.0 - r * r));
      float seas = 0.0, craters = 0.0, specks = 0.0;
      if (disc > 0.0) {                                       // (only on its face: the noise is costly)
        seas = smoothstep(0.42, 0.68, fbm(q * 1.5 + vec2(2.3, 5.1)));
        craters = smoothstep(0.56, 0.78, fbm(q * 6.5 + 11.0));
        specks = smoothstep(0.62, 0.82, fbm(q * 15.0 + 3.7));
      }
      vec3 surf = vec3(0.95, 0.93, 0.88);
      surf *= 1.0 - seas * 0.34;
      surf *= 1.0 - craters * 0.16;
      surf += vec3(0.06) * specks;
      surf *= mix(0.58, 1.0, pow(zz, 0.5));                   // darker towards the rim
      float halo = exp(-max(md - R, 0.0) * 10.0) * 0.32 + exp(-md * 2.6) * 0.1;
      vec3 sky = color + vec3(0.6, 0.66, 0.82) * halo * uNight;
      color = mix(sky, surf, disc * uNight);
    }
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

// p 0..1 across the sky from east to west, leaning north (over the alley).
function arc(p, out = new THREE.Vector3(), low = 0) {
  const a = (0.08 + p * 0.84) * Math.PI;
  return out.set(Math.cos(a), 0.04 + Math.sin(a) * (0.75 - low), -0.6).normalize();
}

export class Sky {
  constructor() {
    this.material = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: true,    // (drawn after everything solid: only where the sky really shows, a third of the work)
      uniforms: {
        uTime: { value: 0 },
        uEvening: { value: 0 },
        uNight: { value: 0 },
        uSnow: { value: 0 },
        uFine: { value: 5 },
        uSunDir: { value: arc(0.3) },
        uMoonDir: { value: arc(0.5) },

      },
      // z = w pins the dome to the far plane so it is never clipped
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }',
      fragmentShader: fragment,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(2600, 32, 20), this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1000;   // (last of the solid things; whatever is see-through comes after it anyway)
    this.moonP = 0.5;
    this.moonElev = MOON_MIN;
  }

  setLevel(level) { this.material.uniforms.uFine.value = { rescue: 2, lite: 3, low: 3, medium: 4 }[level] || 5; }

  setMix(evening, night, snow = 0) {
    this.material.uniforms.uEvening.value = evening;
    this.material.uniforms.uNight.value = night;
    this.material.uniforms.uSnow.value = snow;
  }

  // sunP: 0..1 how far the sun has crossed (it reaches the horizon at the end of the evening);
  // moonP: 0..1 through the night.
  setCelestial(sunP, moonP) {
    arc(sunP, this.material.uniforms.uSunDir.value);
    // the moon hangs over the track (like the video): up and a little to the right as you look
    // north up the track from the hub, drifting only a little through the night so it stays in view
    this.moonP = moonP;
    this.placeMoon();
  }

  // (up at moonElev, plus a little rise and fall through the night)
  placeMoon() {
    const x = 0.32 + (this.moonP - 0.5) * 0.18;
    const elev = this.moonElev + Math.sin(this.moonP * Math.PI) * 0.03;
    this.material.uniforms.uMoonDir.value.set(x, Math.tan(elev) * Math.hypot(x, 1), -1).normalize();
  }

  // how high the moon has to stand to be over everything ahead of a camera at p
  moonTarget(p) {
    let best = MOON_MIN - MOON_OVER;
    for (const [z, y] of SKYLINE) {
      const d = p.z - z;
      if (d < 4) continue;                                     // (behind the camera)
      best = Math.max(best, Math.atan2(y - p.y, d));
    }
    return Math.min(MOON_MAX, Math.max(MOON_MIN, best + MOON_OVER));
  }

  get sunDir() { return this.material.uniforms.uSunDir.value; }

  update(dt, cameraPosition) {
    this.material.uniforms.uTime.value += dt;
    this.mesh.position.copy(cameraPosition);
    // the moon rises smoothly to stay over the skyline ahead
    this.moonElev += (this.moonTarget(cameraPosition) - this.moonElev) * Math.min(1, dt * 1.5);
    this.placeMoon();
  }
}
