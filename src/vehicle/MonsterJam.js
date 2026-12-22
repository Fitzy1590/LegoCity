// The monster truck series: huge tyres and a character body, built from our own bricks.
// All face +z, ground at y 0.

// Shared running gear: axles, shocks in the frame colour and huge tyres with coloured rims.
function rig(kit, frame, rim) {
  kit.box('dark', 0, 4.4, 0, 4, 1.2, 13);
  [-5, 5].forEach((z) => kit.cyl('grey', 0, 4, z, 0.6, 10, 'x'));
  [-2.6, 2.6].forEach((x) => [-4.6, 4.6].forEach((z) => kit.cyl(frame, x, 5.2, z, 0.8, 2.6)));
  [-3.4, 3.4].forEach((x) => kit.box(frame, x, 5.4, 0, 0.6, 0.8, 14));
  [-6.2, 6.2].forEach((x) => [-5.4, 5.4].forEach((z) => {
    kit.wheel(x, 4.2, z, 4.2, 3.4);
    kit.cyl(rim, x + Math.sign(x) * 1.9, 4.2, z, 2.1, 0.4, 'x');
  }));
}

// Body shell with a cab: every truck in the series starts from this.
function shell(kit, color) {
  kit.box(color, 0, 6.4, 0, 8.4, 2.4, 15);
  kit.brick(color, 0, 8.8, 4.8, 8, 0.8, 5);
  kit.box('glass', 0, 8.8, -0.6, 6.6, 2.4, 4.6);
  [-3.6, 3.6].forEach((x) => [-2.9, 1.7].forEach((z) => kit.box(color, x, 8.8, z, 0.7, 2.4, 0.7)));
  kit.brick(color, 0, 11.2, -0.8, 7.6, 0.8, 4.8);
}

const eyes = (kit, y, z) => [-2.2, 2.2].forEach((x) => { kit.box('white', x, y, z, 1.8, 1.4, 0.4); kit.box('black', x, y + 0.2, z + 0.3, 0.7, 0.8, 0.2); });
const teeth = (kit, y, z, color = 'white') => { for (let x = -3; x <= 3; x += 1.2) kit.box(color, x, y, z, 0.7, 1, 0.5); };

// Orange bull: yellow horns and a toothy grin.
function eltoro(kit, color = 'orange') {
  rig(kit, 'yellow', 'yellow');
  shell(kit, color);
  eyes(kit, 8.2, 7.6);
  kit.box('black', 0, 6.4, 7.6, 7.6, 1.4, 0.3);
  teeth(kit, 6.8, 7.8);
  [-1, 1].forEach((s) => {
    kit.box('yellow', s * 4.8, 11, 1, 2.6, 1.2, 1.2);
    kit.box('yellow', s * 6, 12.2, 1, 1.1, 2.4, 1.1);
    kit.box('tan', s * 6, 14.6, 1, 0.7, 1.2, 0.7);
  });
  kit.cyl('grey', 0, 7.4, 8, 0.9, 0.4, 'z');   // nose ring
}

// Graveyard digger: black and purple, bright green frame and wheels.
function gravedigger(kit, color = 'black') {
  rig(kit, 'lime', 'lime');
  shell(kit, color);
  [-4.3, 4.3].forEach((x) => {
    kit.box('purple', x, 6.6, 0, 0.2, 2, 14);
    [-5, -2, 4].forEach((z) => { kit.box('grey', x * 1.03, 7, z, 0.2, 1.6, 1.4); kit.box('grey', x * 1.03, 8.4, z, 0.2, 0.5, 0.8); });
  });
  kit.box('purple', 0, 9.7, 4.8, 8.1, 0.2, 2);
  [-2.2, 2.2].forEach((x) => kit.box('lamp', x, 7.6, 7.6, 1.4, 1, 0.4));
  [-2.4, -0.8, 0.8, 2.4].forEach((x) => kit.cyl('lime', x, 12.6, 1.2, 0.5, 0.8, 'z'));
}

// Spotty dog: white with black spots, floppy ears, a tail and a red collar.
function dalmatian(kit, color = 'white') {
  rig(kit, 'red', 'red');
  shell(kit, color);
  eyes(kit, 8.4, 7.6);
  kit.box('black', 0, 7.2, 7.8, 2, 1.2, 0.8);
  kit.box('pink', 0, 5.4, 7.8, 1.4, 1.8, 0.4);
  [-4.3, 4.3].forEach((x) => [[-5.5, 6.8], [-2.6, 7.8], [1, 6.8], [4.6, 7.6]].forEach(([z, y]) => kit.box('black', x, y, z, 0.2, 1.2, 1.4)));
  [[-2, 5], [2.4, 3.6], [1.6, -6], [-2.6, -4.6]].forEach(([x, z]) => kit.box('black', x, z > 0 ? 9.7 : 8.9, z, 1.4, 0.2, 1.2));
  [[-2, -1.6], [1.8, 0.4]].forEach(([x, z]) => kit.box('black', x, 12, z, 1.4, 0.3, 1.2));
  [-4.4, 4.4].forEach((x) => kit.box('black', x, 9, 1.2, 0.8, 3.4, 2.4));   // ears
  kit.box('red', 0, 8.8, 2.3, 8.6, 0.8, 0.8);                               // collar
  kit.box('white', 0, 8.4, -7.8, 1, 4.6, 1);
  kit.box('black', 0, 13, -7.8, 1.1, 1.2, 1.1);
}

// Blue shark: tall fin, side fins, a tail and rows of teeth.
function megalodon(kit, color = 'blue') {
  rig(kit, 'grey', 'blue');
  shell(kit, color);
  [-4.3, 4.3].forEach((x) => kit.box('white', x, 6.4, 0, 0.2, 1, 15));
  eyes(kit, 8.6, 7.6);
  kit.box('red', 0, 6.4, 7.6, 7.8, 2, 0.3);
  teeth(kit, 7.5, 7.9);
  teeth(kit, 6.2, 7.9);
  for (let i = 0; i < 5; i++) kit.box(color, 0, 12 + i * 0.9, -0.2 - i * 0.6, 0.9, 0.9, 4.4 - i * 0.8);
  [-1, 1].forEach((s) => kit.box(color, s * 5.6, 7.4, 0, 3, 0.6, 3, 0, 0, -s * 0.35));
  kit.box(color, 0, 8, -8.2, 1.4, 2, 2);
  kit.box(color, 0, 9.4, -9.4, 0.8, 4.6, 1.6, -0.5);
}

// Red dragon: orange wings, a horn, spikes down its back and a tail.
function dragon(kit, color = 'red') {
  rig(kit, 'orange', 'red');
  shell(kit, color);
  eyes(kit, 8.4, 7.6);
  kit.box('black', 0, 6.4, 7.6, 7, 1.2, 0.3);
  teeth(kit, 6.6, 7.8);
  [-2.4, 2.4].forEach((x) => kit.cyl('black', x, 10, 7.2, 0.5, 0.8));   // nostrils
  [0, 1, 2].forEach((i) => kit.box('yellow', 0, 12 + i * 0.9, 1.4 + i * 0.3, 1.4 - i * 0.4, 0.9, 1.4 - i * 0.4));
  [-6.4, -4.4].forEach((z) => kit.box('yellow', 0, 8.8, z, 0.8, 1.6, 1.2));
  [-1, 1].forEach((s) => {
    for (let i = 0; i < 3; i++) kit.box('orange', s * (5 + i * 2), 9.6 + i * 1.2, -2.4 - i * 0.8, 2.4, 0.5, 5 - i * 1.2, 0, 0, s * 0.5);
  });
  kit.box(color, 0, 7, -8.6, 1.8, 1.4, 3);
  kit.box('yellow', 0, 7.2, -10.8, 1.2, 1, 1.6);
}

// Green dinosaur: a big head with jaws out front, plates down the back and a long tail.
function dino(kit, color = 'green') {
  rig(kit, 'dark', 'lime');
  shell(kit, color);
  kit.brick(color, 0, 8, 9, 6, 2.4, 4);
  kit.box(color, 0, 5.6, 9, 5.4, 1, 3.6);
  teeth(kit, 7, 10.8);
  [-3.05, 3.05].forEach((x) => { kit.box('white', x, 9, 9.4, 0.3, 1.2, 1.2); kit.box('black', x * 1.06, 9.2, 9.6, 0.2, 0.7, 0.6); });
  [-6.8, -4.8, -2.8].forEach((z) => kit.box('orange', 0, 8.8, z, 0.6, 2.2, 1.4));
  [1.6, 0, -1.6].forEach((z) => kit.box('orange', 0, 12.8, z - 0.8, 0.6, 1.4, 1));
  [0, 1, 2].forEach((i) => kit.box(color, 0, 7.6 + i * 0.5, -8.4 - i * 1.8, 3 - i * 0.8, 1.8 - i * 0.4, 2.2));
}

// Pink unicorn: golden horn, rainbow mane and tail.
function unicorn(kit, color = 'pink') {
  rig(kit, 'white', 'purple');
  shell(kit, color);
  eyes(kit, 8.2, 7.6);
  kit.box('white', 0, 6.4, 7.7, 4, 1.6, 0.6);
  [0, 1, 2, 3].forEach((i) => kit.cyl(i % 2 ? 'white' : 'yellow', 0, 12.6 + i, 1.4, 0.8 - i * 0.18, 1));
  [-2.8, 2.8].forEach((x) => kit.box('white', x, 12, 0.6, 1, 1.8, 0.8));
  ['red', 'orange', 'yellow', 'lime', 'blue', 'purple'].forEach((c, i) => {
    kit.box(c, 0, 12, -0.2 - i * 0.55, 1.4, 1.6, 0.55);
    kit.box(c, -1.8 + i * 0.72, 7.4, -8.4, 0.7, 4, 1.2);
  });
}

// Sheriff: black and white with a light bar, a bull bar and a gold star.
function sheriff(kit, color = 'black') {
  rig(kit, 'grey', 'white');
  shell(kit, color);
  [-4.3, 4.3].forEach((x) => { kit.box('white', x, 6.6, -0.6, 0.2, 2, 6); kit.box('yellow', x * 1.04, 7, -0.6, 0.2, 1.2, 1.2); });
  kit.box('white', 0, 9.7, 4.8, 3, 0.2, 5);
  kit.box('red', -1.6, 12.2, -0.8, 2.6, 0.9, 1.4);
  kit.box('blue', 1.6, 12.2, -0.8, 2.6, 0.9, 1.4);
  [-3, 0, 3].forEach((x) => kit.box('grey', x, 5.4, 8.2, 0.6, 3.4, 0.6));
  kit.box('grey', 0, 8.4, 8.2, 7.6, 0.6, 0.6);
  [-3, 3].forEach((x) => kit.box('lamp', x, 7.4, 7.6, 1.4, 1, 0.4));
}

// Fire monster: red with flames down the sides, a water cannon and a ladder.
function firemonster(kit, color = 'red') {
  rig(kit, 'grey', 'yellow');
  shell(kit, color);
  [-4.3, 4.3].forEach((x) => [5.6, 3, 0.4].forEach((z, i) => {
    kit.box('orange', x, 6.6, z, 0.2, 2 - i * 0.4, 2);
    kit.box('yellow', x * 1.03, 6.8, z + 0.3, 0.2, 1.2 - i * 0.2, 1);
  }));
  [-1.4, 1.4].forEach((x) => kit.box('grey', x, 10, -5, 0.4, 0.4, 5));
  [-7, -5.8, -4.6, -3.4].forEach((z) => kit.box('grey', 0, 10, z, 3.2, 0.3, 0.3));
  kit.cyl('grey', 0, 12.6, 1, 0.8, 1);
  kit.cyl('dark', 0, 13.4, 2.4, 0.6, 3, 'z');
  [-2.2, 2.2].forEach((x) => kit.box('lamp', x, 7.4, 7.6, 1.4, 1, 0.4));
}

export const JAM = { eltoro, gravedigger, dalmatian, megalodon, dragon, dino, unicorn, sheriff, firemonster };
// Everything with huge tyres: bouncy on its springs, and it rolls right over traffic.
export const MONSTERS = ['monster', ...Object.keys(JAM)];
