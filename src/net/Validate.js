// The other device is not trusted: what it says about looks and racing is checked before use.
// A part that fails is removed from the message, so the rest of it still counts.
const word = (v) => v == null || (typeof v === 'string' && /^[\w-]{1,24}$/.test(v));
const racing = (r) => !!r && !!r.type && word(r.type) && word(r.paint)
  && [r.track, r.travelled, r.side].every(Number.isFinite) && (r.y === undefined || Number.isFinite(r.y));

export function scrub(m) {
  for (const key of ['car', 'paint', 'driver', 'sticker', 'pet']) if (!word(m[key])) delete m[key];
  if (m.race !== undefined && !racing(m.race)) delete m.race;
  if (m.build !== undefined) {
    const parts = ['body', 'wheels', 'top'].filter((k) => Number.isInteger(m.build?.[k]) && m.build[k] >= 0 && m.build[k] < 10);
    m.build = Object.fromEntries(parts.map((k) => [k, m.build[k]]));
  }
  return m;
}
