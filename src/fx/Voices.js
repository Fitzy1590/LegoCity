// Animal calls, the moon rocket, kart race moments, sword swoosh and a few action sounds.
// All made here from scratch (no recordings, no film clips): each is rendered once, then replayed.
import { FX } from './Sound.js';
import { render, sfx } from './Engine.js';

const TAU = Math.PI * 2;
const clamp = (x) => Math.max(0, Math.min(1, x));
const rand = () => Math.random() * 2 - 1;

// One voice: f(t) is the pitch, saw mixes sine (0) to sawtooth (1), noise is filtered by `low`
// (near 0 is a deep rumble, 1 is hiss), am is a tremble in Hz. Fades in over `rise` and out at the end.
function voice({ len, f, saw = 0, noise = 0, low = 0.1, am = 0, depth = 0.6, rise = 0.03, fall = 0.15, drive = 1.6 }) {
  let phase = 0, n = 0;
  return (t, i, rate) => {
    if (t < 0 || t > len) return 0;
    phase += (f ? f(t) : 0) / rate;
    n += (rand() - n) * low;
    const p = phase % 1, wave = f ? Math.sin(TAU * p) * (1 - saw) + (2 * p - 1) * saw : 0;
    const shake = am ? 1 - depth * (0.5 + 0.5 * Math.sin(TAU * am * t)) : 1;
    return Math.tanh((wave + n * noise) * drive) * shake * clamp(t / rise) * clamp((len - t) / fall);
  };
}
// parts: [start time, voice] pairs, added together.
function make(parts) {
  let buffer = null;
  return (volume = 0.3, speed = 1) => {
    if (!buffer) {
      const length = Math.max(...parts.map(([at, v, len]) => at + len));
      const voices = parts.map(([at, v]) => [at, voice(v)]);
      const rate = 22050;
      buffer = render(length, (t) => {
        let sum = 0;
        for (const [at, v] of voices) sum += v(t - at, 0, rate);
        return Math.max(-1, Math.min(1, sum));
      }, rate);
    }
    sfx(buffer, volume, speed);
  };
}
const one = (at, v) => [at, v, v.len];
const sound = (...parts) => make(parts.map(([at, v]) => one(at, v)));
const times = (count, gap, v) => Array.from({ length: count }, (_, i) => [i * gap, v]);
const line = (from, to, len) => (t) => from + (to - from) * clamp(t / len);
const arc = (from, peak, len) => (t) => from + (peak - from) * Math.sin(Math.PI * clamp(t / len));
const wobble = (f, hz, amount) => (t) => f(t) * (1 + amount * Math.sin(TAU * hz * t));
const note = (hz, len, more) => ({ len, f: () => hz, rise: 0.01, fall: len * 0.8, ...more });
const tune = (notes, step, more) => notes.map((hz, i) => [i * step, note(hz, step * 1.6, more)]);

export const ANIMALS = {
  giraffe: sound([0, { len: 1, f: wobble(arc(95, 125, 1), 5, 0.03), saw: 0.3, rise: 0.2, fall: 0.3 }]),
  elephant: sound([0, { len: 1.2, f: wobble(arc(280, 660, 1.2), 11, 0.05), saw: 0.9, noise: 0.5, low: 0.4, drive: 2.5 }]),
  lion: sound([0, { len: 1.5, f: arc(62, 105, 1.5), saw: 1, noise: 2.5, low: 0.08, am: 27, depth: 0.5, rise: 0.15, fall: 0.6, drive: 3 }]),
  zebra: sound([0, { len: 0.9, f: wobble(line(950, 420, 0.9), 17, 0.12), saw: 0.6, noise: 0.3, low: 0.5 }]),
  monkey: sound(...[380, 620, 430, 720, 820].map((hz, i) => [i * 0.17, { len: 0.13, f: arc(hz * 0.8, hz * 1.25, 0.13), saw: 0.3 }])),
  panda: sound(...times(2, 0.42, { len: 0.32, f: wobble(arc(430, 560, 0.32), 22, 0.07), saw: 0.5 })),
  penguin: sound(...times(3, 0.27, { len: 0.2, f: line(520, 390, 0.2), saw: 0.8, am: 46, depth: 0.7 })),
  hippo: sound(...times(3, 0.34, { len: 0.24, f: arc(70, 100, 0.24), saw: 0.8, noise: 1, low: 0.05, drive: 3 })),
  crocodile: sound([0, { len: 1.1, f: () => 52, saw: 1, noise: 1.5, low: 0.35, am: 19, depth: 0.8, rise: 0.2, fall: 0.4 }]),
  flamingo: sound(...times(2, 0.3, { len: 0.22, f: arc(520, 780, 0.22), saw: 0.9, am: 70, depth: 0.5 })),
  kangaroo: sound(...times(3, 0.2, { len: 0.09, f: line(380, 180, 0.09), saw: 0.4, noise: 1.2, low: 0.2, fall: 0.06 })),
  tortoise: sound([0, { len: 1.1, f: line(190, 130, 1.1), saw: 0.7, am: 13, depth: 0.9, rise: 0.2 }]),
};
const munch = sound(...times(4, 0.19, { len: 0.11, noise: 1.6, low: 0.25, fall: 0.07 }));

export const ROCKET = {
  countdown: sound([0, note(523, 0.45)], [0, note(1046, 0.45, { saw: 0.2 })]),
  launch: sound([0, { len: 3.2, f: line(40, 110, 3.2), saw: 0.8, noise: 3, low: 0.06, am: 31, depth: 0.25, rise: 0.4, fall: 1.2, drive: 2.5 }],
    [0.2, { len: 2.6, f: line(120, 620, 2.6), noise: 0.4, low: 0.6, rise: 1, fall: 1 }]),
  space: sound(...[262, 392, 494, 659].map((hz, i) => [i * 0.22, { len: 2.4 - i * 0.22, f: wobble(() => hz, 4, 0.006), rise: 0.5, fall: 1.2, drive: 0.5 }])),
  collect: sound([0, note(1319, 0.18)], [0.07, note(1976, 0.3)]),
  dive: sound([0, { len: 2.2, f: wobble(line(1500, 260, 2.2), 9, 0.04), noise: 0.5, low: 0.7, rise: 0.3, fall: 0.3 }]),
  boom: sound([0, { len: 0.5, f: line(130, 34, 0.5), noise: 4, low: 0.5, rise: 0.005, fall: 0.3, drive: 3 }],
    [0.05, { len: 5, f: line(46, 28, 5), noise: 5, low: 0.025, am: 7, depth: 0.35, rise: 0.05, fall: 3.5, drive: 2.5 }],
    ...[0.7, 1.1, 1.35, 1.9, 2.3, 2.9, 3.4].map((at) => [at, { len: 0.12, f: line(700 - at * 90, 200, 0.12), noise: 2, low: 0.3, fall: 0.1 }])),
  chute: sound([0, { len: 0.5, noise: 4, low: 0.07, rise: 0.01, fall: 0.4 }], ...tune([392, 494, 587, 784], 0.22).map(([at, v]) => [at + 0.3, v])),
};

export const MOMENTS = {
  rev: sound([0, { len: 0.7, f: arc(55, 165, 0.7), saw: 1, noise: 1, low: 0.1, am: 34, depth: 0.45, drive: 3 }]),
  go: sound([0, { len: 0.7, f: wobble(line(1150, 2100, 0.5), 28, 0.06), noise: 0.3, low: 0.8 }]),
  fanfare: sound(...[[0, 392], [0.16, 523], [0.32, 659], [0.48, 784], [0.8, 659], [0.96, 784]].map(([at, hz]) => [at, { len: at === 0.96 ? 0.9 : 0.22, f: wobble(() => hz, 6, 0.008), saw: 0.7, drive: 1 }])),
  swoosh: sound([0, { len: 0.3, f: arc(95, 190, 0.3), saw: 0.5, noise: 1.8, low: 0.22, rise: 0.12, fall: 0.15, drive: 1 }],
    [0.05, { len: 0.55, f: wobble(() => 110, 8, 0.03), saw: 0.3, rise: 0.05, fall: 0.45, drive: 0.6 }]),
};

const quack = sound([0, { len: 0.17, f: line(560, 330, 0.17), saw: 0.9, am: 90, depth: 0.6, drive: 2.5 }], [0.23, { len: 0.2, f: line(500, 290, 0.2), saw: 0.9, am: 85, depth: 0.6, drive: 2.5 }]);
const chime = sound([0, note(988, 1)], [0, note(2470, 0.5, { drive: 0.3 })], [0.42, note(784, 1.3)], [0.42, note(1960, 0.6, { drive: 0.3 })]);
const spring = sound([0, { len: 0.8, f: (t) => 170 + 260 * clamp(t * 4) + 190 * Math.exp(-t * 3) * Math.sin(TAU * 11 * t), saw: 0.25, rise: 0.008, fall: 0.6 }]);
// Our own ice cream van tune.
const scoops = sound(...[784, 988, 880, 1175, 0, 1047, 880, 988, 784, 659, 784, 880, 0, 1175, 988, 784]
  .flatMap((hz, i) => hz ? [[i * 0.19, note(hz, 0.3, { saw: 0.25 })]] : []));

Object.assign(FX, {
  boing: () => spring(0.35),
  ding: () => chime(0.3),
  quack: (d) => { for (let t = 0; t < d; t += 0.8) setTimeout(() => quack(0.3, 0.92 + Math.random() * 0.16), t * 1000); },
  scoops: () => scoops(0.28),
});

addEventListener('animal', (e) => {
  const { kind, what } = e.detail;
  if (what === 'feed') munch(0.3);
  setTimeout(() => ANIMALS[kind]?.(0.35), what === 'feed' ? 800 : 0);
});
addEventListener('rocket', (e) => ROCKET[e.detail.what]?.(e.detail.what === 'boom' ? 0.6 : 0.35));
