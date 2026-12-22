import * as THREE from 'three';
import { createBrickMaterial } from '../gfx/LegoMaterials.js';
import { createBrickBuilder, PITCH } from '../gfx/BrickBuilder.js';

// Stunt pieces. Visual only: nothing here changes ground height or collisions yet.
//  - Flaming ring: a yellow brick hoop standing beside the road at x 40, z -60, with flame particles.
//  - Water pond: a translucent pool east of the road with a brick bridge across it.
// Loop-de-loop is not here yet: it needs vehicle pitch and track-following physics.
export function createStuntSet(scene) {
  // Ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(40, 5, 12, 48), createBrickMaterial('yellow'));
  ring.rotation.y = Math.PI / 2;      // hoop lies in the YZ plane, so the car drives through it along x
  ring.position.set(40, 50, -60);
  ring.castShadow = true;
  scene.add(ring);

  // Flames: additive points on the hoop, swaying each frame.
  const N = 220;
  const base = new Float32Array(N * 2);   // angle, radius jitter
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    base[i * 2] = Math.random() * Math.PI * 2;
    base[i * 2 + 1] = (Math.random() - 0.5) * 8;
    const hot = Math.random() < 0.5;
    col[i * 3] = 1.0;
    col[i * 3 + 1] = hot ? 0.85 : 0.45;
    col[i * 3 + 2] = hot ? 0.2 : 0.05;
  }
  const flameGeo = new THREE.BufferGeometry();
  flameGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  flameGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const flameMat = new THREE.PointsMaterial({
    size: 7, vertexColors: true, transparent: true, opacity: 0.9,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const flames = new THREE.Points(flameGeo, flameMat);
  flames.frustumCulled = false;   // positions change every frame; bounds would be stale
  scene.add(flames);

  // Pond and bridge
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 40),
    new THREE.MeshPhysicalMaterial({ color: 0x3aa0e0, transparent: true, opacity: 0.75, roughness: 0.1, metalness: 0 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(150, 0.15, -60);
  scene.add(water);

  const kit = createBrickBuilder();
  // Deck: 9 studs long along x (x 114..186), 2 studs wide, top at y 15.6, on two brick piers.
  // World.js holds the matching ground height and approach ramps.
  kit.brick('red', 150 / PITCH, 6, -60 / PITCH, 9, 2, 9.6);
  kit.brick('yellow', 130 / PITCH, 0, -60 / PITCH, 2, 2, 6);
  kit.brick('yellow', 170 / PITCH, 0, -60 / PITCH, 2, 2, 6);
  kit.build(scene);

  function update(time) {
    for (let i = 0; i < N; i++) {
      const a = base[i * 2] + time * 0.6;
      const r = 40 + base[i * 2 + 1] + Math.sin(time * 9 + i) * 1.5;
      pos[i * 3] = 40 + Math.sin(time * 7 + i) * 1.5;
      pos[i * 3 + 1] = 50 + Math.cos(a) * r;
      pos[i * 3 + 2] = -60 + Math.sin(a) * r;
    }
    flameGeo.attributes.position.needsUpdate = true;
    flameMat.size = 6 + Math.sin(time * 12) * 1.5;
  }

  return { update };
}
