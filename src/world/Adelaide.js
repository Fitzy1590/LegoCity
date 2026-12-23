import * as THREE from 'three';
import { OVAL, toWorld } from './AdelaideMap.js';

// Adelaide's landmarks, always standing: Adelaide Oval with its stands, light towers, goal posts
// and scoreboard, Parliament House, the Victoria Square fountain and the Rundle Mall balls.

export function adelaideLandmarks(scene, makeKit, solid) {
  const kit = makeKit(), before = scene.children.length;
  const [cx, cz] = toWorld(OVAL.e, OVAL.n);

  // The grass, mown in stripes, with the pitch in the middle.
  const flat = (colour, rx, rz, y) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.8 }));
    m.scale.set(rx, 1, rz);
    m.position.set(cx, y, cz);
    m.receiveShadow = true;
    m.userData.debris = true;
    scene.add(m);
  };
  flat(0xf4f4f4, OVAL.a - 16, OVAL.b - 16, 0.26);
  flat(0x3f9b3f, OVAL.a - 18, OVAL.b - 18, 0.3);
  for (let v = -90; v <= 90; v += 36) kit.box('leaf', cx, 0.28, cz + v, 2 * (OVAL.a - 24) * Math.sqrt(1 - (v / (OVAL.b - 18)) ** 2), 0.06, 14);
  kit.box('tan', cx, 0.34, cz, 10, 0.08, 34);
  // Goal posts at both ends: two tall, two short.
  [-1, 1].forEach((end) => [[-6, 22], [6, 22], [-17, 12], [17, 12]].forEach(([u, h]) => kit.cyl('white', cx + u, h / 2, cz + end * (OVAL.b - 26), 0.6, h)));

  // The stands, all round, with a gate to drive in at each of the four ends.
  for (let i = 0; i < 40; i++) {
    const t = ((i + 0.5) / 40) * Math.PI * 2;
    if (Math.abs(Math.sin(2 * t)) < 0.3) continue;
    const c = Math.cos(t), s = Math.sin(t), x = cx + c * OVAL.a, z = cz + s * OVAL.b;
    const turn = Math.atan2(c / OVAL.a, s / OVAL.b);   // the way out from the middle
    const wide = Math.hypot(OVAL.a * s, OVAL.b * c) * (Math.PI * 2 / 40) + 1;
    const step = (colour, out, y, h, d) => kit.box(colour, x + Math.sin(turn) * out, y, z + Math.cos(turn) * out, wide, h, d, 0, turn);
    step(i % 2 ? 'red' : 'blue', -5, 0, 4, 5);
    step(i % 2 ? 'blue' : 'red', 0, 0, 8, 5);
    step('grey', 5, 0, 13, 4);
    step('white', 1, 17, 1.2, 15);   // the white sails of the roof
    solid(x, z, 12, 12, 17);
  }
  // Four light towers.
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([u, v]) => {
    const x = cx + u * (OVAL.a - 2), z = cz + v * (OVAL.b * 0.83);
    kit.cyl('grey', x, 28, z, 1.6, 56);
    kit.box('white', x, 56, z, 14, 9, 3, 0, Math.atan2(u, v));
    solid(x, z, 4, 4, 60);
  });
  // The old scoreboard behind the north end, and the fig trees beside it.
  const top = cz + OVAL.b + 14;
  kit.box('brown', cx, 0, top, 30, 18, 6);
  kit.box('sand', cx, 18, top, 24, 5, 5);
  for (let u = -10; u <= 10; u += 5) kit.box('white', cx + u, 6, top - 3.2, 3.4, 8, 0.4);
  solid(cx, top, 30, 6, 23);
  [-34, 34].forEach((u) => {
    kit.cyl('brown', cx + u, 5, top, 2.4, 10);
    [[0, 14, 12], [-5, 12, 8], [5, 12, 8], [0, 19, 7]].forEach(([dx, y, w]) => kit.box('green', cx + u + dx, y - 4, top, w, 8, w));
    solid(cx + u, top, 10, 10, 20);
  });

  // Parliament House: steps, a row of columns and the roof.
  const [px, pz] = toWorld(-150, 818);
  kit.box('tan', px, 0, pz, 100, 3, 36);
  for (let u = -42; u <= 42; u += 12) kit.cyl('white', px + u, 12, pz - 14, 2, 18);
  kit.box('sand', px, 3, pz + 4, 92, 18, 24);
  kit.box('white', px, 21, pz - 2, 100, 4, 34);
  solid(px, pz, 100, 36, 25);

  // Victoria Square: lawns and the three rivers fountain.
  const [vx, vz] = toWorld(0, 0);
  kit.cyl('grey', vx, 1.5, vz, 16, 3);
  kit.cyl('glass', vx, 3.2, vz, 14, 0.6);
  kit.cyl('grey', vx, 8, vz, 2.4, 10);
  kit.cyl('glass', vx, 13.4, vz, 6, 1);
  solid(vx, vz, 26, 26, 14);
  [-60, 60].forEach((v) => kit.box('leaf', vx, 0.2, vz + v * 1.2, 80, 0.3, 50));

  // The Mall's Balls: one shiny ball on top of another.
  const [bx, bz] = toWorld(270, 624);
  const silver = new THREE.MeshStandardMaterial({ color: 0xdfe6ee, metalness: 0.85, roughness: 0.15 });
  [4, 11.6].forEach((y) => {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(4, 24, 16), silver);
    ball.position.set(bx, y, bz);
    ball.castShadow = true;
    ball.userData.debris = true;
    scene.add(ball);
  });
  solid(bx, bz, 8, 8, 15);

  kit.build();
  scene.children.slice(before).forEach((m) => { m.userData.debris = true; });   // landmarks never smash
}
