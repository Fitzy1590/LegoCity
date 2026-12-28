// The long haul trucks as plain data, with no imports, so sizes, sounds and tests can read it.
// name: the garage button. cab, color, engine pitch, action button, and trailers as [load, length].
const hauler = (name, cab, color, trailers, action) => ({ name, cab, color, trailers, action });
export const HAULERS = {
  semi: hauler('SEMI', 'bonneted', 'red', [['freight', 28]], 'lights'),
  fridge: hauler('FRIDGE TRUCK', 'cabover', 'blue', [['fridge', 28]], 'crates'),
  bdouble: hauler('B-DOUBLE', 'cabover', 'green', [['curtain', 17], ['curtain', 26]], 'crates'),
  cattletrain: hauler('CATTLE TRAIN', 'bonneted', 'blue', [['cattle', 26], ['cattle', 26], ['cattle', 26]], 'moo'),
  fueltrain: hauler('FUEL TRAIN', 'bonneted', 'yellow', [['fuel', 24], ['fuel', 24], ['fuel', 24]], 'spray'),
  oretrain: hauler('ORE TRAIN', 'bonneted', 'orange', [['ore', 20], ['ore', 20], ['ore', 20]], 'ore'),
  graintrain: hauler('GRAIN TRUCK', 'cabover', 'white', [['grain', 19], ['grain', 24]], 'grain'),
  logtruck: hauler('LOG HAULER', 'bonneted', 'green', [['logs', 26]], 'logs'),
  cartransporter: hauler('CAR CARRIER', 'cabover', 'purple', [['cars', 32]], 'lights'),
  lowloader: hauler('HEAVY HAUL', 'bonneted', 'black', [['lowloader', 32]], 'lights'),
};
