// Moving parts for the actions that only had sparkles before. Same shape as Rigs.js:
// rig(root, { W, H, L }) builds the parts and returns animate(t, k).
import { box, cyl, ball, pivot } from './Rigs.js';

const YELLOW = 0xf2cd37, RED = 0xc91a09, BLUE = 0x0055bf, WHITE = 0xf4f4f4, DARK = 0x2b2e33;
const GREY = 0x9aa0a6, GREEN = 0x287f46, ORANGE = 0xfe8a18, LIME = 0x9bbf2a, PINK = 0xe4509a, PURPLE = 0x8a3fc0, BROWN = 0x6b3f26;
const sides = [-1, 1];

// A spoiler lifts and two flames roar out of the back.
const boost = (colour) => (root, { W, H, L }) => {
  const wing = pivot(root, 0, H * 0.6, -L * 0.42);
  sides.forEach((s) => box(wing, DARK, [0.6, 3, 0.8], [s * W * 0.3, 0, 0]));
  box(wing, colour, [W * 0.9, 0.6, 2.6], [0, 1.6, 0]);
  const flames = sides.map((s) => {
    const f = pivot(root, s * W * 0.22, 2.6, -L * 0.5);
    box(f, ORANGE, [1.6, 1.6, 5], [0, 0, -2.5]);
    box(f, YELLOW, [0.9, 0.9, 7], [0, 0, -3.5]);
    return f;
  });
  return (t, k) => {
    wing.position.y = H * 0.6 + k * 2.5;
    wing.rotation.x = -0.4 * k;
    flames.forEach((f, i) => f.scale.set(1, 1, k * (0.7 + 0.5 * Math.abs(Math.sin(t * 23 + i)))));
  };
};

// Wings that unfold and flap.
const wings = (colour, tip) => (root, { W, H, L }) => {
  const both = sides.map((s) => {
    const p = pivot(root, s * W * 0.42, H * 0.65, -L * 0.05);
    box(p, colour, [7, 0.7, 6], [s * 3.5, 0, 0]);
    box(p, tip, [5, 0.5, 4], [s * 9, 0, -0.6]);
    return p;
  });
  return (t, k) => both.forEach((p, i) => {
    p.scale.setScalar(Math.max(0.01, k));
    p.rotation.z = sides[i] * (0.15 + Math.sin(t * 9) * 0.55 * k);
  });
};

// Big jaws at the front that snap open and shut.
const jaws = (colour) => (root, { W, H, L }) => {
  const jaw = (up) => {
    const p = pivot(root, 0, H * 0.35, L * 0.42);
    box(p, colour, [W * 0.6, 1.2, 6], [0, up * 0.8, 3]);
    for (let x = -2; x <= 2; x++) box(p, WHITE, [0.8, 1.4, 0.8], [x * W * 0.12, -up * 0.3, 5.4]);
    return p;
  };
  const top = jaw(1), bottom = jaw(-1);
  return (t, k) => {
    const open = Math.abs(Math.sin(t * 6)) * 0.6 * k;
    top.scale.setScalar(Math.max(0.01, k)); bottom.scale.copy(top.scale);
    top.rotation.x = -open; bottom.rotation.x = open;
  };
};

// Flags pop up and wave.
const flags = (colour, other) => (root, { W, H, L }) => {
  const poles = sides.map((s) => {
    const p = pivot(root, s * W * 0.36, H * 0.7, -L * 0.3);
    box(p, GREY, [0.4, 9, 0.4], [0, 4.5, 0]);
    const cloth = pivot(p, 0, 7.6, 0);
    box(cloth, s < 0 ? colour : other, [0.3, 3, 5], [0, 0, -2.5]);
    return { p, cloth };
  });
  return (t, k) => poles.forEach(({ p, cloth }, i) => {
    p.scale.y = Math.max(0.01, k);
    p.rotation.z = Math.sin(t * 5 + i * 2) * 0.18 * k;
    cloth.rotation.y = Math.sin(t * 13 + i) * 0.5;
  });
};

// A passenger trots up, the door swings open and the roof sign flashes. paint: the door;
// side: half the body's width; roof: how high the sign sits.
const cab = (paint, side = 3.9, roof = 9) => (root) => {
  const sign = box(root, WHITE, [4, 1.6, 2], [0, roof, -0.8]);
  const door = pivot(root, side, 4.4, 2);
  box(door, paint, [0.3, 4.6, 4], [0, 0, -2]);
  const rider = pivot(root, 12, 0, 0);
  box(rider, BLUE, [1.4, 1.8, 1], [0, 0.9, 0]);
  box(rider, GREEN, [1.8, 2.2, 1.2], [0, 2.9, 0]);
  ball(rider, YELLOW, 1.6, [0, 4.7, 0]);
  return (t, k) => {
    door.rotation.y = -1.2 * k;
    sign.visible = Math.sin(t * 8) > -0.4;
    rider.position.set(Math.max(4, 12 - t * 4), Math.abs(Math.sin(t * 10)) * 0.6, 0);
    rider.visible = k > 0.05 && t < 2.6;
  };
};

export const EXTRA_RIGS = {
  red: boost(RED), purple: boost(PURPLE), custom: boost(DARK), batmobile: boost(DARK), rocketcar: boost(RED),
  monster: flags(BLUE, WHITE), gravedigger: wings(WHITE, GREY), dragon: wings(RED, ORANGE), unicorn: wings(PINK, WHITE),
  megalodon: jaws(BLUE), dino: jaws(GREEN), eltoro(root, { W, H, L }) {   // head down, horns out, pawing
    const head = pivot(root, 0, H * 0.6, L * 0.4);
    box(head, DARK, [6, 4, 3], [0, 0, 1.5]);
    sides.forEach((s) => {
      box(head, WHITE, [4, 1, 1], [s * 4.6, 1.4, 2]);
      box(head, WHITE, [1, 3, 1], [s * 6.4, 2.9, 2]);
    });
    return (t, k) => { head.scale.setScalar(Math.max(0.01, k)); head.rotation.x = (0.25 + Math.abs(Math.sin(t * 7)) * 0.45) * k; };
  },
  dalmatian(root, { W, H, L }) {   // ears flap, tongue out, tail wags
    const ears = sides.map((s) => {
      const p = pivot(root, s * W * 0.36, H * 0.92, L * 0.22);
      box(p, DARK, [1, 4.5, 2.6], [s * 0.6, -2, 0]);
      return p;
    });
    const tongue = pivot(root, 0, H * 0.35, L * 0.47);
    box(tongue, PINK, [3, 0.5, 4], [0, 0, 2]);
    const tail = pivot(root, 0, H * 0.6, -L * 0.45);
    box(tail, WHITE, [1.4, 1.4, 7], [0, 0, -3.5]);
    box(tail, DARK, [1.6, 1.6, 1.6], [0, 0, -6.5]);
    return (t, k) => {
      ears.forEach((p, i) => { p.rotation.z = sides[i] * (0.2 + Math.abs(Math.sin(t * 8)) * 1.1) * k; });
      tongue.scale.z = Math.max(0.01, k);
      tongue.rotation.x = 0.35 + Math.sin(t * 12) * 0.15;
      tail.rotation.y = Math.sin(t * 11) * 0.7 * k;
      tail.rotation.x = 0.4 * k;
    };
  },
  sheriff(root, { H }) {   // a star badge rises and spins
    const star = pivot(root, 0, H, -2);
    cyl(star, GREY, [0.6, 4, 0.6], [0, 1, 0]);
    const face = pivot(star, 0, 5, 0);
    for (let i = 0; i < 5; i++) {
      const arm = pivot(face, 0, 0, 0);
      arm.rotation.z = (i / 5) * Math.PI * 2;
      box(arm, YELLOW, [1.5, 3.6, 0.8], [0, 1.8, 0]);
      ball(arm, YELLOW, 1.2, [0, 3.8, 0]);
    }
    ball(face, ORANGE, 2.2, [0, 0, 0]);
    return (t, k) => { star.scale.setScalar(Math.max(0.01, k)); face.rotation.y = t * 5; };
  },
  firemonster(root, { H, L }) {   // the water cannon rises and sweeps side to side
    const turret = pivot(root, 0, H, L * 0.05);
    box(turret, DARK, [3, 1.4, 3], [0, 0.4, 0]);
    const nozzle = pivot(turret, 0, 1.6, 0);
    cyl(nozzle, RED, [1.6, 7, 1.6], [0, 0, 3.5]).rotation.x = Math.PI / 2;
    cyl(nozzle, YELLOW, [2.2, 1.4, 2.2], [0, 0, 7.2]).rotation.x = Math.PI / 2;
    return (t, k) => {
      turret.position.y = H - 2 + k * 2;
      turret.rotation.y = Math.sin(t * 3) * 0.8 * k;
      nozzle.rotation.x = -0.35 * k;
    };
  },
  hotdogcar(root, { H, L }) {   // a mustard bottle tips over and squeezes
    const bottle = pivot(root, 0, H, -L * 0.2);
    const body = pivot(bottle, 0, 3, 0);
    cyl(body, YELLOW, [3.4, 5, 3.4], [0, 0, 0]);
    cyl(body, RED, [1.2, 1.6, 1.2], [0, 3.2, 0]);
    return (t, k) => {
      bottle.scale.setScalar(Math.max(0.01, k));
      body.rotation.x = 2.1 * Math.min(1, t * 2) * k;
      body.scale.x = body.scale.z = 1 - Math.abs(Math.sin(t * 9)) * 0.25 * k;
      bottle.position.z = -L * 0.2 + Math.sin(t * 2.5) * L * 0.2;
    };
  },
  bathcar(root, { W, H, L }) {   // a rubber duck bobs while the shower swings
    const duck = pivot(root, 0, H * 0.8, 0);
    ball(duck, YELLOW, 4, [0, 0, 0]);
    ball(duck, YELLOW, 2.6, [0, 2.4, 1]);
    box(duck, ORANGE, [1.6, 0.6, 1.4], [0, 2.2, 2.6]);
    const shower = pivot(root, -W * 0.45, H * 0.5, -L * 0.3);
    box(shower, GREY, [0.5, 9, 0.5], [0, 4.5, 0]);
    cyl(shower, GREY, [3.4, 1, 3.4], [2, 9, 0]);
    return (t, k) => {
      duck.scale.setScalar(Math.max(0.01, k));
      duck.position.y = H * 0.8 + Math.abs(Math.sin(t * 5)) * 1.6 * k;
      duck.rotation.z = Math.sin(t * 4) * 0.25;
      shower.scale.y = Math.max(0.01, k);
      shower.rotation.y = Math.sin(t * 3) * 0.7;
    };
  },
  cupcakecar(root, { H }) {   // birthday candles pop up, flicker, and a cherry hops
    const candles = [-3, 0, 3].map((x, i) => {
      const p = pivot(root, x, H * 0.75, i === 1 ? -2 : 1);
      cyl(p, [BLUE, LIME, PURPLE][i], [0.9, 5, 0.9], [0, 2.5, 0]);
      return { p, flame: ball(p, ORANGE, 1.4, [0, 5.8, 0]) };
    });
    const cherry = ball(root, RED, 3, [0, H, -1]);
    return (t, k) => {
      candles.forEach(({ p, flame }, i) => {
        p.scale.y = Math.max(0.01, k);
        flame.scale.setScalar(1.2 + Math.sin(t * 17 + i * 2) * 0.35);
      });
      cherry.position.y = H + 3 + Math.abs(Math.sin(t * 6)) * 4 * k;
      cherry.visible = k > 0.1;
    };
  },
  snailcar(root, { H, L }) {   // eye stalks stretch up and wave
    const eyes = sides.map((s) => {
      const p = pivot(root, s * 1.8, H * 0.5, L * 0.4);
      cyl(p, LIME, [1, 7, 1], [0, 3.5, 0]);
      ball(p, WHITE, 2.6, [0, 7.6, 0]);
      ball(p, DARK, 1.1, [0, 7.8, 1.1]);
      return p;
    });
    return (t, k) => eyes.forEach((p, i) => {
      p.scale.setScalar(Math.max(0.01, k));
      p.rotation.z = Math.sin(t * 4 + i * 3) * 0.4;
      p.rotation.x = Math.sin(t * 3 + i) * 0.3;
    });
  },
  stealth(root, { H }) {   // a radar dish unfolds and turns
    const mast = pivot(root, 0, H, -3);
    box(mast, DARK, [0.7, 3, 0.7], [0, 1.5, 0]);
    const dish = pivot(mast, 0, 3.4, 0);
    box(dish, GREY, [7, 3, 0.6], [0, 0, 0]);
    box(dish, 0x35ff5a, [1, 1, 0.8], [0, 0, 0.3]);
    return (t, k) => { mast.scale.setScalar(Math.max(0.01, k)); dish.rotation.y = t * 6; };
  },
  b747: flaps(58, 62), a380: flaps(58, 66),
  schoolbus(root, { L }) {   // the stop arm swings out, lights flash and the door opens
    const arm = pivot(root, 4.7, 6, 2);
    box(arm, RED, [3.6, 3.6, 0.3], [2.4, 0, 0]);
    box(arm, WHITE, [2.4, 0.7, 0.4], [2.4, 0, 0]);
    const lamps = [-3.6, 3.6].flatMap((x) => [8.6, -12.5].map((z) => ball(root, ORANGE, 1.6, [x, 10.2, z])));
    const door = box(root, 0x9fd8ff, [0.3, 6.2, 2.6], [4.8, 5.6, 6]);
    return (t, k) => {
      arm.rotation.y = (1 - k) * Math.PI / 2;
      arm.visible = k > 0.05;
      door.position.z = 6 - k * 2.6;
      lamps.forEach((l, i) => { l.visible = k > 0.1 && Math.sin(t * 9 + (i % 2) * Math.PI) > 0; });
    };
  },
  taxi: cab(YELLOW), blackcab: cab(0x16171a, 3.9, 11), maxitaxi: cab(WHITE, 4.2, 11.6), tuktuk: cab(GREEN, 3.2, 10.2), pedicab: cab(RED, 2.8, 10),
  tram(root) {   // the pantograph rises and sparks on the wire while the doors slide
    const arm = pivot(root, 0, 11.6, -6);
    box(arm, DARK, [0.4, 5, 0.4], [0, 2.5, 0]);
    box(arm, GREY, [6, 0.4, 1], [0, 5.2, 0]);
    const spark = ball(arm, 0x9fd8ff, 1.8, [0, 5.8, 0]);
    const leaves = [-1, 1].flatMap((s) => [-1, 1].map((d) => ({ m: box(root, 0x9fd8ff, [0.3, 6, 1.8], [s * 4.8, 5.8, d * 0.95]), d })));
    return (t, k) => {
      arm.scale.y = 0.3 + 0.7 * k;
      spark.visible = k > 0.9 && Math.sin(t * 31) > 0.3;
      leaves.forEach(({ m, d }) => { m.position.z = d * (0.95 + k * 1.8); });
    };
  },
  mailvan(root) {   // the back doors open and letters flutter out
    const doors = [-1, 1].map((s) => {
      const p = pivot(root, s * 4, 6, -8.3);
      box(p, RED, [3.9, 6.4, 0.3], [-s * 2, 0, 0]);
      return p;
    });
    const letters = [...Array(9)].map(() => {
      const g = pivot(root, 0, 6, -9);
      box(g, WHITE, [2.6, 0.2, 1.8], [0, 0, 0]);
      box(g, RED, [0.6, 0.3, 0.6], [0.7, 0, -0.3]);
      return g;
    });
    return (t, k) => {
      doors.forEach((p, i) => { p.rotation.y = sides[i] * 1.9 * k; });
      letters.forEach((g, i) => {
        const u = t - 0.4 - i * 0.3;
        g.visible = u > 0 && u < 1.6;
        g.position.set(((i % 3) - 1) * u * 5, 6 + u * 9 - u * u * 7, -9 - u * 9);
        g.rotation.set(u * 4, u * 3 + i, 0);
      });
    };
  },
  scooter(root) {   // the carrier lid flips up and a pizza rises, spinning
    const lid = pivot(root, 0, 7.3, -6.2);
    box(lid, RED, [3.8, 0.4, 3.2], [0, 0, 1.6]);
    const pizza = pivot(root, 0, 7, -4.6);
    cyl(pizza, ORANGE, [6, 0.6, 6], [0, 0, 0]);
    cyl(pizza, YELLOW, [5, 0.7, 5], [0, 0.1, 0]);
    [[1.4, 0.6], [-1.2, 1.2], [0.2, -1.6], [-1.5, -0.7]].forEach(([x, z]) => cyl(pizza, RED, [1.1, 0.8, 1.1], [x, 0.2, z]));
    return (t, k) => {
      lid.rotation.x = -1.9 * k;
      pizza.visible = k > 0.1;
      pizza.position.y = 7 + k * 7 + Math.sin(t * 5);
      pizza.rotation.y = t * 4;
    };
  },
  buggy(root) {   // the rescue flag goes up and a float ring is thrown
    const pole = pivot(root, -2.4, 9.6, -3);
    box(pole, GREY, [0.4, 7, 0.4], [0, 3.5, 0]);
    const flag = pivot(pole, 0, 5.8, 0);
    box(flag, RED, [0.3, 2.6, 4], [0, 0, -2]);
    box(flag, YELLOW, [0.35, 1.3, 4], [0, -0.65, -2]);
    const ring = pivot(root, 0, 6, -6);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ball(ring, i % 4 < 2 ? RED : WHITE, 1.4, [Math.cos(a) * 2.2, 0, Math.sin(a) * 2.2]);
    }
    return (t, k) => {
      pole.scale.y = Math.max(0.01, k);
      flag.rotation.y = Math.sin(t * 12) * 0.45;
      const u = Math.min(1.4, Math.max(0, t - 0.5));
      ring.visible = t > 0.5 && k > 0.1;
      ring.position.set(u * 9, Math.max(1, 6 + u * 14 - u * u * 13), -6 - u * 8);
      ring.rotation.set(u * 2, u * 4, 0);
    };
  },
  balloon(root) {   // the burner roars under the envelope
    const flame = pivot(root, 0, 7.8, 0);
    cyl(flame, ORANGE, [2.4, 4, 2.4], [0, 2, 0]);
    cyl(flame, YELLOW, [1.4, 5.4, 1.4], [0, 2.7, 0]);
    return (t, k) => flame.scale.set(1, Math.max(0.01, k * (1 + Math.sin(t * 25) * 0.35)), 1);
  },
  airship(root) {   // a long rainbow banner unrolls behind
    const colours = [RED, ORANGE, YELLOW, LIME, BLUE, PURPLE];
    const strips = colours.map((c, i) => box(root, c, [0.3, 1.1, 1], [0, 3 + i * 1.1, -22]));
    return (t, k) => strips.forEach((s) => {
      s.scale.z = Math.max(0.01, k * 24);
      s.position.z = -20 - k * 12;
      s.position.x = Math.sin(t * 6) * 0.9;
    });
  },
  saucer(root) {   // a tractor beam and spinning lights
    const beam = [9, 7, 5].map((w, i) => {
      const m = cyl(root, 0x9fffd0, [w, 0.4, w], [0, 1.8 - i * 0.8, 0]);
      return m;
    });
    const spinner = pivot(root, 0, 5, 0);
    for (let i = 0; i < 6; i++) ball(spinner, i % 2 ? 0x35ff5a : YELLOW, 2, [Math.cos(i * 1.047) * 12, 0, Math.sin(i * 1.047) * 12]);
    return (t, k) => {
      spinner.rotation.y = t * 7;
      spinner.scale.setScalar(Math.max(0.01, k));
      beam.forEach((m, i) => {
        const u = (t * 1.5 + i / 3) % 1;
        m.position.y = 2 - u * 16;
        m.scale.x = m.scale.z = (4 + u * 16) * Math.max(0.01, k);
        m.visible = k > 0.1;
      });
    };
  },
  moonbuggy(root) {   // the dish opens out and turns while it floats
    const dish = pivot(root, 2.4, 11, 4.8);
    cyl(dish, GREY, [8, 0.4, 8], [0, 0, 0]);
    ball(dish, RED, 1.4, [0, 1.6, 0]);
    return (t, k) => {
      dish.scale.setScalar(Math.max(0.01, k));
      dish.rotation.set(0.5 * k, t * 3, 0);
    };
  },
  robot(root) {   // both arms swing up and down, fists clenched
    const arms = sides.map((s) => {
      const p = pivot(root, s * 5.2, 12.4, 0);
      box(p, GREY, [1.8, 6, 1.8], [0, -3, 0]);
      box(p, RED, [2.8, 2.6, 2.8], [0, -6.8, 0]);
      return p;
    });
    const spark = ball(root, YELLOW, 2, [0, 21, 0]);
    return (t, k) => {
      arms.forEach((p, i) => { p.rotation.x = -(1.4 + Math.sin(t * 9 + i * Math.PI) * 1.2) * k; });
      spark.visible = k > 0.1 && Math.sin(t * 20) > 0;
    };
  },
  heli(root, { W, L }) {   // the side doors slide back and a crate is lowered
    const doors = sides.map((s) => box(root, WHITE, [0.4, 5, 4], [s * W * 0.2, 5, 0]));
    const crate = pivot(root, 0, 3, 0);
    box(crate, BROWN, [3.4, 3.4, 3.4], [0, 0, 0]);
    const rope = box(root, GREY, [0.2, 1, 0.2], [0, 3, 0]);
    return (t, k) => {
      doors.forEach((d) => { d.position.z = -4.2 * k; });
      const drop = 9 * k;
      crate.position.y = 3 - drop;
      crate.scale.setScalar(Math.max(0.01, k));
      rope.position.y = 3 - drop / 2;
      rope.scale.y = Math.max(0.01, drop);
    };
  },
};

// Wing flaps slide down and nav lights blink.
function flaps(span, length) {
  return (root) => {
    const parts = sides.map((s) => {
      const p = pivot(root, s * span * 0.25, 5, -length * 0.06);
      box(p, GREY, [span * 0.22, 0.5, 3], [0, 0, -1.5]);
      return p;
    });
    const lamps = sides.map((s) => ball(root, s < 0 ? RED : 0x35ff5a, 2.6, [s * span * 0.49, 6, -length * 0.1]));
    return (t, k) => {
      parts.forEach((p) => { p.position.z = -length * 0.06 - k * 3; p.rotation.x = -0.6 * k; });
      lamps.forEach((l) => { l.visible = k > 0.1 && Math.sin(t * 12) > 0; });
    };
  };
}
