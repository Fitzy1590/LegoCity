// Engine sounds (one per vehicle) and the driving, smash and explosion effects.
// Engines are worked out in EngineSynth.js (a few are CC0 recordings); the effects are made here with Web Audio. Explosions are rendered
// once into buffers: each blast is then a single node, with a cap on how many ring at once.
import { audio, out, note, buffers } from './Sound.js';
import { RATE, loops, piston, spread } from './EngineSynth.js';
import { FLIERS } from '../vehicle/Plane.js';
import { MORE_TANKS } from '../vehicle/MoreTanks.js';
import { HAULERS } from '../vehicle/HaulerList.js';

// [voice, pitch standing still, pitch at top speed, loudness]. No two vehicles sound alike.
export const ENGINES = {
  raceflame: ['race1', 0.9, 2.3], racejet: ['race2', 1.2, 3], racescorpion: ['race0', 0.8, 2.4], racefang: ['race4', 0.75, 2.2], racebubble: ['race2', 1.35, 3], racezap: ['race4', 1.3, 3.1], racearrow: ['race0', 0.85, 2.2], racecomet: ['race2', 0.95, 2.5], racefalcon: ['race4', 1.05, 2.8], racebolt: ['race0', 1.15, 3.1], raceblaze: ['race2', 1.25, 2.2], racethunder: ['race4', 0.85, 2.5], racebruiser: ['race0', 0.95, 2.8], racerally: ['race2', 1.05, 3.1], racestocker: ['race4', 1.15, 2.2], racezoom: ['race0', 1.25, 2.5], raceslider: ['race2', 0.85, 2.8], racespeedster: ['race4', 0.95, 3.1], racehotrod: ['race0', 1.05, 2.2], racedragster: ['race2', 1.15, 2.5], racestreak: ['race4', 1.25, 2.8],
  models: ['hover', 1.05, 2.3], model3: ['hover', 1.15, 2.5], modelx: ['hover', 0.95, 2.1], modely: ['hover', 1.1, 2.4], cybertruck: ['hover', 0.6, 1.5, 1.2], roadster: ['hover', 1.3, 3], teslasemi: ['hover', 0.45, 1.1, 1.2],

  lighttank: ['race1', 0.45, 1, 1.2], heavytank: ['deep', 0.35, 0.6, 1.5], rockettank: ['mech', 0.45, 0.75, 1.3], aatank: ['growl', 0.5, 0.9, 1.3],
  twinjet: ['rocket', 1.2, 2.2], swingwing: ['turbo', 1.3, 2.4], stealthjet: ['hover', 0.7, 1.3], bomber: ['turbo', 0.4, 0.65, 1.3],

  red: ['race2', 0.9, 2], purple: ['race4', 1.3, 2.7], custom: ['sedan', 0.75, 1.6], monster: ['race0', 0.75, 1.7, 1.3],
  tractor: ['chug', 0.7, 1.15, 1.3],
  sailboat: ['float', 0.35, 0.6, 0.6], gondola: ['float', 0.35, 0.6, 0.5], submarine: ['growl', 0.6, 1.1], speedboat: ['v8', 1.5, 2.8], jetski: ['moto', 1.15, 2.4], yacht: ['growl', 0.8, 1.4],
  tug: ['chug', 1.1, 1.6, 1.2], fishing: ['chug', 0.85, 1.3], fireboat: ['diesel', 1.05, 1.8, 1.2], pirate: ['float', 0.5, 0.8],
  cargoship: ['deep', 0.45, 0.7, 1.3], cruise: ['deep', 0.65, 0.95, 1.2],
  tank: ['deep', 0.62, 1.05, 1.4], jeep: ['sedan', 1.2, 2.3], rockettruck: ['diesel', 0.6, 1.2, 1.3], armoured: ['growl', 0.62, 1.15, 1.3],
  amphib: ['chug', 0.95, 1.6, 1.2], fighter: ['turbo', 1.6, 2.9], gunship: ['rotor', 0.75, 0.95, 1.3], battleship: ['deep', 0.35, 0.55, 1.5],
  crane: ['diesel', 0.55, 1, 1.3], steamroller: ['chug', 0.35, 0.55, 1.4], combine: ['diesel', 0.9, 1.4, 1.3], sweeper: ['buzz', 0.55, 1],
  groomer: ['growl', 0.55, 1.1, 1.2], forklift: ['hover', 0.5, 1], miningtruck: ['deep', 0.45, 0.8, 1.4], transporter: ['diesel', 0.5, 1.05, 1.2], rescue: ['rotor', 1.15, 1.45, 1.2],
  duckcar: ['buzz', 0.7, 1.2], bananacar: ['van', 1.6, 2.6], hotdogcar: ['sedan', 0.9, 1.7], rocketcar: ['rocket', 0.9, 2], sharkcar: ['growl', 0.9, 1.9],
  schoolbus: ['diesel', 0.9, 1.5, 1.2], taxi: ['van', 1, 2], blackcab: ['diesel', 1.2, 2, 0.9], maxitaxi: ['van', 0.85, 1.75], tuktuk: ['moto', 1.1, 1.9], pedicab: ['float', 1.6, 2.4, 0.3], tram: ['hover', 0.65, 1.25, 1.1], mailvan: ['van', 0.95, 1.7], scooter: ['moto', 1.4, 2.4], buggy: ['buzz', 0.9, 1.6], quad: ['moto', 0.8, 1.8],
  skydragon: ['hover', 0.4, 0.8], firedragon: ['hover', 0.35, 0.7], icedragon: ['hover', 0.5, 0.9], hydra: ['hover', 0.38, 0.75], golddragon: ['hover', 0.45, 0.85], lavadragon: ['hover', 0.3, 0.6], stormdragon: ['hover', 0.6, 1.1], rainbowdragon: ['hover', 0.55, 1], wyvern: ['hover', 0.8, 1.4], nightwyvern: ['hover', 0.7, 1.3],
  balloon: ['hover', 0.4, 0.7], airship: ['turbo', 0.4, 0.8], glider: ['hover', 1.2, 2], hovercraft: ['turbo', 0.8, 1.6], saucer: ['hover', 1.4, 2.6], moonbuggy: ['hover', 0.9, 1.8], robot: ['mech', 0.9, 1.4],
  bathcar: ['float', 1.3, 2], cupcakecar: ['moto', 1.2, 2.2], snailcar: ['mech', 0.4, 0.7], lunar: ['hover', 0.8, 1.6], stealth: ['turbo', 1.1, 2], bus: ['diesel', 0.85, 1.5, 1.2], bendybus: ['diesel', 0.7, 1.3, 1.3], bouncy: ['buzz', 1.3, 2.3], woolies: ['van', 0.9, 1.6], digger: ['mech', 0.75, 1.15], fire: ['v8', 0.7, 1.3, 1.2], police: ['race5', 1.1, 2.6],
  tipper: ['diesel', 0.65, 1.15, 1.2], mixer: ['mech', 1.3, 1.8], tanker: ['deep', 0.9, 1.5, 1.2], tow: ['sedan', 0.55, 1.1],
  garbage: ['mech', 0.55, 0.85, 1.2], dozer: ['chug', 0.45, 0.65, 1.3], icecream: ['buzz', 1.8, 2.6, 0.8], ambulance: ['van', 1.35, 2.4],
  logger: ['race1', 0.6, 1.3, 1.3], flatbed: ['race3', 0.8, 1.7], snowplough: ['growl', 0.7, 1.2], batmobile: ['growl', 1.3, 2.6, 1.1],
  eltoro: ['race0', 1.05, 2.2, 1.3], gravedigger: ['diesel', 0.45, 0.95, 1.3], dalmatian: ['v8', 0.45, 1, 1.3],
  megalodon: ['growl', 0.45, 0.95, 1.3], dragon: ['deep', 0.55, 1.1, 1.3],
  dino: ['diesel', 0.85, 1.7, 1.3], unicorn: ['sedan', 1.05, 2.1], sheriff: ['race5', 0.7, 1.8, 1.2], firemonster: ['v8', 1, 2, 1.3],
  motorbike: ['moto', 0.5, 1.4], plane: ['prop', 1.1, 1.6], prop: ['buzz', 1, 1.7], seaplane: ['float', 0.85, 1.25],
  b737: ['turbo', 0.95, 1.5, 1.1], b747: ['turbo', 0.5, 0.8, 1.3], a380: ['rocket', 0.5, 0.85, 1.3], orion: ['prop', 0.65, 1, 1.3],
  jet: ['rocket', 1.5, 2.6], airliner: ['turbo', 0.6, 0.95, 1.2], heli: ['rotor', 1, 1.2, 1.2],
  xwing: ['hover', 1.5, 2.7], tie: ['turbo', 2.2, 3.6, 0.9], falcon: ['deep', 1.8, 2.9],
};
// The famous tanks: bigger shells, lower engines, no two alike.
Object.keys(HAULERS).forEach((type, i) => { ENGINES[type] = ['diesel', 0.55 + (i % 9) * 0.02, 1.05 + (i % 7) * 0.05, 1.3]; });
Object.entries(MORE_TANKS).forEach(([type, spec], i) => {
  const idle = 0.6 - spec.shot[1] * 0.07 + i * 0.006;
  ENGINES[type] = [['race1', 'deep', 'mech', 'growl', 'chug'][i % 5], idle, idle * 1.9, 1.3];
});

const loop = (level) => {
  const g = audio().createGain();
  g.gain.value = level;
  g.connect(out());
  return g;
};
// Trucks beep while they are backing up, and at no other time.
const TRUCKS = new Set([...Object.keys(HAULERS), 'woolies', 'tow', 'flatbed', 'logger', 'tipper', 'mixer', 'tanker', 'garbage', 'fire', 'rockettruck', 'miningtruck', 'transporter']);

let rig = null, name = '', flew = false, screeched = 0, beeped = 0, warp = 1;
const made = {};   // each voice's two loops, worked out the first time it is driven
function voice(a, name) {
  return (made[name] ||= loops(name)?.map((data) => {
    const b = a.createBuffer(1, data.length, RATE);
    b.getChannelData(0).set(data);
    return b;
  }) || [buffers[name]]);
}
const GEARS = 4;
// Call every frame with the vehicle state; null for silence.
// time: how fast the game is running, below 1 in slow motion.
export function engine(s, input, time = 1) {
  if (!ready) return;
  warp = 0.8 + 0.2 * time;   // slow motion drops the pitch a little, and eases back with it
  const a = audio(), t = a.currentTime, set = (param, v) => param.setTargetAtTime(v, t, 0.08);
  if (!rig) {
    rig = { level: loop(0), roar: loop(0), low: a.createGain(), high: a.createGain(), srcs: [], boost: null };
    rig.low.connect(rig.level);
    rig.high.connect(rig.level);
  }
  if (!s) { set(rig.level.gain, 0); set(rig.roar.gain, 0); return; }
  const [sample, idle, top, loud = 1] = ENGINES[s.type] || ENGINES.red;
  if (!buffers[sample] || !buffers.rocket) return;   // still loading
  const source = (buffer, to) => {
    const src = a.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.connect(to);
    src.start();
    return src;
  };
  if (name !== s.type) {
    name = s.type;
    flew = s.airborne;
    rig.srcs.forEach((src) => src.stop());
    rig.srcs = voice(a, sample).map((b, i, all) => source(b, all.length > 1 ? (i ? rig.high : rig.low) : rig.level));
    rig.level.gain.value = 0;
  }
  rig.boost = rig.boost || source(buffers.rocket, rig.roar);
  const fast = Math.min(1, Math.abs(s.speed) / 60);
  const hush = window.speechSynthesis?.speaking ? 0.5 : 1;   // quieter while the voice talks
  if (rig.srcs.length > 1) {
    // Road engines run up through the gears, dropping back at each change; the rest just wind up.
    const gear = Math.min(GEARS - 1, Math.floor(fast * GEARS)), inGear = fast * GEARS - gear;
    const rev = piston(sample) && !FLIERS[s.type] ? (gear ? 0.25 + 0.5 * inGear + 0.08 * gear : 0.75 * inGear) : fast;
    // This vehicle's own pitch, from its row in the table.
    const own = Math.max(0.75, Math.min(1.3, Math.sqrt(Math.sqrt(idle * top))));
    const s2 = spread(sample), beat = own * s2 ** rev * warp;   // 1 = the idling loop as made
    set(rig.srcs[0].playbackRate, beat);
    set(rig.srcs[1].playbackRate, beat / s2);
    set(rig.low.gain, Math.cos(rev * Math.PI / 2));
    set(rig.high.gain, Math.sin(rev * Math.PI / 2));
    set(rig.level.gain, (0.09 + 0.08 * fast) * Math.min(1.2, loud) * hush);
  } else {
    set(rig.srcs[0].playbackRate, (idle + (top - idle) * fast) * warp);
    set(rig.level.gain, (0.11 + 0.09 * fast) * loud * hush);
  }
  // The booster roar: held with GO, loudest in the air.
  const boosting = input?.boost && (input.go || FLIERS[s.type]);   // as the flames show
  set(rig.roar.gain, boosting ? (s.airborne || s.y > 2 ? 0.4 : 0.22) * hush : 0);
  set(rig.boost.playbackRate, (1.3 + fast) * warp);
  // One short beep at a time, so it stops as soon as the truck stops backing up.
  if (TRUCKS.has(s.type) && s.speed < -1 && !s.airborne && t - beeped >= 0.5) { beeped = t; note(1100, 0, 0.25, 'square', 0.04); }
  if (!input) return;
  if (s.sprung >= 0) boing();
  else if (s.loopEntered || (s.airborne && !flew)) whoosh();
  if (s.landedAir > 0.3) thud();
  flew = s.airborne;
  if (input.back && s.speed > 25 && !s.airborne && t - screeched > 1.2) { screeched = t; screech(); }
}

export function render(seconds, sample, rate = audio().sampleRate) {
  const a = audio(), b = a.createBuffer(1, Math.ceil(rate * seconds), rate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = sample(i / rate, i);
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

const booms = [];
let rubble = null, ringing = 0, lastBoom = 0, lastCrumble = 0;
function play(buffer, volume, speed) {
  const a = audio(), src = a.createBufferSource(), g = a.createGain();
  src.buffer = buffer;
  src.playbackRate.value = speed * warp;
  g.gain.value = volume;
  src.connect(g).connect(out());
  src.start();
  return src;
}

// A made sound from fx/Voices.js. Silent before the first touch.
export const sfx = (buffer, volume, speed = 1) => ready && play(buffer, volume, speed);

// Something exploded. power: impact speed. At most 3 at once, so a pile-up never stutters.
export function boom(power = 40) {
  if (!ready) return;
  const now = audio().currentTime;
  if (ringing >= 3 || now - lastBoom < 0.12) return;
  lastBoom = now;
  ringing++;
  const which = Math.floor(Math.random() * 3);
  play(booms[which] ||= blast(), Math.min(0.55, 0.25 + power / 200), 0.85 + Math.random() * 0.3)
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
['pointerdown', 'keydown'].forEach((e) => addEventListener(e, () => {
  if (ready) return;
  ready = true;
  audio();
  // Each explosion sound takes a moment to make: one at a time now, not all three at the first bang.
  [0, 1, 2].forEach((i) => setTimeout(() => { booms[i] ||= blast(); }, 1000 + i * 700));
}, { once: true }));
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
export function missile(speed = 1) {
  if (!ready || flying >= 3) return;
  flying++;
  let low = 0;
  play(shot('missile', 1.3, (t) => {
    low += (Math.random() * 2 - 1 - low) * (0.05 + 0.35 * Math.min(1, t * 1.4));
    return Math.tanh(low * 2.2 * Math.min(1, t * 30) * Math.exp(-t * 2) + Math.sin(2 * Math.PI * (70 * t + 90 * t * t)) * Math.exp(-t * 6) * 0.7);
  }), 0.35, speed * (0.9 + Math.random() * 0.2)).onended = () => flying--;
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
  sandstorm: ['bandpass', 700, 0.11, 0.35],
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
