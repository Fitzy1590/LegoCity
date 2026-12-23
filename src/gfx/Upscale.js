import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// AMD FidelityFX Super Resolution 1.0, as two WebGL2 passes over the finished (tone mapped) picture:
// EASU rebuilds edges at screen size, RCAS sharpens. Ported from three.js's FSR1Node.js (MIT).
// FSR 1 is (c) Advanced Micro Devices, MIT licence.
const vertexShader = /* glsl */`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const EASU = /* glsl */`
  uniform sampler2D tDiffuse;
  uniform vec2 used;   // the part of the picture in use, in pixels
  varying vec2 vUv;
  ivec2 ip, last;
  vec3 tap(int x, int y) { return texelFetch(tDiffuse, clamp(ip + ivec2(x, y), ivec2(0), last), 0).rgb; }
  float luma(vec3 s) { return s.r * 0.5 + s.g + s.b * 0.5; }
  // Edge direction and length for one bilinear quadrant.
  void edge(inout vec2 dir, inout float len, float w, float a, float b, float c, float d, float e) {
    float lx = d - b, ly = e - a;
    float sx = clamp(abs(lx) / max(max(abs(d - c), abs(c - b)), 1.0 / 65536.0), 0.0, 1.0);
    float sy = clamp(abs(ly) / max(max(abs(e - c), abs(c - a)), 1.0 / 65536.0), 0.0, 1.0);
    dir += vec2(lx, ly) * w;
    len += (sx * sx + sy * sy) * w;
  }
  void add(inout vec3 aC, inout float aW, vec2 off, vec2 dir, vec2 len2, float lob, float clp, vec3 colour) {
    vec2 v = vec2(dot(off, dir), dot(off, vec2(-dir.y, dir.x))) * len2;
    float d2 = min(dot(v, v), clp);
    float wB = 0.4 * d2 - 1.0, wA = lob * d2 - 1.0;
    float w = (25.0 / 16.0 * wB * wB - (25.0 / 16.0 - 1.0)) * (wA * wA);
    aC += colour * w;
    aW += w;
  }
  void main() {
    last = ivec2(used) - 1;
    vec2 pp = vUv * used - 0.5, f = fract(pp);
    ip = ivec2(floor(pp));
    //     b c
    //   e f g h
    //   i j k l
    //     n o
    vec3 b = tap(0, -1), c = tap(1, -1);
    vec3 e = tap(-1, 0), ff = tap(0, 0), g = tap(1, 0), h = tap(2, 0);
    vec3 i = tap(-1, 1), j = tap(0, 1), k = tap(1, 1), l = tap(2, 1);
    vec3 n = tap(0, 2), o = tap(1, 2);
    float bL = luma(b), cL = luma(c), eL = luma(e), fL = luma(ff), gL = luma(g), hL = luma(h);
    float iL = luma(i), jL = luma(j), kL = luma(k), lL = luma(l), nL = luma(n), oL = luma(o);
    vec2 dir = vec2(0.0);
    float len = 0.0;
    edge(dir, len, (1.0 - f.x) * (1.0 - f.y), bL, eL, fL, gL, jL);
    edge(dir, len, f.x * (1.0 - f.y), cL, fL, gL, hL, kL);
    edge(dir, len, (1.0 - f.x) * f.y, fL, iL, jL, kL, nL);
    edge(dir, len, f.x * f.y, gL, jL, kL, lL, oL);
    float sq = dot(dir, dir);
    dir = sq < 1.0 / 32768.0 ? vec2(1.0, 0.0) : dir * inversesqrt(sq);
    len *= 0.5;
    len *= len;
    float stretch = dot(dir, dir) / max(abs(dir.x), abs(dir.y));
    vec2 len2 = vec2(1.0 + (stretch - 1.0) * len, 1.0 - 0.5 * len);
    float lob = 0.5 + (0.25 - 0.04 - 0.5) * len, clp = 1.0 / lob;
    vec3 aC = vec3(0.0);
    float aW = 0.0;
    add(aC, aW, vec2(0.0, -1.0) - f, dir, len2, lob, clp, b);
    add(aC, aW, vec2(1.0, -1.0) - f, dir, len2, lob, clp, c);
    add(aC, aW, vec2(-1.0, 0.0) - f, dir, len2, lob, clp, e);
    add(aC, aW, -f, dir, len2, lob, clp, ff);
    add(aC, aW, vec2(1.0, 0.0) - f, dir, len2, lob, clp, g);
    add(aC, aW, vec2(2.0, 0.0) - f, dir, len2, lob, clp, h);
    add(aC, aW, vec2(-1.0, 1.0) - f, dir, len2, lob, clp, i);
    add(aC, aW, vec2(0.0, 1.0) - f, dir, len2, lob, clp, j);
    add(aC, aW, vec2(1.0, 1.0) - f, dir, len2, lob, clp, k);
    add(aC, aW, vec2(2.0, 1.0) - f, dir, len2, lob, clp, l);
    add(aC, aW, vec2(0.0, 2.0) - f, dir, len2, lob, clp, n);
    add(aC, aW, vec2(1.0, 2.0) - f, dir, len2, lob, clp, o);
    // No ringing: stay inside the four nearest samples.
    vec3 lo = min(min(ff, g), min(j, k)), hi = max(max(ff, g), max(j, k));
    gl_FragColor = vec4(clamp(aC / aW, lo, hi), 1.0);
  }`;

const RCAS = /* glsl */`
  uniform sampler2D tDiffuse;
  uniform float con;   // 2 ^ -sharpness
  void main() {
    ivec2 p = ivec2(gl_FragCoord.xy), last = textureSize(tDiffuse, 0) - 1;
    vec3 e = texelFetch(tDiffuse, p, 0).rgb;
    vec3 b = texelFetch(tDiffuse, max(p - ivec2(0, 1), ivec2(0)), 0).rgb;
    vec3 d = texelFetch(tDiffuse, max(p - ivec2(1, 0), ivec2(0)), 0).rgb;
    vec3 f = texelFetch(tDiffuse, min(p + ivec2(1, 0), last), 0).rgb;
    vec3 h = texelFetch(tDiffuse, min(p + ivec2(0, 1), last), 0).rgb;
    vec3 mn = min(min(b, d), min(f, h)), mx = max(max(b, d), max(f, h));
    vec3 hitMin = min(mn, e) / max(mx * 4.0, 1.0 / 65536.0);
    vec3 hitMax = (1.0 - max(mx, e)) / min(mn * 4.0 - 4.0, -1.0 / 65536.0);
    vec3 l3 = max(-hitMin, hitMax);
    float lobe = max(-(0.25 - 1.0 / 16.0), min(max(l3.r, max(l3.g, l3.b)), 0.0)) * con;
    gl_FragColor = vec4(((b + d + f + h) * lobe + e) / (4.0 * lobe + 1.0), 1.0);
  }`;

export function createUpscaler() {
  const rt = () => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const small = rt(), big = rt();
  const pass = (fragmentShader, uniforms) => new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms }));
  const used = { value: new THREE.Vector2() };
  const easu = pass(EASU, { tDiffuse: { value: small.texture }, used });
  const rcas = pass(RCAS, { tDiffuse: { value: big.texture }, con: { value: 2 ** -0.2 } });

  // `small` is where the caller draws the graded picture; run() then puts it on the screen.
  function run(renderer) {
    renderer.setRenderTarget(big);
    easu.render(renderer);
    renderer.setRenderTarget(null);
    rcas.render(renderer);
  }
  // The caller sizes `small`.
  function setSize(w, h, outW, outH) {
    used.value.set(w, h);
    big.setSize(outW, outH);
  }
  return { small, setSize, run };
}
