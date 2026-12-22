// Engine sounds (one per vehicle) and the driving, smash and explosion effects.
// Synthesised with Web Audio, so there are no files and no licences. Explosions are rendered
// once into buffers: each blast is then a single node, with a cap on how many ring at once.
import { audio, out, note } from './Sound.js';

// [wave, idle Hz, Hz added at top speed, second tone ratio, filter Hz, chop Hz, chop depth, air noise]
export const ENGINES = {
  red: ['sawtooth', 62, 150, 1.5, 900, 24, 0.25, 0.05],
  purple: ['sawtooth', 74, 180, 2.01, 1300, 30, 0.2, 0.05],
  custom: ['sawtooth', 74, 180, 2.01, 1300, 30, 0.2, 0.05],
  monster: ['sawtooth', 36, 70, 1.01, 420, 11, 0.7, 0.25],
  woolies: ['triangle', 55, 80, 2.02, 700, 16, 0.3, 0.1],
  digger: ['square', 34, 36, 1.5, 380, 8, 0.8, 0.2],
  fire: ['sawtooth', 48, 90, 1.26, 650, 18, 0.35, 0.15],
  police: ['sawtooth', 80, 200, 1.5, 1500, 34, 0.15, 0.06],
  tipper: ['sawtooth', 42, 65, 1.5, 500, 12, 0.5, 0.18],
  mixer: ['square', 40, 55, 1.19, 450, 5, 0.6, 0.25],
  tanker: ['sawtooth', 39, 60, 2.0, 480, 14, 0.4, 0.12],
  tow: ['square', 52, 85, 1.5, 620, 15, 0.5, 0.1],
  garbage: ['square', 37, 50, 1.33, 400, 9, 0.6, 0.3],
  dozer: ['square', 29, 26, 1.02, 300, 7, 0.9, 0.3],
  icecream: ['triangle', 90, 120, 1.5, 1100, 20, 0.2, 0.02],
  ambulance: ['sawtooth', 68, 130, 1.34, 1000, 26, 0.25, 0.08],
  logger: ['sawtooth', 33, 58, 1.5, 430, 10, 0.65, 0.2],
  flatbed: ['sawtooth', 46, 95, 1.19, 750, 19, 0.4, 0.12],
  snowplough: ['square', 44, 48, 2.0, 520, 13, 0.5, 0.35],
  batmobile: ['sawtooth', 45, 210, 1.01, 1100, 22, 0.35, 0.3],
  plane: ['sawtooth', 95, 90, 1.02, 1200, 42, 0.6, 0.2],
  heli: ['triangle', 70, 30, 1.5, 800, 13, 1, 0.45],
  xwing: ['sawtooth', 130, 260, 1.01, 2200, 60, 0.25, 0.35],
  tie: ['sawtooth', 210, 340, 1.07, 2600, 90, 0.5, 0.25],
  falcon: ['triangle', 58, 170, 1.01, 1600, 7, 0.3, 0.5],
  motorbike: ['square', 85, 260, 2.0, 1800, 27, 0.75, 0.04],
  seaplane: ['square', 72, 70, 1.5, 850, 31, 0.7, 0.3],
  jet: ['triangle', 180, 320, 2.51, 2800, 75, 0.15, 0.7],
  jumbo: ['sawtooth', 52, 60, 1.01, 900, 20, 0.3, 0.8],
  airliner: ['sawtooth', 52, 60, 1.01, 900, 20, 0.3, 0.8],
  biplane: ['square', 66, 80, 1.01, 750, 19, 0.85, 0.12],
  prop: ['square', 66, 80, 1.01, 750, 19, 0.85, 0.12],
  glider: ['sine', 120, 90, 1.5, 2400, 3, 0.2, 0.6],
};

let rig = null;
function build() {
  const a = audio();
  const gain = () => a.createGain();
  const one = a.createOscillator(), two = a.createOscillator(), chop = a.createOscillator();
  const filter = a.createBiquadFilter(), body = gain(), depth = gain(), level = gain(), air = gain();
  const noise = a.createBufferSource(), airFilter = a.createBiquadFilter();
  noise.buffer = render(1, () => Math.random() * 2 - 1);
  noise.loop = true;
  airFilter.type = 'bandpass';
  airFilter.Q.value = 0.7;
  filter.type = 'lowpass';
  level.gain.value = 0;
  one.connect(filter);
  two.connect(filter);
  filter.connect(body).connect(level).connect(out());
  noise.connect(airFilter).connect(air).connect(body);
  chop.connect(depth).connect(body.gain);   // the putter of pistons, or rotor blades
  [one, two, chop, noise].forEach((n) => n.start());
  return { one, two, chop, filter, airFilter, body, depth, level, air };
}

let type = '', flew = false, screeched = 0;
// Call every frame with the vehicle state; null for silence.
export function engine(s, input) {
  if (!ready) return;
  rig = rig || build();
  const t = audio().currentTime, set = (param, v) => param.setTargetAtTime(v, t, 0.08);
  if (!s) { set(rig.level.gain, 0); return; }
  const [wave, idle, rev, ratio, cut, chop, chopDepth, noise] = ENGINES[s.type] || ENGINES.red;
  if (type !== s.type) { type = s.type; rig.one.type = rig.two.type = wave; flew = s.airborne; }
  const fast = Math.min(1, Math.abs(s.speed) / 60);
  const hz = idle + rev * fast + (s.airborne ? rev * 0.15 : 0);
  set(rig.one.frequency, hz);
  set(rig.two.frequency, hz * ratio);
  set(rig.chop.frequency, chop * (1 + fast));
  set(rig.filter.frequency, cut * (1 + fast));
  set(rig.airFilter.frequency, cut * 1.5);
  set(rig.body.gain, 1 - chopDepth / 2);
  set(rig.depth.gain, chopDepth / 2);
  set(rig.air.gain, noise * (0.4 + fast));
  // Quieter while the voice is talking.
  set(rig.level.gain, (0.028 + 0.035 * fast) * (window.speechSynthesis?.speaking ? 0.5 : 1));
  if (!input) return;
  if (s.sprung >= 0) boing();
  else if (s.loopEntered || (s.airborne && !flew)) whoosh();
  if (s.landedAir > 0.3) thud();
  flew = s.airborne;
  if (input.back && s.speed > 25 && !s.airborne && t - screeched > 1.2) { screeched = t; screech(); }
}

function render(seconds, sample) {
  const a = audio(), b = a.createBuffer(1, Math.ceil(a.sampleRate * seconds), a.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = sample(i / a.sampleRate, i);
  return b;
}

// Low thump, a falling roar, then bricks clattering down.
export function blast() {
  const rate = audio().sampleRate;
  const clicks = Array.from({ length: 34 }, () => ({ at: 0.08 + Math.random() ** 1.5 * 1.2, hz: 900 + Math.random() * 2600, v: 0.1 + Math.random() * 0.25 }));
  let low = 0, phase = 0;
  const b = render(1.6, (t) => {
    low += (Math.random() * 2 - 1 - low) * (0.02 + 0.5 * Math.exp(-t * 7));
    phase += (2 * Math.PI * (38 + 100 * Math.exp(-t * 9))) / rate;
    return low * 1.8 * Math.exp(-t * 3.2) + Math.sin(phase) * 0.8 * Math.exp(-t * 5);
  });
  const d = b.getChannelData(0);
  for (const c of clicks) {
    const from = Math.floor(c.at * rate);
    for (let i = 0; i < rate * 0.04 && from + i < d.length; i++) {
      d[from + i] += Math.sin((2 * Math.PI * c.hz * i) / rate) * c.v * Math.exp((-i / rate) * 160) * (1.4 - c.at);
    }
  }
  for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i]);
  return b;
}

let booms = null, rubble = null, ringing = 0, lastBoom = 0, lastCrumble = 0;
function play(buffer, volume, speed) {
  const a = audio(), src = a.createBufferSource(), g = a.createGain();
  src.buffer = buffer;
  src.playbackRate.value = speed;
  g.gain.value = volume;
  src.connect(g).connect(out());
  src.start();
  return src;
}

// Something exploded. power: impact speed. At most 3 at once, so a pile-up never stutters.
export function boom(power = 40) {
  if (!ready) return;
  const now = audio().currentTime;
  if (ringing >= 3 || now - lastBoom < 0.12) return;
  lastBoom = now;
  ringing++;
  booms = booms || [blast(), blast(), blast()];
  play(booms[Math.floor(Math.random() * 3)], Math.min(0.55, 0.25 + power / 200), 0.85 + Math.random() * 0.3)
    .onended = () => ringing--;
}

// Bricks breaking: the short clatter for a building or fence coming apart.
export function crumble() {
  if (!ready) return;
  const now = audio().currentTime;
  if (now - lastCrumble < 0.15) return;
  lastCrumble = now;
  rubble = rubble || render(0.35, (t) => (Math.random() * 2 - 1) * Math.exp(-((t % 0.045) * 130)) * Math.exp(-t * 7));
  play(rubble, 0.3, 0.7 + Math.random() * 0.6);
}

export const boing = () => { note(160, 0, 0.18, 'sine', 0.2, 620); note(620, 0.18, 0.25, 'sine', 0.14, 300); };
export const whoosh = () => note(220, 0, 0.45, 'sine', 0.09, 880);
export const thud = () => { note(120, 0, 0.22, 'sine', 0.3, 40); crumble(); };
export const screech = () => note([1750, 1830], 0, 0.3, 'sawtooth', 0.025, 1400);
export const pop = () => [0, 0.12, 0.2, 0.34].forEach((at) => note(500 + at * 1500, at, 0.07, 'square', 0.08, 1500));

// Browsers only allow sound after a touch; nothing is built before one.
let ready = false;
['pointerdown', 'keydown'].forEach((e) => addEventListener(e, () => { ready = true; audio(); }, { once: true }));
document.addEventListener('visibilitychange', () => {
  if (ready) audio()[document.hidden ? 'suspend' : 'resume']();
});

// Star Wars weapons. All made here from scratch, no film clips. Each shot is one buffer.
const shots = {};
let flying = 0, lastZap = 0;
function shot(name, seconds, sample) {
  shots[name] = shots[name] || render(seconds, sample);
  return shots[name];
}
// Laser gun: a sharp falling "pew" with a ringing second tone.
export function zap() {
  if (!ready || audio().currentTime - lastZap < 0.09) return;
  lastZap = audio().currentTime;
  const rate = audio().sampleRate;
  let phase = 0;
  play(shot('zap', 0.28, (t) => {
    phase += (2 * Math.PI * (260 + 2100 * Math.exp(-t * 17))) / rate;
    return (Math.sin(phase) + 0.4 * Math.sin(phase * 1.51)) * Math.exp(-t * 13);
  }), 0.22, 0.92 + Math.random() * 0.16);
}
// Missile: ignition thump, then a rising rush while it flies. At most 3 at once.
export function missile() {
  if (!ready || flying >= 3) return;
  flying++;
  let low = 0;
  play(shot('missile', 1.3, (t) => {
    low += (Math.random() * 2 - 1 - low) * (0.05 + 0.35 * Math.min(1, t * 1.4));
    return Math.tanh(low * 2.2 * Math.min(1, t * 30) * Math.exp(-t * 2) + Math.sin(2 * Math.PI * (70 * t + 90 * t * t)) * Math.exp(-t * 6) * 0.7);
  }), 0.35, 0.9 + Math.random() * 0.2).onended = () => flying--;
}
// A shot landing: bang plus breaking bricks. A building coming down should use boom() instead.
export function hit() {
  crumble();
  boom(20);
}

// Weather (world/Weather.js): a looping bed of filtered noise for wind and rain, and thunder.
// [filter type, Hz, volume, gusts per second]
const SKIES = {
  rain: ['highpass', 2500, 0.035, 0.3], storm: ['highpass', 1200, 0.06, 0.4],
  snow: ['bandpass', 500, 0.03, 0.15], sandstorm: ['bandpass', 700, 0.11, 0.35],
};
let sky = 'sun', bed = null;
function weather() {
  if (!ready) return;
  const a = audio(), [kind, hz, volume, gusts] = SKIES[sky] || [null, 0, 0, 0];
  if (!bed) {
    if (!kind) return;
    const noise = a.createBufferSource(), filter = a.createBiquadFilter(), level = a.createGain();
    const lfo = a.createOscillator(), depth = a.createGain();
    noise.buffer = render(2, () => Math.random() * 2 - 1);
    noise.loop = true;
    level.gain.value = 0;
    noise.connect(filter).connect(level).connect(out());
    lfo.connect(depth).connect(level.gain);
    noise.start();
    lfo.start();
    bed = { filter, level, lfo, depth };
  }
  if (kind) {
    bed.filter.type = kind;
    bed.filter.frequency.value = hz;
    bed.lfo.frequency.value = gusts;
  }
  bed.level.gain.setTargetAtTime(volume, a.currentTime, 0.6);
  bed.depth.gain.setTargetAtTime(volume * 0.4, a.currentTime, 0.6);
}
addEventListener('weather', (e) => { sky = e.detail.kind; weather(); });
addEventListener('pointerdown', weather, { once: true });   // weather that began before the first touch

export function thunder() {
  if (!ready) return;
  let low = 0;
  play(shot('thunder', 2.4, (t) => {
    low += (Math.random() * 2 - 1 - low) * (0.008 + 0.3 * Math.exp(-t * 9));
    return Math.tanh(low * 5 * Math.min(1, t * 40) * Math.exp(-t * 1.4) * (1 + 0.5 * Math.sin(t * 17)));
  }), 0.45, 0.8 + Math.random() * 0.4);
}
addEventListener('thunder', thunder);
