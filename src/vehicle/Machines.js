// Big machines. face +z, ground at y 0.

function cabin(kit, color, x, y, z) {
  kit.box('glass', x, y, z, 4.6, 3, 4);
  [-2.2, 2.2].forEach((dx) => [-1.9, 1.9].forEach((dz) => kit.box(color, x + dx, y, z + dz, 0.5, 3, 0.5)));
  kit.brick(color, x, y + 3, z, 5, 0.8, 4.4);
}
const tyres = (kit, xs, zs, r, w) => xs.forEach((x) => zs.forEach((z) => kit.wheel(x, r, z, r, w)));

export function crane(kit, color = 'yellow') {
  tyres(kit, [-4.4, 4.4], [-7, -2, 6], 2.4, 2);
  kit.box('dark', 0, 2.2, 0, 6, 1.2, 19);
  kit.box(color, 0, 3.4, 0, 8.6, 2, 19);
  cabin(kit, color, 0, 5.4, 6.6);
  kit.cyl('dark', 0, 6.2, -3, 3, 1.6);
  kit.brick(color, 0, 7, -5, 6, 3, 5);
  [-5, 5].forEach((x) => [-8, 3].forEach((z) => kit.box('grey', x, 1.4, z, 1.6, 2, 1.2)));
}

export function steamroller(kit, color = 'orange') {
  kit.cyl('grey', 0, 4, 6, 4, 9.6, 'x');
  kit.cyl('dark', 0, 4, 6, 1.4, 10.4, 'x');
  tyres(kit, [-4.6, 4.6], [-6], 3.4, 2.4);
  kit.box(color, 0, 4, -3, 6.6, 3, 9);
  [-5.2, 5.2].forEach((x) => kit.box(color, x, 4, 6, 0.6, 4.6, 2));
  kit.box(color, 0, 8, 6, 11, 0.8, 2.4);
  cabin(kit, color, 0, 7, -4.5);
  kit.cyl('dark', 2, 8.8, -0.5, 0.6, 3.6);
}

export function combine(kit, color = 'red') {
  tyres(kit, [-4.8, 4.8], [2], 4, 2.6);
  tyres(kit, [-3.8, 3.8], [-7], 2.2, 1.6);
  kit.box(color, 0, 4, -3, 6.8, 6, 11);
  kit.brick('yellow', 0, 10, -4.5, 6, 1.2, 6);
  cabin(kit, color, 0, 8, 1.6);
  kit.box(color, -4, 9, -5, 1, 1, 7, -0.3);
  // The wide header out in front.
  kit.box('yellow', 0, 0.8, 9.6, 15, 1, 3.4);
  [-7.4, 7.4].forEach((x) => kit.box(color, x, 0.8, 9.8, 0.8, 4, 4));
  kit.box('dark', 0, 2, 7, 2, 2, 4);
}

export function sweeper(kit, color = 'white') {
  tyres(kit, [-4, 4], [-4.6, 4.6], 2.2, 1.8);
  kit.box('dark', 0, 2, 0, 6, 1, 13);
  kit.box('orange', 0, 3, -3, 8.4, 5.6, 7.6);
  kit.brick('orange', 0, 8.6, -3, 8.4, 0.8, 7.6);
  cabin(kit, color, 0, 5, 3.6);
  kit.box(color, 0, 3, 4, 7.6, 2, 5.4);
  [-1.4, 1.4].forEach((x) => kit.cyl('lamp', x, 9.3, 3.6, 0.6, 0.8));
}

export function groomer(kit, color = 'red') {
  [-5, 5].forEach((x) => {
    kit.box('black', x, 0.2, 0, 3, 3.6, 13);
    [-5, -1.7, 1.7, 5].forEach((z) => kit.cyl('grey', x * 1.02, 2, z, 1.4, 3.2, 'x'));
    for (let z = -6; z <= 6; z += 2) kit.box('dark', x, 3.8, z, 3.2, 0.4, 0.8);
  });
  kit.box(color, 0, 3, 0, 7, 3, 11);
  cabin(kit, color, 0, 6, 1.5);
  kit.brick(color, 0, 6, -3.8, 6.4, 1.6, 3);
  kit.box('orange', 0, 10, 1.5, 2, 1, 1);
}

export function forklift(kit, color = 'yellow') {
  tyres(kit, [-3.6, 3.6], [3], 2.6, 2);
  tyres(kit, [-3.2, 3.2], [-4.4], 1.8, 1.6);
  kit.box(color, 0, 2, -1.5, 5.4, 3, 9);
  kit.brick('dark', 0, 2, -6.6, 6, 4, 2);
  [-2.4, 2.4].forEach((x) => [-4, 1.5].forEach((z) => kit.box('dark', x, 5, z, 0.5, 7, 0.5)));
  kit.brick(color, 0, 12, -1.2, 6, 0.6, 6.4);
  [-2.6, 2.6].forEach((x) => kit.box('grey', x, 0.8, 5.4, 0.7, 13, 0.7));
  [-1.8, 1.8].forEach((x) => kit.box('dark', x, 0.6, 8.4, 1, 0.5, 6));
}

export function miningtruck(kit, color = 'yellow') {
  tyres(kit, [-6, 6], [-5.4, 6], 4.4, 3.4);
  kit.box('dark', 0, 3.4, 0, 8, 2.2, 17);
  kit.box(color, 0, 5.6, 6, 10, 2.4, 6);
  cabin(kit, color, -2.4, 8, 5.4);
  [-3.4, 3.4].forEach((x) => kit.box('lamp', x, 4.6, 9.2, 1.4, 1.2, 0.4));
  for (let y = 3; y <= 7.6; y += 1.4) kit.box('grey', 4, y, 9.6, 2.6, 0.3, 0.6);
  kit.box('black', 0, 9.8, -8.2, 2, 0.6, 1);
}

export function transporter(kit, color = 'blue') {
  tyres(kit, [-4.4, 4.4], [-10, -6.6, 7, 11], 2.2, 1.8);
  kit.box('dark', 0, 2, 0, 5.6, 1, 26);
  kit.box(color, 0, 3, 10, 8.4, 3, 6);
  cabin(kit, color, 0, 6, 10.4);
  kit.box('grey', 0, 3.6, -4.5, 8.4, 0.6, 17);
  kit.box('grey', 0, 11, -5, 8.4, 0.6, 16);
  [-4, 4].forEach((x) => [-12, -4, 2].forEach((z) => kit.box(color, x, 4.2, z, 0.5, 6.8, 0.5)));
  // Little cars on the top deck.
  [['red', -9], ['lime', -1]].forEach(([c, z]) => {
    kit.box(c, 0, 12.4, z, 4.6, 1.6, 6);
    kit.box(c, 0, 14, z - 0.4, 4, 1.4, 3);
    [-2.3, 2.3].forEach((x) => [-2, 2].forEach((d) => kit.wheel(x, 12.4, z + d, 0.9, 0.7)));
  });
}

export const MACHINES = { crane, steamroller, combine, sweeper, groomer, forklift, miningtruck, transporter };
