## 1. Configuration and types

- [ ] 1.1 Add `ChipClearedEvent` to `src/types.ts` with Bank index, Chip index, Bank Chip count and global KB progress
- [ ] 1.2 Add `CHIP_TOAST` timing, origin and confetti pool/burst/color constants to `src/config.ts` using existing palette values
- [ ] 1.3 Add the `chipCleared` effect to `SOUND.effects` in `src/config.ts` with short pleasant notes and gap/voice settings

## 2. Game trigger and exclusions

- [ ] 2.1 Add the optional trailing `onChipCleared` callback to `Game` and emit it from active-play `advanceSector` for every 16-sector Chip completion except sector 10,240
- [ ] 2.2 Report the `chipCleared` sound and launch one confetti burst on the same active-play event without pausing or resetting pulses
- [ ] 2.3 Suppress Chip callback, sound and confetti for offline progress, saved-game loading and debug shortcuts, including final victory paths

## 3. Effects confetti pool

- [ ] 3.1 Add a fixed preallocated confetti pool and one-shot `burstConfetti` fan burst near the top-left canvas origin
- [ ] 3.2 Update confetti with gravity and lifetime, draw snapped square pixel particles from the config palette and clear them on `clear()`
- [ ] 3.3 Ensure confetti uses no per-frame allocations or unbounded pool growth

## 4. Toast markup, styling and UI

- [ ] 4.1 Wrap the canvas in a responsive `.game-frame` in `index.html` and add the single top-left reusable Chip toast card markup with pixel-art chip icon and Bank progress bar
- [ ] 4.2 Add hard-edged pixel-art toast, icon, progress bar and reduced-motion styles to `style.css` without overlapping HUD, achievement toasts or tip cards
- [ ] 4.3 Add English and Spanish `chipToast` strings to `src/i18n.ts` in UTF-8 without BOM
- [ ] 4.4 Implement `showChipCleared` in `UI.ts` to render Bank/Chip/progress/bits/next text, update in place and restart the auto-hide timer, and refresh text on language change
- [ ] 4.5 Wire `Game.onChipCleared` to `UI.showChipCleared` in `src/main.ts`

## 5. Tests and documentation

- [ ] 5.1 Add Game tests for every sixteenth-Cell trigger data, final-Chip exclusion and offline/load/debug suppression
- [ ] 5.2 Add Effects tests for confetti burst creation, lifetime cleanup, pool reuse and `clear()`
- [ ] 5.3 Add UI and i18n tests for the toast card content, last-Chip-of-Bank formatting, in-place updates without stacking and auto-hide timing
- [ ] 5.4 Update `README.md` and `DESIGN.md` to document the Chip cleared toast, sound and confetti, and fix stale title badge documentation if present
- [ ] 5.5 Bump the version to `0.27.0` and update changelog/roadmap entries
- [ ] 5.6 Run `pnpm typecheck`, `pnpm test:run` and `pnpm build`
