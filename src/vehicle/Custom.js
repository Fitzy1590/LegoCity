// Build your own car: pick the body, the wheels and what goes on top.
export const PARTS = {
  body: ['RACER', 'TRUCK', 'BUS', 'BUGGY'],
  wheels: ['SMALL WHEELS', 'BIG WHEELS', 'HUGE WHEELS', 'SIX WHEELS'],
  top: ['SPOILER', 'ROCKET', 'FLAG', 'LIGHTS', 'ICE CREAM', 'NOTHING'],
};
export const build = { body: 0, wheels: 0, top: 0 };
const R = [2.2, 3, 4, 2.4];

export function custom(kit, color = 'orange') {
  const r = R[build.wheels], y = r - 0.4;   // chassis rides on the wheels
  kit.box('dark', 0, y, 0, 5.6, 1, 14);
  const body = PARTS.body[build.body];
  kit.box(color, 0, y + 1, 0, 7.6, 2, 15);
  let roof = y + 5.8;
  if (body === 'RACER') {
    kit.brick(color, 0, y + 3, 4.5, 6, 0.6, 5);
    kit.box('glass', 0, y + 3, -0.5, 5.4, 2, 5);
    kit.brick(color, 0, y + 5, -1, 5.8, 0.8, 4.4);
  } else if (body === 'TRUCK') {
    kit.box('glass', 0, y + 3, 3.6, 7, 2.8, 4.6);
    kit.brick(color, 0, y + 5.8, 3.4, 7.6, 0.8, 5);
    [-3.4, 3.4].forEach((x) => kit.box(color, x, y + 3, -4, 0.8, 1.6, 6.6));
    kit.box(color, 0, y + 3, -7.2, 7.6, 1.6, 0.8);
    roof = y + 6.6;
  } else if (body === 'BUS') {
    kit.box('glass', 0, y + 3, 0, 7.2, 3, 13.6);
    for (const z of [-6.8, -2.3, 2.3, 6.8]) [-3.6, 3.6].forEach((x) => kit.box(color, x, y + 3, z, 0.7, 3, 0.7));
    kit.brick(color, 0, y + 6, 0, 7.6, 1, 14);
    roof = y + 7;
  } else {
    // Open buggy with a roll cage.
    kit.brick(color, 0, y + 3, 5, 5, 0.8, 4);
    kit.box('black', 0, y + 3, -1, 2.4, 1.6, 2);
    [-3.2, 3.2].forEach((x) => [-4, 1.6].forEach((z) => kit.box('grey', x, y + 3, z, 0.6, 3.6, 0.6)));
    [-3.2, 3.2].forEach((x) => kit.box('grey', x, y + 6.6, -1.2, 0.6, 0.6, 6.2));
    roof = y + 7.2;
  }
  [-2.6, 2.6].forEach((x) => { kit.box('lamp', x, y + 1.6, 7.5, 1.2, 0.8, 0.5); kit.box('red', x, y + 1.6, -7.5, 1.2, 0.8, 0.5); });

  const top = PARTS.top[build.top];
  if (top === 'SPOILER') { [-2.8, 2.8].forEach((x) => kit.box('black', x, y + 3, -7, 0.6, 2.4, 0.8)); kit.box('black', 0, y + 5.4, -7.2, 8.6, 0.5, 2); }
  if (top === 'ROCKET') { kit.cyl('grey', 0, y + 4.6, -6, 1.7, 5, 'z'); kit.cyl('red', 0, y + 4.6, -3, 1.1, 1.2, 'z'); kit.cyl('orange', 0, y + 4.6, -8.8, 1.3, 0.8, 'z'); }
  if (top === 'FLAG') { kit.box('grey', 2.6, y + 3, -6.4, 0.3, 8, 0.3); kit.box('red', 2.6, y + 8.8, -8.2, 0.2, 2.2, 3.4); }
  if (top === 'LIGHTS') for (let i = -1.5; i <= 1.5; i++) kit.cyl('lamp', i * 1.4, roof + 0.6, 0, 0.55, 0.9, 'z');
  if (top === 'ICE CREAM') { kit.cyl('tan', 0, roof + 0.8, -1, 0.9, 1.6); kit.cyl('pink', 0, roof + 2.2, -1, 1.6, 1.2); kit.cyl('white', 0, roof + 3.2, -1, 1.1, 1); kit.cyl('red', 0, roof + 4, -1, 0.5, 0.7); }

  const zs = build.wheels === 3 ? [-5.4, -0.8, 4.8] : [-4.8, 4.8];
  zs.forEach((z) => [-4.6, 4.6].forEach((x) => kit.wheel(x * (r > 3 ? 1.15 : 1), r, z, r, r * 0.8)));
}
