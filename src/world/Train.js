import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createKit } from '../gfx/Kit.js';
import { note } from '../fx/Sound.js';

// The city train: a square loop round the start area, with barriers and flashing lights where the
// three main roads cross it. The barriers close as the train comes, and the car has to wait.
export const RAIL = 270;            // half size of the loop; City.js keeps these blocks clear
const SIDE = 2 * RAIL, LAP = 4 * SIDE, SPEED = 30, CARS = 5, GAP = 17;

// Position and heading d units round the loop.
function onTrack(d) {
  const t = ((d % LAP) + LAP) % LAP, k = Math.floor(t / SIDE), u = (t % SIDE) - RAIL;
  return [[u, RAIL, Math.PI / 2], [RAIL, -u, Math.PI], [-u, -RAIL, -Math.PI / 2], [-RAIL, u, 0]][k];
}

export function carriage(kit, i) {
  kit.box('dark', 0, 1.4, 0, 7, 1.2, 15);
  [-5, 5].forEach((z) => [-3, 3].forEach((x) => kit.cyl('black', x, 1.3, z, 1.3, 1.2, 'x')));
  if (i === 0) {
    kit.box('red', 0, 2.6, 2, 5.4, 4.4, 10);
    kit.box('red', 0, 2.6, -5, 7, 7.4, 4.6);
    kit.box('glass', 0, 7, -5, 7.2, 2, 4);
    kit.brick('dark', 0, 10, -5, 7.6, 0.8, 5.4);
    kit.cyl('black', 0, 8.6, 4.5, 1.2, 3.4);
    kit.cyl('yellow', 0, 10.6, 4.5, 1.7, 0.8);
    kit.box('yellow', 0, 4, 7.2, 2, 2, 0.4);
    return;
  }
  const colour = ['blue', 'green', 'yellow', 'orange'][i - 1];
  kit.box(colour, 0, 2.6, 0, 7, 6, 14.6);
  [-4.5, 0, 4.5].forEach((z) => [-3.6, 3.6].forEach((x) => kit.box('glass', x, 4.8, z, 0.3, 2.6, 3)));
  kit.brick('white', 0, 8.6, 0, 7.4, 0.8, 15);
}

export function createTrain(scene, colliders) {
  // Track, crossings and posts never smash.
  const kit = createKit();
  // A gravel bed all round, boards where the roads cross, close sleepers and two steel rails.
  [-1, 1].forEach((s) => {
    kit.box('grey', 0, 0.12, s * RAIL, 2 * RAIL + 11.5, 0.3, 11.5);
    kit.box('grey', s * RAIL, 0.1, 0, 11.5, 0.3, 2 * RAIL - 11.5);
    [-60, 0, 60].forEach((v) => {
      kit.box('dark', v, 0.2, s * RAIL, 16, 0.4, 9.4);
      kit.box('dark', s * RAIL, 0.2, v, 9.4, 0.4, 16);
    });
  });
  for (let d = 0; d < LAP; d += 2.5) {
    const [x, z, h] = onTrack(d);
    if ([-60, 0, 60].some((v) => Math.abs((Math.abs(x) === RAIL ? z : x) - v) < 8)) continue;
    kit.box('brown', x, 0.4, z, 9, 0.25, 1.2, 0, h);
  }
  [-1, 1].forEach((s) => [RAIL - 2.8, RAIL + 2.8].forEach((o) => {
    kit.box('dark', 0, 0.6, s * o, 2 * o, 0.45, 0.7);
    kit.box('dark', s * o, 0.6, 0, 0.7, 0.45, 2 * o);
  }));

  // Crossings: [x, z, road runs along x].
  const crossings = [];
  [-60, 0, 60].forEach((v) => [-RAIL, RAIL].forEach((r) => crossings.push([v, r, false], [r, v, true])));
  const lamps = [new THREE.MeshBasicMaterial({ color: 0x551111 }), new THREE.MeshBasicMaterial({ color: 0x551111 })];
  const lamp = new THREE.SphereGeometry(0.9, 10, 8);
  // An arm is six striped lengths in one mesh, the colours carried per point.
  const stripes = mergeGeometries(Array.from({ length: 6 }, (_, i) => {
    const g = new THREE.BoxGeometry(2.8, 0.8, 0.8).translate(1.4 + i * 2.8, 0, 0);
    const c = new THREE.Color(i % 2 ? 0xffffff : 0xd9261c), colours = [];
    for (let v = 0; v < g.attributes.position.count; v++) colours.push(c.r, c.g, c.b);
    return g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  }));
  const painted = new THREE.MeshStandardMaterial({ vertexColors: true });
  const gates = crossings.map(([x, z, alongX]) => {
    const barriers = [], walls = [];
    [-1, 1].forEach((side) => {
      // One barrier each side of the track, hinged at the road's edge.
      const px = alongX ? x + side * 8 : x - 8.5, pz = alongX ? z - 8.5 : z + side * 8;
      kit.box('dark', px, 0, pz, 1.2, 4, 1.2);
      const arm = new THREE.Mesh(stripes, painted);
      arm.position.set(px, 3.6, pz);
      arm.rotation.set(0, alongX ? -Math.PI / 2 : 0, 1.45, 'YXZ');
      const light = new THREE.Mesh(lamp, lamps[side > 0 ? 1 : 0]);
      light.position.set(px, 5, pz);
      scene.add(arm, light);
      barriers.push(arm);
      const cx = alongX ? px : x, cz = alongX ? z : pz;
      const wx = alongX ? 1 : 16, wz = alongX ? 16 : 1;
      walls.push(colliders[colliders.push({ minX: cx - wx / 2, maxX: cx + wx / 2, minZ: cz - wz / 2, maxZ: cz + wz / 2, top: -1, wall: true }) - 1]);
    });
    return { x, z, barriers, walls, shut: 0 };
  });
  const before = scene.children.length;
  kit.build(scene);
  scene.children.slice(before).forEach((m) => { m.userData.debris = true; });

  const cars = Array.from({ length: CARS }, (_, i) => {
    const k = createKit(), g = new THREE.Group();
    carriage(k, i);
    k.build(g);
    scene.add(g);
    return g;
  });

  let d = 0, time = 0, toot = 0;
  function update(dt, player) {
    d += SPEED * dt;
    time += dt;
    toot -= dt;
    cars.forEach((g, i) => {
      const [x, z, h] = onTrack(d - i * GAP);
      g.position.set(x, 0.2, z);
      g.rotation.y = h;
    });
    lamps.forEach((m, i) => m.color.setHex(Math.floor(time * 3) % 2 === i ? 0xff2a1a : 0x551111));
    for (const gate of gates) {
      // Shut from a little before the engine arrives until the last carriage is past.
      const near = cars.some((c) => Math.hypot(c.position.x - gate.x, c.position.z - gate.z) < 20);
      const [ax, az] = onTrack(d + 40);
      const closing = near || Math.hypot(ax - gate.x, az - gate.z) < 24;
      // Never drop a wall onto a car that is already on the crossing.
      const onIt = Math.abs(player.x - gate.x) < 13 && Math.abs(player.z - gate.z) < 13;
      gate.shut += ((closing ? 1 : 0) - gate.shut) * Math.min(1, dt * 4);
      gate.barriers.forEach((a) => { a.rotation.z = 1.45 * (1 - gate.shut); });
      gate.walls.forEach((w) => { w.top = closing && !onIt ? 8 : -1; });
    }
    const head = cars[0].position;
    if (toot <= 0 && Math.hypot(head.x - player.x, head.z - player.z) < 130) {
      toot = 9;
      [370, 466].forEach((f) => note(f, 0, 0.5, 'triangle', 0.08));
    }
  }

  return { update, gates };
}
