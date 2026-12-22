// Slow-motion replay: keeps the last few seconds of the player's vehicle, then plays them back
// from the side. The button shows for a while after a crash or a big jump.
const KEEP = 4;        // seconds recorded
const SPEED = 0.5;     // playback speed
const OFFER = 8000;    // ms the button stays up

export function createReplay(button, car, camera, effects) {
  let frames = [], clock = 0, playing = null, timer = 0;

  function offer() {
    if (playing) return;
    button.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => { button.hidden = true; }, OFFER);
  }
  // Call each driving frame. blast: [x, y, z, power] if something exploded this frame.
  function record(dt, blast) {
    clock += dt;
    frames.push({ t: clock, p: car.group.position.clone(), q: car.group.quaternion.clone(), blast });
    while (frames[0].t < clock - KEEP) frames.shift();
  }
  button.addEventListener('click', () => {
    if (frames.length < 2) return;
    button.hidden = true;
    const mid = frames[Math.floor(frames.length * 0.6)].p;
    playing = { t: frames[0].t, i: 0, side: mid.clone(), back: car.group.position.clone(), turn: car.group.quaternion.clone() };
  });
  function stop() {
    car.group.position.copy(playing.back);
    car.group.quaternion.copy(playing.turn);
    playing = null;
    frames = [];
  }
  // Returns false when there is nothing to play; otherwise it has posed the car and the camera.
  function play(dt) {
    if (!playing) return false;
    playing.t += dt * SPEED;
    while (playing.i < frames.length - 1 && frames[playing.i + 1].t <= playing.t) {
      const f = frames[++playing.i];
      if (f.blast) effects.explode(...f.blast);
    }
    const a = frames[playing.i], b = frames[playing.i + 1];
    if (!b) { stop(); return false; }
    const k = (playing.t - a.t) / (b.t - a.t || 1);
    car.group.position.lerpVectors(a.p, b.p, k);
    car.group.quaternion.slerpQuaternions(a.q, b.q, k);
    const p = car.group.position, turn = (playing.t - frames[0].t) * 0.35;
    camera.position.set(playing.side.x + Math.cos(turn) * 28, p.y + 50, playing.side.z + Math.sin(turn) * 28);   // high enough to clear roofs
    camera.lookAt(p.x, p.y + 4, p.z);
    effects.update(dt * SPEED, camera);
    return true;
  }
  return { record, offer, play, get playing() { return !!playing; }, cancel() { if (playing) stop(); button.hidden = true; frames = []; } };
}
