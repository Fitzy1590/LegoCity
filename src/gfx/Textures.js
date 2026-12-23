import * as THREE from 'three';
import { CEL } from './CelShaderEngine.js';

// Procedural canvas textures: stud baseplates and a sky gradient. No image files.

// One tile = one stud pitch (8 world units). Use with texture.repeat = size / 8.
// 1024 where there is memory to spare, so studs stay sharp close up in walking and first-person view.
const TILE = (navigator.deviceMemory || 4) >= 8 ? 1024 : 512;
const studs = new Map();   // one picture per colour and size; every patch of ground shares it
export function createStudTexture(baseHex, tile = TILE) {
  const key = `${new THREE.Color(baseHex).getHexString()}/${tile}`;
  if (!studs.has(key)) studs.set(key, paintStud(baseHex, tile));
  const tex = studs.get(key).clone();   // own repeat, same upload
  tex.needsUpdate = true;
  return tex;
}
function paintRoundStud(g, cx, cy, r, tile) {
  // Stud: soft shadow below, lit dome above.
  const shade = g.createRadialGradient(cx, cy + tile / 64, r * 0.2, cx, cy + tile / 64, r + tile / 42);
  shade.addColorStop(0, 'rgba(0,0,0,0.35)');
  shade.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = shade;
  g.beginPath(); g.arc(cx, cy + tile / 64, r + tile / 42, 0, Math.PI * 2); g.fill();

  const dome = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  dome.addColorStop(0, 'rgba(255,255,255,0.55)');
  dome.addColorStop(0.6, 'rgba(255,255,255,0.0)');
  dome.addColorStop(1, 'rgba(0,0,0,0.18)');
  g.fillStyle = dome;
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();

  // Moulding ring round the foot of the stud.
  g.lineWidth = Math.max(1, tile / 128);
  g.strokeStyle = 'rgba(0,0,0,0.22)';
  g.beginPath(); g.arc(cx, cy, r + g.lineWidth, 0.1, Math.PI - 0.1); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.35)';
  g.beginPath(); g.arc(cx, cy, r - g.lineWidth, Math.PI * 1.05, Math.PI * 1.75); g.stroke();
}

// Cartoon: one flat shade behind, one lit face.
function paintFlatStud(g, css, cx, cy, r, tile) {
  const disc = (x, y, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  disc(cx - tile * 0.03, cy + tile * 0.05, 'rgba(30,30,90,0.28)');
  disc(cx, cy, css);
  disc(cx, cy, 'rgba(255,255,255,0.13)');
  g.lineWidth = Math.max(1, tile / 128);
}

function paintStud(baseHex, tile) {
  const c = document.createElement('canvas');
  c.width = c.height = tile;
  const g = c.getContext('2d');
  const base = new THREE.Color(baseHex);
  const css = `#${base.getHexString()}`;   // getHexString converts back to sRGB
  g.fillStyle = css;
  g.fillRect(0, 0, tile, tile);

  const cx = tile / 2, cy = tile / 2, r = tile * 0.3;
  if (CEL) paintFlatStud(g, css, cx, cy, r, tile);
  else paintRoundStud(g, cx, cy, r, tile);
  // The seam between one baseplate square and the next.
  g.fillStyle = 'rgba(0,0,0,0.07)';
  g.fillRect(0, 0, tile, g.lineWidth);
  g.fillRect(0, 0, g.lineWidth, tile);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Tileable value noise, for breaking up flat ground.
let noise = null;
function noiseTexture(size = 128) {
  if (noise) return noise;
  const data = new Uint8Array(size * size * 4);
  const grid = (n) => {
    const v = Array.from({ length: n * n }, Math.random);
    const at = (x, y) => v[(y % n) * n + (x % n)];
    return (x, y) => {
      const gx = (x / size) * n, gy = (y / size) * n, x0 = gx | 0, y0 = gy | 0;
      const fx = gx - x0, fy = gy - y0;
      return (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy;
    };
  };
  const coarse = grid(8), fine = grid(64);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      data[i] = coarse(x, y) * 255;
      data[i + 1] = fine(x, y) * 255;
      data[i + 3] = 255;
    }
  }
  noise = new THREE.DataTexture(data, size, size);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.magFilter = THREE.LinearFilter;
  noise.minFilter = THREE.LinearMipmapLinearFilter;
  noise.generateMipmaps = true;
  noise.needsUpdate = true;
  return noise;
}

export const groundNoise = () => noiseTexture();

// Patchiness laid over a ground material by world position, so grass, sand, snow and tarmac are not
// one flat colour and the stud tiles stop looking stamped out. patch = broad shading, grain = speckle.
export function groundDetail(material, patch = 0.42, grain = 0.18) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tNoise = { value: noiseTexture() };
    shader.uniforms.detail = { value: new THREE.Vector2(CEL ? patch * 0.12 : patch, CEL ? 0 : grain) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGround;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = (modelMatrix * vec4(transformed, 1.0)).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tNoise;\nuniform vec2 detail;\nvarying vec2 vGround;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float broad = texture2D(tNoise, vGround / 190.0).r - 0.5;
        float speck = texture2D(tNoise, vGround / 17.0).g - 0.5;
        diffuseColor.rgb *= 1.0 + broad * detail.x + speck * detail.y;`);
  };
  return material;
}

// Sky: deep blue overhead, haze at the horizon, a warm glow round the sun and heaped clouds with
// shaded undersides. A dark top colour makes a night sky with stars instead.
export function createSkyTexture(top = '#3f97e8', bottom = '#fff1d0') {
  const c = document.createElement('canvas');
  // 4096-wide sky on devices with memory to spare.
  const big = (navigator.deviceMemory || 4) >= 8;
  const w = (c.width = big ? 4096 : 2048), h = (c.height = w / 2);
  const g = c.getContext('2d');
  const k = w / 2048;
  const night = new THREE.Color(top).getHSL({}).l < 0.2;
  // Wrapped round the world, so the horizon is the middle row and stays put as the camera tilts.
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, top);
  grd.addColorStop(0.22, top);
  grd.addColorStop(0.42, night ? top : '#8cc6f2');
  grd.addColorStop(0.5, bottom);
  grd.addColorStop(1, bottom);
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
  const puff = (x, y, r, rgb, alpha) => {
    const p = g.createRadialGradient(x, y, 0, x, y, r);
    p.addColorStop(0, `rgba(${rgb},${alpha})`);
    p.addColorStop(CEL ? 0.93 : 0.6, `rgba(${rgb},${CEL ? alpha : alpha * 0.7})`);   // cartoon clouds have hard edges
    p.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = p;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  if (night) {
    for (let i = 0; i < 700; i++) {
      g.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.7})`;
      const s = (Math.random() < 0.06 ? 3 : 1.5) * k;
      g.fillRect(Math.random() * w, Math.random() * h * 0.45, s, s);
    }
  } else if (CEL) puff(w * 0.2, h * 0.3, h * 0.05, '255,244,190', 1);   // a sun disc
  else puff(w * 0.2, h * 0.3, h * 0.22, '255,236,190', 0.7);   // the sun's glow
  // Heaped clouds: flat shaded base first, bright billows on top. Smaller and fainter near the horizon.
  for (let i = 0; i < 30; i++) {
    const cx = Math.random() * w, cy = h * (0.14 + Math.random() * 0.31);
    const size = k * (1.15 - (cy / h) * 1.6) * (0.7 + Math.random() * 0.8);
    const span = 190 * size, strength = night ? 0.09 : CEL ? 1 : 0.85;
    for (let j = 0; j < 7; j++) puff(cx + (j / 6 - 0.5) * span * 1.6, cy + 14 * size, 46 * size, CEL ? '196,220,245' : '178,200,226', CEL ? strength : strength * 0.6);
    for (let j = 0; j < 16; j++) {
      const t = Math.random() - 0.5;
      puff(cx + t * span * 1.5, cy - Math.random() * (1 - Math.abs(t) * 1.7) * 60 * size, (26 + Math.random() * 34) * size, '255,255,255', strength);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}
