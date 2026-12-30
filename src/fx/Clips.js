// Short recorded sounds from plinkfx (assets/sounds/CREDITS.md): steps, jumps, doors, pets, fireworks.
import { buffers } from './Sound.js';
import { sfx } from './Engine.js';

export const clip = (name, volume = 0.5, speed = 1) => buffers[name] && sfx(buffers[name], volume, speed);

// Call after the walker moves. `onRoad` is only asked when a foot lands. Giants and riders stay silent.
let foot = 1, inAir = false;
export function footfalls(s, onRoad) {
  const person = s.type === 'walker' && !s.seat;
  if (s.stepped && person) {
    foot = 3 - foot;
    clip(`${onRoad() ? 'step-stone' : 'step-grass'}-${foot}`, 0.35, 0.95 + Math.random() * 0.1);
  }
  if (s.airborne === inAir) return;
  inAir = s.airborne;
  if (!person) return;
  if (!inAir) clip('land', 0.45);
  else if (s.vy > 0) clip('jump-cartoon', 0.3);
}
