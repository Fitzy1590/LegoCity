// Play pads by the start: giant bowling, giant football and a domino chain. Each moving set is one
// mesh or one InstancedMesh, so a pad costs a single draw call, and it is only drawn when near.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createKit } from '../gfx/Kit.js';
import { PALETTE } from '../gfx/LegoMaterials.js';
import { FX } from '../fx/Sound.js';
import { crumble } from '../fx/Engine.js';

export const PADS = { bowling: { x: -30, z: 150 }, football: { x: 30, z: 150 }, domino: { x: -30, z: -150 } };
const SHOW = 320, REACH = 7;
const CONFETTI = [0xc91a09, 0xfe8a18, 0xf2cd37, 0x9bbf2a, 0x0055bf, 0x8a3fc0];

// One geometry with a colour per part.
export function painted(parts) {
  const c = new THREE.Color();
  return mergeGeometries(parts.map(([color, g]) => {
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    c.setHex(PALETTE[color]);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return g;
  }));
}
export const paintMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25 });

export function createToys(scene, world, burst) {
  const add = (mesh) => { mesh.userData.debris = true; mesh.frustumCulled = false; scene.add(mesh); return mesh; };
  const confetti = (x, y, z) => burst.shatter(Array.from({ length: 36 }, (_, i) => (
    { x: x + Math.random() * 8 - 4, y: y + Math.random() * 6, z: z + Math.random() * 8 - 4, w: 1.2, h: 0.4, d: 1.2, color: CONFETTI[i % 6] })), 0, 0);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);

  // Goal posts, and a giant pin and brick as signs so each pad can be spotted from the road.
  const kit = createKit();
  const G = PADS.football, B = PADS.bowling, D = PADS.domino;
  [-9, 9].forEach((z) => kit.box('white', G.x + 18, 0, G.z + z, 1, 9, 1));
  kit.box('white', G.x + 18, 9, G.z, 1, 1, 19);
  kit.cyl('white', B.x - 20, 6, B.z + 20, 2.4, 12); kit.cyl('red', B.x - 20, 10, B.z + 20, 2.5, 1.6); kit.cyl('white', B.x - 20, 14, B.z + 20, 1.6, 4);
  ['red', 'yellow', 'blue'].forEach((c, i) => kit.brick(c, D.x - 20, i * 4, D.z + 20, 5, 4, 3));
  kit.build(scene);

  // Bowling: ten pins in a triangle.
  const pinGeo = painted([['white', new THREE.CylinderGeometry(1.5, 1.8, 4, 10).translate(0, 2, 0)],
    ['red', new THREE.CylinderGeometry(1.1, 1.5, 1, 10).translate(0, 4.5, 0)], ['white', new THREE.SphereGeometry(1.4, 10, 8).translate(0, 6, 0)]]);
  const spots = [];
  for (let row = 0; row < 4; row++) for (let i = 0; i <= row; i++) spots.push([B.x + 4 - row * 4.5, B.z + (i - row / 2) * 5]);
  const pins = add(new THREE.InstancedMesh(pinGeo, paintMaterial, spots.length));
  const pin = spots.map(() => ({}));

  // Football: one big ball.
  const ball = add(new THREE.Mesh(painted([['white', new THREE.SphereGeometry(4, 18, 14)],
    ...[[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(([x, y, z]) =>
      ['black', new THREE.SphereGeometry(1.5, 8, 6).translate(x * 2.9, y * 2.9, z * 2.9)])]), paintMaterial));
  const kick = { x: G.x, z: G.z, vx: 0, vz: 0 };

  // Dominoes along an S-shaped line.
  const line = Array.from({ length: 16 }, (_, i) => [D.x - 18 + i * 2.4, D.z + Math.sin(i / 15 * Math.PI * 2) * 9]);
  const tiles = add(new THREE.InstancedMesh(new THREE.BoxGeometry(3.6, 7, 1.1), new THREE.MeshStandardMaterial({ roughness: 0.25 }), line.length));
  const colors = ['red', 'orange', 'yellow', 'lime', 'blue', 'purple'];
  const tile = line.map(([x, z], i) => {
    tiles.setColorAt(i, new THREE.Color(PALETTE[colors[i % colors.length]]));
    const [ax, az] = line[Math.max(0, i - 1)], [bx, bz] = line[Math.min(line.length - 1, i + 1)];
    return { x, z, yaw: Math.atan2(bx - ax, bz - az) };
  });

  function place(mesh, i, x, z, yaw, tip, lift) {
    q.setFromEuler(e.set(tip, yaw, 0));
    p.set(0, lift, 0).applyQuaternion(q).add({ x, y: 0.4, z });
    mesh.setMatrixAt(i, m.compose(p, q, one));
    mesh.instanceMatrix.needsUpdate = true;
  }
  const resetPins = () => spots.forEach(([x, z], i) => { Object.assign(pin[i], { x, z, vx: 0, vz: 0, yaw: 0, tip: 0, down: false }); place(pins, i, x, z, 0, 0, 0); });
  const resetTiles = () => tile.forEach((t, i) => { Object.assign(t, { tip: 0, dir: 0, speed: 0 }); place(tiles, i, t.x, t.z, t.yaw, 0, 3.5); });
  resetPins();
  resetTiles();

  function knock(o, vx, vz) {
    o.vx = vx; o.vz = vz;
    if (o.down) return;
    o.down = true;
    o.yaw = Math.atan2(vx, vz);
    crumble();
  }
  let pinsDown = 0, tilesDown = 0;
  function bowling(dt, s, vx, vz) {
    let moved = false;
    pin.forEach((o, i) => {
      if (s.y < 6 && Math.abs(s.speed) > 3 && Math.hypot(s.x - o.x, s.z - o.z) < REACH)
        knock(o, vx * 0.8 + (o.x - s.x) * 3, vz * 0.8 + (o.z - s.z) * 3);
      if (!o.down) return;
      const fast = Math.hypot(o.vx, o.vz);
      if (fast > 6) for (const other of pin) if (!other.down && Math.hypot(other.x - o.x, other.z - o.z) < 5.5) knock(other, o.vx * 0.8 + (other.x - o.x) * 2, o.vz * 0.8 + (other.z - o.z) * 2);
      if (fast < 0.5 && o.tip > 1.5) return;
      o.x = THREE.MathUtils.clamp(o.x + o.vx * dt, B.x - 21, B.x + 21);
      o.z = THREE.MathUtils.clamp(o.z + o.vz * dt, B.z - 21, B.z + 21);
      o.vx *= Math.exp(-2 * dt); o.vz *= Math.exp(-2 * dt);
      o.tip = Math.min(1.55, o.tip + dt * 6);
      place(pins, i, o.x, o.z, o.yaw, o.tip, 0);
      moved = true;
    });
    if (!pin.every((o) => o.down)) return;
    if (!pinsDown) { confetti(B.x, 6, B.z); FX.jingle(1); }
    pinsDown += dt;
    if (pinsDown > 4 && !moved) { pinsDown = 0; resetPins(); }
  }

  function football(dt, s, vx, vz) {
    const dx = kick.x - s.x, dz = kick.z - s.z, d = Math.hypot(dx, dz) || 1;
    if (s.y < 6 && d < REACH + 3) {
      const push = Math.max(14, Math.abs(s.speed) * 1.2);
      kick.vx = dx / d * push + vx * 0.3; kick.vz = dz / d * push + vz * 0.3;
    }
    kick.x += kick.vx * dt; kick.z += kick.vz * dt;
    kick.vx *= Math.exp(-0.9 * dt); kick.vz *= Math.exp(-0.9 * dt);
    if (kick.x > G.x + 18 && Math.abs(kick.z - G.z) < 8) {
      confetti(kick.x, 5, kick.z); FX.jingle(1);
      Object.assign(kick, { x: G.x - 6, z: G.z, vx: 0, vz: 0 });
    }
    for (const [axis, speed, mid] of [['x', 'vx', G.x], ['z', 'vz', G.z]]) {
      if (Math.abs(kick[axis] - mid) <= 20) continue;
      kick[axis] = mid + 20 * Math.sign(kick[axis] - mid);
      kick[speed] *= -0.7;
    }
    ball.position.set(kick.x, 4.4, kick.z);
    ball.rotation.x += kick.vz * dt / 4; ball.rotation.z -= kick.vx * dt / 4;
  }

  function dominoes(dt, s, vx, vz) {
    tile.forEach((t, i) => {
      if (!t.dir && s.y < 6 && Math.abs(s.speed) > 2 && Math.hypot(s.x - t.x, s.z - t.z) < REACH) {
        t.dir = vx * Math.sin(t.yaw) + vz * Math.cos(t.yaw) < 0 ? -1 : 1;
        crumble();
      }
      if (!t.dir || t.tip >= 1.3) return;
      t.speed += dt * 7;
      t.tip = Math.min(1.3, t.tip + t.speed * dt);
      place(tiles, i, t.x, t.z, t.yaw + (t.dir < 0 ? Math.PI : 0), t.tip, 3.5);
      if (t.tip > 0.4) for (const n of [tile[i - 1], tile[i + 1]]) if (n && !n.dir) {
        n.dir = tile.indexOf(n) > i ? 1 : -1;
        crumble();
      }
    });
    if (!tile.every((t) => t.tip >= 1.3)) return;
    if (!tilesDown) { confetti(D.x, 6, D.z); FX.jingle(1); }
    tilesDown += dt;
    if (tilesDown > 4 && Math.hypot(s.x - D.x, s.z - D.z) > 30) { tilesDown = 0; resetTiles(); }
  }

  const games = [[B, pins, bowling], [G, ball, football], [D, tiles, dominoes]];
  function update(dt, s) {
    const vx = Math.sin(s.heading) * s.speed, vz = Math.cos(s.heading) * s.speed;
    for (const [at, mesh, step] of games) {
      mesh.visible = Math.hypot(s.x - at.x, s.z - at.z) < SHOW;
      if (mesh.visible) step(dt, s, vx, vz);
    }
  }
  return { update };
}
