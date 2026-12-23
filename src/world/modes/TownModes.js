import { note } from '../../fx/Sound.js';

// TAXI, PIGS (animal round-up), BUILD and BOARDS. Each picks something different every time it is
// played. ctx comes from Missions.js.

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const shuffle = (list) => [...list].sort(() => Math.random() - 0.5);
const tune = (...f) => f.forEach((v, i) => note(v, i * 0.09, 0.14, 'triangle', 0.12));
const near = (s, p, r = 11) => s.y < 12 && Math.hypot(p.x - s.x, p.z - s.z) < r;
const CONFETTI = [0xc91a09, 0xf2cd37, 0x0055bf, 0x39ff88, 0xe4509a, 0xfe8a18];

function party(burst, x, y, z, n = 24, colors = CONFETTI) {
  burst.shatter(Array.from({ length: n }, (_, i) => ({ x: x + Math.random() * 8 - 4, y: y + Math.random() * 6, z: z + Math.random() * 8 - 4, w: 1, h: 0.6, d: 1, color: colors[i % colors.length] })), 0, 0);
}

// ---- TAXI: three riders, each to a different place ----
const RIDERS = {
  friend(box, g) {
    [-0.6, 0.6].forEach((x) => box(g, 0x1b1d22, x, 0, 0, 1, 2, 1));
    box(g, pick([0xe4509a, 0x0055bf, 0x287f46]), 0, 2, 0, 2.6, 2.4, 1.3);
    box(g, 0xf2cd37, 0, 4.4, 0, 1.6, 1.6, 1.6);
    [-0.35, 0.35].forEach((x) => box(g, 0x1b1d22, x, 5.3, 0.82, 0.25, 0.25, 0.1));
  },
  puppy(box, g) {
    box(g, 0x8a5a30, 0, 1, 0, 2, 1.8, 3.4);
    box(g, 0x8a5a30, 0, 2.4, 2, 2.2, 2, 1.8);
    [-0.9, 0.9].forEach((x) => box(g, 0x4a2f1a, x, 3.8, 1.8, 0.6, 1.4, 0.8));
    box(g, 0x1b1d22, 0, 3, 3, 0.7, 0.5, 0.3);
    [-0.6, 0.6].forEach((x) => [-1.1, 1.1].forEach((z) => box(g, 0x4a2f1a, x, 0, z, 0.6, 1, 0.6)));
    box(g, 0x8a5a30, 0, 2.4, -1.9, 0.4, 1.8, 0.4);
  },
  robot(box, g) {
    [-0.7, 0.7].forEach((x) => box(g, 0x4a4f57, x, 0, 0, 1, 1.6, 1.2));
    box(g, 0x9aa0a6, 0, 1.6, 0, 3, 3, 2);
    box(g, 0x00f2fe, 0, 2.6, 1.05, 1.4, 1, 0.2);
    box(g, 0x9aa0a6, 0, 4.6, 0, 2, 1.8, 1.6);
    [-0.5, 0.5].forEach((x) => box(g, 0xc91a09, x, 5.4, 0.85, 0.5, 0.5, 0.1));
    box(g, 0xf2cd37, 0, 6.4, 0, 0.3, 1.2, 0.3);
  },
};
const PLACES = [
  function icecream(box, g) {
    box(g, 0xf4f4f4, 0, 0, 0, 7, 4, 5);
    box(g, 0xd9a25a, 0, 4, 0, 1.6, 4, 1.6);
    box(g, 0xf49ac1, 0, 8, 0, 4, 3, 4);
    box(g, 0xf4f4f4, 0, 11, 0, 3, 2, 3);
    box(g, 0xc91a09, 0, 13, 0, 1, 1, 1);
  },
  function playpark(box, g) {
    [-5, 5].forEach((x) => box(g, 0x0055bf, x, 0, 0, 0.8, 10, 0.8));
    box(g, 0x0055bf, 0, 10, 0, 11, 0.8, 0.8);
    [-2, 2].forEach((x) => { box(g, 0x9aa0a6, x, 3, 0, 0.2, 7, 0.2); box(g, 0xc91a09, x, 2.4, 0, 2.2, 0.6, 1.6); });
  },
  function home(box, g) {
    box(g, 0xe4cd9e, 0, 0, 0, 9, 7, 7);
    box(g, 0xc91a09, 0, 7, 0, 11, 2, 9);
    box(g, 0xc91a09, 0, 9, 0, 6, 2, 6);
    box(g, 0x287f46, 0, 0, 3.6, 2.4, 4.4, 0.4);
  },
];

export function startTaxi(ctx, s) {
  const { group, box, spot, beside, target, show, done, speak, goal } = ctx;
  const kinds = shuffle(Object.keys(RIDERS)), places = shuffle(PLACES);
  let trip = 0, dest = null, road, rider, clock = 0;
  function next(from) {
    road = spot(from, 45, 90);
    const at = beside(road, 10);
    rider = group(at.x, at.z);
    RIDERS[kinds[trip]](box, rider);
    dest = null;
    goal('PICK UP THE RIDER');
    target(road);
  }
  next(s);
  show(0, 3);
  return (dt, car) => {
    clock += dt;
    if (!dest) {
      rider.position.y = Math.abs(Math.sin(clock * 6)) * 1.5;   // hopping and waving
      if (!near(car, road)) return;
      dest = spot(car, 90, 160);
      const at = beside(dest, 15);
      places[trip](box, group(at.x, at.z, Math.atan2(dest.x - at.x, dest.z - at.z)));
      goal('DRIVE THEM HERE');
      target(dest);
      tune(659, 880);
      if (!trip) speak('Now follow the arrows.');
      return;
    }
    // Riding on the roof, where the driver can see them.
    rider.position.set(car.x, car.y + 7 + Math.abs(Math.sin(clock * 8)) * 0.4, car.z);
    rider.rotation.y = car.heading;
    rider.scale.setScalar(0.8);
    if (!near(car, dest)) return;
    const at = beside(dest, 9);
    rider.position.set(at.x, 0, at.z);
    rider.scale.setScalar(1);
    party(ctx.burst, at.x, 6, at.z);
    show(++trip, 3);
    if (trip === 3) return done('taxi', 'Everyone got their ride.');
    tune(659, 880, 1047);
    next(car);
  };
}

// ---- PIGS: round up whichever animals got out, then lead them home ----
const ANIMALS = [
  { words: 'pigs', body: 0xf49ac1, head: 0xf49ac1, nose: 0xd13c8e, size: 1, call: [300, 520], hop: 0.8 },
  { words: 'chickens', body: 0xf4f4f4, head: 0xf4f4f4, nose: 0xfe8a18, top: 0xc91a09, size: 0.8, call: [900, 1300], hop: 1.6 },
  { words: 'sheep', body: 0xf4f4f4, head: 0x1b1d22, nose: 0x4a4f57, size: 1.15, call: [420, 330], hop: 0.6 },
  { words: 'frogs', body: 0x4bb543, head: 0x4bb543, nose: 0xf2cd37, top: 0xf4f4f4, size: 0.85, call: [180, 240], hop: 4 },
];
const HERD = 5;

export function startPigs(ctx, s) {
  const { group, box, spot, beside, target, show, done, speak, goal } = ctx;
  const a = pick(ANIMALS);
  const herd = [];
  let from = s, found = 0, clock = 0, pen = null, home = 0;
  for (let i = 0; i < HERD; i++) {
    const p = spot(from, 40, 85, (q) => herd.every((o) => Math.hypot(q.x - o.g.position.x, q.z - o.g.position.z) > 30));
    const g = group(p.x + p.uz * 3, p.z - p.ux * 3, i * 1.7, a.size);
    box(g, a.body, 0, 1, 0, 3, 2.6, 4.4);
    box(g, a.head, 0, 1.6, 2.8, 2.2, 2.2, 1.6);
    box(g, a.nose, 0, 2, 3.7, 1.2, 0.8, 0.5);
    if (a.top) [-0.5, 0.5].forEach((x) => box(g, a.top, x, 3.8, 2.8, 0.6, 0.9, 0.6));
    [-1, 1].forEach((x) => [-1.5, 1.5].forEach((z) => box(g, a.nose, x, 0, z, 0.8, 1, 0.8)));
    [-0.6, 0.6].forEach((x) => box(g, 0x1b1d22, x, 3.1, 3.65, 0.3, 0.3, 0.1));
    herd.push({ g, at: 0 });
    from = p;
  }
  const cry = () => { note(a.call[0], 0, 0.12, 'sawtooth', 0.1, a.call[1]); note(a.call[1], 0.16, 0.14, 'sawtooth', 0.1, a.call[0]); };
  speak(`The ${a.words} got out! Find them.`);
  goal(`FIND THE ${a.words.toUpperCase()}`);
  show(0, HERD + 1);

  // Their pen: a fence with a red barn behind it.
  function buildPen(car) {
    const road = spot(car, 60, 110), at = beside(road, 16);
    const g = group(at.x, at.z, Math.atan2(road.x - at.x, road.z - at.z));
    box(g, 0xc91a09, 0, 0, -8, 12, 8, 4);
    box(g, 0xf4f4f4, 0, 8, -8, 13, 1.5, 5);
    box(g, 0x1b1d22, 0, 0, -5.9, 3.5, 5, 0.2);
    [-8, 8].forEach((x) => { for (let z = -6; z <= 6; z += 3) box(g, 0x8a5a30, x, 0, z, 0.7, 2.6, 0.7); box(g, 0x8a5a30, x, 1.8, 0, 0.4, 0.4, 13); });
    pen = { road, at };
    goal('TAKE THEM HOME');
    target(road);
    speak('Now take them home.');
  }

  return (dt, car) => {
    clock += dt;
    for (const h of herd) {
      const p = h.g.position;
      if (home) {   // trotting into the pen
        const x = pen.at.x + ((h.at - 3) * 2.6), z = pen.at.z;
        p.x += (x - p.x) * Math.min(1, dt * 2.5);
        p.z += (z - p.z) * Math.min(1, dt * 2.5);
      } else if (h.at) {   // following the car
        const back = 8 + h.at * 5;
        const x = car.x - Math.sin(car.heading) * back, z = car.z - Math.cos(car.heading) * back;
        h.g.rotation.y = Math.atan2(x - p.x, z - p.z);
        p.x += (x - p.x) * Math.min(1, dt * 4);
        p.z += (z - p.z) * Math.min(1, dt * 4);
      } else if (near(car, p, 10)) {
        h.at = ++found;
        cry();
        show(found, HERD + 1);
        if (found === HERD) buildPen(car);
        continue;
      }
      p.y = Math.abs(Math.sin(clock * (a.hop > 2 ? 4 : 9) + h.at + p.x)) * (h.at || home ? a.hop : a.hop * 0.5);
    }
    if (home) {
      if ((home += dt) > 2) done('pigs', `All the ${a.words} are home.`);
      return;
    }
    if (!pen) target(herd.filter((h) => !h.at).map((h) => h.g.position).sort((p, q) => Math.hypot(p.x - car.x, p.z - car.z) - Math.hypot(q.x - car.x, q.z - car.z))[0] || null);
    else if (near(car, pen.road, 16)) {
      home = dt;
      target(null);
      show(HERD + 1, HERD + 1);
      cry();
      party(ctx.burst, pen.at.x, 9, pen.at.z);
    }
  };
}

// ---- BUILD: three loads of bricks make something that then comes to life ----
const BUILDS = [
  { name: 'rocket', floors: [
    (b, g) => [b(g, 0xc91a09, -4, 0.6, 0, 2, 5, 3), b(g, 0xc91a09, 4, 0.6, 0, 2, 5, 3), b(g, 0xf4f4f4, 0, 0.6, 0, 6, 6, 6)],
    (b, g) => [b(g, 0xf4f4f4, 0, 6.6, 0, 6, 7, 6), b(g, 0x00f2fe, 0, 9, 3.1, 2.6, 2.6, 0.3)],
    (b, g) => [b(g, 0xc91a09, 0, 13.6, 0, 5, 3, 5), b(g, 0xc91a09, 0, 16.6, 0, 3, 3, 3), b(g, 0xf2cd37, 0, 19.6, 0, 1, 2, 1)],
  ], alive(g, t, burst) {   // lift off
    g.position.y = t * t * 9;
    party(burst, g.position.x, Math.max(1, g.position.y - 4), g.position.z, 4, [0xfe8a18, 0xf2cd37, 0xf4f4f4]);
  } },
  { name: 'robot', floors: [
    (b, g) => [b(g, 0x4a4f57, -2.5, 0.6, 0, 3, 5, 3), b(g, 0x4a4f57, 2.5, 0.6, 0, 3, 5, 3)],
    (b, g) => [b(g, 0x0055bf, 0, 5.6, 0, 10, 7, 5), b(g, 0xf2cd37, 0, 8, 2.6, 4, 3, 0.3), b(g, 0x9aa0a6, -6.5, 6, 0, 2.4, 6.6, 2.4), b(g, 0x9aa0a6, 6.5, 6, 0, 2.4, 6.6, 2.4)],
    (b, g) => [b(g, 0x9aa0a6, 0, 12.6, 0, 6, 5, 4), b(g, 0x00f2fe, -1.5, 15, 2.1, 1.4, 1.4, 0.3), b(g, 0x00f2fe, 1.5, 15, 2.1, 1.4, 1.4, 0.3), b(g, 0xc91a09, 0, 17.6, 0, 0.8, 2.4, 0.8)],
  ], alive(g, t) {   // dance
    g.rotation.y += Math.sin(t * 7) * 0.05;
    g.position.y = Math.abs(Math.sin(t * 7)) * 2;
  } },
  { name: 'dinosaur', floors: [
    (b, g) => [-3, 3].flatMap((x) => [-3, 3].map((z) => b(g, 0x287f46, x, 0.6, z, 2.4, 4, 2.4))),
    (b, g) => [b(g, 0x4bb543, 0, 4.6, 0, 8, 5, 10), b(g, 0x4bb543, 0, 6, -8, 3, 2.4, 7), b(g, 0xfe8a18, 0, 9.6, -2, 1, 2, 2), b(g, 0xfe8a18, 0, 9.6, 2, 1, 2, 2)],
    (b, g) => [b(g, 0x4bb543, 0, 8, 6, 3.6, 8, 3.6), b(g, 0x4bb543, 0, 15, 8, 5, 4, 7), b(g, 0x1b1d22, -2.6, 17.4, 8, 0.3, 0.9, 0.9), b(g, 0x1b1d22, 2.6, 17.4, 8, 0.3, 0.9, 0.9)],
  ], alive(g, t) {   // stomp
    g.position.y = Math.abs(Math.sin(t * 5)) * 1.6;
    g.rotation.z = Math.sin(t * 5) * 0.05;
    if (Math.floor(t * 2) !== Math.floor((t - 0.05) * 2)) note(130, 0, 0.3, 'sawtooth', 0.1, 70);
  } },
  { name: 'house', floors: [0xc91a09, 0x0055bf, 0xf2cd37].map((wall, i) => (b, g) => {
    const y = 0.6 + i * 4;
    const made = [b(g, wall, 0, y, 0, 13, 4, 11), ...[-3.5, 3.5].map((x) => b(g, 0x9fd8ff, x, y + 1, 5.6, 2.4, 2.2, 0.3))];
    if (i === 2) made.push(b(g, 0x287f46, 0, 12.6, 0, 15, 2, 13), b(g, 0x287f46, 0, 14.6, 0, 9, 2, 8));
    return made;
  }), alive(g, t, burst) {   // fireworks
    if (Math.floor(t * 3) !== Math.floor((t - 0.05) * 3)) party(burst, g.position.x, 18, g.position.z, 12);
  } },
];

export function startBuild(ctx, s) {
  const { group, box, spot, beside, target, show, done, speak, goal, burst } = ctx;
  const plan = pick(BUILDS);
  const site = spot(s, 60, 110), at = beside(site, 18);
  const face = Math.atan2(site.x - at.x, site.z - at.z);
  box(group(at.x, at.z, face), 0x9aa0a6, 0, 0, 0, 16, 0.6, 18);
  const made = group(at.x, at.z, face);
  const pile = group(0, 0);
  for (let i = 0; i < 12; i++) box(pile, [0xc91a09, 0x0055bf, 0xf2cd37][i % 3], (i % 3) * 3 - 3, Math.floor(i / 6) * 1.6, (Math.floor(i / 3) % 2) * 3, 2.8, 1.5, 2.8);
  let floor = 0, loaded = false, yard, show_ = 0;
  const fetch = (from) => {
    goal('FETCH BRICKS');
    yard = spot(from, 45, 100);
    const p = beside(yard, 9);
    pile.position.set(p.x, 0, p.z);
    pile.visible = true;
    target(yard);
    loaded = false;
  };
  speak(`Let's build a ${plan.name}. Fetch the bricks.`);
  fetch(site);
  show(0, 3);
  return (dt, car) => {
    made.children.forEach((m) => {   // new bricks drop into place
      if (m.userData.to !== undefined) m.position.y = Math.max(m.userData.to, m.position.y - dt * 40);
    });
    if (show_) {
      show_ += dt;
      if (show_ > 1.2) plan.alive(made, show_ - 1.2, burst);
      if (show_ > 4.5) done('build', `You built a ${plan.name}.`);
      return;
    }
    if (loaded) pile.position.set(car.x, car.y + 6, car.z);
    if (!loaded && near(car, yard)) {
      loaded = true;
      pile.scale.setScalar(0.45);
      target(site);
      tune(659, 880);
      goal('TAKE THEM BACK');
      if (!floor) speak('Now take them back.');
    } else if (loaded && near(car, site, 18)) {
      plan.floors[floor](box, made).forEach((m) => { m.userData.to = m.position.y; m.position.y += 25; });
      note(150, 0, 0.3, 'square', 0.1, 80);
      show(++floor, 3);
      pile.scale.setScalar(1);
      if (floor === 3) {
        pile.visible = false;
        target(null);
        show_ = dt;
      } else fetch(car);
    }
  };
}

// ---- BOARDS: smash whatever turned up today, with one giant one to finish ----
const TARGETS = [
  { goal: 'POP THE BALLOONS', words: 'Pop the balloons!', make(box, g) {
    box(g, 0x8a5a30, 0, 0, 0, 2, 1.6, 2);
    [[-2.4, 7, 0xc91a09], [2.4, 7.6, 0x0055bf], [0, 9.4, 0xf2cd37]].forEach(([x, y, c]) => {
      box(g, 0xf4f4f4, x / 2, 1.6, 0, 0.15, y - 1.6, 0.15);
      box(g, c, x, y - 1.5, 0, 2.8, 3.4, 2.8);
    });
  } },
  { goal: 'BUMP THE SNOWMEN', words: 'Bump the snowmen!', make(box, g) {
    box(g, 0xf4f4f4, 0, 0, 0, 5, 3.6, 5);
    box(g, 0xf4f4f4, 0, 3.6, 0, 3.6, 3, 3.6);
    box(g, 0xf4f4f4, 0, 6.6, 0, 2.4, 2.2, 2.4);
    box(g, 0xfe8a18, 0, 7.4, 1.8, 0.6, 0.6, 1.4);
    box(g, 0x1b1d22, 0, 8.8, 0, 3, 1.8, 3);
  } },
  { goal: 'KNOCK THE PINS', words: 'Knock down the pins!', make(box, g) {
    [[0, 0], [-3, -2.6], [3, -2.6]].forEach(([x, z]) => {
      box(g, 0xf4f4f4, x, 0, z, 2.2, 4, 2.2);
      box(g, 0xc91a09, x, 4, z, 1.4, 1, 1.4);
      box(g, 0xf4f4f4, x, 5, z, 1.8, 2, 1.8);
    });
  } },
  { goal: 'SMASH THE FRUIT', words: 'Smash the fruit!', make(box, g) {
    box(g, 0x8a5a30, 0, 0, 0, 8, 2.4, 4);
    [0xc91a09, 0xfe8a18, 0xf2cd37, 0x4bb543, 0x8a3fc0, 0xc91a09].forEach((c, i) => box(g, c, (i % 3) * 2.6 - 2.6, 2.4 + Math.floor(i / 3) * 2, 0, 2.2, 2, 2.4));
  } },
  { goal: 'SMASH BOARDS', words: 'Smash the purple boards!', make(box, g) {
    [-3.6, 3.6].forEach((x) => box(g, 0x9aa0a6, x, 0, 0, 0.6, 3, 0.6));
    box(g, 0x8a3fc0, 0, 2.4, 0, 9, 4.4, 0.8);
    box(g, 0xf2cd37, 0, 3.6, 0, 2.2, 2, 1);
  } },
];
const SMASHES = 6;

export function startBoards(ctx, s) {
  const { group, box, spot, target, show, done, speak, goal, burst } = ctx;
  const kind = pick(TARGETS);
  const set = [];
  let from = s, count = 0;
  function add(at, big) {
    const g = group(at.x, at.z, Math.atan2(at.ux, at.uz), big ? 2 : 1);
    kind.make(box, g);
    set.push(g);
  }
  for (let i = 0; i < SMASHES - 1; i++) {
    const p = spot(from, 45, 80, (q) => set.every((o) => Math.hypot(q.x - o.position.x, q.z - o.position.z) > 35));
    add(p);
    from = p;
  }
  speak(kind.words);
  goal(kind.goal);
  show(0, SMASHES);
  return (dt, car) => {
    for (const g of set) {
      if (!g.visible || !near(car, g.position, 6 * g.scale.x)) continue;
      g.visible = false;
      const colors = [...new Set(g.children.map((m) => m.material.color.getHex()))];
      party(burst, g.position.x, 3, g.position.z, 18 * g.scale.x, colors);
      tune(659, 880, 1047);
      show(++count, SMASHES);
      if (count === SMASHES - 1) {
        add(spot(car, 50, 90), true);
        speak('Now the giant one!');
      }
    }
    const next = set.find((g) => g.visible);
    target(next ? next.position : null);
    if (!next) done('boards', 'All smashed.');
  };
}
