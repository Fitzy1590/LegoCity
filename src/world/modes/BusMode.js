import { note } from '../../fx/Sound.js';
import { toWorld } from '../AdelaideMap.js';

// BUS: drive the bendy bus round Adelaide, pull up at bus stops, press DOORS and watch people hop on
// and off. Adelaide Oval is always one of the stops (the footy fans in black, white and teal get off
// there); where the run finishes, which way it goes and who is waiting change every time.
// ctx comes from Missions.js.

const TEAL = 0x008aab, BLACK = 0x1b1d22, WHITE = 0xf4f4f4, SKIN = 0xf2cd37, GREY = 0x9aa0a6;
const WAIT = 3, BOARD = 1.6, OUT = 0.35, ROOF = 6;

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const some = (list, n) => [...list].sort(() => Math.random() - 0.5).slice(0, n);

// Places are metres east (e) and north (n) of Victoria Square. The main road runs up e = 0, then
// e = -60 north of North Terrace; `shelter` is which way the stop stands back from it (world x, z).
const spine = (n) => (n > 780 ? -60 : 0);
const stopOn = (n) => ({ e: spine(n), n, shelter: pick([[9, 0], [-9, 0]]) });
const OVAL = { e: -185, n: 1620, shelter: [0, -12], oval: true, say: 'Next stop, Adelaide Oval!' };
const FINISH = [
  { e: 0, n: 90, shelter: [-9, 0], say: 'Last stop, the big fountain!', party: [0x3fa9f5, 0xf4f4f4] },
  { e: 240, n: 600, shelter: [0, 9], say: 'Last stop, the shops!', party: [0xc9ced6, 0xe4509a, 0xf2cd37] },
  { e: -170, n: 780, shelter: [0, -9], say: 'Last stop, Parliament House!', party: [0xc91a09, 0xf4f4f4, 0x0055bf] },
  { e: -60, n: 1880, shelter: [-9, 0], say: 'Last stop, the park picnic!', party: [0x4bb543, 0xf2cd37, 0xfe8a18] },
  { ...OVAL, say: 'Last stop, Adelaide Oval!', party: [TEAL, WHITE, BLACK] },
];

// The order of stops for one run: always heading towards the finish, always by the Oval.
function route(finish) {
  if (finish.n >= OVAL.n) {   // northwards
    const stops = [...some([240, 420, 660], 2).sort((a, b) => a - b), 960].map(stopOn);
    return { from: [0, 150], heading: 0, stops: [...stops, ...(finish.oval ? [] : [OVAL]), finish] };
  }
  const south = [660, 420, 240].filter((n) => n > finish.n + 60 && (finish.n !== 600 || n === 660));
  return { from: [-60, 1850], heading: Math.PI, stops: [OVAL, stopOn(960), ...some(south, 2).sort((a, b) => b - a).map(stopOn), finish] };
}

// The turning points between two places, so the arrow keeps to the road and the river bridge.
function via(a, b) {
  const out = [];
  const add = (e, n) => { const [le, ln] = out.at(-1) || [a.e, a.n]; if (Math.hypot(e - le, n - ln) > 25) out.push([e, n]); };
  if (Math.abs(a.e - spine(a.n)) > 1) add(spine(a.n), a.n);
  if ((a.n - 780) * (b.n - 780) < 0 || a.n === 780 || b.n === 780) {
    add(spine(a.n), 780);
    add(spine(b.n), 780);
  }
  if (Math.abs(b.e - spine(b.n)) > 1) add(spine(b.n), b.n);
  return out.filter(([e, n]) => Math.hypot(e - b.e, n - b.n) > 25).map(([e, n]) => { const [x, z] = toWorld(e, n); return { x, z }; });
}

export function startBus(ctx, s) {
  const { group, box, target, show, done, goal, speak, burst, jumpTo, claim, lit } = ctx;
  const finish = pick(FINISH), run = route(finish);
  const [sx, sz] = toWorld(...run.from);
  jumpTo({ x: sx, z: sz, heading: run.heading });

  // ---- people ----
  function body(g, shirt) {
    [-0.6, 0.6].forEach((x) => box(g, BLACK, x, 0, 0, 1, 2, 1));
    box(g, shirt, 0, 2, 0, 2.6, 2.4, 1.3);
    box(g, SKIN, 0, 4.6, 0, 1.6, 1.6, 1.6);
    [-0.35, 0.35].forEach((x) => box(g, BLACK, x, 5.5, 0.82, 0.25, 0.25, 0.1));
  }
  const LOOKS = {
    fan(g) {   // the black jumper with its white and teal bands, and a teal scarf
      body(g, BLACK);
      box(g, WHITE, 0, 3.1, 0, 2.7, 0.6, 1.4);
      box(g, TEAL, 0, 2.4, 0, 2.7, 0.6, 1.4);
      box(g, TEAL, 0, 4.2, 0, 2, 0.4, 1.5);
    },
    friend(g) { body(g, pick([0xc91a09, 0xfe8a18, 0x8a3fc0, 0x4bb543, 0xe4509a, 0x0055bf])); },
    balloon(g) {
      body(g, pick([0xfe8a18, 0x4bb543]));
      box(g, WHITE, 1.8, 3, 0, 0.15, 5, 0.15);
      box(g, pick([0xc91a09, 0xf2cd37, 0xe4509a]), 1.8, 8, 0, 2.2, 2.6, 2.2);
    },
    dog(g) {
      box(g, 0x8a5a30, 0, 1, 0, 2, 1.8, 3.4);
      box(g, 0x8a5a30, 0, 2.4, 2, 2.2, 2, 1.8);
      [-0.9, 0.9].forEach((x) => box(g, 0x4a2f1a, x, 3.8, 1.8, 0.6, 1.4, 0.8));
      box(g, BLACK, 0, 3, 3, 0.7, 0.5, 0.3);
      [-0.6, 0.6].forEach((x) => [-1.1, 1.1].forEach((z) => box(g, 0x4a2f1a, x, 0, z, 0.6, 1, 0.6)));
    },
    robot(g) {
      [-0.7, 0.7].forEach((x) => box(g, 0x4a4f57, x, 0, 0, 1, 1.6, 1.2));
      box(g, GREY, 0, 1.6, 0, 3, 3, 2);
      box(g, 0x00f2fe, 0, 2.6, 1.05, 1.4, 1, 0.2);
      box(g, GREY, 0, 4.6, 0, 2, 1.8, 1.6);
      [-0.5, 0.5].forEach((x) => box(g, 0xc91a09, x, 5.4, 0.85, 0.5, 0.5, 0.1));
    },
  };
  function person(x, z, kind) {
    const g = group(x, z, 0, 1.4);
    LOOKS[kind](g);
    return { g, kind };
  }

  // ---- bus stops: shelter, bench, a tall sign with a bus on it and a yellow bay on the road ----
  const oval = run.stops.findIndex((p) => p.oval);
  const stops = run.stops.map((p, i) => {
    const [x, z] = toWorld(p.e, p.n), [ox, oz] = p.shelter;
    const at = { x: x + ox, z: z + oz };
    const g = group(at.x + ox * 0.3, at.z + oz * 0.3, Math.atan2(-ox, -oz));
    [-6, 6].forEach((px) => box(g, GREY, px, 0, -1, 0.6, 9, 0.6));
    box(g, 0x0055bf, 0, 9, 0, 14, 0.9, 5);
    box(g, 0x9fd8ff, 0, 2.5, -1.3, 11, 5, 0.3);
    box(g, 0x8a5a30, 0, 1.4, -0.4, 9, 0.5, 1.4);
    box(g, GREY, 9, 0, 1.5, 0.7, 12, 0.7);
    box(g, 0xf2cd37, 9, 12, 1.5, 6, 5, 0.6);
    [-1, 1].forEach((face) => {   // the bus picture, both sides of the sign
      box(g, 0xc91a09, 9, 13.4, 1.5 + face * 0.4, 4.4, 2.4, 0.15);
      [-1.3, 0, 1.3].forEach((w) => box(g, WHITE, 9 + w, 14.6, 1.5 + face * 0.5, 0.9, 0.8, 0.1));
      [-1.3, 1.3].forEach((w) => box(g, BLACK, 9 + w, 12.8, 1.5 + face * 0.5, 1, 1, 0.1));
    });
    const bay = group(x, z, Math.atan2(-ox, -oz));
    [-12, -6, 0, 6, 12].forEach((px) => box(bay, 0xf2cd37, px, 0.1, 0, 3, 0.15, 0.8));
    // Who waits here. Fans get on before the Oval; nobody new at the finish.
    const last = i === run.stops.length - 1;
    const kinds = last || (p.oval && i === 0) ? [] : some(['friend', 'friend', 'balloon', 'dog', 'robot'], i < oval ? 1 : 2);
    if (i < oval) kinds.push('fan', 'fan');
    if (p.oval && i === 0) kinds.push('friend', 'dog');
    const waiting = kinds.map((kind, k) => {
      const spread = (k - (kinds.length - 1) / 2) * 4.2;
      return person(at.x + (oz ? spread : 0), at.z + (ox ? spread : 0), kind);
    });
    waiting.forEach((w) => { w.g.rotation.y = Math.atan2(-ox, -oz); });
    return { ...p, x, z, at, last, waiting };
  });

  const aboard = [];
  const roof = (kind) => {
    const p = person(0, 0, kind);
    p.g.scale.setScalar(0.9);
    aboard.push(p);
  };
  // Starting at the Oval end, the footy fans are already aboard.
  if (oval === 0) ['fan', 'fan', 'fan', 'fan'].forEach(roof);

  let next = 0, waited = 0, busy = 0, leaving = [], party = 0, legs = [], clock = 0, car = s;
  const stop = () => stops[next];
  function head(from) {
    legs = via(from, stop());
    target(legs[0] || stop());
    goal(stop().oval ? 'TO ADELAIDE OVAL' : stop().last ? 'TO THE LAST STOP' : 'TO THE BUS STOP');
    if (stop().say) speak(stop().say);
  }
  function open() {
    if (!waited || busy) return;
    busy = 0.001;
    lit(false);
    note(523, 0, 0.6, 'sawtooth', 0.06, 200);
    const here = stop();
    // The fans get off at the Oval; at the finish everybody does; now and then someone else does.
    const off = here.last ? [...aboard] : here.oval ? aboard.filter((p) => p.kind === 'fan')
      : aboard.length > 2 && Math.random() < 0.5 ? aboard.filter((p) => p.kind !== 'fan').slice(0, 1) : [];
    off.forEach((p) => aboard.splice(aboard.indexOf(p), 1));
    const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
    leaving = off.map((p, k) => {
      const across = k % 2 ? 13 : -13, along = (Math.floor(k / 2) - (off.length / 2 - 1) / 2) * 8 + 6;
      const to = here.last || here.oval ? { x: car.x + fx * along + fz * across, z: car.z + fz * along - fx * across } : here.at;
      p.g.scale.setScalar(1.6);
      p.g.rotation.y = car.heading + Math.PI;
      return { g: p.g, to };
    });
  }
  claim('action', 'DOORS', open);
  show(0, stops.length);
  head({ e: run.from[0], n: run.from[1] });

  return (dt, now) => {
    car = now;
    clock += dt;
    stops.forEach((p, i) => {
      if (i >= next) p.waiting.forEach((w, k) => { w.g.position.y = Math.abs(Math.sin(clock * 5 + k)) * 0.7; });
    });
    // Whoever is aboard sits on the roof of the front half, in two rows.
    const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
    aboard.forEach((p, k) => {
      p.g.visible = k < ROOF;
      const along = 13 - Math.floor(k / 2) * 4.6, across = k % 2 ? 2.4 : -2.4;
      p.g.position.set(car.x + fx * along + fz * across, car.y + 13.6 + Math.abs(Math.sin(clock * 7 + k)) * 0.5, car.z + fz * along - fx * across);
      p.g.rotation.y = car.heading;
    });

    if (party) {   // the finish: a party round the bus
      car.speed = 0;
      party += dt;
      leaving.forEach((p, i) => { p.g.position.y = Math.abs(Math.sin(clock * 6 + i)) * 2; });
      if (party > 3) done('bus', 'Everyone is there. Great driving!', 'GREAT DRIVING!');
      return;
    }
    const here = stop();
    if (busy) {   // doors open: off first, then on
      car.speed = 0;
      busy += dt;
      leaving.forEach((p, k) => {
        const u = Math.min(1, Math.max(0, (busy - k * OUT) / 0.9));
        p.g.visible = u > 0;
        p.g.position.set(car.x + (p.to.x - car.x) * u, u < 1 ? Math.sin(u * Math.PI) * 4 : Math.abs(Math.sin(clock * 6 + k)) * 1.5, car.z + (p.to.z - car.z) * u);
      });
      here.waiting.forEach((w) => {
        w.g.position.x += (car.x - w.g.position.x) * Math.min(1, dt * 3);
        w.g.position.z += (car.z - w.g.position.z) * Math.min(1, dt * 3);
        w.g.visible = busy < BOARD * 0.85;
      });
      if (busy < Math.max(BOARD, leaving.length * OUT + 1)) return;
      busy = waited = 0;
      here.waiting.forEach((w) => { w.g.visible = false; roof(w.kind); });
      note(880, 0, 0.15, 'triangle', 0.12);
      note(660, 0.18, 0.2, 'triangle', 0.12);
      show(++next, stops.length);
      if (here.last || here.oval) cheer(here.party || [TEAL, WHITE, BLACK]);
      if (here.last) {
        goal('HOORAY!');
        target(null);
        party = dt;
        return;
      }
      head(here);
      return;
    }
    if (waited) {   // pulled up: DOORS, or they open by themselves
      car.speed = 0;
      waited += dt;
      if (waited > WAIT) open();
      return;
    }
    if (legs.length) {
      if (Math.hypot(legs[0].x - car.x, legs[0].z - car.z) < 30) legs.shift();
      target(legs[0] || here);
    }
    if (Math.hypot(here.x - car.x, here.z - car.z) > 18 || car.y > 8) return;
    waited = dt;
    legs = [];
    car.speed = 0;
    target(null);
    lit(true);
    goal('OPEN THE DOORS');
  };

  function cheer(colours) {
    for (let k = 0; k < 2; k++) burst.shatter(Array.from({ length: 24 }, (_, i) => ({ x: car.x + Math.random() * 30 - 15, y: 12 + Math.random() * 12, z: car.z + Math.random() * 30 - 15, w: 1, h: 0.4, d: 1, color: colours[i % colours.length] })), 0, 0);
    [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.12, 0.16, 'triangle', 0.13));
  }
}
