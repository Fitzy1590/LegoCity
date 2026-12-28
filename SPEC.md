# Brick City: Blocky Crash & Stunt, specification

What the game must keep doing. A change that breaks a line here is a regression.

## Product
- Free, ad-free 3D brick driving game (PWA) for a 4-year-old, with a grown-up nearby.
- Runs from GitHub Pages, installs to a phone or tablet, and plays offline once loaded.
- Phones (portrait and landscape), tablets and desktop browsers. Touch, keyboard and gamepad.

## Rules for every screen
- No words or pop-ups over the play area. Guidance is arrows, pictures and spoken mission goals.
- No fail states. Missions have no countdown; progress shows as dots and stars.
- The three-lines menu button is never hidden.
- There is no steering helper.
- Menu, game modes and garage open on six favourites; MORE (one press) shows the rest.
- Driving buttons show pictures (`src/ui/Icons.js`).
- Own designs for characters and art. Nothing that looks like another game's characters.

## Play
- Garage: pick, paint and dress a vehicle, then drive out.
- Free roam in a seeded, streamed city (`?seed=N` replays a map), with water, air, rail and mountains.
- Walking with heroes, horses and giants.
- Dragons (garage DRAGONS tab): ten rideable, wings flap, FIRE breathes flames, BOOM throws a flame ball that explodes.
- Free roam: rainbow paint behind land vehicles (menu PAINT turns it off) and balloons to drive into.
- The garage SAVED tab keeps three builds. The car starts next time where it was last driven.
- Game modes from the GAME MODES chooser; each ends on a shared end screen.
- Two players on two devices (`src/net/`).

## Performance
- Aim: 60 frames a second on a phone. Resolution, shadows and view distance adapt to frame time.

## Safety
- Messages from the other device are untrusted and checked before use.
- No accounts, no ads, no analytics, no secrets in the repository.

## Before shipping
- `npm test` (logic tests and offline-file check) and `npm run playtest` (needs Playwright) pass.
- The cache name in `sw.js` goes up and new game files are listed there.

## Art
- Models are built from bricks in code or baked from LDraw sets. No AI asset service (Luke chose this on 2026-12-26 after a
  Higgsfield review: its models carry colour in a texture, so smashing and garage paint would need conversion, and a
  published 9,170-triangle example was 3.6 MB against 90 KB for the game's fire engine).
