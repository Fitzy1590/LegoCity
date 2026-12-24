// Engine loops made from how an engine works: each cylinder fires in its turn, and the bangs ring down
// an exhaust pipe. The idea is from github.com/Meenic/firing-order; this is our own small version,
// worked out once per engine, so it costs nothing while driving.
// Each engine is two loops, ticking over and revving hard, which Engine.js fades between.

// fire: when in the engine's cycle (0..1) the bangs come. low/high: cycles a second in each loop.
// pipe: exhaust length in ms. ring: how much it echoes. tone: brightness in Hz. rasp: hiss in a bang.
// uneven: how much the cylinders differ, which gives the burble.
const even = (n) => Array.from({ length: n }, (_, i) => i / n);
const PISTON = {
  race0: { fire: [0, 0.125, 0.375, 0.5, 0.625, 0.75, 0.8125, 0.875], low: 9, high: 28, pipe: 7.5, ring: 0.55, tone: 1500, rasp: 0.25, uneven: 0.45 },  // muscle V8
  race1: { fire: even(6), low: 12, high: 38, pipe: 5.5, ring: 0.5, tone: 2000, rasp: 0.2, uneven: 0.15 },          // straight six
  race2: { fire: even(4), low: 15, high: 50, pipe: 4.5, ring: 0.55, tone: 2400, rasp: 0.3, uneven: 0.2 },          // hot four
  race3: { fire: [0, 0.22, 0.5, 0.72], low: 13, high: 40, pipe: 8, ring: 0.5, tone: 1400, rasp: 0.2, uneven: 0.35 }, // boxer
  race4: { fire: even(10), low: 11, high: 40, pipe: 3.8, ring: 0.6, tone: 2900, rasp: 0.2, uneven: 0.12 },         // V10
  race5: { fire: even(12), low: 9, high: 32, pipe: 4.2, ring: 0.55, tone: 2500, rasp: 0.18, uneven: 0.1 },         // V12
  v8: { fire: even(8), low: 9, high: 26, pipe: 9, ring: 0.6, tone: 1100, rasp: 0.3, uneven: 0.5 },
  growl: { fire: [0, 0.125, 0.375, 0.5, 0.625, 0.75, 0.8125, 0.875], low: 7, high: 18, pipe: 11, ring: 0.6, tone: 800, rasp: 0.3, uneven: 0.5 },
  sedan: { fire: even(4), low: 13, high: 36, pipe: 6, ring: 0.4, tone: 1300, rasp: 0.15, uneven: 0.15 },
  van: { fire: even(4), low: 11, high: 30, pipe: 7.5, ring: 0.45, tone: 1000, rasp: 0.2, uneven: 0.2 },
  diesel: { fire: even(6), low: 6, high: 17, pipe: 10, ring: 0.45, tone: 1700, rasp: 0.8, uneven: 0.25 },
  mech: { fire: even(4), low: 7, high: 19, pipe: 3, ring: 0.65, tone: 2200, rasp: 0.7, uneven: 0.4 },              // clattery plant
  deep: { fire: even(6), low: 4, high: 10, pipe: 15, ring: 0.65, tone: 500, rasp: 0.4, uneven: 0.35 },             // tanks and ships
  chug: { fire: [0], low: 8, high: 19, pipe: 9, ring: 0.5, tone: 900, rasp: 0.3, uneven: 0.2 },                    // one big cylinder
  moto: { fire: [0, 0.4375], low: 11, high: 40, pipe: 6, ring: 0.5, tone: 1900, rasp: 0.25, uneven: 0.2 },         // V-twin
  buzz: { fire: [0, 0.5], low: 22, high: 62, pipe: 2.6, ring: 0.65, tone: 3000, rasp: 0.45, uneven: 0.2 },         // two-stroke
  prop: { fire: even(9), low: 9, high: 17, pipe: 8, ring: 0.45, tone: 900, rasp: 0.35, uneven: 0.3 },              // radial, for propellers
};
export const piston = (voice) => !!PISTON[voice];

const RATE = 22050;
// Its own dice, so a loop sounds the same every time.
const dice = () => { let n = 7; return () => ((n = (n * 16807) % 2147483647) / 2147483647) * 2 - 1; };
// Filter a ring of samples twice round, so the end runs into the start without a click.
const round = (d, f) => { for (let pass = 0; pass < 2; pass++) for (let i = 0; i < d.length; i++) d[i] = f(pass ? d[i] : d[i], i, pass); };

function bangs(spec, speed) {
  const cycles = Math.max(4, Math.round(speed)), size = Math.round((RATE * cycles) / speed), dry = new Float32Array(size), rand = dice();
  const strength = spec.fire.map(() => 1 + rand() * spec.uneven);
  const length = Math.round(RATE * Math.min(0.012, 0.7 / (speed * spec.fire.length)));
  for (let c = 0; c < cycles; c++) spec.fire.forEach((at, k) => {
    const from = Math.round(((c + at) / cycles) * size), v = strength[k] * (1 + rand() * 0.08);
    for (let i = 0; i < length * 3; i++) {
      const fade = Math.exp(-i / (length * 0.6));
      dry[(from + i) % size] += v * fade * (Math.sin(Math.min(Math.PI * 2, (i / length) * Math.PI * 2)) + rand() * spec.rasp);
    }
  });
  // The pipe: an echo that comes back upside down, duller each time, then the tailpipe's low pass.
  const wet = new Float32Array(size), delay = Math.max(2, Math.round((spec.pipe / 1000) * RATE));
  const k = 1 - Math.exp((-2 * Math.PI * spec.tone) / RATE);
  let dull = 0, out = 0;
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < size; i++) {
    dull += (wet[(i - delay + size) % size] - dull) * 0.5;
    wet[i] = dry[i] - dull * spec.ring;
  }
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < size; i++) {
    out += (wet[i] - out) * k;
    if (pass) dry[i] = out;
  }
  return dry;
}

// Things that are not pistons: [seconds, sample(t, noise, low noise)]. Whole numbers of Hz, so they loop.
const OTHER = {
  turbo: (hard) => (t, n, soft) => soft * 1.6 + 0.3 * Math.sin(2 * Math.PI * (hard ? 1500 : 620) * t) + 0.15 * Math.sin(2 * Math.PI * (hard ? 2260 : 934) * t),  // jet
  rotor: (hard) => (t, n, soft) => { const chop = Math.max(0, Math.sin(2 * Math.PI * (hard ? 17 : 12) * t)) ** 3; return (soft * 3 + Math.sin(2 * Math.PI * 55 * t)) * (0.2 + chop) + n * 0.03; },
  hover: (hard) => (t, n, soft) => { const f = hard ? 330 : 150; return 0.5 * Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(2 * Math.PI * f * 2.5 * t) + soft * 0.4; },  // electric
};

// The two loops for a voice, as sample arrays; null if it keeps its recording.
export function loops(voice) {
  let made = null;
  if (PISTON[voice]) made = [bangs(PISTON[voice], PISTON[voice].low), bangs(PISTON[voice], PISTON[voice].high)];
  else if (OTHER[voice]) made = [false, true].map((hard) => {
    const d = new Float32Array(RATE), rand = dice(), sample = OTHER[voice](hard), noise = new Float32Array(RATE).map(rand);
    const soft = noise.slice(), k = hard ? 0.3 : 0.12;
    let low = 0;
    round(soft, (v, i, pass) => (low += (noise[i] - low) * k));
    return d.map((_, i) => sample(i / RATE, noise[i], soft[i]));
  });
  if (!made) return null;
  // Evened out so no engine shouts: the same average loudness for all.
  made.forEach((d) => {
    const rms = Math.sqrt(d.reduce((s, v) => s + v * v, 0) / d.length) || 1;
    for (let i = 0; i < d.length; i++) d[i] = Math.tanh((d[i] / rms) * 0.22);
  });
  return made;
}
// How much faster the revving loop beats than the idling one.
export const spread = (voice) => (PISTON[voice] ? PISTON[voice].high / PISTON[voice].low : 2.2);
export { RATE };
