// What a crash into another vehicle looks like, scaled to how hard and how big it is: a tap throws a
// few sparks and bricks; a real smash adds a flash, a fireball, loose wheels, a scorch mark and the
// other driver hopping out unhurt. Everything is pooled, so a pile-up never adds objects.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createKit } from '../gfx/Kit.js';
import { fig } from '../vehicle/Accessories.js';
import { hit as knock } from './Engine.js';

const HARD = 18;          // speed from which a hit catches fire
const SPARKS = 48, WHEELS = 6, SCORCHES = 6, DRIVERS = 2, FADE = 8;

export function createCrash(scene, { effects, burst }) {
  const add = (o) => { o.userData.debris = true; o.visible = false; scene.add(o); return o; };
  const rnd = (n) => (Math.random() - 0.5) * n;

  const sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, 0.35, 1.6), new THREE.MeshBasicMaterial({ color: 0xffd23a }), SPARKS);
  add(sparks).frustumCulled = false;
  const bits = Array.from({ length: SPARKS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0 }));
  const dummy = new THREE.Object3D();
  let spark = 0, glittering = 0;

  const flash = add(new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshBasicMaterial({ color: 0xfff6c8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  let flashAge = 1, flashSize = 1;

  // Tyre and hub merged, with their own colours, so a wheel is one draw.
  const paint = (g, hex) => {
    const c = new THREE.Color(hex), colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) colors.set([c.r, c.g, c.b], i);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return g;
  };
  const wheelShape = mergeGeometries([
    paint(new THREE.CylinderGeometry(2, 2, 1.6, 14), 0x1b1b1d),
    paint(new THREE.CylinderGeometry(0.9, 0.9, 1.8, 10), 0xc9ccd1),
  ]).rotateZ(Math.PI / 2);
  const wheelPaint = new THREE.MeshLambertMaterial({ vertexColors: true });
  const wheels = Array.from({ length: WHEELS }, () => ({ mesh: add(new THREE.Mesh(wheelShape, wheelPaint)), v: new THREE.Vector3(), age: 0, size: 1 }));
  let wheel = 0;

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const pen = canvas.getContext('2d');
  for (let i = 0; i < 9; i++) {   // a ragged sooty blot
    const x = 32 + (i ? rnd(30) : 0), y = 32 + (i ? rnd(30) : 0), r = i ? 10 + Math.random() * 7 : 32;
    const g = pen.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(14,10,8,0.85)');
    g.addColorStop(1, 'rgba(20,16,12,0)');
    pen.fillStyle = g;
    pen.fillRect(0, 0, 64, 64);
  }
  const soot = new THREE.CanvasTexture(canvas);
  const disc = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const scorches = Array.from({ length: SCORCHES }, () => ({
    mesh: add(new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ map: soot, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))), age: 0,
  }));
  let scorch = 0;

  const drivers = [['blue', 'red'], ['green', 'yellow']].slice(0, DRIVERS).map(([legs, torso]) => {
    const kit = createKit(), group = new THREE.Group();
    fig(kit, { legs, torso, extra: (k) => k.box('black', 0, 3.9, 0.95, 0.8, 0.2, 0.1) });
    kit.build(group);
    group.scale.setScalar(1.3);
    return { mesh: add(group), v: new THREE.Vector3(), age: 0 };
  });
  let driver = 0;

  function spray(x, y, z, n, speed) {
    for (let i = 0; i < n; i++) {
      const b = bits[spark = (spark + 1) % SPARKS], a = Math.random() * Math.PI * 2;
      b.p.set(x, y + 2, z);
      b.v.set(Math.cos(a) * speed * (0.4 + Math.random()), 6 + Math.random() * speed, Math.sin(a) * speed * (0.4 + Math.random()));
      b.life = 0.3 + Math.random() * 0.3;
    }
    glittering = 1;
  }

  // pieces: the wrecked car's bricks. size and heading: the wrecked car's. speed: how fast the player
  // was going. (vx, vz): the player's motion. Returns the blast, or null for a tap.
  function smash(x, y, z, pieces, size = 0.75, heading = 0, speed = 30, vx = 0, vz = 0) {
    const big = Math.min(1.5, Math.max(0.7, size / 0.85));
    if (speed < HARD) {
      burst.shatter(pieces.filter((_, i) => i % 3 === 0), vx, vz);
      spray(x, y, z, 12, 14);
      knock();
      return null;
    }
    const force = Math.min(1, (speed - HARD) / 40);
    const blast = [x, y, z, Math.min(40, (14 + 26 * force) * big)];
    effects.explode(...blast);
    burst.shatter(pieces, vx, vz);
    spray(x, y, z, Math.round(14 + 14 * force), 24);
    flash.position.set(x, y + 3, z);
    flashSize = (3 + 3 * force) * big;
    flashAge = 0;

    for (let i = 0, n = force > 0.5 ? 2 : 1; i < n; i++) {
      const w = wheels[wheel = (wheel + 1) % WHEELS], a = heading + Math.PI / 2 + i * Math.PI + rnd(1.2), go = 16 + 12 * force;
      w.size = big * 0.9;
      w.age = 0;
      w.v.set(Math.sin(a) * go + vx * 0.25, 10, Math.cos(a) * go + vz * 0.25);
      w.mesh.position.set(x, y + 2, z);
      w.mesh.rotation.set(0, Math.atan2(w.v.x, w.v.z), 0, 'YXZ');
      w.mesh.visible = true;
    }
    const s = scorches[scorch = (scorch + 1) % SCORCHES];
    s.mesh.position.set(x, y + 1.1, z);
    s.mesh.rotation.y = rnd(6);
    s.mesh.scale.setScalar(22 * big);
    s.age = 0;
    s.mesh.visible = true;

    const d = drivers[driver = (driver + 1) % drivers.length];
    const side = Math.random() < 0.5 ? -11 : 11, going = vx || vz ? Math.atan2(vx, vz) : heading;
    // Out to one side of the player's path, so they are seen and not driven through.
    d.v.set(Math.cos(going) * side + vx * 0.3, 26, -Math.sin(going) * side + vz * 0.3);
    d.mesh.position.set(x, y + 2, z);
    d.age = 0;
    d.down = false;
    d.mesh.visible = true;
    return blast;
  }

  function update(dt, camera) {
    if (glittering) {
      glittering = 0;
      bits.forEach((b, i) => {
        if (b.life > 0) {
          glittering = 1;
          b.life -= dt;
          b.v.y -= 60 * dt;
          b.p.addScaledVector(b.v, dt);
          dummy.position.copy(b.p);
          dummy.lookAt(b.p.x + b.v.x, b.p.y + b.v.y, b.p.z + b.v.z);
          dummy.scale.setScalar(Math.min(1, b.life * 4));
        } else dummy.scale.setScalar(0);
        dummy.updateMatrix();
        sparks.setMatrixAt(i, dummy.matrix);
      });
      sparks.instanceMatrix.needsUpdate = true;
      sparks.visible = !!glittering;
    }
    flashAge += dt;
    flash.visible = flashAge < 0.14;
    flash.scale.setScalar(flashSize * (0.5 + flashAge * 7));
    flash.material.opacity = Math.max(0, 0.85 * (1 - flashAge / 0.14));

    for (const w of wheels) {
      if (!w.mesh.visible) continue;
      w.age += dt;
      const p = w.mesh.position, floor = 0.3 + 2 * w.size;
      w.v.y -= 55 * dt;
      p.addScaledVector(w.v, dt);
      if (p.y < floor) { p.y = floor; w.v.y *= -0.45; w.v.x *= 0.85; w.v.z *= 0.85; }   // bounce, then roll
      w.mesh.rotation.x += Math.hypot(w.v.x, w.v.z) / (2 * w.size) * dt;
      w.mesh.scale.setScalar(w.size * Math.min(1, (2.6 - w.age) * 2.5));
      if (w.age > 2.6) w.mesh.visible = false;
    }
    for (const s of scorches) {
      if (!s.mesh.visible) continue;
      s.age += dt;
      s.mesh.material.opacity = Math.min(1, (FADE - s.age) / 4);
      if (s.age >= FADE) s.mesh.visible = false;
    }
    for (const d of drivers) {
      if (!d.mesh.visible) continue;
      d.age += dt;
      const p = d.mesh.position;
      if (!d.down) {
        d.v.y -= 65 * dt;
        p.addScaledVector(d.v, dt);
        d.mesh.rotation.y += dt * 9;
        if (p.y <= 0.3 && d.v.y < 0) { p.y = 0.3; d.down = true; }
      } else {
        // Landed: turns to the camera and jumps for joy to show all is well.
        d.mesh.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z);
        d.mesh.position.y = 0.3 + Math.abs(Math.sin(d.age * 9)) * 2;
      }
      if (d.age > 2.8) d.mesh.visible = false;
    }
  }

  return { smash, update };
}
