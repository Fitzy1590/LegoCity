// Pirate raid: sail in firing the ship's cannons at the shore towers, moor at the jetty, fight the
// pirates off their chests and see off the captain. No countdown and nothing can be lost.
// ctx comes from Missions.js; ctx.pirates is world/Pirates.js.

export function startPirateRaid(ctx) {
  const { pirates, show, done, speak, lit, target, goal } = ctx;
  const isle = pirates.isles[0];
  pirates.setRaid(isle);
  ctx.onStop(() => pirates.setRaid(null));
  const out = isle.at(0, isle.r + 190);
  ctx.jumpTo({ x: out.x, z: out.z, heading: Math.atan2(-isle.ux, -isle.uz) });

  const chests = isle.chests.slice(0, pirates.GUARDED);
  const TOTAL = isle.towers.length + chests.length + 1;
  let stage = '', steps = -1;
  // Close by, the light beam would hide what it marks: only the arrows stay.
  const mark = (p) => target({ x: p.x, z: p.z, plain: Math.hypot(p.x - isle.x, p.z - isle.z) < isle.r });
  const say = (name, card, words) => {
    if (stage === name) return;
    stage = name;
    goal(card);
    speak(words);
  };

  return () => {
    const towers = pirates.towersLeft(), open = chests.filter((c) => c.lid).length, boss = isle.boss;
    const beaten = stage === 'boss' && boss.hp <= 0;
    const n = isle.towers.length - towers + open + (beaten ? 1 : 0);
    if (n !== steps) show(steps = n, TOTAL);
    if (towers) {
      say('towers', 'BLAST THE TOWERS', 'Pirate raid! Fire your cannons at the towers.');
      target(isle.towers.find((t) => t.hp > 0));
      lit(true);
    } else if (pirates.ashore !== isle) {
      say('dock', 'SAIL TO THE JETTY', 'The towers are down! Sail to the jetty and go ashore.');
      target(isle.at(0, isle.r + 38));
      lit(false);
    } else if (open < chests.length) {
      say('chests', 'TAKE THE TREASURE', 'Swing your sword at the pirates and open their treasure!');
      const next = chests.findIndex((c) => !c.lid);
      const guard = isle.pirates.find((p) => p.chest === next && !p.away);
      mark(guard || chests[next]);
      lit(!!guard);
    } else {
      if (stage !== 'boss') boss.hp = 5;
      say('boss', 'BEAT THE CAPTAIN', 'Here comes the pirate captain!');
      lit(true);
      if (boss.hp > 0) return mark(boss);
      lit(false);
      show(TOTAL, TOTAL);
      done('pirate', 'You beat the captain. All the treasure is yours!', 'TREASURE!');
    }
  };
}
