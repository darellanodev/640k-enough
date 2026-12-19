## Context

The top HUD currently has fixed Chip and Bank progress cards backed by bit-sector calculations. Higher architecture boards aggregate multiple sectors or Banks into larger units, so fixed unit progress can remain unchanged while `tierGrid` health changes.

The implementation already has the active architecture, `tierGrid.units`, unit health/max health, and architecture sector spans. HUD state is assembled in `Game.ts` and rendered by `UI.ts`; translations are centralized in `i18n.ts`.

## Goals / Non-Goals

**Goals:**
- Make the two leading HUD progress cards architecture-aware.
- Include live partial `tierGrid` damage in tier and global RAM calculations.
- Preserve card #4 RAM Cleared behavior and the Bit-tier leading-card behavior.
- Keep labels and number formatting localized.
- Cover the behavior with focused tests and preserve the `0.34.0` version change.

**Non-Goals:**
- Change RAM Cleared card #4 behavior or tests.
- Change architecture progression, save formats, or unit health semantics.
- Introduce a new runtime dependency or alter the HUD layout beyond dynamic labels/content.

## Decisions

- Compute architecture-sensitive HUD values in `Game.getState()` and pass ready-to-render values to `UI.update()`, keeping HTML-only concerns out of `Game.ts` and architecture calculations out of `UI.ts`.
- Represent weighted unit damage as `(1 - health / maxHealth) * sectorsPerUnit * BITS_PER_SECTOR`. This makes partial and complete unit damage comparable across tiers.
- Derive completed/global progress from existing authoritative counters plus live damage for units in the active board only, avoiding a second independent source of truth for pre-board progress.
- Use architecture-specific card labels and values:
  - Bit: existing Current Chip and Current Bank calculations.
  - Cell: existing labels with live weighted board health.
  - Chip: Current Bank and System RAM.
  - Bank: System RAM and Cleared Banks.
- Count cleared Banks from completed Banks outside the active board plus units in the visible board whose health is zero or less.
- Keep System RAM as a one-decimal percentage but not as the card #4 RAM-cleared string.

## Risks / Trade-offs

- [Double-counting partial board damage] → Build global and tier totals from completed baseline progress plus only live damage for units not already counted complete.
- [Unit max-health changes or invalid health] → Clamp damage ratios to `[0, 1]` and rely on existing save validation.
- [Dynamic labels and stale data-i18n nodes] → Update both text and fill references through state labels or explicit i18n keys, and rerender on locale changes.
- [Tests coupled to fixed DOM structure] → Update existing UI fakes minimally and add targeted state/UI assertions.

