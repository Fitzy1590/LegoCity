// The brick T-rex: sculpted from smooth shapes, then built as small studded bricks, the way the big
// display set is. Faces +z and stands about 27 units tall at size 1.

// Each shape is a tapering tube from a to b with radius r0 to r1. Points are [side, up, forward].
const SHAPES = [
  [[0, 15, -5], [0, 16, 5], 4.6, 4.4],        // body
  [[0, 15.5, -6], [0, 14, -15], 3.8, 2.2],    // tail
  [[0, 14, -15], [0, 17, -25], 2.2, 0.7],
  [[0, 16, 5], [0, 21, 10], 3.6, 2.9],        // neck
  [[0, 22, 10], [0, 22, 17], 3.4, 2.1],       // skull
  [[0, 18.6, 10], [0, 16.8, 16], 2, 1.1],     // lower jaw, open
  [[-3.6, 14, -2], [-4.2, 8, 1.5], 3, 1.8],   // legs
  [[3.6, 14, -2], [4.2, 8, -3.5], 3, 1.8],
  [[-4.2, 8, 1.5], [-4.2, 1.5, -0.5], 1.6, 1.3],
  [[4.2, 8, -3.5], [4.2, 1.5, -4], 1.6, 1.3],
  [[-4.2, 1, -0.5], [-4.2, 1, 4], 1.4, 1.1],  // feet
  [[4.2, 1, -4], [4.2, 1, 0.5], 1.4, 1.1],
  [[-3.4, 14, 6], [-3.8, 11, 8], 1, 0.8],     // little arms
  [[-3.8, 11, 8], [-3.8, 11.4, 10.5], 0.8, 0.6],
  [[3.4, 14, 6], [3.8, 11, 8], 1, 0.8],
  [[3.8, 11, 8], [3.8, 11.4, 10.5], 0.8, 0.6],
];
const V = 1.2;   // brick size

function inside(x, y, z) {
  return SHAPES.some(([a, b, r0, r1]) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)));
    return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) <= r0 + (r1 - r0) * t;
  });
}

// Tan belly, brown back and stripes, two greens between.
function hide(x, y, z) {
  const patch = Math.sin(z * 0.75 + Math.sin(y * 0.6)) + Math.sin(x * 0.9 + z * 0.2);
  if (y > 17 && patch > -0.3 && z < 9) return 'rust';
  if (y > 22.6) return 'rust';
  if (y < 15 && z > -12 && patch < 0.4) return 'tan';
  if (patch > 1) return 'brown';
  return Math.sin(z * 0.4 - y * 0.5 + x) > 0 ? 'sage' : 'olive';
}

let voxels = null;
function sculpt() {
  const solid = new Set(), cells = [];
  for (let i = -6; i <= 6; i++)
    for (let j = 0; j <= 22; j++)
      for (let k = -22; k <= 16; k++)
        if (inside(i * V, j * V + V / 2, k * V)) { solid.add(`${i},${j},${k}`); cells.push([i, j, k]); }
  const has = (i, j, k) => solid.has(`${i},${j},${k}`);
  // Only the skin is built.
  return cells.filter(([i, j, k]) => !(has(i - 1, j, k) && has(i + 1, j, k) && has(i, j - 1, k)
    && has(i, j + 1, k) && has(i, j, k - 1) && has(i, j, k + 1)))
    .map(([i, j, k]) => ({ x: i * V, y: j * V, z: k * V, top: !has(i, j + 1, k) }));
}

export function trex(kit, ox, oz, size = 1) {
  const box = (c, x, y, z, w, h, d) => kit.box(c, ox + x * size, y * size, oz + z * size, w * size, h * size, d * size);
  voxels = voxels || sculpt();
  voxels.forEach(({ x, y, z, top }) => {
    const c = hide(x, y, z);
    box(c, x, y, z, V * 0.97, V * 0.97, V * 0.97);
    if (top) box(c, x, y + V * 0.97, z, V * 0.55, 0.25, V * 0.55);
  });
  // Red mouth, two rows of teeth, eyes under heavy brows, claws.
  box('red', 0, 18.9, 13, 2.6, 0.6, 6);
  for (let z = 11.5; z <= 17; z += 1.1) {
    const half = 2.6 - (z - 11.5) * 0.18;
    [-half, half].forEach((x) => { box('white', x, 18.6, z, 0.5, 1.2, 0.6); box('white', x * 0.65, 18.4 - (z - 11.5) * 0.25, z, 0.45, 1, 0.5); });
  }
  [-1, 1].forEach((s) => {
    box('yellow', s * 3.3, 23, 12.6, 0.6, 1.2, 1.4);
    box('black', s * 3.65, 23.1, 12.8, 0.3, 0.9, 0.5);
    box('rust', s * 3.1, 24.4, 12.6, 1.4, 0.8, 2.6);
    box('black', s * 1.1, 23, 18.6, 0.6, 0.5, 0.6);
  });
  [[-4.2, 4.4], [4.2, 0.9]].forEach(([x, z]) => [-0.9, 0, 0.9].forEach((d) => box('black', x + d, 0.2, z + 0.9, 0.5, 0.6, 1.4)));
  [-3.8, 3.8].forEach((x) => [-0.4, 0.4].forEach((d) => box('black', x + d, 10.8, 11.2, 0.3, 0.9, 0.5)));
}
