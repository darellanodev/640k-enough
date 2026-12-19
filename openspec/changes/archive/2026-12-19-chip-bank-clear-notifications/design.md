## Context

The game already celebrates every cleared Chip (16 Cells = 1 KB) with a top-left toast card, a 48-piece pixel confetti burst and a short `chipCleared` arpeggio. Clearing a full Bank (64 Chips = 64 KB) currently reuses only the last Chip celebration, so the 64 KB milestone has no distinct feedback.

Existing constraints that shape this change:

- `Game.ts` owns active-play detection and reports events and sound names through callbacks; it never imports `UI.ts`.
- `config.ts` holds all constants and balance/sound data; display text lives only in `i18n.ts` with EN/ES key parity.
- Only `UI.ts` touches the DOM, and only `Sound.ts` uses the Web Audio API.
- The Chip toast sits at the top-left of `.game-frame` (15px inset, 288px wide) for 13.5 seconds; achievement toasts sit top-right outside the frame and tip cards bottom-left.
- The final Cell (sector 10,240) is excluded from Chip notifications and runs the victory sequence instead.
- Debug shortcuts, offline progress and saved-game loading never emit Chip notifications.

## Goals / Non-Goals

**Goals:**

- Detect Bank completion (banks B00 through B08) during active play and expose it as a `BankClearedEvent`.
- Show a single reusable, non-blocking Bank banner at the top-center of `.game-frame`, styled with the `--star` yellow accent.
- Play a synthesized four-note ascending `bankCleared` arpeggio that respects mute, `minGap` and `maxVoices`.
- Keep the banner text localized in English and Spanish and refresh it on language change.
- Keep Bank feedback silent offline, on save load and for debug shortcuts.

**Non-Goals:**

- Changing the existing Chip toast, Chip sound or Chip confetti.
- Adding Bank confetti or any extra particle effects.
- Showing a Bank banner or sound for the final Bank B09 (victory sequence takes over).
- Saving or replaying pending Bank notifications across sessions.

## Decisions

### Detect Bank completion in the Chip cleared path

`Game.announceChipCleared(chipIndex)` already computes the Bank index and Chip index for every Chip cleared during active play. When `chip === MAP.chipsPerBank - 1` and the Bank index is below the last Bank (`MAP.banks - 1`), the game emits the new Bank event after the Chip event and reports the `bankCleared` sound. Placing the check there covers every architecture tier that already emits Chip events and automatically inherits the offline, save-load, debug and final-Chip exclusions.

Alternative considered: inspecting `state.sector % 1024` in `advanceSector` and `advanceTierBoard`. Rejected because it duplicates tier branching logic and risks double or missed events.

### Add a dedicated callback and event type

`Game` takes an optional `onBankCleared` callback after `onChipCleared`, and `BankClearedEvent` in `types.ts` holds `bank` (zero-based) and `totalKb` (cumulative KB cleared). This mirrors the existing Chip callback and keeps `Game.ts` independent from the UI.

### Reusable top-center DOM element

`index.html` adds a static `#bank-toast` element inside `.game-frame` after `#chip-toast`. `UI.ts` caches its refs, fills its single text line from `messages().bankToast`, toggles `.bank-toast-visible` and restarts one timer (`BANK_TOAST.durationMs` in `config.ts`) when a new Bank completes. The banner is absolutely positioned at the top-center with `pointer-events: none`, so it never blocks input. On narrow screens a media query moves it below the Chip toast to avoid overlap. Changing language re-renders the visible Bank banner the same way the Chip toast is refreshed.

Alternative considered: dynamically creating the banner in `UI.ts`. Rejected to match the static markup pattern used by the Chip toast and keep selectors simple.

### Priority four-note arpeggio

`SOUND.effects.bankCleared` uses a triangle wave with four ascending notes and `priority: true`, so the voice cap cannot drop it when it plays right after the three-note `chipCleared` chime. The Bank sound plays after the Chip sound, giving a layered "Chip then Bank" celebration on the 64th Chip.

### Top-center placement and animation

The banner uses the panel background, `--star` border and text, the same hard 3px offset shadow and a fade/translate transition that is disabled under reduced motion. It uses no confetti, honoring the agreed scope.

## Risks / Trade-offs

- [Bank and Chip banners overlap on narrow game frames] → Use a narrow-width media query that drops the Bank banner below the Chip toast.
- [Playing two sounds on the 64th Chip could exceed `maxVoices`] → Mark `bankCleared` as priority and keep `minGap` short enough to fire after the Chip sound.
- [A Bank event could fire for the final Bank on a tier board] → Explicitly guard with `bank < MAP.banks - 1`, matching the final-Chip exclusion.
- [Duplicate Bank events if both tiers and sector checks are added later] → Keep a single detection point in `announceChipCleared`.

## Migration Plan

No save format changes and no runtime migration are needed; the feature adds only active-play feedback. Rollback is removing the new callback, sound entry, UI element, styles and tests and restoring version 0.31.0.
