// Australian long haul trucks: semis, B-doubles and road trains, all from one table. A truck is a
// cab and a string of trailers. Each trailer is its own group hinged to the one in front, and
// Vehicle.js swings them round corners (userData.len: hinge to back axles). No logos or words.
// +z forward, road at y 0.
import * as THREE from 'three';
import { createKit, withRolling } from '../gfx/Kit.js';
import { HAULERS } from './HaulerList.js';

const wheels = (kit, zs) => zs.forEach((z) => [-4.4, 4.4].forEach((x) => kit.wheel(x, 2.4, z, 2.4, 2)));

// Bumper, bull bar and headlights across the front at z.
function front(kit, z) {
  kit.box('grey', 0, 1.6, z, 10, 1.4, 1);
  for (const x of [-4.4, -1.6, 1.6, 4.4]) kit.box('grey', x, 3, z + 0.3, 0.5, 4, 0.5);
  [4.4, 6.8].forEach((y) => kit.box('grey', 0, y, z + 0.3, 9.4, 0.5, 0.5));
  [-3, 3].forEach((x) => kit.box('lamp', x, 3.4, z - 0.45, 1.6, 1, 0.4));
}

// What every prime mover has: chassis, three axles, turntable, fuel tanks.
function mover(kit) {
  kit.box('dark', 0, 2, 0.5, 6, 1.4, 20);
  wheels(kit, [-7.6, -2.6, 9]);
  kit.cyl('dark', 0, 4.4, -5, 2.6, 0.6);
  [-3.9, 3.9].forEach((x) => kit.cyl('grey', x, 2.6, 3, 1.3, 4.4, 'z'));
}

// The long-nosed outback cab: bonnet, sleeper, twin chrome stacks, air horns.
function bonneted(kit, color) {
  mover(kit);
  kit.box(color, 0, 3.4, 9, 6.4, 3.6, 5.4);
  kit.box('grey', 0, 3.6, 11.8, 4.6, 3.2, 0.3);
  [-4.2, 4.2].forEach((x) => kit.box(color, x, 4.8, 9, 2, 0.8, 5));   // mudguards
  kit.box(color, 0, 3.4, 4.2, 9.2, 3.8, 4.2);
  kit.box('glass', 0, 7.2, 4.4, 8.6, 2.8, 3.6);
  [-4.3, 4.3].forEach((x) => [2.5, 6.1].forEach((z) => kit.box(color, x, 7.2, z, 0.6, 2.8, 0.6)));
  kit.brick(color, 0, 10, 4.2, 9.2, 1, 4.4);
  kit.box(color, 0, 3.4, 0.3, 9.2, 9, 3.6);   // sleeper
  kit.box('black', 0, 10, 6.6, 9.2, 0.5, 1.2);   // sun visor
  [-1.6, 1.6].forEach((x) => kit.cyl('grey', x, 11.6, 4.6, 0.35, 2.6, 'z'));
  [-4.9, 4.9].forEach((x) => kit.cyl('grey', x, 9.6, -1.4, 0.55, 9));
  for (const x of [-3, 0, 3]) kit.box('orange', x, 11.4, 2.4, 0.8, 0.4, 0.8);
  front(kit, 12.4);
}

// The flat-faced cab-over, with a tall wind deflector.
function cabover(kit, color) {
  mover(kit);
  kit.box(color, 0, 3.4, 7.4, 9.4, 4, 7);
  kit.box('glass', 0, 7.4, 7.6, 8.8, 3.4, 6.4);
  [-4.4, 4.4].forEach((x) => [4.3, 10.6].forEach((z) => kit.box(color, x, 7.4, z, 0.7, 3.4, 0.7)));
  kit.brick(color, 0, 10.8, 7.4, 9.4, 1, 7);
  kit.box(color, 0, 11.8, 5.4, 9, 1.6, 2.8);
  kit.box('grey', 0, 4.6, 10.95, 5.6, 2, 0.3);
  [-5.2, 5.2].forEach((x) => kit.box('black', x, 7.6, 10.4, 0.5, 2.2, 0.8));
  front(kit, 11.4);
}

// The big show truck: tall chrome grille, black stacks and breathers, a deep sleeper, side steps
// and white pinstripes. bar: the bull bar's colour.
function big(kit, color, bar = 'grey') {
  mover(kit);
  kit.box(color, 0, 3.4, 9.4, 6, 4.4, 5.8);
  kit.box('grey', 0, 3.2, 12.45, 4.8, 4.8, 0.3);
  for (let x = -1.8; x <= 1.8; x += 0.9) kit.box('dark', x, 3.5, 12.65, 0.25, 4.2, 0.15);
  [-4.1, 4.1].forEach((x) => {
    kit.box(color, x, 4.8, 9.2, 2.2, 1, 5.4);
    kit.box('white', x * 1.29, 5.2, 9.2, 0.15, 0.3, 5.4);
    kit.cyl('black', x * 0.9, 8.4, 7.2, 0.7, 4);          // air cleaner
    kit.box('black', x * 0.9, 10.4, 7.6, 1.8, 0.8, 1.8);  // and its scoop
    kit.box('grey', x * 1.16, 2, 3.2, 0.8, 0.5, 6);       // step
  });
  kit.box(color, 0, 3.4, 4.6, 9.2, 4.2, 4);
  kit.box('glass', 0, 7.6, 4.8, 8.6, 3, 3.4);
  [-4.3, 4.3].forEach((x) => [3, 6.4].forEach((z) => kit.box(color, x, 7.6, z, 0.6, 3, 0.6)));
  kit.brick(color, 0, 10.6, 4.6, 9.2, 1, 4.2);
  kit.box(color, 0, 3.4, 0, 9.4, 10, 5);   // sleeper
  kit.brick(color, 0, 13.4, 0, 9.4, 0.8, 5);
  [6.6, 5.6].forEach((y) => kit.box('white', 0, y, 0, 9.6, 0.4, 5.1));
  kit.box('grey', 0, 10.6, 6.9, 9.4, 0.5, 1.2);   // chrome visor
  [-5.2, 5.2].forEach((x) => { kit.cyl('black', x, 11, -2.9, 0.7, 12); kit.cyl('grey', x, 6.4, -2.9, 0.9, 4); });
  for (const x of [-3.6, -1.8, 0, 1.8, 3.6]) kit.box('orange', x, 11.6, 6, 0.6, 0.4, 0.6);
  front(kit, 13);
  kit.box(bar, 0, 1.6, 13.3, 10.2, 2.2, 0.8);
  for (const x of [-4.9, -2.4, 2.4, 4.9]) kit.box(bar, x, 3.6, 13.5, 0.55, 4.4, 0.55);
  [5.4, 7.6].forEach((y) => kit.box(bar, 0, y, 13.5, 10.2, 0.55, 0.55));
}
const tough = (kit, color) => big(kit, color, 'black');

// The tall cab-over: sleeper roof above the windscreen, big grille, rows of marker lights.
function highrise(kit, color) {
  mover(kit);
  kit.box(color, 0, 3.4, 7.4, 9.6, 4.6, 7);
  kit.box('glass', 0, 8, 7.6, 9, 3.2, 6.4);
  [-4.5, 4.5].forEach((x) => [4.3, 10.6].forEach((z) => kit.box(color, x, 8, z, 0.7, 3.2, 0.7)));
  kit.box(color, 0, 11.2, 7.2, 9.6, 2.6, 6.6);
  kit.brick(color, 0, 13.8, 6.6, 9, 0.8, 5);
  kit.box(color, 0, 3.4, 2.4, 9.6, 11, 3);
  kit.box('grey', 0, 11.2, 10.7, 9.6, 0.5, 1);   // visor
  kit.box('grey', 0, 2.8, 10.95, 5.4, 5, 0.3);
  for (let x = -2; x <= 2; x += 1) kit.box('dark', x, 3.1, 11.15, 0.3, 4.4, 0.15);
  [-4.9, 4.9].forEach((x) => { kit.box('white', x * 0.99, 6.4, 6, 0.15, 0.4, 9); kit.cyl('grey', x * 0.9, 9, 0.2, 0.6, 11); });
  [-5.3, 5.3].forEach((x) => kit.box('black', x, 8, 10.6, 0.5, 2.4, 0.8));
  for (const x of [-4, -2, 0, 2, 4]) kit.box('orange', x, 13.8, 10.1, 0.7, 0.5, 0.7);
  front(kit, 11.6);
}

// Trailers. Each draws behind its hinge at z 0 and returns its length to the back axles.
// ahead: it follows another trailer, so it brings its own front wheels (a dolly).
function deck(kit, len, ahead, last) {
  kit.box('dark', 0, 4, -len / 2 - 0.5, 6, 1, len + 5);
  wheels(kit, [-len, -len + 5]);
  if (ahead) { wheels(kit, [-1.5]); kit.box('grey', 0, 3, 1.5, 1, 0.8, 5); }
  [-4.4, 4.4].forEach((x) => kit.box('black', x, 1.6, -len - 2.9, 2.2, 2.6, 0.3));   // mud flaps
  if (!last) kit.cyl('dark', 0, 5.2, -len - 1.6, 2, 0.4);
  else [-3.4, 3.4].forEach((x) => kit.box('red', x, 4, -len - 3.1, 1.6, 0.9, 0.3));
  return { z0: 2, z1: -len - 3, mid: (-len - 1) / 2, d: len + 5 };
}

const LOADS = {
  freight(kit, color, b) {
    kit.box('white', 0, 5, b.mid, 9.6, 9, b.d);
    kit.box(color, 0, 7, b.mid, 9.7, 2, b.d + 0.1);
    kit.studs('white', 0, 14, b.mid, 8, b.d - 2);
  },
  fridge(kit, color, b) {
    LOADS.freight(kit, color, b);
    kit.box('grey', 0, 9.4, b.z0 + 0.9, 7, 4, 1.4);
    kit.box('black', 0, 10, b.z0 + 1.65, 5, 2.6, 0.2);
  },
  curtain(kit, color, b) {
    kit.box(color, 0, 5, b.mid, 9.4, 8.4, b.d);
    for (let z = b.z0 - 1; z > b.z1; z -= 3) [-4.75, 4.75].forEach((x) => kit.box('grey', x, 5, z, 0.2, 8.4, 0.35));
    kit.brick('grey', 0, 13.4, b.mid, 9.6, 0.6, b.d);
  },
  cattle(kit, color, b) {
    for (let z = b.z0 - 4; z > b.z1 + 2; z -= 5.4) {   // the herd, two high
      [5.4, 10].forEach((y, i) => {
        const hide = (Math.round(z) + i) % 2 ? 'brown' : 'white';
        kit.box(hide, 0, y, z, 5, 2.4, 3.6);
        kit.box(hide, 2.6, y + 1.4, z + 1, 1.8, 1.8, 1.8);
      });
    }
    [5.2, 7, 8.8, 9.8, 11.6, 13.4].forEach((y) => [-4.6, 4.6].forEach((x) => kit.box('grey', x, y, b.mid, 0.3, 0.6, b.d)));
    for (let z = b.z0 - 0.3; z > b.z1 - 0.5; z -= (b.d - 0.6) / 5) [-4.6, 4.6].forEach((x) => kit.box(color, x, 5, z, 0.5, 9.4, 0.5));
    kit.box(color, 0, 5, b.z0 - 0.3, 9.4, 9.4, 0.5);
    kit.box(color, 0, 14.4, b.mid, 9.6, 0.5, b.d);
  },
  fuel(kit, color, b) {
    kit.cyl('white', 0, 9, b.mid, 4.2, b.d - 1, 'z');
    [0.15, 0.5, 0.85].forEach((k) => kit.cyl(color, 0, 9, b.z0 - b.d * k, 4.35, 1.2, 'z'));
    [0.3, 0.7].forEach((k) => kit.cyl('grey', 0, 13.4, b.z0 - b.d * k, 1, 0.8));
  },
  tipper(kit, color, b, load) {
    kit.box(color, 0, 5, b.mid, 9.2, 0.8, b.d);
    [-4.4, 4.4].forEach((x) => kit.box(color, x, 5.8, b.mid, 0.8, 4.4, b.d));
    [b.z0 - 0.4, b.z1 + 0.4].forEach((z) => kit.box(color, 0, 5.8, z, 9.2, 4.4, 0.8));
    for (let z = b.z0 - 3; z > b.z1 + 2; z -= 3) {   // a row of heaps
      kit.brick(load[0], 0, 8.6, z, 7.8, 2, 3);
      kit.brick(load[1], 0, 10.6, z, 4, 1.4, 2);
    }
  },
  ore(kit, color, b) { LOADS.tipper(kit, color, b, ['rust', 'brown']); },
  grain(kit, color, b) { LOADS.tipper(kit, color, b, ['yellow', 'tan']); },
  logs(kit, color, b) {
    [b.z0 - 1.5, b.z1 + 1.5].forEach((z) => {
      kit.box(color, 0, 5, z, 10, 0.8, 1.2);
      [-4.8, 4.8].forEach((x) => kit.box(color, x, 5.8, z, 0.6, 7, 0.8));
    });
    [[-3, 7], [0, 7], [3, 7], [-1.5, 9.6], [1.5, 9.6], [0, 12.2]].forEach(([x, y]) => {
      kit.cyl('brown', x, y, b.mid, 1.4, b.d - 1, 'z');
      kit.cyl('tan', x, y, b.mid, 1, b.d - 0.8, 'z');
    });
  },
  cars(kit, color, b) {
    [-4.6, 4.6].forEach((x) => [b.z0 - 0.5, b.mid, b.z1 + 0.5].forEach((z) => kit.box(color, x, 5, z, 0.5, 9, 0.6)));
    [-4.2, 4.2].forEach((x) => kit.box(color, x, 10.4, b.mid, 1.4, 0.5, b.d));
    const paints = ['red', 'blue', 'yellow', 'lime', 'white', 'orange'];
    let n = 0;
    [5, 10.9].forEach((y) => [b.z0 - b.d * 0.27, b.z0 - b.d * 0.75].forEach((z) => {
      const paint = paints[n++ % paints.length];
      kit.box(paint, 0, y + 0.7, z, 6.6, 1.6, 11);
      kit.box('glass', 0, y + 2.3, z - 0.6, 6, 1.5, 5.4);
      kit.box(paint, 0, y + 3.8, z - 0.6, 6, 0.4, 5.4);
      [-3.2, 3.2].forEach((x) => [-3.6, 3.6].forEach((dz) => kit.cyl('black', x, y + 1.2, z + dz, 1.2, 1, 'x')));
    }));
  },
  lowloader(kit, color, b) {   // a low deck carrying a yellow digger, with warning flags
    kit.box(color, 0, 4, b.mid - 1, 10, 1.4, b.d - 8);
    kit.box(color, 0, 4, b.z0 - 2, 6, 3, 4);
    const z = b.mid - 2;
    [-3.2, 3.2].forEach((x) => kit.box('black', x, 5.4, z, 2.4, 2.4, 13));
    kit.brick('yellow', 0, 7.8, z - 1.5, 8, 3, 8);
    kit.box('glass', -2, 10.8, z + 1, 3.4, 3, 3.6);
    kit.box('yellow', -2, 13.8, z + 1, 3.6, 0.5, 3.8);
    kit.box('yellow', 2, 11.4, z + 4, 1.4, 1.4, 9, -0.4);
    kit.box('yellow', 2, 9.4, z + 9, 1.2, 5, 1.2);
    kit.box('dark', 2, 8, z + 9.6, 3.4, 2, 2.4);
    [b.z0 - 3, b.z1 + 0.5].forEach((fz) => [-4.9, 4.9].forEach((x) => { kit.box('grey', x, 5.4, fz, 0.2, 3, 0.2); kit.box('orange', x, 7.4, fz - 0.6, 0.2, 1.2, 1.4); }));
  },
};

Object.assign(LOADS, {
  containers(kit, _, b) {   // two shipping boxes, mixed colours
    const paints = ['rust', 'blue', 'red', 'green', 'grey', 'orange'];
    const d = (b.d - 1) / 2;
    [0, 1].forEach((i) => {
      const z = b.z0 - d / 2 - i * (d + 1), hue = paints[(b.i * 2 + i) % paints.length];
      kit.box(hue, 0, 5, z, 9.2, 8.4, d);
      for (let at = z - d / 2 + 1; at < z + d / 2; at += 2) [-4.7, 4.7].forEach((x) => kit.box(hue, x, 5.4, at, 0.3, 7.6, 0.7));
      kit.box('dark', 0, 13.4, z, 9.4, 0.3, d);
    });
  },
  tarp(kit, color, b) {   // a load under a tied-down tarp
    kit.box('tan', 0, 5, b.mid, 9.4, 0.6, b.d);
    kit.box(color, 0, 5.6, b.mid, 9, 4.6, b.d - 2);
    kit.brick(color, 0, 10.2, b.mid, 6, 1.6, b.d - 6);
    for (let z = b.z0 - 3; z > b.z1 + 2; z -= 5) [-4.65, 4.65].forEach((x) => kit.box('yellow', x, 5.6, z, 0.2, 4.8, 0.5));
  },
  mover(kit, color, b) {   // the tall white van with a swoop of colour
    kit.box('white', 0, 5, b.mid, 9.6, 10.4, b.d);
    for (let i = 0; i < 8; i++) [-4.85, 4.85].forEach((x) => kit.box(color, x, 6 + i, b.z1 + b.d * (0.2 + i * 0.09), 0.15, 1.02, 6));
    kit.brick('grey', 0, 15.4, b.mid, 9.6, 0.5, b.d);
  },
  milk(kit, color, b) {
    kit.cyl('grey', 0, 9, b.mid, 4.2, b.d - 1, 'z');
    [b.z0 - 0.8, b.mid, b.z1 + 0.8].forEach((z) => kit.cyl(color, 0, 9, z, 4.4, 0.9, 'z'));
    [0.3, 0.7].forEach((k) => kit.cyl('white', 0, 13.4, b.z0 - b.d * k, 1.2, 0.8));
  },
  hay(kit, color, b) {
    kit.box(color, 0, 5, b.z0 - 0.4, 9.6, 8, 0.6);
    for (let z = b.z0 - 3; z > b.z1 + 2; z -= 4.2) {
      [-2.4, 2.4].forEach((x) => { kit.box('yellow', x, 5, z, 4.6, 3.6, 4); kit.box('tan', x, 8.6, z, 4.6, 3.6, 4); });
      kit.box('brown', 0, 12.2, z, 9.5, 0.15, 0.4);
    }
  },
  house(kit, color, b) {   // a whole house on the move
    const d = b.d - 10, z = b.mid - 2;
    kit.box('dark', 0, 4, z, 12, 1, d + 2);
    kit.box('white', 0, 5, z, 11.6, 7, d);
    for (const x of [-5.85, 5.85]) for (let i = -1; i <= 1; i++) kit.box('glass', x, 7.4, z + i * d * 0.3, 0.2, 3, 4);
    kit.box('brown', 0, 5, z - d / 2 - 0.1, 3, 5, 0.2);
    [[13, 12], [10, 13.4], [7, 14.8], [4, 16.2]].forEach(([w, y]) => kit.box('red', 0, y, z, w, 1.4, d + 1));
    [-5.6, 5.6].forEach((x) => kit.box('orange', x, 5, b.z1 + 0.4, 0.3, 3, 1.6));
  },
  boat(kit, color, b) {
    [b.z0 - 6, b.z1 + 5].forEach((z) => kit.box('grey', 0, 5, z, 7, 2, 2));
    kit.box(color, 0, 7, b.mid, 7, 1.6, b.d - 8);
    kit.box('white', 0, 8.6, b.mid, 10, 3, b.d - 6);
    kit.box('white', 0, 8.6, b.z0 - 2, 6, 3, 4);
    kit.box(color, 0, 10, b.mid, 10.2, 0.6, b.d - 6);
    kit.box('white', 0, 11.6, b.mid - 3, 7, 3, 10);
    kit.box('glass', 0, 12.4, b.mid - 3, 7.2, 1.4, 8);
    kit.box('grey', 0, 14.6, b.mid - 5, 0.5, 4, 0.5);
  },
});

const CABS = { bonneted, cabover, big, tough, highrise };
function model({ cab, color: stock, trailers }) {
  return (kit, color = stock, group) => {
    CABS[cab](kit, color);
    let parent = group, z = -5;
    trailers.forEach(([load, len, paint = color], i) => {
      const back = new THREE.Group();
      back.position.z = z;
      back.userData.len = len;
      // Only the first trailers' wheels turn: on a long train the rest would cost too many draws.
      const build = () => {
        const own = createKit({ layered: true });
        LOADS[load](own, paint, { ...deck(own, len, i > 0, i === trailers.length - 1), i });
        own.build(back);
      };
      if (i < 3) build();
      else withRolling(false, build);
      parent.add(back);
      parent = back;
      z = -len - 1.6;
    });
  };
}
export const HAULER_MODELS = Object.fromEntries(Object.entries(HAULERS).map(([type, spec]) => [type, model(spec)]));

// Swings every trailer after the one in front. heading: the cab's; speed and scale in world units.
export function trail(group, heading, speed, scale, dt) {
  let lead = heading;
  for (let part = group; (part = part.children.find((o) => o.userData.len));) {
    const u = part.userData;
    let bend = lead - (u.heading ?? lead);
    bend = Math.atan2(Math.sin(bend), Math.cos(bend));
    bend = Math.max(-0.7, Math.min(0.7, bend - (speed / (u.len * scale)) * Math.sin(bend) * dt));
    u.heading = lead - bend;
    part.rotation.y = -bend;
    lead = u.heading;
  }
}
