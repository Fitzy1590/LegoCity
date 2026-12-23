import * as THREE from 'three';
import { createColorMaterial } from '../../gfx/LegoMaterials.js';
import { note } from '../../fx/Sound.js';

// Pizza Delivery Dash: drive to each hungry customer (a neighbour, someone up on a tower, a dinosaur,
// a runner who keeps moving) and toss them their box (TOSS, or just pull
// up beside them). ctx comes from Missions.js.

const HOMES = 4, TOSS = 34, DOOR = 11, FLIGHT = 0.8;

export function startPizza(ctx, s) {
  const { group, box, spot, beside, figure, target, show, done, speak, lit, claim } = ctx;
  const disc = (g, color, r, y, h, x = 0, z = 0) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20).rotateX(Math.PI / 2), createColorMaterial(color));
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  // A pizza on a pole: the picture that says who is waiting.
  function sign(g, y, r) {
    disc(g, 0xd9a25a, r, y, 0.8);
    disc(g, 0xf2cd37, r * 0.82, y, 1);
    [[-0.4, 0.2], [0.35, 0.4], [0.1, -0.45], [-0.1, 0.05]].forEach(([x, dy]) => disc(g, 0xc91a09, r * 0.16, y + dy * r, 1.2, x * r));
  }

  // The pizza shop, beside the road where the run starts.
  const front = spot(s, 14, 40), at = beside(front, 17);
  const shop = group(at.x, at.z, Math.atan2(front.ux, front.uz));
  box(shop, 0xf4f4f4, 0, 0, 0, 10, 9, 14);
  box(shop, 0xc91a09, 0, 9, 0, 11, 1.5, 15);
  [-4.5, -1.5, 1.5, 4.5].forEach((z, i) => box(shop, i % 2 ? 0xf4f4f4 : 0x287f46, 0, 6, z, 11.4, 1, 3));
  const roof = new THREE.Group();
  roof.rotation.y = Math.PI / 2;
  shop.add(roof);
  sign(roof, 15, 4.5);

  const kinds = ['door', 'tower', 'dino', 'runner'].sort(() => Math.random() - 0.5);
  const homes = [];
  let from = s;
  for (let i = 0; i < HOMES; i++) {
    const road = spot(from, 60, 110, (p) => homes.every((h) => Math.hypot(p.x - h.road.x, p.z - h.road.z) > 45));
    const door = beside(road, 12);
    const g = group(door.x, door.z, Math.atan2(road.x - door.x, road.z - door.z));
    const kind = kinds[i];
    let up = 0, sky = 11;
    if (kind === 'tower') {
      box(g, 0x9aa0a6, 0, 0, 0, 7, 12, 7);
      box(g, 0xc91a09, 0, 12, 0, 8, 1, 8);
      const top = new THREE.Group();
      top.position.y = 13;
      g.add(top);
      figure(top, 0x0055bf);
      up = 13; sky = 23;
    } else if (kind === 'dino') {
      [-2, 2].forEach((x) => box(g, 0x287f46, x, 0, -2, 2, 4, 3));
      box(g, 0x4bb543, 0, 4, -3, 6, 5, 8);
      box(g, 0x4bb543, 0, 8, 0, 3, 6, 3);
      box(g, 0x4bb543, 0, 13, 2, 5, 4, 6);
      [-2.6, 2.6].forEach((x) => box(g, 0x1b1d22, x, 15.4, 2.6, 0.3, 0.9, 0.9));
      up = 11; sky = 22;
    } else figure(g, kind === 'runner' ? 0xe4509a : 0xfe8a18);
    const want = new THREE.Group();
    g.add(want);
    sign(want, sky, 2.6);
    homes.push({ road, door, g, want, kind, up, start: { x: door.x, z: door.z } });
    from = road;
  }

  let fed = 0, flying = null, clock = 0, car = s;
  const here = () => homes[fed];
  const reach = () => Math.hypot(here().door.x - car.x, here().door.z - car.z);
  function toss() {
    if (flying || !here() || reach() > TOSS) return note(220, 0, 0.12, 'triangle', 0.08);   // too far: a soft bonk
    const g = group(car.x, car.z);
    box(g, 0xd9a25a, 0, 0, 0, 4, 1, 4);
    box(g, 0xc91a09, 0, 1, 0, 2.2, 0.2, 2.2);
    flying = { g, x: car.x, z: car.z, y: car.y + 6, t: 0 };
    note(300, 0, FLIGHT * 0.8, 'sine', 0.1, 900);
  }
  claim('action', 'TOSS', toss);
  speak({ door: 'A pizza for the neighbour.', tower: 'Throw it up high!', dino: 'Feed the hungry dinosaur!', runner: 'Catch the runner!' }[here().kind]);
  show(0, HOMES);
  target(here().road);

  return (dt, now) => {
    car = now;
    clock += dt;
    homes.forEach((h, i) => {
      h.want.visible = i >= fed;
      if (i < fed) h.g.position.y = Math.abs(Math.sin(clock * 6 + i)) * 1.2;   // happy hops
      else h.want.rotation.y = clock * 2;
      if (h.kind === 'runner' && i === fed && !flying) {   // jogs up and down the pavement
        const d = Math.sin(clock * 0.7) * 14;
        h.door.x = h.start.x + h.road.ux * d;
        h.door.z = h.start.z + h.road.uz * d;
        h.g.position.set(h.door.x, Math.abs(Math.sin(clock * 9)) * 0.8, h.door.z);
      }
    });
    if (flying) {
      const h = here(), u = Math.min(1, (flying.t += dt) / FLIGHT);
      flying.g.position.set(flying.x + (h.door.x - flying.x) * u, flying.y * (1 - u) + (4 + h.up) * u + Math.sin(u * Math.PI) * 12, flying.z + (h.door.z - flying.z) * u);
      flying.g.rotation.y = u * 12;
      if (u < 1) return;
      flying = null;
      [659, 880, 1047].forEach((f, i) => note(f, i * 0.1, 0.15, 'triangle', 0.12));
      show(++fed, HOMES);
      if (fed === HOMES) {
        target(null);
        lit(false);
        return done('delivery', 'Yum! Everyone has pizza.', 'PIZZA CHAMPION!');
      }
      target(here().road);
      speak({ door: 'A pizza for the neighbour.', tower: 'Throw it up high!', dino: 'Feed the hungry dinosaur!', runner: 'Catch the runner!' }[here().kind]);
      return;
    }
    const d = reach();
    lit(d < TOSS);
    if (d < DOOR && car.y < 12) toss();
  };
}
