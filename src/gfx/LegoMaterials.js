import * as THREE from 'three';

// Core LEGO colours plus the extra brick colours seen in the mock screenshots.
export const PALETTE = {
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
  plain: 0xffffff,   // white base for bricks that carry their own colour
  sage: 0xb3c48c,
  olive: 0x8a9650,
  rust: 0x7d3b23,
};

const cache = new Map();

// Same plastic for the exact colours of the LDraw models. Flat shading: they carry no normals.
export function createColorMaterial(rgb, alpha = 1) {
  const key = `${rgb}/${alpha}`;
  if (!cache.has(key)) {
    cache.set(key, new THREE.MeshStandardMaterial({
      color: rgb, roughness: 0.25,
      flatShading: true, side: THREE.DoubleSide, transparent: alpha < 1, opacity: alpha,
    }));
  }
  return cache.get(key);
}

// Returns a cached glossy ABS plastic material for a palette key.
export function createBrickMaterial(colorKey = 'red') {
  if (cache.has(colorKey)) return cache.get(colorKey);
  const color = PALETTE[colorKey];
  if (color === undefined) throw new Error(`Unknown LEGO color: ${colorKey}`);
  const mat = new THREE.MeshStandardMaterial({
    color,
    metalness: 0.0,
    // Not too glossy: a sharp sun reflection washed whole trees out to a pale ghost.
    roughness: colorKey === 'black' ? 0.6 : colorKey === 'plain' ? 0.3 : 0.15,
  });
  if (colorKey === 'lamp') mat.emissive.setHex(0x8a6a20);
  cache.set(colorKey, mat);
  return mat;
}
