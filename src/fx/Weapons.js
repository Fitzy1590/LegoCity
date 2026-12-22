// Guns and missiles on the Star Wars ships. Shots lean towards whatever is ahead, so a small
// pilot hits things, and whatever they hit comes apart into bricks.
import * as THREE from 'three';
import { createFoam } from './Foam.js';
import { zap, missile, hit } from './Engine.js';

export const ARMED = { xwing: 0xff2a2a, tie: 0x35ff5a, falcon: 0x4fc3ff };
const GUN = { speed: 260, every: 0.16 }, MISSILE = { speed: 150, every: 0.7, radius: 16 };
const LIFE = 1.6, BOLTS = 24, ROCKETS = 6;
const BLAST_GAP = 0.22;   // seconds between fireballs, so rapid fire never stutters
const RANGE = 240, CONE = 0.45;

export function createWeapons(scene, { world, effects, traffic, onWreck }) {
  const boltShape = new THREE.BoxGeometry(0.7, 0.7, 7);
  const rocketShape = new THREE.CylinderGeometry(0.9, 0.9, 5, 10).rotateX(Math.PI / 2);
  const rocketPaint = new THREE.MeshStandardMaterial({ color: 0xc91a09, roughness: 0.3 });
  const pool = (count, geometry, material) => Array.from({ length: count }, () => {
    const mesh = new THREE.Mesh(geometry, material());
    mesh.visible = false;
    mesh.userData.debris = true;
    scene.add(mesh);
    return { mesh, v: new THREE.Vector3(), age: 0, missile: false };
  });
  const bolts = pool(BOLTS, boltShape, () => new THREE.MeshBasicMaterial());
  const rockets = pool(ROCKETS, rocketShape, () => rocketPaint);
  const smoke = createFoam(scene);
  const aim = new THREE.Vector3(), from = new THREE.Vector3();
  let gun = 0, launcher = 0, side = 1, quiet = 0, smashed = 0;

  // The nearest thing inside a cone ahead of the ship, or a spot on the ground out in front.
  function target(s) {
    const fx = Math.sin(s.heading), fz = Math.cos(s.heading);
    let best = Infinity;
    const consider = (x, y, z, favour) => {
      const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz);
      if (d < 20 || d > RANGE) return;
      const off = Math.acos(Math.min(1, (dx * fx + dz * fz) / d));
      const score = d * (1 + off * 3) * favour;
      if (off < CONE && score < best) { best = score; aim.set(x, y, z); }
    };
    for (const c of world.colliders) {
      if (!c.wall) consider((c.minX + c.maxX) / 2, Math.max(2, c.top * 0.6), (c.minZ + c.maxZ) / 2, 1);
    }
    for (const car of traffic.cars) {
      if (car.wait <= 0) consider(car.mesh.position.x, 3, car.mesh.position.z, 0.6);
    }
    if (best === Infinity) aim.set(s.x + fx * 120, s.y > 6 ? 0 : s.y + 4, s.z + fz * 120);
    return aim;
  }

  function launch(list, s, speed, offset) {
    const shot = list.find((b) => !b.mesh.visible);
    if (!shot) return null;
    const fx = Math.sin(s.heading), fz = Math.cos(s.heading);
    from.set(s.x + fx * 8 + fz * offset, s.y + 4, s.z + fz * 8 - fx * offset);
    shot.mesh.position.copy(from);
    shot.v.copy(target(s)).sub(from).setLength(speed);
    shot.mesh.lookAt(aim);
    shot.mesh.visible = true;
    shot.age = 0;
    return shot;
  }

  // Break one collider (by index) as if struck from the shot's direction.
  function knock(i, shot) {
    const c = world.colliders[i];
    world.smash(c, { heading: Math.atan2(shot.v.x, shot.v.z), speed: 30 });
    world.colliders.splice(i, 1);
    smashed++;
  }
  const near = (c, p, r) => p.x > c.minX - r && p.x < c.maxX + r && p.z > c.minZ - r && p.z < c.maxZ + r && p.y < c.top + r;

  function bang(p, power) {
    if (quiet > 0) return;
    quiet = BLAST_GAP;
    effects.explode(p.x, p.y, p.z, power);
  }

  // Did this shot reach something? If so, break it.
  function strike(shot) {
    const p = shot.mesh.position;
    const car = traffic.cars.find((c) => c.wait <= 0 && p.y < 10 && Math.hypot(c.mesh.position.x - p.x, c.mesh.position.z - p.z) < 7);
    let i = world.colliders.length - 1;
    while (i >= 0 && !near(world.colliders[i], p, 1)) i--;
    if (!car && i < 0 && p.y > 0.5) return false;
    if (car) traffic.wreck(car, onWreck);
    if (shot.missile) {
      // A wide blast: up to four things round the point of impact.
      for (let k = world.colliders.length - 1, n = 0; k >= 0 && n < 4; k--) {
        const c = world.colliders[k];
        if (!c.wall && near(c, p, MISSILE.radius)) { knock(k, shot); n++; }
      }
      traffic.cars.forEach((c) => {
        if (c.wait <= 0 && c.mesh.position.distanceTo(p) < MISSILE.radius) traffic.wreck(c, onWreck);
      });
      quiet = 0;
      bang(p, 60);
    } else {
      if (i >= 0 && !world.colliders[i].wall && smashed < 2) knock(i, shot);
      if (i < 0 || quiet > 0) hit();   // no fireball here, so just the knock
      bang(p, 14);
    }
    return true;
  }

  // state: input.state. Returns nothing; call every frame.
  function update(dt, s, state) {
    const colour = ARMED[s.type];
    gun -= dt;
    launcher -= dt;
    quiet -= dt;
    smashed = 0;
    if (colour && state.action && gun <= 0) {
      gun = GUN.every;
      side = -side;
      const bolt = launch(bolts, s, GUN.speed, side * 8);
      if (bolt) { bolt.mesh.material.color.setHex(colour); zap(); }
    }
    if (colour && state.missile && launcher <= 0) {
      launcher = MISSILE.every;
      const rocket = launch(rockets, s, MISSILE.speed, side * 5);
      if (rocket) { rocket.missile = true; missile(); }
    }
    for (const list of [bolts, rockets]) {
      for (const shot of list) {
        if (!shot.mesh.visible) continue;
        shot.age += dt;
        // Small steps, so a fast shot cannot pass through a thin wall.
        const steps = Math.ceil((shot.v.length() * dt) / 3);
        for (let k = 0; k < steps; k++) {
          shot.mesh.position.addScaledVector(shot.v, dt / steps);
          if (strike(shot)) { shot.mesh.visible = false; break; }
        }
        if (shot.age > LIFE) shot.mesh.visible = false;
        if (shot.missile && shot.mesh.visible) smoke.puff(shot.mesh.position.x, shot.mesh.position.y, shot.mesh.position.z, 1.8);
      }
    }
    smoke.update(dt);
  }
  return { update };
}
