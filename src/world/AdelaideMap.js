// Adelaide's city centre, laid on the game's 60-unit road grid at about one unit to the metre.
// Streets, squares, the River Torrens and Adelaide Oval are placed from OpenStreetMap data
// (© OpenStreetMap contributors, ODbL, openstreetmap.org/copyright), snapped to the grid.
// Everything here is in metres east (e) and north (n) of Victoria Square.
export const ADELAIDE = { x: 4800, z: -600, west: -1500, east: 1560, south: -900, north: 2400 };
// The map's north is +z, so east is -x.
export const toWorld = (e, n) => [ADELAIDE.x - e, ADELAIDE.z + n];
const eastOf = (x) => ADELAIDE.x - x, northOf = (z) => z - ADELAIDE.z;
export const inAdelaide = (x, z) => {
  const e = eastOf(x), n = northOf(z);
  return e > ADELAIDE.west && e < ADELAIDE.east && n > ADELAIDE.south && n < ADELAIDE.north;
};

// [n, from e, to e]: streets running east-west. The long ones run on out to the streets round the edge.
const ACROSS = [
  [780, -1500, 1560],                 // North Terrace
  [600, -1140, 1380],                 // Hindley Street, Rundle Mall, Rundle Street
  [480, -1140, 1380],                 // Currie and Grenfell
  [300, -1140, 1380],                 // Waymouth and Pirie
  [180, -1140, 1380],                 // Franklin and Flinders
  [0, -1500, -60], [0, 60, 1560],     // Grote and Wakefield, round Victoria Square
  [120, -60, 60], [-120, -60, 60],    // the top and bottom of the square
  [-120, 60, 1380],                   // Angas
  [-180, -1140, 0],                    // Gouger
  [-300, 0, 1380],                    // Carrington
  [-360, -1140, 0],                   // Wright
  [-420, 0, 1380],                    // Halifax
  [-480, -1140, 0],                   // Sturt
  [-600, 0, 1380],                    // Gilles
  [-780, -1500, 1560],                // South Terrace
  [1920, -1500, 1560],                // North Adelaide, and its side streets
  [2040, -600, 420], [2160, -600, 420], [2280, -600, 420],
];
// [e, from n, to n]: streets running north-south.
const ALONG = [
  [-1140, -900, 780],                 // West Terrace
  [-540, -900, 780],                  // Morphett Street
  [-600, 780, 2400],                  // Montefiore Road
  [0, -900, -120], [0, 120, 780],     // King William Street
  [-60, -120, 120], [60, -120, 120],  // the sides of Victoria Square
  [-60, 780, 2400],                   // King William Road
  [-360, 1920, 2280], [-180, 1920, 2280], [180, 1920, 2280],   // North Adelaide
  [540, -900, 780],                   // Pulteney Street
  [720, -120, 780],                   // Frome Street
  [420, 780, 2400],                   // Frome Road
  [1140, -780, 780],                  // Hutt Street
  [1380, -900, 780],                  // East Terrace
];

// The River Torrens through town, west to east.
const TORRENS = [[-1500, 1500], [-1380, 1500], [-1140, 1200], [-900, 1100], [-660, 1050], [-420, 1050], [-180, 1260],
  [60, 1390], [300, 1270], [480, 1650], [540, 1830], [780, 1800], [1020, 1860], [1260, 2160], [1560, 2340]];
function fromRiver(e, n) {
  let best = Infinity;
  for (let i = 1; i < TORRENS.length; i++) {
    const [ax, ay] = TORRENS[i - 1], [bx, by] = TORRENS[i], dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((e - ax) * dx + (n - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(e - ax - dx * t, n - ay - dy * t));
  }
  return best;
}

export const OVAL = { e: -330, n: 1620, a: 120, b: 140 };
export const SQUARES = [[-570, 390], [510, 390], [570, -450], [-510, -510]];   // Light, Hindmarsh, Hurtle, Whitmore

// Does the block centred at (x, z) draw its lower and left roads?
export function adelaideRoads(x, z) {
  const e = eastOf(x), n = northOf(z);
  return [
    ACROSS.some(([line, from, to]) => line === n - 30 && e > from && e < to),
    ALONG.some(([line, from, to]) => line === e + 30 && n > from && n < to),
  ];
}

// What stands on the block centred at (x, z).
export function adelaideBlock(x, z) {
  const e = eastOf(x), n = northOf(z);
  if (Math.hypot((e - OVAL.e) / (OVAL.a + 20), (n - OVAL.n) / (OVAL.b + 20)) < 1) return 'oval';
  if (fromRiver(e, n) < 55) return 'water';
  if (Math.abs(e) < 60 && Math.abs(n) < 120) return 'square';
  if (SQUARES.some(([se, sn]) => Math.abs(e - se) <= 30 && Math.abs(n - sn) <= 30)) return 'green';
  if (n > 780 && n < 900 && e > -240 && e < -60) return 'parliament';
  if (e > -1140 && e < 1380 && n > -780 && n < 780) return Math.abs(e) < 450 && n > -300 ? 'downtown' : 'midtown';
  if (n > 1920 && n < 2280) return 'suburb';   // North Adelaide
  return 'park';                               // the parklands all round
}
// Water under (x, z): the river, but not where a street's bridge crosses it.
export function adelaideWater(x, z) {
  const e = eastOf(x), n = northOf(z);
  if (adelaideBlock(Math.floor(x / 60) * 60 + 30, Math.floor(z / 60) * 60 + 30) !== 'water') return false;
  const { west, east, south, north } = ADELAIDE;
  if (Math.min(e - west, east - e, n - south, north - n) <= 13) return false;   // the street round the edge
  return !ACROSS.some(([line, from, to]) => Math.abs(n - line) <= 13 && e > from && e < to)
    && !ALONG.some(([line, from, to]) => Math.abs(e - line) <= 13 && n > from && n < to);
}
