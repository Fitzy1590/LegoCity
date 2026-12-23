// The one slow-motion control. Anything that wants bullet time asks here.
export const slowMo = {
  SCALE: 0.35,
  until: 0,
  // ms of slow motion from now. quiet: skip if there was slow motion in the last `quiet` ms.
  start(ms = 2500, quiet = 0) {
    const now = performance.now();
    if (!quiet || now > this.until + quiet) this.until = now + ms;
  },
  // Slow motion when things get destroyed: off unless switched on in the menu.
  wrecks: localStorage.getItem('legocity.slowmo') === 'on',
  wreck(ms, quiet) { if (this.wrecks) this.start(ms, quiet); },
  stop() { this.until = 0; },
  scale(now) { return now < this.until ? this.SCALE : 1; },
};
