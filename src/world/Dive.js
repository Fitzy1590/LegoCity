// Under the harbour: while the car is a boat the trick button says DIVE. The little submarine
// swims among fish and picks up treasure; the same button brings it back up.
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { createColorMaterial } from '../gfx/LegoMaterials.js';
import { note } from '../fx/Sound.js';

const R = 110, DEPTH = 9;

export function createDive({ addGold }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b5f96);
  scene.fog = new THREE.Fog(0x0b5f96, 90, 240);
  const camera = new THREE.PerspectiveCamera(45, 1, 1, 400);
  scene.add(new THREE.HemisphereLight(0xbfeaff, 0x1c4a5a, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4);
  sun.position.set(30, 80, 20);
  scene.add(sun);

  // Sea bed, rocks and weed.
  const bed = createKit();
  bed.box('tan', 0, -2, 0, R * 2.6, 2, R * 2.6);
  for (let i = 0; i < 260; i++) {
    const a = i * 2.4, r = 12 + (i * 37) % R, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (i % 3) for (let h = 0; h < 2 + (i % 5); h++) bed.box('green', x + Math.sin(h) * 0.8, h * 2, z, 1, 2, 1);
    else bed.brick(i % 2 ? 'grey' : 'orange', x, 0, z, 4, 1.6 + (i % 4), 4);
  }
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

  const cube = new THREE.BoxGeometry(1, 1, 1);
  const part = (g, color, x, y, z, w, h, d) => {
    const m = new THREE.Mesh(cube, createColorMaterial(color));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    g.add(m);
  };
  const fish = Array.from({ length: 24 }, (_, i) => {
    const g = new THREE.Group(), color = [0xfe8a18, 0xc91a09, 0xf2cd37, 0x8a3fc0, 0x9bbf2a, 0xe4509a][i % 6];
    part(g, color, 0, 0, 0, 1.2, 2, 3.4);
    part(g, color, 0, 0, -2.4, 0.5, 2.6, 1.2);
    part(g, 0x1b1d22, 0, 0.4, 1.2, 1.4, 0.5, 0.5);
    scene.add(g);
    return { g, r: 15 + (i * 23) % 80, y: 4 + (i * 5) % 16, speed: (0.12 + (i % 5) * 0.04) * (i % 2 ? 1 : -1), a: i };
  });
  const chests = Array.from({ length: 8 }, (_, i) => {
    const g = new THREE.Group(), a = (i / 8) * Math.PI * 2 + 0.3, r = 30 + (i % 3) * 25;
    part(g, 0x8a5a30, 0, 1.5, 0, 5, 3, 3.4);
    part(g, 0xffc21c, 0, 3.4, 0, 4, 1, 2.6);
    part(g, 0xf2cd37, 0, 2, 1.8, 1, 1, 0.3);
    g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    scene.add(g);
    return g;
  });
  const bubbles = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 1),
    new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.6 }), 60);
  bubbles.frustumCulled = false;
  scene.add(bubbles);
  const dummy = new THREE.Object3D(), trail = Array.from({ length: 60 }, () => ({ p: new THREE.Vector3(0, -50, 0), life: 0 }));

  let x = 0, z = 0, heading = 0, speed = 0, time = 0, next = 0, puff = 0;
  const api = { on: false, scene, camera, start, stop, update };

  function start() {
    api.on = true;
    x = z = speed = 0;
    heading = 0;
    camera.position.set(0, DEPTH + 24, -42);
    chests.forEach((c) => { c.visible = true; });
    note(500, 0, 0.5, 'sine', 0.12, 200);
  }
  function stop() {
    api.on = false;
    note(200, 0, 0.5, 'sine', 0.12, 600);
  }

  function update(dt, input, aspect) {
    time += dt;
    const turn = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    const want = input.go ? 24 : input.back ? -10 : 0;
    speed += (want - speed) * Math.min(1, dt * 2);
    heading += turn * 1.8 * dt;
    x = Math.max(-R, Math.min(R, x + Math.sin(heading) * speed * dt));
    z = Math.max(-R, Math.min(R, z + Math.cos(heading) * speed * dt));
    sub.position.set(x, DEPTH + Math.sin(time * 1.6) * 0.6, z);
    sub.rotation.set(0, heading, -turn * 0.12);
    for (const f of fish) {
      f.a += f.speed * dt;
      f.g.position.set(Math.cos(f.a) * f.r, f.y + Math.sin(time * 2 + f.r), Math.sin(f.a) * f.r);
      f.g.rotation.y = -f.a + (f.speed > 0 ? 0 : Math.PI) + Math.sin(time * 9 + f.r) * 0.15;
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
      const b = trail[next++ % trail.length];
      b.p.set(x - Math.sin(heading) * 9 + Math.random() * 2 - 1, sub.position.y + 1, z - Math.cos(heading) * 9 + Math.random() * 2 - 1);
      b.life = 2.5;
    }
    trail.forEach((b, i) => {
      b.life -= dt;
      b.p.y += 6 * dt;
      dummy.position.copy(b.p);
      dummy.scale.setScalar(b.life > 0 ? 0.5 + (2.5 - b.life) * 0.4 : 0);
      dummy.updateMatrix();
      bubbles.setMatrixAt(i, dummy.matrix);
    });
    bubbles.instanceMatrix.needsUpdate = true;
    const tall = aspect < 1 ? 1.4 : 1;
    dummy.position.set(x - Math.sin(heading) * 42 * tall, DEPTH + 24 * tall, z - Math.cos(heading) * 42 * tall);
    camera.position.lerp(dummy.position, Math.min(1, dt * 3));
    camera.lookAt(x + Math.sin(heading) * 8, DEPTH - 1, z + Math.cos(heading) * 8);
    if (camera.aspect !== aspect) { camera.aspect = aspect; camera.updateProjectionMatrix(); }
  }

  return api;
}
