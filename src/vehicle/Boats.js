// The fleet: brick boats and how they handle. All face +z, waterline at y = 0.
import { OCEAN, ISLANDS } from '../world/Ocean.js';

// Hull with a pointed bow. w wide, len long (bow included), h high.
function hull(kit, color, w, len, h = 3, trim = 'white') {
  const body = len * 0.76, mid = -len * 0.12;
  kit.box(color, 0, 0, mid, w, h, body);
  kit.brick(trim, 0, h, mid, w + 0.6, 0.8, body + 0.6);
  [[0.8, 0], [0.55, 1], [0.28, 2]].forEach(([part, i]) => {
    const z = mid + body / 2 + len * 0.04 + i * len * 0.075;
    kit.box(color, 0, 0, z, w * part, h, len * 0.08);
    kit.brick(trim, 0, h, z, w * part + 0.4, 0.8, len * 0.08);
  });
}
const windows = (kit, y, z, w, len) => [-1, 1].forEach((s) => {
  for (let t = -len / 2 + 2; t <= len / 2 - 2; t += 3.4) kit.box('glass', s * (w / 2 + 0.1), y, z + t, 0.3, 1.4, 2);
});
// A square sail on a mast, bellied in three slats.
function sail(kit, color, z, y, w, h) {
  kit.box('brown', 0, 3, z, 1.2, y + h - 1, 1.2);
  [0, 1, 2].forEach((i) => kit.box(color, 0, y + (i * h) / 3, z + (i === 1 ? 1.8 : 1.1), w - (i === 1 ? 0 : 1.6), h / 3, 0.6));
  kit.box('brown', 0, y + h, z + 1, w + 2, 0.7, 0.9);
}

const BUILD = {
  jetski(kit, c = 'lime') {
    hull(kit, c, 4.4, 11, 1.8, 'white');
    kit.brick('black', 0, 2.6, -2.5, 2, 1.2, 4);
    kit.box('dark', 0, 2.6, 1.6, 2.4, 2.4, 1.2);
    kit.box('black', 0, 5, 1.6, 4.6, 0.5, 0.5);
  },
  speedboat(kit, c = 'red') {
    hull(kit, c, 8, 22, 2.4);
    kit.box('white', 0, 3.2, 4, 3, 0.4, 9);
    kit.box('glass', 0, 3.2, 1, 6.4, 2.2, 0.6, -0.5);
    kit.brick('black', 0, 3.2, -5, 6, 1.2, 3);
    [-2.2, 2.2].forEach((x) => { kit.box('dark', x, 0.6, -11.6, 2.2, 4.6, 2); kit.cyl('grey', x, 5.4, -11.6, 0.9, 0.8); });
  },
  // Venice's black boat: long, low and curled up at both ends, with a striped pole.
  gondola(kit, c = 'black') {
    hull(kit, c, 4.6, 24, 1.8, 'dark');
    [-1, 1].forEach((s) => [0, 1, 2].forEach((i) => kit.box(c, 0, 1.6 + i * 1.3, s * (11.5 + i * 0.9), 1.4 - i * 0.3, 1.5, 1.6)));
    kit.box('yellow', 0, 4.4, 13.8, 0.5, 2, 1.6);
    kit.box('red', 0, 2, 1, 3.4, 1, 3);
    for (let i = 0; i < 6; i++) kit.box(i % 2 ? 'white' : 'red', 3.6, 1 + i * 1.3, -6, 0.6, 1.3, 0.6);
  },
  sailboat(kit, c = 'blue') {
    hull(kit, c, 9, 24, 2.6);
    sail(kit, 'white', 0, 9, 14, 18);
    kit.box('red', 3, 29, 1, 6, 2.6, 0.4);
    kit.brick('tan', 0, 3.4, -7, 5, 1.6, 5);
  },
  yacht(kit, c = 'white') {
    hull(kit, c, 11, 36, 3.6, 'blue');
    kit.brick('white', 0, 4.4, -4, 8.6, 4, 18);
    windows(kit, 5.8, -4, 8.6, 18);
    kit.brick('white', 0, 8.4, -6, 6.6, 3, 10);
    windows(kit, 9.2, -6, 6.6, 10);
    kit.box('blue', 0, 11.4, -7, 7.4, 0.8, 7);
    kit.box('grey', 0, 12.2, -8, 0.8, 5, 0.8);
    kit.cyl('white', 0, 17.6, -8, 1.6, 1);
  },
  tug(kit, c = 'red') {
    hull(kit, c, 12, 24, 4, 'black');
    kit.brick('white', 0, 4.8, 1, 8, 5, 9);
    windows(kit, 6.8, 1, 8, 9);
    kit.brick('yellow', 0, 9.8, 1, 9, 1, 10);
    kit.cyl('black', 0, 9, -6, 2.2, 8);
    kit.cyl('red', 0, 11.5, -6, 2.4, 1.4);
    for (let z = -8; z <= 6; z += 4.6) [-6.4, 6.4].forEach((x) => kit.cyl('black', x, 2.4, z, 1.8, 1, 'x'));
  },
  fishing(kit, c = 'green') {
    hull(kit, c, 10, 26, 3.4, 'yellow');
    kit.brick('white', 0, 4.2, 4, 6.4, 5, 6);
    windows(kit, 6, 4, 6.4, 6);
    kit.brick('red', 0, 9.2, 4, 7.4, 1, 7);
    kit.box('brown', 0, 4.2, -5, 1, 13, 1);
    kit.box('brown', 0, 15, -9, 0.8, 0.8, 9);
    kit.box('dark', 0, 5, -13.2, 0.3, 10.4, 0.3);
    [[-2.6, -8], [2.4, -7]].forEach(([x, z]) => kit.brick('orange', x, 4.2, z, 3, 2, 3));
  },
  fireboat(kit, c = 'red') {
    hull(kit, c, 11, 32, 3.6);
    kit.brick('red', 0, 4.4, 0, 8, 4.4, 10);
    windows(kit, 6, 0, 8, 10);
    kit.brick('white', 0, 8.8, 0, 8.6, 1, 11);
    [[0, 10], [0, -10]].forEach(([x, z]) => {
      kit.cyl('grey', x, 6, z, 1.4, 3.6);
      kit.cyl('yellow', x, 8.6, z + 2, 0.8, 5, 'z');
    });
    kit.box('lamp', 0, 10, 0, 3, 1.4, 1.6);
  },
  pirate(kit, c = 'brown') {
    hull(kit, c, 14, 46, 5.6, 'dark');
    kit.brick(c, 0, 6.4, -18, 13, 4.6, 9);    // captain's cabin at the back
    windows(kit, 8, -18, 13, 9);
    kit.box('brown', 0, 6, 24, 1, 1, 11, -0.35);   // bowsprit
    sail(kit, 'black', 9, 11, 13, 13);
    sail(kit, 'black', -6, 11, 15, 16);
    kit.box('black', 3.6, 29.4, -5, 7, 5, 0.4);      // the flag, with a white skull
    kit.box('white', 3.6, 31.2, -4.6, 2.4, 2.4, 0.3);
    kit.box('white', 3.6, 30, -4.6, 4.6, 0.6, 0.3);
    for (let z = -10; z <= 10; z += 6.6) [-7, 7].forEach((x) => kit.cyl('black', x, 3.6, z, 1.1, 3, 'x'));
  },
  battleship(kit, c = 'grey') {
    hull(kit, c, 15, 62, 5, 'dark');
    kit.brick('grey', 0, 5.8, -6, 10, 5, 18);
    kit.brick('grey', 0, 10.8, -4, 6, 6, 8);
    windows(kit, 14, -4, 6, 8);
    kit.box('dark', 0, 16.8, -5, 0.8, 9, 0.8);
    kit.box('red', 2.4, 23, -5, 4, 2.4, 0.3);
    [-14, -20].forEach((z) => { kit.cyl('dark', 0, 10, z + 2, 1.8, 6); });
    [[16, 1], [-24, -1]].forEach(([z, way]) => {      // gun turrets fore and aft
      kit.cyl('dark', 0, 7.4, z, 4.6, 3.2);
      [-2.6, 0, 2.6].forEach((x) => kit.cyl('black', x, 7.8, z + way * 6.5, 0.8, 8, 'z'));
    });
  },
  cargoship(kit, c = 'blue') {
    hull(kit, c, 18, 68, 6, 'red');
    const colors = ['red', 'yellow', 'green', 'orange', 'white', 'purple'];
    let i = 0;
    for (let z = -8; z <= 16; z += 8)
      for (const x of [-5.4, 0, 5.4])
        for (let y = 0; y <= ((i % 3) ? 1 : 0); y++, i++) kit.brick(colors[(i * 5 + y) % 6], x, 6.8 + y * 4.2, z, 5, 4, 7.4);
    kit.brick('white', 0, 6.8, -23, 12, 11, 9);
    windows(kit, 15, -23, 12, 9);
    kit.brick('white', 0, 17.8, -22, 16, 1.2, 6);
    kit.cyl('black', 0, 22, -25, 2, 7);
    kit.cyl('red', 0, 23.5, -25, 2.2, 1.6);
  },
  cruise(kit, c = 'white') {
    hull(kit, c, 18, 76, 7, 'blue');
    [[15, 52, -6], [13.4, 44, -8], [11.8, 34, -9]].forEach(([w, len, z], i) => {
      kit.brick('white', 0, 7.8 + i * 4.6, z, w, 4, len);
      windows(kit, 9.2 + i * 4.6, z, w, len);
    });
    [-18, -8].forEach((z) => { kit.cyl('red', 0, 25, z, 2.6, 7); kit.cyl('black', 0, 29, z, 2.8, 1.4); });
    kit.box('glass', 0, 21.6, 4, 9, 2.4, 4);
    kit.cyl('glass', 0, 8.6, -34, 4, 0.8);   // the swimming pool
    [-1, 1].forEach((s) => { for (let z = -24; z <= 12; z += 9) kit.box('orange', s * 8.4, 9, z, 2, 1.8, 5); });
  },
};

// speed, acceleration and turning (heavy ships are slower to do everything), collision radius,
// and how far back the camera sits compared with a car.
const boat = (speed, accel, turn, radius, view) => ({ speed, accel, turn, radius, view });
export const BOATS = {
  gondola: boat(24, 18, 2, 5, 0.9),
  sailboat: boat(30, 16, 1.7, 8, 1),
  speedboat: boat(48, 34, 2.1, 7, 1),
  jetski: boat(42, 40, 2.8, 4, 0.7),
  yacht: boat(34, 18, 1.6, 10, 1.15),
  tug: boat(24, 16, 1.6, 9, 1),
  fishing: boat(26, 16, 1.7, 9, 1),
  fireboat: boat(32, 22, 1.8, 10, 1.1),
  pirate: boat(28, 14, 1.3, 14, 1.55),
  cargoship: boat(22, 9, 1.1, 20, 1.85),
  battleship: boat(30, 14, 1.3, 18, 1.55),
  cruise: boat(24, 9, 1.05, 21, 2),
  submarine: boat(30, 22, 2, 7, 0.9),
};
// Choosing it dives under the sea (world/Dive.js); up top it sails like a small boat.
BUILD.submarine = (kit, color = 'yellow') => {
  kit.brick(color, 0, 0, 0, 6, 3, 14);
  kit.box(color, 0, 0.6, 8, 4, 2, 2);
  kit.brick(color, 0, 3, -1, 3.4, 3, 4);
  kit.box('dark', 0, 6.4, -1, 0.8, 2.6, 0.8);
  kit.box('red', 0, 0.3, -7.6, 4.4, 2.4, 0.8);
  [-3.1, 3.1].forEach((x) => [-3, 0.5, 4].forEach((z) => kit.box('blue', x, 1, z, 0.3, 1.4, 1.4)));
};
export const BOAT_MODELS = BUILD;

import { keepCanal } from '../world/Canals.js';
// One step of sailing. Same buttons as a car; heavy ships still turn when barely moving.
export function sailBoat(state, dt, input) {
  const b = BOATS[state.type];
  const boosting = input.go && input.boost, pushed = state.ringTimer > 0;
  const cap = b.speed * (boosting || pushed ? 1.5 : 1);
  if (input.go) state.speed = Math.min(cap, state.speed + b.accel * (boosting ? 2 : 1) * dt);
  else if (input.back) state.speed = Math.max(-b.speed * 0.4, state.speed - b.accel * dt);
  else state.speed -= state.speed * Math.min(1, dt * 0.6);
  if (state.speed > cap) state.speed = Math.max(cap, state.speed - b.accel * 2 * dt);
  state.ringTimer = Math.max(0, state.ringTimer - dt);
  const turn = input.turn || 0;
  const way = state.speed < -1 ? -1 : 1;
  state.heading += turn * (input.steer || 1) * b.turn * way * Math.min(1, 0.35 + Math.abs(state.speed) / 24) * dt;
  state.bank = (state.bank || 0) + (turn * Math.min(1, Math.abs(state.speed) / 30) * (b.turn > 1.5 ? 0.14 : 0.04) - (state.bank || 0)) * Math.min(1, dt * 4);
  state.x += Math.sin(state.heading) * state.speed * dt;
  state.z += Math.cos(state.heading) * state.speed * dt;

  // Islands: bump off and slide round.
  state.crashed = 0;
  for (const i of ISLANDS) {
    const dx = state.x - i.x, dz = state.z - i.z, d = Math.hypot(dx, dz), min = i.r + b.radius;
    if (d >= min) continue;
    state.x = i.x + (dx / (d || 1)) * min;
    state.z = i.z + (dz / (d || 1)) * min;
    state.speed *= 1 - Math.min(1, dt * 3);
  }
  if (keepCanal(state, dt)) return;
  // At the buoys the sea turns the boat for home, so nobody gets lost or stuck.
  const ox = state.x - OCEAN.x, oz = state.z - OCEAN.z, out = Math.hypot(ox, oz);
  if (out > OCEAN.radius - b.radius) {
    state.x = OCEAN.x + (ox / out) * (OCEAN.radius - b.radius);
    state.z = OCEAN.z + (oz / out) * (OCEAN.radius - b.radius);
    const home = Math.atan2(-ox, -oz), off = Math.atan2(Math.sin(home - state.heading), Math.cos(home - state.heading));
    state.heading += off * Math.min(1, dt * 2.5);
  }
}

// Where each captain stands: [height, forward, size].
export const BOAT_SEATS = {
  gondola: [2.6, -6, 0.75], jetski: [2.6, -1.5, 0.75], speedboat: [1.6, -2.5, 0.75], sailboat: [3, -7, 0.75], yacht: [11.4, -3, 0.75], tug: [8.5, -10, 0.75],
  fishing: [3.6, -2, 0.75], fireboat: [8.6, -4, 0.75], pirate: [10.2, -18, 0.75], cargoship: [18, -20, 0.75], battleship: [17, -1, 0.75], cruise: [20, 4, 0.75],
};
