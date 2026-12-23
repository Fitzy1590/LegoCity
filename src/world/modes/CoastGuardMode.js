import * as THREE from 'three';
import { createColorMaterial } from '../../gfx/LegoMaterials.js';
import { note } from '../../fx/Sound.js';
import { OCEAN, inOcean, waveAt } from '../Ocean.js';

// Coast Guard Rescue: fly the rescue chopper over the sea, winch up each swimmer, puppy and duck (hover over them,
// or press WINCH) and fly them to the helipad. ctx comes from Missions.js.

const NEAR = 14, REACH = 28, PAD_R = 16;
// Where the swimmers bob, from the middle of the sea, clear of the islands.
const PLACES = [[90, 80], [-140, 40], [-40, -150], [150, -40], [40, 160], [-110, -90], [110, -120], [-90, 130]];

export function startCoast(ctx, s) {
  const { group, box, figure, target, show, done, speak, lit, claim, jumpTo, world, onStop } = ctx;
  const home = { x: s.x, z: s.z };
  const SPOTS = [...PLACES].sort(() => Math.random() - 0.5).slice(0, 5);
  // Who needs help today.
  const WHO = ['person', 'person', 'puppy', 'duck', 'puppy'].sort(() => Math.random() - 0.5);
  jumpTo({ x: OCEAN.x, z: OCEAN.z, heading: Math.atan2(SPOTS[0][0], SPOTS[0][1]) });
  onStop((car) => { if (inOcean(car.x, car.z)) jumpTo(world.roadPoint(home.x, home.z)); });

  // The helipad: a floating deck with a big H.
  const pad = group(OCEAN.x, OCEAN.z);
  box(pad, 0x666c74, 0, 0, 0, 30, 3, 30);
  [-6, 6].forEach((x) => box(pad, 0xf2cd37, x, 3, 0, 3, 0.3, 18));
  box(pad, 0xf2cd37, 0, 3, 0, 9, 0.3, 3);
  [-13.5, 13.5].forEach((x) => [-13.5, 13.5].forEach((z) => box(pad, 0xc91a09, x, 3, z, 3, 2, 3)));

  const torus = new THREE.TorusGeometry(3, 1.1, 8, 16).rotateX(Math.PI / 2), orange = createColorMaterial(0xfe8a18);
  const people = SPOTS.map(([x, z], i) => {
    const g = group(OCEAN.x + x, OCEAN.z + z, 0, 1.6);
    if (WHO[i] === 'person') figure(g, [0xc91a09, 0x0055bf, 0x287f46, 0xe4509a, 0xfe8a18][i]);
    else {
      const fur = WHO[i] === 'duck' ? 0xf2cd37 : 0x8a5a30;
      box(g, fur, 0, 2, 0, 2.6, 2.2, 3.4);
      box(g, fur, 0, 3.8, 1.6, 2, 2, 1.8);
      box(g, WHO[i] === 'duck' ? 0xfe8a18 : 0x1b1d22, 0, 4.3, 2.8, 1, 0.6, 0.8);
      [-0.55, 0.55].forEach((ex) => box(g, 0x1b1d22, ex, 5, 2.55, 0.3, 0.3, 0.1));
    }
    const float = new THREE.Mesh(torus, orange);
    float.position.y = 2.6;
    g.add(float);
    return { g, saved: false };
  });
  const rope = box(group(0, 0), 0x2b2e33, 0, 0, 0, 0.4, 1, 0.4);
  rope.visible = false;

  let carried = null, saved = 0, clock = 0, first = true, car = s;
  const gap = (p) => Math.hypot(p.g.position.x - car.x, p.g.position.z - car.z);
  const closest = () => people.filter((p) => !p.saved && p !== carried).sort((a, b) => gap(a) - gap(b))[0];
  function lift(p) {
    carried = p;
    rope.visible = true;
    target({ x: OCEAN.x, z: OCEAN.z });
    note(400, 0, 0.7, 'triangle', 0.12, 900);
    if (!saved) speak('Got them! Fly to the big H.');
  }
  claim('missile', 'WINCH', () => {
    const p = !carried && closest();
    if (p && gap(p) < REACH) lift(p);
    else note(220, 0, 0.12, 'triangle', 0.08);
  });
  show(0, SPOTS.length);

  return (dt, now) => {
    car = now;
    clock += dt;
    if (first) { first = false; Object.assign(car, { y: 16, airborne: true }); }   // start in the air
    for (const p of people) {
      if (p === carried) continue;
      p.g.position.y = p.saved ? 3 + Math.abs(Math.sin(clock * 6)) : waveAt(p.g.position.x, p.g.position.z) - 4 + Math.sin(clock * 3) * 0.4;
    }
    if (carried) {
      const at = carried.g.position, ease = Math.min(1, dt * 3);
      at.x += (car.x - at.x) * ease;
      at.z += (car.z - at.z) * ease;
      at.y += (Math.max(1, car.y - 12) - at.y) * ease;
      const len = Math.max(0.5, car.y + 4 - at.y - 6);
      rope.position.set(at.x, at.y + 6 + len / 2, at.z);
      rope.scale.y = len;
      if (Math.hypot(car.x - OCEAN.x, car.z - OCEAN.z) > PAD_R) return;
      // Set down on a corner of the deck, out from under the chopper.
      carried.g.position.set(OCEAN.x - 10 + saved * 5, 3, OCEAN.z - 11);
      carried.g.children.at(-1).visible = false;
      carried.saved = true;
      carried = null;
      rope.visible = false;
      [659, 880, 1047].forEach((f, i) => note(f, i * 0.1, 0.15, 'triangle', 0.12));
      show(++saved, SPOTS.length);
      if (saved === SPOTS.length) {
        target(null);
        lit(false);
        return done('coast', 'Everyone is safe. Great flying!', 'SEA HERO!');
      }
    }
    const next = closest();
    if (next && gap(next) < NEAR) return lift(next);
    target(next ? next.g.position : null);
  };
}
