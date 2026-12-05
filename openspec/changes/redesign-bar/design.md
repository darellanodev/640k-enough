## Context

The game currently shows a 4-card HUD (`Bits left`, `RAM cleared`, `Sector`, `CPU Cycles`) plus a full-width global progress bar (`src/UI.js`, `index.html`, `src/style.css`). Progress is computed from total remaining bits (`TOTAL_BITS - bitsLeft`) and resets visually only by overall game progress, not by the active 512-bit screen. Internally a "sector" is one 512-bit grid (`BITS_PER_SECTOR = 512`, `TOTAL_SECTORS = 10240`).

The requested redesign keeps the same 4-column dark retro layout but reframes it around the memory hierarchy (Bank/Chip/Cell), makes progress local to the current Cell, and shows RAM cleared in KB. It also requires the Cell Cleared achievement to trigger at 512/512 before advancing.

## Goals / Non-Goals

**Goals:**
- Present current-cell progress as the primary HUD feedback (`X / 512` + local bar).
- Present location as memory hierarchy plus global cell index, clickable-ready for a future map.
- Present cumulative RAM cleared as `X.X / 640 KB`.
- Preserve CPU Cycles card behavior/value.
- Make cell completion observable (512/512) and trigger Cell Cleared before sector advance.

**Non-Goals:**
- No memory map UI or navigation feature.
- No save format change.
- No gameplay/balance changes to bits, rewards, or upgrades.
- No new dependencies.

## Decisions

### 1. Derive cell/location values from existing sector index
- Decision: Compute hierarchy from `sectorIndex = sector - 1` (0-based): `bank = floor(sectorIndex / 1024)`, `chip = floor((sectorIndex % 1024) / 16)`, `cell = sectorIndex % 16`, global `sectorIndex + 1 / 10240`.
- Rationale: Uses existing authoritative sector counter; no new persisted state.
- Alternative: Store bank/chip/cell in save/game state. Rejected because it duplicates derivable data and risks drift.

### 2. Use grid remaining bits for local progress
- Decision: `cellDestroyed = BITS_PER_SECTOR - grid.remaining`; bar percent `cellDestroyed / BITS_PER_SECTOR * 100`; label `cellDestroyed / 512`.
- Rationale: Matches actual on-screen state and updates on every bit break.
- Alternative: Keep global progress bar. Rejected by product request.

### 3. Show RAM cleared as accumulated KB
- Decision: `ramKb = (TOTAL_BITS - bitsLeft) / 8192` (8 bits per byte, 1024 bytes per KB), display `X.X / 640 KB`.
- Rationale: Aligns with 640 KB fantasy and existing total-bit accounting.
- Alternative: Keep percent. Rejected by product request.

### 4. Make LOCATION a semantic button-like element without behavior
- Decision: Render LOCATION as a clickable-ready control (`button` or link-styled element with disabled/no-op hook point) styled like current stat value.
- Rationale: Satisfies "prepared as clickable element for future map" with accessible semantics.
- Alternative: Plain div with click handler later. Rejected because semantics are weaker.

### 5. Defer advance by one frame at exact cell completion
- Decision: When a bit clear makes `grid.cleared` true, set a pending cell-complete state, emit a final HUD state showing 512/512 and full local bar, record/check Cell Cleared achievement, then advance to next sector on the next tick/frame before normal play continues.
- Rationale: Satisfies "show 512/512" and "trigger Cell Cleared before advancing to next Cell" without changing save format.
- Alternative: Record achievement then immediately regenerate grid (current behavior). Rejected because UI never presents 512/512 and state mutates before the completion moment is visible.
- Alternative: Delay with timer. Rejected; frame/tick-based transition is deterministic and minimal.

### 6. Keep CPU Cycles logic untouched
- Decision: Only relabel/reposition the existing cycles stat; keep `state.cycles` source and formatting path.
- Rationale: Explicit requirement.

## Risks / Trade-offs

- [Completion timing changes input feel] → Keep delay to one frame/tick and block duplicate completion triggers while pending.
- [Off-by-one in hierarchy labels] → Add/adjust tests or manual checks for first cell (`B00 › C00 › CELL 00`, `Cell 1 / 10,240`) and boundaries (cell 15 -> next chip/bank).
- [HUD crowding on small screens] → Preserve existing responsive 2-column breakpoint and use compact secondary text for global index.
- [Color consistency] → Reuse existing palette variable or `#10b981` only for the local bar fill as requested; keep dark background.

## Migration Plan

1. Update HUD markup/styles for 4-card content and local progress placement.
2. Extend UI render state with cell/local values and location strings.
3. Adjust game completion flow to emit 512/512, fire Cell Cleared, then advance.
4. Manually verify first cell, mid cell, completion transition, and post-load state.
5. Rollback: revert the UI/Game/layout commit; no data migration needed.

## Open Questions

- Label style: `B00 › C00 › CELL 00` (compact, matches example) vs `BANK 0 · CHIP 0 · CELL 0` (more explicit). Default to compact unless product owner prefers verbose.
- Whether the location control should be a disabled `<button>` now or an `<a>`/button with a no-op handler for future wiring.