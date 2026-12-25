// Run `node tools/playtest.mjs` (needs Playwright installed, globally is fine). It opens the game at
// several screen sizes, drives, and starts every game mode. It fails on a page error, a button that
// covers another button, or a garage panel that covers the middle of the vehicle view.
// The picture itself is not drawn, so it is quick and says nothing about looks or frame rate.
import fs from 'fs';
import http from 'http';
import path from 'path';
import { createRequire } from 'module';
import { execSync } from 'child_process';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); }
catch { ({ chromium } = require(path.join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'playwright'))); }

const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const root = process.cwd();
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  fs.readFile(path.join(root, p), (err, data) => {
    if (err) { r.writeHead(404); return r.end(); }
    if (p.endsWith('SceneSetup.js')) data = data.toString().replace('return { renderer,', 'renderer.render = () => {}; return { renderer,');
    r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
    r.end(data);
  });
});

const SIZES = [['phone', 412, 860, true], ['phone sideways', 860, 380, true], ['small sideways', 568, 320, true],
  ['tablet', 1180, 820, true], ['laptop', 1280, 650, false], ['desktop', 1920, 950, false]];
const problems = [];

// Visible buttons that lie over one another, by more than a sliver.
const overlaps = () => {
  const seen = [...document.querySelectorAll('button, a.wide-btn')].filter((b) => {
    const r = b.getBoundingClientRect();
    if (!r.width || !b.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return top && !b.closest('.cars');   // the vehicle list scrolls inside itself
  });
  const name = (b) => b.id || b.getAttribute('aria-label') || b.textContent.trim();
  const out = [];
  seen.forEach((a, i) => seen.slice(i + 1).forEach((b) => {
    const p = a.getBoundingClientRect(), q = b.getBoundingClientRect();
    const w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
    if (w > 4 && h > 4 && !a.contains(b) && !b.contains(a)) out.push(`${name(a)} over ${name(b)}`);
  }));
  return out;
};

await new Promise((done) => server.listen(0, done));
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [size, width, height, mobile] of SIZES) {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block' });
  const page = await context.newPage();
  let doing = 'start';
  const fail = (text) => problems.push(`${size}, ${doing}: ${text}`);
  page.on('pageerror', (e) => fail(e.message));
  page.on('response', (r) => { if (r.status() >= 400) fail(`${r.status()} ${r.url()}`); });
  await page.addInitScript(() => {
    const queue = [];
    let t = performance.now();
    window.requestAnimationFrame = (f) => queue.push(f);
    window.step = (n) => { for (let i = 0; i < n; i++) { t += 16.7; queue.splice(0).forEach((f) => f(t)); } };
  });
  await page.goto(`http://localhost:${server.address().port}/`, { timeout: 0 });
  await page.waitForFunction(() => window.booted, null, { timeout: 120000 });
  const check = async () => { (await page.evaluate(overlaps)).forEach(fail); };
  const run = (n) => page.evaluate((frames) => window.step(frames), n);
  const press = (selector) => page.evaluate((s) => document.querySelector(s).click(), selector);

  doing = 'garage';
  await run(130);
  await check();
  const panel = await page.evaluate(() => { const r = document.getElementById('garage').getBoundingClientRect(); return [r.left, r.top]; });
  if (panel[0] < width * 0.4 && panel[1] < height * 0.3) fail('the garage panel covers the vehicle');

  doing = 'driving';
  await press('[data-drive]');
  await run(30);
  await page.keyboard.down('ArrowUp');
  await run(120);
  await page.keyboard.up('ArrowUp');
  await check();

  doing = 'walking';
  await press('#to-walk');
  await run(30);
  if (await page.$eval('#heroes', (e) => !e.hidden)) await press('#hero-go');
  await run(30);
  await check();

  const modes = await page.$$eval('#play-list .tile', (tiles) => tiles.map((t) => t.getAttribute('aria-label')));
  if (!modes.length) fail('no game modes listed');
  // Every mode once on a phone; the other sizes have already checked the everyday screens.
  if (size === 'phone') {
    for (const mode of modes) {
      doing = mode;
      await press('#to-garage');
      await press('[data-drive]');
      await run(5);
      await page.evaluate((m) => [...document.querySelectorAll('#play-list .tile')].find((t) => t.getAttribute('aria-label') === m).click(), mode);
      await run(60);
    }
  }
  console.log(`${size}: done`);
  await context.close();
}
await browser.close();
server.close();
console.log([...new Set(problems)].join('\n') || 'All good.');
process.exit(problems.length ? 1 : 0);
