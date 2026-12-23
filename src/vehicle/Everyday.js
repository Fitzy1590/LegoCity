// The everyday ones small children point at: school bus, taxi, tram, mail van, pizza scooter,
// lifeguard buggy and quad bike. Our own designs, no company names. +z forward, road at y 0.

const pair = (kit, r, width, xs, zs) => xs.forEach((x) => zs.forEach((z) => kit.wheel(x, r, z, r, width)));

// Glass all round between y and y + h, with posts in the body colour every few studs.
function windows(kit, color, y, w, h, z0, z1, gap = 4) {
  kit.box('glass', 0, y, (z0 + z1) / 2, w - 0.2, h, z1 - z0);
  for (let z = z0; z <= z1 + 0.01; z += gap) [-w / 2, w / 2].forEach((x) => kit.box(color, x, y, z, 0.25, h, 0.6));
}

export function schoolbus(kit, color = 'yellow') {
  pair(kit, 2.4, 1.6, [-4.2, 4.2], [-8, 8]);
  kit.box('dark', 0, 1.6, 0, 7, 1, 24);
  kit.box(color, 0, 2.6, -2, 9, 3.8, 20);
  kit.box('black', 0, 4.6, -2, 9.2, 0.5, 20);
  windows(kit, color, 6.4, 9, 3, -12, 8);
  kit.brick(color, 0, 9.4, -2, 9.2, 1.2, 20.4);
  kit.box(color, 0, 2.6, 11, 7.6, 3, 5.4);   // bonnet
  kit.box('glass', 0, 6.4, 8.4, 8.4, 3, 0.4);
  [-2.6, 2.6].forEach((x) => kit.box('lamp', x, 3.6, 13.8, 1.2, 1.2, 0.3));
  [-3.6, 3.6].forEach((x) => { kit.box('red', x, 9.6, 8.3, 1.2, 0.8, 0.5); kit.box('red', x, 9.6, -12.2, 1.2, 0.8, 0.5); });
  kit.box('dark', 0, 1.6, 13.9, 9, 1.2, 0.8);
}

export function taxi(kit, color = 'yellow') {
  pair(kit, 2.2, 1.6, [-3.6, 3.6], [-5, 5]);
  kit.box(color, 0, 2, 0, 7.6, 2.8, 16);
  windows(kit, color, 4.8, 7, 2.6, -4.6, 3, 3.8);
  kit.brick(color, 0, 7.4, -0.8, 7.2, 0.7, 8);
  for (let z = -6; z <= 6; z += 1.6) [-3.85, 3.85].forEach((x) => kit.box(Math.round(z / 1.6) % 2 ? 'black' : 'white', x, 3.6, z, 0.15, 0.8, 0.8));
  [-2.4, 2.4].forEach((x) => { kit.box('lamp', x, 3, 8.1, 1.2, 1, 0.3); kit.box('red', x, 3, -8.1, 1.2, 1, 0.3); });
}

export function tram(kit, color = 'green') {
  pair(kit, 1.4, 1, [-3.4, 3.4], [-14, -10, 10, 14]);
  kit.box('dark', 0, 1.4, 0, 7.6, 1.2, 36);
  kit.box(color, 0, 2.6, 0, 9, 3.2, 36);
  windows(kit, 'white', 5.8, 9, 4, -18, 18);
  kit.brick('white', 0, 9.8, 0, 9.2, 1.2, 36.4);
  [-1, 1].forEach((s) => {
    kit.box(color, 0, 2.6, s * 18.6, 8, 3.2, 1.2);
    kit.box('glass', 0, 5.8, s * 18.3, 8.4, 3.6, 0.4);
    [-2.6, 2.6].forEach((x) => kit.box('lamp', x, 3.4, s * 19.3, 1.1, 1.1, 0.3));
  });
  kit.box('grey', 0, 11, -6, 5, 0.9, 8);
}

export function mailvan(kit, color = 'red') {
  pair(kit, 2.2, 1.6, [-3.8, 3.8], [-5.4, 5.6]);
  kit.box('dark', 0, 1.6, 0, 6.6, 1, 16);
  kit.brick(color, 0, 2.6, -2.6, 8.2, 7.4, 11);
  kit.box(color, 0, 2.6, 5.6, 8, 3, 5.4);
  windows(kit, color, 5.6, 8, 2.8, 3.2, 7.4, 4.2);
  kit.box(color, 0, 8.4, 5.3, 8.2, 0.8, 5);
  [-4.2, 4.2].forEach((x) => {   // an envelope on each side
    kit.box('white', x, 4.6, -2.6, 0.2, 3.4, 5.4);
    [-1, 0, 1].forEach((i) => kit.box('dark', x * 1.03, 6.6 - Math.abs(i) * -0.6, -2.6 + i * 1.6, 0.15, 0.4, 1.6));
  });
  [-2.6, 2.6].forEach((x) => kit.box('lamp', x, 3.4, 8.4, 1.2, 1, 0.3));
}

export function scooter(kit, color = 'red') {
  [3.8, -3.8].forEach((z) => kit.wheel(0, 1.8, z, 1.8, 1.2));
  kit.box(color, 0, 2, -1.8, 2.6, 2.2, 4.6);
  kit.box('dark', 0, 4.2, -1.6, 2, 0.7, 3);
  kit.box(color, 0, 1.8, 1.2, 2.4, 0.6, 2.4);
  kit.box(color, 0, 2, 2.9, 2.6, 4.6, 1);
  kit.box('dark', 0, 7, 3, 4.4, 0.5, 0.6);
  kit.box('lamp', 0, 5.2, 3.6, 1.2, 1, 0.4);
  kit.box('white', 0, 4.2, -4.6, 3.6, 2.6, 3);   // the pizza box carrier
  kit.box('red', 0, 6.8, -4.6, 3.8, 0.4, 3.2);
}

export function buggy(kit, color = 'red') {
  pair(kit, 2.4, 2.4, [-4, 4], [-4.6, 4.6]);
  kit.box(color, 0, 2.6, 0, 5.6, 1.8, 11);
  kit.box(color, 0, 4.4, 3.8, 5.6, 1.2, 3);
  [-2.6, 2.6].forEach((x) => [-3.4, 1.4].forEach((z) => kit.box('grey', x, 4.4, z, 0.4, 5, 0.4)));
  kit.brick('yellow', 0, 9.4, -1, 6, 0.7, 6);
  kit.box('dark', 0, 4.4, -1.6, 4, 1, 2);
  kit.box('yellow', 3, 4.4, -5, 0.8, 0.8, 7);   // surfboard on the side
  kit.box('white', 0, 4.4, -4.8, 4, 1.4, 1.4);
}

export function quad(kit, color = 'lime') {
  pair(kit, 2.2, 2, [-3, 3], [-3.4, 3.4]);
  kit.box('dark', 0, 2, 0, 3, 1.4, 7);
  kit.box(color, 0, 3.4, 2.4, 4, 1.4, 3.6);
  kit.box('black', 0, 3.4, -1.4, 2.4, 1.2, 4);
  [-3, 3].forEach((x) => [-3.4, 3.4].forEach((z) => kit.box(color, x * 0.92, 4.4, z, 2.4, 0.6, 2.8)));
  kit.box('grey', 0, 4.6, 2, 0.6, 2, 0.6);
  kit.box('dark', 0, 6.6, 2, 4.6, 0.5, 0.6);
  kit.box('lamp', 0, 3.8, 4.4, 1.6, 0.9, 0.3);
}

// Other kinds of taxi: the rounded black cab, the maxi van, a tuk-tuk and a pedal rickshaw.
export function blackcab(kit, color = 'black') {
  pair(kit, 2.2, 1.6, [-3.6, 3.6], [-5, 5.2]);
  kit.box('dark', 0, 1.6, 0, 7.4, 0.8, 16);
  kit.box(color, 0, 2.4, -2.2, 7.8, 2.8, 11.6);
  kit.box(color, 0, 2.4, 5.6, 5.4, 2.6, 4.2);   // the narrow bonnet between big wings
  [-3.3, 3.3].forEach((x) => kit.box(color, x, 3.4, 5.2, 1.6, 1, 4.6));
  windows(kit, color, 5.2, 7.4, 3.2, -7.6, 3.4, 3.6);
  kit.brick(color, 0, 8.4, -2.1, 7.6, 0.8, 11.4);
  kit.box('lamp', 0, 9.8, 0.8, 3, 1, 1.4);   // the TAXI light
  kit.box('grey', 0, 2.6, 7.8, 3.6, 2.2, 0.3);
  [-3.2, 3.2].forEach((x) => { kit.box('lamp', x, 3, 7.7, 1.1, 1.1, 0.3); kit.box('red', x, 3, -8.1, 1, 1.4, 0.3); });
}

export function maxitaxi(kit, color = 'white') {
  pair(kit, 2.2, 1.6, [-3.9, 3.9], [-5.8, 6]);
  kit.box(color, 0, 2, -0.6, 8.4, 3.4, 17.6);
  kit.box(color, 0, 2, 9, 8, 2.4, 2);
  windows(kit, color, 5.4, 8.2, 3.6, -9.4, 7.4, 4.2);
  kit.brick(color, 0, 9, -1, 8.4, 0.8, 16.8);
  kit.box('yellow', 0, 10.2, 1, 5, 1.2, 1.8);
  for (let z = -8; z <= 6; z += 1.6) [-4.25, 4.25].forEach((x) => kit.box(Math.round(z / 1.6) % 2 ? 'black' : 'yellow', x, 3.8, z, 0.15, 0.9, 0.8));
  [-2.8, 2.8].forEach((x) => { kit.box('lamp', x, 3, 10.1, 1.4, 1, 0.3); kit.box('red', x, 3, -9.5, 1.2, 1.4, 0.3); });
}

export function tuktuk(kit, color = 'green') {
  [-3.4, 3.4].forEach((x) => kit.wheel(x, 1.8, -3.6, 1.8, 1.2));
  kit.wheel(0, 1.8, 5.2, 1.8, 1.2);
  kit.box('dark', 0, 1.6, 0, 3, 0.8, 11);
  kit.box(color, 0, 2.4, -3.2, 6.2, 2.4, 6);
  kit.box(color, 0, 2.4, 3.4, 3.6, 2.8, 2.6);
  kit.box('glass', 0, 5.2, 3.8, 3.8, 2.8, 0.3);
  [-2.9, 2.9].forEach((x) => [-5.8, -0.8].forEach((z) => kit.box('dark', x, 4.8, z, 0.35, 3.8, 0.35)));
  [-1.8, 1.8].forEach((x) => kit.box('dark', x, 5.2, 3.8, 0.3, 3.4, 0.3));
  kit.brick('yellow', 0, 8.6, -1, 6.6, 0.8, 10.4);
  kit.box('black', 0, 4.8, -4, 5, 0.8, 2.4);   // passenger bench
  kit.box('lamp', 0, 3.8, 4.8, 1.2, 1.2, 0.3);
  [-2.4, 2.4].forEach((x) => kit.box('red', x, 3, -6.3, 0.9, 1, 0.3));
}

export function pedicab(kit, color = 'red') {
  [-3.4, 3.4].forEach((x) => kit.wheel(x, 2.2, -3.4, 2.2, 0.5));
  kit.wheel(0, 2.2, 6, 2.2, 0.5);
  kit.box('dark', 0, 2.4, 1.6, 0.5, 0.5, 9);
  kit.box('dark', 0, 2.4, 5, 0.4, 4, 0.4);
  kit.box('black', 0, 6.4, 5, 3.6, 0.4, 0.4);   // handlebars
  kit.box('black', 0, 5, 1.6, 1.4, 0.6, 2);   // saddle
  kit.box('dark', 0, 2.4, 1.6, 0.4, 2.6, 0.4);
  kit.box(color, 0, 2.6, -3.6, 5.6, 1.6, 4.4);
  kit.box(color, 0, 4.2, -5.6, 5.6, 3.4, 0.6);
  kit.box('tan', 0, 4.2, -3.6, 5, 0.6, 3.4);
  [-2.5, 2.5].forEach((x) => kit.box('dark', x, 4.2, -5.4, 0.3, 4.6, 0.3));
  kit.brick(color, 0, 8.8, -3.8, 6, 0.5, 4.8);
}

export const EVERYDAY = { blackcab, maxitaxi, tuktuk, pedicab, schoolbus, taxi, tram, mailvan, scooter, buggy, quad };
