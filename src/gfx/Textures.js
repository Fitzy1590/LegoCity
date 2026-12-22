import * as THREE from 'three';

// Procedural canvas textures: stud baseplates and a sky gradient. No image files.

// One tile = one stud pitch (8 world units). Use with texture.repeat = size / 8.
export function createStudTexture(baseHex, tile = 1024) {
  const c = document.createElement('canvas');
  c.width = c.height = tile;
  const g = c.getContext('2d');
  const base = new THREE.Color(baseHex);
  const css = `#${base.getHexString()}`;   // getHexString converts back to sRGB
  g.fillStyle = css;
  g.fillRect(0, 0, tile, tile);

  // Stud: soft shadow below, lit dome above.
  const cx = tile / 2, cy = tile / 2, r = tile * 0.3;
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

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

// Sky gradient with soft clouds, used as scene.background.
export function createSkyTexture(top = '#5fb0f0', bottom = '#fff1d0') {
  const c = document.createElement('canvas');
  // 4096-wide sky on devices with memory to spare.
  const big = (navigator.deviceMemory || 4) >= 8;
  const w = (c.width = big ? 4096 : 2048), h = (c.height = w / 2);
  const g = c.getContext('2d');
  // Wrapped round the world, so the horizon is the middle row and stays put as the camera tilts.
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, top);
  grd.addColorStop(0.3, top);
  grd.addColorStop(0.5, bottom);
  grd.addColorStop(1, bottom);
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
  // Clouds: clusters of faint puffs, thinner towards the horizon.
  for (let i = 0; i < 26; i++) {
    const cx = Math.random() * w, cy = h * (0.1 + Math.random() * 0.3);
    for (let j = 0; j < 14; j++) {
      const x = cx + (Math.random() - 0.5) * 220, y = cy + (Math.random() - 0.5) * 50, r = 24 + Math.random() * 60;
      const puff = g.createRadialGradient(x, y, 0, x, y, r);
      puff.addColorStop(0, 'rgba(255,255,255,0.16)');
      puff.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = puff;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}
