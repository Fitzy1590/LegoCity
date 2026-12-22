// A brick tank: tracks either side, a round turret and one long cannon. Faces +z.
export function tank(kit, color = 'green') {
  [-4.6, 4.6].forEach((x) => {
    kit.box('black', x, 0.6, 0, 2.8, 2.8, 17);
    kit.box('dark', x, 3.4, 0, 3, 0.6, 18);
    for (let z = -7; z <= 7; z += 3.5) kit.cyl('grey', x + Math.sign(x) * 1.45, 1.9, z, 1.2, 0.4, 'x');
  });
  kit.box(color, 0, 2, 0, 6.4, 2.6, 17);
  kit.brick(color, 0, 4.6, -1, 10, 1.2, 14);
  kit.cyl(color, 0, 7.2, -1.5, 4.2, 2.8);
  kit.brick(color, 0, 8.6, -2, 4.6, 0.8, 4.6);
  kit.cyl('dark', 0, 7.4, 6.5, 0.9, 11, 'z');
  kit.cyl('black', 0, 7.4, 12.4, 1.3, 1.6, 'z');
  kit.box('dark', 2.6, 9.4, -4, 0.3, 6, 0.3);       // aerial with a flag
  kit.box('yellow', 3.8, 13.6, -4, 2.2, 1.6, 0.3);
}
