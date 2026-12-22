import * as THREE from 'three';

export const PALETTE = {
  red: 0xc91a09,
  yellow: 0xf2cd37,
  blue: 0x0055bf,
  green: 0x287f46,
  road: 0x1b1d22,
  white: 0xf4f4f4,
};

const cache = new Map();
let studNormalMap = null;

// Height field: round studs on a grid of one cell per stud (cell = 64px).
// Converted to a tangent-space normal map so the studs read as relief.
function buildStudNormalMap(size = 256, studsPerSide = 4) {
  const h = new Float32Array(size * size);
  const cell = size / studsPerSide;
  const r = cell * 0.32;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const cx = (x % cell) - cell / 2;
      const cy = (y % cell) - cell / 2;
      const d = Math.hypot(cx, cy);
      h[y * size + x] = d < r ? Math.sqrt(1 - (d / r) ** 2) : 0;
    }
  }
  const data = new Uint8Array(size * size * 4);
  const strength = 3.0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const l = h[y * size + ((x - 1 + size) % size)];
      const rr = h[y * size + ((x + 1) % size)];
      const u = h[((y - 1 + size) % size) * size + x];
      const d = h[((y + 1) % size) * size + x];
      let nx = (l - rr) * strength;
      let ny = (u - d) * strength;
      const nz = 1;
      const len = Math.hypot(nx, ny, nz);
      nx /= len; ny /= len;
      const nzN = nz / len;
      data[i * 4] = (nx * 0.5 + 0.5) * 255;
      data[i * 4 + 1] = (ny * 0.5 + 0.5) * 255;
      data[i * 4 + 2] = (nzN * 0.5 + 0.5) * 255;
      data[i * 4 + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function getStudNormalMap() {
  if (!studNormalMap) studNormalMap = buildStudNormalMap();
  return studNormalMap;
}

// Returns a cached glossy ABS plastic material for a palette key.
export function createBrickMaterial(colorKey = 'red') {
  if (cache.has(colorKey)) return cache.get(colorKey);
  const color = PALETTE[colorKey];
  if (color === undefined) throw new Error(`Unknown LEGO color: ${colorKey}`);
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.0,
    roughness: 0.15,
    clearcoat: 0.3,
    clearcoatRoughness: 0.1,
    reflectivity: 0.5,
    normalMap: getStudNormalMap(),
    normalScale: new THREE.Vector2(0.6, 0.6),
  });
  cache.set(colorKey, mat);
  return mat;
}
