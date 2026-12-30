// The big jumps as plain numbers, with no imports, so the tests can fly them.
export const LEN = 40, H = 14, GRAVITY = 36, SPEED = 70;
export const LANDING = 260;   // ground kept clear beyond the lip

// [name, speed upwards off the lip, theme]. Order matters: City.js puts a landmark under each one by
// its place in this list.
export const TALL = [
  ['AIRPORT', 44], ['T-REX', 46, 'dino'], ['LONG NECK', 52, 'dino'], ['PYRAMID', 46, 'desert'], ['BIG TOWER', 60, 'midtown'],
  ['CASTLE', 50, 'kingdom'], ['SHIP', 44, 'harbour'], ['JUMBO', 50], ['BIG WHEEL', 50, 'fair'], ['ROCKET', 60, 'country'],
  ['SNOWMAN', 48, 'snow'], ['VOLCANO', 50, 'canyon'],
];

// Height of the flight path, d units past the lip.
export const flight = (j, d) => j.height + (j.vy * d) / j.speed - (j.gravity * d * d) / (2 * j.speed * j.speed);
export const apex = (j) => (j.vy * j.speed) / j.gravity;
