// Effects copied from 00GameDevs (src/vendor/vfx): a shield bubble, a pair of portals, road steam,
// smoke puffs and a fireworks show. Each file is only fetched and built when it is first needed.
import { Box3, Vector3 } from 'three';
import { clip } from './Clips.js';

const FILES = { bloom: 'explosions/fireworks-bloom', shield: 'shields/energy-shield', gate: 'portals/astral-gate', puff: 'smoke/smoke-puff', steam: 'smoke/steam-jet' };
const NEAR = 220, INTO = 7, CLEAR = 22;

export function createBorrowed(scene, renderer, camera, roadPoint) {
  async function load(kind, options, scale) {
    const make = (await import(`../vendor/vfx/effects/${FILES[kind]}.js`)).default;
    const fx = make(options);
    fx.group.scale.setScalar(scale);
    fx.group.userData.debris = true;   // never filed as smashable scenery
    try { await renderer.compileAsync?.(fx.group, camera, scene); } catch { /* compiled on first draw instead */ }
    scene.add(fx.group);
    return fx;
  }
  const drop = (fx) => { scene.remove(fx.group); fx.dispose?.(); };

  // Things that happen once: gone again when they finish.
  const shots = new Set();
  let loading = 0, blooming = false;   // asked for and not here yet
  function once(kind, x, y, z, scale, options) {
    if (shots.size + loading > 2) { if (kind === 'bloom') blooming = false; return; }
    loading++;
    load(kind, options, scale).then((fx) => { fx.group.position.set(x, y, z); shots.add(fx); }).catch(() => {})
      .finally(() => { loading--; if (kind === 'bloom') blooming = false; });
  }
  const puff = (x, y, z) => once('puff', x, y + 3, z, 6);
  const bloom = (x, y, z) => { if (!shots.size && !blooming) { blooming = true; once('bloom', x, y, z, 1.4, { fireworkCount: 14, quality: 'low' }); clip('firework', 0.6); } };

  // Things with a place of their own. Gates stand across the road; steam rises beside it.
  const spot = (kind, at, side, scale) => ({
    kind, scale, heading: at.heading, fx: null, asked: false,
    x: at.x + Math.cos(at.heading) * side, z: at.z - Math.sin(at.heading) * side,
  });
  const gates = [spot('gate', roadPoint(-120, 30), 0, 5), spot('gate', roadPoint(-420, 40), 0, 5)];
  const places = [...gates, spot('steam', roadPoint(120, 30), 0, 8), spot('steam', roadPoint(120, -90), 0, 8)];
  function stand(p, dt, x, z) {
    const near = Math.hypot(p.x - x, p.z - z) < NEAR;
    if (near && !p.asked) {
      p.asked = true;
      load(p.kind, p.kind === 'steam' ? { density: 1 } : {}, p.scale).then((fx) => {
        fx.group.position.set(p.x, p.kind === 'gate' ? 6 : 0.3, p.z);
        if (p.kind === 'gate') fx.group.rotation.y = p.heading - Math.PI / 2;
        p.fx = fx;
      }).catch(() => { p.asked = false; });
    }
    if (!p.fx) return;
    p.fx.group.visible = near;
    if (!near) return;
    p.fx.update(dt, camera);
    if (p.fx.finished) p.fx.reset();
  }

  // Driving into one gate comes out of the other, going the same way round. Null the rest of the time.
  let armed = true;
  function portal(s) {
    const d = gates.map((g) => Math.hypot(g.x - s.x, g.z - s.z));
    if (!armed) { armed = Math.min(...d) > CLEAR; return null; }
    const i = d.findIndex((v) => v < INTO);
    if (i < 0) return null;
    armed = false;
    const to = gates[1 - i];
    const heading = to.heading + (Math.cos(s.heading - gates[i].heading) < 0 ? Math.PI : 0);
    clip('portal', 0.6);
    return { x: to.x + Math.sin(heading) * 14, z: to.z + Math.cos(heading) * 14, heading };
  }

  // The bubble, sized to whatever is being driven.
  const box = new Box3(), size = new Vector3();
  let bubble = null, asked = false;
  function shield(dt, body, on) {
    if (on && !asked) {
      asked = true;
      box.setFromObject(body).getSize(size);
      const radius = Math.min(30, Math.max(8, Math.max(size.x, size.z) * 0.62));
      clip('shield-on', 0.5);
      load('shield', { infiniteSustain: true, quality: 'low', centerY: 0.9, showGroundCaustic: false }, radius / 2.2)
        .then((fx) => { bubble = fx; }).catch(() => { asked = false; });
    }
    if (!bubble) return;
    bubble.group.position.copy(body.position);
    if (!on && !bubble.leaving) { bubble.leaving = true; bubble.release(); }
    bubble.update(dt, camera);
    if (bubble.finished) { drop(bubble); bubble = null; asked = false; }
  }

  // Every frame. `at` is where the player is; `body` the vehicle, or null on foot.
  function update(dt, at, body, shielded) {
    places.forEach((p) => stand(p, dt, at.x, at.z));
    for (const fx of shots) {
      fx.update(dt, camera);
      if (fx.finished) { drop(fx); shots.delete(fx); }
    }
    if (body) shield(dt, body, shielded);
    else if (bubble) bubble.group.visible = false;
  }

  return { update, portal, puff, bloom };
}
