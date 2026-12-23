import { note } from '../../fx/Sound.js';
import { toWorld } from '../AdelaideMap.js';

// BUS: drive the bendy bus up through Adelaide, picking people up at bus stops and letting others
// off, then finish beside Adelaide Oval where the footy fans pile out in black, white and teal.
// ctx comes from Missions.js.

// Where each stop is, in metres east and north of Victoria Square, which way its shelter stands
// back from the road (world x, z), who gets on ('fan' rides to the oval) and whether one gets off.
const STOPS = [
  { e: 0, n: 240, side: [9, 0], on: ['fan', 'other'] },
  { e: 0, n: 420, side: [-9, 0], on: ['fan', 'fan'], off: true },
  { e: 0, n: 660, side: [9, 0], on: ['fan', 'other'] },
  { e: -60, n: 960, side: [-9, 0], on: ['fan', 'fan', 'fan'], off: true },
];
const OVAL_GATE = [-185, 1620];
const TEAL = 0x008aab, BLACK = 0x1b1d22, WHITE = 0xf4f4f4, SKIN = 0xf2cd37;
const BOARD = 1.8, OUT = 0.35;

export function startBus(ctx, s) {
  const { group, box, target, show, done, goal, speak, burst, jumpTo } = ctx;
  const [sx, sz] = toWorld(0, 150);
  jumpTo({ x: sx, z: sz, heading: 0 });

  function person(x, z, kind, flag) {
    const g = group(x, z, 0, 1.3);
    const fan = kind === 'fan';
    [-0.6, 0.6].forEach((dx) => box(g, BLACK, dx, 0, 0, 1, 2, 1));
    box(g, fan ? BLACK : [0xc91a09, 0xfe8a18, 0x8a3fc0, 0x4bb543][Math.floor(Math.random() * 4)], 0, 2, 0, 2.6, 2.4, 1.3);
    if (fan) {   // the black jumper with its white and teal bands, and a teal scarf
      box(g, WHITE, 0, 3.1, 0, 2.7, 0.6, 1.4);
      box(g, TEAL, 0, 2.4, 0, 2.7, 0.6, 1.4);
      box(g, TEAL, 0, 4.2, 0, 2, 0.4, 1.5);
    }
    box(g, SKIN, 0, 4.6, 0, 1.6, 1.6, 1.6);
    [-0.35, 0.35].forEach((dx) => box(g, BLACK, dx, 5.5, 0.82, 0.25, 0.25, 0.1));
    if (flag) {
      box(g, WHITE, 1.8, 2, 0, 0.25, 7, 0.25);
      box(g, TEAL, 3.4, 7.8, 0, 3, 1.2, 0.3);
      box(g, WHITE, 3.4, 7.2, 0, 3, 0.6, 0.3);
      box(g, BLACK, 3.4, 6, 0, 3, 1.2, 0.3);
    }
    return g;
  }

  const stops = STOPS.map((stop) => {
    const [x, z] = toWorld(stop.e, stop.n), [ox, oz] = stop.side;
    const at = { x: x + ox, z: z + oz };
    const shelter = group(at.x + ox * 0.3, at.z + oz * 0.3, Math.atan2(-ox, -oz));
    [-5, 5].forEach((px) => box(shelter, 0x9aa0a6, px, 0, -1, 0.5, 8, 0.5));
    box(shelter, 0x0055bf, 0, 8, 0, 12, 0.7, 4);
    box(shelter, 0x8a5a30, 0, 1.4, -0.6, 8, 0.5, 1.4);
    box(shelter, 0x9aa0a6, 7.5, 0, 1, 0.5, 9, 0.5);
    box(shelter, 0xf2cd37, 7.5, 9, 1, 3, 3, 0.6);   // the bus stop sign
    box(shelter, BLACK, 7.5, 9.8, 1.35, 2, 1.2, 0.1);
    // Waiting in a line along the pavement.
    const waiting = stop.on.map((kind, i) => ({ kind, g: person(at.x, at.z + (i - 1) * 3.6, kind) }));
    waiting.forEach((p) => { p.g.rotation.y = Math.atan2(-ox, -oz); });
    return { ...stop, x, z, at, waiting };
  });
  const gate = (([x, z]) => ({ x, z }))(toWorld(...OVAL_GATE));

  let next = 0, fans = 0, other = false, busy = 0, leaver = null, party = null, clock = 0;
  const steps = stops.length + 1;
  const aboard = () => goal(`${fans + (other ? 1 : 0)} ON THE BUS`);
  show(0, steps);
  target(stops[0]);
  goal('GO TO THE BUS STOP');

  return (dt, car) => {
    clock += dt;
    stops.forEach((stop, i) => {
      if (i >= next) stop.waiting.forEach((p, k) => { p.g.position.y = Math.abs(Math.sin(clock * 5 + k)) * 0.7; });
    });

    if (party) {   // everyone off at the oval, one after another, then cheering
      car.speed = 0;
      party.t += dt;
      party.line.forEach((p, i) => {
        const u = Math.min(1, Math.max(0, (party.t - i * OUT) / 0.9));
        p.g.visible = u > 0;
        p.g.position.set(car.x + (p.x - car.x) * u, u < 1 ? Math.sin(u * Math.PI) * 3 : Math.abs(Math.sin(clock * 6 + i)) * 1.8, car.z + (p.z - car.z) * u);
      });
      if (party.t > party.line.length * OUT + 3) done('bus', 'Everyone is at the footy. Great driving!', 'GREAT DRIVING!');
      return;
    }

    const stop = stops[next];
    if (busy) {   // stopped with the doors open
      car.speed = 0;
      busy += dt;
      const u = Math.min(1, busy / BOARD);
      stop.waiting.forEach((p) => {
        p.g.position.x += (car.x - p.g.position.x) * Math.min(1, dt * 3);
        p.g.position.z += (car.z - p.g.position.z) * Math.min(1, dt * 3);
        p.g.position.y = Math.abs(Math.sin(busy * 12)) * 0.8;
        p.g.visible = u < 0.85;
      });
      if (leaver) leaver.position.set(car.x + (stop.at.x - car.x) * u, Math.sin(u * Math.PI) * 3, car.z + (stop.at.z - car.z) * u);
      if (busy < BOARD) return;
      busy = 0;
      stop.waiting.forEach((p) => { p.g.visible = false; });
      fans += stop.waiting.filter((p) => p.kind === 'fan').length;
      other = stop.waiting.some((p) => p.kind === 'other');
      note(880, 0, 0.15, 'triangle', 0.12);
      note(660, 0.18, 0.2, 'triangle', 0.12);
      show(++next, steps);
      aboard();
      if (next < stops.length) {
        target(stops[next]);
        speak(next === 1 ? 'Now the next stop.' : 'Off we go.');
      } else {
        target(gate);
        speak('Take everyone to Adelaide Oval.');
      }
      return;
    }

    if (stop) {
      if (Math.hypot(stop.x - car.x, stop.z - car.z) > 16 || car.y > 8) return;
      busy = dt;
      car.speed = 0;
      target(null);
      leaver = null;
      if (stop.off && other) {
        other = false;
        leaver = person(car.x, car.z, 'other');
      }
      note(523, 0, 0.6, 'sawtooth', 0.05, 200);   // doors
      return;
    }

    if (Math.hypot(gate.x - car.x, gate.z - car.z) > 26) return;
    target(null);
    show(steps, steps);
    goal('GO THE FANS!');
    const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
    party = {
      t: 0,
      line: Array.from({ length: fans }, (_, i) => {
        // Down both sides of the bus, where the camera can see them all.
        const side = i % 2 ? 13 : -13, along = (Math.floor(i / 2) - (fans / 2 - 1) / 2) * 8 + 6;
        const x = car.x + fx * along + fz * side, z = car.z + fz * along - fx * side;
        const g = person(x, z, 'fan', i % 3 !== 1);
        g.scale.setScalar(1.6);
        g.rotation.y = car.heading + Math.PI;
        g.visible = false;
        return { g, x, z };
      }),
    };
    for (let k = 0; k < 3; k++) burst.shatter(Array.from({ length: 24 }, (_, i) => ({ x: car.x + fx * 20 + Math.random() * 30 - 15, y: 10 + Math.random() * 14, z: car.z + fz * 20 + Math.random() * 30 - 15, w: 1, h: 0.4, d: 1, color: [TEAL, WHITE, BLACK][i % 3] })), 0, 0);
    [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.12, 0.16, 'triangle', 0.13));
  };
}
