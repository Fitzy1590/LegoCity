// Guns and missiles on the Star Wars ships. Shots lean towards whatever is ahead, so a small
// pilot hits things, and whatever they hit comes apart into bricks.
import * as THREE from 'three';
import { createFoam } from './Foam.js';
import { zap, missile, hit } from './Engine.js';
import { SHOTS } from './Sound.js';
import { damage } from '../world/Smash.js';

export const ARMED = { xwing: 0xff2a2a, tie: 0x35ff5a, falcon: 0x4fc3ff };
const GUN = { speed: 260 }, MISSILE = { speed: 150, every: 0.7, radius: 26 };
const LIFE = 1.6, BOLTS = 40, ROCKETS = 6;
const BLAST_GAP = 0.22;   // seconds between fireballs, so rapid fire never stutters
const RANGE = 240, CONE = 0.3;   // only things nearly dead ahead pull the aim
// Each ship shoots its own way: all four wingtips at once, a fast green stream, a wide fat spray.
const STYLE = {
  xwing: { every: 0.32, fan: 0, size: [1, 1, 1] },
  tie: { every: 0.08, fan: 0, size: [1, 1, 0.4] },
  falcon: { every: 0.4, fan: 0.08, size: [2.4, 2.4, 0.35] },
};
// The gun tips on each ship, in its own space, fired together.
const MUZZLES = {
  xwing: [[-11.8, 8.6, 6], [11.8, 8.6, 6], [-11.8, 1.2, 6], [11.8, 1.2, 6]],
  tie: [[-1.2, 3.6, 3.6], [1.2, 3.6, 3.6]],
  falcon: [[-2.6, 4.1, 11.8], [-0.9, 4.1, 11.8], [0.9, 4.1, 11.8], [2.6, 4.1, 11.8]],
};

export function createWeapons(scene, { world, effects, traffic, onWreck, baddies, ghost }) {
  const boltShape = new THREE.BoxGeometry(0.9, 0.9, 13);
  const glowShape = new THREE.BoxGeometry(2.2, 2.2, 14);
  const rocketShape = new THREE.CylinderGeometry(0.9, 0.9, 5, 10).rotateX(Math.PI / 2);
  const rocketPaint = new THREE.MeshStandardMaterial({ color: 0xc91a09, roughness: 0.3 });
  const pool = (count, geometry, material) => Array.from({ length: count }, () => {
    const mesh = new THREE.Mesh(geometry, material());
    mesh.visible = false;
    mesh.userData.debris = true;
    scene.add(mesh);
    return { mesh, v: new THREE.Vector3(), age: 0, missile: false };
  });
  const bolts = pool(BOLTS, boltShape, () => new THREE.MeshBasicMaterial({ color: 0xffffff }));
  // A coloured halo round a white-hot core, so beams show against any background.
  bolts.forEach((b) => {
    b.halo = new THREE.Mesh(glowShape, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.65, depthWrite: false }));
    b.halo.userData.debris = true;
    b.mesh.add(b.halo);
  });
  const rockets = pool(ROCKETS, rocketShape, () => rocketPaint);
  const smoke = createFoam(scene);
  const aim = new THREE.Vector3(), from = new THREE.Vector3();
  let gun = 0, launcher = 0, side = 1, quiet = 0, smashed = 0;

  // Straight ahead, unless a baddie is very nearly dead ahead already.
  function target(s) {
    let best = RANGE, found = false;
    for (const f of baddies?.() ? baddies().foes : []) {
      const d = Math.hypot(f.x - s.x, f.z - s.z);
      const ahead = (Math.sin(s.heading) * (f.x - s.x) + Math.cos(s.heading) * (f.z - s.z)) / (d || 1);
      if (d < best && ahead > (f.air ? 0.93 : 0.985)) { best = d; found = true; aim.set(f.x, f.y + 5, f.z); }
    }
    if (!found) aim.set(from.x + Math.sin(s.heading) * 160, from.y - (s.airborne ? Math.sin(s.pitch || 0) * 160 : 0), from.z + Math.cos(s.heading) * 160);
    return aim;
  }

  function launch(list, car, speed, muzzle) {
    const shot = list.find((b) => !b.mesh.visible);
    if (!shot) return null;
    const s = car.state;
    from.set(...muzzle).multiply(car.group.scale).applyQuaternion(car.group.quaternion).add(car.group.position);
    shot.v.copy(target(s)).sub(from).setLength(speed);
    shot.mesh.position.copy(from);
    shot.mesh.lookAt(aim);
    shot.mesh.visible = true;
    Object.assign(shot, { age: 0, missile: list === rockets, flat: !s.airborne, pad: Math.abs(muzzle[0]) * car.group.scale.x });
    // Start at the middle of the ship, so something right against the nose is hit too.
    const p = shot.mesh.position, reach = Math.hypot(from.x - s.x, from.z - s.z);
    for (let d = 0; d < reach; d += 3) {
      p.set(s.x + (from.x - s.x) * d / reach, from.y, s.z + (from.z - s.z) * d / reach);
      if (strike(shot)) { shot.mesh.visible = false; return shot; }
    }
    p.copy(from);
    return shot;
  }

  // Break one collider (by index) as if struck from the shot's direction.
  function knock(i, shot) {
    if (ghost) return;   // the other player's shots: their device says what broke
    const by = { heading: Math.atan2(shot.v.x, shot.v.z), speed: 30 };
    damage(world, world.colliders[i], shot.missile ? 3 : 1, by, shot.mesh.position);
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
    const p = shot.mesh.position, { flat, pad } = shot;
    if (baddies?.()?.hit(flat ? { x: p.x, y: 5, z: p.z } : p, (shot.missile ? 14 : 5) + pad, shot.missile ? 2 : 1)) { bang(p, 14); return true; }
    const car = traffic.cars.find((c) => c.wait <= 0 && (flat || p.y < 10) && Math.hypot(c.mesh.position.x - p.x, c.mesh.position.z - p.z) < 7 + pad / 2);
    let i = world.colliders.length - 1;
    const q = flat ? { x: p.x, y: 0, z: p.z } : p;   // from the ground, however low it stands
    while (i >= 0 && !near(world.colliders[i], q, 1 + pad)) i--;
    if (!car && i < 0 && p.y > 0.5) return false;
    if (car) traffic.wreck(car, onWreck);
    if (shot.missile) {
      // A wide blast: up to four things round the point of impact.
      for (let k = world.colliders.length - 1, n = 0; k >= 0 && n < 9; k--) {
        const c = world.colliders[k];
        if (!c.wall && near(c, p, MISSILE.radius)) { knock(k, shot); n++; }
      }
      traffic.cars.forEach((c) => {
        if (c.wait <= 0 && c.mesh.position.distanceTo(p) < MISSILE.radius) traffic.wreck(c, onWreck);
      });
      quiet = 0;
      bang(p, 100);
    } else {
      if (i >= 0 && !world.colliders[i].wall && smashed < 3) knock(i, shot);
      if (i < 0 || quiet > 0) hit();   // no fireball here, so just the knock
      bang(p, 34);
    }
    return true;
  }

  // state: input.state. Returns nothing; call every frame.
  function update(dt, car, state) {
    const s = car.state;
    const colour = ARMED[s.type];
    gun -= dt;
    launcher -= dt;
    quiet -= dt;
    smashed = 0;
    if (colour && state.action && gun <= 0) {
      const style = STYLE[s.type], guns = MUZZLES[s.type];
      gun = style.every;
      let fired = false;
      for (const [i, muzzle] of guns.entries()) {
        const bolt = launch(bolts, car, GUN.speed, muzzle);
        if (!bolt) continue;
        bolt.mesh.scale.set(...style.size);
        if (style.fan) {
          bolt.v.applyAxisAngle(bolt.mesh.up, (i - (guns.length - 1) / 2) * style.fan);
          bolt.mesh.lookAt(from.copy(bolt.mesh.position).add(bolt.v));
        }
        bolt.halo.material.color.setHex(colour);
        fired = true;
      }
      if (fired) (SHOTS[s.type] || zap)();
    }
    if (colour && state.missile && launcher <= 0) {
      launcher = MISSILE.every;
      side = -side;
      const rocket = launch(rockets, car, MISSILE.speed, [side * 4, 3, 6]);
      if (rocket) { missile(s.type === 'tie' ? 1.3 : s.type === 'falcon' ? 0.75 : 1); }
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
