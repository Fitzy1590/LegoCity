import { AIRPORT, AIRPORT2, DESERT, FREEWAY, LANDMARKS, RIVER, MOUNTAINS, CITY, MANSIONS, DANGER, NEON, THEMES, THEME_HALF } from './Layout.js';
import { ADELAIDE } from './AdelaideMap.js';
import { SITES } from './Sites.js';

// The map in the menu: each area in its own colour, with the same picture as its button and its
// name. It shows the part of the world where the places are; the few further off sit on the edge,
// pointing the way. Tap a picture to go there, or anywhere else to be put on the nearest road.
const VIEW = 5600;   // half size of what is drawn, in world units
const LAND = '#3f9b3f';

export function createMap(canvas, car, travel) {
  canvas.width = canvas.height = 720;
  canvas.tabIndex = 0;   // so a controller or the keyboard can land on it
  const g = canvas.getContext('2d'), W = canvas.width;
  // North (+z is the way the car first faces) is drawn at the top, so left stays left.
  const px = (x) => ((VIEW - x) / (2 * VIEW)) * W, pz = (z) => ((VIEW - z) / (2 * VIEW)) * W, size = (v) => (v / (2 * VIEW)) * W;
  const circle = (x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); };
  const rect = (x0, z0, x1, z1, fill) => { g.fillStyle = fill; g.fillRect(px(x1), pz(z1), size(x1 - x0), size(z1 - z0)); };

  const icons = new Map();
  // The picture on the place's own button, in white.
  function icon(place) {
    if (icons.has(place)) return icons.get(place);
    const svg = document.querySelector(`#places [data-place="${place.replace('2', '')}"] svg`)?.cloneNode(true);
    let img = null;
    if (svg) {
      svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      svg.setAttribute('stroke', '#fff');
      img = new Image();
      img.onload = () => draw();
      img.src = `data:image/svg+xml,${encodeURIComponent(svg.outerHTML)}`;
    }
    icons.set(place, img);
    return img;
  }

  const zoo = SITES.find((s) => s.kind === 'zoo');
  const landmark = { colosseum: 'COLOSSEUM', liberty: 'LIBERTY', eiffel: 'EIFFEL', opera: 'OPERA', bigben: 'BIG BEN', castle: 'CASTLE', coaster: 'COASTER', pyramids: 'PYRAMIDS', uluru: 'ULURU' };
  // [button, name, x, z, colour]
  const places = () => [
    ['neon', 'TOKYO', (NEON.x0 + NEON.x1) / 2, 0, '#d6249f'],
    ...THEMES.map((t) => [t.id, t.name, t.x, t.z, t.colour]),
    ['mansions', 'MANSIONS', MANSIONS.x, MANSIONS.z, '#4d7c0f'],
    ['danger', 'DANGER ZONE ARENA', DANGER.x, DANGER.z, '#b91c1c'],
    ['home', 'START', 0, 0, '#287f46'],
    ['city', 'LEGO CITY', CITY.x, CITY.z, '#475569'],
    ['airport', 'AIRPORT', AIRPORT.x, AIRPORT.z, '#0e7490'],
    ['airport2', 'AIRPORT', AIRPORT2.x, AIRPORT2.z, '#0e7490'],
    ...(zoo ? [['zoo', 'ZOO', zoo.x, zoo.z, '#047857']] : []),
    ...LANDMARKS.map((l) => [l.kind, landmark[l.kind], l.x, l.z, '#7e22ce']),
    ['desert', 'DESERT', DESERT.x, DESERT.z, '#a16207'],
    ['river', 'RIVER', (RIVER.x0 + RIVER.x1) / 2, -2400, '#1d4ed8'],
    ['freeway', 'FREEWAY', FREEWAY.x, -2900, '#1f2937'],
    ['adelaide', 'ADELAIDE', ADELAIDE.x, ADELAIDE.z - 300, '#b91c1c'],
    ['mountains', 'MOUNTAINS', MOUNTAINS.x, MOUNTAINS.z + MOUNTAINS.r - 20, '#64748b'],
  ];

  let shown = [];
  const labels = [];
  function label(text, x, y, big = false, of = null) {
    g.font = `900 ${big ? 30 : 20}px system-ui, sans-serif`;
    const w = g.measureText(text).width + 8, h = big ? 34 : 23;
    x = Math.max(w / 2, Math.min(W - w / 2, x));
    const box = [x - w / 2, y - h / 2, w, h];
    if (box[1] < 0 || y + h / 2 > W) return false;
    if (labels.some(([u, v, a, b]) => box[0] < u + a && box[0] + w > u && box[1] < v + b && box[1] + h > v)) return false;
    box.name = text;
    box.of = of;
    labels.push(box);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 6;
    g.lineJoin = 'round';
    g.strokeStyle = '#0f172a';
    g.strokeText(text, x, y);
    g.fillStyle = '#fff';
    g.fillText(text, x, y);
    return true;
  }

  // The place a controller or the arrow keys are on, ringed in yellow while the map has focus.
  let cursor = null;
  const same = (a, b) => a && a.name === b.name && a.x === b.x && a.z === b.z;
  function draw() {
    labels.length = 0;
    g.fillStyle = LAND;
    g.fillRect(0, 0, W, W);
    // The areas, each a plain patch of its own colour.
    circle(px(DESERT.x), pz(DESERT.z), size(2100), '#d9b56c');
    circle(px(CITY.x), pz(CITY.z), size(1400), '#c9c2b0');
    circle(px(CITY.x), pz(CITY.z), size(800), '#94a3b8');
    rect((RIVER.x0 + RIVER.x1) / 2 - 90, -VIEW, (RIVER.x0 + RIVER.x1) / 2 + 90, VIEW, '#0f7fd6');
    rect(FREEWAY.x - 40, -VIEW, FREEWAY.x + 40, FREEWAY.z1, '#2b2f36');
    THEMES.forEach((t) => rect(t.x - THEME_HALF, t.z - THEME_HALF, t.x + THEME_HALF, t.z + THEME_HALF, t.colour));
    rect(NEON.x0, NEON.z0, NEON.x1, NEON.z1, '#ff2bd6');
    [MANSIONS, DANGER].forEach((a, i) => rect(a.x - 90, a.z - 240, a.x + 90, a.z + 240, i ? '#ef4444' : '#bef264'));
    [AIRPORT, AIRPORT2].forEach((a) => rect(a.x - 545, a.z - 215, a.x + 545, a.z + 215, '#334155'));

    // A round badge for each place, moved apart where two would cover each other.
    const R = 21, edge = R + 4;
    shown = [];
    let keep = null;   // the room for TOKYO, which no other picture may take
    for (const [place, name, x, z, colour] of places()) {
      let u = px(x), v = pz(z);
      const off = u < edge || u > W - edge || v < edge || v > W - edge;
      u = Math.max(edge, Math.min(W - edge, u));
      v = Math.max(edge, Math.min(W - edge, v));
      for (let k = 0; k < 40; k++) {
        const hit = [...shown, ...(keep || [])].find((s) => Math.hypot(s.u - u, s.v - v) < R * 2 + 4);
        if (!hit) break;
        const away = Math.atan2(v - hit.v, u - hit.u) || k;
        u = Math.max(edge, Math.min(W - edge, hit.u + Math.cos(away + k * 0.3) * (R * 2 + 6)));
        v = Math.max(edge, Math.min(W - edge, hit.v + Math.sin(away + k * 0.3) * (R * 2 + 6)));
      }
      shown.push({ place, name, u, v, colour, off, x: px(x), z: pz(z) });
      if (place === 'neon') keep = [-30, 30].map((du) => ({ u: u + du, v: v + 44 }));
    }
    for (const s of shown) {
      if (s.off) {   // an arrow out past the edge, towards the real place
        const a = Math.atan2(s.z - s.v, s.x - s.u);
        g.beginPath();
        [[R + 14, 0], [R + 1, 0.5], [R + 1, -0.5]].forEach(([r, turn], i) => g[i ? 'lineTo' : 'moveTo'](s.u + Math.cos(a + turn) * r, s.v + Math.sin(a + turn) * r));
        g.fillStyle = '#fff';
        g.fill();
      }
      circle(s.u, s.v, R + 3, '#fff');
      circle(s.u, s.v, R, s.colour);
      const img = icon(s.place);
      if (img?.complete) g.drawImage(img, s.u - 16, s.v - 16, 32, 32);
    }
    // Names go under their picture, or above or beside it: TOKYO's and LEGO CITY's first and big,
    // then the themed towns, then the rest. A name is never put nearer another picture than its own.
    shown.forEach((s) => labels.push([s.u - R, s.v - R, R * 2, R * 2]));
<<<<<<< HEAD
    const rank = (s) => (s.place === 'neon' ? 0 : s.place === 'city' ? 1 : THEMES.some((t) => t.id === s.place) ? 2 : 3);
    [...shown].sort((a, b) => rank(a) - rank(b)).forEach((s) => {
      const big = rank(s) < 2, tall = big ? 34 : 23;
      g.font = `900 ${big ? 30 : 20}px system-ui, sans-serif`;
      const wide = g.measureText(s.name).width + 8;
      const gap = (o, u, v) => Math.hypot(Math.max(0, Math.abs(o.u - u) - wide / 2), Math.max(0, Math.abs(o.v - v) - tall / 2));
      // The places that matter most are named even where the only room is nearer another picture.
      (rank(s) < 3 ? [true, false] : [true]).some((strict) => [1, 8, 16, 30, 46].some((far) => (strict ? far < 20 : true) && [[0, 1], [0, -1], [1, 0], [-1, 0], [0.6, 1], [-0.6, 1], [0.6, -1], [-0.6, -1]].some(([i, j]) => {
        const u = Math.max(wide / 2, Math.min(W - wide / 2, s.u + (j ? i * wide / 2 : i * (R + far + wide / 2))));
        const v = s.v + j * (R + far + tall / 2);
        if (strict && shown.some((o) => o !== s && gap(o, u, v) < gap(s, u, v) - 2)) return false;
        return (strict || !shown.some((o) => o !== s && gap(o, u, v) < 1)) && label(s.name, u, v, big, s);
      })));
    });
=======
    const city = shown.find((s) => s.place === 'city');
    [-48, 50, -84, 86, 122, -120, 158, -156].some((dy) => [0, -80, 80].some((dx) => label('LEGO CITY', city.u + dx, city.v + dy, true)));
    shown.filter((s) => s !== city).forEach((s) => [[0, R + 13], [0, -R - 13], [R + 62, 0], [-R - 62, 0]].some(([dx, dy]) => label(s.name, s.u + dx, s.v + dy)));
    towns.forEach((t) => label(t.name, px(t.x), pz(t.z)));

    const ringed = document.activeElement === canvas && shown.find((s) => same(cursor, s));
    if (ringed) {
      g.beginPath();
      g.arc(ringed.u, ringed.v, R + 10, 0, Math.PI * 2);
      g.lineWidth = 8;
      g.strokeStyle = '#ffe600';
      g.stroke();
      labels.length = 0;
      label(ringed.name, ringed.u, ringed.v + (ringed.v < W - 80 ? R + 30 : -R - 30), true);
    }

>>>>>>> origin/main
    // You are here.
    const u = Math.max(14, Math.min(W - 14, px(car.state.x))), v = Math.max(14, Math.min(W - 14, pz(car.state.z)));
    circle(u, v, 15, '#fff');
    circle(u, v, 11, '#e0201a');
  }

  const world = (p) => VIEW - (p / W) * 2 * VIEW;
  const go = (u, v, place) => travel(world(u), world(v), place);
  // Start on the place nearest to where you are.
  canvas.addEventListener('focus', () => {
    const u = px(car.state.x), v = pz(car.state.z), far = (s) => Math.hypot(s.u - u, s.v - v);
    if (!shown.some((s) => same(cursor, s))) cursor = [...shown].sort((a, b) => far(a) - far(b))[0];
    draw();
  });
  canvas.addEventListener('blur', () => draw());
  // Step to the next place that way. False at the map's edge, so the focus can move off it.
  canvas.padMove = (way) => {
    const at = shown.find((s) => same(cursor, s));
    if (!at) return false;
    const flat = way === 'left' || way === 'right', sign = way === 'left' || way === 'up' ? -1 : 1;
    let best = null, score = Infinity;
    for (const s of shown) {
      const along = (flat ? s.u - at.u : s.v - at.v) * sign, across = Math.abs(flat ? s.v - at.v : s.u - at.u);
      if (along > 4 && along + across * 2 < score) { best = s; score = along + across * 2; }
    }
    if (!best) return false;
    cursor = best;
    draw();
    return true;
  };
  canvas.padPick = () => {
    const at = shown.find((s) => same(cursor, s));
    if (at) go(at.x, at.z, at.place);
  };

  canvas.addEventListener('click', (e) => {
    const box = canvas.getBoundingClientRect();
    const u = ((e.clientX - box.left) / box.width) * W, v = ((e.clientY - box.top) / box.height) * W;
<<<<<<< HEAD
    const closest = (reach) => shown.filter((s) => Math.hypot(s.u - u, s.v - v) < reach).sort((a, b) => Math.hypot(a.u - u, a.v - v) - Math.hypot(b.u - u, b.v - v))[0];
    const named = labels.find((l) => l.of && u > l[0] && u < l[0] + l[2] && v > l[1] && v < l[1] + l[3]);
    const near = closest(25) || named?.of || closest(40);
    const at = (p) => VIEW - (p / W) * 2 * VIEW;
    travel(at(u), at(v), near?.place);
=======
    const near = shown.filter((s) => Math.hypot(s.u - u, s.v - v) < 40).sort((a, b) => Math.hypot(a.u - u, a.v - v) - Math.hypot(b.u - u, b.v - v))[0];
    go(u, v, near?.place);
>>>>>>> origin/main
  });
  return { draw };
}
