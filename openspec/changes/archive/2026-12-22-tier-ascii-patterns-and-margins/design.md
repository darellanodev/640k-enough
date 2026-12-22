## Context

The project has three ASCII catalogs in `src/data/` and a generic `TierGrid` currently configured for fixed Cell 4×4, Chip 8×8 and Bank 5×2 boards. The catalogs use real pattern dimensions of 6×6, 8×12 and 4×7, contain holes (`.`) and active positions (`#`), and have exactly 16, 64 and 10 `#` positions respectively. Format 14 already serializes tier unit state, so pattern geometry must be reconstructed deterministically rather than stored as a changed save shape.

## Goals / Non-Goals

**Goals:**
- Render global pattern silhouettes for non-Bit tiers using catalog dimensions and `#`/`.` occupancy.
- Make deterministic pattern selection reproducible across generation and save restore.
- Preserve sparse-board combat, shields, input, save/restore and format 14 compatibility.
- Center boards with breathable perimeter space around the 960×600 canvas.

**Non-Goals:**
- Changing the Bit 32×24 pattern implementation or save format.
- Changing tier economy, pulse combat values or unit health/reward formulas except where sparse geometry requires routing updates.
- Adding a new save format or persisting pattern IDs.

## Decisions

- **Pattern-driven sparse geometry:** `TierGrid` will derive `columns`, `rows` and occupied positions from the selected ASCII pattern. It will create units only for `#`; `.` positions remain empty. Unit offsets will correspond to deterministic `#` scan order.
- **Deterministic selection:** Pattern catalogs rotate hierarchically by progression: Cell uses the current Chip index, Chip uses the current Bank index, and Bank uses its own index. The index calculation will not use random input.
- **Save compatibility:** Format remains 14. Generation will select and place the pattern before restore, then restore unit health/state by offset. The pattern is derived from progress and tier, not from save data.
- **Sparse traversal:** Replace assumptions of a complete rectangular `units` matrix with coordinate/offset lookup that supports holes. Collision, click/highlight, shields and neighbor/pattern areas must skip holes and use occupied unit coordinates.
- **Margins:** Layout will be centered and fitted within perimeter targets of approximately 64–80 px, using pixel snapping and available canvas dimensions. Exact tile/gap sizing will be constrained by the selected pattern dimensions and the 960×600 playfield.

## Risks / Trade-offs

- **Sparse-grid assumptions:** Existing TierGrid methods and tests assume complete boards. → Audit all coordinate-to-unit methods and add sparse-layout tests.
- **Pattern dimensions can make tiles small or irregular:** 8×12 Chip pattern needs enough visual area while retaining margins. → Fit by tile size while preserving PIXEL snapping and leave margins.
- **Save restores a board after geometry changes:** Old unit offsets may not correspond if pattern selection or scan order changes. → Centralize deterministic scan order and validate format 14 offsets against the selected pattern.
- **Hierarchy indexes may rotate patterns unexpectedly:** Progress boundaries differ by tier. → Document and test index formulas at board boundaries.

## Migration Plan

1. Add catalog validation and tests.
2. Introduce sparse pattern layout behind the existing tier grid flow.
3. Update save restore and tier transition call sites.
4. Run focused TierGrid/Game/Save tests, then typecheck/test/build.
5. Update version 0.37.0 and documentation.
Rollback is source-level: revert the change and restore fixed architecture layouts; format 14 remains compatible because no save shape change is introduced.

