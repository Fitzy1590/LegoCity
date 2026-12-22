// Dynamic resolution scaling: picks the size the 3D picture is rendered at from real frame times.
// Smoothness wins: it steps down quickly when frames are slow and creeps back up when they are not.
const MIN = 0.75;          // render pixels per CSS pixel, the softest it may go
const START = 1.5;
const WINDOW_MS = 500;

export function createAdaptive(dpr, onChange) {
  const max = Math.max(MIN, Math.min(dpr, 2.25));   // the sharpest it renders
  const full = Math.min(dpr, 3);                    // the screen size it is scaled up to
  const lean = Math.min(dpr, 1.5);                  // last resort on a phone that cannot keep up
  const api = { scale: Math.min(dpr, START), output: full, shadowEvery: 2, farView: true, frame };
  let last = 0, total = 0, count = 0, slow = 0, calm = 0, patience = 4, raised = false;

  function frame(now) {
    const ms = now - last;
    last = now;
    if (ms > 250) return;          // loading or a hidden tab says nothing about the phone
    total += ms;
    count++;
    if (ms > 25) slow++;
    if (total < WINDOW_MS) return;
    const average = total / count, share = slow / count;
    total = count = slow = 0;
    if (average > 19 || share > 0.15) {
      calm = 0;
      if (raised) patience = Math.min(patience * 2, 60);   // that step up was too much: wait longer
      raised = false;
      if (api.scale > MIN) api.scale = Math.max(MIN, api.scale * (average > 30 ? 0.75 : 0.87));
      else if (api.shadowEvery < 4) api.shadowEvery = 4;
      else if (api.output > lean) api.output = lean;
      else if (api.farView) api.farView = false;
      else return;
      onChange();
    } else if (average < 17.8 && share < 0.05 && ++calm >= patience) {
      calm = 0;
      raised = true;
      if (!api.farView) api.farView = true;
      else if (api.output < full) api.output = full;
      else if (api.shadowEvery > 2) api.shadowEvery = 2;
      else if (api.scale < max) api.scale = Math.min(max, api.scale * 1.08);
      else return;
      onChange();
    }
  }
  return api;
}
