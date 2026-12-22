import * as THREE from 'three';

// Big moving parts that unfold while a working vehicle does its ACTION, one kind per vehicle.
// build(add, size) makes the parts and returns animate(t, k): t seconds running, k 0..1 unfolded.
// Vehicle space: +z forward, y 0 at the road. W, H, L are the vehicle's own size.

const materials = new Map(), boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const cylGeometry = new THREE.CylinderGeometry(0.5, 0.5, 1, 18), ballGeometry = new THREE.IcosahedronGeometry(0.5, 1);
const coneGeometry = new THREE.ConeGeometry(0.5, 1, 14);
const mat = (color) => materials.get(color) || materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.3 })).get(color);

function part(parent, geometry, color, [w, h, d], [x, y, z]) {
  const m = new THREE.Mesh(geometry, mat(color));
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
export const box = (p, c, size, at) => part(p, boxGeometry, c, size, at);
export const cyl = (p, c, size, at) => part(p, cylGeometry, c, size, at);
export const ball = (p, c, d, at) => part(p, ballGeometry, c, [d, d, d], at);
export function pivot(parent, x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

const YELLOW = 0xf2cd37, RED = 0xc91a09, BLUE = 0x0055bf, WHITE = 0xf4f4f4, DARK = 0x2b2e33;
const GREY = 0x9aa0a6, GREEN = 0x287f46, ORANGE = 0xfe8a18, BROWN = 0x6b3f26, PINK = 0xe4509a, WATER = 0x6fc8ff;

// Two sliding doors on the kerb side, and passengers who step out and back in.
function doors(root, { L }) {
  const long = L > 30, spots = long ? [8, -6] : [8, -3];
  const leaves = spots.flatMap((z) => {
    box(root, DARK, [0.3, 6.4, 3.6], [4.55, 5.4, z]);
    return [-1, 1].map((s) => ({ m: box(root, 0x9fd8ff, [0.3, 6.2, 1.7], [4.8, 5.4, z + s * 0.9]), z, s }));
  });
  const shirts = [RED, BLUE, GREEN, ORANGE, PINK, YELLOW];
  const people = shirts.map((c, i) => {
    const g = pivot(root, 5, 0, spots[i % 2]);
    g.scale.setScalar(1.3);
    box(g, BLUE, [1.4, 1.6, 1], [0, 0.8, 0]);
    box(g, c, [1.8, 2, 1.2], [0, 2.6, 0]);
    cyl(g, YELLOW, [1.3, 1.2, 1.3], [0, 4.2, 0]);
    return g;
  });
  return (t, k) => {
    leaves.forEach(({ m, z, s }) => { m.position.z = z + s * (0.9 + 1.6 * k); });
    people.forEach((g, i) => {
      // Out to the footpath, a wave, then back aboard.
      const u = Math.max(0, Math.min(1, (t - 0.5 - i * 0.18) * 1.4, (4.4 - i * 0.1 - t) * 1.4));
      g.visible = u > 0.02;
      g.position.set(4.6 + u * (4 + (i % 3) * 2), Math.abs(Math.sin(t * 9 + i)) * 1.2 * u, spots[i % 2] + (Math.floor(i / 2) - 1) * 1.8 * u);
    });
  };
}

// Presents float down on parachutes, one after another.
function gifts(root) {
  const colors = [RED, BLUE, GREEN, PINK, ORANGE, YELLOW, RED, BLUE];
  const drops = colors.map((c, i) => {
    const g = pivot(root, 0, 0, 0);
    box(g, c, [3, 3, 3], [0, 0, 0]);
    box(g, WHITE, [3.2, 0.6, 3.2], [0, 0, 0]);
    part(g, coneGeometry, colors[(i + 3) % 8], [6.5, 2.6, 6.5], [0, 5.4, 0]);
    [-1.6, 1.6].forEach((x) => box(g, GREY, [0.15, 3.6, 0.15], [x, 2.9, 0]));
    return g;
  });
  return (t) => drops.forEach((g, i) => {
    const u = t - i * 0.45;
    g.visible = u > 0;
    g.position.set((i % 2 ? 1 : -1) * (3 + (i % 3) * 2) + Math.sin(u * 3 + i) * 1.5, -2 - u * 7, -8 - u * 12);
  });
}
// A big searchlight sweeping the ground below.
function search(root) {
  const lamp = pivot(root, 0, 3, 6);
  const beam = part(lamp, coneGeometry, YELLOW, [22, 46, 22], [0, -23, 0]);
  beam.material = new THREE.MeshBasicMaterial({ color: 0xfff3a0, transparent: true, opacity: 0.35, depthWrite: false });
  ball(lamp, WHITE, 3, [0, 0, 0]);
  return (t, k) => {
    lamp.scale.setScalar(k);
    lamp.rotation.set(Math.sin(t * 1.7) * 0.6 - 0.3, 0, Math.sin(t * 2.6) * 0.7);
  };
}

// Rings of anti-gravity light spreading out.
function pulse(root) {
  const geometry = new THREE.TorusGeometry(1, 0.05, 6, 40).rotateX(Math.PI / 2);
  const rings = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: 0xb06bff, transparent: true, depthWrite: false }));
    root.add(m);
    return m;
  });
  return (t) => rings.forEach((m, i) => {
    const u = (t * 0.9 + i / 3) % 1;
    m.scale.setScalar(6 + u * 45);
    m.position.y = 1 + u * 6;
    m.material.opacity = 1 - u;
  });
}

// Three ducklings waddle along behind.
function ducklings(root, { L }) {
  const brood = [0, 1, 2].map(() => {
    const g = pivot(root, 0, 0, 0);
    box(g, YELLOW, [2.8, 2.4, 3.4], [0, 1.8, 0]);
    box(g, YELLOW, [2.2, 2.2, 2.2], [0, 4, 1]);
    box(g, ORANGE, [1.4, 0.6, 1.2], [0, 3.8, 2.5]);
    [-0.7, 0.7].forEach((x) => box(g, ORANGE, [0.6, 0.8, 0.8], [x, 0.4, 0]));
    return g;
  });
  return (t, k) => brood.forEach((g, i) => {
    g.scale.setScalar(k * 1.3);
    g.position.set(Math.sin(t * 6 + i * 2) * 0.8, Math.abs(Math.sin(t * 9 + i)) * 0.9, -L / 2 - 5 - i * 6);
    g.rotation.z = Math.sin(t * 9 + i) * 0.2;
  });
}
// The skin peels back in four strips.
function peel(root, { H, L }) {
  const strips = [0, 1, 2, 3].map((i) => {
    const turn = pivot(root, 0, H * 0.75, -1);
    turn.rotation.y = i * Math.PI / 2 + Math.PI / 4;
    const flap = pivot(turn, 0, 0, 1.5);
    box(flap, YELLOW, [3, L * 0.5, 0.7], [0, L * 0.25, 0]);
    box(flap, 0xfff6c8, [2.4, L * 0.48, 0.4], [0, L * 0.25, -0.5]);
    return flap;
  });
  return (t, k) => strips.forEach((f, i) => { f.scale.setScalar(k); f.rotation.x = 1.9 * k + Math.sin(t * 7 + i) * 0.2; });
}
// Huge jaws over the bonnet, snapping.
function jaws(root, { W, H, L }) {
  const hinge = pivot(root, 0, H * 0.6, L * 0.12);
  const jaw = (up) => {
    const g = pivot(hinge, 0, 0, 0);
    box(g, BLUE, [W * 0.9, 1.4, L * 0.45], [0, up * 0.7, L * 0.22]);
    for (let x = -3; x <= 3; x += 1.5) part(g, coneGeometry, WHITE, [1.4, 2.4, 1.4], [x * W / 9, -up * 1, L * 0.42]).rotation.x = up > 0 ? Math.PI : 0;
    return g;
  };
  const top = jaw(1), bottom = jaw(-1);
  return (t, k) => {
    const open = Math.abs(Math.sin(t * 5)) * 0.65 * k;
    top.rotation.x = -open;
    bottom.rotation.x = open * 0.5;
    hinge.scale.setScalar(k);
  };
}

export const RIGS = {
  duckcar: ducklings,
  bananacar: peel,
  sharkcar: jaws,
  lunar: pulse,
  b737: gifts,
  orion: search,
  bus: doors,
  bendybus: doors,
  // Crane boom over the back with a swinging hook.
  tow(root, { H, L }) {
    const arm = pivot(root, 0, H * 0.8, -L * 0.1);
    const len = L * 0.62;
    [-1.3, 1.3].forEach((x) => box(arm, YELLOW, [0.9, 0.9, len], [x, 0, -len / 2]));
    box(arm, DARK, [4, 1.4, 1.4], [0, 0, -len]);
    const hang = pivot(arm, 0, 0, -len);
    const cable = box(hang, DARK, [0.4, 1, 0.4], [0, 0, 0]);
    const hook = pivot(hang, 0, 0, 0);
    box(hook, RED, [2.4, 2.4, 1.2], [0, 0, 0]);
    box(hook, GREY, [0.8, 2.4, 0.8], [0, -2.2, 0]);
    box(hook, GREY, [2.6, 0.8, 0.8], [-0.9, -3.4, 0]);
    box(hook, GREY, [0.8, 1.6, 0.8], [-1.9, -2.6, 0]);
    return (t, k) => {
      const lift = 1.1 - 0.95 * k;
      arm.rotation.x = lift;
      hang.rotation.x = -lift + Math.sin(t * 5) * 0.25 * Math.max(0, 1.5 - t);
      const drop = 1 + k * H * 0.45;
      cable.scale.y = drop;
      cable.position.y = -drop / 2;
      hook.position.y = -drop;
    };
  },
  // A long arm that reaches forward and scoops.
  digger(root, { H, L }) {
    const boom = pivot(root, 0, H * 0.7, L * 0.2);
    box(boom, YELLOW, [1.8, 1.8, L * 0.55], [0, 0, L * 0.275]);
    const stick = pivot(boom, 0, 0, L * 0.55);
    box(stick, YELLOW, [1.4, 1.4, L * 0.45], [0, 0, L * 0.225]);
    const bucket = pivot(stick, 0, 0, L * 0.45);
    box(bucket, DARK, [6.5, 0.8, 4], [0, -1.8, 1]);
    box(bucket, DARK, [6.5, 3.6, 0.8], [0, 0, -0.8]);
    [-3, 3].forEach((x) => box(bucket, DARK, [0.6, 3, 4], [x, -0.4, 1]));
    ball(bucket, BROWN, 4.4, [0, -0.4, 1]);
    return (t, k) => {
      const dip = Math.sin(t * 3.4);
      boom.rotation.x = -0.7 * k + 0.35 * dip * k;
      stick.rotation.x = 1.0 * k + 0.45 * dip * k;
      bucket.rotation.x = -0.5 * dip * k;
    };
  },
  // The whole bed stands up and the dirt slides out.
  tipper(root, { W, H, L }) {
    const len = L * 0.6, bed = pivot(root, 0, H * 0.72, -L * 0.5);
    box(bed, ORANGE, [W, 0.8, len], [0, 0, len / 2]);
    [-W / 2, W / 2].forEach((x) => box(bed, ORANGE, [0.8, 3.4, len], [x, 1.7, len / 2]));
    box(bed, ORANGE, [W, 4.4, 0.8], [0, 2.2, len]);
    const ram = box(root, GREY, [1.4, 1, 1.4], [0, H * 0.72, -L * 0.5 + len * 0.6]);
    const load = [...Array(9)].map((_, i) => ball(bed, i % 2 ? BROWN : 0x8a5a30, W * 0.34, [((i % 3) - 1) * W * 0.3, 1.8, len * (0.2 + 0.28 * Math.floor(i / 3))]));
    return (t, k) => {
      bed.rotation.x = -0.95 * k;
      const top = Math.sin(0.95 * k) * len * 0.6;
      ram.scale.y = Math.max(0.1, top);
      ram.position.y = H * 0.72 + top / 2;
      load.forEach((m, i) => { m.position.z = Math.max(0, len * (0.2 + 0.28 * Math.floor(i / 3)) - Math.max(0, t - 0.6 - (i % 3) * 0.1) * 7); });
    };
  },
  // Giant striped drum, spinning.
  mixer(root, { W, H, L }) {
    const tilt = pivot(root, 0, H + 2, -L * 0.2);
    tilt.rotation.x = 0.35;
    const drum = pivot(tilt, 0, 0, 0);
    cyl(drum, WHITE, [W * 0.9, L * 0.5, W * 0.9], [0, 0, 0]).rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const stripe = box(drum, 0x8a3fc0, [1.6, 1.6, L * 0.52], [Math.cos(a) * W * 0.45, Math.sin(a) * W * 0.45, 0]);
      stripe.rotation.z = a;
    }
    return (t, k) => { tilt.scale.setScalar(0.3 + 0.7 * k); drum.rotation.z = t * 6; };
  },
  // Two long spray booms unfold to the sides with curtains of water.
  tanker(root, { W, H }) {
    const wings = [-1, 1].map((s) => {
      const g = pivot(root, s * W * 0.4, H * 0.8, -3);
      box(g, GREY, [11, 0.9, 0.9], [s * 5.5, 0, 0]);
      const drops = [...Array(12)].map((_, i) => ball(g, WATER, 1.5, [s * (1.5 + i * 0.85), 0, 0]));
      return { g, s, drops };
    });
    return (t, k) => wings.forEach(({ g, s, drops }) => {
      g.rotation.z = s * (1.5 - 1.35 * k);
      drops.forEach((m, i) => { m.visible = k > 0.8; m.position.y = -((t * 14 + i * 3.7) % (H * 0.8)); });
    });
  },
  // Ladder that rises off the roof, stretches and sweeps.
  fire(root, { H, L }) {
    const turn = pivot(root, 0, H + 0.6, -L * 0.2), rise = pivot(turn, 0, 0, 0);
    cyl(turn, DARK, [4, 1.2, 4], [0, 0, 0]);
    const ladder = (z) => {
      const g = pivot(rise, 0, z, 0);
      [-1.4, 1.4].forEach((x) => box(g, WHITE, [0.6, 0.6, L * 0.75], [x, 0, L * 0.375]));
      for (let i = 1; i < 9; i++) box(g, WHITE, [2.8, 0.4, 0.4], [0, 0, i * L * 0.083]);
      return g;
    };
    ladder(0);
    const top = ladder(0.8);
    box(top, RED, [3.6, 2, 2.4], [0, 0, L * 0.75]);
    return (t, k) => {
      rise.rotation.x = -0.75 * k;
      top.position.z = L * 0.55 * k;
      turn.rotation.y = Math.sin(t * 1.8) * 0.5 * k;
    };
  },
  // Sweeping red and blue searchlights and a pop-up stop paddle each side.
  police(root, { W, H }) {
    const beacon = pivot(root, 0, H + 2.6, 0);
    cyl(beacon, DARK, [2.6, 1, 2.6], [0, -1, 0]);
    [[1, 0x2060ff], [-1, 0xff2030]].forEach(([s, c]) => {
      const beam = part(beacon, coneGeometry, c, [5, 13, 5], [s * 6.5, 0.4, 0]);
      beam.material = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.45, depthWrite: false });
      beam.rotation.z = s * Math.PI / 2;
    });
    const paddles = [-1, 1].map((s) => {
      const g = pivot(root, s * (W / 2 + 0.6), H * 0.5, 0);
      box(g, GREY, [0.5, 4, 0.5], [0, 2, 0]);
      cyl(g, RED, [5, 0.6, 5], [0, 5.6, 0]).rotation.x = Math.PI / 2;
      box(g, WHITE, [3.4, 0.9, 0.8], [0, 5.6, 0]);
      return { g, s };
    });
    return (t, k) => {
      beacon.rotation.y = t * 7;
      beacon.scale.setScalar(k);
      paddles.forEach(({ g, s }) => { g.rotation.z = -s * (1.6 - 1.25 * k); });
    };
  },
  // A giant first-aid cross that pumps like a heartbeat.
  ambulance(root, { H }) {
    const sign = pivot(root, 0, H, -2);
    box(sign, GREY, [0.8, 5, 0.8], [0, 2, 0]);
    const cross = pivot(sign, 0, 7.5, 0);
    box(cross, WHITE, [8.4, 8.4, 0.8], [0, 0, 0]);
    box(cross, RED, [6.6, 2.2, 1.4], [0, 0, 0]);
    box(cross, RED, [2.2, 6.6, 1.4], [0, 0, 0]);
    return (t, k) => {
      sign.scale.y = k;
      cross.scale.setScalar(k * (1 + 0.22 * Math.max(0, Math.sin(t * 8))));
    };
  },
  // A giant ice cream cone on the roof.
  icecream(root, { H }) {
    const cone = pivot(root, 0, H, -2);
    part(cone, coneGeometry, 0xc98a40, [5, 7, 5], [0, 3.5, 0]).rotation.x = Math.PI;
    const scoops = [[PINK, 8, 5], [0xfff0d0, 11.2, 4.4], [0x7fd0ff, 14, 3.6]].map(([c, y, d]) => ball(cone, c, d, [0, y, 0]));
    ball(scoops[2].parent, RED, 1.6, [0, 16.2, 0]);
    return (t, k) => {
      cone.scale.setScalar(k);
      cone.rotation.y = t * 3;
      scoops.forEach((m, i) => { m.position.x = Math.sin(t * 7 + i) * 0.4 * i; });
    };
  },
  // Giant shopping bounces out of the back.
  woolies(root, { H, L }) {
    const goods = [[RED, ball], [YELLOW, box], [GREEN, ball], [ORANGE, ball], [BLUE, box], [0x9bbf2a, box]].map(([c, shape], i) =>
      shape === ball ? ball(root, c, 4, [0, 0, 0]) : box(root, c, [3.2, 4, 3.2], [0, 0, 0]));
    return (t) => goods.forEach((m, i) => {
      const u = t * 1.3 - i * 0.22;
      m.visible = u > 0;
      const hop = Math.abs(Math.sin(u * 3.2)) * Math.max(0.15, 1 - u * 0.35);
      m.position.set((i % 3 - 1) * 4.2 * Math.min(1, u), 2 + hop * H, -L * 0.45 - Math.min(u, 2) * 6);
      m.rotation.set(u * 3, u, 0);
    });
  },
  // A side arm lifts a wheelie bin over the top and empties it.
  garbage(root, { W, H, L }) {
    const arm = pivot(root, 0, H * 0.45, L * 0.05);
    const reach = pivot(arm, 0, 0, 0);
    box(reach, DARK, [W / 2 + 4, 0.9, 0.9], [-(W / 2 + 4) / 2, 0, 0]);
    const bin = pivot(reach, -(W / 2 + 4), 0, 0);
    box(bin, 0x9bbf2a, [4, 5.4, 4], [0, 0, 0]);
    box(bin, DARK, [4.4, 0.7, 4.4], [0, 3, 0]);
    return (t, k) => {
      const up = Math.min(1, Math.max(0, Math.sin(((t % 2) / 2) * Math.PI) * 1.4));
      arm.rotation.z = -up * 2.2;
      arm.position.y = H * 0.45 + up * H * 0.4;
      arm.scale.setScalar(k);
    };
  },
  // A huge blade drops in front and shoves.
  dozer(root, { W, L }) {
    const blade = pivot(root, 0, 3, L * 0.5 + 2);
    box(blade, YELLOW, [W * 1.7, 5, 1.4], [0, 0, 0]);
    box(blade, DARK, [W * 1.7, 1, 2.2], [0, -2.6, 0.4]);
    [-W * 0.4, W * 0.4].forEach((x) => box(blade, DARK, [1, 1, 5], [x, 0, -2.6]));
    for (let i = -3; i <= 3; i += 2) box(blade, DARK, [1.4, 5.2, 0.4], [(i / 4) * W, 0, 0.8]);
    return (t, k) => {
      blade.position.y = 3 + (1 - k) * 8;
      blade.position.z = L * 0.5 + 2 + Math.max(0, Math.sin(t * 6)) * 2.5 * k;
    };
  },
  // A giant V plough with a spinning orange lamp.
  snowplough(root, { W, H, L }) {
    const front = pivot(root, 0, 3, L * 0.5 + 3);
    const sides = [-1, 1].map((s) => {
      const g = pivot(front, 0, 0, 2);
      box(g, ORANGE, [W, 5.4, 1], [s * W / 2, 0, 0]);
      box(g, WHITE, [W, 1.2, 1.2], [s * W / 2, 2.6, 0]);
      return { g, s };
    });
    const lamp = pivot(root, 0, H + 1.4, 0);
    box(lamp, ORANGE, [6, 1.8, 1.8], [0, 0, 0]);
    return (t, k) => {
      sides.forEach(({ g, s }) => { g.rotation.y = s * 0.65 * k; });
      front.scale.setScalar(k);
      lamp.rotation.y = t * 9;
    };
  },
  // A grab crane swings a whole tree trunk from one side to the other.
  logger(root, { H, L }) {
    const mast = pivot(root, 0, H, -L * 0.2);
    box(mast, DARK, [1.4, 6, 1.4], [0, 3, 0]);
    const jib = pivot(mast, 0, 6, 0);
    box(jib, YELLOW, [10, 1.2, 1.2], [5, 0, 0]);
    box(jib, DARK, [0.5, 3, 0.5], [10, -1.5, 0]);
    [-2, 2].forEach((z) => box(jib, GREY, [3.6, 3, 0.7], [10, -3.6, z * 2]));
    cyl(jib, BROWN, [2.8, 14, 2.8], [10, -4, 0]).rotation.x = Math.PI / 2;
    return (t, k) => { jib.rotation.y = Math.sin(t * 2.4) * 2.4; mast.scale.setScalar(k); };
  },
  // A tower of crates stacks up higher and higher, wobbling.
  flatbed(root, { H, L }) {
    const colors = [0xc98a40, RED, BLUE, YELLOW, GREEN];
    const crates = colors.map((c, i) => {
      const g = pivot(root, 0, 0, -L * 0.22);
      box(g, c, [5.2, 3.6, 5.2], [0, 0, 0]);
      box(g, DARK, [5.6, 0.6, 5.6], [0, 1.8, 0]);
      return g;
    });
    return (t) => crates.forEach((g, i) => {
      const u = Math.min(1, Math.max(0, (t - i * 0.35) * 2.5));
      g.visible = u > 0;
      g.position.set(Math.sin(t * 5) * 0.25 * i, H * 0.8 + i * 3.8 + (1 - u) * 14, -L * 0.22);
    });
  },
  // Hay bales fly out of the front scoop.
  tractor(root, { L }) {
    const bales = [0, 1, 2, 3].map(() => {
      const g = pivot(root, 0, 3, 0);
      cyl(g, 0xf2cd37, [5, 4.4, 5], [0, 0, 0]).rotation.z = Math.PI / 2;
      [-1.3, 1.3].forEach((x) => cyl(g, 0xc98a40, [5.2, 0.5, 5.2], [x, 0, 0]).rotation.z = Math.PI / 2);
      return g;
    });
    return (t) => bales.forEach((g, i) => {
      const u = t - i * 0.55;
      g.visible = u > 0;
      const air = Math.max(0, 3 + u * 26 - u * u * 24);
      g.position.set((i % 2 ? 1 : -1) * u * 2, Math.max(2.5, air), L / 2 + 2 + Math.max(0, u) * 26);
      g.rotation.x = u * 7;
    });
  },
};
