// San Francisco's two steep hills: how high the ground stands. Kept apart so vehicles, traffic and
// walkers can ask without loading the town.
import { THEMES } from './Layout.js';

const AT = THEMES.find((t) => t.id === 'sanfran');
export const HILL = { x0: AT.x - 150, x1: AT.x + 150, z0: AT.z - 240, z1: AT.z };
const HIGH = 22, FLAT = 90, FOOT = 150;   // the tops, and how far out from the middle they stay full height

export function sfHeight(x, z) {
  if (x <= HILL.x0 || x >= HILL.x1 || z <= HILL.z0 || z >= HILL.z1) return 0;
  const side = Math.min(1, (FOOT - Math.abs(x - AT.x)) / (FOOT - FLAT));
  return HIGH * side * Math.sin((Math.PI * (z - HILL.z0)) / 120) ** 2;
}
