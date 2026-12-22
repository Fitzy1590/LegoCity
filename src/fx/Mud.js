// Muddy puddles: drive through one and the car gets splattered. The car wash or deep water
// washes it off again, in a burst of soap bubbles.
import * as THREE from 'three';

const SPLATS = 40, REACH = 8, KEEP = 220, BUBBLES = 40;

export function createMud(scene, world, burst, { splash }) {
  const brown = new THREE.MeshStandardMaterial({ color: 0x6b3f1e, roughness: 0.6 });
  const disc = new THREE.CylinderGeometry(7, 7.5, 0.35, 20);
  // The first few are close to the start; far ones move to a road near the player.
  const puddles = [[24, 0], [-40, -60], [0, 60], [60, 90], [-90, 0], [0, -110]].map(([x, z]) => {
    const m = new THREE.Mesh(disc, brown);
    m.position.set(x, 0.35, z);
    m.userData.debris = true;
    scene.add(m);
    return m;
  });

  // Splats stuck to the vehicle, placed round its sides and roof.
  const splats = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), brown, SPLATS);
  splats.userData.debris = true;
  splats.frustumCulled = false;
  splats.count = 0;
  scene.add(splats);
  const bubbles = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2),
    new THREE.MeshStandardMaterial({ color: 0xdff6ff, roughness: 0.05, transparent: true, opacity: 0.55, depthWrite: false }), BUBBLES);
  bubbles.userData.debris = true;
  bubbles.frustumCulled = false;
  bubbles.count = 0;
  scene.add(bubbles);

  const dummy = new THREE.Object3D(), box = new THREE.Box3(), inverse = new THREE.Matrix4(), m = new THREE.Matrix4();
  const rising = [];
  let stuck = [], level = 0, type = null, wet = null;

  // Where the splats sit, in the vehicle's own space.
  function fit(car) {
    car.group.updateMatrixWorld(true);
    inverse.copy(car.group.matrixWorld).invert();
    box.makeEmpty();
    car.group.traverse((o) => {
      if (!o.isMesh) return;
      if (o.isInstancedMesh) { o.computeBoundingBox(); box.union(o.boundingBox.clone().applyMatrix4(m.multiplyMatrices(inverse, o.matrixWorld))); }
      else { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(m.multiplyMatrices(inverse, o.matrixWorld))); }
    });
    const size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
    stuck = Array.from({ length: SPLATS }, (_, i) => {
      const face = i % 4, r = () => Math.random() - 0.5;
      const p = new THREE.Vector3(mid.x + r() * size.x, box.min.y + Math.random() * size.y * 0.6 + 0.8, mid.z + r() * size.z);
      if (face === 0) p.x = box.min.x;
      if (face === 1) p.x = box.max.x;
      if (face === 2) p.z = box.min.z;
      if (face === 3) { p.y = box.min.y + size.y * 0.55; p.x = mid.x + r() * size.x * 0.8; }
      return { p, s: 0.5 + Math.random() * 0.8 };
    });
  }

  function clean(s) {
    if (!level) return;
    level = 0;
    splash();
    for (let i = 0; i < BUBBLES; i++) rising[i] = { p: new THREE.Vector3(s.x + Math.random() * 14 - 7, 1 + Math.random() * 6, s.z + Math.random() * 14 - 7), v: 4 + Math.random() * 9, s: 0.5 + Math.random() * 1.2, life: 1.5 + Math.random() };
  }

  // washing: the car wash reports 'in'. afloat: the car is a boat just now.
  function update(dt, car, washing, afloat) {
    const s = car.state;
    if (s.type !== type) { type = s.type; level = 0; stuck = []; }
    for (const p of puddles) {
      if (Math.hypot(p.position.x - s.x, p.position.z - s.z) > KEEP) {
        const at = world.roadPoint(s.x + Math.sin(s.heading) * 150 + Math.random() * 80 - 40, s.z + Math.cos(s.heading) * 150 + Math.random() * 80 - 40);
        if (at) p.position.set(at.x, 0.35, at.z);
      }
      const on = s.y < 1.5 && Math.hypot(p.position.x - s.x, p.position.z - s.z) < REACH;
      if (on && wet !== p) {
        wet = p;
        if (!stuck.length) fit(car);
        level = Math.min(SPLATS, level + 20);
        burst.shatter(Array.from({ length: 14 }, () => ({ x: s.x + Math.random() * 10 - 5, y: 1, z: s.z + Math.random() * 10 - 5, w: 1.2, h: 0.6, d: 1.2, color: 0x6b3f1e })),
          Math.sin(s.heading) * s.speed, Math.cos(s.heading) * s.speed);
      } else if (!on && wet === p) wet = null;
    }
    if (washing === 'in' || afloat) clean(s);
    splats.count = level;
    if (level) {
      car.group.updateMatrixWorld(true);
      for (let i = 0; i < level; i++) {
        dummy.position.copy(stuck[i].p);
        dummy.scale.setScalar(stuck[i].s);
        dummy.updateMatrix();
        splats.setMatrixAt(i, m.multiplyMatrices(car.group.matrixWorld, dummy.matrix));
      }
      splats.instanceMatrix.needsUpdate = true;
    }
    let n = 0;
    for (const b of rising) {
      if (!b || b.life <= 0) continue;
      b.life -= dt;
      b.p.y += b.v * dt;
      dummy.position.copy(b.p);
      dummy.scale.setScalar(b.s * Math.min(1, b.life * 3));
      dummy.updateMatrix();
      bubbles.setMatrixAt(n++, dummy.matrix);
    }
    bubbles.count = n;
    if (n) bubbles.instanceMatrix.needsUpdate = true;
  }

  return { update };
}
