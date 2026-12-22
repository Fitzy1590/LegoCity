import * as THREE from 'three';

// Extra brick trucks, built from the kit so any of them can be painted. All face +z, ground at y 0.

// Chassis and wheels shared by every truck. axles: z positions.
function chassis(kit, axles = [-5.6, -2, 5.6]) {
  kit.box('dark', 0, 1.8, 0, 6, 1.2, 17);
  axles.forEach((z) => [-4.4, 4.4].forEach((x) => kit.wheel(x, 2.4, z, 2.4, 2)));
  [-1, 1].forEach((s) => kit.box('grey', s * 2.8, 2.2, -8.7, 1.6, 0.5, 0.4));
  [-2.8, 2.8].forEach((x) => kit.box('red', x, 2.7, -8.6, 1.4, 0.9, 0.4));
}

// Cab at the front with windows, headlights and a studded roof.
function cab(kit, color) {
  kit.box(color, 0, 3, 5.6, 8.4, 3, 5.6);
  kit.box('glass', 0, 6, 5.8, 7.8, 2.8, 5);
  [-3.9, 3.9].forEach((x) => [3.3, 8.2].forEach((z) => kit.box(color, x, 6, z, 0.7, 2.8, 0.7)));
  kit.brick(color, 0, 8.8, 5.6, 8.4, 0.9, 5.4);
  kit.box('grey', 0, 3.4, 8.5, 5.4, 1.6, 0.4);
  [-3.4, 3.4].forEach((x) => kit.box('lamp', x, 3.5, 8.5, 1.2, 1.2, 0.5));
  kit.box('grey', 0, 2.2, 8.7, 9, 0.9, 1);
}

// Painted sign on both sides and the back of a box body.
function sign(text, background) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 192;
  const g = c.getContext('2d');
  g.fillStyle = background;
  g.fillRect(0, 0, 512, 192);
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '900 86px system-ui, sans-serif';
  g.fillText(text, 256, 100, 480);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3 });
}

function boxTruck(kit, color, group, text, stripe) {
  chassis(kit);
  cab(kit, color);
  kit.box('white', 0, 3, -3, 9, 9, 11);
  kit.box(stripe, 0, 3, -3, 9.1, 1.2, 11.1);
  kit.studs('white', 0, 12, -3, 8, 10);
  const material = sign(text, '#178841');
  [[4.56, -3, Math.PI / 2, 10], [-4.56, -3, -Math.PI / 2, 10], [0, -8.56, Math.PI, 8]].forEach(([x, z, ry, w]) => {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.375), material);
    panel.position.set(x, 8, z);
    panel.rotation.y = ry;
    group.add(panel);
  });
}

function woolies(kit, color = 'green', group) { boxTruck(kit, color, group, 'Woolworths', 'lime'); }

function tipper(kit, color = 'yellow') {
  chassis(kit);
  cab(kit, color);
  kit.box(color, 0, 3.4, -3, 8.6, 0.8, 11);
  [-4, 4].forEach((x) => kit.box(color, x, 4.2, -3, 0.8, 4.4, 11));
  [-8.2, 2.2].forEach((z) => kit.box(color, 0, 4.2, z, 8.6, 4.4, 0.8));
  // A heap of rocks and dirt.
  for (let i = 0; i < 42; i++) {
    kit.brick(i % 3 ? 'brown' : 'dark', ((i * 13) % 11) / 2 - 2.6, 4.2 + (i / 42) * 4, -6.6 + ((i * 7) % 15) / 2, 2, 1.2, 2);
  }
}

function mixer(kit, color = 'orange') {
  chassis(kit);
  cab(kit, color);
  kit.box(color, 0, 3, -3, 8, 1, 11);
  // Drum: rings of growing then shrinking size, tilted up to the back, with stripes.
  [2.2, 3.2, 3.9, 4.2, 3.9, 3.1, 2.1].forEach((r, i) => {
    kit.cyl(i % 2 ? 'white' : color, 0, 6.6 + i * 0.35, 1.4 - i * 1.45, r, 1.5, 'z');
  });
  kit.box('grey', 0, 7.4, -9, 2.6, 0.5, 3, -0.5);
}

function tanker(kit, color = 'red') {
  chassis(kit);
  cab(kit, color);
  kit.cyl('white', 0, 6.6, -3, 3.8, 11, 'z');
  [-7.4, -3, 1.4].forEach((z) => kit.cyl(color, 0, 6.6, z, 3.95, 1, 'z'));
  [-5.2, -0.8].forEach((z) => kit.cyl('grey', 0, 10.6, z, 1, 0.8));
}

function tow(kit, color = 'blue') {
  chassis(kit, [-5.6, 5.6]);
  cab(kit, color);
  kit.brick(color, 0, 3, -3, 8.6, 1.8, 11);
  kit.box('dark', 0, 4.8, -0.5, 2, 3, 2);
  kit.box('yellow', 0, 8.4, -5, 1.2, 1.2, 11, 0.35);
  kit.box('grey', 0, 3, -10.4, 0.4, 7, 0.4);
  kit.box('dark', 0, 2.4, -10, 2.4, 0.8, 1.2);
  [-2.4, 2.4].forEach((x) => kit.cyl('orange', x, 10.4, 5.6, 0.8, 1.2));
}

function icecream(kit, color = 'pink') {
  chassis(kit, [-5.6, 5.6]);
  cab(kit, color);
  kit.box('white', 0, 3, -3, 8.8, 7.4, 11);
  kit.box(color, 0, 3, -3, 8.9, 2.4, 11.1);
  [-4.45, 4.45].forEach((x) => {
    kit.box('glass', x, 6.4, -2.4, 0.2, 2.8, 6);
    for (let z = -5; z <= 0.4; z += 1.2) kit.box(z % 2.4 ? 'white' : color, x * 1.15, 9.4, z, 1.6, 0.4, 1.2);
  });
  // A giant cone on the roof.
  [0.5, 0.9, 1.3, 1.7].forEach((r, i) => kit.cyl('tan', 0, 10.8 + i * 0.9, -3, r, 0.9));
  kit.cyl('pink', 0, 14.4, -3, 2, 1.2);
  kit.cyl('white', 0, 15.5, -3, 1.4, 1.1);
  kit.cyl('red', 0, 16.6, -3, 0.6, 0.9);
}

function ambulance(kit, color = 'white') {
  chassis(kit, [-5.6, 5.6]);
  cab(kit, color);
  kit.brick(color, 0, 3, -3, 9, 7.4, 11);
  [-4.55, 4.55].forEach((x) => {
    kit.box('red', x, 4.6, -3, 0.2, 1.2, 11);
    kit.box('red', x, 6.4, -3, 0.25, 3.4, 1.2);
    kit.box('red', x, 7.5, -3, 0.25, 1.2, 3.4);
  });
  [-2.4, 2.4].forEach((x) => kit.box('blue', x, 9.7, 5.6, 2, 1, 1.4));
}

// Farm tractor: little wheels in front, huge ones behind, an open seat under a yellow roof.
function tractor(kit, color = 'green') {
  kit.box('dark', 0, 2.2, 0.5, 4, 1.6, 13);
  kit.box(color, 0, 3.8, 4, 4.4, 3, 7);
  kit.box('dark', 0, 4, 7.7, 3.6, 2.4, 0.4);
  [-1.4, 1.4].forEach((x) => kit.box('lamp', x, 5.6, 7.7, 0.9, 0.8, 0.4));
  kit.cyl('dark', 1.4, 8.2, 2.4, 0.6, 4.4);
  // Front harvester scoop.
  [-2.8, 2.8].forEach((x) => kit.box('dark', x, 2.6, 8.4, 0.8, 0.8, 4.4));
  kit.box('yellow', 0, 0.8, 11.4, 10, 0.7, 3.4);
  kit.box('yellow', 0, 1.5, 10, 10, 2.8, 0.7);
  [-4.7, 4.7].forEach((x) => kit.box('yellow', x, 1.5, 11.2, 0.6, 2, 2.6));
  kit.box(color, 0, 3.8, -3.6, 6, 1.4, 5.4);
  [-2.7, 2.7].forEach((x) => [-6, -1].forEach((z) => kit.box('dark', x, 8.6, z, 0.4, 7.4, 0.4)));
  kit.brick('yellow', 0, 12.4, -3.5, 7, 0.8, 6.4);
  [-4.6, 4.6].forEach((x) => {
    kit.wheel(x, 4.2, -4, 4.2, 2.6);
    kit.wheel(x * 0.8, 2.2, 5.6, 2.2, 1.6);
    kit.box(color, x, 8.8, -4, 2.8, 0.7, 6);
  });
}

export const TRUCKS = { woolies, tipper, mixer, tanker, tow, icecream, ambulance, tractor };
