import * as THREE from 'three';
import { createColorMaterial } from '../../gfx/LegoMaterials.js';
import { note } from '../../fx/Sound.js';

// FARM: pick a crop, then plough, sow, water and harvest the field and truck it to the barn. Each job
// is just driving over the field, in the right farm vehicle. The farm sits far off the map and is added
// to world.groundAt while the mode runs. ctx comes from Missions.js.

const AT = { x: -20000, z: 0 };
const HALF_X = 85, SOUTH = -125, NORTH = 105;
const COLS = 8, ROWS = 10, CELL = 11, COUNT = COLS * ROWS, PER = 4;
const ENOUGH = Math.ceil(COUNT * 0.85);   // the last few finish themselves: no hunting for one square
const DROP = { x: AT.x + 45, z: AT.z - 80 };   // the tipping spot in front of the barn
const SOIL = { grass: 0x7fa83c, ploughed: 0x8a5a30, wet: 0x57361f, stubble: 0xc9a86a };

// Each job: the vehicle, what it tows or carries, where it works (ahead of the middle) and how wide.
const JOBS = [
  { word: 'PLOUGH', vehicle: 'tractor', tool: 'plough', ahead: -13, reach: 11, goal: 'PLOUGH THE FIELD', say: 'Drive over the field to plough it.' },
  { word: 'SOW', vehicle: 'tractor', tool: 'seeder', ahead: -13, reach: 11, goal: 'SOW THE SEEDS', say: 'Great ploughing! Now sow the seeds.' },
  { word: 'WATER', vehicle: 'tractor', tool: 'tank', ahead: -13, reach: 12, goal: 'WATER THE FIELD', say: 'Now water the seeds and watch them grow.' },
  { word: 'HARVEST', vehicle: 'combine', tool: null, ahead: 8, reach: 12, goal: 'HARVEST', say: 'All grown! Harvest time, in the big harvester.' },
  { word: 'DUMP', vehicle: 'tipper', tool: 'load', goal: 'TAKE IT TO THE BARN', say: 'Take the crop to the barn.' },
];

// name, button colour, leaf or stalk [colour, width, height], the crop itself [shape, colour, sx, sy, sz, height]
const CROPS = [
  ['WHEAT', '#0F4C81', [0xd9a520, 0.5, 4], ['box', 0xf2cd37, 1.3, 2.4, 1.3, 4.8]],
  ['CORN', '#14532D', [0x4bb543, 0.8, 6], ['cyl', 0xffd21f, 1.6, 2.8, 1.6, 4.4]],
  ['PUMPKINS', '#4C1D95', [0x287f46, 1.6, 0.9], ['ball', 0xfe8a18, 3.4, 2.6, 3.4, 1.4]],
  ['CARROTS', '#334155', [0x4bb543, 1.4, 2], ['cone', 0xfe6a00, 2, 3.2, 2, 2.2]],
];
const PICTURES = {
  WHEAT: '<path d="M22 44V16h4v28z" fill="#d9a520"/><g fill="#f2cd37"><ellipse cx="24" cy="10" rx="5" ry="8"/><ellipse cx="15" cy="21" rx="4" ry="8" transform="rotate(-35 15 21)"/><ellipse cx="33" cy="21" rx="4" ry="8" transform="rotate(35 33 21)"/></g>',
  CORN: '<ellipse cx="24" cy="21" rx="9" ry="18" fill="#ffd21f"/><path d="M24 45C8 40 8 22 12 18c6 8 10 14 12 27zm0 0c16-5 16-23 12-27-6 8-10 14-12 27z" fill="#4bb543"/>',
  PUMPKINS: '<path d="M22 6h5v10h-5z" fill="#4bb543"/><ellipse cx="24" cy="29" rx="20" ry="15" fill="#fe8a18"/><path d="M24 14c-9 8-9 22 0 30M24 14c9 8 9 22 0 30" fill="none" stroke="#c96a08" stroke-width="2"/>',
  CARROTS: '<path d="M14 18h20L24 46z" fill="#fe6a00"/><path d="M24 18L12 4l10 6 2-8 3 8 10-6-9 14z" fill="#4bb543"/>',
};
const CSS = `
#farm-pick { position: fixed; inset: 0; z-index: 40; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; align-content: center; gap: 16px; padding: 16px; box-sizing: border-box; background: rgba(15,23,42,.86); }
#farm-pick button { width: min(160px, 40vw); height: min(160px, 40vw, 40vh); border: 3px solid #fff; border-radius: 20px; padding: 8px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; color: #fff; font: 800 16px/1 system-ui, sans-serif; touch-action: manipulation; }
#farm-pick svg { width: 100%; flex: 1; min-height: 0; }
@media (orientation: landscape) { #farm-pick button { width: min(160px, 21vw); height: min(160px, 21vw, 70vh); } }
`;

export function startFarm(ctx, s) {
  const { group, box, target, show, done, goal, gauge, lit, speak, claim, burst, jumpTo, swap, world, onStop } = ctx;
  if (!document.getElementById('farm-style')) {
    document.head.append(Object.assign(document.createElement('style'), { id: 'farm-style', textContent: CSS }));
  }
  const home = { x: s.x, z: s.z };
  jumpTo({ x: AT.x, z: AT.z - 80, heading: 0 });

  // ---- the farm ----
  const land = group(AT.x, AT.z);
  box(land, 0x6aa33a, 0, 0, (SOUTH + NORTH) / 2, HALF_X * 2 + 60, 0.06, NORTH - SOUTH + 60).castShadow = false;
  for (let x = -HALF_X; x <= HALF_X; x += 10) [SOUTH, NORTH].forEach((z) => box(land, 0xf4f4f4, x, 0, z, 1, 4, 1));
  for (let z = SOUTH; z <= NORTH; z += 10) [-HALF_X, HALF_X].forEach((x) => box(land, 0xf4f4f4, x, 0, z, 1, 4, 1));
  [SOUTH, NORTH].forEach((z) => box(land, 0xf4f4f4, 0, 2.4, z, HALF_X * 2, 0.7, 0.6));
  [-HALF_X, HALF_X].forEach((x) => box(land, 0xf4f4f4, x, 2.4, (SOUTH + NORTH) / 2, 0.6, 0.7, NORTH - SOUTH));
  // The barn, its silo and two cows, behind the tipping spot.
  box(land, 0xc91a09, 45, 0, -108, 28, 15, 18);
  for (let i = 0; i < 4; i++) box(land, 0x4a4f57, 45, 15 + i * 2.4, -108, 30 - i * 7, 2.4, 20);
  box(land, 0xf4f4f4, 45, 0, -98.8, 10, 10, 0.4);
  box(land, 0x9aa0a6, 68, 0, -108, 10, 28, 10);
  box(land, 0xc91a09, 68, 28, -108, 11, 3, 11);
  const cows = [14, 26].map((x) => {
    const g = group(AT.x + x, AT.z - 108);
    [-1.6, 1.6].forEach((a) => [-2.4, 2.4].forEach((b) => box(g, 0x1b1d22, a, 0, b, 1, 2.6, 1)));
    box(g, 0xf4f4f4, 0, 2.6, 0, 5, 4, 7);
    box(g, 0x1b1d22, 2.6, 3.6, -1, 0.2, 2, 2.6);
    box(g, 0xf4f4f4, 0, 4.8, 4.6, 3, 3, 3);
    box(g, 0xe4509a, 0, 5, 6.2, 2.2, 1.2, 0.4);
    return g;
  });
  const pad = new THREE.Mesh(new THREE.TorusGeometry(11, 0.8, 6, 32).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x39ff88 }));
  pad.position.set(DROP.x - AT.x, 0.6, DROP.z - AT.z);
  pad.visible = false;
  land.add(pad);

  // ---- the field: a few instanced meshes, rewritten one square at a time ----
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const dummy = new THREE.Object3D(), tint = new THREE.Color();
  const cells = Array.from({ length: COUNT }, (_, i) => ({
    x: ((i % COLS) - (COLS - 1) / 2) * CELL,
    z: (Math.floor(i / COLS) - (ROWS - 1) / 2) * CELL + 8,
    done: false, grow: -1,
  }));
  function instances(geometry, color, n) {
    const m = new THREE.InstancedMesh(geometry, createColorMaterial(color), n);
    m.userData.debris = true;
    m.frustumCulled = false;
    dummy.scale.setScalar(0);
    dummy.updateMatrix();
    for (let i = 0; i < n; i++) m.setMatrixAt(i, dummy.matrix);
    land.add(m);
    return m;
  }
  function put(mesh, i, x, y, z, sx, sy, sz) {
    dummy.position.set(x, y, z);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.instanceMatrix.needsUpdate = true;
  }
  const soil = instances(cube, 0xffffff, COUNT);
  const furrows = instances(cube, 0x6b3f26, COUNT * 3);
  const seeds = instances(cube, 0xfff0a0, COUNT * PER);
  function paint(i, color) {
    soil.setColorAt(i, tint.setHex(color));
    soil.instanceColor.needsUpdate = true;
  }
  cells.forEach((c, i) => { put(soil, i, c.x, 0.15, c.z, CELL - 0.4, 0.3, CELL - 0.4); paint(i, SOIL.grass); });
  const spots = (c, k) => [c.x + (k % 2 ? 2.6 : -2.6), c.z + (k < 2 ? -2.6 : 2.6)];

  let stalks = null, fruit = null, crop = null;
  function plant(i, size) {
    const c = cells[i], [, , [, w, h], [, , sx, sy, sz, at]] = crop;
    for (let k = 0; k < PER; k++) {
      const [x, z] = spots(c, k);
      put(stalks, i * PER + k, x, (h * size) / 2, z, w * size, h * size, w * size);
      put(fruit, i * PER + k, x, at * size, z, sx * size, sy * size, sz * size);
    }
  }
  const SHAPES = {
    box: () => cube, cyl: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
    ball: () => new THREE.SphereGeometry(0.5, 10, 8), cone: () => new THREE.ConeGeometry(0.5, 1, 8).rotateX(Math.PI),
  };

  // ---- what the tractor tows and the truck carries (z runs forwards) ----
  const tools = {};
  const tool = (name) => (tools[name] = group(AT.x, AT.z));
  const hitch = (g) => box(g, 0x4a4f57, 0, 2, -9, 1, 1, 6);
  const plough = tool('plough');
  hitch(plough);
  box(plough, 0xc91a09, 0, 2.4, -13, 18, 1.2, 2);
  for (let x = -8; x <= 8; x += 4) box(plough, 0xfe8a18, x, 0.3, -14, 1.2, 2.4, 3);
  const seeder = tool('seeder');
  hitch(seeder);
  box(seeder, 0x0055bf, 0, 2.4, -13, 18, 3.4, 4);
  box(seeder, 0xf2cd37, 0, 5.8, -13, 16, 0.8, 3);
  for (let x = -8; x <= 8; x += 4) box(seeder, 0x4a4f57, x, 0.3, -14.5, 0.8, 2.2, 0.8);
  const tank = tool('tank');
  hitch(tank);
  box(tank, 0x0055bf, 0, 2.4, -13, 7, 5, 6);
  box(tank, 0xf4f4f4, 0, 7.4, -13, 3, 1, 3);
  box(tank, 0x9aa0a6, 0, 2.8, -16.4, 22, 0.6, 0.6);
  [-4, 4].forEach((x) => box(tank, 0x1b1d22, x, 0, -13, 1.4, 3.2, 3.2));
  const drops = [];
  for (let x = -10; x <= 10; x += 4) drops.push(box(tank, 0x7ec8ff, x, 0, -17, 0.7, 1.4, 0.7));
  const load = tool('load');
  Object.values(tools).forEach((g) => { g.visible = false; });

  // ---- solid flat ground out here ----
  const flat = world.groundAt, wet = world.isWater;
  const inside = (x, z) => Math.abs(x - AT.x) < HALF_X + 60 && z > AT.z + SOUTH - 60 && z < AT.z + NORTH + 60;
  world.groundAt = (x, z) => (inside(x, z) ? 0 : flat(x, z));
  world.isWater = (x, z) => !inside(x, z) && wet(x, z);
  let sheet = null;
  onStop((now) => {
    sheet?.remove();
    delete now.noTrail;
    world.groundAt = flat;
    world.isWater = wet;
    if (inside(now.x, now.z)) jumpTo(world.roadPoint(home.x, home.z));
  });

  // ---- the jobs ----
  let step = -1, worked = 0, wide = 0, car = s, waiting = 0, tipping = 0, clock = 0;
  const swoosh = () => {
    wide = 2;
    [392, 523, 784].forEach((f, i) => note(f, i * 0.06, 0.12, 'triangle', 0.1));
  };

  function begin(n) {
    step = n;
    worked = 0;
    wide = 0;
    cells.forEach((c) => { c.done = false; });
    const job = JOBS[n];
    swap(job.vehicle);
    claim('action', job.word, job.word === 'DUMP' ? tip : swoosh);
    Object.entries(tools).forEach(([name, g]) => { g.visible = name === job.tool; });
    show(n, JOBS.length);
    goal(job.word === 'HARVEST' ? `HARVEST THE ${crop[0]}` : job.goal);
    speak(job.say);
    pad.visible = job.word === 'DUMP';
    gauge(job.word === 'DUMP' ? null : 'bin', 0);
    if (job.word === 'DUMP') {
      const [, , , [, color]] = crop;
      for (let i = 0; i < 18; i++) box(load, color, (i % 3) * 2.6 - 2.6, 8 + Math.floor(i / 9) * 2, -2 - (Math.floor(i / 3) % 3) * 2.8, 2.4, 2.2, 2.6);
    }
  }

  function work(i) {
    const c = cells[i];
    c.done = true;
    worked++;
    if (step === 0) {
      paint(i, SOIL.ploughed);
      for (let k = 0; k < 3; k++) put(furrows, i * 3 + k, c.x + (k - 1) * 3.4, 0.45, c.z, 1.4, 0.4, CELL - 0.6);
    } else if (step === 1) {
      for (let k = 0; k < PER; k++) {
        const [x, z] = spots(c, k);
        put(seeds, i * PER + k, x, 0.9, z, 0.9, 0.7, 0.9);
      }
    } else if (step === 2) {
      paint(i, SOIL.wet);
      for (let k = 0; k < PER; k++) put(seeds, i * PER + k, 0, 0, 0, 0, 0, 0);
      c.grow = 0;
    } else {
      paint(i, SOIL.stubble);
      for (let k = 0; k < 3; k++) put(furrows, i * 3 + k, 0, 0, 0, 0, 0, 0);
      c.grow = -1;
      plant(i, 0);
      burst.shatter([0, 1].map((k) => ({ x: AT.x + c.x + k * 3 - 1.5, y: 3, z: AT.z + c.z, w: 1, h: 0.6, d: 1, color: crop[3][1] })), 0, 0);
    }
  }

  function tip() {
    if (tipping || Math.hypot(car.x - DROP.x, car.z - DROP.z) > 16) return note(220, 0, 0.12, 'triangle', 0.08);
    tipping = 0.001;
    lit(false);
    target(null);
    load.visible = false;
    const [, , , [, color]] = crop;
    burst.shatter(Array.from({ length: 30 }, (_, i) => ({ x: car.x + (i % 6) - 3, y: 9 + Math.floor(i / 6), z: car.z - 3, w: 1.4, h: 1, d: 1.4, color })), 0, -14);
    for (let i = 0; i < 24; i++) box(land, color, 36 + (i % 4) * 3 + Math.floor(i / 12) * 1.5, Math.floor(i / 12) * 2.4, -97 + Math.floor((i % 12) / 4) * 3, 2.6, 2.4, 2.6);
    [523, 659, 784].forEach((f, i) => note(f, i * 0.1, 0.16, 'triangle', 0.12));
    speak('Yum! Look how much you grew.');
  }

  // ---- pick a crop by its picture ----
  sheet = Object.assign(document.createElement('div'), { id: 'farm-pick' });
  for (const c of CROPS) {
    const [name, color, [stem], [shape, hue]] = c;
    const b = document.createElement('button');
    b.style.background = color;
    b.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${PICTURES[name]}</svg>${name}`;
    b.setAttribute('aria-label', name);
    b.addEventListener('click', () => {
      sheet.remove();
      crop = c;
      stalks = instances(cube, stem, COUNT * PER);
      fruit = instances(SHAPES[shape](), hue, COUNT * PER);
      begin(0);
    });
    sheet.append(b);
  }
  document.body.append(sheet);
  show(0, JOBS.length);
  goal('PICK A CROP');

  return (dt, now) => {
    car = now;
    clock += dt;
    car.noTrail = true;   // rainbow paint would hide the furrows
    if (step < 0) { car.speed = 0; return; }
    // Bounce off the fence.
    const dx = car.x - AT.x, dz = car.z - AT.z;
    if (Math.abs(dx) > HALF_X - 9) { car.x = AT.x + Math.sign(dx) * (HALF_X - 9); if (Math.sin(car.heading) * dx > 0) car.heading = -car.heading; }
    if (dz < SOUTH + 9 || dz > NORTH - 9) {
      car.z = AT.z + (dz < 0 ? SOUTH + 9 : NORTH - 9);
      if (Math.cos(car.heading) * (dz < 0 ? -1 : 1) > 0) car.heading = Math.PI - car.heading;
    }

    for (let i = 0; i < COUNT; i++) {
      const c = cells[i];
      if (c.grow < 0 || c.grow >= 1) continue;
      c.grow = Math.min(1, c.grow + dt * 0.7);
      plant(i, c.grow);
    }

    const job = JOBS[step];
    const tow = tools[job.tool];
    if (tow) {
      tow.position.set(car.x, car.y, car.z);
      tow.rotation.y = car.heading;
    }
    if (step === 2) drops.forEach((d, i) => { d.position.y = 3 - ((clock * 7 + i * 0.7) % 2.6); });

    if (job.word === 'DUMP') {
      if (tipping) {
        tipping += dt;
        cows.forEach((g, i) => { g.position.y = Math.abs(Math.sin(tipping * 7 + i)) * 3; });
        if (tipping > 2.5) done('farm', 'Great farming!', 'GREAT FARMING!');
        return;
      }
      target(DROP);
      const there = Math.hypot(car.x - DROP.x, car.z - DROP.z) < 14;
      lit(there);
      waiting = there ? waiting + dt : 0;
      if (waiting > 2) tip();   // by itself after a moment, for little fingers
      return;
    }

    wide = Math.max(0, wide - dt);
    const reach = job.reach * (wide ? 1.8 : 1);
    const wx = car.x - AT.x + Math.sin(car.heading) * job.ahead, wz = car.z - AT.z + Math.cos(car.heading) * job.ahead;
    let next = null, nearest = Infinity, fresh = false;
    for (let i = 0; i < COUNT; i++) {
      const c = cells[i];
      if (c.done) continue;
      const d = (c.x - wx) ** 2 + (c.z - wz) ** 2;
      if (d < reach * reach && car.y < 6) { work(i); fresh = true; continue; }
      if (d < nearest) { nearest = d; next = c; }
    }
    if (fresh) {
      note(step === 2 ? 900 : 300 + worked * 6, 0, 0.06, step === 2 ? 'sine' : 'square', 0.05);
      gauge('bin', Math.min(1, worked / ENOUGH));
    }
    if (worked >= ENOUGH) {
      for (let i = 0; i < COUNT; i++) if (!cells[i].done) work(i);
      [659, 880, 1175].forEach((f, i) => note(f, i * 0.09, 0.15, 'triangle', 0.12));
      return begin(step + 1);
    }
    if (next) target({ x: AT.x + next.x, z: AT.z + next.z, plain: true });
  };
}
