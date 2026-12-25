// Parafield Airport, beside Mawson Lakes: the four real runways, to the same scale as the town
// (world/Mawson.js), with the tower, hangars and rows of little training planes.
// Runway ends from OpenStreetMap data (© OpenStreetMap contributors, ODbL, openstreetmap.org/copyright).
import * as THREE from 'three';

// [x1, z1, x2, z2] on the game's ground: 03R, 08L, 08R, 03L.
const RUNWAYS = [[4009, 2714, 3773, 3153], [4361, 3087, 3984, 3122], [4414, 2998, 4023, 3033], [4154, 2624, 3894, 3107]];
// Where you arrive: the east-going end of the south runway, looking along it.
export const PARAFIELD_START = { x: 4400, z: 2999, heading: Math.atan2(4023 - 4414, 3033 - 2998) };

const lightPlane = (kit, x, z, colour) => {
  kit.box('white', x, 2, z, 3, 3, 12);
  kit.box(colour, x, 3, z + 1, 17, 0.6, 3.4);
  kit.box('white', x, 3.4, z - 5.5, 6, 0.4, 1.8);
  kit.box(colour, x, 3.4, z - 5.8, 0.4, 3.4, 1.8);
  kit.box('glass', x, 5, z + 2, 2.6, 1.6, 3);
  kit.box('black', x, 2, z + 6.4, 4, 0.6, 0.3);
  [-2, 2].forEach((u) => kit.cyl('black', x + u, 1, z + 1, 1, 0.8, 'x'));
};

export function parafield(scene, makeKit, solid) {
  // Runways lie flat, one mesh for the tarmac and one for the centre dashes.
  const flat = (rects, colour, y) => {
    const points = [];
    for (const [ax, az, ux, uz, len, width] of rects) {
      const h = width / 2, c = [[0, -h], [len, -h], [len, h], [0, h]].map(([u, v]) => [ax + ux * u - uz * v, az + uz * u + ux * v]);
      for (const i of [0, 2, 1, 0, 3, 2]) points.push(c[i][0], 0, c[i][1]);
    }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: colour, roughness: 0.85, side: THREE.DoubleSide }));
    m.position.y = y;
    m.receiveShadow = true;
    m.userData.debris = true;
    scene.add(m);
  };
  const strips = RUNWAYS.map(([ax, az, bx, bz]) => { const len = Math.hypot(bx - ax, bz - az); return [ax, az, (bx - ax) / len, (bz - az) / len, len]; });
  flat(strips.map((s) => [...s, 30]), 0x3c4046, 0.34);
  flat(strips.flatMap(([ax, az, ux, uz, len]) => Array.from({ length: Math.floor((len - 20) / 24) }, (_, i) => [ax + ux * (12 + i * 24), az + uz * (12 + i * 24), ux, uz, 12, 1.6])), 0xffffff, 0.4);

  // Terminal and control tower, north of the runways.
  let kit = makeKit();
  kit.box('white', 4010, 0, 3240, 60, 12, 22);
  kit.box('glass', 4010, 3, 3228.6, 50, 6, 0.6);
  kit.cyl('white', 3930, 18, 3220, 4, 36);
  kit.box('glass', 3930, 36, 3220, 13, 6, 13);
  kit.box('red', 3930, 42, 3220, 15, 2, 15);
  kit.build();
  solid(4010, 3240, 60, 22, 12);
  solid(3930, 3220, 8, 8, 44);
  // Hangars, open to the south.
  [4090, 4160, 4230, 4300].forEach((x, i) => {
    const k = makeKit();
    [-22, 22].forEach((u) => k.box('grey', x + u, 0, 3240, 3, 14, 32));
    k.box('grey', x, 0, 3255, 47, 14, 2);
    for (let n = 0; n < 3; n++) k.box(i % 2 ? 'blue' : 'red', x, 14 + n * 2, 3240, 50 - n * 14, 2, 34);
    k.build();
    [-22, 22].forEach((u) => solid(x + u, 3240, 3, 32, 20));
    solid(x, 3255, 47, 2, 20);
  });
  // Training planes parked in two rows.
  kit = makeKit();
  for (let i = 0; i < 16; i++) {
    const x = 4090 + (i % 8) * 28, z = i < 8 ? 3160 : 3195;
    lightPlane(kit, x, z, ['red', 'blue', 'yellow', 'lime'][i % 4]);
    solid(x, z, 6, 12, 5);
  }
  kit.build();
  // A sign-sized windsock by the start of the south runway.
  kit = makeKit();
  kit.cyl('grey', 4380, 7, 2968, 0.6, 14);
  [0, 1, 2].forEach((i) => kit.box(i % 2 ? 'white' : 'orange', 4383 + i * 3.4, 12 - i * 0.6, 2968, 3.4, 3 - i * 0.6, 3 - i * 0.6));
  kit.build();
}
