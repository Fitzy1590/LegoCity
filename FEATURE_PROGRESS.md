# Feature Progress

The early build phases (blueprint, ramp, mock visual pass) are finished; see git history.
What must keep working is in `SPEC.md`.

## Vote, 2026-12-26
- [x] Black screen fixes itself (reload in place when the graphics context is lost)
- [x] No pause on first visits (mountains built ahead; other shaders were already warmed)
- [x] Faster start (quicker railway maths, module preload)
- [x] Automatic checks on every change (`.github/workflows/test.yml`)
- [x] Tidy old files
- [x] Token-saving skills (two installed; see `.claude/skills/README.md`)
- Not voted: AUTO GO, bigger buttons, calm setting, pointing hand, friend trip, boat transform, bigger car, bedtime ending, splitting big files.

## Vote, 2026-12-27
- [x] Name is Brick City (the web address still says LegoCity)
- [x] Train: opening the garage steps off
- [x] MULTIPLAYER label and paint dots fit
- [x] Carry on where you were
- [x] Rainbow paint trail, balloon pop, three saved builds
- Not voted: grown-up corner, coin shop, pointing hand, farm job.

## Still unchecked on real devices
- Phone frame rate, offline install, black-screen recovery on the handheld.

## Luke ask, 2026-12-28
- [x] FARM mode: pick a crop, plough, sow, water, harvest with the combine, truck it to the barn

## Luke ask, 2026-12-30
- [x] Race Car City: stunt-track town, four walled tracks, six toy racers, stars and cups

## Audit and clean-up, 2026-12-30
Checked with `npm test`, `npm run playtest` (six sizes) and a headless run of every game mode three times over.
- [x] Fixed: keys stuck down after switching window
- [x] Fixed: several firework shows could start at once over the finish line
- [x] Fixed: blank start when the browser blocks storage
- [x] Speed report hides join codes, caps its error list and records failed loads
- [x] One icon set, one font, obsidian panels, 3px focus ring
- [x] Screen stays on; controller and phone buzz; installed game keeps its saves
- Not checked on a real device: screen staying on, controller rumble, the new look.
