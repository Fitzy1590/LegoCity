// One table of real-life lengths, with the family car (4.5 m = 16 units) as the reference.
// Up to 12 m everything is true to scale. Longer things are squeezed (square root), or an A380
// would be 260 units long and wider than the city blocks; the size order stays right.
// Each row: [real length in metres, length of the model in units, widest it may be on the road].
import { RACE_SPECS } from './Racers.js';
import { HAULERS } from './HaulerList.js';

import { MORE_TANKS, measures } from './MoreTanks.js';

const UNITS = 16 / 4.5;
export const target = (metres) => (metres <= 12 ? metres * UNITS : 12 * UNITS * Math.sqrt(metres / 12));

const SIZES = {
  ...Object.fromEntries(Object.entries(RACE_SPECS).map(([t, [, , m, units]]) => [t, [m, units]])),
  models: [5, 19], model3: [4.7, 17], modelx: [5.1, 18.6], modely: [4.8, 17.4], cybertruck: [5.7, 21], roadster: [4.4, 17.4], teslasemi: [8, 26],
  red: [4.5, 16], purple: [4.5, 16], custom: [4.5, 16], police: [4.9, 16], batmobile: [5, 19], motorbike: [2.2, 14],
  bouncy: [4, 17], lunar: [4.8, 17], stealth: [5.4, 18],
  duckcar: [5, 18], bananacar: [5, 26], hotdogcar: [5, 18], rocketcar: [5.5, 22], sharkcar: [5, 22], bathcar: [4.2, 15], cupcakecar: [4.2, 15], snailcar: [4.6, 17],
  monster: [5.5, 19], eltoro: [5.5, 20], gravedigger: [5.5, 20], dalmatian: [5.5, 20], megalodon: [5.5, 21], dragon: [5.8, 22], dino: [6, 24],
  unicorn: [5.5, 20], sheriff: [5.5, 20], firemonster: [5.5, 20],
  bus: [12.5, 27, 15], bendybus: [18, 35, 15], woolies: [8, 18, 15], digger: [9, 16, 13], fire: [9, 16, 15], tipper: [8, 18, 15],
  mixer: [9, 20, 15], tanker: [11, 18, 15], tow: [8, 20, 15], garbage: [9, 16, 12], dozer: [6, 14, 14], icecream: [6, 18, 15],
  ambulance: [6, 18, 15], logger: [12, 16, 13], flatbed: [9, 16, 12], snowplough: [8, 16, 14], tractor: [5, 22, 13],
  crane: [12, 19, 15], steamroller: [6, 20, 13], combine: [9, 21, 17], sweeper: [6, 14, 14], groomer: [5.5, 13, 16],
  forklift: [3.8, 19, 12], miningtruck: [13, 21, 22], transporter: [18, 26, 15],
  blackcab: [4.9, 16], maxitaxi: [5.3, 19.6], tuktuk: [2.7, 12], pedicab: [2.6, 13],
  schoolbus: [11, 27, 15], taxi: [4.7, 16.2], tram: [20, 39, 15], mailvan: [5.2, 17], scooter: [1.9, 11], buggy: [3.2, 13], quad: [2.2, 10],
  balloon: [12, 20], airship: [40, 39], glider: [8, 18], hovercraft: [7, 21, 15], saucer: [10, 22], moonbuggy: [3.5, 14], robot: [3, 9],
  plane: [12, 21], prop: [8.3, 14], seaplane: [10, 19], jet: [16, 21], airliner: [37, 37], b737: [39, 38], b747: [71, 58],
  a380: [73, 58], orion: [36, 33], heli: [12, 28], rescue: [14, 28], xwing: [13, 20], tie: [9, 14], falcon: [35, 20],
  skydragon: [14, 26], firedragon: [15, 26], icedragon: [13, 26], hydra: [15, 26], golddragon: [16, 27], lavadragon: [15, 27], stormdragon: [17, 29], rainbowdragon: [14, 26], wyvern: [7, 23], nightwyvern: [7, 23],
  tank: [8, 22, 15], lighttank: [5.5, 15.5, 13], heavytank: [10, 27.5, 18], rockettank: [7.5, 19, 15], aatank: [7, 17.5, 14],
  jeep: [4, 16.5], rockettruck: [7.5, 21, 14], armoured: [7, 18.5, 15], amphib: [9, 22, 15],
  fighter: [15, 26], twinjet: [19, 26.5], swingwing: [19, 26], stealthjet: [17, 25], bomber: [21, 32], gunship: [14, 27],
};

const WIDTHS = { hovercraft: 12, schoolbus: 10, tram: 10, bus: 12, bendybus: 12, woolies: 11, digger: 7, fire: 9, tipper: 11, mixer: 11, tanker: 11, tow: 11, garbage: 6, dozer: 10, icecream: 12,
  ambulance: 11, logger: 6, flatbed: 6, snowplough: 8, tractor: 12, crane: 12, steamroller: 12, combine: 16, sweeper: 10, groomer: 13,
  forklift: 10, miningtruck: 16, transporter: 11,
  tank: 12.6, lighttank: 10.4, heavytank: 15.4, rockettank: 12.8, aatank: 12.4, rockettruck: 11.4, armoured: 12.2, amphib: 12.6 };

for (const [type, spec] of Object.entries(MORE_TANKS)) {
  const m = measures(spec);
  SIZES[type] = [spec.metres, m.length, 16];
  WIDTHS[type] = m.width;
}

// How much to enlarge (or shrink) a model so it is the right size next to the others.
export function sizeOf(type) {
  if (type in HAULERS) return 1.15;   // one cab size for all; the trailers give the length
  const row = SIZES[type];
  if (!row) return 1;   // boats keep the sizes they were drawn at
  const [metres, length, widest] = row;
  const k = target(metres) / length;
  return widest ? Math.min(k, widest / WIDTHS[type]) : Math.min(k, 2.8);
}
