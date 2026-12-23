// The Tesla garage section: Model S, 3, X, Y, Cybertruck, Roadster and Semi, built in bricks with
// no badges. Each starts in a different factory colour. +z forward, road at y 0.

const pair = (kit, r, width, xs, zs) => xs.forEach((x) => zs.forEach((z) => kit.wheel(x, r, z, r, width)));

// A sloping panel from (z0, y0) to (z1, y1).
const slab = (kit, color, w, z0, y0, z1, y1, t = 0.45) =>
  kit.box(color, 0, (y0 + y1) / 2 - t / 2, (z0 + z1) / 2, w, t, Math.hypot(z1 - z0, y1 - y0), -Math.atan2(y1 - y0, z1 - z0));
// The solid under a sloping edge, down to base, so no daylight shows through the side.
function wedge(kit, color, w, z0, y0, z1, y1, base, n = 6) {
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n, h = y0 + (y1 - y0) * k - base - 0.15;
    if (h > 0.1) kit.box(color, 0, base, z0 + (z1 - z0) * k, w, h, Math.abs(z1 - z0) / n + 0.02);
  }
}

// The saloon and SUV shape. len: nose to tail; belt: bottom of the windows; roof: its height;
// screen, front, back, tail: z of the windscreen foot, roof front, roof back and rear window foot.
function ev(kit, color, { len, belt, roof, screen, front, back, tail, r = 2.1 }) {
  const half = len / 2;
  pair(kit, r, 1.5, [-3.8, 3.8], [-half + 3.3, half - 3.1]);
  kit.box('black', 0, 1.3, 0, 7.4, 1, len - 1);
  kit.box(color, 0, 2.3, -0.3, 8.2, belt - 2.3, len - 2.2);
  // Smooth, low nose with no grille.
  wedge(kit, color, 8, half - 1.4, belt - 0.9, half, 3, 2.3);
  slab(kit, color, 8.1, screen, belt + 0.25, half, belt - 1.3);
  kit.box(color, 0, 2.3, -half + 0.6, 8, belt - 2.6, 1.2);
  // Glasshouse: screen, side windows, one long glass roof.
  wedge(kit, 'glass', 7.2, front, roof, screen, belt, belt);
  wedge(kit, 'glass', 7.2, tail, belt, back, roof, belt);
  kit.box('glass', 0, belt, (front + back) / 2, 7.3, roof - belt - 0.2, front - back);
  slab(kit, 'black', 6.6, front, roof, screen, belt + 0.2, 0.3);
  slab(kit, 'black', 6.6, tail, belt + 0.2, back, roof, 0.3);
  kit.box('black', 0, roof - 0.3, (front + back) / 2, 6.6, 0.45, front - back);
  [-3.55, 3.55].forEach((x) => {
    kit.box(color, x, roof - 0.35, (front + back) / 2, 0.45, 0.55, front - back + 0.4);   // roof rails
    kit.box(color, x, belt, (front + back) / 2 - 0.6, 0.45, roof - belt, 0.6);            // door pillar
    kit.box(color, x * 1.27, belt + 0.1, screen - 1.6, 1, 0.8, 0.9);                      // mirror
  });
  [-2.7, 2.7].forEach((x) => { kit.box('lamp', x, belt - 1.6, half - 0.35, 2, 0.45, 0.4); kit.box('red', x, belt - 1, -half - 0.05, 2.2, 0.55, 0.3); });
}

export function models(kit, color = 'teslablue') {
  ev(kit, color, { len: 19, belt: 4.8, roof: 7.4, screen: 4.6, front: 0.6, back: -3, tail: -8.4 });
}
export function model3(kit, color = 'teslamarine') {
  ev(kit, color, { len: 17, belt: 4.8, roof: 7.6, screen: 4, front: 0.4, back: -2.8, tail: -6.6 });
}
export function modely(kit, color = 'teslafrost') {
  ev(kit, color, { len: 17.4, belt: 5.4, roof: 8.8, screen: 4.2, front: 0.6, back: -3.6, tail: -8 });
}
export function modelx(kit, color = 'teslawhite') {
  ev(kit, color, { len: 18.6, belt: 5.6, roof: 9.4, screen: 4.8, front: 0.8, back: -4, tail: -8.8, r: 2.3 });
  [-4.15, 4.15].forEach((x) => { kit.box('dark', x, 2.6, -2.6, 0.1, 3, 0.2); kit.box('dark', x * 0.9, 9.3, -1.4, 0.2, 0.15, 5); });   // falcon-wing door seams
}

export function cybertruck(kit, color = 'teslasteel') {
  pair(kit, 2.6, 1.8, [-4.1, 4.1], [-7, 7.2]);
  kit.box('black', 0, 1.8, 0, 8, 1.2, 20);
  kit.box(color, 0, 3, -0.2, 9, 2.4, 20.8);
  wedge(kit, color, 8.9, 10.4, 6, 1.2, 10.4, 5.4, 10);
  wedge(kit, color, 8.9, -10.6, 7, 1.2, 10.4, 5.4, 10);
  slab(kit, color, 9, 1.2, 10.4, 10.4, 6);
  slab(kit, color, 9, -10.6, 7, 1.2, 10.4);
  [-4.5, 4.5].forEach((x) => {   // the side windows
    for (let i = 0; i < 9; i++) { const z = 5 - i * 1.05, h = z > 1.2 ? (5 - z) * 0.42 + 0.7 : 2.3 - (1.2 - z) * 0.2; kit.box('black', x, 6.4, z, 0.15, h, 1.07); }
    [-7, 7.2].forEach((z) => kit.box('black', x, 5.2, z, 0.5, 0.7, 6.4));   // angular arches
  });
  kit.box('lamp', 0, 5.4, 10.35, 8.6, 0.35, 0.3);
  kit.box('red', 0, 6.2, -10.65, 8.8, 0.35, 0.3);
}

export function roadster(kit, color = 'teslared') {
  ev(kit, color, { len: 17.4, belt: 4.2, roof: 6.4, screen: 4, front: 0, back: -2.4, tail: -6.4 });
  kit.box('black', 0, 1.2, 8.4, 8.4, 0.5, 0.8);
  kit.box('black', 0, 1.2, -8.6, 7.6, 1.2, 0.6);
}

export function teslasemi(kit, color = 'teslasilver') {
  pair(kit, 2.6, 1.8, [-4.2, 4.2], [-9, -3.4, 8]);
  kit.box('black', 0, 2.2, -2, 6.4, 1.6, 22);
  // Tall bullet-nosed cab.
  kit.box(color, 0, 2.6, 6.4, 9.6, 6, 7.6);
  wedge(kit, color, 9.4, 12.6, 3.4, 10.2, 8, 2.6, 5);
  slab(kit, color, 9.5, 10.2, 8, 12.6, 3.6);
  wedge(kit, 'glass', 8.6, 10.6, 8.6, 6.6, 14, 8.6);
  kit.box('glass', 0, 8.6, 4.6, 9.4, 4.6, 4);
  slab(kit, 'black', 8, 6.6, 14, 10.6, 8.8, 0.3);
  kit.box(color, 0, 8.6, 2.2, 9.6, 5.4, 1.2);
  kit.brick(color, 0, 13.6, 4.2, 9.6, 0.8, 5.2);
  [-4.7, 4.7].forEach((x) => kit.box(color, x, 8.6, 6.5, 0.4, 5.2, 0.6));
  [-4.6, 4.6].forEach((x) => kit.box(color, x, 3, -0.6, 0.5, 6, 6));   // side fairings
  kit.cyl('dark', 0, 4.2, -6.4, 2.4, 0.6);   // where a trailer couples
  [-3, 3].forEach((x) => { kit.box('lamp', x, 4.2, 12.4, 1.8, 0.45, 0.4); kit.box('red', x, 3, -13.1, 1.4, 0.7, 0.3); });
}

export const TESLAS = { models, model3, modelx, modely, cybertruck, roadster, teslasemi };
