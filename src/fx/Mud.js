// Muddy puddles: drive through one and flat splats cake the lower bricks and wheels. They dry and
// drop off after 20 seconds, or wash off at once in the car wash or deep water.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const MAX = 200, PER_PUDDLE = 140, DRY = 20, FLAKE = 3;   // mud starts dropping FLAKE s before DRY
const REACH = 8, KEEP = 220, BUBBLES = 40, LOW = 0.55;  // mud stays on the lower part of the vehicle

// A flat ragged blob facing +y, radius 1 at most.
function blob(points, ragged, seed = 1) {
  const shape = new THREE.Shape();
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2, r = 1 - ragged * Math.abs(Math.sin(i * 12.9898 * seed) % 1);
    shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
}

export function createMud(scene, world, burst, { splash }) {
  const flat = (color, roughness, lift) => new THREE.MeshStandardMaterial(
    { color, roughness, polygonOffset: true, polygonOffsetFactor: -lift, polygonOffsetUnits: -lift });
  const caked = flat(0x6b4423, 0.85, 2);

  // Wet mud on the road: a pale churned edge, a dark glossy middle, splashes and clods round it.
  const edge = flat(0x8a6236, 0.8, 1), wet = flat(0x3d2410, 0.08, 2), shine = flat(0x6a4a2a, 0.03, 3);
  const rim = blob(26, 0.28, 1), middle = blob(22, 0.35, 2), glint = blob(12, 0.4, 3), drop = blob(9, 0.3, 4);
  const clod = new THREE.DodecahedronGeometry(1, 0);
  // The first few are close to the start; far ones move to a road near the player.
  const puddles = [[24, 0], [-40, -60], [0, 60], [60, 90], [-90, 0], [0, -110]].map(([x, z]) => new THREE.Vector3(x, 0.36, z));
  // All the puddles share one shape per kind of mud: four draws for the lot.
  const sheets = (() => {
    const parts = new Map([[edge, []], [wet, []], [shine, []], [caked, []]]), o = new THREE.Object3D();
    const add = (geo, mat, x, y, z, sx, sz = sx, sy = 1) => {
      o.position.set(x, y, z);
      o.scale.set(sx, sy, sz);
      o.rotation.y = x + z;
      o.updateMatrix();
      parts.get(mat).push(geo.clone().applyMatrix4(o.matrix));
    };
    add(rim, edge, 0, 0, 0, 8.4, 7.2);
    add(middle, wet, 0.4, 0.03, -0.3, 6.2, 5.2);
    add(glint, shine, -1.4, 0.06, 1, 2.2, 0.9);
    add(glint, shine, 2.2, 0.06, -1.6, 1.2, 0.6);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = 8.2 + (i % 3) * 1.1;
      add(drop, edge, Math.cos(a) * r, 0.02, Math.sin(a) * r * 0.85, 0.5 + (i % 4) * 0.3);
    }
    for (let i = 0; i < 6; i++) add(clod, caked, Math.cos(i * 1.9) * 5.5, 0.1, Math.sin(i * 1.9) * 4.6, 0.7, 0.6, 0.35);
    return [...parts].map(([material, list]) => {
      const mesh = new THREE.InstancedMesh(mergeGeometries(list), material, puddles.length);
      mesh.userData.debris = true;
      mesh.frustumCulled = false;
      scene.add(mesh);
      return mesh;
    });
  })();
  const lay = () => {
    const at = new THREE.Matrix4();
    sheets.forEach((mesh) => {
      puddles.forEach((p, i) => mesh.setMatrixAt(i, at.makeTranslation(p.x, p.y, p.z)));
      mesh.instanceMatrix.needsUpdate = true;
    });
  };
  lay();

  const bubbles = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2),
    new THREE.MeshStandardMaterial({ color: 0xdff6ff, roughness: 0.05, transparent: true, opacity: 0.55, depthWrite: false }), BUBBLES);
  bubbles.userData.debris = true;
  bubbles.frustumCulled = false;
  bubbles.count = 0;
  scene.add(bubbles);

  const splat = blob(11, 0.55, 5);
  const dummy = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4(), inverse = new THREE.Matrix4();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), p = new THREE.Vector3();
  const rising = [];
  let coats = [], level = 0, age = 0, type = null, inside = null;

  function strip() {
    for (const coat of coats) {
      coat.mesh.removeFromParent();
      if (coat.mesh.isInstancedMesh) coat.mesh.dispose(); else coat.mesh.geometry.dispose();
    }
    coats = [];
    level = 0;
  }

  // Every outward-facing triangle low on the vehicle, so mud only ever lies on real bricks.
  function surfaces(car) {
    car.group.updateMatrixWorld(true);
    inverse.copy(car.group.matrixWorld).invert();
    const meshes = [];
    car.group.traverseVisible((o) => { if (o.isMesh && !o.userData.mud && !o.material.transparent) meshes.push(o); });
    const tris = [], box = new THREE.Box3();
    for (const host of meshes) {
      const pos = host.geometry.attributes.position, index = host.geometry.index;
      const count = index ? index.count : pos.count;
      const toCar = new THREE.Matrix4().multiplyMatrices(inverse, host.matrixWorld);
      for (let k = 0; k < (host.isInstancedMesh ? host.count : 1); k++) {
        const own = new THREE.Matrix4();
        if (host.isInstancedMesh) host.getMatrixAt(k, own);
        const full = new THREE.Matrix4().multiplyMatrices(toCar, own);
        for (let i = 0; i < count; i += 3) {
          const v = [0, 1, 2].map((j) => new THREE.Vector3().fromBufferAttribute(pos, index ? index.getX(i + j) : i + j).applyMatrix4(own));
          const inCar = v.map((q) => q.clone().applyMatrix4(toCar));
          inCar.forEach((q) => box.expandByPoint(q));
          tris.push({ host, v, inCar, full });
        }
      }
    }
    const mid = box.getCenter(new THREE.Vector3()), top = box.min.y + (box.max.y - box.min.y) * LOW;
    let total = 0;
    const out = tris.filter((t) => {
      const [p0, p1, p2] = t.inCar;
      n.crossVectors(a.subVectors(p1, p0), b.subVectors(p2, p0));
      const area = n.length() / 2;
      if (area < 0.3) return false;
      n.normalize();
      c.copy(p0).add(p1).add(p2).divideScalar(3);
      if (c.y > top || n.y < -0.4 || (c.x - mid.x) * n.x + (c.z - mid.z) * n.z + n.y * 2 <= 0) return false;
      total += area;
      t.upto = total;
      return true;
    });
    return { out, total };
  }

  function coat(car, amount) {
    const { out, total } = surfaces(car);
    const byHost = new Map();
    const bricks = out.filter((t) => t.host.isInstancedMesh);
    let sum = 0;
    bricks.forEach((t, i) => { sum += (t.upto - (out[out.indexOf(t) - 1]?.upto || 0)); bricks[i] = { ...t, upto: sum }; });
    const want = total ? Math.ceil(amount * sum / total) : 0;
    for (let i = 0, tries = 0; i < want && tries < want * 12; tries++) {
      const at = Math.random() * sum, tri = bricks[bricks.findIndex((t) => t.upto >= at)];
      const [p0, p1, p2] = tri.v;
      let u = Math.random(), w = Math.random();
      if (u + w > 1) { u = 1 - u; w = 1 - w; }
      p.copy(p0).addScaledVector(a.subVectors(p1, p0), u).addScaledVector(b.subVectors(p2, p0), w);
      // Keep clear of the two shorter edges (a brick face's own edges), so nothing overhangs.
      const sides = [[p0, p1], [p1, p2], [p2, p0]].sort((x, y) => x[0].distanceTo(x[1]) - y[0].distanceTo(y[1])).slice(0, 2);
      const room = Math.min(...sides.map(([s, e]) => c.subVectors(e, s).normalize().cross(n.subVectors(p, s)).length()));
      const size = Math.min(room, 0.9 + Math.random() * 1.3);
      if (size < 0.25) continue;
      n.crossVectors(a.subVectors(p1, p0), b.subVectors(p2, p0)).normalize();
      dummy.position.copy(p).addScaledVector(n, 0.04);
      dummy.quaternion.setFromUnitVectors(up, n);
      dummy.rotateY(Math.random() * 7);
      dummy.scale.set(size, 1, size);
      dummy.updateMatrix();
      if (!byHost.has(tri.host)) byHost.set(tri.host, []);
      byHost.get(tri.host).push(dummy.matrix.clone());
      i++;
    }
    // Each splat rides on the part it landed on, so it follows wheels, arms and buckets.
    strip();
    for (const [host, list] of byHost) {
      const mesh = new THREE.InstancedMesh(splat, caked, list.length);
      list.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
      mesh.userData.mud = mesh.userData.debris = true;
      host.add(mesh);
      coats.push({ mesh, host, all: list.length });
      level += list.length;
    }
    patch(out.filter((t) => !t.host.isInstancedMesh), Math.ceil(amount / 3));
    if (coats.length) level = Math.max(level, amount);
  }

  // Muddy patches cut from the model's own triangles: they cannot stick out anywhere.
  function patch(tris, amount) {
    if (!tris.length) return;
    const middles = tris.map((t) => new THREE.Vector3().add(t.inCar[0]).add(t.inCar[1]).add(t.inCar[2]).divideScalar(3));
    const seeds = Array.from({ length: amount }, () => ({ at: middles[Math.floor(Math.random() * middles.length)], r: 0.7 + Math.random() * 1.1 }));
    const byHost = new Map();
    tris.forEach((t, i) => {
      if (!seeds.some((seed) => middles[i].distanceToSquared(seed.at) < seed.r * seed.r)) return;
      if (!byHost.has(t.host)) byHost.set(t.host, []);
      byHost.get(t.host).push(...t.v.flatMap((q) => [q.x, q.y, q.z]));
    });
    for (const [host, points] of byHost) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, caked);
      mesh.userData.mud = mesh.userData.debris = true;
      host.add(mesh);
      coats.push({ mesh, host, all: points.length / 9 });
    }
  }

  const showing = (k) => (k.mesh.isInstancedMesh ? k.mesh.count : Math.min(k.all, k.mesh.geometry.drawRange.count / 3));
  function show(k, n) {
    if (k.mesh.isInstancedMesh) k.mesh.count = n;
    else k.mesh.geometry.setDrawRange(0, n * 3);
  }

  // Where a few of the splats are now, in the world.
  function spots(want) {
    const list = [];
    for (let i = 0; i < want && coats.length; i++) {
      const k = coats[i % coats.length], mesh = k.mesh, left = showing(k);
      if (!left) continue;
      mesh.updateWorldMatrix(true, false);
      const at = Math.floor(Math.random() * left), spot = new THREE.Vector3();
      if (mesh.isInstancedMesh) { mesh.getMatrixAt(at, m); spot.setFromMatrixPosition(m); }
      else spot.fromBufferAttribute(mesh.geometry.attributes.position, at * 3);
      list.push(spot.applyMatrix4(mesh.matrixWorld));
    }
    return list;
  }

  function clean() {
    if (!level) return;
    spots(BUBBLES).forEach((at, i) => { rising[i] = { p: at, v: 3 + Math.random() * 7, s: 0.3 + Math.random() * 0.8, life: 1 + Math.random() }; });
    strip();
    splash();
  }

  // washing: the car wash reports 'in'. afloat: the car is a boat just now.
  function update(dt, car, washing, afloat) {
    const s = car.state;
    if (s.type !== type) { type = s.type; strip(); }
    for (const pool of puddles) {
      if (Math.hypot(pool.x - s.x, pool.z - s.z) > KEEP) {
        const at = world.roadPoint(s.x + Math.sin(s.heading) * 150 + Math.random() * 80 - 40, s.z + Math.cos(s.heading) * 150 + Math.random() * 80 - 40);
        if (at) { pool.set(at.x, 0.36, at.z); lay(); }
      }
      const on = s.y < 1.5 && Math.hypot(pool.x - s.x, pool.z - s.z) < REACH;
      if (on && inside !== pool) {
        inside = pool;
        coat(car, Math.min(MAX, level + PER_PUDDLE));
        age = 0;
        burst.shatter(Array.from({ length: 14 }, () => ({ x: s.x + Math.random() * 10 - 5, y: 1, z: s.z + Math.random() * 10 - 5, w: 1.2, h: 0.4, d: 1.2, color: 0x5a3818 })),
          Math.sin(s.heading) * s.speed, Math.cos(s.heading) * s.speed);
      } else if (!on && inside === pool) inside = null;
    }
    if (washing === 'in' || afloat) clean();
    if (level) {
      // The model can be swapped under us (new paint, or the detailed one finishing its download).
      if (coats.some((k) => !k.host.parent)) coat(car, level);
      age += dt;
      const left = Math.min(1, (DRY - age) / FLAKE);
      if (left < 1) {
        const before = coats.reduce((t, k) => t + showing(k), 0);
        const falling = spots(2);
        coats.forEach((k) => show(k, Math.max(0, Math.ceil(k.all * left))));
        if (coats.reduce((t, k) => t + showing(k), 0) < before) {
          burst.shatter(falling.map((q) => ({ x: q.x, y: q.y, z: q.z, w: 0.7, h: 0.4, d: 0.7, color: 0x8a6236 })), 0, 0);
        }
        if (left <= 0) strip();
      }
    }
    let count = 0;
    for (const bubble of rising) {
      if (!bubble || bubble.life <= 0) continue;
      bubble.life -= dt;
      bubble.p.y += bubble.v * dt;
      dummy.position.copy(bubble.p);
      dummy.quaternion.identity();
      dummy.scale.setScalar(bubble.s * Math.min(1, bubble.life * 3));
      dummy.updateMatrix();
      bubbles.setMatrixAt(count++, dummy.matrix);
    }
    bubbles.count = count;
    if (count) bubbles.instanceMatrix.needsUpdate = true;
  }

  return { update };
}
