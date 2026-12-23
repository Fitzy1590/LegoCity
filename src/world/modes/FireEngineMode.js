import * as THREE from 'three';
import { createColorMaterial } from '../../gfx/LegoMaterials.js';
import { note } from '../../fx/Sound.js';

// Fire Engine Inferno Dash: put out the fires (a wall, a crate, a tree, a parked car), then one huge
// one, then fetch the cat down. The water tank drains while
// spraying and fills again beside a yellow hydrant. ctx comes from Missions.js.

const FIRES = 5, HYDRANTS = 4, STEPS = FIRES + 2;
const TANK = 100, USE = 10, FILL = 25, SPRAY_FOR = 4, NEEDS = 1.5, RANGE = 34;

export function startFire(ctx, s) {
  const { group, box, spot, beside, target, show, done, speak, gauge, lit, input } = ctx;
  const cone = new THREE.ConeGeometry(1.8, 5, 7).translate(0, 2.5, 0);
  const paint = [0xff3b14, 0xff8a12, 0xffd23a].map((color) => new THREE.MeshBasicMaterial({ color }));
  const steamGeo = new THREE.SphereGeometry(1.6, 8, 6), white = createColorMaterial(0xf4f4f4);
  const puff = (at, n) => Array.from({ length: n }, (_, i) => {
    const m = new THREE.Mesh(steamGeo, white);
    m.position.set((i % 3 - 1) * 2.4, (i % 4) * 1.5, (i % 2) * 2 - 1);
    at.add(m);
    return m;
  });

  const fires = [];
  let from = s;
  const apart = (p, list, d) => list.every((o) => Math.hypot(p.x - o.x, p.z - o.z) > d);
  // What can be on fire: each draws itself and says how high its flames start.
  const BURNING = [
    (g) => { box(g, 0xe4cd9e, 0, 0, 0, 10, 9, 4); return 9; },
    (g) => { box(g, 0x8a5a30, 0, 0, 0, 6, 3, 6); return 3; },
    (g) => { box(g, 0x8a5a30, 0, 0, 0, 2, 6, 2); box(g, 0x287f46, 0, 6, 0, 8, 4, 8); return 10; },
    (g) => { box(g, 0x0055bf, 0, 1, 0, 9, 3, 5); box(g, 0x9fd8ff, -1, 4, 0, 5, 2.4, 4.6); [-3, 3].forEach((x) => box(g, 0x1b1d22, x, 0, 0, 2.2, 2.2, 5.6)); return 5; },
    (g) => { box(g, 0xf4f4f4, 0, 0, 0, 12, 6, 6); box(g, 0xc91a09, 0, 6, 0, 13, 2, 7); return 8; },
  ];
  // A fire beside the road near `from`; the huge one is three times the work.
  function light(i, big) {
    const road = spot(from, 45, 80, (p) => apart(p, fires, 35));
    const at = beside(road, big ? 18 : 13);
    const g = group(at.x, at.z, Math.atan2(road.ux, road.uz), big ? 2.2 : 1);
    const top = BURNING[i](g) * (big ? 2.2 : 1);
    const flames = group(at.x, at.z);
    for (let k = 0; k < 5; k++) {
      const m = new THREE.Mesh(cone, paint[k % 3]);
      m.position.set((k % 3 - 1) * (big ? 6 : 2.6), top, (k % 2) * 2.4 - 1.2);
      m.userData.size = big ? 2.6 : 1;
      flames.add(m);
    }
    fires.push({ x: road.x, z: road.z, at, top, flames, needs: big ? NEEDS * 3 : NEEDS, wet: 0, out: false, steam: null, age: 0 });
    from = road;
  }
  const order = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
  for (let i = 0; i < FIRES; i++) light(order[i % 4], false);
  const hydrants = [];
  for (let i = 0; i < HYDRANTS; i++) {
    const road = spot(fires[i], 20, 45, (p) => apart(p, hydrants, 30));
    const at = beside(road, 8);
    const g = group(at.x, at.z);
    box(g, 0xf2cd37, 0, 0, 0, 2.4, 4, 2.4);
    box(g, 0xf2cd37, 0, 4, 0, 3.2, 1, 3.2);
    box(g, 0xf2cd37, 0, 2, 0, 4.4, 1.2, 1.2);
    box(g, 0x0055bf, 0, 5, 0, 1.2, 1, 1.2);
    hydrants.push({ x: road.x, z: road.z, at });
  }

  const water = group(0, 0);
  const drop = new THREE.SphereGeometry(0.7, 6, 5), blue = createColorMaterial(0x3fa9f5);
  for (let i = 0; i < 40; i++) water.add(new THREE.Mesh(drop, blue));
  water.visible = false;

  let tank = TANK, spraying = 0, clock = 0, out = 0, filling = false, dry = false, huge = false, cat = null;
  show(0, STEPS);
  gauge('water', 1);
  const nearest = (list, p) => list.reduce((a, b) => (Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a));

  return (dt, car) => {
    clock += dt;
    if (input.action) spraying = SPRAY_FOR;
    const wetting = spraying > 0 && tank > 0;
    spraying = Math.max(0, spraying - dt);
    if (wetting) tank = Math.max(0, tank - USE * dt);

    const hydrant = nearest(hydrants, car);
    const atHydrant = tank < TANK && Math.hypot(hydrant.x - car.x, hydrant.z - car.z) < 14;
    if (atHydrant) {
      tank = Math.min(TANK, tank + FILL * dt);
      if (!filling) note(300, 0, 0.5, 'sine', 0.1, 900);
    }
    filling = atHydrant;

    const burning = fires.filter((f) => !f.out);
    const fire = burning.length ? nearest(burning, car) : null;
    const reach = fire ? Math.hypot(fire.at.x - car.x, fire.at.z - car.z) : Infinity;
    water.visible = wetting;
    if (wetting) {
      // The hose finds the nearest fire in range; otherwise it sprays ahead.
      const aim = reach < RANGE;
      const tx = aim ? fire.at.x : car.x + Math.sin(car.heading) * 22, tz = aim ? fire.at.z : car.z + Math.cos(car.heading) * 22;
      const ty = aim ? fire.top + 2 : 0;
      water.children.forEach((d, i) => {
        const u = (i / 40 + clock * 1.5) % 1;
        d.position.set(car.x + (tx - car.x) * u + Math.sin(i * 7) * u, car.y + 6 + (ty - car.y - 6) * u + Math.sin(u * Math.PI) * 9, car.z + (tz - car.z) * u + Math.cos(i * 5) * u);
      });
      if (aim) {
        fire.wet += dt;
        if (fire.wet >= fire.needs) {
          fire.out = true;
          fire.flames.clear();
          fire.steam = puff(fire.flames, 9);
          fire.flames.position.y = fire.top;
          note(900, 0, 0.6, 'sine', 0.08, 200);
          show(++out, STEPS);
        }
      }
    }

    for (const f of fires) {
      if (!f.out) {
        const size = 1 - (f.wet / f.needs) * 0.6;
        f.flames.children.forEach((m, i) => m.scale.setScalar(m.userData.size * size * (1 + Math.sin(clock * 9 + i * 2) * 0.25)));
      } else if (f.steam && (f.age += dt) < 2.5) {
        f.steam.forEach((m, i) => { m.position.y += dt * (3 + (i % 3)); m.scale.setScalar(1 - f.age / 2.5); });
      } else if (f.steam) {
        f.flames.visible = false;
        f.steam = null;
      }
    }

    gauge('water', tank / TANK, tank < 25);
    lit(tank > 0 && reach < RANGE && !wetting);
    if (tank === 0 && !dry) speak('More water! Find a yellow hydrant.');
    dry = tank === 0;
    let left = fires.filter((f) => !f.out);
    if (!left.length && !huge) {
      huge = true;
      from = car;
      light(4, true);
      tank = TANK;
      speak('Look! A huge fire!');
      left = fires.filter((f) => !f.out);
    }
    if (!left.length && !cat) {   // last job: the cat stuck up a pole
      const road = spot(car, 45, 80), at = beside(road, 10);
      const pole = group(at.x, at.z);
      box(pole, 0x8a5a30, 0, 0, 0, 1.6, 12, 1.6);
      const puss = group(at.x, at.z);
      box(puss, 0xfe8a18, 0, 0, 0, 2.4, 2, 3);
      box(puss, 0xfe8a18, 0, 1.4, 1.8, 2.2, 1.8, 1.6);
      [-0.7, 0.7].forEach((x) => { box(puss, 0xfe8a18, x, 3.2, 1.8, 0.5, 0.8, 0.5); box(puss, 0x1b1d22, x * 0.7, 2.3, 2.65, 0.3, 0.3, 0.1); });
      box(puss, 0xfe8a18, 0, 1.6, -1.8, 0.5, 2.4, 0.5);
      puss.position.y = 12;
      cat = { road, puss, down: 0 };
      speak('Now save the cat!');
    }
    target(cat ? (cat.down ? null : cat.road) : tank === 0 || (atHydrant && tank < 90) ? nearest(hydrants, car) : nearest(left, car));
    if (!cat) return;
    const p = cat.puss.position;
    if (!cat.down) {
      p.y = 12 + Math.abs(Math.sin(clock * 3)) * 0.6;
      if (Math.hypot(cat.road.x - car.x, cat.road.z - car.z) > 12 || car.y > 8) return;
      cat.down = dt;
      note(700, 0, 0.3, 'triangle', 0.12, 1100);
      show(STEPS, STEPS);
      return;
    }
    cat.down += dt;   // hops down onto the truck roof
    const k = Math.min(1, dt * 5);
    p.x += (car.x - p.x) * k; p.z += (car.z - p.z) * k; p.y += (car.y + 9 - p.y) * k;
    cat.puss.rotation.y = car.heading;
    if (cat.down > 1.8) done('fire', 'Hooray! The fires are out and the cat is safe.', 'HERO FIREFIGHTER!');
  };
}
