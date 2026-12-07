## Context

The game HUD is rendered by static markup in `index.html`, styled by `src/style.css`, and updated by `src/UI.ts` from a `HudState` object produced by `Game.getState()` (`src/Game.ts`). The HUD currently has 4 columns and shows `CURRENT CELL` as `destroyed / 512` plus a single green progress bar. Memory hierarchy constants already exist (`BITS_PER_SECTOR = 512`, `TOTAL_SECTORS = 10240`, `MAP.cellsPerChip = 16`, `MAP.chipsPerBank = 64`). The game reports state changes on bit destruction and other state transitions, so derived HUD values can update in real time without DOM or loop changes.

Constraints: preserve the dark-mode pixel UI (VT323, hard borders/shadows, green `#10B981` progress), keep location clickable and using the `›` separator, keep `RAM CLEARED`/`CPU CYCLES` behavior, no new dependencies, no save-format changes, and keep code changes small and aligned with existing module boundaries.

## Goals / Non-Goals

**Goals:**
- Show real-time Chip and Bank progress (text + bars) that advances on every destroyed bit and resets naturally at Chip/Bank boundaries.
- Expand the HUD to 5 scale-ordered columns while keeping the existing visual language and location interaction.
- Make finished-state display explicit: Chip `100.0%`, Bank `64.0 / 64 KB`, both bars full.
- Keep responsive layout readable at `max-width: 700px` using 2 columns (3 rows).
- Update `DESIGN.md` so the design reference matches the shipped HUD.

**Non-Goals:**
- No change to memory-map behavior, save/load schema, achievements logic, economy, sound, or canvas rendering.
- No new HUD animations beyond the existing bar width transition.
- No new runtime config system; only local derived constants/expressions needed for clarity.

## Decisions

### 1. Derive Chip/Bank progress from sector index + destroyed bits in the active Cell
- Decision: Compute progress in `Game.getState()` using existing state:
  - `sectorIndex = state.sector - 1`
  - `destroyedInCell = pendingAdvance ? BITS_PER_SECTOR : BITS_PER_SECTOR - grid.remaining` (0..512)
  - `bitsInChip = (sectorIndex % MAP.cellsPerChip) * BITS_PER_SECTOR + destroyedInCell` (0..8192)
  - `bitsInBank = (sectorIndex % (MAP.cellsPerChip * MAP.chipsPerBank)) * BITS_PER_SECTOR + destroyedInCell` (0..524288)
  - `chipPercent = bitsInChip / 8192 * 100`
  - `bankPercent = bitsInBank / 524288 * 100`
  - `bankKb = bitsInBank / 8192`
- Rationale: Uses the existing real-time state source (`grid.remaining`/`pendingAdvance`) and resets automatically on sector/chip/bank boundaries with no timers or extra state.
- Alternatives considered:
  - Track counters incrementally on each hit: rejected because it duplicates state and risks drift/reset bugs.
  - Compute in `UI.ts`: rejected because UI should remain presentation-only and `HudState` is the existing contract.

### 2. Replace Cell-specific HUD fields with Chip/Bank fields
- Decision: Change `HudState` to remove `cellProgress`/`cellPercent` and add `chipPercentText`, `chipPercent`, `bankProgressText`, `bankPercent`. Keep `locationPath`, `locationIndex`, `ramCleared`, and base game fields.
- Rationale: The data contract should reflect what the HUD renders; avoids dead fields and keeps `UI.ts` dumb.
- Alternatives considered:
  - Keep old fields for compatibility: rejected as unused internal surface area; no external consumers.

### 3. Reuse one generic progress-bar style for both bars
- Decision: Use the same track/fill structure and green `#10B981` styling for both bars (shared CSS classes, separate element ids). Keep the existing 80ms width transition.
- Rationale: Matches the current component pattern, preserves visual consistency, and minimizes CSS.
- Alternatives considered:
  - Distinct colors/styles per bar: rejected by request (strictly preserve defined aesthetic).

### 4. Fit 5 columns with spacing adjustments, not layout rework
- Decision: Change `.hud` to `repeat(5, 1fr)` and keep 2 columns at `max-width: 700px`. Make room by reducing HUD gap/padding slightly and tightening location text size/line-height so `B00 › C00 › CELL 00` stays on one line.
- Rationale: Smallest change that preserves the established panel look and confirmed responsive behavior.
- Alternatives considered:
  - Keep 4 columns and combine cards: rejected; conflicts with requested 5-column order.
  - Switch responsive to 1 or 3 columns: rejected; user confirmed 2 columns.

### 5. Finished state is covered by existing end-state values
- Decision: Rely on existing finished state (`sector === TOTAL_SECTORS`, grid empty/no pending advance) which naturally yields 100% / 64.0 KB. Verify with a manual/end-state check; add no special-case code unless verification shows otherwise.
- Rationale: Avoids conditional UI logic and keeps one source of truth.
- Alternative considered: Hardcode finished display when `state.finished`: rejected as duplicate logic.

## Risks / Trade-offs

- [Location text overflows in 5-column desktop layout] → Reduce HUD horizontal gap/padding and location font size slightly; verify at narrow desktop widths and 700px breakpoint.
- [Finished-state math off by one sector] → Verify end-of-game values explicitly (100.0% / 64.0 / 64 KB / full bars) during implementation.
- [Design guide drifts from implementation] → Update `DESIGN.md` in the same change and keep values/classes aligned with CSS/HTML.
- [Progress-bar class rename breaks selectors] → Update `index.html`, `src/UI.ts`, and `src/style.css` together and typecheck.

## Migration Plan

1. Update `HudState` and `Game.getState()` to emit Chip/Bank progress fields.
2. Update HUD markup and UI refs/update logic.
3. Update HUD CSS (5 columns, shared progress bars, location fit, responsive unchanged at 2 columns).
4. Update `DESIGN.md`.
5. Run `pnpm typecheck` and `pnpm test:run`; manually sanity-check live updates and finished state.
Rollback: revert the change set (no data migration).

## Open Questions

- None. The route separator (`›`), finished-state values, responsive 2-column layout, and `DESIGN.md` update are confirmed.
