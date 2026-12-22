// Balloon, airship, glider, hovercraft, flying saucer, moon buggy and robot. Our own designs.
// +z forward, road at y 0.

const rings = (kit, y, rows, colour) => rows.forEach(([r, h], i) => { kit.cyl(colour(i), 0, y + h / 2, 0, r, h); y += h; });

export function balloon(kit, color = 'red') {
  kit.brick('tan', 0, 0, 0, 6, 3.4, 6);   // basket
  [-2.6, 2.6].forEach((x) => [-2.6, 2.6].forEach((z) => kit.box('dark', x, 3.4, z, 0.3, 5, 0.3)));
  kit.box('grey', 0, 6.6, 0, 1.6, 1.2, 1.6);
  rings(kit, 8.4, [[3.2, 2], [5.6, 2.4], [8, 2.6], [9.6, 3], [10, 3.4], [9.4, 3], [7.6, 2.4], [5, 1.8], [2.4, 1]], (i) => (i % 2 ? 'yellow' : color));
}

export function airship(kit, color = 'blue') {
  [[2.2, -19], [4, -16], [5.6, -12], [6.4, -6], [6.6, 0], [6.4, 6], [5.4, 11], [3.8, 15], [2, 18]].forEach(([r, z], i, all) => {
    const next = all[i + 1]?.[1] ?? 20;
    kit.cyl(i === 3 || i === 5 ? color : 'white', 0, 13, (z + next) / 2, r, next - z, 'z');
  });
  kit.box(color, 0, 13, -17, 0.6, 9, 5);
  kit.box(color, 0, 6, -17, 0.6, 7, 5);
  kit.box(color, 0, 12.7, -17, 17, 0.6, 5);
  kit.box('white', 0, 4, 2, 4.4, 2.8, 9);
  kit.box('glass', 0, 4.8, 2, 4.6, 1.2, 8);
  [-2, 6].forEach((z) => kit.wheel(0, 1.2, z, 1.2, 1));
  kit.box('grey', 0, 2.2, 2, 0.6, 1.8, 7);
}

export function glider(kit, color = 'white') {
  kit.box(color, 0, 2.6, 2, 2.6, 2.6, 9);
  kit.box(color, 0, 3, -5.5, 1.4, 1.4, 7);
  kit.box('glass', 0, 5.2, 3, 2.2, 1.2, 4);
  kit.box(color, 0, 3, 7.2, 1.8, 1.8, 1.6);
  kit.box(color, 0, 4.6, 0.5, 30, 0.4, 2.8);
  [-15.4, 15.4].forEach((x) => kit.box('red', x, 4.6, 0.5, 1, 0.45, 2.8));
  kit.box('red', 0, 4, -8.6, 0.4, 5, 2.2);
  kit.box(color, 0, 8.8, -8.6, 8, 0.4, 2);
  kit.wheel(0, 1.4, 2, 1.4, 1);
}

export function hovercraft(kit, color = 'orange') {
  kit.box('black', 0, 0, 0, 12, 2.6, 20);
  kit.box('dark', 0, 0.2, 10.4, 9, 2.2, 1);
  kit.brick(color, 0, 2.6, 0, 11, 1.4, 18);
  kit.box('white', 0, 4, 2, 7, 3.6, 7);
  kit.box('glass', 0, 5, 2, 7.2, 1.8, 7.2);
  [-3, 3].forEach((x) => {
    kit.cyl('grey', x, 7, -7, 2.8, 1.6, 'z');
    kit.cyl('dark', x, 7, -6.1, 2.3, 0.3, 'z');
    kit.box('white', x, 6.8, -6, 0.4, 4.4, 0.2);
    kit.box('white', x, 6.8, -6, 4.4, 0.4, 0.2);
  });
}

export function saucer(kit, color = 'grey') {
  rings(kit, 2.4, [[5, 1], [9, 1], [11, 1.2], [9, 1], [5.4, 0.8]], () => color);
  rings(kit, 7.4, [[4, 1.2], [3.2, 1.2], [1.8, 0.8]], () => 'glass');
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    kit.box(['red', 'yellow', 'lime'][i % 3], Math.cos(a) * 10.6, 4.6, Math.sin(a) * 10.6, 1.2, 1, 1.2);
  }
  [-4, 4].forEach((x) => kit.box('dark', x, 0, 0, 1, 2.6, 6));
}

export function moonbuggy(kit, color = 'white') {
  [-4.4, 4.4].forEach((x) => [-4.6, 4.6].forEach((z) => {
    kit.wheel(x, 2.6, z, 2.6, 1.8);
    kit.box('yellow', x, 5.6, z, 2.2, 0.4, 5.6);
  }));
  kit.box(color, 0, 2.6, 0, 6, 1, 11);
  [-1.6, 1.6].forEach((x) => { kit.box('dark', x, 3.6, -1.5, 2, 0.7, 2); kit.box('dark', x, 4.3, -2.6, 2, 2.6, 0.5); });
  kit.box('grey', 0, 3.6, 3.4, 4, 2, 1);
  kit.box('grey', 2.4, 3.6, 4.8, 0.4, 6, 0.4);
  kit.cyl('grey', 2.4, 10, 4.8, 2.4, 0.5);
  kit.box('yellow', 0, 3.6, -4.8, 4.4, 2.4, 1.8);
}

export function robot(kit, color = 'blue') {
  [-2.4, 2.4].forEach((x) => {
    kit.box('dark', x, 0, 0.6, 3.4, 1.4, 4.6);
    kit.box('grey', x, 1.4, 0, 1.8, 4.6, 1.8);
  });
  kit.box('dark', 0, 6, 0, 7, 1.4, 3.6);
  kit.brick(color, 0, 7.4, 0, 8, 6, 5);
  kit.box('yellow', 0, 9, 2.6, 4, 2.8, 0.3);
  [-1.2, 0, 1.2].forEach((x, i) => kit.box(['red', 'lime', 'orange'][i], x, 10, 2.85, 0.7, 0.7, 0.2));
  kit.brick('grey', 0, 14, 0, 5, 4, 4);
  [-1.2, 1.2].forEach((x) => kit.box('lamp', x, 15.8, 2.1, 1.2, 1.2, 0.3));
  kit.box('dark', 0, 14.8, 2.1, 3, 0.5, 0.2);
  kit.box('grey', 0, 18, 0, 0.4, 2.4, 0.4);
  kit.box('red', 0, 20.4, 0, 1.2, 1.2, 1.2);
}

export const SKIES = { balloon, airship, glider, hovercraft, saucer, moonbuggy, robot };
