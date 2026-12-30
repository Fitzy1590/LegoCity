// Horns and vehicle action sounds with Web Audio. All files are cached by sw.js, so it works offline.

let ctx = null, noiseBuffer = null, master = null;
import { MORE_TANKS } from '../vehicle/MoreTanks.js';
import { HAULERS } from '../vehicle/HaulerList.js';
const buses = {}, levels = { sound: 1, music: 1 };

// Everything goes through one limiter, so engines, music and blasts never clip together.
export function out(name = 'sound') {
  if (!master) {
    master = audio().createDynamicsCompressor();
    master.connect(ctx.destination);
  }
  if (!buses[name]) {
    buses[name] = ctx.createGain();
    buses[name].gain.value = levels[name];
    buses[name].connect(master);
  }
  return buses[name];
}

// Volume sliders: 0 to 1.
export function level(name, value) {
  levels[name] = value;
  if (buses[name]) buses[name].gain.value = value;
}
export const soundLevel = () => levels.sound;

export function audio() {
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// One note: pitches sound together. at and dur in seconds; to = pitch to slide to.
export function note(pitches, at, dur, type = 'square', volume = 0.07, to = 0, bus = 'sound') {
  const a = audio(), t = a.currentTime + at;
  for (const f of [].concat(pitches)) {
    const osc = a.createOscillator(), gain = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f, t);
    if (to) osc.frequency.linearRampToValueAtTime(to, t + dur);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.015);
    gain.gain.setValueAtTime(volume, t + dur * 0.8);
    gain.gain.linearRampToValueAtTime(0, t + dur);
    osc.connect(gain).connect(out(bus));
    osc.start(t);
    osc.stop(t + dur);
  }
}

// Filtered noise for water, gravel, air and engine roar.
function hiss(at, dur, frequency, volume = 0.15, kind = 'bandpass') {
  const a = audio(), t = a.currentTime + at;
  if (!noiseBuffer) {
    noiseBuffer = a.createBuffer(1, a.sampleRate, a.sampleRate);
    const d = noiseBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = a.createBufferSource(), filter = a.createBiquadFilter(), gain = a.createGain();
  src.buffer = noiseBuffer;
  src.loop = true;
  filter.type = kind;
  filter.frequency.value = frequency;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.05);
  gain.gain.setValueAtTime(volume, t + dur * 0.7);
  gain.gain.linearRampToValueAtTime(0, t + dur);
  src.connect(filter).connect(gain).connect(out());
  src.start(t);
  src.stop(t + dur);
}

const tune = (notes, step, type, volume) => notes.forEach((f, i) => f && note(f, i * step, step * 0.9, type, volume));

// Recorded engine and horn loops (assets/sounds/CREDITS.md), loaded on the first touch.
export const SAMPLES = ['race0', 'race1', 'race2', 'race3', 'race4', 'race5', 'v8', 'diesel', 'mech', 'chug', 'sedan', 'van', 'moto',
  'growl', 'deep', 'prop', 'float', 'turbo', 'buzz', 'rotor', 'rocket', 'hover', 'beep', 'signal', 'ship', 'blare', 'bell', 'siren',
  'step-stone-1', 'step-stone-2', 'step-grass-1', 'step-grass-2', 'jump-cartoon', 'land', 'door-close', 'engine-start', 'dog-bark', 'cat-meow', 'firework', 'portal', 'shield-on'];
export const buffers = {};
let loading = null;
export function loadSamples() {
  loading = loading || Promise.all(SAMPLES.map(async (name) => {
    const data = await (await fetch(`assets/sounds/${name}.ogg`)).arrayBuffer();
    buffers[name] = await audio().decodeAudioData(data);
  })).catch(() => { loading = null; });   // try again at the next touch
  return loading;
}
addEventListener('pointerdown', loadSamples);
addEventListener('keydown', loadSamples);

// A horn sound held for dur seconds; rate changes its pitch.
function toot(name, rate, at = 0, dur = 0.2, volume = 0.45) {
  const a = audio(), t = a.currentTime + at, src = a.createBufferSource(), gain = a.createGain();
  if (!buffers[name]) return;
  src.buffer = buffers[name];
  src.loop = name !== 'bell';
  src.playbackRate.value = rate;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.015);
  gain.gain.setValueAtTime(volume, t + dur - 0.04);
  gain.gain.linearRampToValueAtTime(0, t + dur);
  src.connect(gain).connect(out());
  src.start(t);
  src.stop(t + dur);
}
// toots: [start, length] pairs. rates: pitches sounding together.
const honk = (name, rates, toots, volume) => () => toots.forEach(([at, dur]) => [].concat(rates).forEach((r) => toot(name, r, at, dur, volume)));
const ONE = (d) => [[0, d]], TWO = (d, gap = 0.08) => [[0, d], [d + gap, d]], THREE = (d) => [[0, d], [d + 0.06, d], [2 * d + 0.12, d * 2]];

// A different horn for every vehicle.
export const HORNS = {
  red: honk('beep', 1, TWO(0.14)),
  purple: honk('beep', 1.32, TWO(0.1, 0.05)),
  custom: honk('beep', 1.15, THREE(0.09)),
  monster: honk('ship', 0.7, ONE(1.1), 0.6),
  woolies: honk('beep', 0.78, ONE(0.6)),
  bouncy: honk('bell', 1.6, THREE(0.1), 0.6),
  bus: honk('signal', [0.62, 0.78], ONE(0.7), 0.4),
  schoolbus: honk('signal', [0.7, 0.88], TWO(0.3, 0.1), 0.4),
  taxi: honk('beep', 1, TWO(0.14, 0.08)),
  blackcab: honk('beep', 0.82, ONE(0.35)), maxitaxi: honk('beep', 0.9, TWO(0.2, 0.1)), tuktuk: honk('beep', 1.7, THREE(0.07)), pedicab: honk('beep', 2.1, TWO(0.06, 0.05)),
  tram: () => { note(1480, 0, 0.25, 'triangle', 0.14); note(1480, 0.28, 0.35, 'triangle', 0.14); },
  mailvan: honk('beep', 0.9, TWO(0.2, 0.1)),
  scooter: honk('beep', 1.5, TWO(0.1, 0.08)),
  buggy: honk('beep', 1.15, ONE(0.4)),
  quad: honk('beep', 1.3, ONE(0.25)),
  skydragon: () => note([120, 90], 0, 0.9, 'sawtooth', 0.14, 50),
  firedragon: () => note([85, 64], 0, 1.1, 'sawtooth', 0.16, 34),
  icedragon: () => note([240, 180], 0, 0.9, 'triangle', 0.16, 90),
  hydra: () => [0, 0.18, 0.36].forEach((t, i) => note(110 + i * 40, t, 0.6, 'sawtooth', 0.12, 45)),
  golddragon: () => note([180, 140], 0, 1, 'sawtooth', 0.14, 60),
  lavadragon: () => note([65, 50], 0, 1.3, 'sawtooth', 0.18, 26),
  stormdragon: () => note([420, 300], 0, 0.8, 'square', 0.07, 120),
  rainbowdragon: () => [523, 659, 784].forEach((f, i) => note(f, i * 0.12, 0.3, 'triangle', 0.12)),
  wyvern: () => note(620, 0, 0.5, 'sawtooth', 0.09, 220),
  nightwyvern: () => note(900, 0, 0.6, 'sawtooth', 0.07, 260),
  balloon: () => { note(330, 0, 0.5, 'sine', 0.14, 440); },
  airship: honk('signal', [0.35, 0.44], ONE(0.9), 0.4),
  glider: () => { note(880, 0, 0.3, 'sine', 0.12, 1320); },
  hovercraft: honk('signal', [0.9, 1.1], ONE(0.5), 0.4),
  saucer: () => { [0, 0.15, 0.3].forEach((at, i) => note(700 + i * 250, at, 0.18, 'sine', 0.12, 1400)); },
  moonbuggy: honk('beep', 1.7, TWO(0.1, 0.06)),
  robot: () => { [220, 440, 330].forEach((f, i) => note(f, i * 0.14, 0.12, 'square', 0.07)); },
  bendybus: honk('signal', [0.5, 0.63], TWO(0.45, 0.1), 0.4),
  rescue: honk('signal', [1.1, 1.4], THREE(0.12), 0.35),
  lunar: () => tune([392, 587, 880, 1175], 0.16, 'sine', 0.16),
  stealth: () => note(90, 0, 0.9, 'sawtooth', 0.1, 60),
  duckcar: () => { note(640, 0, 0.18, 'sawtooth', 0.12, 360); note(640, 0.25, 0.22, 'sawtooth', 0.12, 340); },
  bananacar: () => note(300, 0, 0.6, 'triangle', 0.18, 900),
  hotdogcar: () => tune([523, 784, 523, 784], 0.14, 'square', 0.07),
  rocketcar: () => note(200, 0, 0.9, 'sawtooth', 0.08, 1400),
  sharkcar: () => tune([130, 139, 130, 139, 130, 139], 0.16, 'sawtooth', 0.1),
  bathcar: () => [0, 1, 2, 3].forEach((i) => note(400 + i * 90, i * 0.12, 0.1, 'sine', 0.16, 900 + i * 90)),
  cupcakecar: () => tune([784, 988, 1175, 1568], 0.12, 'triangle', 0.14),
  snailcar: () => note(180, 0, 1.1, 'sine', 0.18, 90),
  crane: honk('signal', [0.45, 0.56], TWO(0.6, 0.1), 0.4),
  steamroller: honk('blare', 0.45, ONE(1), 0.6),
  combine: honk('beep', [0.7, 0.88], THREE(0.2), 0.35),
  sweeper: honk('bell', 1.35, TWO(0.12, 0.05), 0.6),
  groomer: honk('ship', [1.05, 1.3], TWO(0.25), 0.35),
  forklift: () => [0, 1, 2, 3].forEach((i) => toot('beep', 1.5, i * 0.28, 0.14)),
  miningtruck: honk('ship', [0.3, 0.45], ONE(1.6), 0.5),
  transporter: honk('blare', [0.9, 1.12], TWO(0.5, 0.1), 0.4),
  tractor: honk('signal', 0.85, TWO(0.2, 0.08)),
  sailboat: honk('bell', 0.45, THREE(0.16), 0.55),
  gondola: honk('bell', 0.6, TWO(0.2, 0.12), 0.5),
  speedboat: honk('signal', [1.35, 1.7], TWO(0.16, 0.06), 0.35),
  jetski: honk('beep', 2.1, THREE(0.07), 0.35),
  yacht: honk('ship', [0.75, 1.12], TWO(0.5, 0.15), 0.4),
  tug: honk('ship', 0.58, TWO(0.4, 0.12), 0.55),
  fishing: honk('bell', 1.15, THREE(0.12), 0.55),
  fireboat: honk('ship', [1.45, 1.82], THREE(0.25), 0.35),
  pirate: honk('blare', [0.38, 0.57], ONE(1.4), 0.5),
  cargoship: honk('ship', [0.27, 0.4], ONE(2.2), 0.5),
  cruise: honk('ship', [0.37, 0.46, 0.55], TWO(1.1, 0.25), 0.4),
  digger: honk('beep', 0.55, TWO(0.3, 0.15)),
  fire: honk('ship', [1.25, 1.58], TWO(0.45, 0.06), 0.35),
  police: () => { note(500, 0, 0.35, 'square', 0.07, 1300); note(500, 0.37, 0.35, 'square', 0.07, 1300); },
  tipper: honk('beep', [0.55, 0.69], ONE(0.8), 0.35),
  mixer: honk('signal', 0.7, TWO(0.35)),
  tanker: honk('ship', [0.95, 1.19], ONE(1), 0.35),
  tank: honk('blare', 0.5, TWO(0.3, 0.1), 0.6),
  models: honk('beep', 1.12, ONE(0.3)), model3: honk('beep', 1.22, TWO(0.1, 0.05)), modelx: honk('beep', 0.92, ONE(0.4)), modely: honk('beep', 1.04, TWO(0.16, 0.06)),
  raceflame: honk('blare', 1.1, TWO(0.1)), racejet: honk('signal', 1.5, ONE(0.35)), racescorpion: honk('beep', 0.6, THREE(0.07)), racefang: honk('blare', 0.75, ONE(0.4)), racebubble: honk('beep', 1.85, THREE(0.07)), racezap: honk('beep', 1.75, TWO(0.08)), racearrow: honk('beep', 0.7, TWO(0.1)), racecomet: honk('beep', 0.77, THREE(0.07)), racefalcon: honk('beep', 0.84, ONE(0.35)), racebolt: honk('beep', 0.91, TWO(0.1)), raceblaze: honk('beep', 0.98, THREE(0.07)), racethunder: honk('beep', 1.05, ONE(0.35)), racebruiser: honk('beep', 1.12, TWO(0.1)), racerally: honk('beep', 1.19, THREE(0.07)), racestocker: honk('beep', 1.26, ONE(0.35)), racezoom: honk('beep', 1.33, TWO(0.1)), raceslider: honk('beep', 1.4, THREE(0.07)), racespeedster: honk('beep', 1.47, ONE(0.35)), racehotrod: honk('beep', 1.54, TWO(0.1)), racedragster: honk('beep', 1.61, THREE(0.07)), racestreak: honk('beep', 1.68, ONE(0.35)),
  cybertruck: honk('beep', 0.58, TWO(0.22, 0.08)), roadster: honk('beep', 1.5, THREE(0.08)), teslasemi: honk('beep', 0.4, ONE(0.8)),
  jeep: honk('beep', 1.35, TWO(0.12, 0.06)),
  rockettruck: honk('blare', 0.95, THREE(0.16), 0.5),
  armoured: honk('siren', 0.7, ONE(0.8), 0.4),
  amphib: honk('signal', 0.8, THREE(0.12), 0.45),
  fighter: honk('bell', 1.7, ONE(0.4), 0.5),
  gunship: honk('beep', [1.1, 1.4], ONE(0.6), 0.35),
  battleship: honk('ship', [0.35, 0.53], ONE(1.6), 0.5),
  lighttank: honk('beep', 0.9, TWO(0.15, 0.06)),
  heavytank: honk('blare', 0.35, ONE(1.2), 0.65),
  rockettank: honk('siren', 1.3, THREE(0.15), 0.4),
  aatank: honk('signal', 0.6, TWO(0.25, 0.08), 0.5),
  twinjet: honk('bell', 0.45, THREE(0.12), 0.55),
  swingwing: honk('signal', 1.9, THREE(0.09), 0.3),
  stealthjet: () => tune([1568, 1175, 784], 0.12, 'sine', 0.12),
  bomber: honk('ship', 0.7, ONE(1.3), 0.45),
  tow: () => { toot('beep', 1, 0, 0.2); toot('beep', 0.75, 0.24, 0.4); },
  garbage: honk('signal', 0.5, TWO(0.25, 0.1)),
  dozer: honk('blare', 0.8, ONE(0.9), 0.6),
  icecream: () => tune([784, 659, 523, 659, 784, 1047], 0.13, 'triangle', 0.14),
  ambulance: () => [0, 1, 2, 3].forEach((i) => toot('signal', i % 2 ? 0.95 : 1.27, i * 0.3, 0.3)),
  logger: honk('beep', [0.45, 0.6], TWO(0.35, 0.1), 0.35),
  flatbed: honk('signal', 1.2, TWO(0.12)),
  snowplough: honk('beep', [0.84, 1.06], TWO(0.3), 0.35),
  batmobile: honk('blare', [1.2, 1.5], TWO(0.22), 0.4),
  eltoro: honk('ship', 0.85, TWO(0.35), 0.6),
  gravedigger: honk('blare', 0.55, ONE(1.3), 0.6),
  dalmatian: honk('signal', [0.8, 1], THREE(0.14), 0.4),
  megalodon: honk('ship', [0.45, 0.6], ONE(1.2), 0.45),
  dragon: honk('blare', [0.45, 0.68], TWO(0.6), 0.45),
  dino: honk('blare', [0.62, 0.66], ONE(1.2), 0.45),
  unicorn: () => tune([1047, 1319, 1568, 2093], 0.1, 'triangle', 0.14),
  sheriff: () => { toot('siren', 1.1, 0, 0.9, 0.3); },
  firemonster: honk('ship', [0.9, 1.35], ONE(0.9), 0.4),
  motorbike: honk('beep', 1.75, TWO(0.08, 0.05), 0.4),
  plane: honk('bell', 0.6, TWO(0.4, 0.05), 0.6),
  prop: honk('bell', 1, TWO(0.25, 0.05), 0.6),
  jet: honk('signal', [1.5, 1.9], ONE(0.5), 0.3),
  airliner: honk('ship', [0.55, 0.82], ONE(1.4), 0.4),
  b737: honk('bell', 0.8, TWO(0.3, 0.08), 0.6),
  b747: honk('ship', [0.42, 0.63], ONE(1.6), 0.45),
  a380: honk('ship', [0.34, 0.5, 0.68], ONE(1.8), 0.4),
  orion: honk('signal', [0.9, 1.35], THREE(0.2), 0.3),
  seaplane: honk('ship', 1.7, THREE(0.14)),
  heli: honk('signal', 1.65, THREE(0.08), 0.4),
  xwing: () => tune([880, 1175, 1760], 0.09, 'triangle', 0.14),
  tie: () => { note(420, 0, 0.7, 'sawtooth', 0.07, 900); note(430, 0, 0.7, 'sawtooth', 0.07, 300); },
  falcon: () => note([110, 165, 220], 0, 0.8, 'triangle', 0.14, 260),
};

// The famous tanks: each its own blast of the horn.
// Air horns, each truck a touch different.
Object.keys(HAULERS).forEach((type, i) => { HORNS[type] = honk('ship', [0.8 + (i % 11) * 0.05, 1 + (i % 7) * 0.09], ONE(1), 0.35); });
Object.keys(MORE_TANKS).forEach((type, i) => {
  HORNS[type] = honk(['blare', 'signal', 'ship', 'beep', 'siren', 'bell'][i % 6], 0.38 + i * 0.047, [ONE(0.8), TWO(0.2, 0.07), THREE(0.13)][i % 3], 0.55);
});

// Filled in by fx/Voices.js: the action button sound and gun shot of each vehicle.
export const TRICKS = {}, SHOTS = {};

export const horn = (type) => (HORNS[type] || HORNS.red)();

// Sounds that go with the vehicle actions.
export const FX = {
  siren: (d) => { for (let t = 0; t < d; t += 0.8) { note(600, t, 0.4, 'square', 0.05, 1200); note(1200, t + 0.4, 0.4, 'square', 0.05, 600); } },
  heehaw: (d) => { for (let t = 0; t < d; t += 0.9) { note(750, t, 0.45, 'triangle', 0.13); note(560, t + 0.45, 0.45, 'triangle', 0.13); } },
  water: (d) => hiss(0, d, 1800, 0.18),
  snow: (d) => hiss(0, d, 5000, 0.1, 'highpass'),
  gravel: (d) => { hiss(0, d, 300, 0.3, 'lowpass'); for (let t = 0; t < d; t += 0.17) hiss(t, 0.08, 900 + Math.random() * 900, 0.12); },
  engine: (d) => { note(55, 0, d, 'sawtooth', 0.12, 140); hiss(0, d, 250, 0.2, 'lowpass'); },
  boing: () => { note(90, 0, 0.45, 'triangle', 0.22, 640); note(180, 0.45, 0.5, 'sine', 0.16, 900); },
  ding: () => { note(1320, 0, 0.5, 'sine', 0.2); note(990, 0.35, 0.7, 'sine', 0.2); },
  quack: (d) => { for (let t = 0; t < d; t += 0.7) { note(620, t, 0.14, 'sawtooth', 0.09, 380); note(560, t + 0.2, 0.16, 'sawtooth', 0.09, 320); } },
  nitro: (d) => { note(200, 0, d, 'sawtooth', 0.05, 900); hiss(0, d, 3000, 0.12, 'highpass'); },
  beeper: (d) => { for (let t = 0; t < d; t += 0.5) note(1100, t, 0.25, 'square', 0.04); },
  laser: (d) => { for (let t = 0; t < d; t += 0.18) note(1500, t, 0.14, 'sawtooth', 0.05, 200); },
  jingle: () => tune([523, 659, 784, 659, 880, 784, 659, 523, 587, 659, 523], 0.2, 'triangle', 0.13),
};
