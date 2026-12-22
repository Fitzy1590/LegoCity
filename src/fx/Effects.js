import * as THREE from 'three';

// Explosion, smoke, spark, dust and boost-flame effects: pooled sprites with painted textures.

function dot(stops) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([at, color]) => grd.addColorStop(at, color));
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createEffects(scene) {
  const particles = [];
  // One pool per look, so nothing is created while driving.
  function pool(stops, count, blending) {
    const map = dot(stops), items = [];
    for (let i = 0; i < count; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, blending, depthWrite: false, transparent: true }));
      s.visible = false;
      scene.add(s);
      const p = { s, v: new THREE.Vector3(), age: 0, life: 0, from: 1, to: 1, gravity: 0 };
      items.push(p);
      particles.push(p);
    }
    let next = 0;
    return (x, y, z, vx, vy, vz, life, from, to, gravity = 0) => {
      const p = items[next];
      next = (next + 1) % count;
      p.s.position.set(x, y, z);
      p.v.set(vx, vy, vz);
      Object.assign(p, { age: 0, life, from, to, gravity });
      p.s.visible = true;
    };
  }

  const flame = pool([[0, 'rgba(255,255,220,1)'], [0.3, 'rgba(255,200,40,0.95)'], [0.65, 'rgba(240,80,10,0.6)'], [1, 'rgba(160,20,0,0)']], 60, THREE.AdditiveBlending);
  const puff = pool([[0, 'rgba(90,85,80,0.7)'], [0.6, 'rgba(110,105,100,0.35)'], [1, 'rgba(130,125,120,0)']], 40, THREE.NormalBlending);
  const glint = pool([[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,220,90,1)'], [1, 'rgba(255,140,0,0)']], 80, THREE.AdditiveBlending);
  const grit = pool([[0, 'rgba(220,200,170,0.6)'], [1, 'rgba(220,200,170,0)']], 40, THREE.NormalBlending);

  const gem = (r, g, b) => pool([[0, '#fff'], [0.3, `rgb(${r},${g},${b})`], [0.6, `rgba(${r},${g},${b},0.7)`], [1, `rgba(${r},${g},${b},0)`]], 24, THREE.NormalBlending);
  const gems = [gem(230, 20, 50), gem(20, 130, 255)];
  // Police light bar: one light that swaps between red and blue.
  const beacon = new THREE.PointLight(0xff2030, 0, 40, 1.5);
  scene.add(beacon);
  let blink = 0;

  // Boost trail in rainbow colours, and purple/cyan neon under the car at night.
  const bow = ['255,60,90', '255,160,30', '255,230,60', '60,220,110', '40,170,255', '170,90,255']
    .map((c) => pool([[0, `rgba(${c},0.95)`], [0.5, `rgba(${c},0.55)`], [1, `rgba(${c},0)`]], 14, THREE.NormalBlending));
  let hue = 0;
  const neon = [0xb040ff, 0x20e0ff].map((color) => {
    const light = new THREE.PointLight(color, 0, 30, 1.5);
    scene.add(light);
    return light;
  });

  // A short orange light that lights up the street around a blast.
  const flash = new THREE.PointLight(0xffa030, 0, 60, 1.5);
  scene.add(flash);
  let shake = 0, trail = 0;
  const rnd = (n) => (Math.random() - 0.5) * n;

  // power: impact speed. Kept short and see-through so the car stays visible.
  function explode(x, y, z, power) {
    const k = Math.min(1, 0.45 + power / 60);
    flame(x, y + 2, z, 0, 2, 0, 0.18, 4, 16 * k);
    for (let i = 0; i < 10 * k; i++) flame(x + rnd(5), y + 1 + Math.random() * 3, z + rnd(5), rnd(10), 4 + Math.random() * 9, rnd(10), 0.35 + Math.random() * 0.3, 5 * k, 1.5);
    for (let i = 0; i < 7; i++) puff(x + rnd(5), y + 2, z + rnd(5), rnd(6), 4 + Math.random() * 5, rnd(6), 0.9 + Math.random() * 0.6, 2.5, 8 * k);
    for (let i = 0; i < 26 * k; i++) glint(x, y + 2, z, rnd(50), 6 + Math.random() * 28, rnd(50), 0.4 + Math.random() * 0.4, 1.3, 0.2, 60);
    flash.position.set(x, y + 6, z);
    flash.intensity = 400 * k;
    shake = 1.4 * k;
  }

  // Every frame: dust behind a fast car, flames from the back while boosting.
  function drive(car, boosting, dt) {
    const police = car.type === 'police';
    blink += dt;
    const side = Math.floor(blink * 5) % 2;
    beacon.color.setHex(side ? 0x2060ff : 0xff2030);
    beacon.position.set(car.x, car.y + 8, car.z);
    beacon.intensity = police ? 60 : 0;
    neon.forEach((light, i) => {
      const s = i ? 4 : -4;
      light.position.set(car.x + Math.cos(car.heading) * s, car.y + 1, car.z - Math.sin(car.heading) * s);
      light.intensity = scene.userData.night ? 28 : 0;
    });
    trail += dt;
    if (trail < 0.04 || Math.abs(car.speed) < 14 || car.airborne) return;
    trail = 0;
    const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
    const bx = car.x - fx * 8, bz = car.z - fz * 8;
    grit(bx + rnd(4), car.y + 0.8, bz + rnd(4), rnd(3), 2, rnd(3), 0.55, 1.5, 5);
    if (police) {
      for (let i = 0; i < 2; i++) gems[(side + i) % 2](bx + rnd(5), car.y + 3 + rnd(3), bz + rnd(5), rnd(5), 3 + rnd(4), rnd(5), 0.7, 1.5, 0.8, 8);
    }
    if (boosting) {
      bow[hue++ % bow.length](bx - fx * 2, car.y + 2.5, bz - fz * 2, 0, 0.5, 0, 0.8, 3, 1.2);
      [-2, 2].forEach((side) => flame(bx + fz * side, car.y + 2, bz - fx * side, -fx * 10, rnd(2), -fz * 10, 0.18, 3.2, 0.6));
    }
  }

  // Call after the camera is placed, so the shake moves it for this frame only.
  function update(dt, camera) {
    for (const p of particles) {
      if (!p.s.visible) continue;
      p.age += dt;
      const t = p.age / p.life;
      if (t >= 1) {
        p.s.visible = false;
        continue;
      }
      p.v.y -= p.gravity * dt;
      p.s.position.addScaledVector(p.v, dt);
      p.s.scale.setScalar(p.from + (p.to - p.from) * t);
      p.s.material.opacity = 1 - t * t;
    }
    flash.intensity *= Math.exp(-9 * dt);
    if (shake > 0.02) {
      camera.position.x += rnd(shake);
      camera.position.y += rnd(shake);
      shake *= Math.exp(-8 * dt);
    }
  }

  return { explode, drive, update };
}
