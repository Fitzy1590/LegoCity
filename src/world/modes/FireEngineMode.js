import * as THREE from 'three';
import { createColorMaterial } from '../../gfx/LegoMaterials.js';
import { note } from '../../fx/Sound.js';

// Fire Engine Inferno Dash: put out every fire before the time is up. The water tank drains while
// spraying and fills again beside a yellow hydrant. ctx comes from Missions.js.

const FIRES = 8, HYDRANTS = 4;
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
  for (let i = 0; i < FIRES; i++) {
    const road = spot(from, 45, 80, (p) => apart(p, fires, 35));
    const at = beside(road, 13);
    // A burning wall or a burning street crate, turn and turn about.
    const g = group(at.x, at.z, Math.atan2(road.ux, road.uz));
    const top = i % 2 ? 3 : 9;
    box(g, i % 2 ? 0x8a5a30 : 0xe4cd9e, 0, 0, 0, i % 2 ? 6 : 10, top, i % 2 ? 6 : 4);
    const flames = group(at.x, at.z);
    for (let k = 0; k < 5; k++) {
      const m = new THREE.Mesh(cone, paint[k % 3]);
      m.position.set((k % 3 - 1) * 2.6, top, (k % 2) * 2.4 - 1.2);
      flames.add(m);
    }
    fires.push({ x: road.x, z: road.z, at, top, flames, wet: 0, out: false, steam: null, age: 0 });
    from = road;
  }
  const hydrants = [];
  for (let i = 0; i < HYDRANTS; i++) {
    const road = spot(fires[i * 2], 20, 45, (p) => apart(p, hydrants, 30));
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

  let tank = TANK, spraying = 0, clock = 0, out = 0, filling = false, dry = false;
  show(0, FIRES);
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
        if (fire.wet >= NEEDS) {
          fire.out = true;
          fire.flames.clear();
          fire.steam = puff(fire.flames, 9);
          fire.flames.position.y = fire.top;
          note(900, 0, 0.6, 'sine', 0.08, 200);
          show(++out, FIRES);
        }
      }
    }

    for (const f of fires) {
      if (!f.out) {
        const size = 1 - (f.wet / NEEDS) * 0.6;
        f.flames.children.forEach((m, i) => m.scale.setScalar(size * (1 + Math.sin(clock * 9 + i * 2) * 0.25)));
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
    const left = fires.filter((f) => !f.out);
    target(!left.length ? null : tank === 0 || (atHydrant && tank < 90) ? nearest(hydrants, car) : nearest(left, car));
    if (!left.length) done('fire', 'Hooray! All the fires are out.', 'HERO FIREFIGHTER!');
  };
}
