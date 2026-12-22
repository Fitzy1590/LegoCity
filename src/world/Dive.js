// Under the sea: the submarine swims with schools of fish, friendly sharks, whales, turtles and
// more, and picks up treasure. The HORN makes a sonar ping that sets everyone wiggling.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createKit } from '../gfx/Kit.js';
import { note } from '../fx/Sound.js';

const R = 220, DEPTH = 12;

// One merged, vertex-coloured shape per species: one draw call however many swim.
const BOX = new THREE.BoxGeometry(1, 1, 1), BALL = new THREE.SphereGeometry(0.5, 12, 8), CONE = new THREE.ConeGeometry(0.5, 1, 8);
const paint = new THREE.Color();
function shape(parts) {
  const list = parts.map(([geo, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0]) => {
    const g = geo.clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(w, h, d)));
    g.deleteAttribute('uv');
    paint.setHex(color);
    const c = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < c.length; i += 3) c.set([paint.r, paint.g, paint.b], i);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  });
  return mergeGeometries(list);
}
const eyes = (x, y, z, s = 0.7) => [-1, 1].flatMap((k) => [
  [BALL, 0xffffff, k * x, y, z, s, s, s], [BALL, 0x1b1d22, k * (x + s * 0.32), y, z + s * 0.12, s * 0.55, s * 0.55, s * 0.55]]);
const tail = (color, z, size) => [[BOX, color, 0, size * 0.35, z, 0.25, size, size * 0.55, -0.6], [BOX, color, 0, -size * 0.35, z, 0.25, size, size * 0.55, 0.6]];

// Fish, facing +z. body colour, stripe or fin colour, width, height, length.
const fishShape = (body, trim, w, h, l) => shape([
  [BALL, body, 0, 0, 0, w, h, l],
  [BOX, trim, 0, 0, l * 0.05, w * 1.04, h * 0.62, l * 0.14],
  [BOX, trim, 0, h * 0.5, -l * 0.05, 0.25, h * 0.4, l * 0.3],
  ...tail(trim, -l * 0.55, h * 0.62),
  ...eyes(w * 0.36, h * 0.1, l * 0.28, Math.min(0.8, h * 0.3)),
]);
const sharkShape = (body, hammer) => shape([
  [BALL, body, 0, 0, 0, 5, 5, 17], [BALL, 0xf4f4f4, 0, -1, 1, 4.4, 3.4, 13],
  [CONE, body, 0, 3.6, -0.5, 1, 4, 3.6, -0.5], ...[-1, 1].map((k) => [BOX, body, k * 3.4, -1, 1, 4, 0.5, 2.4, 0, k * 0.5, k * -0.25]),
  ...tail(body, -9.4, 5),
  ...(hammer ? [[BOX, body, 0, 0, 7.6, 9, 1.4, 2], ...eyes(4.4, 0, 8, 1.3)] : eyes(2, 0.8, 5.6, 1.2)),
  // A big friendly grin.
  [BOX, 0x1b1d22, 0, -1.3, 7.4, 2.6, 0.35, 0.6], ...[-1, 1].map((k) => [BOX, 0x1b1d22, k * 1.4, -0.95, 7.3, 0.35, 0.9, 0.6, 0, 0, k * -0.5]),
]);
const whaleShape = (body, belly) => shape([
  [BALL, body, 0, 0, 2, 15, 13, 34], [BALL, belly, 0, -3, 4, 12.5, 8, 28],
  [BALL, body, 0, 0, -15, 6, 5, 14], [BOX, body, 0, 0, -22.5, 13, 1, 5],
  ...[-1, 1].map((k) => [BOX, body, k * 8.4, -3, 5, 8, 1, 4, 0, k * 0.6, k * -0.35]),
  ...eyes(6.2, 0, 11, 2), [BOX, 0x1b1d22, 0, -2.4, 18.2, 7, 0.5, 1],
]);

const KINDS = [
  // shape, how many schools, fish in each, speed, size spread
  [fishShape(0xfe8a18, 0xf4f4f4, 1.4, 2.2, 3.6), 3, 14, 9],     // clownfish
  [fishShape(0x2f7de0, 0xf2cd37, 1, 3, 3.6), 3, 12, 11],        // blue tang
  [fishShape(0xf2cd37, 0x1b1d22, 0.8, 3.6, 3), 3, 10, 7],       // butterfly fish
  [fishShape(0xc91a09, 0xfe8a18, 1.6, 2, 4), 3, 12, 10],        // snapper
  [fishShape(0x8a3fc0, 0xe4509a, 1.2, 2, 3.4), 2, 14, 12],
  [fishShape(0xb9c2cc, 0x6b7680, 0.8, 1.1, 2.8), 3, 30, 16],    // sardines
  [fishShape(0x9bbf2a, 0x287f46, 2.6, 2.6, 3.2), 2, 6, 6],      // puffers
  [fishShape(0x46c8d8, 0x0055bf, 1.4, 1.8, 7), 2, 4, 15],       // tuna
];

// Single creatures: shape, how many, orbit radius range, height range, turns per second.
const BEASTS = [
  { g: () => sharkShape(0x7d8a96), n: 3, r: [40, 130], y: [8, 20], v: 0.09 },
  { g: () => sharkShape(0x5d6b78, true), n: 2, r: [70, 170], y: [10, 24], v: 0.08 },
  { g: () => whaleShape(0x2b5f9e, 0xcfe6f7), n: 2, r: [90, 160], y: [20, 30], v: 0.035, blow: true },
  { g: () => whaleShape(0x23262e, 0xf4f4f4), n: 1, r: [65, 80], y: [14, 18], v: 0.06, blow: true },  // orca
  { g: () => shape([   // dolphin
    [BALL, 0x6f9fc8, 0, 0, 0, 3, 3, 9], [BALL, 0xd8e8f4, 0, -0.6, 0.5, 2.4, 2, 7], [CONE, 0x6f9fc8, 0, 0, 5.2, 1.2, 2.6, 1.2, Math.PI / 2],
    [CONE, 0x6f9fc8, 0, 2, -0.4, 0.6, 2.2, 1.8, -0.6], [BOX, 0x6f9fc8, 0, 0, -5, 4, 0.4, 1.6], ...eyes(1.2, 0.4, 2.8)]), n: 5, r: [30, 110], y: [12, 26], v: 0.2, leap: true },
  { g: () => shape([   // turtle
    [BALL, 0x287f46, 0, 0.3, 0, 6, 3, 7], [BALL, 0x9bbf2a, 0, -0.3, 0, 6.4, 1.4, 7.4], [BALL, 0x9bbf2a, 0, 0, 4.4, 2.2, 2, 2.6],
    ...[-1, 1].flatMap((k) => [[BOX, 0x9bbf2a, k * 3.8, -0.3, 1.8, 3.6, 0.5, 1.6, 0, k * 0.6], [BOX, 0x9bbf2a, k * 2.8, -0.3, -3, 2, 0.5, 1.4, 0, k * -0.7]]),
    ...eyes(0.8, 0.5, 5, 0.7)]), n: 4, r: [25, 140], y: [5, 16], v: 0.05 },
  { g: () => shape([   // manta ray
    [BALL, 0x3b4658, 0, 0, 0, 6, 1.6, 7], ...[-1, 1].map((k) => [CONE, 0x3b4658, k * 5.4, 0, -0.4, 5, 7, 0.7, Math.PI / 2, 0, k * -Math.PI / 2]),
    [BOX, 0x3b4658, 0, 0, -6, 0.3, 0.3, 7], ...eyes(1.4, 0.5, 2.8)]), n: 3, r: [50, 150], y: [10, 22], v: 0.07, flap: true },
  { g: () => shape([   // octopus
    [BALL, 0xe4509a, 0, 2, 0, 6, 7, 6], ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return [CONE, 0xe4509a, Math.sin(a) * 3, -2, Math.cos(a) * 3, 1.4, 6, 1.4, Math.PI - Math.cos(a) * 0.6, 0, Math.sin(a) * -0.6]; }),
    ...eyes(1.6, 2.4, 2.6, 1.6)]), n: 3, r: [20, 100], y: [5, 8], v: 0.025, bob: 2 },
  { g: () => shape([   // jellyfish
    [BALL, 0xc9a0ff, 0, 0, 0, 5, 3.6, 5], [BALL, 0xf0dcff, 0, -0.5, 0, 4.2, 2, 4.2],
    ...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return [BOX, 0xe0c0ff, Math.sin(a) * 1.6, -3.4, Math.cos(a) * 1.6, 0.3, 5, 0.3]; }),
    ...eyes(0.9, 0, 2.3)]), n: 16, r: [20, 180], y: [12, 30], v: 0.015, bob: 5 },
  { g: () => shape([   // seahorse
    [BALL, 0xfe8a18, 0, 0, 0, 1.6, 4, 1.8], [BALL, 0xfe8a18, 0, 2.4, 0.3, 1.6, 1.6, 2], [BOX, 0xfe8a18, 0, 2.2, 1.9, 0.5, 0.5, 1.8],
    [BALL, 0xfe8a18, 0, -2.2, -0.6, 1.1, 1.8, 1.1], [BALL, 0xfe8a18, 0, -3, 0.2, 0.8, 0.8, 1.2], [BOX, 0xf2cd37, 0, 0.4, -1.1, 0.2, 2, 1], ...eyes(0.6, 2.7, 0.8, 0.5)]), n: 8, r: [15, 90], y: [4, 9], v: 0.02, bob: 1.5 },
  { g: () => shape([   // crab
    [BALL, 0xc91a09, 0, 0, 0, 4, 1.8, 2.8], ...[-1, 1].flatMap((k) => [[BALL, 0xc91a09, k * 2.8, 0.6, 1.6, 1.6, 1.2, 1.6], ...[-0.8, 0, 0.8].map((z) => [BOX, 0xc91a09, k * 2.4, -0.6, z, 2, 0.3, 0.3, 0, 0, k * -0.5])]),
    ...eyes(0.7, 1.2, 1, 0.7)]), n: 9, r: [10, 120], y: [1.2, 1.2], v: 0.03 },
];

export function createDive({ addGold }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b5f96);
  scene.fog = new THREE.Fog(0x0b5f96, 80, 260);
  const camera = new THREE.PerspectiveCamera(45, 1, 1, 420);
  scene.add(new THREE.HemisphereLight(0xbfeaff, 0x2a5a6a, 1.7));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(30, 80, 20);
  scene.add(sun);

  // Sea bed: weed, coral, rocks, starfish, and a sunken ship.
  const bed = createKit();
  bed.box('tan', 0, -2, 0, R * 2.6, 2, R * 2.6);
  for (let i = 0; i < 420; i++) {
    const a = i * 2.4, r = 14 + (i * 37) % R, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (i % 4 === 0) for (let h = 0; h < 2 + (i % 5); h++) bed.box('green', x + Math.sin(h) * 0.8, h * 2, z, 1, 2, 1);
    else if (i % 4 === 1) bed.brick(i % 8 === 1 ? 'grey' : 'dark', x, 0, z, 4 + (i % 3), 1.6 + (i % 4), 4);
    else if (i % 4 === 2) {
      const color = ['pink', 'orange', 'purple', 'red'][(i >> 2) % 4];
      bed.box(color, x, 0, z, 1.2, 4, 1.2);
      [-1, 1].forEach((k) => { bed.box(color, x + k * 1.4, 2, z, 1.8, 0.9, 0.9); bed.box(color, x + k * 2.2, 2, z, 0.9, 2.6, 0.9); });
    } else if (i % 12 === 3) { bed.box('yellow', x, 0, z, 4, 0.5, 1.1); bed.box('yellow', x, 0, z, 1.1, 0.5, 4); }
  }
  const W = [-55, 60];   // the wreck
  bed.box('brown', W[0], 0, W[1], 14, 7, 36);
  bed.box('brown', W[0], 7, W[1] - 13, 12, 6, 10);
  [-6, 8].forEach((dz) => { bed.box('dark', W[0], 7, W[1] + dz, 1.4, 20, 1.4); bed.box('black', W[0], 17, W[1] + dz, 12, 7, 0.5); });
  bed.build(scene);

  const sub = new THREE.Group(), hull = createKit();
  hull.brick('yellow', 0, 0, 0, 6, 4, 12);
  hull.box('yellow', 0, 0.8, 7, 4, 2.6, 2);
  hull.brick('yellow', 0, 4, -1, 3, 3, 4);
  hull.box('dark', 0, 7, -1, 0.8, 2.4, 0.8);
  hull.box('red', 0, 0.5, -7.4, 4.4, 3, 0.8);
  [-3.1, 3.1].forEach((x) => [-3, 0, 3].forEach((z) => hull.box('blue', x, 1.6, z, 0.3, 1.6, 1.6)));
  hull.build(sub);
  scene.add(sub);

  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3 });
  const rand = (a, b) => a + Math.random() * (b - a);
  const dummy = new THREE.Object3D();

  const schools = KINDS.map(([geo, groups, each, speed], k) => {
    const mesh = new THREE.InstancedMesh(geo, skin, groups * each);
    mesh.frustumCulled = false;
    scene.add(mesh);
    const clubs = Array.from({ length: groups }, (_, g) => ({
      r: g === 0 ? rand(22, 60) : rand(40, 180), y: k === 5 ? rand(12, 24) : rand(5, 22), a: rand(0, 7), v: (speed / 100) * (g % 2 ? -1 : 1),
      fish: Array.from({ length: each }, () => ({ x: rand(-9, 9), y: rand(-4, 4), z: rand(-9, 9), s: rand(0.7, 1.2), p: rand(0, 7) })),
    }));
    return { mesh, clubs, speed };
  });

  const beasts = BEASTS.flatMap((b, k) => {
    const geo = b.g();
    return Array.from({ length: b.n }, (_, i) => {
      const mesh = new THREE.Mesh(geo, skin);
      scene.add(mesh);
      // The first of each kind starts in front of the submarine.
      const a = i ? rand(0, 7) : ((k * 0.7) % 2.4) - 1.2;
      return { ...b, mesh, orbit: i ? rand(...b.r) : b.r[0], high: rand(...b.y), a: a + Math.PI / 2, turn: b.v * (i % 2 ? -1 : 1), p: rand(0, 7) };
    });
  });

  const cube = new THREE.BoxGeometry(1, 1, 1);
  const chestShape = shape([[cube, 0x8a5a30, 0, 1.5, 0, 5, 3, 3.4], [cube, 0xffc21c, 0, 3.4, 0, 4, 1, 2.6], [cube, 0xf2cd37, 0, 2, 1.8, 1, 1, 0.3]]);
  const chests = Array.from({ length: 12 }, (_, i) => {
    const g = new THREE.Mesh(chestShape, skin), a = (i / 12) * Math.PI * 2 + 0.3, r = 30 + (i % 4) * 34;
    g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    scene.add(g);
    return g;
  });
  const bubbles = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 1),
    new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.6, depthWrite: false }), 160);
  bubbles.frustumCulled = false;
  scene.add(bubbles);
  const trail = Array.from({ length: 160 }, () => ({ p: new THREE.Vector3(0, -50, 0), life: 0, s: 1 }));
  const ping = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 4, 48).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x9ff4ff, transparent: true }));
  ping.visible = false;
  scene.add(ping);

  let x = 0, z = 0, heading = 0, speed = 0, time = 0, next = 0, puff = 0, excited = 0, pingAge = 9;
  const eye = new THREE.Vector3();
  const api = { on: false, scene, camera, start, stop, update };

  function start() {
    api.on = true;
    x = z = speed = excited = 0;
    heading = 0;
    camera.position.set(0, DEPTH + 16, -46);
    chests.forEach((c) => { c.visible = true; });
    note(500, 0, 0.5, 'sine', 0.12, 200);
  }
  function stop() {
    api.on = false;
    note(200, 0, 0.5, 'sine', 0.12, 600);
  }
  function bubble(px, py, pz, s) {
    const b = trail[next++ % trail.length];
    b.p.set(px + rand(-1, 1), py, pz + rand(-1, 1));
    b.life = 2.5;
    b.s = s;
  }

  function update(dt, input, aspect) {
    time += dt;
    const turn = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    const want = input.go ? (input.boost ? 44 : 26) : input.back ? -12 : 0;
    speed += (want - speed) * Math.min(1, dt * 2);
    heading += turn * 1.7 * dt;
    x = Math.max(-R, Math.min(R, x + Math.sin(heading) * speed * dt));
    z = Math.max(-R, Math.min(R, z + Math.cos(heading) * speed * dt));
    sub.position.set(x, DEPTH + Math.sin(time * 1.6) * 0.6, z);
    sub.rotation.set(0, heading, -turn * 0.12);

    if (input.horn && pingAge > 1.2) {
      pingAge = 0;
      excited = 2.5;
      note(1200, 0, 0.5, 'sine', 0.12, 500);
    }
    pingAge += dt;
    excited = Math.max(0, excited - dt);
    ping.visible = pingAge < 1;
    ping.position.copy(sub.position);
    ping.scale.setScalar(3 + pingAge * 55);
    ping.material.opacity = 1 - Math.min(1, pingAge);
    const hurry = 1 + excited;

    for (const s of schools) {
      let n = 0;
      for (const c of s.clubs) {
        c.a += (c.v * hurry * dt * 40) / c.r;
        const cx = Math.cos(c.a) * c.r, cz = Math.sin(c.a) * c.r, face = -c.a + (c.v > 0 ? 0 : Math.PI);
        for (const f of c.fish) {
          dummy.position.set(cx + f.x + Math.sin(time + f.p) * 1.5, c.y + f.y + Math.sin(time * 2 + f.p), cz + f.z);
          dummy.rotation.set(0, face + Math.sin(time * 9 * hurry + f.p) * 0.2, 0);
          dummy.scale.setScalar(f.s);
          dummy.updateMatrix();
          s.mesh.setMatrixAt(n++, dummy.matrix);
        }
      }
      s.mesh.instanceMatrix.needsUpdate = true;
    }
    for (const b of beasts) {
      b.a += b.turn * dt * (b.orbit > 0 ? 1 : 0) * (1 + excited * 0.5);
      const hop = b.leap ? Math.sin(time * 1.4 + b.p) * 4 : Math.sin(time * 0.8 + b.p) * (b.bob || 1);
      const m = b.mesh;
      m.position.set(Math.cos(b.a) * b.orbit, Math.max(1.2, b.high + (b.y[0] === b.y[1] ? 0 : hop)), Math.sin(b.a) * b.orbit);
      m.rotation.set(b.leap ? -Math.cos(time * 1.4 + b.p) * 0.35 : 0, -b.a + (b.turn > 0 ? 0 : Math.PI) + Math.sin(time * 3 + b.p) * 0.08,
        b.flap ? Math.sin(time * 2 + b.p) * 0.3 : excited ? Math.sin(time * 14) * 0.25 : 0);
      if (b.blow && Math.sin(time * 0.9 + b.p) > 0.7 && Math.random() < 0.5) bubble(m.position.x, m.position.y + 7, m.position.z, 2);
    }
    for (const c of chests) {
      if (c.visible && Math.hypot(c.position.x - x, c.position.z - z) < 8) {
        c.visible = false;
        addGold(5);
        note(880, 0, 0.12);
        note(1320, 0.1, 0.25);
      }
    }
    puff -= dt;
    if (puff <= 0) {
      puff = 0.07;
      bubble(x - Math.sin(heading) * 9, sub.position.y + 1, z - Math.cos(heading) * 9, 1);
    }
    trail.forEach((b, i) => {
      b.life -= dt;
      b.p.y += 6 * dt;
      dummy.position.copy(b.p);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(b.life > 0 ? (0.5 + (2.5 - b.life) * 0.4) * b.s : 0);
      dummy.updateMatrix();
      bubbles.setMatrixAt(i, dummy.matrix);
    });
    bubbles.instanceMatrix.needsUpdate = true;
    const tall = aspect < 1 ? 1.35 : 1;
    eye.set(x - Math.sin(heading) * 46 * tall, DEPTH + 16 * tall, z - Math.cos(heading) * 46 * tall);
    camera.position.lerp(eye, Math.min(1, dt * 3));
    camera.lookAt(x + Math.sin(heading) * 12, DEPTH, z + Math.cos(heading) * 12);
    if (camera.aspect !== aspect) { camera.aspect = aspect; camera.updateProjectionMatrix(); }
  }

  return api;
}
