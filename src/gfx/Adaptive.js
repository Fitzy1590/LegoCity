import { ULTRA, ultraScale } from './Ultra.js';

// Dynamic resolution scaling: picks the size the 3D picture is rendered at from real frame times.
// Smoothness wins: it steps down quickly when frames are slow and creeps back up when they are not.
const MIN = 0.75;          // render pixels per CSS pixel, the softest it may go
const START = 1.6;
const CRISP = 1.2;         // shadows give way before the picture goes softer than this
// Phones and tablets are limited by how many pixels they fill, and a tablet has three times a phone's, so
// they also get a budget in pixels: rendered at most, rendered at first, and scaled up to at most.
const MOST = 2.4e6, FIRST = 1.6e6, SHOWN = 2.8e6;
const SETTLE_MS = 4000;    // loading is always jerky and says nothing about the phone
const KEY = 'legocity.scale';   // what this phone managed last time
const WINDOW_MS = 500;

export function createAdaptive(dpr, onChange, tier) {
  if (ULTRA) {   // fixed: see Ultra.js
    const scale = () => ultraScale(window.devicePixelRatio || dpr);
    return { get scale() { return scale(); }, get output() { return scale(); }, get max() { return scale(); },
      shadowEvery: 1, farView: true, fsr: false, msaa: true, rich: false, frame() {} };
  }
  // The sharpest it renders. A phone stops at 1.7 and lets FSR make up the rest: at 2 it could not hold
  // 60 in a busy street, and the drop back showed.
  const area = tier === 'HIGH' || typeof screen === 'undefined' ? 0 : screen.width * screen.height;   // CSS pixels
  const fit = (pixels) => (area ? Math.sqrt(pixels / area) : Infinity);
  const max = Math.max(MIN, Math.min(dpr, tier === 'MEDIUM' ? 1.7 : 2, fit(MOST)));
  const crisp = Math.min(CRISP, fit(FIRST), max);
  const full = Math.max(1, Math.min(dpr, 3, fit(SHOWN)));   // the screen size it is scaled up to
  const lean = Math.min(dpr, 1.5);                  // last resort on a phone that cannot keep up
  let saved = 0;
  try { saved = Number(localStorage.getItem(KEY)) || 0; } catch { /* private mode, or no storage */ }
  const wantFsr = typeof location === 'undefined' || !/[?&]fsr=0/.test(location.search);
  // Starting at CRISP or better: one bad session must not stay blurry.
  const api = { scale: Math.max(MIN, Math.min(max, tier === 'LOW' ? 0.85 : Math.max(crisp, saved || Math.min(START, fit(FIRST))))), output: full, shadowEvery: 2, farView: true, fsr: wantFsr, msaa: true, rich: false, max, frame };
  const changed = () => {
    try { localStorage.setItem(KEY, api.scale.toFixed(2)); } catch { /* not remembered */ }
    onChange();
  };
  let last = 0, before = 0, first = 0, total = 0, count = 0, slow = 0, calm = 0, patience = 4, bad = 0, raised = 0;   // raised: windows left in which a slow one blames the last step up

  function frame(now) {
    const ms = now - last;
    last = now;
    first ||= now;
    const hitch = ms > 100 && before < 50;   // one stall among smooth frames: smaller pictures would not help
    before = ms;
    if (now - first < SETTLE_MS || ms > 250 || hitch) return;
    total += ms;
    count++;
    if (ms > 24) slow++;           // a missed refresh (25 ms or more); 20-23 ms is only timing jitter
    if (total < WINDOW_MS) return;
    const average = total / count, share = slow / count;
    total = count = slow = 0;
    const blame = raised;
    raised = Math.max(0, raised - 1);
    if (average > 17.5 || share > 0.1) {
      calm = 0;
      if (++bad < 2 && average <= 30) { raised = blame; return; }   // one rough half second says little
      bad = 0;
      if (blame) patience = Math.min(patience * 2, 16);   // that step up was too much: wait longer
      raised = 0;
      const step = average > 30 ? 0.75 : 0.87;
      if (api.scale > crisp) api.scale = Math.max(crisp, api.scale * step);
      else if (api.rich) api.rich = false;   // for good this session: coming and going would show
      else if (api.shadowEvery < 4) api.shadowEvery = 4;
      else if (api.fsr) api.fsr = false;   // its two passes cost some frame time themselves
      else if (api.msaa) api.msaa = false;   // for good this session: switching it stalls for a moment
      else if (api.scale > MIN) api.scale = Math.max(MIN, api.scale * step);
      else if (api.output > lean) api.output = lean;
      else if (api.farView) api.farView = false;
      else return;
      changed();
      return;
    }
    bad = 0;
    if (blame === 1) patience = Math.max(4, patience >> 1);   // the last step up held
    if (average < 17.2 && share < 0.05 && ++calm >= patience) {
      calm = 0;
      raised = 8;
      if (!api.farView) api.farView = true;
      else if (api.scale < crisp) api.scale = Math.min(crisp, api.scale * 1.15);   // sharpness first
      else if (api.output < full) api.output = full;
      else if (wantFsr && !api.fsr) api.fsr = true;
      else if (api.shadowEvery > 2) api.shadowEvery = 2;
      else if (api.scale < max) api.scale = Math.min(max, api.scale * 1.08);
      else return;
      changed();
    }
  }
  return api;
}
