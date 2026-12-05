## Why

The top HUD still uses the old flat "SECTOR / BITS LEFT / %" language and a global progress bar, which no longer matches the game's 640 KB memory metaphor. Players need immediate feedback for the current screen (the active Cell) while keeping the overall RAM progress and CPU Cycles visible.

## What Changes

- Redesign the 4-column header stats bar (same dark retro layout) to show `CURRENT CELL`, `LOCATION`, `RAM CLEARED`, and `CPU CYCLES`.
- Replace the global progress bar with a current-cell progress bar that fills from 0% to 100% across the active Cell's 512 bits and resets on the next Cell.
- Show current-cell destroyed bits as `X / 512` and RAM progress as accumulated `X.X / 640 KB`.
- Replace `SECTOR` with memory hierarchy location (`B00 › C00 › CELL 00`) plus secondary global index `Cell X / 10,240`; make the location block clickable-ready for a future map.
- Keep the CPU Cycles counter behavior and value intact.
- Trigger the Cell Cleared achievement at the moment the active Cell reaches 512 / 512, before advancing to the next Cell.

## Capabilities

### New Capabilities
- `hud-memory-hierarchy`: Header HUD presents Cell/Bank/Chip memory progress and current-cell completion state.

### Modified Capabilities
- None.

## Impact

- Affected UI: `index.html`, `src/style.css`, `src/UI.js`.
- Affected game state/timing: `src/Game.js` (cell progress state and cell-clear/advance timing), possibly `src/Achievements.js` only if event wiring needs adjustment.
- Affected constants/formatting: `src/config.js` (if labels/format helpers are centralized).
- No save format change. No new dependencies.
