// The long haul trucks as plain data, with no imports, so sizes, sounds and tests can read it.
// name: the garage button. cab, color, engine pitch, action button, and trailers as [load, length, own colour (or the cab's)].
const hauler = (name, cab, color, trailers, action) => ({ name, cab, color, trailers, action });
// An extremely long road train: n of the same trailer.
const long = (n, ...trailer) => Array(n).fill(trailer);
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
  boxtrain: hauler('BOX TRAIN', 'big', 'white', [['containers', 22], ['containers', 22], ['containers', 22], ['containers', 22]], 'crates'),
  minetrain: hauler('RED MINE TRAIN', 'big', 'red', [['ore', 20], ['ore', 20], ['ore', 20], ['ore', 20]], 'ore'),
  stocktrain: hauler('STOCK TRAIN', 'big', 'blue', [['cattle', 24, 'yellow'], ['cattle', 24, 'yellow'], ['cattle', 24, 'yellow']], 'moo'),
  coldtrain: hauler('COLD TRAIN', 'highrise', 'white', [['fridge', 24, 'green'], ['fridge', 24, 'green']], 'crates'),
  nightowl: hauler('NIGHT OWL', 'highrise', 'black', [['curtain', 17, 'white'], ['curtain', 26, 'white']], 'lights'),
  redking: hauler('RED KING', 'highrise', 'red', [['curtain', 17], ['curtain', 26]], 'crates'),
  blackbull: hauler('BLACK BULL', 'tough', 'black', [['tarp', 28, 'dark']], 'lights'),
  bluestreak: hauler('BLUE STREAK', 'big', 'blue', [['mover', 30]], 'lights'),
  milktrain: hauler('MILK TRAIN', 'tough', 'grey', [['milk', 24, 'blue'], ['milk', 24, 'blue']], 'spray'),
  haytruck: hauler('HAY HAULER', 'bonneted', 'lime', [['hay', 20], ['hay', 24]], 'hay'),
  housemover: hauler('HOUSE MOVER', 'big', 'orange', [['house', 32]], 'lights'),
  boathauler: hauler('BOAT HAULER', 'highrise', 'purple', [['boat', 34]], 'lights'),
  megabox: hauler('MEGA BOX TRAIN', 'big', 'white', long(12, 'containers', 18), 'crates'),
  megaore: hauler('MEGA ORE TRAIN', 'big', 'red', long(12, 'ore', 16), 'ore'),
  megastock: hauler('MEGA STOCK TRAIN', 'tough', 'blue', long(10, 'cattle', 18, 'yellow'), 'moo'),
  megafuel: hauler('MEGA FUEL TRAIN', 'highrise', 'yellow', long(10, 'fuel', 18), 'spray'),
  rainbowtrain: hauler('RAINBOW TRAIN', 'big', 'purple', ['red', 'orange', 'yellow', 'lime', 'green', 'blue', 'purple', 'pink', 'red', 'orange', 'yellow', 'lime', 'green', 'blue'].map((c) => ['curtain', 16, c]), 'lights'),
};
