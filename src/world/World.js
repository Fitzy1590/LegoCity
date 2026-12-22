import * as THREE from 'three';
import { createBrickMaterial } from '../gfx/LegoMaterials.js';
import { createStudTexture } from '../gfx/Textures.js';
import { createBrickBuilder, PITCH, BRICK_H, PLATE_H } from '../gfx/BrickBuilder.js';

// Brick grid world: stud grass base, dark road ring with dashes, brick buildings, a yellow ramp,
// a loop-de-loop on the z = -60 road, a flaming ring, and a driveable bridge over the pond.
// Colliders are boxes { minX, maxX, minZ, maxZ, top } on the XZ plane; top is the building height.
// Unit: 1 stud = 8 world units (PITCH).

// Ramp: footprint x in [-8, 8], z in [52, 68], rising 8 units toward +z.
const RAMP = { minX: -8, maxX: 8, minZ: 52, maxZ: 68, height: 8 };
const RAMP_SLOPE = RAMP.height / (RAMP.maxZ - RAMP.minZ);

// Bridge over the pond: deck x 114..186 at height 15.6, approach ramps 102..114 and 186..198, z in [-68, -52].
const BRIDGE = { z: -60, halfW: 8, x0: 102, x1: 114, x2: 186, x3: 198, top: 15.6 };
const BRIDGE_UP = BRIDGE.top / (BRIDGE.x1 - BRIDGE.x0);

// Loop: centre (cx, R) in the XY plane at z = cz. Car enters at the bottom, moving +x.
const LOOP = { cx: -30, cz: -60, R: 18 };

// Flaming ring: plane at x = 40, centre y 50, radius 40, on the road at z = -60.
const RING = { x: 40, z: -60 };

export function createWorld(scene) {
  const colliders = [];

  const grassTex = createStudTexture(0x3a9a55);
  grassTex.repeat.set(400 / PITCH, 400 / PITCH);
  const grass = new THREE.Mesh(
    new THREE.BoxGeometry(400, 1, 400),
    new THREE.MeshPhysicalMaterial({ map: grassTex, roughness: 0.7 })
  );
  grass.position.y = -0.5;
  grass.receiveShadow = true;
  scene.add(grass);

  // Road: a ring of dark slabs around the central block.
  const addRoad = (x, z, w, d) => {
    const tex = createStudTexture(0x25282e);
    tex.repeat.set(w / PITCH, d / PITCH);
    const road = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.6 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), road);
    m.position.set(x, 0.1, z);
    m.receiveShadow = true;
    scene.add(m);
  };
  addRoad(0, -60, 200, 16);
  addRoad(0, 60, 200, 16);
  addRoad(-60, 0, 16, 136);
  addRoad(60, 0, 16, 136);

  // White centre dashes, skipping junctions, the ramp, the loop and the ring.
  const dash = new THREE.MeshPhysicalMaterial({ color: 0xf4f4f4, roughness: 0.5 });
  const dashGeo = new THREE.BoxGeometry(6, 0.25, 1);
  const dashGeoV = new THREE.BoxGeometry(1, 0.25, 6);
  const addDash = (x, z, g) => {
    const m = new THREE.Mesh(g, dash);
    m.position.set(x, 0.22, z);
    scene.add(m);
  };
  for (let x = -96; x <= 96; x += 12) {
    if (Math.abs(x - 60) < 10 || Math.abs(x + 60) < 10 || Math.abs(x) < 10) continue;
    if (Math.abs(x - LOOP.cx) < 20 || Math.abs(x - RING.x) < 6) continue;
    addDash(x, -60, dashGeo);
    addDash(x, 60, dashGeo);
  }
  for (let z = -62; z <= 62; z += 12) {
    if (Math.abs(z - 60) < 10 || Math.abs(z + 60) < 10 || Math.abs(z) < 10) continue;
    addDash(-60, z, dashGeoV);
    addDash(60, z, dashGeoV);
  }

  // Ramp: triangle profile extruded 16 units across the road.
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(RAMP.maxZ - RAMP.minZ, 0);
  shape.lineTo(RAMP.maxZ - RAMP.minZ, RAMP.height);
  shape.closePath();
  const rampGeo = new THREE.ExtrudeGeometry(shape, { depth: 16, bevelEnabled: false });
  rampGeo.rotateY(-Math.PI / 2);          // shape x -> world z, extrude -> world -x
  rampGeo.translate(RAMP.maxX, 0, RAMP.minZ);
  const ramp = new THREE.Mesh(rampGeo, createBrickMaterial('yellow'));
  ramp.castShadow = true;
  ramp.receiveShadow = true;
  scene.add(ramp);

  // Bridge approach ramps: profile in (x, y), extruded along z by default.
  const bridgeZ = BRIDGE.z - BRIDGE.halfW;
  const upShape = new THREE.Shape();
  upShape.moveTo(0, 0);
  upShape.lineTo(BRIDGE.x1 - BRIDGE.x0, 0);
  upShape.lineTo(BRIDGE.x1 - BRIDGE.x0, BRIDGE.top);
  upShape.closePath();
  const upGeo = new THREE.ExtrudeGeometry(upShape, { depth: 2 * BRIDGE.halfW, bevelEnabled: false });
  upGeo.translate(BRIDGE.x0, 0, bridgeZ);
  const downShape = new THREE.Shape();
  downShape.moveTo(0, 0);
  downShape.lineTo(0, BRIDGE.top);
  downShape.lineTo(BRIDGE.x3 - BRIDGE.x2, 0);
  downShape.closePath();
  const downGeo = new THREE.ExtrudeGeometry(downShape, { depth: 2 * BRIDGE.halfW, bevelEnabled: false });
  downGeo.translate(BRIDGE.x2, 0, bridgeZ);
  const yellow = createBrickMaterial('yellow');
  [upGeo, downGeo].forEach((g) => {
    const m = new THREE.Mesh(g, yellow);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
  });

  // Loop track: a yellow torus in the XY plane (default orientation), centre (cx, R, cz).
  const loopTrack = new THREE.Mesh(
    new THREE.TorusGeometry(LOOP.R, 3.5, 12, 64),
    createBrickMaterial('yellow')
  );
  loopTrack.position.set(LOOP.cx, LOOP.R, LOOP.cz);
  loopTrack.castShadow = true;
  scene.add(loopTrack);

  // Buildings: brick kit, instanced. [x, z, widthStuds, depthStuds, layers, colorKey]
  const kit = createBrickBuilder();
  const buildings = [
    [-30, -30, 4, 4, 3, 'red'],
    [-30, 30, 4, 6, 5, 'yellow'],
    [30, -30, 6, 4, 2, 'blue'],
    [90, 0, 4, 6, 6, 'red'],
    [-90, 0, 4, 4, 2, 'yellow'],
    [0, -100, 8, 4, 2, 'blue'],
    [0, 100, 8, 4, 3, 'green'],
  ];
  buildings.forEach(([cx, cz, w, d, layers, colorKey]) => {
    const hx = (w * PITCH) / 2, hz = (d * PITCH) / 2;
    for (let L = 0; L < layers; L++) {
      const baseY = L * BRICK_H;
      kit.brick(colorKey, cx / PITCH, baseY, cz / PITCH, w, d, BRICK_H, { noStuds: L < layers - 1 });
      // Windows: one per stud column per storey on all four faces.
      const y = baseY + BRICK_H / 2;
      for (let i = 0; i < w; i++) {
        const x = cx + (i - (w - 1) / 2) * PITCH;
        kit.windowPane(x, y, cz - hz, 5, 6, 'z', -1);
        kit.windowPane(x, y, cz + hz, 5, 6, 'z', 1);
      }
      for (let j = 0; j < d; j++) {
        const z = cz + (j - (d - 1) / 2) * PITCH;
        kit.windowPane(cx - hx, y, z, 5, 6, 'x', -1);
        kit.windowPane(cx + hx, y, z, 5, 6, 'x', 1);
      }
    }
    // Cornice: a plate one stud wider than the building, at the roofline.
    const roofY = layers * BRICK_H;
    kit.brick(colorKey, cx / PITCH, roofY, cz / PITCH, w + 1, d + 1, PLATE_H);

    const h = layers * BRICK_H + PLATE_H;
    colliders.push({
      minX: cx - hx, maxX: cx + hx,
      minZ: cz - hz, maxZ: cz + hz,
      top: h,
    });
  });
  kit.build(scene);

  // Ground height under a point: ramp, bridge (deck and approaches) or 0.
  function groundAt(x, z) {
    if (x >= RAMP.minX && x <= RAMP.maxX && z >= RAMP.minZ && z <= RAMP.maxZ) {
      return (z - RAMP.minZ) * RAMP_SLOPE;
    }
    if (Math.abs(z - BRIDGE.z) <= BRIDGE.halfW) {
      if (x >= BRIDGE.x0 && x < BRIDGE.x1) return ((x - BRIDGE.x0) / (BRIDGE.x1 - BRIDGE.x0)) * BRIDGE.top;
      if (x >= BRIDGE.x1 && x <= BRIDGE.x2) return BRIDGE.top;
      if (x > BRIDGE.x2 && x <= BRIDGE.x3) return ((BRIDGE.x3 - x) / (BRIDGE.x3 - BRIDGE.x2)) * BRIDGE.top;
    }
    return 0;
  }

  // Slope of the surface under a point (0 on flat ground).
  function slopeAt(x, z) {
    if (x >= RAMP.minX && x <= RAMP.maxX && z >= RAMP.minZ && z <= RAMP.maxZ) return RAMP_SLOPE;
    if (Math.abs(z - BRIDGE.z) <= BRIDGE.halfW) {
      if (x >= BRIDGE.x0 && x < BRIDGE.x1) return BRIDGE_UP;
      if (x > BRIDGE.x2 && x <= BRIDGE.x3) return -BRIDGE_UP;
    }
    return 0;
  }

  return { colliders, groundAt, slopeAt, loop: LOOP, ring: RING };
}
