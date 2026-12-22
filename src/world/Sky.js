import * as THREE from 'three';
import { note } from '../fx/Sound.js';
import { FLIERS } from '../vehicle/Plane.js';
import { hash } from './Layout.js';
import { inOcean } from './Ocean.js';

// Things to do in the air: gold trails, ring runs, balloons to pop, clouds to puff through, floating
// islands and star power-ups. They fill the squares round the player. Most sit at the height aircraft
// settle at with GO held (their ceiling), so even the slowest plane reaches them; the rest are lower. One instanced mesh per shape keeps the draw cost flat.
const CELL = 150, RANGE = 2, LOW = 60, BACK_AFTER = 45, STAR_TIME = 14;
const COLOURS = [0xff3b30, 0xffcc00, 0x34c759, 0x0a84ff, 0xff58b8, 0xaf52de];

export function createSky(scene, burst, addGold, tallest = 105) {
  const cruise = tallest + 15;   // middle of an aircraft flying at its ceiling
  const material = (colour, more) => new THREE.MeshStandardMaterial({ color: colour, roughness: 0.3, ...more });
  const meshes = {};
  function pool(name, geometry, mat, max) {
    const m = new THREE.InstancedMesh(geometry, mat, max);
    m.count = 0;
    m.frustumCulled = false;
    m.userData.debris = true;   // never smashed
    scene.add(m);
    meshes[name] = m;
  }
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 2.4 : 5.5;
    star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  pool('coin', new THREE.CylinderGeometry(2.4, 2.4, 0.8, 14).rotateX(Math.PI / 2), material(0xffc928, { metalness: 0.6, emissive: 0x7a5200 }), 320);
  pool('ring', new THREE.TorusGeometry(12, 1.5, 8, 24), material(0xffffff, { emissive: 0x333333 }), 90);
  pool('balloon', new THREE.SphereGeometry(3, 12, 10).scale(1, 1.25, 1), material(0xffffff), 120);
  pool('star', new THREE.ExtrudeGeometry(star, { depth: 1.6, bevelEnabled: false }), material(0xffd60a, { emissive: 0xaa7a00 }), 24);
  pool('cloud', new THREE.SphereGeometry(6, 10, 8), material(0xffffff, { transparent: true, opacity: 0.7 }), 150);
  pool('grass', new THREE.CylinderGeometry(14, 13, 3, 10), material(0x3f9b3f), 24);
  pool('rock', new THREE.ConeGeometry(13, 14, 10).rotateX(Math.PI), material(0x8a6a4a), 24);
  pool('tree', new THREE.ConeGeometry(3.4, 9, 8), material(0x1f6b2c), 96);

  const taken = new Map();   // item key -> seconds until it comes back
  let items = [], cell = '';

  // What fills the square (i, j): the same every time for one map.
  function fill(i, j) {
    const r = (n) => hash(i * 13.7 + n, j * 7.3 - n);
    const x = (i + 0.35 + r(1) * 0.3) * CELL, z = (j + 0.35 + r(2) * 0.3) * CELL;
    if (inOcean(x, z)) return;   // ships' masts and the camera have the sea's sky to themselves
    const y = r(3) < 0.65 ? cruise : LOW + r(5) * (tallest - LOW), heading = Math.floor(r(4) * 4) * (Math.PI / 2);
    const fx = Math.sin(heading), fz = Math.cos(heading);
    const add = (kind, k, dx, dy, dz, more) => items.push({ kind, key: `${i},${j},${kind}${k}`, x: x + dx, y: y + dy, z: z + dz, ...more });
    const trail = (n, lift) => {
      for (let k = 0; k < n; k++) {
        const d = (k - n / 2) * 12;
        add('coin', k, fx * d, lift + Math.sin(k * 0.6) * 3, fz * d, { reach: 9 });
      }
    };
    const pick = r(0);
    if (pick < 0.24) trail(10, 0);
    else if (pick < 0.46) {
      // A run of five rings: fly through them all for fireworks.
      for (let k = 0; k < 5; k++) add('ring', k, fx * (k - 2) * 40, 0, fz * (k - 2) * 40, { reach: 12, turn: heading, colour: COLOURS[k], run: `${i},${j}` });
    } else if (pick < 0.62) {
      for (let k = 0; k < 9; k++) add('balloon', k, (r(10 + k) - 0.5) * 44, (r(20 + k) - 0.5) * 10, (r(30 + k) - 0.5) * 44, { reach: 8, colour: COLOURS[k % 6] });
    } else if (pick < 0.76) {
      const iy = -12;   // the island hangs under its ring of gold
      add('grass', 0, 0, iy, 0, {});
      add('rock', 0, 0, iy - 8.5, 0, {});
      [[-6, -4], [5, 3], [-2, 7]].forEach(([dx, dz], k) => add('tree', k, dx, iy + 6, dz, {}));
      for (let k = 0; k < 8; k++) add('coin', k, Math.sin(k * 0.785) * 18, iy + 12, Math.cos(k * 0.785) * 18, { reach: 9 });
    } else if (pick < 0.86) {
      add('star', 0, 0, 0, 0, { reach: 12 });
      trail(6, -12);
    } else {
      for (let k = 0; k < 7; k++) add('cloud', k, (r(40 + k) - 0.5) * 26, (r(50 + k) - 0.5) * 6, (r(60 + k) - 0.5) * 18, { reach: 9, size: 0.7 + r(70 + k) * 0.6 });
      trail(5, 0);
    }
  }

  const dummy = new THREE.Object3D(), colour = new THREE.Color();
  let time = 0, magnet = 0;
  function draw() {
    for (const m of Object.values(meshes)) m.count = 0;
    for (const it of items) {
      const m = meshes[it.kind];
      if (taken.has(it.key) || m.count >= m.instanceMatrix.count) continue;
      dummy.position.set(it.x, it.y, it.z);
      dummy.rotation.set(0, it.kind === 'ring' ? it.turn : it.kind === 'coin' || it.kind === 'star' ? time * 2.5 : 0, 0);
      dummy.scale.setScalar(it.size || 1);
      dummy.updateMatrix();
      if (it.colour) m.setColorAt(m.count, colour.setHex(it.colour));
      m.setMatrixAt(m.count++, dummy.matrix);
    }
    for (const m of Object.values(meshes)) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }

  const bits = (at, colours, n, size) => burst.shatter(Array.from({ length: n }, (_, k) => ({
    x: at.x + Math.random() * 10 - 5, y: at.y + Math.random() * 8 - 4, z: at.z + Math.random() * 10 - 5,
    w: size, h: size * 0.7, d: size, color: colours[k % colours.length] })), 0, 0);

  function take(it) {
    taken.set(it.key, BACK_AFTER);
    if (it.kind === 'coin') {
      addGold(1);
      note(1319, 0, 0.09, 'square', 0.05);
    } else if (it.kind === 'balloon') {
      bits(it, [it.colour], 6, 1.2);
      note(700, 0, 0.08, 'square', 0.08, 120);
    } else if (it.kind === 'cloud') {
      bits(it, [0xffffff], 5, 1.6);
    } else if (it.kind === 'star') {
      magnet = STAR_TIME;
      addGold(5);
      bits(it, [0xffd60a, 0xffffff], 18, 1.4);
      [523, 659, 784, 1047, 1319].forEach((f, k) => note(f, k * 0.09, 0.18, 'triangle', 0.09));
    } else if (it.kind === 'ring') {
      addGold(2);
      note(600 + Number(it.key.slice(-1)) * 150, 0, 0.2, 'triangle', 0.09);
      if (items.every((o) => o.run !== it.run || taken.has(o.key))) {
        addGold(10);
        bits(it, COLOURS, 30, 1.6);
        [784, 988, 1175, 1568].forEach((f, k) => note(f, 0.15 + k * 0.12, 0.25, 'square', 0.06));
      }
    }
  }

  function update(dt, s) {
    time += dt;
    magnet = Math.max(0, magnet - dt);
    for (const [key, left] of taken) {
      if (left > dt) taken.set(key, left - dt);
      else taken.delete(key);
    }
    const flying = !!FLIERS[s.type];
    // Seen by drivers too (big jumps reach up there), so it is always filled round the player.
    const ci = Math.floor(s.x / CELL), cj = Math.floor(s.z / CELL);
    if (`${ci},${cj}` !== cell) {
      cell = `${ci},${cj}`;
      items = [];
      for (let i = ci - RANGE; i <= ci + RANGE; i++) for (let j = cj - RANGE; j <= cj + RANGE; j++) fill(i, j);
    }
    for (const it of items) {
      if (!it.reach || taken.has(it.key)) continue;
      // Aircraft are wide, so they collect generously; the star pulls gold from further off.
      const reach = it.reach + (flying ? 3 : 0) + (magnet && it.kind === 'coin' ? 26 : 0);
      if (Math.abs(it.x - s.x) > reach || Math.abs(it.z - s.z) > reach) continue;
      if (Math.hypot(it.x - s.x, it.y - (s.y + 5), it.z - s.z) < reach) take(it);
    }
    draw();
  }

  return { update };
}
