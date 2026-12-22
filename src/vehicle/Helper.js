// Steering helper for small hands: while no arrow is pressed, the car eases itself straight
// along the street and into its lane. Pressing an arrow always wins.
const BLOCK = 60;      // street spacing of the city grid
const LANE = 4;        // lane centre, left of the road's middle
const REACH = 11;      // how far from a road's middle the lane pull works
const QUARTER = Math.PI / 2;

export function steerHelp(s, dt, input) {
  if (input.left || input.right || s.airborne || s.loop || s.jump || s.speed < 4 || s.type === 'plane') return;
  const square = Math.round(s.heading / QUARTER) * QUARTER;
  const off = square - s.heading;
  if (Math.abs(off) > 0.65) return;   // pointing across the grid on purpose
  s.heading += off * Math.min(1, dt * 2.5);
  const ux = Math.round(Math.sin(square)), uz = Math.round(Math.cos(square));
  const across = ux ? s.z : s.x;
  const mid = Math.round(across / BLOCK) * BLOCK;
  if (Math.abs(across - mid) > REACH) return;
  const pull = (mid + (ux ? -ux : uz) * LANE - across) * Math.min(1, dt * 1.5);
  if (ux) s.z += pull;
  else s.x += pull;
}
