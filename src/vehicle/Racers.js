// The RACE garage section: twenty-one race, sports and toy stunt cars of our own design, all faster than
// everything else on the road. +z forward, road at y 0.

const pair = (kit, r, width, x, z) => [-x, x].forEach((s) => kit.wheel(s, r, z, r, width));
const both = (x, fn) => [-x, x].forEach(fn);
const lights = (kit, x, y, front, back) => both(x, (s) => { kit.box('lamp', s, y, front, 1.6, 0.5, 0.3); kit.box('red', s, y, back, 1.8, 0.5, 0.3); });
const wing = (kit, color, w, y, z, foot) => {
  both(w * 0.3, (s) => kit.box('black', s, foot, z, 0.4, y - foot, 0.6));
  kit.box(color, 0, y, z, w, 0.45, 2);
  both(w / 2, (s) => kit.box(color, s, y - 0.5, z, 0.35, 1.5, 2.2));
};

// Single-seater: thin body, wheels out in the open.
function formula(kit, color, trim, nose) {
  pair(kit, 1.9, 1.8, 4, 5.6);
  pair(kit, 2.3, 2.6, 3.9, -5.6);
  kit.box('black', 0, 1, 0, 3, 0.5, 14);
  kit.box(color, 0, 1.5, -2.5, 3.6, 2, 8);
  kit.box(color, 0, 1.5, 3.5, 2.2, 1.5, 4);
  kit.box(color, 0, 1.6, 7, nose, 0.9, 3);
  both(2.4, (s) => kit.box(color, s, 1.3, -2, 1.4, 1.5, 5));
  kit.box(trim, 0, 3.5, -4.5, 1.8, 2, 3.5);
  kit.box('black', 0, 3.5, 0, 2.4, 0.5, 2.4);
  kit.box(trim, 0, 0.9, 8.4, 9, 0.4, 1.6);
  both(4.5, (s) => kit.box(color, s, 0.9, 8.4, 0.35, 1.2, 1.8));
  wing(kit, trim, 7, 5.6, -7.8, 2.5);
  [-8].forEach((z) => kit.box('red', 0, 2, z, 1, 0.6, 0.4));
}

// Closed two-seater: wide low body, cab at cz, optional tail wing and fin.
function coupe(kit, color, trim, { len = 17, belt = 3.6, roof = 6, cab = 6, cz = -1, r = 2.1, wingAt = 0, fin = false, nose = 2.6, wide = 8.4 }) {
  const half = len / 2;
  pair(kit, r, 1.8, wide / 2 - 0.3, half - 3);
  pair(kit, r, 2.1, wide / 2 - 0.2, -half + 3);
  kit.box('black', 0, 0.9, 0, wide - 1.6, 0.8, len);
  kit.box(color, 0, 1.7, -0.8, wide, belt - 1.7, len - 4);
  kit.box(color, 0, 1.7, half - 1.8, wide - 0.6, nose - 1.7, 3.6);
  kit.box(color, 0, nose, half - 3.2, wide - 1, (belt - nose) * 0.6, 2.4);
  kit.box(color, 0, 1.7, -half + 0.8, wide, belt - 2, 1.6);
  kit.box('glass', 0, belt, cz, wide - 2.2, roof - belt - 0.4, cab);
  kit.box('glass', 0, belt, cz + cab / 2 + 0.8, wide - 2.4, (roof - belt) * 0.5, 1.6);
  kit.box(color, 0, roof - 0.4, cz - 0.4, wide - 2, 0.5, cab - 1.2);
  kit.box(color, 0, belt, cz - cab / 2 - 1, wide - 2.4, (roof - belt) * 0.55, 2);
  kit.box(trim, 0, belt + 0.02, half - 3.4, 1.6, 0.2, 4);
  both(wide / 2, (s) => { kit.box(trim, s, 2, 0, 0.2, 0.7, len - 7); kit.box('black', s, 2.6, -2.5, 0.25, belt - 2.9, 2); });
  lights(kit, wide / 2 - 1.6, nose - 0.6, half + 0.05, -half - 0.05);
  if (wingAt) wing(kit, trim, wide, wingAt, -half + 1, belt - 0.5);
  if (fin) kit.box(color, 0, belt, -half + 3, 0.4, roof - belt + 0.4, 4);
}

export function racearrow(kit, color = 'red') { formula(kit, color, 'white', 2); }
export function racecomet(kit, color = 'blue') { formula(kit, color, 'yellow', 3.4); kit.box('yellow', 0, 5.4, -3.5, 0.5, 1.4, 2); }
export function racefalcon(kit, color = 'white') { coupe(kit, color, 'blue', { len: 19, belt: 3.2, roof: 5.6, cab: 4.5, cz: 1, wingAt: 6, fin: true, nose: 2.2, wide: 9 }); }
export function racebolt(kit, color = 'yellow') { coupe(kit, color, 'black', { belt: 3.4, roof: 5.6, cab: 5, cz: 0, nose: 2.2 }); }
export function raceblaze(kit, color = 'orange') { coupe(kit, color, 'black', { belt: 3.8, roof: 6.4, cab: 5.5, cz: -2.5, wingAt: 6.4, nose: 2.8 }); }
export function racethunder(kit, color = 'purple') { coupe(kit, color, 'lime', { len: 18, belt: 3.8, roof: 6.2, wingAt: 8, wide: 9 }); }
export function racebruiser(kit, color = 'black') {
  coupe(kit, color, 'white', { len: 18.5, belt: 4.4, roof: 7, cab: 5.5, cz: -2.5, r: 2.4, nose: 3.8 });
  kit.box('grey', 0, 4.4, 4.5, 2.6, 1.2, 2.4);   // blower through the bonnet
  kit.box('black', 0, 5.6, 4.8, 2.2, 0.5, 1.6);
}
export function racerally(kit, color = 'white') {
  coupe(kit, color, 'red', { len: 15, belt: 4.4, roof: 7.6, cab: 6.5, cz: -1.5, r: 2.3, wingAt: 8.4, nose: 3.4 });
  [-2.4, -0.8, 0.8, 2.4].forEach((x) => kit.box('lamp', x, 3.4, 7.7, 1.1, 1.1, 0.4));   // night lamps
  both(3, (s) => kit.box('black', s, 0.6, -7.6, 1.8, 2, 0.3));
}
export function racestocker(kit, color = 'lime') {
  coupe(kit, color, 'blue', { len: 18, belt: 4.2, roof: 6.8, cab: 6, wingAt: 0, nose: 3.2 });
  both(4.25, (s) => kit.box('white', s, 2.2, 0, 0.2, 1.8, 3));   // number panels
  kit.box('white', 0, 6.82, -1.4, 3, 0.15, 3);
  kit.box('black', 0, 4.2, -8.4, 8.4, 0.9, 0.3);
}
export function racezoom(kit, color = 'blue') { coupe(kit, color, 'white', { len: 13.5, belt: 4.4, roof: 7.6, cab: 6, cz: -1.8, r: 2, nose: 3.4, wide: 8 }); }
export function raceslider(kit, color = 'green') {
  coupe(kit, color, 'orange', { len: 16.5, belt: 3.8, roof: 6.4, cab: 5, cz: -1.8, wingAt: 6.8, nose: 2.8, wide: 9.2 });
  both(4.7, (s) => kit.box('black', s, 1.1, 0, 0.6, 0.4, 9));
}
export function racespeedster(kit, color = 'red') {
  pair(kit, 2.1, 1.8, 3.9, 5.4);
  pair(kit, 2.1, 2, 4, -5.2);
  kit.box('black', 0, 1, 0, 6.8, 0.8, 16.5);
  kit.box(color, 0, 1.8, 4.6, 8.2, 1.8, 7.4);
  kit.box(color, 0, 1.8, -5.4, 8.4, 2, 5.6);
  both(3.7, (s) => kit.box(color, s, 1.8, -0.9, 1, 1.8, 3.6));
  kit.box('tan', 0, 1.8, -0.9, 6.4, 0.4, 3.6);
  kit.box('glass', 0, 3.6, 1.3, 6.4, 1.6, 0.3);
  both(1.8, (s) => kit.box(color, s, 3.8, -3.6, 1.8, 1.2, 2.6));   // humps behind the seats
  kit.box('white', 0, 3.62, 4.6, 1.8, 0.15, 7.4);
  lights(kit, 2.8, 2.6, 8.35, -8.25);
}
export function racehotrod(kit, color = 'purple') {
  pair(kit, 1.7, 1.2, 3.8, 6.4);
  pair(kit, 3, 2.8, 4.2, -4.6);
  kit.box('black', 0, 1.2, 0.5, 3.4, 0.8, 15);
  kit.box(color, 0, 2, -4, 5.4, 2.6, 5);
  kit.box(color, 0, 2, -6.8, 5.4, 5, 0.8);
  kit.box('tan', 0, 4.6, -5.2, 4.4, 0.3, 2);
  kit.box('grey', 0, 2, 2.6, 2.8, 2.2, 6);
  kit.box(color, 0, 2, 6, 3, 2.4, 1);
  both(1.9, (s) => [0.8, 2.2, 3.6, 5].forEach((z) => kit.box('grey', s, 3.6, z, 1.2, 0.5, 0.7)));   // side pipes
  kit.box('black', 0, 4.2, 2.6, 2, 1.2, 2);
  both(2.2, (s) => kit.box('orange', s, 2.6, -3.5, 1.1, 0.8, 4));
}
export function racedragster(kit, color = 'orange') {
  pair(kit, 1.3, 0.7, 2.4, 11);
  pair(kit, 3.4, 3.2, 3.6, -6.5);
  kit.box('black', 0, 1.2, 2, 1.8, 0.7, 19);
  kit.box(color, 0, 1.9, 6, 2, 0.9, 10);
  kit.box(color, 0, 1.9, -2, 3, 2.4, 6);
  kit.box('grey', 0, 2, -7, 3, 3, 3);
  both(2, (s) => [-7.8, -6.6].forEach((z) => kit.box('grey', s, 4.4, z, 0.6, 1.6, 0.6)));
  wing(kit, color, 8, 8.4, -10, 3);
  kit.box(color, 0, 1, 11.6, 5, 0.35, 1.2);
}
export function racestreak(kit, color = 'yellow') {
  pair(kit, 1.8, 1.4, 2.8, 6);
  pair(kit, 1.8, 1.4, 2.8, -6);
  kit.box(color, 0, 1.4, 0, 4.6, 2.6, 16);
  kit.box(color, 0, 1.7, 9, 3.4, 1.8, 2.4);
  kit.box('red', 0, 2, 10.8, 1.8, 1.2, 1.4);
  kit.box(color, 0, 1.7, -9, 3, 2, 2.2);
  kit.box('glass', 0, 4, 1, 2.6, 1.4, 4);
  kit.box('red', 0, 4, -6, 0.5, 4, 4);
  kit.box('grey', 0, 2, -10.4, 2.2, 1.4, 0.8);
  both(3, (s) => { kit.box(color, s, 3.6, 6, 1.8, 0.4, 3.4); kit.box(color, s, 3.6, -6, 1.8, 0.4, 3.4); });
}

// The toy stunt cars of Race Car City: big back wheels, bright paint, something silly on top.
function toyCar(kit, color, trim, { front = 1.8, rear = 3, len = 16 } = {}) {
  const half = len / 2;
  pair(kit, front, 1.6, 4, half - 2.6);
  pair(kit, rear, 2.8, 4.4, -half + 3.2);
  kit.box('grey', 0, 1.1, 0, 5.6, 0.7, len);
  kit.box(color, 0, 1.8, -1.5, 6.4, 2.4, len - 5);
  kit.box(color, 0, 1.8, half - 2.6, 5, 1.6, 4.4);
  kit.box(trim, 0, 4.22, -1.5, 1.4, 0.2, len - 5);
  lights(kit, 1.6, 2.4, half - 0.35, -half + 0.9);
}
export function raceflame(kit, color = 'red') {
  toyCar(kit, color, 'yellow', { rear: 3.4 });
  kit.box('glass', 0, 4.2, -3, 4.6, 2.2, 4);
  kit.box(color, 0, 6.4, -3.4, 4.8, 0.5, 3.4);
  both(3.25, (s) => [['yellow', 3.5, 2.6, 4], ['orange', 1, 2.2, 3.4], ['yellow', -1.4, 1.8, 2.4]].forEach(([c, z, y, l]) => kit.box(c, s, y, z, 0.2, 1.2, l)));
  [1, 3].forEach((z) => kit.box('grey', 0, 4.2, z, 2.4, 1.3, 1.2));
}
export function racejet(kit, color = 'blue') {
  toyCar(kit, color, 'white', { len: 18 });
  kit.box('glass', 0, 4.2, 0.5, 3.6, 1.8, 4.5);
  both(3.6, (s) => { kit.cyl('grey', s, 4.4, -5, 1.5, 7, 'z'); kit.cyl('black', s, 4.4, -8.7, 1.1, 0.5, 'z'); kit.cyl('orange', s, 4.4, -9, 0.7, 0.4, 'z'); });
  kit.box(color, 0, 4.2, -6, 0.5, 4.4, 3.4);
  kit.box('red', 0, 2.2, 9.2, 3, 1, 1);
}
export function racescorpion(kit, color = 'black') {
  toyCar(kit, color, 'lime', {});
  kit.box('glass', 0, 4.2, 1, 4.4, 2, 4);
  [[4.2, -6], [5.8, -7.2], [7.6, -7.4], [9.2, -6.4], [10, -4.6]].forEach(([y, z], i) => kit.box(i % 2 ? 'lime' : color, 0, y, z, 2.4 - i * 0.2, 1.8, 2));
  kit.box('red', 0, 9.4, -3.2, 0.9, 0.9, 1.6);
  both(2.6, (s) => { kit.box(color, s, 2, 9, 1.2, 1, 3.4); kit.box('lime', s * 0.72, 2, 10.4, 1.2, 0.9, 1.2); });
}
export function racefang(kit, color = 'green') {
  toyCar(kit, color, 'yellow', { rear: 3.2, len: 17 });
  kit.box('glass', 0, 4.2, -4, 4.6, 2, 4);
  kit.box(color, 0, 3.4, 5.6, 5.6, 1.6, 5);   // the snout
  both(1.6, (s) => { kit.box('white', s, 5, 6.4, 1.4, 1.4, 1.4); kit.box('black', s, 5.3, 7.2, 0.7, 0.7, 0.3); });
  [-2, -0.7, 0.7, 2].forEach((x) => kit.box('white', x, 2.4, 8.7, 0.7, 1.1, 0.5));
  [-1, -3].forEach((z, i) => kit.box('orange', 0, 6.2 - i * 0.4, z - 5, 0.8, 1.4, 1.4));
}
export function racebubble(kit, color = 'purple') {
  toyCar(kit, color, 'white', { front: 2.4, rear: 2.8, len: 14 });
  kit.cyl('glass', 0, 6, -1.5, 3, 3.6);
  kit.cyl('glass', 0, 8.1, -1.5, 2, 0.8);
  kit.box('grey', 0, 8.5, -1.5, 0.4, 2, 0.4);
  kit.box('red', 0, 10.5, -1.5, 1.2, 1.2, 1.2);
}
export function racezap(kit, color = 'yellow') {
  toyCar(kit, color, 'black', { len: 18 });
  kit.box('glass', 0, 4.2, 0, 4, 1.8, 4);
  both(3.3, (s) => [[4, 3], [1.4, 2.2], [-1.2, 1.4]].forEach(([z, y]) => kit.box('black', s, y, z, 0.2, 0.9, 3)));
  wing(kit, color, 9, 7.6, -7.6, 4);
  both(4.7, (s) => kit.box('black', s, 6.2, -7.6, 0.3, 2.8, 3));
}

export const RACERS = { raceflame, racejet, racescorpion, racefang, racebubble, racezap, racearrow, racecomet, racefalcon, racebolt, raceblaze, racethunder, racebruiser, racerally, racestocker, racezoom, raceslider, racespeedster, racehotrod, racedragster, racestreak };

// type: [name, top speed against an ordinary car, length in metres, length in units]
export const RACE_SPECS = {
  racearrow: ['ARROW', 1.8, 5.2, 17], racecomet: ['COMET', 1.75, 5.2, 17], racefalcon: ['FALCON', 1.8, 5, 19], racebolt: ['BOLT', 1.7, 4.5, 17],
  raceblaze: ['BLAZE', 1.65, 4.5, 17], racethunder: ['THUNDER', 1.65, 4.6, 18], racebruiser: ['BRUISER', 1.5, 4.9, 18.5], racerally: ['RALLY', 1.45, 4.2, 15],
  racestocker: ['STOCKER', 1.6, 5, 18], racezoom: ['ZOOM', 1.4, 3.8, 13.5], raceslider: ['SLIDER', 1.55, 4.5, 16.5], racespeedster: ['SPEEDSTER', 1.55, 4.4, 16.5],
  racehotrod: ['HOT ROD', 1.5, 4.2, 15.5], racedragster: ['DRAGSTER', 1.9, 7.5, 23], racestreak: ['STREAK', 1.9, 6.5, 22],
  raceflame: ['FLAME', 1.7, 4.4, 16], racejet: ['TWIN JET', 1.8, 5, 18], racescorpion: ['SCORPION', 1.6, 4.6, 17],
  racefang: ['FANG', 1.6, 4.7, 17], racebubble: ['BUBBLE', 1.45, 3.9, 14], racezap: ['ZAP', 1.75, 5, 18],
};
