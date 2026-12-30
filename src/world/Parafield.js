// Parafield Airport, beside Mawson Lakes: two straight runways, taxiways at both ends back to the
// apron, and on it the tower, hangars and rows of little training planes.
import * as THREE from 'three';

// The runways' west and east ends, and how far north each lies.
const WEST = 3790, EAST = 4370, RUNWAYS = [2700, 2880];
// Where you arrive: the east end of the south runway, looking west along it (east is -x).
export const PARAFIELD_START = { x: EAST - 30, z: RUNWAYS[0], heading: -Math.PI / 2 };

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
  // Everything flat, one mesh a colour: rects of [west, south, width, depth].
  const flat = (rects, colour, y) => {
    const points = [];
    for (const [x, z, w, d] of rects) for (const [u, v] of [[0, 0], [w, d], [w, 0], [0, 0], [0, d], [w, d]]) points.push(x + u, 0, z + v);
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: colour, roughness: 0.85, side: THREE.DoubleSide }));
    m.position.y = y;
    m.receiveShadow = true;
    m.userData.debris = true;
    scene.add(m);
  };
  const ways = [WEST, EAST - 24], north = 3130;
  flat([[3760, north, 640, 155], ...ways.map((x) => [x, RUNWAYS[0], 24, north - RUNWAYS[0]]), [3998, 3285, 24, 15]], 0x8d9298, 0.3);   // apron, taxiways, the drive in
  flat(RUNWAYS.map((z) => [WEST - 10, z - 17, EAST - WEST + 20, 34]), 0x3c4046, 0.34);
  flat(RUNWAYS.flatMap((z) => [
    ...Array.from({ length: 21 }, (_, i) => [WEST + 40 + i * 24, z - 0.8, 12, 1.6]),
    ...[WEST - 4, EAST - 20].flatMap((x) => [-13, -8, -3, 2, 7, 12].map((o) => [x, z + o - 1, 24, 2])),   // threshold stripes
  ]), 0xffffff, 0.4);
  flat(ways.map((x) => [x + 11.3, RUNWAYS[0], 1.4, north - RUNWAYS[0]]), 0xfacc15, 0.38);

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
  // A windsock by the start of the south runway.
  kit = makeKit();
  kit.cyl('grey', 4400, 7, 2760, 0.6, 14);
  [0, 1, 2].forEach((i) => kit.box(i % 2 ? 'white' : 'orange', 4403 + i * 3.4, 12 - i * 0.6, 2760, 3.4, 3 - i * 0.6, 3 - i * 0.6));
  kit.build();
}
