// Race Car City's toy tracks, as plain numbers (no imports, so tests can check them). A track is a
// closed list of samples: where the road is, which way is up, and how far round. `air` samples are a
// jump: no road is drawn there, and the car flies the line.
export const HALF = 15;        // half the road width
export const WALL = 6;         // height of the side walls
const STEP = 3;
const ease = (t) => t * t * (3 - 2 * t);

function builder() {
  const s = [];
  let x = 0, y = 0, z = 0, h = 0;   // h: heading, forward is (sin h, cos h)
  const add = (px, py, pz, up = [0, 1, 0], air = false, boost = false) => s.push({ x: px, y: py, z: pz, ux: up[0], uy: up[1], uz: up[2], air, boost });
  add(0, 0, 0);
  const run = (length, fn) => {
    const n = Math.max(2, Math.ceil(length / STEP));
    for (let i = 1; i <= n; i++) fn(i / n);
  };
  const t = {
    straight(len, { rise = 0, boost = false } = {}) {
      const ox = x, oy = y, oz = z, fx = Math.sin(h), fz = Math.cos(h);
      run(Math.hypot(len, rise), (u) => add(ox + fx * len * u, oy + rise * ease(u), oz + fz * len * u, undefined, false, boost && u < 0.6));
      x = ox + fx * len; y = oy + rise; z = oz + fz * len;
      return t;
    },
    // deg > 0 turns left. More than 360 with a rise makes a spiral. The road leans into the bend.
    turn(deg, r, { rise = 0, bank = 0.35 } = {}) {
      const a = (deg * Math.PI) / 180, way = Math.sign(a), h0 = h, oy = y;
      const cx = x + Math.cos(h) * r * way, cz = z - Math.sin(h) * r * way;
      const at = (u) => [cx - Math.cos(h0 + a * u) * r * way, cz + Math.sin(h0 + a * u) * r * way];
      run(Math.hypot(Math.abs(a) * r, rise), (u) => {
        const [px, pz] = at(u), lean = bank * Math.min(1, Math.min(u, 1 - u) * 6);
        const ix = (cx - px) / r, iz = (cz - pz) / r;   // towards the middle of the bend
        add(px, oy + rise * ease(u), pz, [ix * Math.sin(lean), Math.cos(lean), iz * Math.sin(lean)]);
      });
      [x, z] = at(1); h = h0 + a; y = oy + rise;
      return t;
    },
    // A loop-the-loop. It steps `side` to the left on the way round, so it clears its own entrance.
    loop(r, side = 2 * HALF + 12) {
      const ox = x, oy = y, oz = z, fx = Math.sin(h), fz = Math.cos(h), lx = Math.cos(h), lz = -Math.sin(h);
      // ring: where the whole loop is, so the camera can stand back and watch it.
      const ring = { x: ox + lx * side / 2, y: oy + r, z: oz + lz * side / 2, fx, fz, r };
      run(Math.hypot(Math.PI * 2 * r, side), (u) => {
        const a = u * Math.PI * 2, f = r * Math.sin(a), l = side * ease(u);
        add(ox + fx * f + lx * l, oy + r * (1 - Math.cos(a)), oz + fz * f + lz * l, [-fx * Math.sin(a), Math.cos(a), -fz * Math.sin(a)], false, u < 0.08);
        s[s.length - 1].ring = ring;
      });
      x = ox + lx * side; z = oz + lz * side;
      return t;
    },
    // A barrel roll along a straight: the road twists right over and back.
    corkscrew(len, r = 16) {
      const ox = x, oy = y, oz = z, fx = Math.sin(h), fz = Math.cos(h), lx = Math.cos(h), lz = -Math.sin(h);
      run(Math.hypot(len, Math.PI * 2 * r), (u) => {
        const a = ease(u) * Math.PI * 2;
        add(ox + fx * len * u + lx * r * Math.sin(a), oy + r * (1 - Math.cos(a)), oz + fz * len * u + lz * r * Math.sin(a), [-lx * Math.sin(a), Math.cos(a), -lz * Math.sin(a)]);
      });
      x = ox + fx * len; z = oz + fz * len;
      return t;
    },
    // A ramp, a gap with nothing under it, and the landing. The car always makes it.
    jump(len = 90, high = 24) {
      t.straight(36, { rise: 6, boost: true });
      const ox = x, oy = y, oz = z, fx = Math.sin(h), fz = Math.cos(h);
      run(len, (u) => add(ox + fx * len * u, oy + 4 * high * u * (1 - u) - 6 * Math.max(0, u - 0.7) / 0.3, oz + fz * len * u, undefined, u < 1));
      x = ox + fx * len; y = oy - 6; z = oz + fz * len;
      return t;
    },
    // Curve back to the start line, arriving straight.
    home() {
      const gap = Math.hypot(x, z), k = Math.min(260, gap * 0.45);
      const p = [[x, z], [x + Math.sin(h) * k, z + Math.cos(h) * k], [0, -k], [0, 0]], oy = y;
      const at = (u, i) => (1 - u) ** 3 * p[0][i] + 3 * (1 - u) ** 2 * u * p[1][i] + 3 * (1 - u) * u * u * p[2][i] + u ** 3 * p[3][i];
      run(gap * 1.25, (u) => add(at(u, 0), oy * (1 - ease(u)), at(u, 1)));
      s.pop();   // the start is already there
      return t;
    },
    done() {
      let d = 0;
      s.forEach((q, i) => {
        if (i) d += Math.hypot(q.x - s[i - 1].x, q.y - s[i - 1].y, q.z - s[i - 1].z);
        q.d = d;
      });
      const last = s[s.length - 1];
      return { samples: s, length: d + Math.hypot(last.x, last.y, last.z) };
    },
  };
  return t;
}

export const TRACKS = [
  { id: 'loop', name: 'LOOP LAND', road: 0xff7a12, wall: 0x0055bf, sky: 0x7fc8ff,
    make: (t) => t.straight(160, { boost: true }).loop(46).straight(80).turn(90, 110).straight(60).jump(80, 22)
      .straight(60).turn(90, 110).straight(120, { boost: true }).loop(38).straight(100).turn(90, 100).straight(120) },
  { id: 'spiral', name: 'SPIRAL PEAK', road: 0x2f9be8, wall: 0xf2cd37, sky: 0xffc9a0,
    make: (t) => t.straight(150).turn(720, 90, { rise: 100, bank: 0.3 }).straight(90, { boost: true }).jump(110, 16)
      .straight(70, { rise: -20 }).turn(90, 100).straight(140, { rise: -74, boost: true }).turn(90, 100).straight(140).loop(40).straight(180).turn(90, 120).straight(6) },
  { id: 'twist', name: 'TWISTER', road: 0x35a352, wall: 0xe4509a, sky: 0x2a1c5a,
    make: (t) => t.straight(120, { boost: true }).corkscrew(240).straight(60).turn(90, 90).turn(-90, 90).turn(90, 90).straight(60, { rise: 30 })
      .turn(90, 110, { rise: 0 }).straight(80, { boost: true }).jump(100, 26).straight(120, { rise: -30 }).corkscrew(220).straight(80).turn(90, 110).straight(80) },
  { id: 'mega', name: 'MEGA JUMP', road: 0xc91a09, wall: 0xf4f4f4, sky: 0x9fe0ff,
    make: (t) => t.straight(140, { boost: true }).jump(120, 34).straight(80).turn(90, 100).straight(100, { boost: true }).jump(140, 40)
      .straight(60).turn(360, 80, { rise: 50 }).turn(90, 100).straight(160, { rise: -50, boost: true }).loop(52).straight(80).jump(90, 26).straight(60).turn(90, 110).straight(60) },
];
export function buildTrack(n) {
  const t = builder();
  TRACKS[n].make(t).home();
  return t.done();
}
