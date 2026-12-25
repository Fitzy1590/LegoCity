// The flyable airplane: its brick model and its flight. Easy enough for a small child:
// hold GO and it takes off by itself, steer with the arrows, hold the down arrow to land.
// Nothing can go wrong: flying into a building just smashes it.

import { inOcean } from '../world/Ocean.js';
import { prop } from './Planes.js';
import { DRAGONS } from './Dragons.js';

const TAXI_SPEED = 34, AIR_SPEED = 52, BOOST_SPEED = 76;
const TAKE_OFF = 30;              // ground speed at which it lifts off
const ROLL = 3;                   // seconds of rolling before that; big planes take longer
const TALLEST = 105, HEADROOM = 90; // aircraft top out this far above the tallest building
const ceiling = (world, s) => Math.max(world.tallest || TALLEST, (s && world.lift?.(s.x, s.z)) || 0) + HEADROOM;
const CLIMB = 22, DIVE = 28;      // units per second
const EDGE = 1090;                // used when the world does not say how big it is
export const RUNWAY = { x: -500, z: 480, heading: Math.PI / 2 };   // fallback if the world has none

export function plane(kit, color = 'white', group) {
  // Fuselage, nose and windows.
  kit.box(color, 0, 4, 0, 5, 5, 17);
  kit.box(color, 0, 4.6, 9.4, 4, 3.8, 2);
  prop(group, 0, 6.4, 11.2, 4.5);
  kit.box('glass', 0, 8.4, 4.5, 4.4, 1.8, 3.4);
  [-2.55, 2.55].forEach((x) => [-4, -1.5, 1].forEach((z) => kit.box('glass', x, 6.6, z, 0.2, 1.4, 1.5)));
  kit.box('blue', 0, 5.2, 0, 5.2, 0.8, 17.2);
  // Wings, engines and tail.
  kit.brick('red', 0, 5.2, 1.5, 28, 0.9, 5);
  [-7.5, 7.5].forEach((x) => { kit.cyl('grey', x, 4, 2.4, 1.3, 4.6, 'z'); kit.cyl('dark', x, 4, 4.8, 1, 0.4, 'z'); });
  kit.brick('red', 0, 7.4, -7.4, 12, 0.8, 3);
  kit.box('red', 0, 9, -7.6, 0.9, 6, 3);
  // Undercarriage.
  [[-3.2, 0], [3.2, 0], [0, 7.6]].forEach(([x, z]) => {
    kit.box('dark', x, 1.6, z, 0.6, 2.6, 0.6);
    kit.wheel(x, 1.6, z, 1.6, 1.2);
  });
}

// How each kind of plane handles: small ones are slow and nimble, big ones stately.
const BASE = { taxi: TAXI_SPEED, air: AIR_SPEED, boost: BOOST_SPEED, takeoff: TAKE_OFF, roll: ROLL, turn: 1.3, climb: CLIMB };
const SPECS = {
  plane: {},
  prop: { taxi: 29, air: 39, boost: 54, takeoff: 22, turn: 1.7 },
  jet: { taxi: 47, air: 81, boost: 115, turn: 1.5, climb: 34 },
  airliner: { air: 47, boost: 65, takeoff: 29, turn: 0.85, climb: 16, roll: 3.6 },
  // Big and easy: they turn briskly enough for a small child.
  b737: { air: 52, boost: 74, takeoff: 27, turn: 1.35, climb: 24, roll: 3.3 },
  b747: { air: 56, boost: 80, takeoff: 29, turn: 1.2, climb: 20, roll: 3.8 },
  a380: { air: 50, boost: 72, takeoff: 29, turn: 1.15, climb: 18, roll: 4 },
  orion: { air: 44, boost: 62, takeoff: 24, turn: 1.45, climb: 22 },
  glider: { taxi: 27, air: 36, boost: 52, takeoff: 20, turn: 1.5, climb: 18 },
  seaplane: { air: 44, boost: 61, takeoff: 26, turn: 1.4 },
  // The starfighters take off and fly like the planes.
  xwing: { air: 68, boost: 98, turn: 1.6, climb: 30 },
  tie: { air: 72, boost: 102, turn: 1.8, climb: 30 },
  falcon: { air: 60, boost: 89, turn: 1.3, climb: 26 },
  fighter: { taxi: 45, air: 76, boost: 110, turn: 1.7, climb: 32 },
  twinjet: { taxi: 44, air: 80, boost: 116, turn: 1.45, climb: 30 },
  swingwing: { taxi: 46, air: 70, boost: 122, turn: 1.55, climb: 28 },
  stealthjet: { taxi: 42, air: 74, boost: 104, turn: 1.8, climb: 30 },
  bomber: { taxi: 34, air: 50, boost: 72, takeoff: 28, turn: 0.95, climb: 18 },
};
export const PLANES = Object.keys(SPECS);

// Boost adds speed, not height. Pressed on the ground, it still finishes the take-off.
const CLEAR = 14;
function boostHolds(s, boost, ground) {
  if (boost && !s.boosting) s.lifting = s.y <= ground + 0.05;
  s.boosting = boost;
  if (s.y - ground >= CLEAR) s.lifting = false;
  return boost && !s.lifting;
}

// One frame of flight. s: the vehicle state. Moves it; the vehicle handles collisions.
export function fly(s, dt, input, world) {
  const spec = { ...BASE, ...SPECS[s.type] };
  const flying = !!s.airborne;   // not the height: hills are ground too
  const boost = input.boost;
  const go = input.go || boost;
  const cap = boost ? spec.boost : flying ? spec.air : spec.taxi;
  // On the ground it gathers speed gently, so take-off needs a good few seconds of rolling.
  const pull = flying ? (boost ? 90 : 24) : spec.takeoff / spec.roll * (boost ? 1.15 : 1);
  if (go) s.speed = Math.min(cap, s.speed + pull * dt);
  else if (flying) s.speed += (spec.air - s.speed) * Math.min(1, dt);   // airborne: hold cruising speed
  else if (input.back) s.speed = Math.max(-14, s.speed - 40 * dt);
  else s.speed -= Math.sign(s.speed) * Math.min(Math.abs(s.speed), 12 * dt);

  const turn = input.turn || 0;
  s.heading += turn * (input.steer || 1) * (flying ? spec.turn : 2 * Math.min(1, Math.abs(s.speed) / 20) * Math.sign(s.speed)) * dt;

  // Past the edge of the map it turns itself for home.
  const edge = world.edge || EDGE;
  if (flying && (Math.abs(s.x) > edge - 60 || Math.abs(s.z) > edge - 60)) {
    const home = Math.atan2(-s.x, -s.z) - s.heading;
    s.heading += Math.atan2(Math.sin(home), Math.cos(home)) * Math.min(1, dt * 1.5);
  }

  s.x += Math.sin(s.heading) * s.speed * dt;
  s.z += Math.cos(s.heading) * s.speed * dt;

  const ground = world.groundAt(s.x, s.z);
  let climb = 0;
  const held = boostHolds(s, boost, ground);
  if (input.back && flying) climb = -DIVE;
  else if (!held && go && s.speed > spec.takeoff && s.y < ceiling(world, s)) {
    // Nose up first, then the climb builds, smoothly.
    s.lift = flying ? Math.min(1, (s.lift ?? 1) + dt / 1.5) : 0.12;
    climb = spec.climb * s.lift;
  }
  const landed = flying && s.y + climb * dt <= ground && climb < 0;
  s.y = Math.max(ground, Math.min(ceiling(world, s), s.y + climb * dt));
  if (landed) s.speed = Math.min(s.speed, spec.taxi);
  if (!flying && !climb && s.y - ground < 3) s.y = ground;   // roll down slopes
  s.airborne = s.y > ground + 0.05;

  // Smoothed lean and nose angle, for the look of it.
  const ease = Math.min(1, dt * 4);
  s.bank = (s.bank || 0) + ((s.airborne ? -turn * 0.45 : 0) - (s.bank || 0)) * ease;
  const nose = !s.airborne && go && s.speed > spec.takeoff * 0.9 ? -0.14 : s.airborne ? -Math.max(climb > 0 ? 0.14 : -1, climb / 90) : 0;
  s.pitch = (s.pitch || 0) + (nose - (s.pitch || 0)) * ease;
}

// Helicopter: GO flies forward and climbs, let go to hover, hold the down arrow to land.
export function flyHeli(s, dt, input, world) {
  const boost = input.boost;
  const pace = DRAGONS[s.type]?.pace || 1;
  const want = boost ? 64 * pace : input.go ? 31 * pace : input.back && !s.airborne ? -10 : 0;
  s.speed += (want - s.speed) * Math.min(1, dt * 1.6);
  const turn = input.turn || 0;
  s.heading += turn * (input.steer || 1) * 1.6 * dt;
  s.x += Math.sin(s.heading) * s.speed * dt;
  s.z += Math.cos(s.heading) * s.speed * dt;
  const edge = (world.edge || EDGE) - 20;
  if (!inOcean(s.x, s.z)) {   // the open sea lies beyond the map's edge
    s.x = Math.max(-edge, Math.min(edge, s.x));
    s.z = Math.max(-edge, Math.min(edge, s.z));
  }
  const ground = world.groundAt(s.x, s.z);
  const held = boostHolds(s, boost, ground);
  const top = s.type === 'rescue' ? Math.min(55, ceiling(world, s)) : ceiling(world, s);   // rescue stays low
  const climb = input.back ? -22 : !held && (input.go || boost) && s.y < top ? 18 : 0;
  s.y = Math.max(ground, Math.min(top, s.y + climb * dt));
  s.airborne = s.y > ground + 0.05;
  const ease = Math.min(1, dt * 4);
  s.bank = (s.bank || 0) + ((s.airborne ? -turn * 0.25 : 0) - (s.bank || 0)) * ease;
  s.pitch = (s.pitch || 0) + ((s.airborne ? s.speed / 260 : 0) - (s.pitch || 0)) * ease;
}

export const FLIERS = { ...Object.fromEntries(PLANES.map((t) => [t, fly])), heli: flyHeli, rescue: flyHeli, gunship: flyHeli, balloon: flyHeli, airship: flyHeli, saucer: flyHeli,
  ...Object.fromEntries(Object.keys(DRAGONS).map((t) => [t, flyHeli])) };
