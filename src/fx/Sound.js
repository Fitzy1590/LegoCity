// Synthesised horns and vehicle sounds with Web Audio. No audio files, so it works offline.

let ctx = null, noiseBuffer = null, master = null;

// Everything goes through one limiter, so engines, music and blasts never clip together.
export function out() {
  if (!master) {
    master = audio().createDynamicsCompressor();
    master.connect(ctx.destination);
  }
  return master;
}

export function audio() {
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// One note: pitches sound together. at and dur in seconds; to = pitch to slide to.
export function note(pitches, at, dur, type = 'square', volume = 0.07, to = 0) {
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
    osc.connect(gain).connect(out());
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
const twice = (pitches, dur, type, volume, gap = 0.05) => [0, dur + gap].forEach((at) => note(pitches, at, dur, type, volume));

// A different horn for every vehicle.
export const HORNS = {
  red: () => twice([587, 740], 0.11, 'square'),
  purple: () => twice([587, 740], 0.11, 'square'),
  monster: () => note([98, 123, 147], 0, 0.9, 'sawtooth', 0.12),
  woolies: () => note([277, 349], 0, 0.55, 'sawtooth', 0.08),
  digger: () => twice(196, 0.3, 'square', 0.08, 0.15),
  fire: () => { note([370, 466], 0, 0.45, 'sawtooth', 0.09); note([330, 415], 0.5, 0.7, 'sawtooth', 0.09); },
  police: () => note(500, 0, 0.35, 'square', 0.07, 1300),
  tipper: () => note([220, 262], 0, 0.8, 'sawtooth', 0.09),
  mixer: () => twice([130, 165], 0.35, 'square', 0.09),
  tanker: () => note([155, 196, 233], 0, 1, 'sawtooth', 0.08),
  tow: () => { note(440, 0, 0.2); note(330, 0.22, 0.35); },
  garbage: () => { note(175, 0, 0.25, 'sawtooth', 0.1); note(175, 0.3, 0.6, 'sawtooth', 0.1); },
  dozer: () => note(82, 0, 0.8, 'square', 0.12, 70),
  icecream: () => tune([784, 659, 523, 659, 784, 1047], 0.13, 'triangle', 0.14),
  ambulance: () => twice([660, 880], 0.18, 'triangle', 0.13),
  logger: () => { note([311, 370, 466], 0, 0.35, 'triangle', 0.1); note([311, 370, 466], 0.45, 0.9, 'triangle', 0.1); },
  flatbed: () => twice(523, 0.09, 'square'),
  plane: () => { note([233, 294], 0, 0.3, 'triangle', 0.13); note([311, 392], 0.35, 0.6, 'triangle', 0.13); },
  batmobile: () => { note([87, 130], 0, 0.3, 'sawtooth', 0.14); note([73, 110], 0.34, 0.7, 'sawtooth', 0.14, 60); },
  heli: () => twice([392, 494], 0.16, 'square'),
  xwing: () => tune([880, 1175, 1760], 0.09, 'triangle', 0.14),
  tie: () => { note(420, 0, 0.7, 'sawtooth', 0.07, 900); note(430, 0, 0.7, 'sawtooth', 0.07, 300); },
  falcon: () => note([110, 165, 220], 0, 0.8, 'triangle', 0.14, 260),
  snowplough: () => tune([1568, 1319, 1568, 1319], 0.16, 'sine', 0.16),
};

export const horn = (type) => (HORNS[type] || HORNS.red)();

// Sounds that go with the vehicle actions.
export const FX = {
  siren: (d) => { for (let t = 0; t < d; t += 0.8) { note(600, t, 0.4, 'square', 0.05, 1200); note(1200, t + 0.4, 0.4, 'square', 0.05, 600); } },
  heehaw: (d) => { for (let t = 0; t < d; t += 0.9) { note(750, t, 0.45, 'triangle', 0.13); note(560, t + 0.45, 0.45, 'triangle', 0.13); } },
  water: (d) => hiss(0, d, 1800, 0.18),
  snow: (d) => hiss(0, d, 5000, 0.1, 'highpass'),
  gravel: (d) => { hiss(0, d, 300, 0.3, 'lowpass'); for (let t = 0; t < d; t += 0.17) hiss(t, 0.08, 900 + Math.random() * 900, 0.12); },
  engine: (d) => { note(55, 0, d, 'sawtooth', 0.12, 140); hiss(0, d, 250, 0.2, 'lowpass'); },
  nitro: (d) => { note(200, 0, d, 'sawtooth', 0.05, 900); hiss(0, d, 3000, 0.12, 'highpass'); },
  beeper: (d) => { for (let t = 0; t < d; t += 0.5) note(1100, t, 0.25, 'square', 0.04); },
  laser: (d) => { for (let t = 0; t < d; t += 0.18) note(1500, t, 0.14, 'sawtooth', 0.05, 200); },
  jingle: () => tune([523, 659, 784, 659, 880, 784, 659, 523, 587, 659, 523], 0.2, 'triangle', 0.13),
};
