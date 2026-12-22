import { heli } from './Ships.js';

// Spec vehicles, all our own designs. face +z, ground at y 0.

// Rescue chopper: the helicopter in orange with white crosses and a winch arm on the side.
export function rescue(kit, color = 'orange', group) {
  heli(kit, color, group);
  [-3.15, 3.15].forEach((x) => { kit.box('white', x, 3, -0.5, 0.2, 3, 3); kit.box('red', x * 1.02, 4, -0.5, 0.2, 1, 2.6); kit.box('red', x * 1.02, 3.2, -0.5, 0.2, 2.6, 0.9); });
  kit.box('grey', 4, 7.4, 1, 2.6, 0.6, 0.6);
  kit.cyl('yellow', 5, 7.4, 1, 0.9, 1.2, 'z');
}

// Lunar rover: an open frame on six fat wheels with a dish and a solar panel.
export function lunar(kit, color = 'white') {
  kit.box('grey', 0, 3, 0, 6, 1, 16);
  [-5.8, 0, 5.8].forEach((z) => [-4.6, 4.6].forEach((x) => { kit.wheel(x, 2.4, z, 2.4, 2.2); kit.box(color, x, 5, z, 2.8, 0.6, 4.6); }));
  kit.box(color, 0, 4, 4.5, 6, 2, 6);
  kit.brick(color, 0, 4, -5, 6, 3, 4);
  [-2, 2].forEach((x) => kit.box('lamp', x, 4.4, 7.7, 1.2, 1, 0.4));
  kit.cyl('grey', -2.4, 9, -6, 0.4, 5);
  kit.cyl(color, -2.4, 12, -6, 2.8, 0.6);
  kit.cyl('orange', -2.4, 12.6, -6, 0.6, 0.8);
  kit.box('blue', 2.4, 9.6, -5, 4, 0.3, 4, -0.4);
  kit.box('grey', 2.4, 7, -5, 0.5, 2.8, 0.5);
}

// Stealth van: low, black and sharp, with a glowing purple strip.
export function stealth(kit, color = 'black') {
  [-4.4, 4.4].forEach((x) => [-5.4, 5.4].forEach((z) => kit.wheel(x, 2.4, z, 2.4, 2)));
  kit.box(color, 0, 2.6, 0, 8.6, 3, 16);
  kit.box(color, 0, 5.6, -2, 8, 4, 11);
  kit.box(color, 0, 5.6, 4.8, 7.6, 2.2, 2.6);
  kit.box(color, 0, 2.6, 8.6, 7, 1.6, 1.4);
  kit.box('glass', 0, 7.8, 4, 7, 1.6, 1.2, -0.5);
  [-4.35, 4.35].forEach((x) => kit.box('purple', x, 4.6, 0, 0.2, 0.6, 15));
  [-2.8, 2.8].forEach((x) => { kit.box('red', x, 4, -8.1, 1.6, 0.8, 0.3); kit.box('lamp', x, 3.4, 9.35, 1.6, 0.6, 0.3); });
  kit.box('dark', 0, 9.6, -3, 5, 0.6, 7);
}

// Delivery van for the parcel round: a yellow box van with a rack on the roof.
export function courier(kit, color = 'yellow') {
  [-4.4, 4.4].forEach((x) => [-5, 5].forEach((z) => kit.wheel(x, 2.4, z, 2.4, 2)));
  kit.box('dark', 0, 2.4, 0, 8, 1.4, 16);
  kit.box(color, 0, 5.6, -2.5, 8.6, 6.4, 11);
  kit.box(color, 0, 4.4, 5.6, 8.4, 4, 5);
  kit.box('glass', 0, 7.6, 5.4, 7.8, 2.4, 4);
  [-4.35, 4.35].forEach((x) => { kit.box('red', x, 5.4, -2.5, 0.2, 1.6, 11); kit.box('white', x, 7, -2.5, 0.2, 2.6, 3.4); });
  [-2.8, 2.8].forEach((x) => kit.box('lamp', x, 3.6, 8.2, 1.4, 0.8, 0.3));
  kit.box('grey', 0, 9, -2.5, 7, 0.4, 9);
}
