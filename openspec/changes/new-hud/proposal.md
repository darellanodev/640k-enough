## Why

The HUD currently shows `CURRENT CELL` (`X / 512`) as its smallest-scale progress metric, which duplicates the Cell-level detail already visible in the location/index and does not show how close the player is to finishing the current Chip (1 KB) or current Bank (64 KB). Players need real-time progress at those two memory-hierarchy scales to understand short- and mid-term advancement toward the 640 KB goal.

## What Changes

- Replace the `CURRENT CELL` HUD card with two real-time progress cards: `CURRENT CHIP` and `CURRENT BANK`, expanding the HUD from 4 to 5 columns ordered by scale (Chip, Bank, Location, RAM cleared, CPU Cycles).
- `CURRENT CHIP` shows Chip progress as a percentage with one decimal (for example `56.2%`) and a horizontal green `#10B981` progress bar. Progress is calculated continuously from destroyed bits in the active Chip (`bitsInCurrentChip / 8192`) and resets when the Chip completes.
- `CURRENT BANK` shows Bank progress as kilobytes with one decimal in `X.X / 64 KB` format (for example `2.6 / 64 KB`) and a second horizontal green `#10B981` progress bar. Progress is calculated continuously from destroyed bits in the active Bank (`bitsInCurrentBank / 524288`) and resets when the Bank completes.
- Keep `LOCATION` as the clickable memory-map control showing the current path with the `›` separator (`B00 › C00 › CELL 00`) and the secondary `Cell X / 10,240` line; adjust spacing/typography so the path fits on one line in the 5-column layout.
- Keep `RAM CLEARED` (`X.X / 640 KB`) and `CPU CYCLES` behavior/position (CPU Cycles remains the rightmost card).
- Define finished-game HUD state as: `CURRENT CHIP` = `100.0%` and `CURRENT BANK` = `64.0 / 64 KB`, with both bars full.
- Keep responsive HUD layout at `max-width: 700px` as 2 columns (3 rows) for readability.
- Update `DESIGN.md` to document the 5-column HUD, the two progress bars, and the finished-state display.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `hud-memory-hierarchy`: Replace Cell-destroyed counter/bar requirements with real-time Chip and Bank progress requirements; keep location format/behavior, RAM cleared, CPU Cycles, and Cell-cleared achievement timing.
- `design-system-doc`: Update the design guide to document the 5-column HUD layout and Chip/Bank progress bar component rules.

## Impact

- `index.html`: HUD markup changes from 4 to 5 stat cards and adds Chip/Bank value/bar elements.
- `src/types.ts`: `HudState` fields change to carry Chip/Bank text and percent values.
- `src/Game.ts`: `getState()` computes continuous Chip/Bank progress from the active sector and destroyed bits in the current Cell.
- `src/UI.ts`: HUD element refs and `update()` write the new Chip/Bank values and bar widths.
- `src/style.css`: HUD grid becomes 5 columns; progress bar styling is reused for Chip/Bank; location sizing/padding adjusted; responsive 2-column rule remains.
- `DESIGN.md`: HUD/layout/component documentation updated.
- No save format change, no new dependencies, no audio/canvas behavior changes.
