// The detailed set models arrive as one mesh. To roll their wheels, the triangles inside each
// wheel are lifted out into their own mesh: one per side, drawn once per axle.
import * as THREE from 'three';

// z: the axles; r: tyre radius; inner: how far out from the middle the wheels begin.
export const AXLES = {
  sports: { z: [-4.58, 3.83], r: 1.3, inner: 1.75 },
  police: { z: [-4.82, 5.18], r: 1.5, inner: 2 },
  fire: { z: [-4.52, 3.87], r: 1.55, inner: 1.8 },
  garbage: { z: [-2.96, 3.95], r: 0.78, inner: 1.35 },
  snowplough: { z: [-4.65, 1.62], r: 1.55, inner: 1.8 },
  logger: { z: [-4.54, -2.06, 5.4], r: 0.77, inner: 1.3 },
  flatbed: { z: [-3.72, 5.55], r: 0.88, inner: 1.5 },
};
// The crawlers keep their own tracks and get cleats running round them: [x, len, h, width, z].
export const CLEATS = { digger: [2.7, 7.3, 2.3, 1.7, -2.5], dozer: [2.6, 7.9, 2.7, 2.4, -2.15] };

const split = new WeakMap();   // one cut per painted shape

function cut(mesh, { z: axles, r, inner }) {
  const { geometry } = mesh, position = geometry.attributes.position, colour = geometry.attributes.color;
  mesh.updateMatrix();
  const solid = geometry.groups.length ? geometry.groups[0].count : position.count;
  const body = [], sides = [new Map(), new Map()];
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], mid = new THREE.Vector3();
  let inBody = 0;
  for (let i = 0; i < position.count; i += 3) {
    let axle = -1, side = 0;
    if (i < solid) {
      v.forEach((p, k) => p.fromBufferAttribute(position, i + k).applyMatrix4(mesh.matrix));
      mid.copy(v[0]).add(v[1]).add(v[2]).divideScalar(3);
      if (Math.abs(mid.x) > inner) {
        axle = axles.findIndex((z) => v.every((p) => Math.hypot(p.y - r, p.z - z) < r * 1.05));
        side = mid.x > 0 ? 1 : 0;
      }
    }
    if (axle < 0) {
      body.push(i, i + 1, i + 2);
      if (i < solid) inBody += 3;
      continue;
    }
    if (!sides[side].has(axle)) sides[side].set(axle, { points: [], colours: [] });
    const part = sides[side].get(axle);
    v.forEach((p, k) => {
      part.points.push(p.x, p.y - r, p.z - axles[axle]);
      part.colours.push(colour.getX(i + k), colour.getY(i + k), colour.getZ(i + k), 1);
    });
  }
  const rest = new THREE.BufferGeometry();
  rest.setAttribute('position', position);
  rest.setAttribute('color', colour);
  rest.setIndex(body);
  if (geometry.groups.length) {
    rest.addGroup(0, inBody, 0);
    rest.addGroup(inBody, body.length - inBody, 1);
  }
  rest.boundingBox = geometry.boundingBox;
  rest.boundingSphere = geometry.boundingSphere;
  // Every axle on a side wears the same wheel: the fullest cut of them.
  const wheels = sides.map((found) => {
    if (!found.size) return null;
    const best = [...found.values()].reduce((a, b) => (b.points.length > a.points.length ? b : a));
    let x = 0;
    for (let i = 0; i < best.points.length; i += 3) x += best.points[i] / (best.points.length / 3);
    for (let i = 0; i < best.points.length; i += 3) best.points[i] -= x;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(best.points, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(best.colours, 4));
    g.computeVertexNormals();
    return { geometry: g, x, at: [...found.keys()].map((i) => axles[i]) };
  }).filter(Boolean);
  return { rest, wheels };
}

// Splits mesh for set into its body and rolling wheels, added to group.
export function addRolling(group, mesh, set) {
  const spec = AXLES[set];
  if (!spec) return;
  if (!split.has(mesh.geometry)) split.set(mesh.geometry, cut(mesh, spec));
  const { rest, wheels } = split.get(mesh.geometry);
  mesh.geometry = rest;
  const material = [].concat(mesh.material)[0];
  const front = Math.max(...spec.z);
  for (const side of wheels) {
    const own = new THREE.InstancedMesh(side.geometry, material, side.at.length);
    own.userData.wheels = side.at.map((z) => ({ x: side.x, y: spec.r, z, r: spec.r, angle: 0, steer: 0, front: z === front }));
    own.castShadow = own.receiveShadow = true;
    own.frustumCulled = false;   // the wheels are moved before they are first drawn
    group.add(own);
  }
}
