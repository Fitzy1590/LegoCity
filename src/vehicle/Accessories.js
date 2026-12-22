// The driver who rides along and the stickers on the vehicle. Both follow whatever is being
// driven, sized to it, so every vehicle gets them.
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';

const box = (kit, c, x, y, z, w, h, d) => kit.box(c, x, y, z, w, h, d);
const eyes = (kit, y = 4.9, z = 0.95) => [-0.35, 0.35].forEach((x) => box(kit, 'black', x, y, z, 0.25, 0.3, 0.1));

// A minifigure: legs, torso, arms and head; `extra` adds what makes each one recognisable.
export function fig(kit, { legs, torso, head = 'yellow', hands = head, extra }) {
  kit.legColor = legs;   // the walker (Walker.js) builds its own swinging legs
  if (!kit.noLegs) [-0.55, 0.55].forEach((x) => box(kit, legs, x, 0, 0, 1, 1.8, 1.1));
  box(kit, torso, 0, 1.8, 0, 2.4, 2.1, 1.3);
  [-1.5, 1.5].forEach((x) => { box(kit, torso, x, 2.1, 0, 0.6, 1.7, 0.8); box(kit, hands, x, 1.6, 0.2, 0.6, 0.6, 0.6); });
  kit.cyl(head, 0, 4.7, 0, 0.95, 1.6);
  eyes(kit);
  extra?.(kit);
}
const hair = (c) => (kit) => { box(kit, c, 0, 5.5, -0.1, 2.1, 0.6, 2); box(kit, c, 0, 4.4, -0.8, 2, 1.2, 0.5); };

export const DRIVERS = {
  none: null,
  vader: (k) => fig(k, { legs: 'black', torso: 'black', head: 'black', hands: 'black', extra: () => {
    box(k, 'black', 0, 5.2, -0.1, 2.5, 1, 2.3); box(k, 'black', 0, 4.1, -0.3, 2.6, 0.5, 2);
    box(k, 'grey', 0, 4.1, 1, 0.8, 0.6, 0.2); box(k, 'red', -0.4, 2.8, 0.75, 0.3, 0.3, 0.1); box(k, 'blue', 0.4, 2.8, 0.75, 0.3, 0.3, 0.1);
    box(k, 'black', 0, 0.3, -0.9, 2.6, 3.6, 0.3); box(k, 'red', 1.7, 1.8, 0.6, 0.25, 4.2, 0.25);
  } }),
  luke: (k) => fig(k, { legs: 'black', torso: 'tan', extra: () => { hair('tan')(k); box(k, 'brown', 0, 1.8, 0, 2.5, 0.4, 1.4); box(k, 'lime', 1.7, 1.8, 0.6, 0.25, 4.2, 0.25); } }),
  leia: (k) => fig(k, { legs: 'white', torso: 'white', extra: () => { hair('brown')(k); [-1.1, 1.1].forEach((x) => k.cyl('brown', x, 4.8, 0, 0.55, 0.7, 'x')); box(k, 'grey', 0, 1.9, 0, 2.5, 0.35, 1.4); } }),
  yoda: (k) => fig(k, { legs: 'brown', torso: 'tan', head: 'lime', extra: () => { [-1.6, 1.6].forEach((x) => box(k, 'lime', x, 4.8, 0, 1.4, 0.4, 0.5)); box(k, 'green', 1.7, 1.8, 0.6, 0.25, 3, 0.25); } }),
  chewie: (k) => fig(k, { legs: 'brown', torso: 'brown', head: 'brown', hands: 'brown', extra: () => { box(k, 'brown', 0, 5.4, 0, 2, 0.8, 1.9); box(k, 'tan', 0, 4.1, 0.95, 0.9, 0.5, 0.2); box(k, 'dark', 0, 2, 0.75, 0.5, 2.2, 0.15); } }),
  trooper: (k) => fig(k, { legs: 'white', torso: 'white', head: 'white', hands: 'black', extra: () => { k.cyl('white', 0, 5.6, 0, 1.15, 0.7); box(k, 'black', 0, 4.8, 0.95, 1.5, 0.4, 0.15); box(k, 'dark', 0, 4.1, 0.95, 0.9, 0.4, 0.15); box(k, 'black', 0, 1.8, 0, 2.5, 0.35, 1.4); } }),
  r2: (k) => {
    [-1.3, 1.3].forEach((x) => box(k, 'white', x, 0, 0, 0.6, 3.4, 1));
    k.cyl('white', 0, 2.4, 0, 1.2, 2.8); k.cyl('grey', 0, 4.1, 0, 1.2, 0.6); k.cyl('blue', 0, 4.6, 0, 0.9, 0.5);
    box(k, 'blue', 0, 2.4, 1.15, 1.2, 0.4, 0.15); box(k, 'blue', 0, 1.6, 1.15, 1.2, 0.4, 0.15); box(k, 'black', 0, 4, 1.15, 0.5, 0.5, 0.15);
  },
  threepio: (k) => fig(k, { legs: 'yellow', torso: 'yellow', head: 'orange', hands: 'orange', extra: () => { box(k, 'orange', 0, 2.2, 0.7, 1.4, 1.4, 0.1); box(k, 'lamp', -0.35, 4.85, 1, 0.35, 0.4, 0.1); box(k, 'lamp', 0.35, 4.85, 1, 0.35, 0.4, 0.1); } }),
  firie: (k) => fig(k, { legs: 'dark', torso: 'red', extra: () => { k.cyl('yellow', 0, 5.8, 0, 1.15, 0.8); box(k, 'white', 0, 2.6, 0.7, 2.4, 0.3, 0.1); } }),
  officer: (k) => fig(k, { legs: 'black', torso: 'blue', extra: () => { k.cyl('black', 0, 5.7, 0, 1.1, 0.6); box(k, 'black', 0, 5.4, 0.9, 1.4, 0.2, 0.8); box(k, 'lamp', 0.5, 3, 0.7, 0.5, 0.5, 0.1); } }),
  builder: (k) => fig(k, { legs: 'blue', torso: 'orange', extra: () => { k.cyl('yellow', 0, 5.7, 0, 1.2, 0.8); box(k, 'lamp', 0, 2.4, 0.7, 2.4, 0.3, 0.1); } }),
};

// Stickers are drawn here, so there are no picture files.
function drawSticker(name) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const disc = (colour, x = 64, y = 64, r = 60) => { g.fillStyle = colour; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  const shape = (colour, points) => { g.fillStyle = colour; g.beginPath(); points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.fill(); };
  disc('#ffffff');
  if (name === 'star') shape('#f2a900', Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 22 : 52; return [64 + Math.cos(a) * r, 66 + Math.sin(a) * r]; }));
  if (name === 'bolt') { disc('#0055bf', 64, 64, 52); shape('#ffd21f', [[76, 14], [34, 72], [60, 72], [48, 114], [96, 52], [68, 52]]); }
  if (name === 'flame') { shape('#e0300a', [[64, 12], [100, 70], [88, 104], [40, 104], [28, 70], [46, 48], [52, 66]]); shape('#ffc21c', [[66, 52], [86, 84], [76, 102], [52, 102], [44, 84]]); }
  if (name === 'heart') { disc('#e4509a', 45, 50, 24); disc('#e4509a', 83, 50, 24); shape('#e4509a', [[23, 60], [105, 60], [64, 106]]); }
  if (name === 'smile') { disc('#ffd21f', 64, 64, 52); disc('#16171a', 46, 50, 8); disc('#16171a', 82, 50, 8); g.lineWidth = 8; g.strokeStyle = '#16171a'; g.beginPath(); g.arc(64, 64, 28, 0.4, Math.PI - 0.4); g.stroke(); }
  if (name === 'paw') { disc('#6b3f26', 64, 82, 26); [[30, 54], [50, 34], [78, 34], [98, 54]].forEach(([x, y]) => disc('#6b3f26', x, y, 13)); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
export const STICKERS = ['none', 'star', 'bolt', 'flame', 'heart', 'smile', 'paw'];

export function createAccessories(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const driver = new THREE.Group(), decals = new THREE.Group();
  root.add(driver, decals);
  const textures = new Map(), size = new THREE.Box3(), part = new THREE.Box3();
  let sticker = 'none', fitted = '';

  function set(who, which) {
    driver.clear();
    if (DRIVERS[who]) {
      const kit = createKit();
      DRIVERS[who](kit);
      kit.build(driver);
    }
    sticker = which;
    fitted = '';
  }

  // Put the driver on the highest point and a sticker on each side of the vehicle.
  function fit(vehicle) {
    size.makeEmpty();
    for (const m of vehicle.children) {
      if (!m.isMesh) continue;
      m.updateMatrix();
      if (m.isInstancedMesh) { m.computeBoundingBox(); part.copy(m.boundingBox); }
      else { m.geometry.computeBoundingBox(); part.copy(m.geometry.boundingBox); }
      size.union(part.applyMatrix4(m.matrix));
    }
    if (size.isEmpty()) return false;
    // Behind the middle, sunk to the waist, like riding with the roof open.
    driver.position.set(0, size.max.y - 1.8, -1);
    decals.clear();
    if (sticker !== 'none') {
      if (!textures.has(sticker)) textures.set(sticker, drawSticker(sticker));
      const mat = new THREE.MeshBasicMaterial({ map: textures.get(sticker), transparent: true, alphaTest: 0.5 });
      const y = size.min.y + (size.max.y - size.min.y) * 0.45;
      [[size.max.x + 0.15, Math.PI / 2], [size.min.x - 0.15, -Math.PI / 2]].forEach(([x, turn]) => {
        const s = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), mat);
        s.position.set(x, y, 0);
        s.rotation.y = turn;
        decals.add(s);
      });
    }
    return true;
  }

  // Each frame: copy the vehicle's place. Its model may still be loading, so refit when it changes.
  function follow(vehicle) {
    const now = vehicle.children.map((m) => m.id).join();
    if (now !== fitted && fit(vehicle)) fitted = now;
    root.position.copy(vehicle.position);
    root.quaternion.copy(vehicle.quaternion);
    root.scale.copy(vehicle.scale);
  }
  return { set, follow, driver };
}
