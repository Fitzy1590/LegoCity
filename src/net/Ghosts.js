// What the other player is doing that leaves their vehicle or figure: shots, boost flames, the web
// line and giant powers. Looks only: what they break arrives from their own device.
import * as THREE from 'three';
import { createWeapons } from '../fx/Weapons.js';
import { createArsenal, GUNS } from '../fx/Arsenal.js';
import { createBoosters } from '../fx/Boosters.js';
import { createPowers, BEASTS } from '../vehicle/Beasts.js';
import { MOMENTS } from '../fx/Voices.js';

export const ACTION = 1, MISSILE = 2, BOOST = 4;   // the buttons sent in each state message
const REACH = 400;   // further off than this nothing of theirs is drawn or heard

export function createGhosts(scene, { world, effects, traffic, enemies, friend }) {
  const cars = { get cars() { return traffic.cars; }, wreck() {} };
  const foes = () => enemies.foes;
  const weapons = createWeapons(scene, { world, effects, traffic: cars, ghost: true, baddies: () => ({ foes: foes(), hit: () => false }) });
  const arsenal = createArsenal(scene, { world, effects, traffic: cars, ghost: true, foes, hit: () => false });
  const boosters = createBoosters(scene);
  const powers = createPowers(scene, friend.walker, () => {}, true);
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1, 5).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  line.visible = line.frustumCulled = false;
  line.userData.debris = true;
  scene.add(line);
  const end = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

  // at: their last state message; held: their buttons; me: this player's position.
  function update(dt, at, held, me) {
    const near = friend.shown && at && Math.hypot(at.x - me.x, at.z - me.z) < REACH;
    const walking = friend.walker.group.visible;
    const bits = near && !walking ? held : 0;
    const car = friend.car, side = GUNS[car.state.type]?.side;
    weapons.update(dt, car, { action: !!(bits & ACTION), missile: !!(bits & MISSILE) });
    // In the sky battle either button is a gun.
    if (GUNS[car.state.type]?.ball) arsenal.update(dt, car, !!(bits & ACTION), !!(bits & MISSILE));
    else arsenal.update(dt, car, !!(bits & (at?.air ? ACTION | MISSILE : side ? MISSILE : ACTION)));
    boosters.update(car, !!(bits & BOOST));
    powers.update(dt, world, effects);
    const web = near && walking && Array.isArray(at.web) && at.web.length === 3 && at.web.every(Number.isFinite);
    line.visible = !!web;
    if (web) {
      line.position.copy(friend.walker.group.position).y += 4.5;
      end.fromArray(at.web).sub(line.position);
      line.scale.y = end.length();
      line.quaternion.setFromUnitVectors(UP, end.normalize());
    }
  }

  // Their giant used its special move.
  function power() {
    const giant = friend.shown && friend.walker.group.visible && friend.walker.size;
    if (!giant) return;
    MOMENTS.swoosh(0.4);
    if (Object.values(BEASTS).includes(giant)) powers.fire(giant, world);
  }

  const cloak = () => { if (friend.shown) arsenal.cloak(friend.car, friend.actions.abilities); };
  return { update, power, cloak };
}
