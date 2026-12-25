import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// The graphics spec, and where each part lives:
// 1. ABS plastic: `shine` in LegoMaterials.js; the driven vehicle's clearcoat in LegoPerformanceEngine.js.
//    Studio reflections and the one sun with its shadow map: SceneSetup.js.
// 2. Tilt-shift and bloom: SceneSetup.js. Contact shadows: below. They share the depth of the one
//    picture already drawn; the stock SSAO and Bokeh passes would draw the whole city again for it.
// 3. Device tiers: below. Adaptive.js still sets the resolution from real frame times.

// HIGH, MEDIUM or LOW from the graphics chip, memory and cores. A phone or tablet is never HIGH: the
// heavy effects are the player's own choice there (menu > EFFECTS).
// An iPad calls itself a Mac, but a Mac has no touch screen.
export const isMobile = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
  || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

export function detectTier(gl) {
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  const memory = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
  const mobile = isMobile();
  if (/SwiftShader|llvmpipe|Basic Render/i.test(gpu) || memory < 3 || cores < 4) return 'LOW';
  return !mobile && /NVIDIA|GeForce|Radeon|Apple|Arc/i.test(gpu) ? 'HIGH' : 'MEDIUM';
}

const KEY = 'legocity.effects';
// The EFFECTS button: on by default for HIGH only, then whatever the player last chose.
export function createEffectsSwitch(tier, onChange) {
  let on = tier === 'HIGH';
  try { on = JSON.parse(localStorage.getItem(KEY)) ?? on; } catch { /* private mode */ }
  const button = document.getElementById('effects');
  const show = () => { button.classList.toggle('off', !on); button.setAttribute('aria-pressed', on); };
  button.addEventListener('click', () => {
    on = !on;
    try { localStorage.setItem(KEY, on); } catch { /* private mode */ }
    show();
    onChange(on);
  });
  show();
  return on;
}

const vertexShader = /* glsl */`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const OCCLUSION = /* glsl */`
  uniform highp sampler2D tDepth;
  uniform vec2 lens;     // tangents of half the view angle, across and up
  uniform vec2 range;    // camera near and far
  uniform vec2 texel;
  varying vec2 vUv;
  const float RADIUS = 4.0;
  vec3 at(vec2 uv) {
    float d = texture2D(tDepth, uv).r;
    float z = range.x * range.y / (range.y - d * (range.y - range.x));
    return vec3((uv * 2.0 - 1.0) * lens * z, -z);
  }
  void main() {
    vec3 p = at(vUv);
    float fade = 1.0 - smoothstep(150.0, 300.0, -p.z);
    if (fade <= 0.0) { gl_FragColor = vec4(1.0, -p.z, 0.0, 1.0); return; }
    // The surface's own slope, from whichever neighbour is nearer in depth, so edges stay clean.
    vec3 r = at(vUv + vec2(texel.x, 0.0)) - p, l = p - at(vUv - vec2(texel.x, 0.0));
    vec3 u = at(vUv + vec2(0.0, texel.y)) - p, d = p - at(vUv - vec2(0.0, texel.y));
    vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
    // A 4 by 4 pattern of turns, which the blur below averages out exactly.
    vec2 cell = mod(floor(gl_FragCoord.xy), 4.0);
    float turn = mod(cell.x * 4.0 + cell.y * 7.0 + cell.x * cell.y * 3.0, 16.0) / 16.0;
    vec2 reach = min(RADIUS / (-p.z * lens * 2.0), vec2(0.12));
    float shade = 0.0;
    for (int i = 0; i < 10; i++) {
      float t = (float(i) + 0.5 + turn * 0.5) / 10.5, a = float(i) * 2.39996 + turn * 6.28319;
      vec3 v = at(vUv + vec2(cos(a), sin(a)) * t * reach) - p;
      float far = dot(v, v);
      shade += max(0.0, (dot(v, n) - 0.02 - 0.001 * -p.z) / sqrt(far + 0.01) - 0.04) * max(0.0, 1.0 - far / (RADIUS * RADIUS));
    }
    gl_FragColor = vec4(mix(1.0, clamp(1.0 - shade * 0.7, 0.3, 1.0), fade), -p.z, 0.0, 1.0);
  }`;

const APPLY = /* glsl */`
  uniform highp sampler2D tShade;
  uniform highp sampler2D tDepth;
  uniform vec2 range;
  varying vec2 vUv;
  void main() {
    float d = texture2D(tDepth, vUv).r;
    float z = range.x * range.y / (range.y - d * (range.y - range.x));
    if (z > 300.0) discard;
    ivec2 size = textureSize(tShade, 0), p = ivec2(vUv * vec2(size) - 1.5);
    float sum = 0.0, total = 0.0;
    for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) {
      vec2 s = texelFetch(tShade, clamp(p + ivec2(x, y), ivec2(0), size - 1), 0).rg;
      float w = max(0.001, 1.0 - abs(s.g - z) / (0.5 + 0.02 * z));   // not across an edge
      sum += s.r * w;
      total += w;
    }
    gl_FragColor = vec4(vec3(sum / total), 1.0);
  }`;

// Soft dark contact lines where bricks meet, worked out at half size from the picture's own depth and
// multiplied into it.
export function createContactShadows() {
  const half = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const range = { value: new THREE.Vector2() }, tDepth = { value: null };
  const lens = { value: new THREE.Vector2() }, texel = { value: new THREE.Vector2() };
  const pass = (fragmentShader, uniforms, more) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...more }));
  const occlusion = pass(OCCLUSION, { tDepth, range, lens, texel });
  const apply = pass(APPLY, { tDepth, range, tShade: { value: half.texture } }, { blending: THREE.MultiplyBlending, transparent: true });

  function render(renderer, target, camera) {
    tDepth.value = target.depthTexture;
    range.value.set(camera.near, camera.far);
    const up = Math.tan(camera.fov * Math.PI / 360) / camera.zoom;
    lens.value.set(up * camera.aspect, up);
    texel.value.set(1 / target.width, 1 / target.height);
    renderer.setRenderTarget(half);
    occlusion.render(renderer);
    const clear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setRenderTarget(target);
    apply.render(renderer);
    renderer.autoClear = clear;
  }
  return { render, setSize: (w, h) => half.setSize(Math.ceil(w / 2), Math.ceil(h / 2)) };
}
