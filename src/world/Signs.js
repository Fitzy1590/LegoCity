// Street furniture that traffic obeys: working traffic lights and stop signs at the junctions,
// with speed limit and crossing signs along the blocks. Only those near the player are drawn.
// Traffic keeps left. Drive into a post and it bursts, then stands up again later.
import * as THREE from 'three';
import { EDGE } from './Layout.js';

const GRID = 60, REACH = 3, MAX = 220;
const TOWN = ['downtown', 'midtown', 'suburb', 'kingdom', 'snow', 'fair', 'neon'];
const WAYS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const CYCLE = 16, GREEN = 6, AMBER = 7.5;
const ON = [0xff2a1f, 0xffb300, 0x22ff55], OFF = [0x3a1210, 0x3a2c08, 0x0c3014];

function face(draw) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  draw(c.getContext('2d'));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const words = (g, text, size, colour) => {
  g.fillStyle = colour;
  g.font = `900 ${size}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 64, 68);
};

export function createSigns(scene, world, burst) {
  const flat = (map) => new THREE.MeshBasicMaterial({ map, color: 0xdddddd });
  const stop = flat(face((g) => {
    g.fillStyle = '#c91a09'; g.fillRect(0, 0, 128, 128);
    words(g, 'STOP', 44, '#fff');
  }));
  const speed = flat(face((g) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128);
    g.lineWidth = 16; g.strokeStyle = '#c91a09'; g.beginPath(); g.arc(64, 64, 55, 0, 7); g.stroke();
    words(g, '50', 56, '#111');
  }));
  const walk = flat(face((g) => {
    g.fillStyle = '#f2cd37'; g.fillRect(0, 0, 128, 128);
    // A walking figure, drawn corner-up so it stands straight on the diamond.
    g.translate(64, 64); g.rotate(-Math.PI / 4);
    g.strokeStyle = g.fillStyle = '#111'; g.lineWidth = 10; g.lineCap = 'round';
    g.beginPath(); g.arc(3, -30, 9, 0, 7); g.fill();
    g.beginPath(); g.moveTo(0, -16); g.lineTo(-3, 10); g.lineTo(-17, 34); g.moveTo(-3, 10); g.lineTo(14, 32);
    g.moveTo(0, -10); g.lineTo(18, 2); g.moveTo(0, -10); g.lineTo(-18, 4); g.stroke();
  }));
  const grey = new THREE.MeshStandardMaterial({ color: 0x8b9096, roughness: 0.4 });
  const black = new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.5 });
  const pool = (geometry, material, max = MAX) => {
    const m = new THREE.InstancedMesh(geometry, material, max);
    m.count = 0;
    m.frustumCulled = false;
    m.userData.debris = true;   // the signs look after their own knocks
    scene.add(m);
    return m;
  };
  const octagon = new THREE.CircleGeometry(2, 8, Math.PI / 8), disc = new THREE.CircleGeometry(1.8, 20);
  const diamond = new THREE.PlaneGeometry(2.9, 2.9).rotateZ(Math.PI / 4);
  const meshes = {
    pole: pool(new THREE.CylinderGeometry(0.3, 0.3, 1, 8).translate(0, 0.5, 0), grey, MAX * 2),
    head: pool(new THREE.BoxGeometry(2.4, 6, 1.4), black),
    lamp: pool(new THREE.CircleGeometry(0.8, 14), new THREE.MeshBasicMaterial(), MAX * 3),
    stop: pool(octagon, stop),
    speed: pool(disc, speed),
    walk: pool(diamond, walk),
    back: pool(octagon.clone().rotateY(Math.PI), grey, MAX * 2),
  };

  // 'lights', 'stop' or null for the junction at (x, z). The roads never change, so ask once.
  const known = new Map();
  function kind(x, z) {
    const key = `${x},${z}`;
    if (!known.has(key)) {
      const start = Math.max(Math.abs(x), Math.abs(z)) <= 120;
      let k = null;
      if (Math.abs(x) <= EDGE && (start || (x % 120 === 0 && z % 120 === 0)) && (start || TOWN.includes(world.districtAt(x + 1, z + 1)))
        && world.drivable(x, z, true) && world.drivable(x, z, false)) k = (Math.round(x / 120) + Math.round(z / 120)) & 1 ? 'stop' : 'lights';
      known.set(key, k);
    }
    return known.get(key);
  }

  let clock = 0;
  // 0 red, 1 amber, 2 green, for traffic travelling along x (alongX) or z.
  function colour(x, z, alongX) {
    const t = (clock + ((x + z * 3) / GRID) * 2.3 + (alongX ? 0 : CYCLE / 2)) % CYCLE;
    const p = t < 0 ? t + CYCLE : t;
    return p < GREEN ? 2 : p < AMBER ? 1 : 0;
  }

  // The most a town car may do as it comes up to junction (x, z), `left` short of its middle.
  function limit(car, x, z, alongX, left, dt) {
    if (left < 14 || left > 32) return Infinity;
    const k = kind(x, z);
    if (!k) return Infinity;
    const slow = Math.max(0, left - 15) * 1.6;
    if (k === 'lights') {
      const c = colour(x, z, alongX);
      return c === 2 || (c === 1 && left < 20) ? Infinity : slow;
    }
    const key = `${x},${z}`;
    if (car.halted === key) return Infinity;
    if (car.v < 1.5 && left < 19 && (car.halt += dt) > 1.2) {
      car.halted = key;
      car.halt = 0;
      return Infinity;
    }
    return slow;
  }

  const dummy = new THREE.Object3D(), tint = new THREE.Color();
  meshes.lamp.setColorAt(0, tint);   // a coloured lamp is its own shader: have it from the start, not on first Drive
  const down = new Map();   // post key -> seconds until it stands again
  let posts = [], lamps = [], cell = '', stale = true;

  function put(name, x, y, z, turn, sy = 1) {
    const m = meshes[name];
    if (m.count >= m.instanceMatrix.count) return -1;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, turn, 0);
    dummy.scale.set(1, sy, 1);
    dummy.updateMatrix();
    m.setMatrixAt(m.count, dummy.matrix);
    return m.count++;
  }

  // Lay out everything round the junction nearest (px, pz).
  function lay(px, pz) {
    for (const m of Object.values(meshes)) m.count = 0;
    posts = [];
    lamps = [];
    for (let i = -REACH; i <= REACH; i++) for (let j = -REACH; j <= REACH; j++) {
      const x = (px + i) * GRID, z = (pz + j) * GRID, k = kind(x, z);
      if (!k) continue;
      WAYS.forEach(([dx, dz], w) => {
        if (!world.drivable(x - dx * 30, z - dz * 30, !dz)) return;   // no road from that side
        const turn = Math.atan2(-dx, -dz), fx = -dx, fz = -dz;
        const post = (back, key, height, dress) => {
          const at = { key, x: x - dx * back + dz * 10, z: z - dz * back - dx * 10, height };
          if (down.has(key)) return;
          posts.push(at);
          put('pole', at.x, 0, at.z, 0, height);
          dress(at);
        };
        post(11, `${x},${z},${w}`, k === 'lights' ? 9 : 6, (at) => {
          if (k === 'stop') {
            put('stop', at.x + fx * 0.35, 7.4, at.z + fz * 0.35, turn);
            put('back', at.x + fx * 0.3, 7.4, at.z + fz * 0.3, turn);
            return;
          }
          put('head', at.x, 11.4, at.z, turn);
          for (let c = 0; c < 3; c++) {
            const n = put('lamp', at.x + fx * 0.75, 13.3 - c * 1.85, at.z + fz * 0.75, turn);
            if (n >= 0) lamps.push({ n, c, x, z, alongX: !dz });
          }
        });
        // A speed limit or crossing sign back along some blocks.
        const pick = Math.abs(Math.round((x * 7 + z * 13) / GRID) + w) % 4;
        if (pick > 1) return;
        const sign = pick ? 'walk' : 'speed';
        post(pick ? 19 : 36, `${x},${z},${w},${sign}`, 5, (at) => {
          put(sign, at.x + fx * 0.35, 6.4, at.z + fz * 0.35, turn);
          if (sign === 'speed') put('back', at.x + fx * 0.3, 6.4, at.z + fz * 0.3, turn);
        });
      });
    }
    for (const m of Object.values(meshes)) m.instanceMatrix.needsUpdate = true;
  }

  function paint() {
    for (const l of lamps) {
      const lit = 2 - l.c === colour(l.x, l.z, l.alongX);
      meshes.lamp.setColorAt(l.n, tint.set(lit ? ON[l.c] : OFF[l.c]));
    }
    if (meshes.lamp.instanceColor) meshes.lamp.instanceColor.needsUpdate = true;
  }

  // player: the vehicle state.
  function update(dt, player) {
    clock += dt;
    for (const [key, left] of down) {
      if (left > dt) down.set(key, left - dt);
      else { down.delete(key); stale = true; }
    }
    if (player.y < 6 && Math.abs(player.speed) > 6) {
      for (const p of posts) {
        if (down.has(p.key) || Math.hypot(p.x - player.x, p.z - player.z) > 3.5) continue;
        down.set(p.key, 25);
        stale = true;
        const pieces = [];
        for (let y = 1; y < p.height + 3; y += 1.5) pieces.push({ x: p.x, y, z: p.z, w: 1.2, h: 1.1, d: 1.2, color: y < p.height ? 0x8b9096 : 0xc91a09 });
        burst.shatter(pieces, Math.sin(player.heading) * player.speed, Math.cos(player.heading) * player.speed);
      }
    }
    const px = Math.round(player.x / GRID), pz = Math.round(player.z / GRID), here = `${px},${pz}`;
    if (stale || here !== cell) {
      cell = here;
      stale = false;
      lay(px, pz);
    }
    paint();
  }

  return { update, limit, kind, colour };
}
