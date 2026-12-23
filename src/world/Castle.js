import * as THREE from 'three';
import { note } from '../fx/Sound.js';

// Castle and dragon land: a brick castle in a moat, drawbridges to drive over, and a friendly
// dragon that flies round the towers, breathing puffs of fire. Our own design.

export function castle(k, x, z, solid) {
  // The moat, then the drawbridges over it, front and back.
  [[0, -92, 204, 24], [0, 92, 204, 24], [-90, 0, 24, 160], [90, 0, 24, 160]].forEach(([dx, dz, w, d]) => k.box('blue', x + dx, 0.15, z + dz, w, 0.25, d));
  [-92, 92].forEach((dz) => {
    for (let i = -4; i <= 4; i++) k.box(i % 2 ? 'brown' : 'tan', x, 0.4, z + dz + i * 3, 30, 0.3, 2.9);
    [-15, 15].forEach((u) => k.box('dark', x + u, 0.4, z + dz, 1, 1, 27));
  });
  const wall = (cx, cz, w, d) => {
    k.brick('grey', cx, 0, cz, w, 22, d);
    const n = Math.floor(Math.max(w, d) / 10);
    for (let i = 0; i < n; i++) k.box('grey', cx + (w > d ? (i - (n - 1) / 2) * 10 : 0), 22, cz + (w > d ? 0 : (i - (n - 1) / 2) * 10), w > d ? 5 : d < w ? d : w, 5, w > d ? d : 5);
    solid(cx, cz, w, d, 27);
  };
  [-70, 70].forEach((dz) => {
    [-44, 44].forEach((dx) => wall(x + dx, z + dz, 52, 10));
    // Gateposts with banners; no arch, so the camera behind you can see through.
    [-21, 21].forEach((u) => {
      k.brick('grey', x + u, 0, z + dz, 8, 30, 14);
      k.box('red', x + u, 14, z + dz + Math.sign(dz) * 7.4, 5, 12, 0.6);
      k.box('yellow', x + u, 19, z + dz + Math.sign(dz) * 7.8, 2.6, 3, 0.6);
    });
    [-10, 10].forEach((u) => k.box('dark', x + u, 6, z + dz + Math.sign(dz) * 13, 0.6, 20, 0.6, -Math.sign(dz) * 0.75));
  });
  [-70, 70].forEach((dx) => wall(x + dx, z, 10, 140));
  const tower = (cx, cz, r, h, roof) => {
    k.cyl('grey', cx, h / 2, cz, r, h);
    k.cyl('white', cx, h + 1, cz, r + 1.5, 2.4);
    for (let i = 0; i < 6; i++) k.cyl(roof, cx, h + 4 + i * 3.4, cz, (r + 1) * (1 - i / 6.5), 3.4);
    k.cyl('dark', cx, h + 29, cz, 0.4, 9);
    k.box('yellow', cx + 3.5, h + 30, cz, 7, 4, 0.4);
    [0.45, 0.72].forEach((f) => k.box('brown', cx, h * f, cz - r - 0.1, 3, 6, 0.6));
    solid(cx, cz, r * 1.7, r * 1.7, h);
  };
  [[-70, -70], [70, -70], [-70, 70], [70, 70]].forEach(([dx, dz]) => tower(x + dx, z + dz, 12, 38, 'red'));
  k.brick('tan', x - 38, 0, z + 30, 36, 34, 40);   // the keep, off to one side of the yard
  solid(x - 38, z + 30, 36, 40, 34);
  tower(x - 38, z + 30, 11, 56, 'blue');
}

// The dragon. It animates itself from a tiny mesh that is always drawn.
export function dragon(scene, x, z) {
  const mat = (color, emissive = 0) => new THREE.MeshStandardMaterial({ color, emissive, roughness: 0.6 });
  const green = mat(0x2f9b4a), lime = mat(0xa5ca18), yellow = mat(0xf2cd37), black = mat(0x111111), white = mat(0xffffff);
  const box = (parent, m, w, h, d, px, py, pz) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(px, py, pz);
    b.userData.debris = true;
    parent.add(b);
    return b;
  };
  const beast = new THREE.Group();
  box(beast, green, 8, 7, 16, 0, 0, 0);
  box(beast, yellow, 6, 1, 14, 0, -3.8, 0);
  box(beast, green, 4, 4, 7, 0, 3, 10);
  const head = new THREE.Group();
  head.position.set(0, 6, 15);
  box(head, green, 7, 5.5, 6, 0, 0, 0);
  box(head, lime, 5, 3, 5, 0, -1, 5);
  [-2.2, 2.2].forEach((u) => { box(head, white, 2.4, 2.4, 1, u, 1.6, 3.2); box(head, black, 1.1, 1.3, 0.4, u, 1.4, 3.9); box(head, yellow, 1, 3, 1, u, 4, -1); });
  beast.add(head);
  const tail = [0, 1, 2, 3].map((i) => box(beast, green, 5 - i, 4.5 - i * 0.9, 6, 0, 0, -10.5 - i * 5.4));
  box(tail[3], yellow, 6, 1, 4, 0, 0, -3.5);
  [-6, -1, 4].forEach((pz) => box(beast, yellow, 1.4, 2.4, 2.4, 0, 4.4, pz));
  const wings = [-1, 1].map((side) => {
    const wing = new THREE.Group();
    wing.position.set(side * 4, 2.5, 1);
    box(wing, lime, 13, 0.7, 10, side * 6.5, 0, 0);
    box(wing, lime, 9, 0.7, 7, side * 17, 0, -1);
    box(wing, green, 22, 1.1, 1.4, side * 11, 0.2, 5);
    beast.add(wing);
    return wing;
  });
  beast.rotation.order = 'YXZ';
  scene.add(beast);
  const PUFFS = 14, dummy = new THREE.Object3D();
  const fire = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xff8a1e }), PUFFS);
  fire.userData.debris = true;
  fire.frustumCulled = false;
  fire.count = 0;
  scene.add(fire);
  const flames = [], forward = new THREE.Vector3(), mouth = new THREE.Vector3();
  const tick = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), black);
  tick.position.set(x, -2, z);
  tick.frustumCulled = false;
  tick.userData.debris = true;
  let last = 0, roared = 0;
  tick.onBeforeRender = (renderer, s, camera) => {
    const t = performance.now() / 1000, dt = Math.min(0.1, t - last);
    if (dt < 0.005) return;
    last = t;
    const far = Math.hypot(camera.position.x - x, camera.position.z - z);
    beast.visible = far < 900;
    fire.visible = far < 900;
    if (!beast.visible) return;
    const a = t * 0.35;
    beast.position.set(x + Math.cos(a) * 112, 74 + Math.sin(t * 0.8) * 12, z + Math.sin(a) * 112);
    beast.rotation.set(Math.cos(t * 0.8) * -0.12, -a, -0.2);   // nose along the circle, leaning in
    wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(t * 5) * 0.55; });
    tail.forEach((b, i) => { b.position.x = Math.sin(t * 3 - i * 0.8) * (i + 1) * 0.8; });
    // A few seconds apart it breathes fire, with a friendly roar if you are near.
    if (t % 6 < 1.1) {
      forward.set(0, 0, 1).applyQuaternion(beast.quaternion);
      mouth.set(0, 5, 23).applyQuaternion(beast.quaternion).add(beast.position);
      if (flames.length >= PUFFS) flames.shift();
      flames.push({ p: mouth.clone(), v: forward.clone().multiplyScalar(52), age: 0 });
      if (t - roared > 3 && far < 300) {
        roared = t;
        note(150, 0, 0.7, 'sawtooth', 0.1, 70);
        note(223, 0.05, 0.6, 'sawtooth', 0.07, 100);
      }
    }
    for (let i = flames.length - 1; i >= 0; i--) if ((flames[i].age += dt) > 0.6) flames.splice(i, 1);
    flames.forEach((f, i) => {
      dummy.position.copy(f.p).addScaledVector(f.v, f.age);
      dummy.scale.setScalar((1 + f.age * 6) * Math.min(1, (0.6 - f.age) * 5));
      dummy.updateMatrix();
      fire.setMatrixAt(i, dummy.matrix);
    });
    fire.count = flames.length;
    fire.instanceMatrix.needsUpdate = true;
  };
  scene.add(tick);
}
