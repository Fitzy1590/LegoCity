// A glass lift on the side of any tall building: step on the blue mat beside it, ride to the roof,
// and look out over the city. ACTION (DOWN) or the blue mat up there brings you back.
import * as THREE from 'three';
import { note } from '../fx/Sound.js';

const TALL = 30, LOOK = 34, SPEED = 26, PAD = 2.6;
export const ROOF_VIEW = { eye: 6, back: 30, up: 14 };

export function createLifts(scene, doors = []) {
  const frame = new THREE.MeshStandardMaterial({ color: 0xf2cd37 }), glass = new THREE.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.35, depthWrite: false });
  const blue = new THREE.MeshBasicMaterial({ color: 0x00a8ff });
  const box = (group, mat, x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y + h / 2, z); group.add(m); return m; };
  // The cabin and the mat in front of it; a second mat marks the way down on the roof.
  const cabin = new THREE.Group(), mat = new THREE.Group(), back = new THREE.Group();
  for (const [x, z] of [[-3, -2], [3, -2], [-3, 2], [3, 2]]) box(cabin, frame, x, 0, z, 0.5, 9, 0.5);
  box(cabin, frame, 0, -0.5, 0, 6.6, 0.5, 4.6);
  box(cabin, frame, 0, 9, 0, 6.6, 0.6, 4.6);
  box(cabin, glass, 0, 0, 0, 6, 9, 4);
  for (const group of [mat, back]) { box(group, blue, 0, 0.2, 0, 5, 0.3, 5); box(group, frame, 0, 0.5, 0, 1.6, 0.2, 1.6); }
  for (const g of [cabin, mat, back]) { g.visible = false; g.traverse((o) => { o.userData.debris = true; }); scene.add(g); }

  const chime = (list) => list.forEach((f, i) => note(f, i * 0.14, 0.3, 'triangle', 0.14));
  let lift = null, mode = '', y = 0, wait = 0, armed = true, roof = null;

  // The nearest face of a tall building, with clear ground in front of it.
  function find(s, world) {
    let best = null, near = LOOK;
    for (const c of world.colliders) {
      if (c.wall || c.top < TALL || c.maxX - c.minX < 9 || c.maxZ - c.minZ < 9) continue;
      const cx = (c.minX + c.maxX) / 2, cz = (c.minZ + c.maxZ) / 2;
      // [mat x, mat z, the way out from the face]
      for (const [x, z, ox, oz] of [[cx, c.minZ, 0, -1], [cx, c.maxZ, 0, 1], [c.minX, cz, -1, 0], [c.maxX, cz, 1, 0]]) {
        const px = x + ox * 7, pz = z + oz * 7, d = Math.hypot(px - s.x, pz - s.z);
        if (d >= near || doors.some((o) => Math.hypot(o.x - px, o.z - pz) < 14)) continue;
        if (world.colliders.some((o) => o !== c && o.top > 1 && px > o.minX - 2 && px < o.maxX + 2 && pz > o.minZ - 2 && pz < o.maxZ + 2)) continue;
        near = d;
        best = { c, x, z, ox, oz, px, pz };
      }
    }
    return best;
  }

  function place() {
    const l = lift;
    cabin.position.set(l.x + l.ox * 2.6, y, l.z + l.oz * 2.6);
    cabin.rotation.y = l.ox ? Math.PI / 2 : 0;
    mat.position.set(l.px, l.ground, l.pz);
  }

  // What the walker needs of a world while up there: a flat roof with an edge all round.
  function roofWorld(c) {
    const wall = (minX, maxX, minZ, maxZ) => ({ minX, maxX, minZ, maxZ, top: 1e9, wall: true });
    const e = 0.5;
    return { colliders: [wall(c.minX - 9, c.minX + e, c.minZ - 9, c.maxZ + 9), wall(c.maxX - e, c.maxX + 9, c.minZ - 9, c.maxZ + 9),
      wall(c.minX, c.maxX, c.minZ - 9, c.minZ + e), wall(c.minX, c.maxX, c.maxZ - e, c.maxZ + 9)], groundAt: () => c.top, isWater: () => false };
  }

  function stand(walker, height, x, z, heading) {
    walker.start(x, height, z, heading);
    walker.state.airborne = false;
  }

  function leave() {
    lift = roof = null;
    mode = '';
    cabin.visible = mat.visible = back.visible = false;
  }

  function down(walker) {
    if (mode !== 'roof') return;
    mode = 'down';
    cabin.visible = true;
    stand(walker, y, cabin.position.x, cabin.position.z, lift.heading);
    back.visible = false;
    chime([784, 659, 523]);
  }

  // Moves the walker while a lift or a roof is in charge of them; otherwise leaves them alone (null).
  function step(dt, walker, input, world) {
    const s = walker.state;
    if (mode === 'up' || mode === 'down') {
      const to = mode === 'up' ? lift.c.top : lift.ground;
      y = mode === 'up' ? Math.min(to, y + SPEED * dt) : Math.max(to, y - SPEED * dt);
      place();
      Object.assign(s, { x: cabin.position.x, y, z: cabin.position.z, speed: 0, vy: 0, airborne: false });
      walker.pose(s, dt);
      if (y !== to) return s;
      chime([1047, 1319]);
      if (mode === 'up') {
        mode = 'roof';
        const { c, ox, oz } = lift, half = ox ? (c.maxX - c.minX) / 2 : (c.maxZ - c.minZ) / 2;
        const x = lift.x - ox * Math.min(7, half), z = lift.z - oz * Math.min(7, half);
        stand(walker, c.top, x, z, lift.heading);
        back.position.set(lift.x - ox * 2.8, c.top, lift.z - oz * 2.8);
        back.visible = true;
        cabin.visible = false;   // out of the way of the view
        armed = false;
      } else {
        mode = '';
        stand(walker, lift.ground, lift.px, lift.pz, lift.heading + Math.PI);
        armed = false;
      }
      return s;
    }
    if (mode === 'roof') {
      walker.update(dt, input, roof);
      const d = Math.hypot(s.x - back.position.x, s.z - back.position.z);
      if (d > PAD + 1) armed = true;
      else if (armed && d < PAD && !s.airborne) down(walker);
      return s;
    }
    // On the ground: keep one lift standing by the nearest tall building.
    if ((wait -= dt) <= 0) {
      wait = 0.4;
      const found = find(s, world);
      if (found && (!lift || found.px !== lift.px || found.pz !== lift.pz) && (!lift || Math.hypot(s.x - lift.px, s.z - lift.pz) > 9)) {
        lift = { ...found, ground: world.groundAt(found.px, found.pz), heading: Math.atan2(-found.ox, -found.oz) };
        armed = Math.hypot(s.x - lift.px, s.z - lift.pz) > PAD + 1;
      } else if (lift && (Math.hypot(s.x - lift.px, s.z - lift.pz) > 60 || !world.colliders.includes(lift.c))) lift = null;
      if (lift) { y = lift.ground; place(); }
      cabin.visible = mat.visible = !!lift;
    }
    if (!lift) return null;
    const d = Math.hypot(s.x - lift.px, s.z - lift.pz);
    if (d > PAD + 1) armed = true;
    else if (armed && d < PAD && !s.airborne) {
      mode = 'up';
      roof = roofWorld(lift.c);
      y = lift.ground;
      s.goto = null;
      stand(walker, y, cabin.position.x, cabin.position.z, lift.heading);
      chime([523, 659, 784]);
      return s;
    }
    return null;
  }

  return {
    step, leave, down,
    get busy() { return !!mode; },   // riding or up on a roof
    get roof() { return mode === 'roof' ? roof : null; },
  };
}
