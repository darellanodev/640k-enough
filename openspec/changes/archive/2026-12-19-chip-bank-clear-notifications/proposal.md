## Why

Players already get a toast, confetti, and a chime for every cleared Chip (1 KB), but clearing a whole Bank (64 Chips = 64 KB) has no distinct celebration. A more prominent Bank banner and a solemn four-note arpeggio make the 64 KB milestone feel rewarding without changing the existing Chip feedback.

## What Changes

- Detect Bank completion during active play (every 64th Chip, banks B00 through B08) and expose an `onBankCleared` event with the Bank index and total KB cleared.
- Add a single reusable, non-blocking Bank cleared banner anchored at the top-center of the game canvas, styled with the `--star` yellow accent, showing `BANK XX CLEARED // 64 KB` (EN) and `BANCO XX COMPLETADO // 64 KB` (ES).
- Replace the banner content and restart its timer when another Bank completes while it is visible, instead of stacking banners; auto-hide after the configured duration and re-render on language change.
- Add a synthesized four-note ascending `bankCleared` arpeggio to the existing Web Audio system, respecting mute and the sound limits.
- Keep Bank B09 (the final Bank, 640 KB) without a Bank banner or sound so it does not overlap the victory sequence; Bank feedback stays silent offline, during saved-game loading, and for debug shortcuts.
- Add no Bank confetti; the existing Chip toast, Chip sound, and Chip confetti stay unchanged.

## Capabilities

### New Capabilities

- `bank-cleared-notification`: Active-play Bank completion event, single top-center Bank banner lifecycle, localized copy, synthesized Bank sound and exclusions outside active play.

### Modified Capabilities

## Impact

- `src/types.ts`: new `BankClearedEvent` shared type.
- `src/config.ts`: `BANK_TOAST` duration and `SOUND.effects.bankCleared` sound data.
- `src/Game.ts`: Bank detection in the Chip cleared path and optional `onBankCleared` callback.
- `src/main.ts`: wires the Bank cleared callback to the UI.
- `src/i18n.ts`: English and Spanish `bankToast` copy with key parity.
- `src/UI.ts`: bank banner refs, show/render logic, timer, language refresh.
- `index.html` and `src/style.css`: bank banner markup and pixel-art styling.
- Tests (`tests/Game.test.ts`, `tests/i18n.test.ts`, `tests/UI.test.ts`), `DESIGN.md`, and `README.md` version/changelog/roadmap for 0.32.0.
