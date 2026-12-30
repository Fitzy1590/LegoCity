# Design: LEGO City HUD (documented from current code)

## Palette
- Red #C91A09 (right arrow, brick)
- Yellow #F2CD37 (HORN, ramp, cabin)
- Blue #0055BF (left arrow, garage cars)
- Green #287F46 (GO, drive button)
- Amber #F59E0B (BOOST)
- Road #1B1D22, sky #7fc3f2 to #fff1d0
- Panels #0B0E14, active #10B981, focus #00F2FE

## Type
- Plus Jakarta Sans (saved with the game; system-ui fallback), weight 800 for controls. 24px labels, 48px garage title.

## Touch targets
- Phones: arrows and pedals up to 96px (80px on short sideways screens), action buttons 60-88px, corner buttons 60px.
- Large screens: arrows and pedals 132px, action buttons 104px.

## States
- Active: translateY(4px) with reduced shadow.
- Garage overlay: hidden attribute toggles it.
