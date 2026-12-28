import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { buildModel } from '../vehicle/Models.js';
import { BOATS } from '../vehicle/Boats.js';
import { buildRoom, ROOM_NAMES } from './Rooms.js';
import { createAccessories } from '../vehicle/Accessories.js';

// Workshop diorama for the garage screen: a studded turntable on a tiled bench, parts bins,
// paint cans, a roller shutter, a tool chest and a window. Its own scene, so the city is hidden.

const BINS = [
  // [x, z, brick colours]
  [-17, -5, ['orange', 'black']], [-17.5, 6, ['grey', 'white', 'blue']], [-15, 16.5, ['red', 'yellow', 'blue']],
  [-5, 20, ['dark', 'black']], [-8, 30, ['lime', 'green']], [7, 28, ['white', 'blue', 'red']],
  [16, -13, ['red']], [18, -3, ['tan', 'white']], [18, 8, ['blue']], [15, 18, ['orange', 'tan', 'grey']],
];

function paintLabel(color) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f4f4';
  g.fillRect(0, 0, 256, 64);
  g.fillStyle = color;
  g.fillRect(0, 0, 256, 10);
  g.fillRect(0, 54, 256, 10);
  g.fillStyle = '#16171a';
  g.font = '900 34px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('PAINT', 64, 33);
  g.fillText('PAINT', 192, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 });
}

export function createGarage(environment) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2b2f36);
  scene.environment = environment;
  const camera = new THREE.PerspectiveCamera(40, 1, 1, 400);

  const sky = new THREE.HemisphereLight(0xffffff, 0x555a66, 0.9);
  scene.add(sky);
  const sun = new THREE.DirectionalLight(0xffe6c4, 2.4);   // daylight from the window
  sun.position.set(35, 55, 15);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -35, right: 35, top: 35, bottom: -35, far: 150 });
  sun.shadow.normalBias = 0.3;
  scene.add(sun);

  const kit = createKit();
  // Bench: grey tiles with dark gaps.
  kit.box('dark', 0, -4, 0, 62, 2.9, 74);
  for (let x = -27; x <= 27; x += 9)
    for (let z = -32; z <= 32; z += 9) kit.box('grey', x, -1.1, z, 8.7, 0.5, 8.7);

  // Back wall: brick courses, roller shutter, tool chest, shelf.
  kit.box('dark', 0, -1, -30, 92, 40, 2);
  for (let y = 0; y < 38; y += 2.4)
    for (let x = -45; x < 42; x += 6) kit.box('grey', x + (y % 4.8 ? 3 : 0), y, -28.8, 5.7, 2.1, 0.5);
  for (let y = 0; y < 24; y += 1.5) kit.box('grey', -3, y, -28, 20, 1.2, 1);
  [-14, 8].forEach((x) => kit.box('black', x, -0.6, -27.8, 1.2, 25, 1.6));
  kit.box('red', 15, -0.6, -25, 11, 13, 5);
  [2, 6, 10].forEach((y) => { kit.box('dark', 15, y, -22.3, 9.6, 0.3, 0.3); kit.box('grey', 15, y + 1.2, -22.2, 4, 0.6, 0.5); });
  kit.brick('red', 15, 12.4, -25, 11, 1.2, 5);
  [6, 13].forEach((y) => kit.box('black', -21, y, -26, 12, 0.8, 5));
  [-26.6, -15.4].forEach((x) => kit.box('black', x, -0.6, -26, 0.8, 16, 5));
  for (let i = 0; i < 8; i++) kit.cyl(i % 3 ? 'grey' : 'dark', -24 + i * 1.1, 7.2, -25, 0.3, 4, 'z');

  // Window on the right: white frame around a bright sky.
  [[27, -20], [27, -4]].forEach(([x, z]) => kit.box('white', x, -1, z, 1.2, 30, 1.2));
  [-1, 9, 19, 28].forEach((y) => kit.box('white', 27, y, -12, 1.2, 1, 17));
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(16, 29), new THREE.MeshBasicMaterial({ color: 0xfff3da }));
  glow.position.set(27.6, 13.5, -12);
  glow.rotation.y = -Math.PI / 2;
  scene.add(glow);

  // Parts bins: clear tubs full of loose bricks.
  const clear = new THREE.MeshPhysicalMaterial({
    color: 0xe8f4ff, roughness: 0.08, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide,
  });
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;   // same heap every time
  BINS.forEach(([x, z, colors]) => {
    [[0, -4, 9.4, 0.4], [0, 4, 9.4, 0.4], [-4.5, 0, 0.4, 8], [4.5, 0, 0.4, 8]].forEach(([dx, dz, w, d]) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 4.4, d), clear);
      wall.position.set(x + dx, 1.6, z + dz);
      scene.add(wall);
      kit.box('white', x + dx, 3.8, z + dz, w + 0.3, 0.3, d + 0.3);
    });
    for (let i = 0; i < 34; i++) {
      const color = colors[i % colors.length];
      const bx = x + (rnd() - 0.5) * 6.6, bz = z + (rnd() - 0.5) * 5.6, by = -0.5 + (i / 34) * 2.6;
      const ry = rnd() * 3, rx = (rnd() - 0.5) * 0.6;
      kit.box(color, bx, by, bz, 2.2, 1.1, 1.4, rx, ry);
      kit.stud(color, bx, by + 1.3, bz, rx, ry);
    }
  });
  kit.build(scene);

  // Paint cans beside the window and on the shelf.
  const lid = new THREE.MeshStandardMaterial({ color: 0xc9ced4, metalness: 0.7, roughness: 0.3 });
  const red = paintLabel('#c91a09'), blue = paintLabel('#0055bf'), yellow = paintLabel('#f2cd37');
  [[24, 1.4, 1, red], [23, 1.4, 7, blue], [25, 1.4, 13, yellow], [-24, 16, -26, yellow], [-19, 16, -26, blue], [-22, 9, -25, red]]
    .forEach(([x, y, z, label]) => {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 4.4, 24), [label, lid, lid]);
      can.position.set(x, y, z);
      can.rotation.y = -1.12;   // label towards the camera
      can.castShadow = true;
      scene.add(can);
    });

  // Everything so far is the car workshop; other kinds of vehicle get their own room (Rooms.js).
  const home = new THREE.Group();
  home.userData.sky = 0x2b2f36;
  [...scene.children].filter((o) => !o.isLight).forEach((o) => home.add(o));
  scene.add(home);
  const rooms = { car: home };
  const table = new THREE.Group(), studs = createKit();
  for (let x = -12; x <= 12; x += 2)
    for (let z = -12; z <= 12; z += 2) if (Math.hypot(x, z) < 12.4) studs.stud('grey', x, 0.7, z);
  studs.build(table);
  scene.add(table);
  function room(name) {
    if (name === 'dragons') name = 'fly';
    if (!rooms[name]) {
      const built = buildRoom(name);
      if (!built) return room('car');
      built.visible = false;
      scene.add(built);
      rooms[name] = built;
    }
    return rooms[name];
  }
  let view = { eye: [30, 50, 62], aim: [0, 4, 0], wide: 1 };
  const workshop = view;
  function enter(name) {
    const next = room(name);
    view = next.userData.view || workshop;
    // Light bouncing off the floor: more of it in the big rooms, so their roofs are not black.
    sky.groundColor.set(next.userData.view ? 0xd8d2c4 : 0x555a66);
    for (const r of Object.values(rooms)) r.visible = r === next;
    table.visible = !next.userData.water;
    scene.background.set(next.userData.sky);
  }
  // Build the other rooms ahead, one at a time while nothing else is going on.
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 300));
  const waiting = [...ROOM_NAMES];
  const ahead = () => { if (waiting.length) { room(waiting.shift()); idle(ahead); } };
  setTimeout(() => idle(ahead), 1500);

  const disc = new THREE.Mesh(new THREE.CylinderGeometry(13, 13.4, 1.4, 48),
    new THREE.MeshPhysicalMaterial({ color: 0xa0a5a9, roughness: 0.25, clearcoat: 0.4 }));
  disc.receiveShadow = disc.castShadow = true;
  disc.position.y = -0.2;
  table.add(disc);

  const car = new THREE.Group();
  car.position.y = 0.7;
  car.scale.setScalar(1.15);
  scene.add(car);

  const extras = createAccessories(scene);

  let spin = 0.6, boost = 0, shown = 'red', framed = '';
  // Spun by hand: it follows the finger, carries a flick on, then drifts round again.
  let pitting = false;
  let held = false, flick = 0, rest = 0, moved = 0, radius = 150;   // radius: the turntable on screen, px
  const hub = new THREE.Vector3(), rim = new THREE.Vector3();
  return {
    scene,
    camera,
    show(type, color, who, sticker, pet) {
      shown = type;
      enter(document.querySelector(`[data-car="${type}"]`)?.closest('[data-list]')?.dataset.list || 'car');
      buildModel(car, type, color);
      // Everything is fitted to the turntable here; true relative sizes show out in the city.
      car.scale.setScalar(1);
      car.rotation.y = 0;
      car.updateMatrixWorld(true);
      const fit = new THREE.Box3().setFromObject(car).getSize(new THREE.Vector3());
      car.scale.setScalar(Math.min(1.15, 26 / Math.max(fit.x, fit.z, 1)));
      if (BOATS[type]) car.scale.setScalar(Math.min(1.3, 7.5 / BOATS[type].radius));   // ships shrink to fit the turntable
      extras.set(who, sticker, pet);
    },
    spinFast() { boost = 8; },
    // Pit stop: hold the vehicle side on to the camera, nose to the right.
    pit(on) {
      held = pitting = on;
      flick = boost = 0;
      if (on) car.rotation.y = spin = Math.atan2(view.eye[0], view.eye[2]) + Math.PI / 2;
    },
    // Where its near-side wheels and its body are on screen, in px.
    spots() {
      car.rotation.y = 0;
      car.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(car), size = box.getSize(new THREE.Vector3());
      car.rotation.y = spin;
      car.updateMatrixWorld(true);
      const at = car.position, sin = Math.sin(spin), cos = Math.cos(spin);
      const screen = (wx, y, wz) => {
        const x = wx - at.x, z = wz - at.z;
        const p = new THREE.Vector3(at.x + x * cos + z * sin, y, at.z + z * cos - x * sin).project(camera);
        return { x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight };
      };
      const r = Math.min(size.y * 0.27, size.z * 0.14);
      const wheels = [0.2, 0.8].map((f) => {
        const z = box.min.z + size.z * f, mid = screen(box.min.x, box.min.y + r, z), top = screen(box.min.x, box.min.y + r * 2, z);
        return { ...mid, r: Math.hypot(top.x - mid.x, top.y - mid.y) };
      });
      const body = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
      for (const y of [box.min.y + size.y * 0.15, box.max.y]) for (const z of [box.min.z, box.max.z]) {
        const p = screen(box.min.x, y, z);
        Object.assign(body, { x0: Math.min(body.x0, p.x), x1: Math.max(body.x1, p.x), y0: Math.min(body.y0, p.y), y1: Math.max(body.y1, p.y) });
      }
      return { wheels, body };
    },
    grab() { held = true; flick = boost = 0; moved = performance.now(); },
    // dx: how far the finger moved, in px. A point on the rim of the turntable stays under it.
    drag(dx) {
      const now = performance.now(), dt = Math.max(0.008, (now - moved) / 1000), by = dx / radius;
      spin += by;
      flick += (by / dt - flick) * 0.5;
      moved = now;
    },
    release() {
      if (!held) return;
      held = false;
      if (performance.now() - moved > 120) flick = 0;   // it stopped before lifting
      flick = Math.max(-14, Math.min(14, flick));
      rest = 3;
    },
    stick(x) { flick = x * 3.5; rest = 3; boost = 0; },
    // cx, cy: where on screen (0..1) the middle of the free space above the buttons is.
    update(dt, aspect, cx = 0.5, cy = 0.5) {
      boost *= Math.exp(-1.5 * dt);
      if (!held) {
        spin += dt * (flick + boost);
        flick *= Math.exp(-1.8 * dt);
        if (Math.abs(flick) < 0.1) rest -= dt;
        spin += dt * 0.5 * Math.max(0, Math.min(1, -rest));   // idle turning eases back in
      }
      car.rotation.y = spin;
      extras.follow(car, shown);
      // Same width in view on any screen; the car sits in the upper half, above the buttons.
      const narrow = Math.max(34, (2 * Math.atan(Math.tan(0.255) / aspect) * 180) / Math.PI);
      const wide = view.wide * (pitting ? 0.6 : 1);   // closer in for the pit stop
      const fov = (2 * Math.atan(Math.tan((narrow * Math.PI) / 360) * wide) * 180) / Math.PI;
      const key = `${aspect} ${cx} ${cy} ${wide}`;
      if (framed !== key) {
        framed = key;
        Object.assign(camera, { aspect, fov });
        camera.position.set(...view.eye);
        camera.lookAt(...view.aim);
        camera.setViewOffset(aspect, 1, (0.5 - cx) * aspect, 0.5 - cy, aspect, 1);
        camera.updateMatrixWorld();
        hub.set(0, 0.7, 0).project(camera);
        rim.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(13).setY(0.7).project(camera);
        radius = Math.max(60, Math.abs(rim.x - hub.x) * innerWidth / 2);
      }
    },
  };
}
