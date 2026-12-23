// Heroes in the air (our own characters, see Heroes.js): web swinging and cape gliding.
// Drives the walker's state, so the city streaming, gold and pointers work unchanged.
// Nothing can hurt: walls are climbed or steered round, and every landing is soft.
import * as THREE from 'three';
import { MOMENTS, wind } from '../fx/Voices.js';

const HAND = 4.5, CEILING = 110, TURN = 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const toward = (v, to, step) => v + clamp(to - v, -step, step);
const turnTo = (s, x, z) => { const a = Math.atan2(x - s.x, z - s.z) - s.heading; return Math.atan2(Math.sin(a), Math.cos(a)); };
const inside = (c, x, z, r) => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r;

export function createAerial(scene, walker, heroes) {
  const s = walker.state, group = walker.group;
  let active = false, u = 0, web = null, wait = 0, swoop = 0, clock = 0, lean = 0, roll = 0;

  // The web: a thin white line from the hero's hand to whatever it has caught.
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1, 5).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  line.visible = false;
  line.frustumCulled = false;
  scene.add(line);
  const end = new THREE.Vector3(), UPWARD = new THREE.Vector3(0, 1, 0);

  // The cape hangs behind, and spreads into wings in a glide.
  const cloth = new THREE.PlaneGeometry(1, 1, 8, 6);
  const uv = cloth.attributes.uv.array.slice();
  const cape = new THREE.Mesh(cloth, new THREE.MeshStandardMaterial({ color: 0x5b3fa8, roughness: 0.8, side: THREE.DoubleSide }));
  cape.frustumCulled = false;
  let spread = 0;
  function flutter(dt) {
    spread = toward(spread, active ? 1 : 0, dt * 4);
    const p = cloth.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = uv[i * 2] - 0.5, v = 1 - uv[i * 2 + 1];
      const wide = 2.4 + v * (0.8 + spread * 9), scallop = spread * v * v * Math.abs(Math.sin(x * Math.PI * 4)) * 0.9;
      const ripple = Math.sin(clock * (4 + spread * 10) - v * 6 + x * 5) * v * (0.15 + spread * 0.4);
      p.setXYZ(i, x * wide, 3.9 - v * 4.2 + scallop, -0.75 - v * (0.9 - spread * 0.4) - ripple);
    }
    p.needsUpdate = true;
    cloth.computeVertexNormals();
  }

  const ground = (world, x, z) => world.groundAt(x, z) || (world.isWater?.(x, z) ? -1 : 0);
  // What is underfoot: the ground, or a roof that is not above where the feet just were.
  function floor(world, from) {
    let y = ground(world, s.x, s.z);
    for (const c of world.colliders) if (!c.wall && c.top > y && c.top <= from + 0.6 && inside(c, s.x, s.z, 0)) y = c.top;
    return y;
  }

  const webAt = () => (web ? [web.x, web.y, web.z] : null);
  function stop() {
    active = false;
    web = null;
    line.visible = false;
    u = 0;
    group.rotation.order = 'XYZ';
    group.remove(cape);
  }

  // The button: leap off the street or a roof. In a glide it also swoops up a little.
  function press(world) {
    if (!active) {
      const high = s.y > floor(world, s.y) + 1 || s.y > 12;
      active = s.airborne = true;
      s.vy = heroes.power === 'glide' ? (high ? 18 : 64) : 40;
      u = 30;
      wait = 0.12;
      swoop = 1;
      MOMENTS[heroes.power === 'glide' ? 'cape' : 'swing'](0.4);
    } else if (heroes.power === 'glide' && swoop <= 0) {
      swoop = 2;
      s.vy = Math.max(s.vy, 0) + 24;
      MOMENTS.cape(0.35);
    }
  }

  // Catch the tallest handy thing ahead. The swing itself runs straight along the way we face, so
  // it never drags the hero sideways into a wall.
  function shoot(world) {
    const fx = Math.sin(s.heading), fz = Math.cos(s.heading), reach = 24 + u * 0.3;
    const ax = s.x + fx * reach, az = s.z + fz * reach;
    let best = null, score = Infinity;
    for (const c of world.colliders) {
      if (c.wall || c.top < Math.max(18, s.y - 6)) continue;
      const x = clamp(ax, c.minX, c.maxX), z = clamp(az, c.minZ, c.maxZ);
      const d = Math.hypot(x - ax, z - az);
      if (d > 45 || (x - s.x) * fx + (z - s.z) * fz < 6) continue;
      const rank = d - Math.min(c.top, s.y + 30) * 0.4;
      if (rank < score) { score = rank; best = { x, z, top: c.top }; }
    }
    if (!best) { wait = 0.2; return; }
    const h = Math.max(s.y + 14, Math.min(s.y + 28, best.top));
    web = { x: best.x, z: best.z, y: Math.min(best.top, h), h, ahead: reach, len: Math.hypot(reach, h - s.y), age: 0 };
    s.vy = Math.min(s.vy, 4);
    MOMENTS.thwip(0.3);
  }

  function swing(dt, input, world) {
    if (!input.action && web) {   // let go: fly off with a kick
      web = null;
      MOMENTS.swing(0.3);
      wait = 0.08;
      s.vy += 14;
      u += 8;
    }
    if (input.action && !web && wait <= 0 && s.y < CEILING - 25) shoot(world);
    u = toward(u, input.back ? 26 : input.boost ? 82 : input.go ? 66 : 52, dt * (web ? 26 : 9));
    if (!web) {
      s.vy = Math.max(input.action ? -9 : -34, s.vy - 46 * dt);   // nothing to catch yet: glide
      return;
    }
    web.age += dt;
    s.vy -= 62 * dt;
  }

  // Keeps the hero on the end of the rope, after the move.
  function rope(dt, world) {
    if (!web) return;
    web.ahead -= u * dt;
    const most = web.h - ground(world, s.x, s.z) - 12;
    if (web.len > most) web.len = Math.max(most, web.len - 45 * dt);
    let dx = -web.ahead, dy = s.y - web.h;
    const d = Math.hypot(dx, dy);
    if (d > web.len) {
      const nx = dx / d, ny = dy / d, out = u * nx + s.vy * ny;
      web.ahead = -nx * web.len;
      s.y = web.h + ny * web.len;
      if (out > 0) { u = Math.max(34, u - out * nx); s.vy -= out * ny; }
    }
    // Far enough up the other side: the next web follows, as long as the button is held.
    if (web.ahead < -web.len * 0.72 && s.vy > 0) {
      web = null;
      MOMENTS.swing(0.3);
      wait = 0.12;
      s.vy += 6;
    }
  }

  function glide(dt, input) {
    const dive = input.back, level = input.go;
    u = toward(u, dive ? 82 : level ? 32 : input.boost ? 60 : 40, dt * (dive ? 34 : level ? 22 : 12));
    // Levelling out after a dive trades the speed back for height.
    const sink = dive ? -36 : level && u > 44 ? (u - 40) * 0.8 : level ? -4 : -7;
    s.vy = toward(s.vy, sink, dt * (s.vy > sink ? 44 : 70));
  }

  // Over low things, round tall ones.
  function avoid(dt, world) {
    const probe = (turn, far) => {
      const x = s.x + Math.sin(s.heading + turn) * far, z = s.z + Math.cos(s.heading + turn) * far;
      return world.colliders.find((c) => c.top > s.y + 1 && inside(c, x, z, 3));
    };
    const far = Math.max(14, u * 0.55), hit = probe(0, far) || probe(0, far * 0.5);
    if (!hit) return;
    if (!hit.wall && hit.top - s.y < 26) { s.vy = Math.max(s.vy, Math.min(44, (hit.top - s.y + 5) * 2.4)); return; }
    const clear = [0.5, -0.5, 1, -1, 1.6, -1.6].find((a) => !probe(a, far));
    if (clear === undefined) s.vy = Math.max(s.vy, 34);
    else s.heading += Math.sign(clear) * 2.8 * dt;
  }

  // Touching a wall: slide off it and scramble up, so there is no getting stuck.
  function walls(world, from) {
    for (const c of world.colliders) {
      if (c.top <= s.y + 0.6 || (!c.wall && c.top <= from + 0.6) || !inside(c, s.x, s.z, 2)) continue;
      const cx = (c.minX + c.maxX) / 2, cz = (c.minZ + c.maxZ) / 2;
      const ox = (c.maxX - c.minX) / 2 + 2 - Math.abs(s.x - cx), oz = (c.maxZ - c.minZ) / 2 + 2 - Math.abs(s.z - cz);
      if (ox < oz) s.x += (s.x >= cx ? 1 : -1) * ox;
      else s.z += (s.z >= cz ? 1 : -1) * oz;
      s.vy = Math.max(s.vy, 34);
      u = Math.max(14, u * 0.9);
    }
  }

  // `aim` (a mode's ring or landing spot) steers gently towards it while the player is not steering.
  function fly(dt, input, world, aim) {
    const turn = input.turn || 0;
    s.heading += turn * TURN * dt;
    const far = aim ? Math.hypot(aim.x - s.x, aim.z - s.z) : 0;
    if (aim && !turn) {
      const a = turnTo(s, aim.x, aim.z);
      if (aim.land || Math.abs(a) < 1.3) s.heading += clamp(a, -1, 1) * dt * (aim.land && far < 60 ? 3 : 1.6);
      if (!aim.land && far < 110 && Math.abs(a) < 0.7) s.y = toward(s.y, aim.y, dt * 14);
    }
    if (Math.max(Math.abs(s.x), Math.abs(s.z)) > world.edge - 80) s.heading += clamp(turnTo(s, 0, 0), -1, 1) * dt * 2.5;
    if (heroes.power === 'web') swing(dt, input, world);
    else glide(dt, input);
    // Coming in to the landing spot: sink onto it rather than sail over.
    if (aim?.land && far < 120) {
      u = toward(u, Math.max(8, Math.min(40, far * 0.8)), dt * 60);
      if (far < 90) s.vy = Math.min(s.vy, -(s.y - aim.y) * Math.max(u, 20) / Math.max(far, 14));
    }
    avoid(dt, world);
    const from = s.y;
    s.x += Math.sin(s.heading) * u * dt;
    s.z += Math.cos(s.heading) * u * dt;
    s.y += s.vy * dt;
    rope(dt, world);
    if (s.y > CEILING) { s.y = CEILING; s.vy = Math.min(0, s.vy); }
    walls(world, from);
    s.y = Math.max(s.y, ground(world, s.x, s.z));   // rising hillsides carry the hero up
    const g = floor(world, Math.max(from, s.y));
    if (s.y > g || s.vy > 0) return;
    s.y = g;
    // Water splashes you back up, and a held web keeps going. Anything else is a soft landing.
    if (world.isWater?.(s.x, s.z) || (heroes.power === 'web' && input.action)) {
      s.vy = 36;
      web = null;
      wait = 0.15;
    } else {
      active = s.airborne = false;
      web = null;
      s.vy = u = 0;
      s.landedAir = 1;
      MOMENTS.alight(0.4);
    }
  }

  function update(dt, input, world, aim) {
    const power = heroes.power;
    if (!power) { if (active || cape.parent) stop(); return walker.update(dt, input, world); }
    clock += dt;
    wait -= dt;
    swoop -= dt;
    s.crashed = s.landedAir = s.stepped = 0;
    if (!active) {
      const g = floor(world, s.y);
      if (s.y - g > 2) { active = s.airborne = true; u = Math.max(14, s.speed); }   // stepped off a roof
      else if (g <= ground(world, s.x, s.z)) walker.update(dt, input, world);
      else {   // on a roof: turn and stroll about
        s.heading += (input.turn || 0) * TURN * dt;
        s.speed = input.go ? 12 : input.back ? -8 : 0;
        s.x += Math.sin(s.heading) * s.speed * dt;
        s.z += Math.cos(s.heading) * s.speed * dt;
        s.y = g;
        group.position.set(s.x, s.y, s.z);
        group.rotation.set(0, s.heading, 0);
      }
    }
    if (active) {
      fly(dt, input, world, aim);
      if (active) wind(0.05 + Math.min(0.2, (u + Math.abs(s.vy)) / 500), 250 + (u + Math.abs(s.vy)) * 6);
      s.speed = u;
      group.position.set(s.x, s.y, s.z);
    }
    const turn = input.turn || 0;
    const tip = !active ? 0 : web ? Math.atan2(web.ahead, web.h - s.y) : power === 'glide' ? clamp(1.25 - s.vy * 0.015, 0.7, 1.9) : clamp(0.4 - s.vy * 0.012, -0.2, 0.9);
    const ease = Math.min(1, dt * 8);
    lean += (tip - lean) * ease;
    roll += ((active ? -turn * 0.45 : 0) - roll) * ease;
    group.rotation.order = 'YXZ';
    if (active) group.rotation.set(lean, s.heading, roll);

    line.visible = !!web;
    if (web) {
      line.position.set(s.x, s.y + HAND, s.z);
      end.set(web.x, web.y, web.z).sub(line.position);
      const length = end.length();
      line.quaternion.setFromUnitVectors(UPWARD, end.normalize());
      line.scale.set(1, length * Math.min(1, web.age / 0.1), 1);
    }
    if (power === 'glide') {
      if (cape.parent !== group) group.add(cape);
      flutter(dt);
    } else group.remove(cape);
    return s;
  }

  // Behind and a little above, easing the offset (not the position) so speed never makes it lag.
  const offset = new THREE.Vector3(), want = new THREE.Vector3();
  let camHeading = 0, pull = 1, tracking = false;
  function camera(dt, cam, world, rig, first) {
    if (!tracking) {
      camHeading = s.heading;
      pull = 1;
      offset.set(cam.position.x - s.x, cam.position.y - s.y - 3, cam.position.z - s.z);
      if (offset.length() > 90) offset.setLength(90);
      tracking = true;
    }
    camHeading += Math.atan2(Math.sin(s.heading - camHeading), Math.cos(s.heading - camHeading)) * Math.min(1, dt * 3.5);
    const fx = Math.sin(camHeading), fz = Math.cos(camHeading);
    if (first) {
      cam.position.set(s.x + fx * 1.5, s.y + 5.6, s.z + fz * 1.5);
      cam.lookAt(s.x + fx * 30, s.y + 1 + clamp(s.vy * 0.2, -10, 8), s.z + fz * 30);
      return;
    }
    const [back, up] = rig(34 + u * 0.12, 13);
    offset.lerp(want.set(-fx * back, up, -fz * back), 1 - Math.exp(-dt * 5));
    // Move in when a building comes between, quickly, and back out slowly.
    let near = 1;
    for (const c of world.colliders) {
      if (c.top < 12) continue;
      for (let t = 0.15; t < near; t += 0.07) {
        if (c.top > s.y + 3 + offset.y * t && inside(c, s.x + offset.x * t, s.z + offset.z * t, 1)) near = t;
      }
    }
    near = Math.max(0.3, near - 0.05);
    pull += (near - pull) * Math.min(1, dt * (near < pull ? 10 : 2));
    cam.position.set(s.x + offset.x * pull, s.y + 3 + offset.y * pull + (1 - pull) * 8, s.z + offset.z * pull);
    cam.lookAt(s.x + fx * 16, s.y + 2, s.z + fz * 16);
  }

  // Stand on the nearest tall roof, ready to leap.
  function perch(world, x, z) {
    let best = null, rank = -Infinity;
    for (const c of world.colliders) {
      if (c.wall || c.top < 42) continue;
      const d = Math.hypot((c.minX + c.maxX) / 2 - x, (c.minZ + c.maxZ) / 2 - z);
      if (d < 220 && c.top - d * 0.25 > rank) { rank = c.top - d * 0.25; best = c; }
    }
    if (!best) return false;
    stop();
    // Toes near the edge, clear of whatever is built on the roof, looking out the way we face.
    const hx = (best.maxX - best.minX) / 2 - 1, hz = (best.maxZ - best.minZ) / 2 - 1;
    const cx = (best.minX + best.maxX) / 2, cz = (best.minZ + best.maxZ) / 2;
    walker.start(cx + clamp(Math.sin(s.heading) * 40, -hx, hx), best.top, cz + clamp(Math.cos(s.heading) * 40, -hz, hz), s.heading);
    s.airborne = false;
    group.position.set(s.x, s.y, s.z);
    tracking = false;
    return true;
  }

  return {
    update, press, camera, perch,
    get web() { return webAt(); },
    stop: () => { stop(); tracking = false; },
    release: () => { tracking = false; },
    get active() { return active; },
  };
}
