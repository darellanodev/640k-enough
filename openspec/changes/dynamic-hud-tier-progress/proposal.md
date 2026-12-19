## Why

At higher architecture tiers, the fixed first two HUD progress cards can describe units that are not being damaged as a whole, making them frozen or misleading. The HUD needs to represent the active memory scope dynamically while preserving the established Bit-tier and RAM-cleared behavior.

## What Changes

- Adapt the two leading HUD progress cards to the active architecture:
  - Bit: preserve Current Chip and Current Bank behavior.
  - Cell: preserve the labels while calculating both from live `tierGrid` health.
  - Chip: show Current Bank for the visible Bank and System RAM globally.
  - Bank: show System RAM and Cleared Banks.
- Calculate live tier progress from unit health and `spanSector * 512` weighted damage.
- Include live partial damage in the global System RAM percentage and format it to one decimal.
- Count cleared Banks including Banks completed before the active board.
- Add English and Spanish labels for System RAM and Cleared Banks.
- Preserve card #4, RAM Cleared, and add tests for all architecture modes and localized labels.
- Update the project from `0.33.0` to `0.34.0`.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `hud-memory-hierarchy`: The leading two HUD cards become architecture-dependent and can show live tier health, global RAM, or cleared-Bank counts.
- `internationalization`: Add bilingual labels for System RAM and Cleared Banks.

## Impact

- HUD state and presentation: `src/Game.ts`, `src/types.ts`, `src/UI.ts`, `index.html`, and `src/style.css`.
- Translations: `src/i18n.ts`.
- Architecture health source: `src/TierGrid.ts`.
- Tests covering HUD state/UI behavior and locale catalogs.
- Version metadata and release documentation for `0.34.0`.
