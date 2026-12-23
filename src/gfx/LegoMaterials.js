import * as THREE from 'three';
import { CEL } from './CelShaderEngine.js';

// Core LEGO colours plus the extra brick colours seen in the mock screenshots.
export const PALETTE = {
  // Neon Tokyo: the glowing ones are drawn unlit.
  night: 0x1d1a3a, neonPink: 0xff2bd6, neonCyan: 0x00f2fe, neonPurple: 0x9d4bff, neonGreen: 0x39ff88, neonOrange: 0xff8a1e,
  neonBlue: 0x3a6bff, neonRed: 0xff2a3d, neonYellow: 0xffe53b, neonWhite: 0xf4f8ff,
  red: 0xc91a09,
  yellow: 0xf2cd37,
  blue: 0x0055bf,
  green: 0x287f46,
  road: 0x1b1d22,
  white: 0xf4f4f4,
  black: 0x16171a,
  dark: 0x4a4f57,
  grey: 0xa0a5a9,
  tan: 0xe4cd9e,
  brown: 0x6b3f26,
  orange: 0xfe8a18,
  lime: 0x9bbf2a,
  sand: 0x7aa0b8,
  brick: 0xa8502c,
  glass: 0x7fc4ea,
  lamp: 0xffe9a0,
  purple: 0x8a3fc0,
  pink: 0xe4509a,
  // Tesla's factory paints (screen shades, matched by eye).
  teslawhite: 0xeef0f2, teslablack: 0x1c1e22, teslagrey: 0x50545a, teslasilver: 0xa6abb1, teslared: 0xa80f1e, teslablue: 0x1f3c6e, teslamarine: 0x1560bd, teslafrost: 0x93b4c8, teslasteel: 0xb9bbba,
  plain: 0xffffff,   // white base for bricks that carry their own colour
  sage: 0xb3c48c,
  olive: 0x8a9650,
  army: 0x55632f,
  rust: 0x7d3b23,
  leaf: 0x1d6b37,
  fern: 0x3f9c46,
};

const cache = new Map();

// Moulded edges: each brick box gets a thin light bevel along its top and a shadow seam elsewhere,
// so neighbouring bricks read as separate pieces. Only geometry with the `edged` attribute (Kit's
// box) is touched. It fades out with distance, where a thin line would only shimmer.
function bevel(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>
      attribute float edged;
      varying vec3 vAt;
      varying vec3 vHalf;`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vAt = vec3(0.0);
      vHalf = vec3(0.0);
      #ifdef USE_INSTANCING
        vHalf = 0.5 * edged * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vAt = 2.0 * position * vHalf;
      #endif`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>
      varying vec3 vAt;
      varying vec3 vHalf;`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      if (vHalf.x > 0.0) {
        vec3 d = vHalf - abs(vAt);   // to each pair of faces; on a face one of these is zero
        float edge = max(min(d.x, d.y), min(max(d.x, d.y), d.z));   // the middle one: to the nearest edge
        float line = (1.0 - smoothstep(${CEL ? '0.15, 0.19' : '0.08, 0.28'}, edge)) * clamp(1.4 - fwidth(edge) * 4.0, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vAt.y > vHalf.y - 0.2 ? diffuseColor.rgb * ${CEL ? '1.25 + 0.04' : '1.4 + 0.025'} : diffuseColor.rgb * ${CEL ? '0.82' : '0.55'}, line);
      }`);
}

// ABS plastic mirrors more than three's stock 4%. The spec's reflectivity of 0.85 would be 11.6%, which
// bleached the coloured roofs. This costs nothing extra, where a clearcoat over the whole city would
// light every pixel twice.
function shine(shader) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      material.specularColor = vec3(0.07);`);
}

// Same plastic for the exact colours of the LDraw models. Flat shading: they carry no normals.
export function createColorMaterial(rgb, alpha = 1) {
  const key = `${rgb}/${alpha}`;
  if (!cache.has(key)) {
    const mat = new THREE.MeshStandardMaterial({
      color: rgb, roughness: 0.25,
      flatShading: true, side: THREE.DoubleSide, transparent: alpha < 1, opacity: alpha,
    });
    mat.onBeforeCompile = shine;
    cache.set(key, mat);
  }
  return cache.get(key);
}

// Two materials for a whole model, the colour carried per point: solid parts, and see-through ones.
const vertexColored = [];
export const createVertexColorMaterial = (glass = false) => vertexColored[+glass] ??= new THREE.MeshStandardMaterial({
  vertexColors: true, roughness: 0.25, flatShading: true, side: THREE.DoubleSide,
  ...(glass && { transparent: true, forceSinglePass: true }),
});

const glossy = (shader) => { bevel(shader); shine(shader); };

// Returns a cached glossy ABS plastic material for a palette key.
export function createBrickMaterial(colorKey = 'red') {
  if (cache.has(colorKey)) return cache.get(colorKey);
  if (colorKey === 'neon') { cache.set(colorKey, new THREE.MeshBasicMaterial({ color: 0xffffff })); return cache.get(colorKey); }
  const color = PALETTE[colorKey];
  if (color === undefined) throw new Error(`Unknown LEGO color: ${colorKey}`);
  const mat = new THREE.MeshStandardMaterial({
    color,
    metalness: 0.0,
    // Not too glossy: a sharp sun reflection washed whole trees out to a pale ghost.
    roughness: colorKey === 'black' ? 0.6 : colorKey === 'plain' ? 0.3 : 0.15,
  });
  if (colorKey === 'lamp') mat.emissive.setHex(0x8a6a20);
  mat.onBeforeCompile = colorKey === 'black' ? bevel : glossy;
  cache.set(colorKey, mat);
  return mat;
}
