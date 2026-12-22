# Design: LEGO City HUD (documented from current code)

## Palette
- Red #C91A09 (right arrow, brick)
- Yellow #F2CD37 (HORN, ramp, cabin)
- Blue #0055BF (left arrow, garage cars)
- Green #287F46 (GO, drive button)
- Amber #F59E0B (BOOST)
- Road #1B1D22, sky #7fc3f2 to #fff1d0

## Type
- system-ui, weight 800 for controls. 24px labels, 48px garage title.

## Touch targets
- Arrows 96px, action buttons 104px, HORN/BOOST 88px min. Corner buttons 60px.

## States
- Active: translateY(4px) with reduced shadow.
- Garage overlay: hidden attribute toggles it.
