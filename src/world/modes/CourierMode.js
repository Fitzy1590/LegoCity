import * as THREE from 'three';
import { note } from '../../fx/Sound.js';

// Delivery driver: pick a round by its picture, then drop one parcel at each door before the time
// runs out. A big arrow over the van always points to the next door. ctx comes from Missions.js.

// parcels, seconds: generous, for a small child.
const ROUNDS = [['Short', 3, 150, '#287F46'], ['Medium', 5, 220, '#B45309'], ['Long', 8, 320, '#0055BF']];
const DROP = 26, DOOR = 13, FLIGHT = 0.9;
const CSS = `
#courier-pick { position: fixed; inset: 0; z-index: 40; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; align-content: center; gap: 16px; padding: 16px; background: rgba(15,23,42,.82); }
#courier-pick button { width: 200px; min-height: 112px; border: 0; border-radius: 20px; padding: 12px; display: flex; flex-wrap: wrap; align-items: center; align-content: center; justify-content: center; gap: 8px; color: #fff; font: 800 18px/1 system-ui, sans-serif; box-shadow: 0 8px 0 rgba(0,0,0,.45); }
#courier-pick b { width: 100%; }
.parcel { display: inline-block; width: 30px; height: 26px; border-radius: 4px; background: #C98A40 linear-gradient(90deg, transparent 12px, #C91A09 12px 18px, transparent 18px); border: 2px solid #5A3A18; box-sizing: border-box; }
#mission-count .parcel { width: 15px; height: 14px; margin-right: 2px; border-width: 1px; background-image: linear-gradient(90deg, transparent 5px, #C91A09 5px 9px, transparent 9px); }
#mission-count .parcel.gone { opacity: .25; }
`;

export function startCourier(ctx, s) {
  const { group, box, spot, beside, figure, target, done, speak, lit, claim, hold, timer, tally, onStop } = ctx;
  if (!document.getElementById('courier-style')) {
    document.head.append(Object.assign(document.createElement('style'), { id: 'courier-style', textContent: CSS }));
  }

  // The big arrow: flat, yellow with a dark rim, seen through anything.
  const shape = new THREE.Shape([[0, 7], [5, 1], [2, 1], [2, -6], [-2, -6], [-2, 1], [-5, 1]].map(([x, y]) => new THREE.Vector2(x, y)));
  const flat = new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2);   // tip towards +z
  const arrow = group(0, 0);
  [[0x0f172a, 1.25, 10], [0xffd21f, 1, 11]].forEach(([color, size, order]) => {
    const m = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, depthTest: false, transparent: true }));
    m.scale.setScalar(size);
    m.renderOrder = order;
    arrow.add(m);
  });
  arrow.visible = false;
  const load = group(0, 0);   // the parcels riding on the van

  let count = 0, sent = 0, stop = null, flying = null, clock = 0, car = s;
  const icons = () => tally(Array.from({ length: count }, (_, i) => `<i class="parcel${i < sent ? ' gone' : ''}"></i>`).join(''));

  function door() {
    const road = spot(car, 60, 120);
    const at = beside(road, 12);
    const g = group(at.x, at.z, Math.atan2(road.x - at.x, road.z - at.z));   // +z faces the road
    const color = [0xc91a09, 0x0055bf, 0x287f46, 0xfe8a18, 0x8a3fc0][sent % 5];
    box(g, 0xe4cd9e, 0, 0, -1.5, 10, 11, 1.5);
    box(g, color, 0, 11, -1.5, 12, 2, 3);
    const leaf = box(g, color, 0, 0, -0.5, 4, 7, 0.6);
    box(g, 0xf2cd37, 1.2, 3, -0.1, 0.6, 0.6, 0.4);
    box(g, 0x9aa0a6, 0, 0, 1, 7, 0.6, 3);
    stop = { road, at, g, leaf };
    target(road);
  }

  function drop() {
    if (flying || !stop || Math.hypot(stop.road.x - car.x, stop.road.z - car.z) > DROP) return note(220, 0, 0.12, 'triangle', 0.08);
    const g = group(car.x, car.z);
    box(g, 0xc98a40, 0, 0, 0, 3.4, 2.6, 3.4);
    box(g, 0xc91a09, 0, 0, 0, 0.7, 2.7, 3.5);
    flying = { g, x: car.x, y: car.y + 7, z: car.z, t: 0 };
    load.children[count - sent - 1].visible = false;
    note(500, 0, 0.5, 'triangle', 0.1, 1000);
  }

  const sheet = Object.assign(document.createElement('div'), { id: 'courier-pick' });
  for (const [name, parcels, seconds, color] of ROUNDS) {
    const b = document.createElement('button');
    b.style.background = color;
    b.innerHTML = '<i class="parcel"></i>'.repeat(parcels) + `<b>${name}</b>`;
    b.setAttribute('aria-label', `${name}: ${parcels} parcels`);
    b.addEventListener('click', () => {
      sheet.remove();
      count = parcels;
      // Stacked two by two on the van's roof.
      for (let i = 0; i < count; i++) box(load, 0xc98a40, (i % 2) * 2.8 - 1.4, Math.floor(i / 4) * 2.4, (Math.floor(i / 2) % 2) * 2.8 - 3.4, 2.6, 2.2, 2.6);
      timer(seconds);
      icons();
      door();
      hold(false);
      speak('Off we go! Follow the big arrow.');
    });
    sheet.append(b);
  }
  document.body.append(sheet);
  onStop(() => sheet.remove());
  hold(true);
  timer(ROUNDS[0][2]);
  claim('action', 'DROP', drop);
  tally('');

  return (dt, now) => {
    car = now;
    clock += dt;
    if (!stop) { car.speed = 0; return; }
    load.position.set(car.x, car.y + 9.2, car.z);
    load.rotation.y = car.heading;
    arrow.visible = true;
    arrow.position.set(car.x, car.y + 19 + Math.sin(clock * 5), car.z);
    arrow.rotation.y = Math.atan2(stop.road.x - car.x, stop.road.z - car.z);
    if (flying) {
      const u = Math.min(1, (flying.t += dt) / FLIGHT);
      flying.g.position.set(flying.x + (stop.at.x - flying.x) * u, flying.y * (1 - u) + Math.sin(u * Math.PI) * 10 + u, flying.z + (stop.at.z - flying.z) * u);
      if (u < 1) return;
      flying = null;
      stop.leaf.position.x = -3.6;   // the door opens and someone says thank you
      figure(stop.g, 0xe4509a, 0, -0.2);
      [784, 988, 1319].forEach((f, i) => note(f, i * 0.09, 0.14, 'triangle', 0.12));
      sent++;
      icons();
      if (sent < count) return door();
      stop = null;
      arrow.visible = false;
      target(null);
      lit(false);
      return done('courier', 'Every parcel delivered. Great driving!', 'SUPER DRIVER!');
    }
    const away = Math.hypot(stop.road.x - car.x, stop.road.z - car.z);
    lit(away < DROP);
    if (away < DOOR && car.y < 12) drop();
  };
}
