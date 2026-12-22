import * as THREE from 'three';

// Actions that leave something behind in the world: water bombs, the rescue winch,
// the ice cream slick and the stealth van's cloak.
export function createAbilities(scene, traffic, splash) {
  const bombMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(3, 1), new THREE.MeshStandardMaterial({ color: 0x2f9be8, roughness: 0.1 }));
  const rope = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1, 0.4), new THREE.MeshStandardMaterial({ color: 0x2b2e33 }));
  const flat = new THREE.CircleGeometry(3.4, 14).rotateX(-Math.PI / 2);
  const creams = [0xe4509a, 0xfff0d0, 0x7fd0ff].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.15 }));
  const puddles = Array.from({ length: 24 }, (_, i) => {
    const m = new THREE.Mesh(flat, creams[i % 3]);
    m.visible = false;
    m.userData.debris = true;
    scene.add(m);
    return { m, life: 0 };
  });
  bombMesh.visible = rope.visible = false;
  bombMesh.userData.debris = rope.userData.debris = true;
  scene.add(bombMesh, rope);

  let bomb = null, hook = null, next = 0, drip = 0, cloaked = null;
  const api = {
    lastSplash: null,   // { x, z, at } where the last water bomb landed, for the rescue modes
    get winching() { return !!hook && !hook.lowering; },
    drop(s) {
      if (bomb) return;
      bomb = { x: s.x, y: s.y, z: s.z, vx: Math.sin(s.heading) * s.speed, vz: Math.cos(s.heading) * s.speed, vy: 0, ground: 0 };
      bombMesh.visible = true;
    },
    // First press lifts the nearest car (one appears below if the street is empty); second lowers it.
    winch(s) {
      if (hook) { hook.lowering = true; return; }
      const car = traffic.grab(s.x, s.z, 0.3);
      if (car) hook = { car, lowering: false };
    },
    slick(dt, s) {
      drip -= dt;
      if (drip > 0) return;
      drip = 0.18;
      const p = puddles[next++ % puddles.length];
      p.life = 9;
      p.m.visible = true;
      p.m.position.set(s.x - Math.sin(s.heading) * 10 + Math.random() * 3 - 1.5, s.y + 0.45 + (next % 5) * 0.02, s.z - Math.cos(s.heading) * 10 + Math.random() * 3 - 1.5);
    },
    // See-through and untouchable until uncloak().
    cloak(car) {
      if (cloaked) return;
      cloaked = { car, swapped: [] };
      car.state.cloak = true;
      car.group.traverse((o) => {
        if (!o.isMesh) return;
        const solid = o.material;
        const faded = [].concat(solid).map((m) => Object.assign(m.clone(), { transparent: true, opacity: 0.22, depthWrite: false }));
        o.material = Array.isArray(solid) ? faded : faded[0];
        cloaked.swapped.push([o, solid]);
      });
    },
    uncloak() {
      if (!cloaked) return;
      cloaked.swapped.forEach(([o, solid]) => { [].concat(o.material).forEach((m) => m.dispose()); o.material = solid; });
      cloaked.car.state.cloak = false;
      cloaked = null;
    },
    update(dt, car) {
      const s = car.state;
      if (bomb) {
        bomb.vy -= 60 * dt;
        bomb.x += bomb.vx * dt; bomb.y += bomb.vy * dt; bomb.z += bomb.vz * dt;
        bombMesh.position.set(bomb.x, bomb.y, bomb.z);
        if (bomb.y <= 1) {
          api.lastSplash = { x: bomb.x, z: bomb.z, at: performance.now() };
          splash(bomb.x, 1, bomb.z);
          traffic.slip(bomb.x, bomb.z, 14);
          bomb = null;
          bombMesh.visible = false;
        }
      }
      if (hook) {
        const p = hook.car.mesh.position, ease = Math.min(1, dt * 3);
        if (s.type !== 'rescue') hook.lowering = true;
        if (hook.lowering) {
          p.y = Math.max(0.3, p.y - 14 * dt);
          if (p.y <= 0.3) { traffic.drop(hook.car); hook = null; rope.visible = false; }
        } else {
          p.x += (s.x - p.x) * ease;
          p.z += (s.z - p.z) * ease;
          p.y += (Math.max(0.3, s.y - 14) - p.y) * ease;
        }
        if (hook) {
          const top = s.type === 'rescue' ? s.y + 5 : p.y + 14, len = Math.max(0.1, top - p.y - 5);
          rope.visible = s.type === 'rescue';
          rope.scale.y = len;
          rope.position.set(p.x, p.y + 5 + len / 2, p.z);
        }
      }
      for (const p of puddles) {
        if (p.life <= 0) continue;
        p.life -= dt;
        p.m.scale.setScalar(Math.min(1, p.life / 2));
        p.m.visible = p.life > 0;
        if (p.life > 0) traffic.slip(p.m.position.x, p.m.position.z, 5);
      }
    },
  };
  return api;
}
