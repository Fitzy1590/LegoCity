import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';

// Animated stunt pieces: a ring of fire bricks over the z = -60 road, and the pond under the bridge.
export function createStuntSet(scene) {
  const X = 36, Y = 9, Z = -60, R = 11;
  const kit = createKit();
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const y = Y + Math.cos(a) * R;
    if (y < 1) continue;
    kit.box(i % 2 ? 'orange' : 'red', X, y - 1.2, Z + Math.sin(a) * R, 2.2, 2.4, 2.4, a);
  }
  [-1, 1].forEach((s) => kit.brick('dark', X, 0, Z + s * 9.5, 3, 3, 3));
  kit.build(scene);

  const N = 260;
  const base = new Float32Array(N);
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    base[i] = (Math.random() - 0.5) * Math.PI * 1.55;   // upper part of the hoop only
    col.set([1, Math.random() < 0.5 ? 0.75 : 0.35, 0.05], i * 3);
  }
  const flameGeo = new THREE.BufferGeometry();
  flameGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  flameGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const flames = new THREE.Points(flameGeo, new THREE.PointsMaterial({
    size: 2.6, vertexColors: true, transparent: true, opacity: 0.85,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  flames.frustumCulled = false;
  scene.add(flames);

  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 104),   // a whole lake, from street to street
    new THREE.MeshPhysicalMaterial({ color: 0x1f8fd0, roughness: 0.05, clearcoat: 1 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(150, 0.4, -60);
  scene.add(water);

  function update(time) {
    for (let i = 0; i < N; i++) {
      const flick = (time * 2 + i * 0.13) % 1;
      const r = R + 1 + flick * 3;
      pos[i * 3] = X + Math.sin(time * 7 + i);
      pos[i * 3 + 1] = Y + Math.cos(base[i]) * r + flick * 1.5;
      pos[i * 3 + 2] = Z + Math.sin(base[i]) * r;
    }
    flameGeo.attributes.position.needsUpdate = true;
  }

  return { update };
}
