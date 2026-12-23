import { picture } from '../ui/Pictures.js';
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { createColorMaterial } from '../gfx/LegoMaterials.js';
import { MODELS } from '../vehicle/Models.js';
import { note } from '../fx/Sound.js';
import { SPRINGS } from './Party.js';
import { showEnd } from '../fx/EndScreen.js';
import { startFire } from './modes/FireEngineMode.js';
import { startGarbage } from './modes/GarbageTruckMode.js';
import { startPolice } from './modes/PoliceChaseMode.js';
import { startPizza } from './modes/PizzaMode.js';
import { startDemolition } from './modes/DemolitionMode.js';
import { startVolcano } from './modes/VolcanoMode.js';
import { startFishing } from './modes/FishingMode.js';
import { startShow } from './modes/ShowMode.js';
import { MONSTERS } from '../vehicle/MonsterJam.js';
import { startCourier } from './modes/CourierMode.js';
import { startCoast } from './modes/CoastGuardMode.js';

// Play missions, the markers that lead to them, and the smash boards. Every mission is timed, but
// nothing can be failed: running out of time ends it cheerfully with fewer stars and a retry. Places are picked from world.lanes (closed loops of
// [x, z] road centres), so this works on any map.

const BOARDS = 20;
const GATES = 5;   // boards to smash in the boards mission
// name (also the picture in assets/missions/), spoken instruction, seconds allowed, goal shown.
const LIST = {
  fire: ['FIRE', 'Fires! Follow the arrow and press water.', 90, 'PUT OUT THE FIRES'],
  police: ['POLICE', 'Catch the robber! Bump the black car.', 120, 'CATCH THE ROBBER'],
  garbage: ['RUBBISH', 'Pick up the bricks with your rubbish truck.', 240, 'PICK UP BRICKS'],
  delivery: ['PIZZA', 'Pizza time! Follow the arrow and toss the pizza.', 90, 'DELIVER PIZZAS'],
  taxi: ['TAXI', 'Someone needs a ride.', 100, 'PICK UP THE RIDER'],
  pigs: ['PIGS', 'The pigs got out! Find them.', 130, 'FIND THE PIGS'],
  build: ['BUILD', 'Fetch the bricks.', 150, 'FETCH BRICKS'],
  boards: ['BOARDS', 'Smash the purple boards!', 150, 'SMASH BOARDS'],
  demolish: ['DEMOLITION', 'Swing the wrecking ball and knock the towers down!', 150, 'SMASH THE TOWERS'],
  volcano: ['VOLCANO', 'The volcano! Follow the arrow to the safe flag.', 75, 'GET TO SAFETY'],
  coast: ['COAST GUARD', 'Fly to the swimmers and lift them up!', 180, 'SAVE THE SWIMMERS'],
  courier: ['PARCELS', 'How many parcels today?', 150, 'DROP THE PARCELS'],
  fishing: ['FISHING', 'Fishing time! Sail to the splashing water.', 200, 'CATCH FISH'],
  show: ['TRUCK SHOW', 'Monster truck show! Jump over the cars.', 90, 'JUMP THE CARS'],
  race: ['RACE', 'Ready for a race?', 45, 'RACE TO THE FLAG'],
};

// Points every 20 units along every road.
function roadPoints(lanes) {
  const out = [];
  for (const loop of lanes) {
    loop.forEach(([x, z], i) => {
      const [nx, nz] = loop[(i + 1) % loop.length];
      const len = Math.hypot(nx - x, nz - z), ux = (nx - x) / len, uz = (nz - z) / len;
      for (let d = 10; d < len - 5; d += 20) out.push({ x: x + ux * d, z: z + uz * d, ux, uz, run: len - d });
    });
  }
  return out;
}

export function createMissions(scene, { world, camera, burst, speak, award, jumpTo, roadPads, input, ride, leave, claim, release }) {
  let points = [], version = -1;
  function roads() {   // loops come and go as the city is built
    if (version !== world.lanes.version) { points = roadPoints(world.lanes); version = world.lanes.version; }
    return points;
  }
  // A road point between min and max away; the nearest to that band if none is inside it.
  function spot(from, min = 70, max = 150, ok = () => true) {
    const points = roads();
    const near = points.filter((p) => { const d = Math.hypot(p.x - from.x, p.z - from.z); return d >= min && d <= max && ok(p); });
    if (near.length) return near[Math.floor(Math.random() * near.length)];
    const mid = (min + max) / 2;
    const off = (p) => Math.abs(Math.hypot(p.x - from.x, p.z - from.z) - mid);
    return points.filter(ok).reduce((a, b) => (off(b) < off(a) ? b : a));
  }
  const beside = (p, d = 13) => ({ x: p.x + p.uz * d, z: p.z - p.ux * d });

  // ---- props ----
  let props = [];
  function group(x, z, ry = 0, scale = 1, keep = false) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    g.scale.setScalar(scale);
    scene.add(g);
    if (!keep) props.push(g);
    return g;
  }
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  function box(g, color, x, y, z, w, h, d) {
    const m = new THREE.Mesh(boxGeo, createColorMaterial(color));
    m.position.set(x, y + h / 2, z);
    m.scale.set(w, h, d);
    m.castShadow = true;
    g.add(m);
    return m;
  }
  function figure(g, shirt, x = 0, z = 0) {
    [-0.6, 0.6].forEach((dx) => box(g, 0x1b1d22, x + dx, 0, z, 1, 2, 1));
    box(g, shirt, x, 2, z, 2.6, 2.4, 1.3);
    box(g, 0xf2cd37, x, 4.4, z, 1.6, 1.6, 1.6);
    [-0.35, 0.35].forEach((dx) => box(g, 0x1b1d22, x + dx, 5.3, z + 0.82, 0.25, 0.25, 0.1));
  }
  function vehicle(type, color, x, z, ry, keep) {
    const g = group(x, z, ry, 0.7, keep);
    const kit = createKit();
    MODELS[type](kit, color, g);
    kit.build(g);
    g.children.forEach((o) => { o.userData.debris = true; });
    return g;
  }

  // ---- markers: arrows on the road, a beacon on the target and a pointer at the screen edge ----
  const chevron = new THREE.ConeGeometry(3.4, 5.5, 3).rotateX(Math.PI / 2).scale(1, 0.25, 1);
  const green = new THREE.MeshBasicMaterial({ color: 0x39ff88, depthTest: false, transparent: true, opacity: 0.9 });
  const arrows = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(chevron, green);
    m.visible = false;
    m.renderOrder = 9;   // seen even behind buildings
    scene.add(m);
    return m;
  });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 90, 16, 1, true).translate(0, 45, 0),
    new THREE.MeshBasicMaterial({ color: 0x39ff88, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }));
  beacon.visible = false;
  scene.add(beacon);
  let target = null;
  const pointer = document.getElementById('pointer');
  const seen = new THREE.Vector3();

  // The pointer sits over the target when it is in view, else on the edge of the screen towards it.
  function point(s) {
    pointer.hidden = !target;
    if (!target) return;
    const w = innerWidth, h = innerHeight, tall = h >= w;
    const x0 = tall ? 34 : 150, x1 = tall ? w - 100 : w - 270, y0 = tall ? 260 : 130, y1 = tall ? h - 300 : h - 150;
    seen.set(target.x, target.y ?? 8, target.z).applyMatrix4(camera.matrixWorldInverse);
    const behind = seen.z > -1;
    seen.applyMatrix4(camera.projectionMatrix);
    let x = ((seen.x + 1) / 2) * w, y = ((1 - seen.y) / 2) * h, angle = Math.PI;
    if (behind || x < x0 || x > x1 || y < y0 || y > y1) {
      // Which way to steer, measured from the way the car faces (up = straight on).
      angle = s.heading - Math.atan2(target.x - s.x, target.z - s.z);
      const dx = Math.sin(angle), dy = -Math.cos(angle);
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      const reach = Math.min((x1 - x0) / 2 / Math.abs(dx || 1e-6), (y1 - y0) / 2 / Math.abs(dy || 1e-6));
      x = cx + dx * reach;
      y = cy + dy * reach;
    }
    pointer.style.transform = `translate(${x - 28}px, ${y - 28}px) rotate(${angle}rad)`;
  }

  function guide(s, t) {
    beacon.visible = !!target && !target.plain;
    const away = target ? Math.hypot(target.x - s.x, target.z - s.z) : 0;
    if (target) beacon.position.set(target.x, 0, target.z);
    const a = target ? Math.atan2(target.x - s.x, target.z - s.z) : 0;
    arrows.forEach((m, i) => {
      const d = 13 + ((i * 9 + t * 14) % 27);
      m.visible = !!target && d < away - 4;
      m.position.set(s.x + Math.sin(a) * d, s.y + 1.2, s.z + Math.cos(a) * d);
      m.rotation.y = a;
    });
    point(s);
  }

  // ---- the objective card (top left) and the stars at the end ----
  const card = document.getElementById('mission');
  const goal = document.getElementById('mission-goal');
  const tally = document.getElementById('mission-count');
  const bar = document.getElementById('mission-bar');
  const secs = document.getElementById('mission-secs');
  const pictureOf = (id) => `assets/missions/${id}.jpg`;
  let icon = '';   // the running mission's id
  let got = 0, of = 1, left = 0, limit = 1;
  // One dot for each step: full = done, empty = still to do.
  const show = (done = 0, total = 1) => {
    got = done;
    of = total;
    tally.textContent = '●'.repeat(done) + '○'.repeat(total - done);
  };
  function tick(dt) {
    left = Math.max(0, left - dt);
    bar.style.width = `${(left / limit) * 100}%`;
    bar.style.background = left < limit * 0.25 ? '#F59E0B' : '#10B981';
    secs.textContent = Math.ceil(left);
  }
  let tidy = null;   // a mode's own screen pieces, taken away when it ends
  function finish(stars, title) {
    tidy?.();
    card.hidden = true;
    target = null;
    showEnd({
      title,
      count: '★'.repeat(stars) + '☆'.repeat(3 - stars),
      onAgain: () => start(icon, player),
      onChoose: () => { stop(); open(); },
      onRoam: stop,
    });
  }

  const ding = () => [659, 880].forEach((f, i) => note(f, i * 0.1, 0.15, 'triangle', 0.12));

  // ---- the missions: each start() returns an update(dt, s) ----
  let run = null, clock = 0, over = false, holding = false;

  function stop() {
    props.forEach((g) => scene.remove(g));
    props = [];
    target = null;
    run = null;
    over = holding = false;
    card.hidden = true;
    gauge(null);
    lit(false);
    release();
    cleanup?.(player);
    cleanup = null;
    giveBack?.();
    giveBack = null;
  }
  function done(id, words, title = 'WELL DONE!') {
    over = true;
    lit(false);
    speak(words);
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => note(f, i * 0.12, 0.16, 'triangle', 0.13));
    award(id);
    if (id !== 'courier') show(of, of);
    finish(left > limit * 0.5 ? 3 : left > limit * 0.2 ? 2 : 1, title);
  }
  function timeUp() {
    over = true;
    speak('Good try! Play again?');
    [523, 659, 784].forEach((f, i) => note(f, i * 0.14, 0.18, 'triangle', 0.12));
    finish(got > 0 ? 2 : 1, 'TRY AGAIN!');
  }
  const near = (s, p, r = 11) => s.y < 12 && Math.hypot(p.x - s.x, p.z - s.z) < r;

  // The bar under the count: water, hopper or the robber's strength.
  const meter = document.getElementById('mission-gauge');
  function gauge(kind, part, low) {
    meter.hidden = !kind;
    if (!kind) return;
    meter.dataset.kind = kind;
    meter.querySelector('i').style.width = `${part * 100}%`;
    meter.classList.toggle('low', !!low);
  }
  // Make the vehicle's action button pulse when pressing it would help.
  const action = document.querySelector('[data-action="action"]');
  const lit = (on) => action.classList.toggle('hint', on);

  // Every mission starts in a vehicle on the nearest road: the one the mode needs, or else the
  // player's own (a plane or boat is swapped for a car). Stopping gives theirs back.
  const NEEDS = { fire: 'fire', police: 'police', garbage: 'garbage', demolish: 'digger', coast: 'rescue', courier: 'courier', fishing: 'fishing', show: 'monster' };
  let giveBack = null, cleanup = null;
  function mount(type, s) {
    giveBack = ride(type);
    jumpTo(world.roadPoint(s.x, s.z), type || 'road');
  }
  // What the modes in ./modes get to build with.
  const ctx = {
    group, box, spot, beside, figure, vehicle, show, done, speak, gauge, lit, input, world, burst,
    claim, hold: (on) => { holding = on; }, timer: (sec) => { left = limit = sec; tick(0); },
    tally: (html) => { tally.innerHTML = html; }, onStop: (fn) => { cleanup = fn; }, jumpTo: (at) => jumpTo(at, ''),
    onEnd: (fn) => { tidy = fn; },
    target: (t) => { target = t; },
    goal: (text) => { goal.textContent = text; },
  };

  const START = {
    fire: (s) => startFire(ctx, s),
    police: (s) => startPolice(ctx, s),
    garbage: (s) => startGarbage(ctx, s),
    delivery: (s) => startPizza(ctx, s),
    demolish: (s) => startDemolition(ctx, s),
    volcano: (s) => startVolcano(ctx, s),
    coast: (s) => startCoast(ctx, s),
    courier: (s) => startCourier(ctx, s),
    fishing: (s) => startFishing(ctx, s),
    show: (s) => startShow(ctx, s),
    taxi(s) {
      const pick = spot(s, 50, 100);
      const at = beside(pick, 10);
      const rider = group(at.x, at.z);
      figure(rider, 0xe4509a);
      target = pick;
      show(0, 2);
      let dest = null;
      return (dt, car) => {
        if (!dest) {
          rider.position.y = Math.abs(Math.sin(clock * 6)) * 1.5;   // hopping and waving
          if (!near(car, pick)) return;
          rider.visible = false;
          dest = spot(car, 110, 200);
          goal.textContent = 'DRIVE THEM HERE';
          show(1, 2);
          target = dest;
          ding();
          speak('Now follow the arrows.');
        } else if (near(car, dest)) {
          const end = beside(dest, 10);
          rider.position.set(end.x, 0, end.z);
          rider.visible = true;
          done('taxi', 'We are here.');
        }
      };
    },
    pigs(s) {
      const pigs = [];
      let from = s;
      for (let i = 0; i < 4; i++) {
        const p = spot(from, 40, 90, (q) => pigs.every((o) => Math.hypot(q.x - o.g.position.x, q.z - o.g.position.z) > 30));
        const g = group(p.x + p.uz * 3, p.z - p.ux * 3, i * 1.7);
        box(g, 0xf49ac1, 0, 1, 0, 3, 2.6, 4.4);
        box(g, 0xf49ac1, 0, 1.6, 2.8, 2.2, 2.2, 1.6);
        box(g, 0xd13c8e, 0, 2, 3.7, 1.2, 0.8, 0.3);
        [-1, 1].forEach((x) => [-1.5, 1.5].forEach((z) => box(g, 0xf49ac1, x, 0, z, 0.8, 1, 0.8)));
        [-0.6, 0.6].forEach((x) => box(g, 0x1b1d22, x, 3.1, 3.65, 0.3, 0.3, 0.1));
        pigs.push({ g, found: 0 });
        from = p;
      }
      let count = 0;
      show(0, 4);
      return (dt, car) => {
        for (const pig of pigs) {
          if (!pig.found) {
            if (!near(car, pig.g.position, 10)) continue;
            pig.found = ++count;
            note(300, 0, 0.12, 'sawtooth', 0.1, 520);
            note(420, 0.16, 0.14, 'sawtooth', 0.1, 260);
            show(count, 4);
          } else {
            // Found pigs trot along behind the car.
            const back = 8 + pig.found * 6, p = pig.g.position;
            const x = car.x - Math.sin(car.heading) * back, z = car.z - Math.cos(car.heading) * back;
            pig.g.rotation.y = Math.atan2(x - p.x, z - p.z);
            p.x += (x - p.x) * Math.min(1, dt * 4);
            p.z += (z - p.z) * Math.min(1, dt * 4);
            p.y = Math.abs(Math.sin(clock * 10 + pig.found)) * 0.8;
          }
        }
        const left = pigs.find((p) => !p.found);
        target = left ? left.g.position : null;
        if (!left) done('pigs', 'All the pigs are safe.');
      };
    },
    build(s) {
      const site = spot(s, 60, 110), at = beside(site, 16);
      const house = group(at.x, at.z);
      box(house, 0x9aa0a6, 0, 0, 0, 16, 0.6, 14);
      const pile = group(0, 0);
      for (let i = 0; i < 12; i++) box(pile, [0xc91a09, 0x0055bf, 0xf2cd37][i % 3], (i % 3) * 3 - 3, Math.floor(i / 6) * 1.6, (Math.floor(i / 3) % 2) * 3, 2.8, 1.5, 2.8);
      let floor = 0, loaded = false, yard;
      const fetch = (from) => {
        goal.textContent = 'FETCH BRICKS';
        yard = spot(from, 50, 110);
        const p = beside(yard, 9);
        pile.position.set(p.x, 0, p.z);
        pile.visible = true;
        target = yard;
        loaded = false;
      };
      fetch(site);
      show(0, 3);
      return (dt, car) => {
        house.children.forEach((m) => {   // new bricks drop into place
          if (m.userData.to !== undefined) m.position.y = Math.max(m.userData.to, m.position.y - dt * 40);
        });
        if (!loaded && near(car, yard)) {
          loaded = true;
          pile.visible = false;
          target = site;
          ding();
          goal.textContent = 'TAKE THEM BACK';
          if (!floor) speak('Now take them back.');
        } else if (loaded && near(car, site, 18)) {
          const y = 0.6 + floor * 4;
          const wall = [0xc91a09, 0x0055bf, 0xf2cd37][floor];
          const lift = (m) => { m.userData.to = m.position.y; m.position.y += 25; };
          lift(box(house, wall, 0, y, 0, 13, 4, 11));
          [-3.5, 3.5].forEach((x) => [-5.6, 5.6].forEach((z) => lift(box(house, 0x9fd8ff, x, y + 1, z, 2.4, 2.2, 0.3))));
          note(150, 0, 0.3, 'square', 0.1, 80);
          show(++floor, 3);
          if (floor === 3) {
            lift(box(house, 0x287f46, 0, 12.6, 0, 15, 2, 13));
            lift(box(house, 0x287f46, 0, 14.6, 0, 9, 2, 8));
            done('build', 'You built a house.');
          } else fetch(car);
        }
      };
    },
    boards(s) {
      const set = [];
      let from = s;
      for (let i = 0; i < GATES; i++) {
        const p = spot(from, 45, 80, (q) => set.every((o) => Math.hypot(q.x - o.position.x, q.z - o.position.z) > 35));
        set.push(boardAt(p));
        from = p;
      }
      let count = 0;
      show(0, GATES);
      return (dt, car) => {
        for (const g of set) {
          if (!g.visible || !hit(car, g)) continue;
          g.visible = false;
          shatter(car, g.position);
          show(++count, GATES);
        }
        const next = set.find((g) => g.visible);
        target = next ? next.position : null;
        if (!next) done('boards', 'All smashed.');
      };
    },
    race(s) {
      // The start line must not sit on a spring or a pad that throws the car.
      const flat = (p) => roadPads.clear(p.x, p.z, 16) && SPRINGS.every((q) => Math.hypot(q.x - p.x, q.z - p.z) > 18);
      let long, lane, heading, LENGTH, ux, uz;
      for (let tries = 0; tries < 8; tries++) {
        long = spot(s, 0, 250, (p) => p.run > 150 && flat(p));
        ({ ux, uz } = long);
        heading = Math.atan2(ux, uz);
        LENGTH = Math.min(140, long.run - 10);
        lane = (d, side) => ({ x: long.x + ux * d + uz * side, z: long.z + uz * d - ux * side });
        jumpTo({ ...lane(0, 0), heading }, 'RACE');   // builds the area, pads included
        if (flat(long)) break;
      }
      const rivals = [[-7, 'blue', 20], [7, 'yellow', 23]].map(([side, color, speed]) => {
        const p = lane(0, side);
        return { g: vehicle('red', color, p.x, p.z, heading), side, speed, d: 0 };
      });
      const end = lane(LENGTH, 0);
      const gate = group(end.x, end.z, heading);
      [-11, 11].forEach((x) => box(gate, 0x9aa0a6, x, 0, 0, 1.6, 12, 1.6));
      for (let i = 0; i < 22; i++) for (let j = 0; j < 2; j++) box(gate, (i + j) % 2 ? 0x1b1d22 : 0xf4f4f4, i - 10.5, 12 + j, 0, 1, 1, 1);
      const lamps = [0xc91a09, 0xf2cd37, 0x39ff88].map((c, i) => {
        const p = lane(18, (i - 1) * 4);
        const m = box(group(p.x, p.z), c, 0, 9, 0, 3, 3, 3);
        m.visible = false;
        return m;
      });
      // Glowing boost pads, staggered down the three lanes.
      const pads = [[0.25, 0], [0.4, -7], [0.55, 7], [0.7, 0], [0.82, -7]].map(([f, side]) => {
        const p = lane(LENGTH * f, side);
        box(group(p.x, p.z, heading), 0x39ff88, 0, 0.2, 0, 5, 0.4, 7).material = new THREE.MeshBasicMaterial({ color: 0x39ff88 });
        return p;
      });
      target = end;
      let t = -3.5, beeps = 3;
      return (dt, car) => {
        holding = t < 0;
        if (holding) {
          car.speed = 0;
          if (beeps && t > -beeps) {
            speak(['one', 'two', 'three'][beeps - 1]);
            lamps[3 - beeps--].visible = true;
            note(440, 0, 0.2);
          }
          t += dt;
          if (t >= 0) { speak('Go!'); note(880, 0, 0.5); lamps.forEach((m) => { m.position.y += 2; }); }
          return;
        }
        if (pads.some((p) => Math.hypot(car.x - p.x, car.z - p.z) < 5)) Object.assign(car, { padSpeed: 60, padTimer: 1.2 });
        for (const r of rivals) {
          r.d = Math.min(LENGTH + 6, r.d + r.speed * dt);
          const p = lane(r.d, r.side);
          r.g.position.set(p.x, 0, p.z);
        }
        if ((car.x - long.x) * ux + (car.z - long.z) * uz >= LENGTH - 4 && near(car, end, 25)) done('race', 'You win a trophy.');
      };
    },
  };

  // ---- smash boards: always out in the city, whether or not their mission is on ----
  let smashed;
  try { smashed = new Set(JSON.parse(localStorage.getItem('legocity.boards')) || []); } catch { smashed = new Set(); }
  const purple = 0x8a3fc0;
  function boardAt(p, keep) {
    const g = group(p.x, p.z, Math.atan2(p.ux, p.uz), 1, keep);
    [-3.6, 3.6].forEach((x) => box(g, 0x9aa0a6, x, 0, 0, 0.6, 3, 0.6));
    box(g, purple, 0, 2.4, 0, 9, 4.4, 0.8);
    box(g, 0xf2cd37, 0, 3.6, 0, 2.2, 2, 1);
    return g;
  }
  const hit = (s, g) => s.y <= 9 && Math.abs(g.position.x - s.x) <= 7 && Math.abs(g.position.z - s.z) <= 7;
  function shatter(s, p) {
    burst.shatter(Array.from({ length: 16 }, (_, n) => ({ x: p.x + (n % 4) * 2 - 3, y: 3 + Math.floor(n / 4), z: p.z, w: 1.6, h: 1, d: 1, color: n % 3 ? purple : 0xf2cd37 })),
      Math.sin(s.heading) * s.speed, Math.cos(s.heading) * s.speed);
    ding();
  }
  const home = roads().filter((p) => { const d = Math.hypot(p.x, p.z); return d > 50 && d < 420; });
  const boards = Array.from({ length: BOARDS }, (_, i) => {
    const g = boardAt(home[Math.floor(((i + 0.5) / BOARDS) * home.length)], true);
    g.visible = !smashed.has(i);
    return { g, i };
  });
  function hitBoards(s) {
    for (const b of boards) {
      if (!b.g.visible || !hit(s, b.g)) continue;
      b.g.visible = false;
      smashed.add(b.i);
      shatter(s, b.g.position);
      if (smashed.size >= 5) award('boards');
      if (smashed.size === BOARDS) {   // all found: put them back for another go
        smashed.clear();
        boards.forEach((o) => { o.g.visible = true; });
      }
      try { localStorage.setItem('legocity.boards', JSON.stringify([...smashed])); } catch { /* private mode */ }
    }
  }

  function start(id, s) {
    stop();
    const [, words, seconds, what] = LIST[id];
    icon = id;
    left = limit = seconds;
    holding = id === 'race';
    goal.textContent = what;
    picture(document.getElementById('mission-pic'), pictureOf(id));
    show();
    tick(0);
    card.hidden = false;
    speak(words);
    mount(id === 'show' && MONSTERS.includes(s.type) ? null : NEEDS[id], s);   // their own monster truck stays
    run = START[id](s);
  }

  // ---- menu ----
  function open() { sheet.hidden = false; }
  const sheet = document.getElementById('play-sheet');
  let player = null;
  document.getElementById('play').addEventListener('click', () => { sheet.hidden = false; });
  // The mode chooser: the big modes first. Other game modes join them with addMode().
  const list = document.getElementById('play-list');
  function tile(name, src, pick, before = null) {
    const b = document.createElement('button');
    b.className = 'btn tile';
    b.append(picture(Object.assign(new Image(), { alt: '' }), src), name);
    b.setAttribute('aria-label', name);
    b.addEventListener('click', () => {
      sheet.hidden = true;
      if (!player) return;
      leave();   // out of the garage
      pick();
    });
    list.insertBefore(b, before);
    return b;
  }
  list.replaceChildren();
  const tiles = {};
  for (const id of ['fire', 'garbage', 'police', 'delivery', 'courier', 'demolish', 'volcano', 'coast', 'fishing', 'show', 'taxi', 'pigs', 'build', 'boards', 'race']) {
    tiles[id] = tile(LIST[id][0], pictureOf(id), () => start(id, player));
  }
  // A mode of your own: its name, a picture, and what to run when it is picked.
  const addMode = (name, picture, pick) => tile(name, picture, () => { stop(); pick(); }, tiles.delivery);
  document.getElementById('mission-stop').addEventListener('click', stop);

  function update(dt, s) {
    player = s;
    clock += dt;
    if (run && !over) {
      run(dt, s);
      if (!over && !holding) {
        tick(dt);
        if (!left) timeUp();
      }
    }
    hitBoards(s);
    guide(s, clock);
  }

  const aim = (t) => { target = t; };   // a mode outside this file borrows the arrows and pointer
  return { update, start, open, stop, addMode, aim };   // stop() is back to free roam
}
