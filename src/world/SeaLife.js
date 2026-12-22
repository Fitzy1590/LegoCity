// Company at sea: friendly boats going round, and treasure chests bobbing about to collect.
import * as THREE from 'three';
import { createKit } from '../gfx/Kit.js';
import { BOATS, BOAT_MODELS } from '../vehicle/Boats.js';
import { OCEAN, inOcean, waveAt } from './Ocean.js';

// [boat, colour, circle middle x, z, radius, start angle], from the middle of the sea.
const FRIENDS = [['sailboat', 'yellow', 0, 0, 150, 1], ['tug', 'green', 60, 120, 260, 3.5], ['cruise', 'white', -100, -80, 420, 0.4],
  ['fishing', 'blue', 120, -150, 200, 2.2], ['speedboat', 'orange', 0, 40, 330, 5], ['yacht', 'pink', -250, 220, 180, 4]];

export function createSeaLife(scene) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);
  const make = (build) => { const g = new THREE.Group(), kit = createKit(); build(kit); kit.build(g); group.add(g); return g; };
  const friends = FRIENDS.map(([type, color, x, z, r, a]) => ({ g: make((kit) => BOAT_MODELS[type](kit, color)), x: OCEAN.x + x, z: OCEAN.z + z, r, a, type }));
  const chests = Array.from({ length: 14 }, (_, i) => {
    const a = i * 2.1 + 0.6, d = 120 + ((i * 257) % 800);
    const g = make((kit) => {
      kit.brick('brown', 0, 0, 0, 7, 4, 5);
      kit.box('yellow', 0, 4.6, 0, 7.4, 1.4, 5.4);
      kit.box('dark', 0, 2, 2.7, 1.6, 2, 0.4);
    });
    return { g, x: OCEAN.x + Math.sin(a) * d, z: OCEAN.z + Math.cos(a) * d, gone: 0 };
  });
  group.traverse((o) => { o.userData.debris = true; });
  let time = 0;

  // player: the boat's state. Returns the chests picked up this frame.
  function update(dt, player) {
    group.visible = inOcean(player.x, player.z);
    const got = [];
    if (!group.visible) return got;
    time += dt;
    for (const f of friends) {
      f.a += dt * BOATS[f.type].speed * 0.4 / f.r;
      const x = f.x + Math.sin(f.a) * f.r, z = f.z + Math.cos(f.a) * f.r;
      // Stops and waits rather than sailing through the player.
      if (Math.hypot(x - player.x, z - player.z) < BOATS[f.type].radius + 25) f.a -= dt * BOATS[f.type].speed * 0.4 / f.r;
      else f.g.position.set(x, waveAt(x, z) - 1.8, z);
      f.g.rotation.y = f.a + Math.PI / 2;
    }
    const reach = (BOATS[player.type]?.radius || 6) + 6;
    for (const c of chests) {
      c.gone = Math.max(0, c.gone - dt);
      if (!c.gone && BOATS[player.type] && Math.hypot(c.x - player.x, c.z - player.z) < reach) { c.gone = 40; got.push(c); }
      c.g.visible = !c.gone;
      c.g.position.set(c.x, waveAt(c.x, c.z) - 1, c.z);
      c.g.rotation.set(Math.sin(time * 1.4 + c.x) * 0.15, time * 0.5, 0);
    }
    return got;
  }
  return { update, group };
}
