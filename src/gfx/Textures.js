import * as THREE from 'three';

// Procedural canvas textures: stud baseplates and a sky gradient. No image files.

// One tile = one stud pitch (8 world units). Use with texture.repeat = size / 8.
export function createStudTexture(baseHex, tile = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = tile;
  const g = c.getContext('2d');
  const base = new THREE.Color(baseHex);
  const css = `rgb(${Math.round(base.r * 255)},${Math.round(base.g * 255)},${Math.round(base.b * 255)})`;
  g.fillStyle = css;
  g.fillRect(0, 0, tile, tile);

  // Stud: soft shadow below, lit dome above.
  const cx = tile / 2, cy = tile / 2, r = tile * 0.3;
  const shade = g.createRadialGradient(cx, cy + 2, r * 0.2, cx, cy + 2, r + 3);
  shade.addColorStop(0, 'rgba(0,0,0,0.35)');
  shade.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = shade;
  g.beginPath(); g.arc(cx, cy + 2, r + 3, 0, Math.PI * 2); g.fill();

  const dome = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  dome.addColorStop(0, 'rgba(255,255,255,0.55)');
  dome.addColorStop(0.6, 'rgba(255,255,255,0.0)');
  dome.addColorStop(1, 'rgba(0,0,0,0.18)');
  g.fillStyle = dome;
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Vertical sky gradient, used as scene.background.
export function createSkyTexture(top = '#7fc3f2', bottom = '#fff1d0') {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, top);
  grd.addColorStop(1, bottom);
  g.fillStyle = grd;
  g.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
