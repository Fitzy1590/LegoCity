import { AIRPORT, AIRPORT2, FREEWAY, LANDMARKS, RIVER, MOUNTAINS, CITY, EDGE, TOWNS, districtAt, townNear } from './Layout.js';
import { ADELAIDE, OVAL, adelaideBlock, toWorld } from './AdelaideMap.js';
import { SITES } from './Sites.js';
import { VOLCANO } from './Mountains.js';

// The whole map, in the menu: every city, the sea, the desert and where you are. Tap to go there.
const COLOURS = { mountain: '#7d848c', sea: '#0f7fd6', harbour: '#5f86a8', desert: '#d9b56c', canyon: '#c0683a', snow: '#eef4fa', forest: '#256b2e',
  dino: '#2f7d32', kingdom: '#4a9e45', country: '#8ab34a', suburb: '#c9c2b0', midtown: '#8d9298', downtown: '#4a4f57',
  fair: '#8a5fc0', airport: '#26282e', mansions: '#b5e08c', neon: '#ff2bd6', shipyard: '#d9772e' };

export function createMap(canvas, car, travel) {
  const g = canvas.getContext('2d'), W = canvas.width, step = 3;
  const world = (px) => (px / W) * 2 * EDGE - EDGE, pixel = (v) => ((v + EDGE) / (2 * EDGE)) * W;
  let land = null;
  const dot = (x, z, r, fill) => {
    g.beginPath();
    g.arc(pixel(x), pixel(z), r, 0, Math.PI * 2);
    g.fillStyle = fill;
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = '#fff';
    g.stroke();
  };
  // North (+z is the way the car first faces) is drawn at the top, so left stays left.
  function draw() {
    if (!land) {
      for (let px = 0; px < W; px += step) {
        for (let py = 0; py < W; py += step) {
          g.fillStyle = COLOURS[districtAt(-world(px + step / 2), -world(py + step / 2))] || '#3f9b3f';
          g.fillRect(px, py, step, step);
        }
      }
      // Too thin for the pixels above, so drawn over them: the river and the freeway.
      const strip = (x, z0, z1, wide, fill) => { g.fillStyle = fill; g.fillRect(pixel(-x) - wide / 2, pixel(-z1), wide, pixel(-z0) - pixel(-z1)); };
      strip((RIVER.x0 + RIVER.x1) / 2, MOUNTAINS.z + MOUNTAINS.r, EDGE, 7, COLOURS.sea);
      strip((RIVER.x0 + RIVER.x1) / 2, -EDGE, MOUNTAINS.z - MOUNTAINS.r, 7, COLOURS.sea);
      strip(FREEWAY.x, FREEWAY.z0, FREEWAY.z1, 5, '#2b2f36');
      // Adelaide, in finer pixels so the river and the parklands show.
      for (let e = ADELAIDE.west; e < ADELAIDE.east; e += 60) {
        for (let n = ADELAIDE.south; n < ADELAIDE.north; n += 60) {
          const [x, z] = toWorld(e + 30, n + 30), what = adelaideBlock(x, z);
          g.fillStyle = { water: COLOURS.sea, park: '#3f9b3f', green: '#3f9b3f', oval: '#10b981' }[what] || '#c9c2b0';
          g.fillRect(pixel(-x) - 0.8, pixel(-z) - 0.8, 1.7, 1.7);
        }
      }
      land = g.getImageData(0, 0, W, W);
    }
    g.putImageData(land, 0, 0);
    const mark = (x, z, r, fill) => dot(-x, -z, r, fill);
    for (let i = -4; i <= 4; i++) {
      for (let j = -4; j <= 4; j++) {
        const town = townNear(i * TOWNS, j * TOWNS);
        if (town && districtAt(town.x, town.z) === 'downtown') mark(town.x, town.z, 6, '#f59e0b');
      }
    }
    mark(CITY.x, CITY.z, 8, '#f59e0b');
    LANDMARKS.forEach((l) => mark(l.x, l.z, 7, '#a855f7'));
    mark(...toWorld(OVAL.e, OVAL.n), 8, '#10b981');
    mark(MOUNTAINS.x - 300, MOUNTAINS.z - 150, 9, '#ffffff');   // the snowy peak
    mark(VOLCANO.x, VOLCANO.z, 9, '#ff6a00');
    [AIRPORT, AIRPORT2].forEach((a) => mark(a.x, a.z, 7, '#00b8d4'));
    SITES.filter((s) => s.kind === 'zoo').forEach((s) => mark(s.x, s.z, 7, '#10b981'));
    mark(car.state.x, car.state.z, 10, '#e0201a');
  }
  canvas.addEventListener('click', (e) => {
    const box = canvas.getBoundingClientRect();
    const at = (v) => -world(Math.max(8, Math.min(W - 8, (v / box.width) * W)));
    travel(at(e.clientX - box.left), at(e.clientY - box.top));
  });
  return { draw };
}
