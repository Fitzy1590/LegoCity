// Speed readout, only when the address ends in ?fps. Normal play builds nothing and costs nothing.
// Tapping it exports a text report. It holds no personal data or saved settings.
export function createDiag(renderer, target, adaptive, tier) {
  if (!new URLSearchParams(location.search).has('fps')) return null;
  renderer.info.autoReset = false;
  const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
  const log = [], errors = [];
  const failed = (text) => { errors.push(`${new Date().toISOString()} ${text}`); if (errors.length > 100) errors.shift(); };
  addEventListener('error', (e) => failed(e.message));
  addEventListener('unhandledrejection', (e) => failed(e.reason?.message || e.reason));

  // For freezes: what was last tapped, and whether the page's own code or the graphics held it up.
  let tapped = 'nothing';
  const note = (text) => { log.push(`${new Date().toISOString()} ${text}`); if (log.length > 300) log.shift(); };
  addEventListener('pointerdown', (e) => {
    const b = e.target.closest?.('button');
    if (b) tapped = b.dataset.car || b.dataset.action || b.getAttribute('aria-label') || b.textContent.slice(0, 12);
  }, true);
  try {
    new PerformanceObserver((list) => list.getEntries().filter((e) => e.duration > 200).forEach((e) => {
      const scripts = (e.scripts || []).map((s) => `${s.sourceFunctionName || s.invoker} ${Math.round(s.duration)}ms`);
      note(`LONG ${Math.round(e.duration)} ms after "${tapped}" | code: ${scripts.join(', ') || 'none'}`);
    })).observe({ type: 'long-animation-frame' });
  } catch { /* browser cannot report this */ }

  const box = document.createElement('button');
  box.style.cssText = 'position:fixed;left:12px;top:130px;z-index:30;min-height:44px;padding:8px 10px;border:0;'
    + 'border-radius:10px;background:#0B0E14e6;color:#00F2FE;font:700 12px/1.4 "JetBrains Mono",monospace;text-align:left;white-space:pre';
  box.id = 'diag';
  box.textContent = 'measuring';
  document.body.append(box);

  const report = () => [
    'Brick City speed report', new Date().toISOString(), `Link: ${location.search.replace(/(join|broker)=[^&]*/g, '$1=[REDACTED]')}`, navigator.userAgent, `GPU: ${gpu} (${tier})`,
    `Screen: ${innerWidth}x${innerHeight} at ${devicePixelRatio}x`, '', ...log, '', ...errors,
  ].join('\n');
  box.addEventListener('click', async () => {
    const file = new File([report()], 'brickcity-speed.txt', { type: 'text/plain' });
    if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {});
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
    a.click();
    URL.revokeObjectURL(a.href);
  });

  let last = performance.now(), since = last, frames = 0, worst = 0, stalls = 0;
  // Time spent in another app is not a stall.
  document.addEventListener('visibilitychange', () => { last = since = performance.now(); frames = worst = 0; });
  function frame() {
    const now = performance.now(), ms = now - last;
    last = now;
    frames++;
    worst = Math.max(worst, ms);
    if (ms > 50) stalls++;
    const { calls, triangles } = renderer.info.render;
    if (ms > 200) {
      const { geometries, textures } = renderer.info.memory;
      note(`STALL ${Math.round(ms)} ms after "${tapped}" | shaders ${renderer.info.programs.length} geometries ${geometries} textures ${textures}`);
    }
    renderer.info.reset();
    if (now - since < 1000) return;
    const line = `${Math.round((frames * 1000) / (now - since))} fps  worst ${Math.round(worst)} ms  stalls ${stalls}\n`
      + `3D ${target.viewport.z}x${target.viewport.w}  screen ${renderer.domElement.width}x${renderer.domElement.height}\n`
      + `draws ${calls}  tris ${Math.round(triangles / 1000)}k  shadows 1/${adaptive.shadowEvery}  fsr ${adaptive.fsr ? 'on' : 'off'}  effects ${adaptive.rich ? 'on' : 'off'}`;
    box.textContent = `${line}\ntap to export`;
    log.push(`${new Date().toISOString()} ${line.replace(/\n/g, ' | ')}`);
    if (log.length > 300) log.shift();
    since = now;
    frames = worst = 0;
  }
  return { frame };
}
