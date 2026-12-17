## Why

Clearing a full Chip (16 Cells = 8,192 bits) currently advances silently to the next Chip. Players only see a celebration for rare achievements, so regular progress through the 640 KB feels flat and late-game Chip completions are easy to miss.

## What Changes

- Add an active-play callback that reports every completed Chip with its Bank index, Chip index, completed Chips in the current Bank and global KB progress. The final Chip of the game is excluded because it already triggers victory.
- Show one reusable, non-blocking top-left toast card anchored to the game canvas, with the Chip header, Bank progress bar, bits count and next destination. A newer Chip updates the same card and restarts its timer instead of stacking.
- Launch one small square-pixel confetti burst near the toast whenever it appears or updates, with a short life and a fixed particle pool.
- Add a short, pleasant `chipCleared` sound effect that respects mute and the existing voice/gap limits.
- Add English and Spanish text for all new UI strings.
- Never play the Chip toast, sound or confetti for offline progress, saved-game loading or debug shortcuts.
- Document the toast and add tests for triggers, exclusions, confetti lifecycle and UI behavior.

## Capabilities

### New Capabilities

- `chip-cleared-toast`: Active-play celebration for every completed Chip, including trigger data, toast lifecycle, sound, confetti burst and offline/load/debug exclusions.

### Modified Capabilities

## Impact

- `src/config.ts`: toast timing, confetti pool/effect values and the `chipCleared` sound definition.
- `src/Game.ts`: new `onChipCleared` callback, trigger logic and active-play guard.
- `src/Effects.ts`: fixed-pool confetti burst, update, draw and clear.
- `src/UI.ts`, `index.html`, `style.css`: reusable top-left Chip toast and styling.
- `src/i18n.ts`: English and Spanish Chip toast strings.
- `src/Sound.ts`: no direct change expected; it consumes the new effect from `SOUND`.
- `src/main.ts`: wire the new Game callback to the UI.
- Tests, `README.md` and `DESIGN.md`. Version increases to `0.27.0` as a new roadmap feature.
