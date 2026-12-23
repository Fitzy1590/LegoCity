// DRAW A ROAD: the child scribbles a loop with a finger and it becomes a kart track.
// drawRoad(box, onDone) fills a kart picker sheet with the pad; onDone(shape) gets the control
// points in the same form as the built-in circuits: start at [0, 0], heading +z.

const SIZE = 600;       // drawing units across the pad
const POINTS = 28;      // control points kept from the scribble
const LONGEST = 320;    // the road's widest side, in track units
const SHORTEST = 250;   // drawn length (pad units) that counts as a road

const CSS = `
#draw-road { width: min(92vw, 62vh, 560px); aspect-ratio: 1; flex: none; border-radius: 22px; background: #3f9b3f; touch-action: none; cursor: crosshair; }
#draw-row { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; }
#draw-row button { min-width: 120px; min-height: 64px; padding: 0 18px; background: #0055BF; }
#draw-row button.go { background: #287F46; font-size: 26px; }
#draw-row button.go:disabled { opacity: .35; }
#draw-row button.back { background: #4A4F57; }
@media (orientation: landscape) and (max-height: 520px) {
  #kart-pick:has(#draw-road) { flex-direction: row; justify-content: center; }
  #kart-pick:has(#draw-road) > * { margin: 0; }
  #kart-pick:has(#draw-road) h2 { display: none; }
  #draw-road { width: min(92vh, 66vw); }
  #draw-row { flex-direction: column; }
}
`;

const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const length = (p) => p.reduce((sum, q, i) => sum + (i ? gap(q, p[i - 1]) : 0), 0);

// n points evenly spaced round the closed line.
function even(line, n) {
  const loop = [...line, line[0]], total = length(loop), out = [];
  let i = 0, done = 0;
  for (let k = 0; k < n; k++) {
    const want = (k / n) * total;
    while (i < loop.length - 2 && done + gap(loop[i], loop[i + 1]) < want) { done += gap(loop[i], loop[i + 1]); i++; }
    const t = (want - done) / (gap(loop[i], loop[i + 1]) || 1);
    out.push([0, 1].map((c) => loop[i][c] + (loop[i + 1][c] - loop[i][c]) * t));
  }
  return out;
}

// Turn a scribble into a smooth circuit that starts at [0, 0] heading +z.
export function toShape(line) {
  let p = even(line, POINTS * 4);
  // Iron out wobbles and sharp corners.
  for (let pass = 0; pass < 8; pass++) {
    p = p.map((q, i) => [0, 1].map((c) => (p[(i + p.length - 1) % p.length][c] + 2 * q[c] + p[(i + 1) % p.length][c]) / 4));
  }
  p = even(p, POINTS);
  // Seen from above, the race looks the way it was drawn: up the pad is +z, right is -x.
  p = p.map(([x, y]) => [-x, -y]);
  const span = Math.max(...[0, 1].map((c) => Math.max(...p.map((q) => q[c])) - Math.min(...p.map((q) => q[c]))));
  const ahead = [p[1][0] - p[POINTS - 1][0], p[1][1] - p[POINTS - 1][1]];
  const turn = Math.atan2(ahead[0], ahead[1]), cos = Math.cos(turn), sin = Math.sin(turn), k = LONGEST / span;
  const [ox, oz] = p[0];
  return p.map(([x, z]) => [((x - ox) * cos - (z - oz) * sin) * k, ((x - ox) * sin + (z - oz) * cos) * k]);
}

// A wobbly ring, for "draw one for me".
function surprise() {
  const bumps = 2 + Math.floor(Math.random() * 3), phase = Math.random() * 6;
  return Array.from({ length: 90 }, (_, i) => {
    const a = (i / 90) * Math.PI * 2, r = 190 + 55 * Math.sin(a * bumps + phase);
    return [SIZE / 2 + Math.cos(a) * r, SIZE / 2 + Math.sin(a) * r];
  });
}

export function drawRoad(box, onDone, onBack) {
  if (!document.getElementById('draw-style')) {
    document.head.append(Object.assign(document.createElement('style'), { id: 'draw-style', textContent: CSS }));
  }
  const canvas = Object.assign(document.createElement('canvas'), { id: 'draw-road', width: SIZE, height: SIZE });
  const row = Object.assign(document.createElement('div'), { id: 'draw-row' });
  box.append(canvas, row);
  const g = canvas.getContext('2d');
  let line = [], finger = null;

  const button = (text, name, pick) => {
    const b = Object.assign(document.createElement('button'), { textContent: text, className: name });
    b.addEventListener('click', pick);
    row.append(b);
    return b;
  };
  const go = button('GO!', 'go', () => onDone(toShape(line)));
  button('DRAW ONE FOR ME', 'any', () => { line = surprise(); paint(); });
  button('BACK', 'back', onBack).dataset.close = '';

  function stroke(points, closed, width, colour, dash = []) {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    if (closed) g.closePath();
    Object.assign(g, { lineWidth: width, strokeStyle: colour, lineCap: 'round', lineJoin: 'round' });
    g.setLineDash(dash);
    g.stroke();
  }
  function paint() {
    g.clearRect(0, 0, SIZE, SIZE);
    const ready = finger === null && length(line) >= SHORTEST;
    go.disabled = !ready;
    if (!line.length) {   // a ghost loop shows what to do
      stroke(even([[140, 200], [300, 130], [470, 210], [450, 420], [280, 470], [130, 390]], 60), true, 10, 'rgba(255,255,255,.45)', [18, 22]);
      return;
    }
    stroke(line, ready, 54, '#f4f4f4');
    stroke(line, ready, 42, '#666c74');
    stroke(line, ready, 4, '#f4f4f4', [14, 18]);
    g.fillStyle = '#F2CD37';
    g.beginPath();
    g.arc(line[0][0], line[0][1], 20, 0, Math.PI * 2);
    g.fill();
  }

  const spot = (e) => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) * (SIZE / r.width), (e.clientY - r.top) * (SIZE / r.height)]
      .map((v) => Math.min(SIZE - 30, Math.max(30, v)));
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (finger !== null) return;
    finger = e.pointerId;
    canvas.setPointerCapture(finger);
    line = [spot(e)];
    paint();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== finger) return;
    const p = spot(e);
    if (gap(p, line[line.length - 1]) < 8) return;
    line.push(p);
    paint();
  });
  const lift = (e) => {
    if (e.pointerId !== finger) return;
    finger = null;
    if (length(line) < SHORTEST) line = [];   // a tap or a dot: try again
    paint();
  };
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);
  paint();
}
