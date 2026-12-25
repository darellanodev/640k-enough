## Why

Excavation currently starts with an 18x14 cave and pulses, bypassing the intended
manual-opening phase, and its sidebar shop is not connected to Excavation cycles
or upgrades. The 1.3.0 change should make Excavation self-contained and playable
from a zero-pulse start.

## What Changes

- New Excavation runs start with an 8x6 centered cave and zero pulses.
- Manual contour mining earns CPU Cycles; the player can buy the first Normal
  Pulse at 20 cycles.
- Add an independent Excavation shop for applicable pulse types and upgrades:
  Normal/Blast/Piercing pulses, their damage/speed/size upgrades, and manual
  click size/bonus.
- Purchases spend Excavation cycles, raise levels and prices, apply effects, and
  spawn pulses in excavated cave cells.
- Persist Excavation upgrades/pulse state and restore them with the save.
- Hide the Classic Architecture tab or show it as not applicable during
  Excavation, and fix bottom HUD/control overlap.
- Update to 1.3.0 with regression tests and release notes.

## Capabilities

### New Capabilities

- `excavation-shop`: Independent Excavation purchases, affordability, effects
  and persisted upgrade/pulse state.

### Modified Capabilities

- `excavation-world-fog`: New-run starting cave dimensions change to 8x6.
- `excavation-hud-save`: Save format/state includes zero-pulse starts and
  Excavation shop/pulse persistence.
- `excavation-pulse-spawn`: Pulse spawning supports restored/purchased pulse
  types from zero-pulse starts.
- `excavation-mining-camera`: Manual mining and bottom Excavation UI layout
  integrate with the independent shop.

## Impact

- Excavation world, game and save modules; Excavation tests.
- Allowed UI integration in `src/main.ts`, `index.html` and `src/style.css`.
- `package.json`, lockfile and `docs/CHANGELOG.md`.
