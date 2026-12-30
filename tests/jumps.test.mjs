// Every big jump, flown with the same steps as Vehicle.update.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TALL, H, GRAVITY, SPEED, LANDING, flight, apex } from '../src/world/JumpMath.js';

for (const fps of [30, 60]) {
  test(`every big jump goes through its hoop and lands on clear ground at ${fps} frames a second`, () => {
    for (const [name, vy] of TALL) {
      const j = { vy, height: H, gravity: GRAVITY, speed: SPEED }, dt = 1 / fps;
      let y = H, up = vy, d = 0, hoop = null;
      while (y > 0 || up > 0) {
        up -= GRAVITY * dt;
        y += up * dt;
        d += SPEED * dt;
        if (hoop === null && d >= apex(j)) hoop = y;
        assert.ok(d < 1000, `${name} never lands`);
      }
      // The hoop's radius is 11: the car must pass well inside it.
      assert.ok(Math.abs(hoop - flight(j, apex(j))) < 5, `${name} misses its hoop`);
      assert.ok(d <= LANDING, `${name} lands ${Math.round(d)} past the lip; only ${LANDING} is kept clear`);
    }
  });
}
