## Context

Chip completion currently advances silently in `Game.advanceSector()`. The game already has a fixed-pool `Effects` system, top-right achievement toasts and bottom-left tip cards, and a config-driven Web Audio `SOUND` catalog. The logical canvas is 960 x 600 and is scaled responsively inside the left `.screen` area.

The agreed direction is a reusable top-left toast anchored to the actual canvas bounds, one small fixed-pool pixel confetti burst per toast appearance/update, and a short `chipCleared` sound. Offline progress, saved-game loading and debug shortcuts must stay silent and free of toasts and confetti.

## Goals / Non-Goals

**Goals:**

- Emit Chip completion data for every active-play Chip except the final Chip at sector 10,240.
- Show a single top-left toast card inside the canvas frame with Bank/Chip identity, Bank progress bar, bits label and next destination in English and Spanish.
- Update the same card and restart its timer when another Chip completes while visible, and hide it automatically after a configurable duration.
- Launch one short-lived, fixed-pool square-pixel confetti burst near the top-left of the canvas on each toast appearance/update.
- Play a distinct short `chipCleared` sound through the existing sound system, respecting mute and limits.
- Keep offline, loading and debug paths free of toasts, sounds and confetti.
- Add unit tests, documentation and a MINOR version bump to `0.27.0`.

**Non-Goals:**

- No pausing or resetting pulses, no required click, no balance or price changes.
- No new dependencies or audio/image assets.
- No save format changes.
- No changes to the final victory sequence or existing achievement/tip toast behavior.

## Decisions

### Event trigger and data flow

Add `ChipClearedEvent` to `src/types.ts` because it crosses `Game`, `main` and `UI`. It contains `bank` (0-9), `chip` (0-63), `bankChips` (1-64) and `totalKb` (1-640).

Add an optional `onChipCleared` constructor callback to `Game` after `onVictory`. In `Game.advanceSector(announceChip = true)`, before incrementing `state.sector`, compute Chip completion when `state.sector % MAP.cellsPerChip === 0` and `state.sector < TOTAL_SECTORS`. Derive:

- `bank = Math.floor((sector - 1) / MAP.cellsPerChip / MAP.chipsPerBank)` (using available map values; equivalent to 1024 sectors per Bank)
- `chip = Math.floor(((sector - 1) % (MAP.cellsPerChip * MAP.chipsPerBank)) / MAP.cellsPerChip)`
- `bankChips = chip + 1`
- `totalKb = sector / MAP.cellsPerChip`

The normal active-play path calls `advanceSector(true)`: emit callback, call `onSound('chipCleared')` through the existing callback, and launch confetti through `Game` requesting `effects.burstConfetti(...)`. `applyOffline`, `finishOffline` and `load` never call `advanceSector`; offline and load also clear transient effects/toast state through existing reset hooks. Debug `clearCellNow` calls `advanceSector(false)` so debug does not celebrate, and `completeDebugRun` remains excluded at the final sector.

Alternative considered: detect Chip completion in `update()` after `advanceSector`. Keeping it in the active transition path makes the exclusion of offline/load/debug explicit and keeps trigger tests close to existing `advanceSector` tests.

### Toast markup and placement

Wrap `#game-canvas` in a `.game-frame` in `index.html`. The frame gets the existing responsive width formula and `margin: 0 auto; position: relative;`; the canvas becomes `width: 100%; height: auto`. This guarantees the toast is anchored to the actual canvas top-left rather than the wider `.screen` area, and aligns the toast visually with the canvas-space confetti. Existing top-right achievement toasts and bottom-left tip cards remain positioned relative to `.screen` and are not moved.

Place one reusable `#chip-toast` inside `.game-frame` with `position: absolute; top: 12px; left: 12px; pointer-events: none;` and an opaque pixel card style using `var(--panel)`, hard 2px border, 3px hard shadow, zero radius and VT323 UI text. Keep `#toast-container` top-right and `#tip-container` bottom-left untouched. `z-index` keeps it above canvas content but under the frame edge visually.

The card markup contains the header with a small CSS pixel-art chip/memory icon, title, Bank progress track/fill, Chips text, percentage, bits text and next destination. CSS pixel icon uses hard-edged box-shadow/linear-gradient pixels with CSS variables, no image asset. The bank bar follows the existing progress bar spec (10px height, 1px border, green `--accent`/green fill, width transition 80ms linear).

`UI.showChipCleared(event)` stores the latest event for language re-render, fills the text via `i18n` interpolation and restarts one `setTimeout` using `CHIP_TOAST.durationMs`. The toast gets a visible class; a single timer removes it after duration. Updating while visible only replaces content and resets the timer, so there is always at most one toast. `UI.applyLanguage` re-renders the active toast if present. Reduced-motion CSS disables the toast slide transition and progress width transition without removing the feedback.

Alternative considered: dynamically creating toast DOM like achievements. A single static reusable element avoids extra DOM and makes in-place update/timer restart and language refresh simpler.

### Config constants

Add `CHIP_TOAST` in `src/config.ts` with `durationMs: 3500`, logical confetti origin near the canvas top-left, and confetti tuning. Add `SOUND.effects.chipCleared` with a short pleasant triangle/square-style arpeggio distinct from the sector sound and `minGap` around 0.1 so rapid late-game Chips do not spam voices. Use existing `SoundName = keyof typeof SOUND.effects`; `Sound.ts` needs no special route if the effect follows the existing `wave`/`notes` shape and limits.

### Confetti effects pool

Extend `Effects` with parallel preallocated arrays sized by `CHIP_TOAST.confettiMax` (e.g. 36, at least one burst of 24). `burstConfetti(x, y)` fills one burst of `confettiPerBurst` (24) particles using a round-robin cursor, overwriting oldest entries when full. Each particle gets a fan-shaped velocity from the top-left burst origin, short life around 1s, slight gravity, square size from config and a palette color index selected from `CHIP_TOAST.confettiColors` (existing phosphor green, cyan, yellow/star and light values sourced from `COLORS` references where available). No per-frame allocations or closures; update integrates gravity and position and deactivates expired particles; `draw` batches/sets fillStyle only for active particles and draws square pixels snapped to the grid; `clear()` zeroes confetti lifetimes along with existing pools.

Alternative considered: DOM confetti or CSS animation. Canvas `Effects` already owns pixel-particle drawing, respects the canvas architecture and keeps fixed-pool behavior testable.

### Internationalization

Add typed `chipToast` keys to both English and Spanish catalogs in `src/i18n.ts` (UTF-8 without BOM): header, title with Bank/Chip placeholders, Bank progress with done/total placeholders, percent, bits and next destination with Bank/Chip placeholders. Bank and Chip indices are padded to two digits when building interpolation values. Display text remains out of `config.ts`.

## Risks / Trade-offs

- [Canvas frame refactor changes responsive sizing] -> Keep the existing canvas width formula on `.game-frame`, make canvas width 100%, and verify desktop/mobile CSS including HUD and container offsets.
- [Late-game Chip completions can update the toast/confetti more often] -> Reuse one toast, restart its timer, cap confetti pool with round-robin reuse and apply `chipCleared` `minGap`/voice limits.
- [Callback signature change could break tests or callers] -> Add `onChipCleared` as an optional trailing constructor argument and update the existing test helper/main wiring once.
- [Confetti or toast leaks into offline/load/debug flows] -> Add explicit trigger tests for `applyOffline`, `finishOffline`, `load`, `clearCellNow`, `completeDebugRun` and `advanceDebugBank`, and pass `false` from debug sector advance.
- [Reduced motion users] -> Disable toast/progress transitions under `prefers-reduced-motion` while keeping concise feedback.

## Migration Plan

No save migration is required. Ship as `0.27.0` with README changelog/roadmap and DESIGN.md updates. Rollback is removing the callback/toast/confetti/sound additions and restoring the responsive style rule if needed.
