// Draws the garage button pictures: node tools/thumbs.js [type ...]  (needs playwright, and
// three@0.160.0 unpacked at $THREE_DIR). Writes assets/thumbs/<type>.webp.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), THREE_DIR = process.env.THREE_DIR || '/tmp/h/package';
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.gz': 'application/gzip' };
const page = `<!doctype html><script type="importmap">{"imports":{"three":"https://unpkg.com/three@0.160.0/build/three.module.js","three/addons/":"https://unpkg.com/three@0.160.0/examples/jsm/"}}</script>
<script type="module">
import * as THREE from 'three';
import { buildModel } from './src/vehicle/Models.js';
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(144, 128);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 144 / 128, 1, 2000), group = new THREE.Group();
const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(30, 60, 40);
scene.add(new THREE.HemisphereLight(0xffffff, 0x8890a0, 1.8), sun, group);
window.draw = async (type) => {
  buildModel(group, type);
  await new Promise((r) => setTimeout(r, 1500));
  group.updateMatrixWorld(true);
  const ball = new THREE.Box3().setFromObject(group).getBoundingSphere(new THREE.Sphere());
  if (ball.radius > 80) { ball.center.z += ball.radius - 70; ball.radius = 70; }
  camera.position.set(0.8, 0.55, 1).normalize().multiplyScalar(ball.radius * (group.children.some((o) => o.userData.len) ? 2.6 : 3.3)).add(ball.center);
  camera.lookAt(ball.center);
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL('image/webp', 0.85);
};
</script>`;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ serviceWorkers: 'block' });
  p.on('pageerror', (e) => console.log(e.message));
  await p.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.pathname === '/thumbs') return r.fulfill({ body: page, contentType: 'text/html' });
    const f = u.host === 'unpkg.com' ? path.join(THREE_DIR, u.pathname.replace('/three@0.160.0/', '')) : path.join(ROOT, u.pathname);
    if (!fs.existsSync(f)) return r.fulfill({ status: 404 });
    r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'application/octet-stream' });
  });
  await p.goto('http://game.test/thumbs');
  await p.waitForFunction('window.draw');
  const all = [...new Set([...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/data-car="(\w+)"/g)].map((m) => m[1]))];
  for (const type of process.argv.length > 2 ? process.argv.slice(2) : all) {
    const url = await p.evaluate((t) => window.draw(t), type);
    fs.writeFileSync(path.join(ROOT, 'assets/thumbs', type + '.webp'), Buffer.from(url.split(',')[1], 'base64'));
  }
  await b.close();
})();
