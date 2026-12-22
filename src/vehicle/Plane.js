// The flyable airplane: its brick model and its flight. Easy enough for a small child:
// hold GO and it takes off by itself, steer with the arrows, hold the down arrow to land.
// Nothing can go wrong: flying into a building just smashes it.

const TAXI_SPEED = 40, AIR_SPEED = 62, BOOST_SPEED = 90;
const TAKE_OFF = 30;              // ground speed at which it lifts off
const CEILING = 100, CRUISE = 70; // highest it can go, and where GO alone levels out
const CLIMB = 22, DIVE = 28;      // units per second
const EDGE = 1090;                // used when the world does not say how big it is
export const RUNWAY = { x: -500, z: 480, heading: Math.PI / 2 };   // fallback if the world has none

export function plane(kit, color = 'white') {
  // Fuselage, nose and windows.
  kit.box(color, 0, 4, 0, 5, 5, 17);
  kit.box(color, 0, 4.6, 9.4, 4, 3.8, 2);
  kit.cyl('red', 0, 6.4, 11, 1.2, 1.4, 'z');
  kit.box('grey', 0, 6.2, 11.9, 9, 0.7, 0.3);
  kit.box('grey', 0, 6.2, 11.9, 0.7, 9, 0.3);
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

// One frame of flight. s: the vehicle state. Moves it; the vehicle handles collisions.
export function fly(s, dt, input, world) {
  const flying = s.y > 0.05;
  const boost = input.go && input.boost;
  const cap = boost ? BOOST_SPEED : flying ? AIR_SPEED : TAXI_SPEED;
  const floor = flying ? AIR_SPEED * 0.55 : 0;   // never stalls in the air
  if (input.go) s.speed = Math.min(cap, s.speed + (boost ? 50 : 24) * dt);
  else if (flying) s.speed += (floor - s.speed) * Math.min(1, dt * 0.4);
  else if (input.back) s.speed = Math.max(-14, s.speed - 40 * dt);
  else s.speed -= Math.sign(s.speed) * Math.min(Math.abs(s.speed), 12 * dt);

  const turn = (input.left ? 1 : 0) - (input.right ? 1 : 0);
  s.heading += turn * (flying ? 1.3 : 2 * Math.min(1, Math.abs(s.speed) / 20) * Math.sign(s.speed)) * dt;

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
  if (input.back && flying) climb = -DIVE;
  else if (input.go && s.speed > TAKE_OFF && s.y < CRUISE) climb = CLIMB;
  else if (boost && s.speed > TAKE_OFF && s.y < CEILING) climb = CLIMB;
  const landed = flying && s.y + climb * dt <= ground && climb < 0;
  s.y = Math.max(ground, s.y + climb * dt);
  if (landed) s.speed = Math.min(s.speed, TAXI_SPEED);
  s.airborne = s.y > ground + 0.05;

  // Smoothed lean and nose angle, for the look of it.
  const ease = Math.min(1, dt * 4);
  s.bank = (s.bank || 0) + ((s.airborne ? -turn * 0.45 : 0) - (s.bank || 0)) * ease;
  s.pitch = (s.pitch || 0) + ((s.airborne ? -climb / 90 : 0) - (s.pitch || 0)) * ease;
}

// Helicopter: GO flies forward and climbs, let go to hover, hold the down arrow to land.
export function flyHeli(s, dt, input, world) {
  const boost = input.go && input.boost;
  const want = input.go ? (boost ? 60 : 36) : input.back && s.y < 0.5 ? -10 : 0;
  s.speed += (want - s.speed) * Math.min(1, dt * 1.6);
  const turn = (input.left ? 1 : 0) - (input.right ? 1 : 0);
  s.heading += turn * 1.6 * dt;
  s.x += Math.sin(s.heading) * s.speed * dt;
  s.z += Math.cos(s.heading) * s.speed * dt;
  const edge = (world.edge || EDGE) - 20;
  s.x = Math.max(-edge, Math.min(edge, s.x));
  s.z = Math.max(-edge, Math.min(edge, s.z));
  const ground = world.groundAt(s.x, s.z);
  const climb = input.back ? -22 : input.go && s.y < CRUISE * 0.6 ? 18 : 0;
  s.y = Math.max(ground, s.y + climb * dt);
  s.airborne = s.y > ground + 0.05;
  const ease = Math.min(1, dt * 4);
  s.bank = (s.bank || 0) + ((s.airborne ? -turn * 0.25 : 0) - (s.bank || 0)) * ease;
  s.pitch = (s.pitch || 0) + ((s.airborne ? s.speed / 260 : 0) - (s.pitch || 0)) * ease;
}

// Starfighters skim the streets: they drive like a car but float, bob and lean.
const HOVER = 5;
export function hover(s, dt, input, world) {
  const boost = input.go && input.boost;
  if (input.go) s.speed = Math.min(boost ? 75 : 46, s.speed + (boost ? 60 : 32) * dt);
  else if (input.back) s.speed = Math.max(-18, s.speed - 32 * dt);
  else s.speed -= Math.sign(s.speed) * Math.min(Math.abs(s.speed), 14 * dt);
  const turn = (input.left ? 1 : 0) - (input.right ? 1 : 0);
  s.heading += turn * 2 * dt * (s.speed < -1 ? -1 : 1);
  s.x += Math.sin(s.heading) * s.speed * dt;
  s.z += Math.cos(s.heading) * s.speed * dt;
  s.age = (s.age || 0) + dt;
  const target = world.groundAt(s.x, s.z) + HOVER + Math.sin(s.age * 3) * 0.4;
  s.y += (target - s.y) * Math.min(1, dt * 5);
  s.airborne = true;
  const ease = Math.min(1, dt * 4);
  s.bank = (s.bank || 0) + (-turn * 0.4 - (s.bank || 0)) * ease;
  s.pitch = 0;
}

export const FLIERS = { plane: fly, heli: flyHeli, xwing: hover, tie: hover, falcon: hover };
