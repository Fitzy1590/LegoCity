// Silly cars for small drivers, all our own designs. face +z, ground at y 0.
// The driver sits at about y 6, z -2 in the open ones.

function wheels(kit, x = 4.4, z = 5, r = 2.4) {
  [-x, x].forEach((px) => [-z, z].forEach((pz) => kit.wheel(px, r, pz, r, 2)));
  kit.box('dark', 0, r - 0.6, 0, x * 2 - 1.6, 1.2, z * 2 + 2);
}

export function duckcar(kit, color = 'yellow') {
  wheels(kit);
  kit.box(color, 0, 2.8, -1, 8, 3.4, 13);
  kit.brick(color, 0, 6.2, -5.5, 6, 1.6, 4);
  kit.box(color, 0, 7.8, -7.5, 4, 1.8, 2);
  [-4.4, 4.4].forEach((x) => kit.box(color, x, 3.6, -1.5, 0.9, 2.4, 7));
  kit.box(color, 0, 6.2, 4, 3.6, 3, 3.6);
  kit.brick(color, 0, 9, 4.6, 5.4, 4.4, 5);
  kit.box('orange', 0, 9.8, 8.4, 3.8, 1.6, 2.8);
  [-1.6, 1.6].forEach((x) => kit.box('black', x, 12, 7.1, 1, 1, 0.3));
}

export function bananacar(kit, color = 'yellow') {
  wheels(kit, 3.6, 5.4, 2.2);
  // A curve of blocks, lifting at both ends.
  for (let i = -5; i <= 5; i++) {
    const y = 2.4 + i * i * 0.2, w = 6.4 - Math.abs(i) * 0.6;
    kit.box(color, 0, y, i * 2.1, w, w * 0.75, 2.3, -i * 0.11);
  }
  kit.box('brown', 0, 9.6, -12, 1.2, 2.4, 1.2, 0.5);
  kit.box('dark', 0, 9, 11.8, 1.6, 1, 1.4, -0.5);
}

export function hotdogcar(kit, color = 'red') {
  wheels(kit, 4.6, 5.6);
  kit.box(color, 0, 2.6, 0, 8.4, 2.4, 15);
  kit.box('glass', 0, 5, 5, 7.6, 2.6, 4);
  kit.brick(color, 0, 7.6, 5, 8, 0.8, 4.2);
  // Bun, sausage and a squiggle of mustard.
  [-2.6, 2.6].forEach((x) => { kit.box('tan', x, 8.4, -1, 3, 3.4, 15); kit.cyl('tan', x, 10.2, 6.6, 1.5, 0.6, 'z'); });
  kit.cyl('red', 0, 11.6, -1, 2, 17, 'z');
  for (let z = -8; z <= 6; z += 2) kit.box('yellow', (z / 2) % 2 ? 0.6 : -0.6, 13.4, z, 1.8, 0.5, 1.2);
}

export function rocketcar(kit, color = 'white') {
  wheels(kit, 4.6, 5.6);
  kit.box('dark', 0, 2.4, 0, 5, 1.4, 14);
  kit.cyl(color, 0, 6, -1, 3, 14, 'z');
  kit.cyl('red', 0, 6, 7, 2.6, 2, 'z');
  kit.cyl('red', 0, 6, 9, 1.8, 2, 'z');
  kit.cyl('red', 0, 6, 10.8, 0.8, 1.8, 'z');
  kit.cyl('blue', 0, 6, 2.5, 3.1, 1.4, 'z');
  kit.cyl('dark', 0, 6, -8.8, 2.4, 1.8, 'z');
  kit.cyl('orange', 0, 6, -9.9, 1.6, 0.5, 'z');
  [-1, 1].forEach((s) => [0, 1, 2].forEach((i) => kit.box('red', s * (3.4 + i), 4.4, -6 - i, 1, 1, 4 - i)));
  [0, 1, 2].forEach((i) => kit.box('red', 0, 8.6 + i, -6 - i, 0.8, 1, 4 - i));
}

export function sharkcar(kit, color = 'blue') {
  wheels(kit);
  kit.box(color, 0, 2.8, -1, 8, 3.4, 14);
  kit.box('white', 0, 2.4, 0, 8.2, 1.2, 13);
  kit.brick(color, 0, 6.2, 5, 7, 1.6, 6);
  for (let x = -3; x <= 3; x += 1.5) { kit.box('white', x, 5, 8.2, 0.8, 1.2, 0.6); kit.box('white', x, 3.2, 8.2, 0.8, 1, 0.6); }
  [-3.4, 3.4].forEach((x) => kit.box('black', x, 7, 6.6, 0.8, 1, 1));
  [0, 1, 2, 3].forEach((i) => kit.box(color, 0, 6.2 + i * 1.3, -4.5 - i * 0.7, 1, 1.4, 5 - i * 1.2));
  kit.box(color, 0, 4, -9.4, 2, 2, 3);
  [0, 1, 2].forEach((i) => kit.box(color, 0, 5.4 + i * 1.4, -10.6 - i * 0.9, 0.8, 1.6, 2.4));
}

export function bathcar(kit, color = 'white') {
  wheels(kit, 4.2, 5);
  kit.box(color, 0, 2.6, 0, 8.4, 1, 14);
  [-4, 4].forEach((x) => kit.brick(color, x, 3.6, 0, 1.2, 4, 14));
  [-6.6, 6.6].forEach((z) => kit.brick(color, 0, 3.6, z, 7, 4, 1.2));
  kit.box('blue', 0, 3.6, 0, 6.8, 2.4, 12);
  [[-2, 3], [1.5, 4.6], [2.4, 1], [-1, 5], [-2.6, 0.4]].forEach(([x, z]) => kit.cyl('white', x, 6.5, z, 1.1, 1));
  kit.cyl('grey', 0, 9.4, -6.6, 0.5, 5);
  kit.box('grey', 0, 11.6, -5.4, 0.8, 0.8, 3);
  kit.cyl('grey', 0, 11.2, -4, 1.2, 0.8);
  [-3.4, 3.4].forEach((x) => [-5.6, 5.6].forEach((z) => kit.box('yellow', x, 2, z, 1.2, 1.2, 1.2)));
}

export function cupcakecar(kit, color = 'pink') {
  wheels(kit);
  [0, 1, 2].forEach((i) => kit.box('tan', 0, 2.8 + i * 1.6, 0, 7 + i, 1.6, 9 + i));
  for (let x = -3; x <= 3; x += 2) [-5.6, 5.6].forEach((z) => kit.box('brown', x, 3, z, 0.6, 4.2, 0.4));
  kit.brick(color, 0, 7.6, 0, 10, 1.6, 12);
  kit.brick(color, 0, 9.2, 0.4, 7, 1.6, 8);
  kit.brick('white', 0, 10.8, 0.6, 4, 1.4, 5);
  kit.cyl('red', 0, 13.4, 0.8, 1.4, 2);
  [['blue', -3.4, 3], ['yellow', 3, -4], ['lime', 2.6, 4], ['orange', -3, -3.6]].forEach(([c, x, z]) => kit.box(c, x, 9.4, z, 1.4, 0.5, 0.6));
}

export function snailcar(kit, color = 'lime') {
  wheels(kit, 3.6, 5);
  kit.box(color, 0, 2.6, 0.5, 6, 2.4, 15);
  kit.box(color, 0, 5, 7, 4.4, 4, 4);
  // A spiral shell built from stacked discs.
  kit.cyl('orange', 0, 9.4, -2.5, 4.8, 5.6, 'x');
  kit.cyl('yellow', 0, 9.4, -2.5, 3.4, 6.2, 'x');
  kit.cyl('orange', 0, 9.4, -2.5, 2, 6.8, 'x');
  kit.cyl('brown', 0, 9.4, -2.5, 0.9, 7.4, 'x');
  [-1.4, 1.4].forEach((x) => { kit.box(color, x, 9, 8, 0.6, 3, 0.6); kit.cyl('white', x, 12.6, 8, 1, 1.2, 'z'); kit.cyl('black', x, 12.6, 8.8, 0.5, 0.4, 'z'); });
}

export const FUN = { duckcar, bananacar, hotdogcar, rocketcar, sharkcar, bathcar, cupcakecar, snailcar };
