## Why

Excavation currently has only an isolated placeholder entry point and independent save. The 1.2.0 release needs the first playable, visual core of the mode so players can mine a massive map, understand the illuminated cave boundary, and navigate the world.

## What Changes

- Add an Excavation world of exactly 5,242,880 cells arranged as 2560 x 2048, with solid 0/1 bits and excavated 0 cells.
- Initialize a centered 18 x 14 starting room and one base pulse.
- Render the excavated area plus solid bits within a visible two-cell contour, with all remaining space kept dark.
- Add pulse collision and excavation, manual visible-contour mining, CPU Cycle rewards, particles and retro sound.
- Add camera pan, bounded zoom, center controls and pointer/touch separation between tap mining and drag panning.
- Add essential Excavation HUD controls and compact independent persistence.
- Add Excavation unit tests and release versioning for 1.2.0.

## Capabilities

### New Capabilities
- `excavation-world-fog`: Massive world representation, starting room, exact counts and two-cell illuminated contour.
- `excavation-mining-camera`: Pulse and manual mining, effects/sound, camera pan/zoom/center and input disambiguation.
- `excavation-hud-save`: Excavation HUD, independent compact save/load and 1.2.0 release metadata.

### Modified Capabilities
<!-- None: this change introduces an isolated mode without changing existing Classic spec requirements. -->
- None.

## Impact

- Excavation-local engine and save modules.
- Excavation tests under `tests/excavation/`.
- User-facing i18n keys may be added in `src/shared/i18n.ts` only for Excavation HUD copy.
- Shared modules may be used only without creating Excavation-to-Classic dependencies.
- `package.json`, `pnpm-lock.yaml` and `docs/CHANGELOG.md` for 1.2.0.
