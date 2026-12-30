import { adelaideRoads, inAdelaide } from './AdelaideMap.js';

// A new map every time the game loads: where the airport, the big jumps, the downtown and the desert
// go, and what every other block is. Everything follows from SEED (?seed=123 replays a map).
export const EDGE = 6500;    // half size of the whole map
export const CORE = 240;     // District.js owns everything inside this half size: the start area never moves
const SITE = 480;            // the airport and each big jump get their own square of this size

const asked = Number(new URLSearchParams(globalThis.location?.search).get('seed'));
export const SEED = asked || 1 + Math.floor(Math.random() * 1e6);

// Steady pseudo-random 0..1 for a pair of numbers.
export function hash(x, z) {
  const v = Math.sin(x * 12.9898 + z * 78.233 + (SEED % 1000) * 0.617) * 43758.5453;
  return v - Math.floor(v);
}
let state = SEED;
const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
const whole = (lo, hi) => lo + Math.floor(random() * (hi - lo + 1));

// A long river splits the island north to south just beyond the start, bridged every RIVER.every
// units, and a freeway runs beyond it out to the mountains. Both airports stay west of them.
export const RIVER = { x0: 360, x1: 480, every: 240 };
export const FREEWAY = { x: 720, z0: -4500, z1: 240 };
export const onBridge = (z) => Math.abs(z - Math.round(z / RIVER.every) * RIVER.every) <= 9;

export const AIRPORT = { x: (whole(-1, 1), -SITE), z: (random() < 0.5 ? -1 : 1) * whole(1, 2) * SITE };

// The flight mode's far airport: beyond the jump squares, on the other side of the start. From
// hash(), not random(), so a saved seed keeps the rest of its map.
export const AIRPORT2 = { x: -(1 + Math.floor(hash(3, 5) * 2)) * SITE, z: -Math.sign(AIRPORT.z) * 4 * SITE };

// Neon Tokyo (world/Neon.js): a fixed quarter past the freeway, so no big jump takes its squares.
export const NEON = { x0: 840, x1: 1680, z0: -480, z1: 480 };
export const inNeon = (x, z) => x > NEON.x0 && x < NEON.x1 && z > NEON.z0 && z < NEON.z1;

// Themed towns (world/Themes.js): fixed 720-unit squares out past the city. The beach has the open
// sea on its far side.
export const THEME_HALF = 360;
export const THEMES = [
  ['west', 'WILD WEST', -3600, 0, '#b45309'], ['beach', 'BEACH TOWN', -5040, 600, '#0891b2'], ['pirate', 'PIRATE COVE', -3600, 3600, '#111827'],
  ['candy', 'CANDY LAND', 0, 3600, '#db2777'], ['viking', 'VIKING VILLAGE', 1800, 3600, '#57534e'], ['sakura', 'SAKURA GARDENS', 3600, 3600, '#e11d48'],
  ['space', 'SPACE BASE', -3600, -1800, '#4338ca'], ['jungle', 'JUNGLE VILLAGE', -3600, -3600, '#15803d'], ['fiesta', 'FIESTA TOWN', -1800, -3600, '#ea580c'],
  ['santa', 'NORTH POLE', 3600, -3600, '#0284c7'], ['spooky', 'SPOOKY HOLLOW', -1800, 3600, '#6b21a8'], ['greek', 'ANCIENT GREECE', -3600, 1800, '#0369a1'],
  // Real cities (world/Cities.js), a ring further out.
  ['newyork', 'NEW YORK', -1800, 5040, '#facc15'], ['paris', 'PARIS', 0, 5040, '#6366f1'], ['rome', 'ROME', 1800, 5040, '#c2410c'],
  ['london', 'LONDON', 3600, 5040, '#dc2626'], ['singapore', 'SINGAPORE', -3600, 5040, '#0d9488'], ['manila', 'MANILA', -5040, 3600, '#2563eb'],
  ['dubai', 'DUBAI', -5040, -1800, '#a16207'], ['rio', 'RIO', -5040, -3600, '#16a34a'], ['sydney', 'SYDNEY', -1800, -5040, '#0369a1'],
  ['india', 'TAJ MAHAL', 3600, -5040, '#be185d'],
  // world/Getaways.js. Glenelg has the sea on one side, south-west of Adelaide as it is.
  ['glenelg', 'GLENELG', 5040, -2400, '#0284c7'], ['dinoisle', 'DINO ISLAND', -5040, -5040, '#65a30d'], ['toys', 'TOY ROOM', -3600, -5040, '#f43f5e'],
  ['sanfran', 'SAN FRANCISCO', -5040, 1800, '#c2410c'],
  ['venice', 'VENICE', 5040, 5040, '#7c3aed'],   // canals: world/Canals.js
  ['mawson', 'MAWSON LAKES', 4800, 2400, '#0e7490'],   // north of Adelaide, as it is (world/Mawson.js)
].map(([id, name, x, z, colour]) => ({ id, name, x, z, colour }));
const themeAt = (x, z) => THEMES.find((t) => Math.abs(z - t.z) < THEME_HALF && Math.abs(x - t.x) < THEME_HALF);
// Mawson Lakes' lakes, in street blocks [x0, x1, z0, z1]: never less than two by two, a street all round.
const LAKES = [[4800, 4920, 2460, 2580], [4620, 4740, 2100, 2220], [4920, 5040, 2220, 2340]];
const inLake = (x, z) => LAKES.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
// Parafield Airport, north-east of Mawson Lakes (world/Parafield.js).
export const PARAFIELD = { x0: 3720, x1: 4440, z0: 2580, z1: 3300 };
const offshore = (x, z) => THEMES.some((t) => Math.abs(z - t.z) < THEME_HALF * 2
  && ((t.id === 'beach' && x < t.x - THEME_HALF) || (t.id === 'glenelg' && x > t.x + THEME_HALF)));
// Glenelg's jetty: the one road that runs out to sea there.
const glenelg = (x) => x > 4000 && THEMES.find((t) => t.id === 'glenelg');

const cells = [];
for (let i = -3; i <= 3; i++)
  for (let j = -3; j <= 3; j++) {
    const airport = j === AIRPORT.z / SITE && Math.abs(i - AIRPORT.x / SITE) <= 1;
    if ((i || j) && !airport && i !== 1 && !((i === 2 || i === 3) && Math.abs(j) <= 1)) cells.push([i, j]);   // column 1 is the river
  }
for (let n = cells.length - 1; n > 0; n--) {
  const k = whole(0, n);
  [cells[n], cells[k]] = [cells[k], cells[n]];
}

const sites = new Map();
// A spot for one big jump: a random free square and a random direction.
export function jumpSite(theme) {
  // The first few land close to the start.
  const at = cells.findIndex(([i, j]) => Math.max(Math.abs(i), Math.abs(j)) <= (sites.size < 3 ? 1 : 3));
  const [i, j] = cells.splice(Math.max(0, at), 1)[0];
  sites.set(`${i},${j}`, theme);
  const dir = [[1, 0], [-1, 0], [0, 1], [0, -1]][whole(0, 3)];
  const snap = (v) => Math.round(v / 60) * 60;
  return { x: snap(i * SITE - dir[0] * 120), z: snap(j * SITE - dir[1] * 120), dir };
}

const turn = random() * Math.PI * 2;
export const CITY = { x: Math.cos(turn) * 1000, z: Math.sin(turn) * 1000 };
const away = turn + Math.PI + (random() - 0.5);
export const DESERT = { x: Math.cos(away) * 2700, z: Math.sin(away) * 2700 };

// Famous places (world/Wonders.js), each a 240-unit square well clear of the start, the river, the
// airports and Adelaide. The pyramids and Uluru go wherever this map's desert is.
export const LANDMARKS = [
  { kind: 'colosseum', x: -2400, z: 0 }, { kind: 'liberty', x: -2400, z: 960 },
  { kind: 'eiffel', x: 1920, z: 0 }, { kind: 'opera', x: 1920, z: 960 }, { kind: 'bigben', x: 1920, z: -960 },
  { kind: 'castle', x: -2400, z: -960 }, { kind: 'coaster', x: 1920, z: 1920 },
];
for (const kind of ['pyramids', 'uluru']) {
  const clear = (x, z) => !inAdelaide(x, z) && Math.abs(x - 420) > 200 && Math.abs(x - FREEWAY.x) > 200
    && ![AIRPORT, AIRPORT2].some((a) => Math.abs(z - a.z) < 360 && Math.abs(x - a.x) < 700)
    && !themeAt(x, z) && !offshore(x, z)
    && LANDMARKS.every((l) => Math.hypot(l.x - x, l.z - z) >= 480);
  const spot = [[0, 0], [0, 480], [0, -480], [480, 0], [-480, 0], [480, 480], [-480, -480], [960, 0], [-960, 0], [0, 960]]
    .map(([dx, dz]) => ({ x: Math.round((DESERT.x + dx) / 240) * 240, z: Math.round((DESERT.z + dz) / 240) * 240 }))
    .find((p) => clear(p.x, p.z));
  if (spot) LANDMARKS.push({ kind, ...spot });
}
// The mansion quarter and the Danger Zone Arena: always on the far bank of the river, a short drive away.
export const MANSIONS = { x: 570, z: 960 }, DANGER = { x: 570, z: -960 };
const within = (a, x, z) => Math.abs(x - a.x) < 90 && Math.abs(z - a.z) < 240;
const landmarkAt = (x, z) => LANDMARKS.some((l) => Math.abs(x - l.x) < 120 && Math.abs(z - l.z) < 120);

const WILDS = ['suburb', 'suburb', 'country', 'country', 'forest', 'forest', 'kingdom', 'dino', 'fair',
  'snow', 'canyon', 'harbour', 'sea', 'desert', 'downtown', 'mansions', 'country'];

// More cities right out to the edges, one to every TOWNS square, so it is never countryside for long.
export const TOWNS = 2200;
export function townNear(x, z) {
  const i = Math.round(x / TOWNS), j = Math.round(z / TOWNS);
  if ((!i && !j) || Math.max(Math.abs(i), Math.abs(j)) > 2) return null;   // the start has CITY
  return { x: i * TOWNS + (hash(i + 7, j) - 0.5) * 360, z: j * TOWNS + (hash(j, i + 13) - 0.5) * 360 };
}

// Snowy peaks and a volcano at the far edge (world/Mountains.js): no streets or buildings there.
export const MOUNTAINS = { x: 1100, z: -5400, r: 1000 };
export const inMountains = (x, z) => Math.hypot(x - MOUNTAINS.x, z - MOUNTAINS.z) < MOUNTAINS.r;

// A district with a rule of its own at (x, z), or null where it is open wilds.
function fixedAt(x, z) {
  if (inMountains(x, z)) return 'mountain';
  if (inAdelaide(x, z)) return 'adelaide';   // the same every time (world/AdelaideMap.js)
  if (landmarkAt(x, z)) return 'landmark';
  if (x > RIVER.x0 && x < RIVER.x1) return 'river';
  if (Math.abs(x - FREEWAY.x) < 60 && z > FREEWAY.z0 && z < FREEWAY.z1) return 'freeway';
  if ([AIRPORT, AIRPORT2].some((a) => Math.abs(z - a.z) < 215 && Math.abs(x - a.x) < 545)) return 'airport';
  if (x > PARAFIELD.x0 && x < PARAFIELD.x1 && z > PARAFIELD.z0 && z < PARAFIELD.z1) return 'parafield';
  const site = sites.get(`${Math.round(x / SITE)},${Math.round(z / SITE)}`);
  if (site) return site;
  if (inNeon(x, z)) return 'neon';
  if (inLake(x, z)) return 'lake';
  const theme = themeAt(x, z);
  if (theme) return theme.id;
  if (offshore(x, z)) return 'sea';
  if (within(MANSIONS, x, z)) return 'mansions';
  if (within(DANGER, x, z)) return 'danger';
  const city = Math.hypot(x - CITY.x, z - CITY.z);
  if (city < 450) return 'downtown';
  if (city < 800) return 'midtown';
  // Leafy quarters of big houses among the suburbs.
  if (city < 1400) return hash(Math.floor(x / 360) + 5, Math.floor(z / 360) - 2) < 0.2 ? 'mansions' : 'suburb';
  if (Math.hypot(x - DESERT.x, z - DESERT.z) < 2100) return 'desert';
  const town = townNear(x, z);
  if (town) {
    const d = Math.hypot(x - town.x, z - town.z);
    if (d < 300) return 'downtown';
    if (d < 560) return 'midtown';
    if (d < 900) return 'suburb';
  }
  return null;
}
const wildAt = (i, j) => WILDS[Math.floor(hash(i + 41, j - 17) * WILDS.length)];
// A lake is only dug where nothing else cuts into its square, so it is never left as a sliver of water.
const lakes = new Map();
function wholeLake(i, j) {
  const key = `${i},${j}`;
  if (!lakes.has(key)) {
    let whole = true;
    for (let u = 0; u < 10 && whole; u++) for (let v = 0; v < 10 && whole; v++) whole = !fixedAt(i * 600 + 30 + u * 60, j * 600 + 30 + v * 60);
    lakes.set(key, whole);
  }
  return lakes.get(key);
}
export function districtAt(x, z) {
  const fixed = fixedAt(x, z);
  if (fixed) return fixed;
  const i = Math.floor(x / 600), j = Math.floor(z / 600), wild = wildAt(i, j);
  return wild === 'sea' && !wholeLake(i, j) ? 'forest' : wild;
}

// Where one of these meets anything else a street runs along the join, so no street ever just stops
// at an airfield, a desert, a mountain or a shore. The river and freeway have their own crossings.
const SHUT = new Set(['airport', 'parafield', 'mountain', 'landmark', 'desert', 'adelaide', 'sea', 'lake']);
const joins = (a, b) => a !== b && (SHUT.has(a) || SHUT.has(b)) && ![a, b].some((t) => t === 'river' || t === 'freeway');

// Does the block centred at (x, z) draw its lower and left roads? Lakes have a few bridges, deserts few roads.
export function roadsAt(x, z) {
  const type = districtAt(x, z), [low, left] = ownRoads(type, x, z);
  return [low || joins(type, districtAt(x, z - 60)), left || joins(type, districtAt(x - 60, z))];
}
function ownRoads(type, x, z) {
  if (type === 'adelaide') return adelaideRoads(x, z);
  // A road all round each famous place, none across it.
  if (type === 'landmark') return [LANDMARKS.some((l) => z === l.z - 90 && Math.abs(x - l.x) < 120), LANDMARKS.some((l) => x === l.x - 90 && Math.abs(z - l.z) < 120)];
  if (['airport', 'parafield', 'mountain', 'lake'].includes(type)) return [false, false];
  const g = type === 'sea' && glenelg(x);
  if (g && Math.abs(z - g.z) < THEME_HALF * 2) return [z - 30 === g.z && x < g.x + THEME_HALF + 240, false];
  const highway = (v) => (((v - 30) % 240) + 240) % 240 === 0;
  if (type === 'sea') return offshore(x, z) ? [false, false] : [highway(z), highway(x)];
  // Every road that meets the river crosses it; the riverside road runs along the west bank.
  if (type === 'river') return [!inMountains(x - 60, z) && !inMountains(x + 60, z), x - 30 === RIVER.x0];
  // The freeway runs along its middle, crossed by the same streets that cross the bridges. The other
  // streets from the river side end on a service road beside it.
  if (type === 'freeway') return [onBridge(z - 30), x - 30 === FREEWAY.x || x - 30 === FREEWAY.x - 60];
  if (type === 'venice') {   // every other street is a canal
    const t = THEMES.find((v) => v.id === 'venice'), dry = (d) => !(d % 120 === 0 && Math.abs(d) <= 240);
    return [dry(z - 30 - t.z), dry(x - 30 - t.x)];
  }
  if (type !== 'desert') return [true, true];
  return [highway(z), highway(x)];
}
