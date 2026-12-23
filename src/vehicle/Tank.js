// Brick tanks: tracks either side, a turret and guns. All face +z.
export function tracks(kit, x, len, h = 2.8) {
  [-x, x].forEach((px) => {
    kit.box('black', px, 0.6, 0, 2.8, h, len);
    kit.box('dark', px, 0.6 + h, 0, 3, 0.6, len + 1);
    kit.track(px, 0.6, len, h, 3.1);
    for (let z = -len / 2 + 1.5; z <= len / 2 - 1.4; z += 3.5) kit.cyl('grey', px + Math.sign(px) * 1.45, 1.9, z, 1.2, 0.4, 'x');
  });
}
const flag = (kit, x, y, z, c = 'yellow') => { kit.box('dark', x, y, z, 0.3, 6, 0.3); kit.box(c, x + 1.2, y + 4.2, z, 2.2, 1.6, 0.3); };

export function tank(kit, color = 'green') {
  tracks(kit, 4.6, 17);
  kit.box(color, 0, 2, 0, 6.4, 2.6, 17);
  kit.brick(color, 0, 4.6, -1, 10, 1.2, 14);
  kit.cyl(color, 0, 7.2, -1.5, 4.2, 2.8);
  kit.brick(color, 0, 8.6, -2, 4.6, 0.8, 4.6);
  kit.cyl('dark', 0, 7.4, 6.5, 0.9, 11, 'z');
  kit.cyl('black', 0, 7.4, 12.4, 1.3, 1.6, 'z');
  flag(kit, 2.6, 9.4, -4);
}
// Small and quick: low hull, little wedge turret, thin gun.
export function lighttank(kit, color = 'tan') {
  tracks(kit, 3.8, 13, 2.2);
  kit.box(color, 0, 1.6, 0, 5, 2.4, 13);
  kit.brick(color, 0, 4, -0.5, 8, 0.9, 11);
  kit.brick(color, 0, 4.9, -2, 5, 2.4, 5);
  kit.cyl('dark', 0, 6.2, 4.5, 0.6, 8, 'z');
  flag(kit, -1.8, 7.3, -3.6, 'orange');
}
// Big and slow: wide tracks, square turret and a very fat gun.
export function heavytank(kit, color = 'olive') {
  tracks(kit, 6, 21, 3.4);
  kit.box(color, 0, 2.4, 0, 9, 3.4, 21);
  kit.brick(color, 0, 5.8, -1, 13.4, 1.6, 18);
  kit.brick(color, 0, 7.4, -3, 9.4, 4.2, 9.4);
  kit.brick('dark', 0, 11.6, -4, 4, 1, 4);
  kit.cyl('dark', 0, 9.4, 7.5, 1.5, 13, 'z');
  kit.cyl('black', 0, 9.4, 14.6, 2.1, 2.2, 'z');
  [-4, 4].forEach((x) => kit.cyl('black', x, 6.4, -10.6, 1, 2.4, 'z'));
  flag(kit, 3.6, 11.6, -6, 'red');
}
// A box of rockets on a tank's back.
export function rockettank(kit, color = 'sage') {
  tracks(kit, 4.8, 18);
  kit.box(color, 0, 2, 0, 6.8, 2.8, 18);
  kit.brick(color, 0, 4.8, 0, 10.4, 1.2, 16);
  kit.brick(color, 0, 6, 5, 6, 2.2, 4);
  kit.box('dark', 0, 6, -3, 4, 2, 4);
  [-4, 4].forEach((x) => {
    kit.box(color, x, 8, -3, 3.6, 4, 9);
    [8.9, 10.9].forEach((y) => [-0.8, 0.8].forEach((dx) => { kit.cyl('black', x + dx, y, 1.6, 0.7, 0.4, 'z'); kit.cyl('orange', x + dx, y, 1.9, 0.45, 0.4, 'z'); }));
  });
}
// Anti-aircraft: twin barrels pointing up and a radar dish.
export function aatank(kit, color = 'grey') {
  tracks(kit, 4.6, 16);
  kit.box(color, 0, 2, 0, 6.4, 2.6, 16);
  kit.brick(color, 0, 4.6, 0, 10, 1.2, 14);
  kit.brick(color, 0, 5.8, -1.5, 6, 3.6, 7);
  [-3.8, 3.8].forEach((x) => {
    kit.box('dark', x, 6.4, -1, 1.6, 2.4, 3);
    kit.box('black', x, 9.9, 3.6, 0.9, 0.9, 11, -0.5);
  });
  kit.cyl('dark', 0, 10.4, -4, 0.4, 2.4);
  kit.cyl('white', 0, 12, -4, 2.6, 0.6, 'z');
}
export const TANKS = { tank, lighttank, heavytank, rockettank, aatank };
