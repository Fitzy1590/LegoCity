// Animal calls, the moon rocket, kart race moments, sword swoosh and a few action sounds.
// All made here from scratch (no recordings, no film clips): each is rendered once, then replayed.
import { FX, TRICKS, SHOTS, audio, out } from './Sound.js';
import { render, sfx } from './Engine.js';
import { MORE_TANKS } from '../vehicle/MoreTanks.js';
import { HAULERS } from '../vehicle/HaulerList.js';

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
      const rate = 22050;
      buffer = render(length, () => 0, rate);
      const data = buffer.getChannelData(0);
      for (const [at, v, len] of parts) {   // each voice only over its own stretch, so long ones stay quick
        const play = voice(v), from = Math.floor(at * rate), to = Math.min(data.length, from + Math.ceil(len * rate));
        for (let i = from; i < to; i++) data[i] = Math.max(-1, Math.min(1, data[i] + play(i / rate - at, 0, rate)));
      }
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
  cast: sound([0, { len: 0.35, f: line(300, 900, 0.35), noise: 1.2, low: 0.6, fall: 0.2 }], [0.36, { len: 0.3, noise: 3, low: 0.18, fall: 0.25 }]),
  bite: sound(...[0, 0.16, 0.32].map((at) => [at, { len: 0.12, f: arc(700, 1500, 0.12), noise: 0.8, low: 0.5 }])),
  reel: sound(...times(3, 0.035, { len: 0.02, noise: 3, low: 0.7, fall: 0.015 })),
  catch: sound([0, { len: 0.5, noise: 3.5, low: 0.22, fall: 0.4 }], ...[523, 784, 659, 1047].map((hz, i) => [0.2 + i * 0.12, note(hz, 0.35, { saw: 0.4 })])),
  snap: sound([0, { len: 0.08, noise: 4, low: 0.9 }], [0.02, { len: 0.5, f: wobble(line(700, 120, 0.5), 18, 0.15), saw: 0.5 }]),
  dive: sound([0, { len: 1.1, noise: 3, low: 0.09, fall: 0.9 }], ...[0, 1, 2, 3, 4].map((i) => [0.25 + i * 0.13, { len: 0.1, f: line(280 + i * 70, 700 + i * 90, 0.1), fall: 0.05 }])),
  surface: sound(...[0, 1, 2, 3].map((i) => [i * 0.11, { len: 0.1, f: line(300 + i * 110, 900 + i * 110, 0.1), fall: 0.05 }]), [0.45, { len: 0.7, noise: 2.5, low: 0.3, fall: 0.6 }]),
  treasure: sound(...[1175, 1480, 1760, 2349].map((hz, i) => [i * 0.07, note(hz, 0.45)])),
  wash: sound([0, { len: 3, noise: 1.6, low: 0.4, am: 6, depth: 0.4, rise: 0.2, fall: 0.6 }], ...Array.from({ length: 22 }, (_, i) => [0.1 + i * 0.125, { len: 0.09, f: line(500 + (i * 7 % 5) * 130, 1400 + (i * 7 % 5) * 150, 0.09), fall: 0.05 }])),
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

// Every vehicle's action button has its own sound, as long as its animation. Each recipe takes
// the length t and a couple of numbers that no other vehicle shares.
const every = (t, gap, fn) => Array.from({ length: Math.max(1, Math.floor(t / gap)) }, (_, i) => fn(i * gap, i)).flat();
const part = (at, v) => [[at, v]];
const siren = (lo, hi, swing) => (t) => [[0, { len: t, f: (x) => lo + (hi - lo) * (0.5 - 0.5 * Math.cos(TAU * x / swing)), saw: 0.6, drive: 1 }]];
const twotone = (a, b, gap) => (t) => every(t, gap, (at, i) => part(at, { len: gap, f: () => (i % 2 ? b : a), saw: 0.3, fall: 0.05 }));
const beeps = (hz, gap, on = 0.5) => (t) => every(t, gap, (at) => part(at, { len: gap * on, f: () => hz, saw: 0.3, fall: 0.03 }));
const rush = (from, to, low) => (t) => [[0, { len: t, f: line(from, to, t), saw: 0.6, noise: 1.6, low, rise: 0.25, fall: t * 0.4 }]];
const motor = (hz, shake) => (t) => [[0, { len: t, f: (x) => hz * (1 + 0.5 * clamp(x * 2) * clamp((t - x) * 2)), saw: 0.9, noise: 0.6, low: 0.1, am: shake, depth: 0.5, rise: 0.15, fall: 0.3, drive: 2 }],
  [t - 0.18, { len: 0.18, f: line(160, 60, 0.18), noise: 2, low: 0.2, fall: 0.12 }]];
const pour = (low, grain) => (t) => [[0, { len: t, noise: 2.2, low, am: grain, depth: 0.55, rise: 0.2, fall: 0.4 }]];
const clunks = (hz, gap) => (t) => every(t, gap, (at, i) => [[at, { len: 0.16, f: line(hz * (1 + (i % 3) * 0.12), hz * 0.4, 0.16), noise: 1.4, low: 0.2, rise: 0.004, fall: 0.12, drive: 2.5 }]]);
const melody = (notes, step, saw = 0.2) => (t) => every(t, step, (at, i) => (notes[i % notes.length] ? part(at, note(notes[i % notes.length], step * 1.5, { saw })) : []));
const growl = (from, to, shake) => (t) => [[0, { len: t, f: arc(from, to, t), saw: 1, noise: 2, low: 0.09, am: shake, depth: 0.55, rise: 0.12, fall: 0.5, drive: 3 }]];
const chomps = (hz, gap) => (t) => every(t, gap, (at) => [[at, { len: 0.1, noise: 3, low: 0.35, rise: 0.004, fall: 0.08 }], [at + 0.02, { len: 0.16, f: line(hz, hz * 0.45, 0.16), saw: 0.8, drive: 3 }]]);
const bubbles = (hz, gap) => (t) => every(t, gap, (at, i) => part(at, { len: 0.11, f: line(hz * (1 + (i * 7 % 5) * 0.18), hz * 2.4 + (i * 7 % 5) * 90, 0.11), fall: 0.05 }));
const bang = (hz, tail) => (t) => [[0, { len: Math.max(t, tail), f: line(hz, hz * 0.3, 0.4), noise: 5, low: 0.05, rise: 0.004, fall: tail, drive: 3 }]];
const fireworks = (hz, gap) => (t) => every(t, gap, (at, i) => [[at, { len: 0.45, f: line(hz, hz * 2.6, 0.45), noise: 0.2, low: 0.8 }], [at + 0.45, { len: 0.4, noise: 3, low: 0.6 - (i % 3) * 0.15, rise: 0.004, fall: 0.35 }]]);
const RECIPES = {
  raceflame: rush(100, 640, 0.25), racejet: rush(240, 1900, 0.6), racescorpion: rush(80, 520, 0.2), racefang: rush(70, 460, 0.15), racebubble: rush(410, 1500, 0.5), racezap: rush(360, 2100, 0.65),
  racearrow: rush(90, 600, 0.2), racecomet: rush(112, 690, 0.32), racefalcon: rush(134, 780, 0.44), racebolt: rush(156, 870, 0.56), raceblaze: rush(178, 960, 0.2), racethunder: rush(200, 1050, 0.32), racebruiser: rush(222, 1140, 0.44), racerally: rush(244, 1230, 0.56), racestocker: rush(266, 1320, 0.2), racezoom: rush(288, 1410, 0.32), raceslider: rush(310, 1500, 0.44), racespeedster: rush(332, 1590, 0.56), racehotrod: rush(354, 1680, 0.2), racedragster: rush(376, 1770, 0.32), racestreak: rush(398, 1860, 0.44),
  red: rush(220, 900, 0.5), purple: rush(330, 1300, 0.7), custom: rush(160, 760, 0.35), batmobile: rush(90, 420, 0.12), rocketcar: rush(70, 1100, 0.2), motorbike: growl(90, 260, 46),
  skydragon: growl(80, 200, 11), firedragon: growl(55, 150, 8), icedragon: growl(150, 320, 14), hydra: growl(70, 190, 17), golddragon: growl(100, 240, 12), lavadragon: growl(40, 110, 7), stormdragon: growl(180, 420, 24), rainbowdragon: growl(220, 440, 10), wyvern: growl(200, 500, 21), nightwyvern: growl(260, 620, 27),
  plane: rush(400, 700, 0.8), prop: motor(130, 48), glider: rush(300, 520, 0.95), jet: rush(700, 2100, 0.6), airliner: rush(260, 520, 0.25), seaplane: motor(105, 39), b737: melody([659, 784, 988, 0, 988, 1175], 0.18), b747: rush(180, 440, 0.15),
  a380: melody([523, 659, 784, 1047, 784, 1047, 1319, 0], 0.14, 0.5), orion: beeps(1760, 0.9, 0.12),
  police: siren(620, 1350, 1.1), sheriff: siren(480, 1500, 0.55), ambulance: twotone(760, 570, 0.45), tow: motor(70, 11),
  woolies: melody([784, 988, 1175], 0.16), flatbed: clunks(210, 0.42), logger: clunks(120, 0.5), tipper: pour(0.12, 23), mixer: motor(62, 7), tractor: pour(0.3, 11), digger: clunks(150, 0.65),
  garbage: clunks(330, 0.34), dozer: motor(44, 13), tanker: pour(0.75, 4), fire: pour(0.5, 3), snowplough: pour(0.9, 6), icecream: () => [],
  bus: (t) => [[0, { len: 0.7, noise: 1.5, low: 0.8, fall: 0.5 }], [0.5, note(880, 0.6)], [0.8, note(698, 0.9)], [t - 0.7, { len: 0.7, noise: 1.5, low: 0.8, fall: 0.5 }]],
  bendybus: (t) => [[0, { len: 0.8, noise: 1.5, low: 0.65, fall: 0.6 }], [0.6, note(659, 0.6)], [0.9, note(523, 0.9)], [t - 0.8, { len: 0.8, noise: 1.5, low: 0.65, fall: 0.6 }]],
  bouncy: (t) => [[0, { len: 0.45, f: line(300, 80, 0.45), saw: 0.3 }], [0.45, { len: Math.max(0.6, t - 0.45), f: wobble(line(160, 900, 0.5), 13, 0.12), saw: 0.2, fall: 0.5 }]],
  monster: growl(60, 190, 31), eltoro: growl(48, 130, 17), gravedigger: siren(150, 520, 0.9), dalmatian: (t) => every(t, 0.55, (at) => [[at, { len: 0.13, f: arc(330, 560, 0.13), saw: 0.8, noise: 1, low: 0.3, drive: 3 }], [at + 0.19, { len: 0.17, f: arc(280, 470, 0.17), saw: 0.8, noise: 1, low: 0.3, drive: 3 }]]),
  megalodon: chomps(170, 0.55), sharkcar: chomps(250, 0.42), dragon: growl(70, 150, 9), dino: growl(95, 230, 24), firemonster: pour(0.4, 8), unicorn: melody([1047, 1319, 1568, 2093, 2637], 0.11),
  heli: beeps(520, 0.35, 0.3), rescue: (t) => [[0, { len: 1.1, f: line(1400, 300, 1.1), fall: 0.1 }], [1.1, { len: 0.6, noise: 4, low: 0.15, fall: 0.5 }]],
  lunar: siren(220, 660, 1.6), stealth: rush(1200, 140, 0.08),
  duckcar: (t) => every(t, 0.8, (at) => [[at, { len: 0.17, f: line(560, 330, 0.17), saw: 0.9, am: 90, drive: 2.5 }], [at + 0.23, { len: 0.2, f: line(500, 290, 0.2), saw: 0.9, am: 85, drive: 2.5 }]]),
  bananacar: (t) => [[0, { len: Math.min(t, 1.2), f: wobble(line(900, 180, 1.2), 6, 0.08), saw: 0.15, fall: 0.3 }], [1.2, { len: 0.3, noise: 3, low: 0.12, fall: 0.25 }]],
  hotdogcar: (t) => every(t, 0.6, (at) => part(at, { len: 0.35, f: arc(90, 170, 0.35), noise: 3, low: 0.22, am: 33, fall: 0.2 })),
  bathcar: bubbles(360, 0.13), cupcakecar: melody([1568, 1760, 2093, 2349, 1976], 0.09), snailcar: bubbles(90, 0.3),
  gondola: melody([659, 784, 880, 784, 659, 587, 523], 0.24, 0.5),
  sailboat: rush(120, 260, 0.04), speedboat: rush(140, 600, 0.9), jetski: rush(500, 950, 0.45), yacht: melody([784, 988, 1175, 988, 1319, 1175], 0.2, 0.6), tug: (t) => every(t, 0.45, (at) => part(at, { len: 0.3, noise: 2.5, low: 0.28, fall: 0.22 })),
  fishing: (t) => [...beeps(1320, 0.07, 0.4)(0.8), [0.9, { len: 0.5, noise: 3, low: 0.3, fall: 0.4 }], ...melody([523, 659, 784], 0.16)(0.5).map(([at, v]) => [at + Math.min(1.5, t - 0.8), v])],
  fireboat: pour(0.65, 2), pirate: bang(90, 1), cargoship: clunks(80, 0.55), cruise: fireworks(420, 0.8),
  crane: motor(82, 21), steamroller: motor(34, 5), combine: motor(56, 17), sweeper: pour(0.55, 14), groomer: pour(0.2, 9), forklift: motor(210, 60), miningtruck: pour(0.07, 16), transporter: motor(72, 3),
  // Stop arm clunks out, lights blink, door hisses.
  schoolbus: (t) => [[0, { len: 0.2, f: line(240, 90, 0.2), noise: 1.5, low: 0.2 }], ...beeps(1050, 0.5, 0.4)(t - 1.4).map(([at, v]) => [at + 0.3, v]), [t - 1, { len: 0.7, noise: 1.5, low: 0.75, fall: 0.5 }]],
  // Door, then quick footsteps until 2.6 s, door shuts.
  taxi: () => [[0, note(740, 0.4)], ...every(2, 0.22, (at) => part(at + 0.5, { len: 0.07, noise: 2.5, low: 0.16, fall: 0.05 })), [2.7, { len: 0.18, f: line(130, 55, 0.18), noise: 1.5, low: 0.1, drive: 3 }]],
  // Pantograph whines up, sparks crackle, doors.
  tram: (t) => [[0, { len: 1, f: line(200, 760, 1), saw: 0.4 }], ...every(1.6, 0.13, (at, i) => part(at + 1 + (i % 3) * 0.03, { len: 0.04, noise: 3, low: 0.95, fall: 0.03 })), [t - 1.8, note(988, 0.7)], [t - 1.4, note(784, 1)]],
  // Back doors, then letters flutter out from 0.4 s.
  mailvan: (t) => [[0, { len: 0.25, f: line(190, 80, 0.25), noise: 2, low: 0.15 }], ...every(t - 1, 0.21, (at, i) => part(at + 0.4, { len: 0.13, noise: 2.2, low: 0.5 + (i % 3) * 0.15, am: 40, fall: 0.08 }))],
  // Lid flips, pizza spins up.
  scooter: (t) => [[0, { len: 0.12, f: line(500, 900, 0.12), noise: 0.8, low: 0.4 }], [0.3, { len: t - 0.5, f: wobble(line(330, 1100, t - 0.5), 8, 0.1), saw: 0.15, fall: 0.5 }]],
  // Flag runs up, ring thrown at 0.5 s and splashes down.
  buggy: () => [[0, { len: 0.45, f: line(400, 950, 0.45), saw: 0.3 }], [0.5, { len: 0.8, f: arc(300, 620, 0.8), noise: 0.8, low: 0.3 }], [1.4, { len: 0.7, noise: 3, low: 0.3, fall: 0.5 }]],
  quad: growl(75, 310, 52),
  // Burner: two roaring blasts of flame.
  balloon: (t) => [[0, { len: t * 0.45, noise: 4, low: 0.16, am: 24, depth: 0.3, rise: 0.08, fall: 0.3 }], [t * 0.55, { len: t * 0.45, noise: 4, low: 0.2, am: 28, depth: 0.3, rise: 0.08, fall: 0.3 }]],
  // Banner unrolls with a flutter, then a little rainbow run of notes.
  airship: (t) => [[0, { len: 1.6, noise: 2, low: 0.4, am: 17, depth: 0.8, fall: 0.5 }], ...[523, 587, 659, 784, 880, 1047, 1175].map((hz, i) => [1.4 + i * 0.22, note(hz, 0.6)]), [t - 1.4, note(1568, 1.3)]],
  hovercraft: (t) => [...rush(90, 340, 0.6)(t), [0, { len: t, noise: 1.5, low: 0.85, rise: 0.4, fall: 0.8 }]],
  // Tractor beam hum with lights whirling round.
  saucer: (t) => [[0, { len: t, f: wobble(() => 240, 7, 0.22), saw: 0.15, rise: 0.4, fall: 0.8 }], ...every(t - 0.4, 0.32, (at, i) => part(at + 0.2, note(900 + (i % 4) * 260, 0.2)))],
  // Dish whirs open, then a floaty rise.
  moonbuggy: (t) => [[0, { len: 0.7, f: line(150, 420, 0.7), saw: 0.8, am: 36 }], [0.7, { len: t - 0.7, f: wobble(line(300, 720, t - 0.7), 5, 0.05), rise: 0.3, fall: 0.8 }]],
  // Pumping arms and two metal stomps.
  robot: (t) => [...every(t, 0.36, (at, i) => part(at, { len: 0.2, f: line(i % 2 ? 420 : 260, i % 2 ? 260 : 420, 0.2), saw: 0.9, am: 55, fall: 0.05 })),
    ...[0.7, 2].map((at) => [at, { len: 0.5, f: line(110, 40, 0.3), noise: 3, low: 0.12, rise: 0.004, fall: 0.4, drive: 3.5 }])],
  tank: bang(70, 1.2), jeep: beeps(700, 0.3), rockettruck: fireworks(180, 0.6), armoured: clunks(95, 0.3), amphib: bubbles(200, 0.1), fighter: rush(900, 300, 0.5), gunship: motor(160, 16), battleship: bang(45, 1.8),
};
const HAUL = { lights: motor(120, 9), crates: RECIPES.flatbed, hay: RECIPES.tractor, logs: RECIPES.logger, spray: RECIPES.tanker, ore: RECIPES.tipper, grain: pour(0.3, 16),
  moo: (t) => every(t, 1.3, (at) => part(at, { len: 0.9, f: arc(120, 165, 0.9), saw: 0.9, noise: 0.3, low: 0.2, rise: 0.15, fall: 0.35, drive: 2 })) };
for (const [type, spec] of Object.entries(HAULERS)) RECIPES[type] = HAUL[spec.action];
RECIPES.blackcab = RECIPES.maxitaxi = RECIPES.tuktuk = RECIPES.taxi;
// A rickshaw has a bicycle bell.
RECIPES.pedicab = () => [0, 0.16, 0.9, 1.06].map((at) => [at, note(2100, 0.25)]);
for (const [type, recipe] of Object.entries(RECIPES)) {
  const made = {};
  TRICKS[type] = (t = 2) => {
    if (type === 'icecream') return scoops(0.28);
    made[t] = made[t] || make(recipe(t).map(([at, v]) => [Math.max(0, at), v, v.len]));
    made[t](0.3);
  };
}

// Guns: one shot each, every armed vehicle with its own.
const gun = (...parts) => { const s = sound(...parts); return () => s(0.24, 0.95 + Math.random() * 0.1); };
const pew = (from, to, len, saw = 0, more) => ({ len, f: line(from, to, len * 0.6), saw, rise: 0.002, fall: len * 0.8, ...more });
const crack = (len, low, noise = 3) => ({ len, noise, low, rise: 0.002, fall: len * 0.85, drive: 3 });
Object.assign(SHOTS, {
  models: gun([0, pew(1900, 500, 0.14)]), model3: gun([0, pew(2500, 800, 0.11)]), modelx: gun([0, pew(1500, 350, 0.17)]), modely: gun([0, pew(2100, 650, 0.12)]),
  cybertruck: gun([0, pew(1100, 160, 0.22, 0.7)]), roadster: gun([0, pew(3200, 900, 0.09)]), teslasemi: gun([0, pew(800, 120, 0.3, 0.5)]),
  xwing: gun([0, pew(2300, 300, 0.24)], [0, pew(3450, 450, 0.2)]),
  tie: gun([0, pew(900, 1700, 0.09, 1)], [0.08, pew(1600, 300, 0.18, 1, { am: 80 })]),
  falcon: gun([0, pew(520, 90, 0.3, 0.6, { noise: 0.8, low: 0.5 })]),
  pirate: gun([0, crack(0.7, 0.04, 5)], [0, pew(110, 40, 0.5)]),
  tank: gun([0, crack(0.9, 0.09, 4)], [0, pew(150, 35, 0.6, 0.4)]),
  jeep: gun([0, crack(0.07, 0.5)], [0, pew(260, 120, 0.07, 1)]),
  rockettruck: gun([0, crack(0.6, 0.3, 1.5)], [0, pew(200, 900, 0.6, 0.5)]),
  armoured: gun([0, crack(0.12, 0.25)], [0, pew(180, 70, 0.12, 0.8)]),
  amphib: gun([0, pew(300, 750, 0.14)], [0.03, crack(0.16, 0.15, 2)]),
  fighter: gun([0, pew(1400, 700, 0.08, 1, { noise: 1.5, low: 0.7 })]),
  gunship: gun([0, crack(0.05, 0.35, 4)], [0.055, crack(0.05, 0.3, 4)]),
  lighttank: gun([0, crack(0.16, 0.3, 2)], [0, pew(520, 140, 0.18)]),
  heavytank: gun([0, crack(1.1, 0.045, 5)], [0, pew(105, 26, 0.9, 0.5)]),
  rockettank: gun([0, crack(0.45, 0.45, 1.8)], [0.05, pew(320, 1300, 0.4, 0.3)]),
  aatank: gun([0, crack(0.06, 0.6)], [0.06, crack(0.06, 0.45)], [0.12, pew(700, 350, 0.07, 1)]),
  twinjet: gun([0, pew(1100, 500, 0.08, 1, { noise: 1, low: 0.6 })], [0.05, pew(1250, 560, 0.08, 1)]),
  swingwing: gun([0, pew(820, 380, 0.12, 0.8, { noise: 1.5, low: 0.4 })]),
  stealthjet: gun([0, pew(2600, 900, 0.16, 0, { am: 60 })]),
  bomber: gun([0, pew(1300, 280, 0.42)], [0.4, crack(0.25, 0.1, 3)]),
  battleship: gun([0, crack(1.3, 0.025, 6)], [0, pew(80, 24, 1.1, 0.5)], [0.12, crack(0.6, 0.06, 3)]),
});

Object.values(MORE_TANKS).forEach(({ shot: [, size] }, i) => {
  SHOTS[Object.keys(MORE_TANKS)[i]] = gun([0, crack(size * 0.35, 0.25 / size, 2 + size)], [0, pew(120 + i * 14 - size * 10, 24 + i * 3, size * 0.25, 0.3 + (i % 3) * 0.2)]);
});

// Playable giants: a roar and a footfall each. Beasts growl and rasp; the three monsters have their own.
const step = (hz, weight, more = []) => sound([0, { len: weight, f: line(hz * 2, hz, weight * 0.6), noise: 3.5, low: 0.04, rise: 0.004, fall: weight * 0.85, drive: 3 }], ...more);
const beast = (from, to, len, am, rasp) => sound([0, { len, f: wobble(line(from, to, len), 7, 0.04), saw: 1, noise: rasp, low: 0.12, am, depth: 0.45, rise: 0.08, fall: len * 0.45, drive: 3.5 }],
  [0, { len, f: line(from / 2, to / 2, len), saw: 0.6, noise: 1, low: 0.05, rise: 0.15, fall: len * 0.5, drive: 2 }]);
export const GIANT_VOICES = {
  'T. REX': { roar: beast(150, 48, 1.7, 29, 2.6), step: step(34, 0.45) },
  TRICERATOPS: { roar: sound(...times(2, 0.5, { len: 0.42, f: arc(95, 210, 0.42), saw: 1, noise: 1.4, low: 0.15, am: 18, drive: 3 })), step: step(42, 0.35) },
  STEGOSAURUS: { roar: beast(185, 105, 1.3, 11, 1), step: step(46, 0.32) },
  'LONG NECK': { roar: sound([0, { len: 2.2, f: wobble(arc(115, 270, 2.2), 4, 0.04), saw: 0.35, rise: 0.4, fall: 0.9 }], [0.2, { len: 1.8, f: arc(172, 400, 1.8), rise: 0.5, fall: 0.8 }]), step: step(27, 0.6) },
  CRAG: { roar: sound(...[0, 0.22, 0.4, 0.7, 0.85].map((at, i) => [at, { len: 0.45, f: line(90 - i * 9, 40, 0.45), noise: 5, low: 0.09, am: 14, fall: 0.3, drive: 3 }])), step: step(38, 0.4, [[0.05, { len: 0.2, noise: 3, low: 0.25, fall: 0.18 }]]) },
  WOBBLE: { roar: sound([0, { len: 1.3, f: wobble(arc(130, 330, 1.3), 9, 0.3), saw: 0.3, fall: 0.3 }]), step: step(55, 0.3, [[0.04, { len: 0.25, f: line(180, 420, 0.25), fall: 0.15 }]]) },
  FROSTBEARD: { roar: sound([0, { len: 1.6, f: wobble(arc(80, 140, 1.6), 5, 0.06), saw: 0.9, noise: 2, low: 0.45, am: 6, depth: 0.3, rise: 0.2, fall: 0.7, drive: 2.5 }]),
    step: step(31, 0.5, [[0.06, { len: 0.18, noise: 2, low: 0.85, fall: 0.15 }]]) },
};

Object.assign(GIANT_VOICES, {
  EMBERJAW: { roar: beast(105, 38, 2, 22, 2.8), step: step(28, 0.55) },
  'BABY EMBER': { roar: sound(...times(2, 0.28, { len: 0.24, f: arc(520, 900, 0.24), saw: 0.4, rise: 0.03, fall: 0.1 })), step: step(70, 0.2) },
  'GRUMBO APE': { roar: sound(...times(6, 0.13, { len: 0.1, f: line(190, 80, 0.1), noise: 3, low: 0.12, fall: 0.08, drive: 3 })), step: step(36, 0.4) },
  'SKY DRAGON': { roar: beast(260, 90, 1.5, 17, 2), step: step(40, 0.35) },
  HYDRA: { roar: sound([0, { len: 1.4, noise: 3, low: 0.8, am: 24, depth: 0.6, rise: 0.1, fall: 0.5 }], [0.1, { len: 1, f: wobble(arc(150, 320, 1), 11, 0.2), saw: 0.8, fall: 0.3, drive: 2 }]), step: step(44, 0.35) },
  KRAKEN: { roar: sound([0, { len: 1.7, f: wobble(arc(70, 210, 1.7), 7, 0.35), saw: 0.5, noise: 1, low: 0.2, fall: 0.5 }]), step: step(50, 0.3) },
});
Object.assign(MOMENTS, {
  laser: sound([0, { len: 1.3, f: wobble(line(1500, 700, 1.3), 30, 0.12), saw: 0.6, rise: 0.03, fall: 0.3, drive: 1.5 }]),
  flame: sound([0, { len: 1.5, noise: 4, low: 0.2, am: 18, depth: 0.5, rise: 0.15, fall: 0.5, drive: 2 }]),
});

// The big jump-and-land, and the sound of each special move (the roar plays with it).
const slam = (hz, len, more = []) => sound([0, { len, f: line(hz * 3, hz * 0.6, len * 0.5), noise: 5, low: 0.05, rise: 0.004, fall: len * 0.85, drive: 3.5 }],
  ...[0.12, 0.23, 0.31, 0.46].map((at) => [at, { len: 0.1, f: line(600 - at * 500, 200, 0.1), noise: 2, low: 0.3, fall: 0.08 }]), ...more);
const whip = (from, peak, len) => sound([0.1, { len, f: arc(from, peak, len), saw: 0.2, noise: 2, low: 0.25, rise: len * 0.4, fall: len * 0.4 }]);
const moves = {
  'T. REX': [slam(34, 1.1), sound([0.2, { len: 1.3, noise: 4, low: 0.3, am: 30, depth: 0.5, rise: 0.2, fall: 0.8 }])],
  TRICERATOPS: [slam(42, 0.9), sound(...times(9, 0.16, { len: 0.12, f: line(120, 50, 0.12), noise: 3, low: 0.1, fall: 0.09, drive: 3 }))],
  STEGOSAURUS: [slam(46, 0.85), whip(120, 520, 0.6)],
  'LONG NECK': [slam(27, 1.4), whip(80, 300, 1.2)],
  // Quake: a long shaking rumble with rocks knocking together.
  CRAG: [slam(30, 1.3, [[0.05, { len: 0.5, noise: 4, low: 0.2, fall: 0.4 }]]),
    sound([0.1, { len: 2.4, f: () => 34, saw: 1, noise: 5, low: 0.03, am: 11, depth: 0.7, rise: 0.15, fall: 1.2, drive: 3 }], ...[0.4, 0.7, 1.1, 1.3, 1.8].map((at) => [at, { len: 0.14, f: line(210, 90, 0.14), noise: 3, low: 0.2, fall: 0.1 }]))],
  // Huge bounce: a big rubbery boing that climbs.
  WOBBLE: [slam(55, 0.6, [[0, { len: 0.7, f: wobble(line(120, 380, 0.7), 12, 0.3), fall: 0.4 }]]),
    sound([0, { len: 1.5, f: wobble(line(130, 900, 1.2), 10, 0.25), saw: 0.2, fall: 0.5 }])],
  // Blizzard: howling wind with tinkling ice.
  FROSTBEARD: [slam(31, 1.2, [[0.08, { len: 0.4, noise: 3, low: 0.9, fall: 0.35 }]]),
    sound([0, { len: 1.8, noise: 3, low: 0.55, am: 3, depth: 0.45, rise: 0.3, fall: 0.6 }], [0, { len: 1.8, f: wobble(arc(400, 900, 1.8), 4, 0.1), rise: 0.5, fall: 0.7, drive: 0.5 }],
      ...[0.3, 0.45, 0.7, 0.85, 1.1, 1.35].map((at, i) => [at, note(1900 + (i * 5 % 4) * 320, 0.22, { drive: 0.6 })]))],
};
for (const [name, [stomp, special]] of Object.entries(moves)) Object.assign(GIANT_VOICES[name], { stomp, special });
for (const [name, hz] of [['EMBERJAW', 28], ['BABY EMBER', 70], ['GRUMBO APE', 34], ['SKY DRAGON', 40], ['HYDRA', 44], ['KRAKEN', 50]]) GIANT_VOICES[name].stomp = slam(hz, 1);

// The mountain volcano erupting; louder the closer you are.
MOMENTS.erupt = sound([0, { len: 2.6, f: line(48, 30, 2.6), noise: 5, low: 0.03, am: 9, depth: 0.4, rise: 0.15, fall: 1.8, drive: 2.5 }],
  [0.1, { len: 1.2, noise: 3, low: 0.2, fall: 1 }], ...[0.5, 0.9, 1.2, 1.7].map((at) => [at, { len: 0.12, f: line(400, 120, 0.12), noise: 2, low: 0.3, fall: 0.1 }]));
addEventListener('volcano', (e) => MOMENTS.erupt(0.12 + 0.45 * e.detail.near));

// Horses: a two note "come here" whistle, a neigh and one soft hoof fall.
Object.assign(MOMENTS, {
  whistle: sound([0, { len: 0.28, f: line(1100, 1900, 0.2), rise: 0.03, fall: 0.06, drive: 0.6 }], [0.36, { len: 0.45, f: arc(1350, 2250, 0.45), rise: 0.03, fall: 0.15, drive: 0.6 }]),
  neigh: sound([0, { len: 1.2, f: wobble((t) => (t < 0.2 ? line(600, 1150, 0.2)(t) : line(1150, 360, 1)(t - 0.2)), 13, 0.11), saw: 0.7, noise: 0.5, low: 0.4, am: 13, depth: 0.35, rise: 0.05, fall: 0.4, drive: 2 }]),
  hoof: sound([0, { len: 0.09, f: line(150, 70, 0.07), noise: 2, low: 0.14, rise: 0.003, fall: 0.07, drive: 2 }]),
});

// Ejecting from a plane: seat spring, canopy opening, feet landing.
Object.assign(MOMENTS, {
  eject: sound([0, { len: 0.09, noise: 4, low: 0.4, rise: 0.003, fall: 0.07, drive: 3 }], [0.03, { len: 0.55, f: wobble(line(140, 900, 0.3), 24, 0.18), saw: 0.3, fall: 0.35 }]),
  whoomph: sound([0, { len: 0.6, f: line(120, 45, 0.3), noise: 4, low: 0.09, rise: 0.02, fall: 0.45, drive: 3 }], [0.1, { len: 0.35, noise: 1.5, low: 0.5, am: 26, depth: 0.8, fall: 0.25 }]),
  touchdown: sound([0, { len: 0.28, f: line(130, 48, 0.2), noise: 2.5, low: 0.08, rise: 0.003, fall: 0.22, drive: 3 }], [0.16, note(784, 0.3)], [0.3, note(1047, 0.45)]),
});

// Web swinging and cape gliding: the web shot, the swing past, the cape opening, a soft landing.
Object.assign(MOMENTS, {
  thwip: sound([0, { len: 0.16, f: line(500, 2600, 0.12), saw: 0.25, noise: 3, low: 0.75, rise: 0.004, fall: 0.07 }], [0.15, { len: 0.06, f: line(900, 500, 0.05), noise: 2, low: 0.5, fall: 0.04 }]),
  swing: sound([0, { len: 0.7, f: arc(120, 320, 0.7), saw: 0.15, noise: 3.5, low: 0.16, rise: 0.3, fall: 0.35 }]),
  cape: sound(...[0, 0.1, 0.19, 0.27].map((at, i) => [at, { len: 0.11, f: line(130 - i * 8, 70, 0.1), noise: 4, low: 0.11 + i * 0.02, rise: 0.02, fall: 0.07, drive: 1.5 }])),
  alight: sound([0, { len: 0.22, f: line(150, 60, 0.16), noise: 2, low: 0.1, rise: 0.003, fall: 0.18, drive: 2 }], [0.07, { len: 0.12, noise: 1.5, low: 0.35, fall: 0.1 }]),
});

// The steam train: a three-note steam whistle, twice, and one chuff.
Object.assign(MOMENTS, {
  steamHorn: sound(...[[0, 0.35], [0.45, 0.9]].flatMap(([at, len]) => [311, 370, 466].map((hz) => [at, { len, f: wobble(() => hz, 5, 0.006), saw: 0.4, noise: 0.5, low: 0.5, rise: 0.05, fall: 0.2, drive: 0.5 }]))),
  clack: sound(...[0, 0.085].map((at) => [at, { len: 0.05, f: line(210, 90, 0.04), saw: 0.3, noise: 2.5, low: 0.35, rise: 0.002, fall: 0.04, drive: 2 }])),
  chuff: sound([0, { len: 0.13, noise: 4, low: 0.2, rise: 0.008, fall: 0.11 }]),
});

// Rushing air. Call every frame while it should blow; it dies away by itself when the calls stop.
let air = null;
export function wind(volume, pitch) {
  const a = audio(), t = a.currentTime;
  if (!air) {
    const source = a.createBufferSource(), filter = a.createBiquadFilter(), gain = a.createGain();
    source.buffer = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
    source.buffer.getChannelData(0).forEach((_, i, data) => { data[i] = Math.random() * 2 - 1; });
    source.loop = true;
    filter.type = 'bandpass';
    filter.Q.value = 0.7;
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(out());
    source.start();
    air = { filter, gain };
  }
  for (const [param, value] of [[air.gain.gain, volume], [air.filter.frequency, pitch]]) {
    param.cancelScheduledValues(t);
    param.setTargetAtTime(value, t, 0.1);
  }
  air.gain.gain.setTargetAtTime(0, t + 0.25, 0.08);
}
