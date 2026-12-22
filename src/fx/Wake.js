// The white water a boat leaves behind: two arms that spread out and a churned strip between
// them, all one mesh, faded by age.
import * as THREE from 'three';
import { waveAt } from '../world/Ocean.js';

const POINTS = 56, EVERY = 0.07, LIFE = 3.6;
// Each strip: [which side (-1, 0, 1), how strong]
const STRIPS = [[-1, 0.9], [1, 0.9], [0, 0.55]];

// Frothy bubbles, thinning to nothing at both edges of a strip.
function froth() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const g = c.getContext('2d');
  let seed = 3;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 420; i++) {
    const x = 32 + (rnd() + rnd() - 1) * 28, y = rnd() * 256, r = 1.5 + rnd() * 5;
    g.fillStyle = `rgba(255,255,255,${0.35 + rnd() * 0.6})`;
    for (const dy of [-256, 0, 256]) { g.beginPath(); g.arc(x, y + dy, r, 0, Math.PI * 2); g.fill(); }   // wraps top to bottom
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWake(scene) {
  const verts = STRIPS.length * POINTS * 2;
  const pos = new Float32Array(verts * 3), uv = new Float32Array(verts * 2), col = new Float32Array(verts * 4).fill(1), index = [];
  STRIPS.forEach((_, s) => {
    for (let i = 0; i < POINTS - 1; i++) {
      const a = (s * POINTS + i) * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(index);
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2).setUsage(THREE.DynamicDrawUsage));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: froth(), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.userData.debris = true;
  scene.add(mesh);
  const trail = [];
  let since = 0, time = 0;

  // stern: { x, z, heading, width, power (0..1) } while under way, else null.
  function update(dt, stern) {
    trail.forEach((p) => { p.age += dt; });
    while (trail.length && (trail[trail.length - 1].age > LIFE || trail.length > POINTS - 1)) trail.pop();
    since += dt;
    time += dt;
    if (stern && since >= EVERY) { since = 0; trail.unshift({ ...stern, born: time, age: 0 }); }
    mesh.visible = trail.length > 1 || (!!stern && trail.length > 0);
    if (!mesh.visible) return;
    // The first point rides with the stern, so the wake never lags behind the boat.
    const line = stern ? [{ ...stern, born: time, age: 0 }, ...trail] : trail;
    STRIPS.forEach(([side, strength], s) => {
      for (let i = 0; i < POINTS; i++) {
        const p = line[Math.min(i, line.length - 1)];
        const old = p.age / LIFE, rx = Math.cos(p.heading), rz = -Math.sin(p.heading);
        const off = side * (p.width * 0.45 + p.age * (3 + p.width * 0.35));
        const half = side ? 1.2 + p.age * 2 : p.width * 0.5 * (1 - old * 0.5);
        const fade = i < line.length - 1 ? strength * p.power * Math.max(0, 1 - old) : 0;
        [-half, half].forEach((h, k) => {
          const v = (s * POINTS + i) * 2 + k, x = p.x + rx * (off + h), z = p.z + rz * (off + h);
          pos.set([x, waveAt(x, z) + 0.25, z], v * 3);
          col[v * 4 + 3] = fade;
          uv.set([k, p.born * 0.9 + s * 0.37], v * 2);
        });
      }
    });
    geometry.attributes.uv.needsUpdate = geometry.attributes.position.needsUpdate = geometry.attributes.color.needsUpdate = true;
  }
  return { update };
}
