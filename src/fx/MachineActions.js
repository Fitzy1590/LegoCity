import { box, cyl, ball, pivot } from './Rigs.js';

// ACTION for the big machines: what each does (rows as in Actions.js) and its moving parts.
export const MACHINE_ACTIONS = {
  crane: { label: 'LIFT', sound: 'beeper', time: 5 },
  steamroller: { label: 'SQUASH', sound: 'gravel', time: 3, squash: true },
  combine: { label: 'HARVEST', sound: 'gravel', time: 4, shake: 0.02, reach: { at: 14, r: 11 }, spray: { from: [0, 1.2, -0.6], v: [-24, 20, -8], colors: [0xf2cd37, 0xe4b820, 0xfff0a0], shape: 'cube', rate: 80, size: 1 } },
  sweeper: { label: 'SWEEP', sound: 'snow', time: 4, spray: { from: [0, 0.2, 1], v: [18, 10, 4], both: true, colors: [0xffffff, 0xbfe8ff, 0xd9cdb8], shape: 'ball', rate: 45, size: 1.2, gravity: 12 } },
  groomer: { label: 'GROOM', sound: 'snow', time: 4, spray: { from: [0, 0.4, -1], v: [0, 14, -18], wide: 14, colors: [0xffffff, 0xdcefff], shape: 'ball', rate: 110, size: 1.6 } },
  forklift: { label: 'LIFT', sound: 'beeper', time: 4.5 },
  miningtruck: { label: 'DUMP', sound: 'gravel', time: 4, shake: 0.04 },
  transporter: { label: 'UNLOAD', sound: 'beeper', time: 5 },
};

const YELLOW = 0xf2cd37, RED = 0xc91a09, BLUE = 0x0055bf, WHITE = 0xf4f4f4, DARK = 0x2b2e33, GREY = 0x9aa0a6, ORANGE = 0xfe8a18;
const clamp = (v) => Math.max(0, Math.min(1, v));

export const MACHINE_RIGS = {
  // A long jib rises and swings a crate up on its cable.
  crane(root) {
    const turn = pivot(root, 0, 10, -5), jib = pivot(turn, 0, 0, 0);
    [-1, 1].forEach((x) => box(jib, YELLOW, [0.7, 0.7, 28], [x, 0, 14]));
    for (let z = 2; z < 28; z += 3) box(jib, DARK, [2.4, 0.4, 0.4], [0, 0, z]);
    const hang = pivot(jib, 0, 0, 28), cable = box(hang, DARK, [0.3, 1, 0.3], [0, 0, 0]);
    const load = pivot(hang, 0, 0, 0);
    box(load, RED, [6, 5, 6], [0, 0, 0]);
    box(load, WHITE, [6.4, 0.8, 6.4], [0, 0, 0]);
    return (t, k) => {
      jib.rotation.x = -0.85 * k;
      hang.rotation.x = 0.85 * k;
      turn.rotation.y = Math.sin(t * 1.3) * 0.9 * k;
      const drop = 4 + 14 * (1 - clamp(Math.sin(t * 1.1)));
      cable.scale.y = drop;
      cable.position.y = -drop / 2;
      load.position.y = -drop - 2.5;
    };
  },
  // The roller swells up and thumps the road; nearby cars go flat for a while.
  steamroller(root) {
    const drum = pivot(root, 0, 4, 6);
    cyl(drum, GREY, [8.4, 10, 8.4], [0, 0, 0]).rotation.z = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      box(drum, YELLOW, [10.4, 0.8, 0.8], [0, Math.cos(a) * 4.2, Math.sin(a) * 4.2]);
    }
    return (t, k) => {
      drum.scale.set(1 + 0.6 * k, 1 + 0.35 * k, 1 + 0.35 * k);
      drum.position.y = 4 + Math.abs(Math.sin(t * 7)) * 2.5 * k;
      drum.rotation.x = t * 6;
    };
  },
  // The big reel whirls over the header.
  combine(root) {
    const reel = pivot(root, 0, 4.4, 11);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      box(reel, WHITE, [14, 0.5, 0.5], [0, Math.cos(a) * 3, Math.sin(a) * 3]);
      [-6, 0, 6].forEach((x) => box(reel, GREY, [0.4, 3, 0.4], [x, Math.cos(a) * 1.5, Math.sin(a) * 1.5]).rotation.x = a);
    }
    return (t) => { reel.rotation.x = t * 7; };
  },
  // Two huge round brushes spin at the front.
  sweeper(root, { W }) {
    const brushes = [-1, 1].map((s) => {
      const g = pivot(root, s * W * 0.55, 1, 7);
      cyl(g, ORANGE, [6, 1, 6], [0, 0.4, 0]);
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI * 2;
        box(g, i % 2 ? BLUE : WHITE, [0.7, 0.7, 4], [Math.sin(a) * 4, 0, Math.cos(a) * 4]).rotation.y = a;
      }
      return { g, s };
    });
    return (t, k) => brushes.forEach(({ g, s }) => { g.scale.setScalar(k); g.rotation.y = -s * t * 10; });
  },
  // A toothed tiller churns behind, and a blade in front.
  groomer(root, { L }) {
    const tiller = pivot(root, 0, 1.6, -L / 2 - 2);
    cyl(tiller, DARK, [2.4, 14, 2.4], [0, 0, 0]).rotation.z = Math.PI / 2;
    for (let i = 0; i < 24; i++) box(tiller, YELLOW, [0.6, 3.6, 0.6], [-6.5 + (i % 8) * 1.85, 0, 0]).rotation.x = i * 0.8;
    const blade = pivot(root, 0, 2, L / 2 + 2);
    box(blade, WHITE, [15, 3.4, 0.8], [0, 0, 0]);
    return (t, k) => { tiller.scale.setScalar(k); tiller.rotation.x = -t * 9; blade.scale.setScalar(k); blade.rotation.x = Math.sin(t * 4) * 0.3; };
  },
  // A stack of crates goes right up the mast.
  forklift(root) {
    const load = pivot(root, 0, 1.2, 9.4);
    [RED, BLUE, YELLOW].forEach((c, i) => { box(load, c, [5, 3.6, 5], [0, 1.8 + i * 3.8, 0]); box(load, DARK, [5.4, 0.5, 5.4], [0, 3.7 + i * 3.8, 0]); });
    const masts = [-2.6, 2.6].map((x) => box(root, GREY, [0.6, 1, 0.6], [x, 14, 5.4]));
    return (t, k) => {
      const up = clamp(Math.sin(t * 0.75) * 1.5) * 13;
      load.position.y = 1.2 + up;
      load.rotation.z = Math.sin(t * 6) * 0.05 * (up > 6 ? 1 : 0);
      load.scale.setScalar(k);
      masts.forEach((m) => { m.scale.y = Math.max(0.1, up); m.position.y = 13.8 + up / 2; });
    };
  },
  // The enormous bed stands up and boulders tumble out.
  miningtruck(root) {
    const bed = pivot(root, 0, 7.6, -9);
    box(bed, YELLOW, [13, 1, 12], [0, 0, 6]);
    [-6.5, 6.5].forEach((x) => box(bed, YELLOW, [1, 5, 12], [x, 2.5, 6]));
    box(bed, YELLOW, [13, 6, 1], [0, 3, 12]);
    const rocks = [...Array(14)].map((_, i) => ball(root, [GREY, 0x6c6e68, 0x8a5a30][i % 3], 3 + (i % 3), [0, 0, 0]));
    return (t, k) => {
      bed.rotation.x = -0.9 * k;
      rocks.forEach((m, i) => {
        const u = t - 0.5 - i * 0.13;
        m.visible = u > 0;
        m.position.set(((i * 7) % 11) - 5, Math.max(1.5, 10 - u * u * 26), -10 - Math.max(0, u) * (7 + (i % 4) * 2));
        m.rotation.set(u * 5, i, 0);
      });
    };
  },
  // Ramps fold down and three little cars roll off.
  transporter(root, { L }) {
    const ramp = pivot(root, 0, 4, -L / 2);
    [-2.6, 2.6].forEach((x) => box(ramp, GREY, [2.4, 0.5, 9], [x, 0, -4.5]));
    const cars = [RED, YELLOW, 0x9bbf2a].map((c) => {
      const g = pivot(root, 0, 0, 0);
      box(g, c, [4.6, 1.8, 6.4], [0, 1.8, 0]);
      box(g, c, [4, 1.5, 3], [0, 3.4, -0.4]);
      [-2.4, 2.4].forEach((x) => [-2.2, 2.2].forEach((z) => cyl(g, DARK, [2, 0.9, 2], [x, 1, z]).rotation.z = Math.PI / 2));
      return g;
    });
    return (t, k) => {
      ramp.rotation.x = -0.5 * k;
      cars.forEach((g, i) => {
        const u = t - 0.8 - i * 0.8;
        g.visible = u > 0;
        const back = Math.max(0, u) * 14;
        g.position.set(0, 4 * clamp(1 - back / 9), -L / 2 + 6 - back);
      });
    };
  },
};
