# Brick City

3D brick driving game for a 4-year-old. Plain ES modules and vendored three.js, no build step.
Live from `main` on GitHub Pages: a merge to `main` is a release.

## Read first
- `SPEC.md`: what must keep working.
- `ARCHITECTURE.md`: where things are.
- `FEATURE_PROGRESS.md`: what is done and what is waiting on a vote.
- `.claude/rules/`: rules for each area, loaded when you touch its files.

## Commands
- `npm test`: logic tests and offline-file check. Cap long output with `| head -50`.
- `npm run playtest`: every screen at six sizes (needs Playwright).

## Always
- Small, targeted diffs. Don't reformat untouched code.
- New game files go in the offline list in `sw.js`, and the cache name goes up.
- No words over the play area. Phone speed comes first.
- The repository is public: no personal details, keys or secrets.
- Surgical edits: read first, change only what the task needs, no new abstraction nobody asked for.
