## Context

The game currently generates a dense 32x16 grid (`GRID.rows=16`, `GRID.columns=32`) with one `BitBlock` per cell (512 blocks). `Grid` stores blocks in row-major dense order and assumes `rows*cols === BITS_PER_SECTOR`. Save format 4 persists 512-char `bits/health/maxHealth` strings in that same dense order plus shields. The Memory Map cell view and `Game.getMemoryMapData()` also assume a dense 32x16 (512) bit list.

The requested change introduces 10 visual patterns (32x24, 512 `#` active + `.` holes), selected cyclically per global Cell index. Active bit count remains 512, so progression, rewards, achievements, and HUD semantics stay bit-based. The user confirmed: keep dense active-bit list + spatial lookup, move patterns to `src/data/patterns.json`, bump save to format 5, migrate formats 1-4 by preserving meta/progression and regenerating current Cell, make shields require active `#` cells, and update docs.

## Goals / Non-Goals

**Goals:**
- Render distinct Cell silhouettes using cyclic 32x24 patterns while preserving 512 active bits per Cell.
- Keep pulse/block/click/shield behavior deterministic and compatible with existing rules (natural bounces, pulse types, damage/rewards).
- Preserve player progression on old saves (sector/cycles/upgrades/achievements) with a safe format-5 migration.
- Make memory-map cell mini-grid represent patterned holes vs live/destroyed active bits.
- Keep responsibilities separated (canvas drawing vs UI/DOM, Save as only localStorage owner).

**Non-Goals:**
- No change to total campaign size (`TOTAL_SECTORS`, 640KB total bits) or bit scoring model.
- No new gameplay mechanic beyond patterned layouts and required shield placement constraint.
- No attempt to perfectly remap old format 1-4 partial cell bit positions into new pattern coordinates.
- No audio/asset pipeline changes.

## Decisions

### 1. Separate active-bit state from spatial layout
- **Decision:** `Grid` keeps `blocks` as a dense array of 512 active `BitBlock`s in pattern scan order (`#` row-major) and adds `cells` as a 32x24 spatial lookup (`BitBlock|null`) indexed by visual row/column.
- **Rationale:** Preserves existing invariants for `remaining`, rewards, serialization, and HUD (`/ 512`) while allowing holes (`null`) for collisions/clicks/drawing.
- **Alternatives considered:** Dense 768 blocks with inactive placeholders (complicates remaining/serialization and hit logic); sparse-only blocks without stable active order (makes save/restore fragile).

### 2. Pattern source and selection
- **Decision:** Move pattern JSON to `src/data/patterns.json` and import it from `Grid.js`. Select by `patterns[(sector - 1) % patterns.length]`.
- **Rationale:** Keeps data in a clear data folder and makes selection deterministic per Cell/sector.
- **Alternatives considered:** Keep in `src/patterns.json` (works but less organized); encode patterns in JS (harder to edit/inspect).

### 3. Generation and health assignment
- **Decision:** During `generate(sector)`, iterate selected pattern rows/cols; for `#` create a block at computed x/y, random value `Math.random() < 0.5 ? 0 : 1`, health via existing `rollHealth(sector)`, push into `blocks` and assign to `cells`; for `.` assign `null`. `remaining` becomes `blocks.length`.
- **Rationale:** Meets requested random 0/1 assignment and preserves existing protected-bit probabilities.
- **Alternative:** Reuse previous random-value helper only if identical; direct check keeps intent explicit.

### 4. Collision/click/draw use spatial cells
- **Decision:** `blockAt`, `blocksInArea`, and collision lookup resolve by visual cell index into `cells`. Null means empty hole (no hit). Drawing/hover iterates active blocks (or cells) using real block positions.
- **Rationale:** Holes become passable without special-case coordinates; click patterns still map to grid coordinates naturally.
- **Alternative:** Filter by scanning `blocks` for bounds (O(n) per query, unnecessary).

### 5. Shield placement constrained to active pattern cells
- **Decision:** Shield candidate rectangle is valid only when in bounds/margins, non-overlapping, uncovered, and every covered `cells[idx]` is a non-null active block. If no candidate found, place no shield.
- **Rationale:** Prevents shields floating over holes and matches user confirmation.
- **Alternative:** Allow any in-bounds rectangle (breaks visual/logic coherence).

### 6. Save format 5 + safe migration
- **Decision:** Bump `SAVE.format` to 5. Format 5 stores active-bit strings (`bits/health/maxHealth`) length 512 in pattern scan order plus shields/counters/levels/achievements as before. Loader accepts 1-5.
- **Migration:** For format 1-4, accept/normalize metadata, preserve `sector/cycles/levels/achievements`, then regenerate current Cell with `grid.generate(sector)` (fresh 512 active bits/pattern/shields) instead of restoring dense 16x32 bit layout. For format 5, restore exact active bits by replaying pattern scan order.
- **Rationale:** Avoids impossible 16x32 dense -> 24x32 patterned per-bit remap while preserving meaningful progression.
- **Alternatives considered:** Hard-reset all progress (bad UX); complex best-effort remap (high risk, low value).

### 7. Memory map cell encoding for 32x24
- **Decision:** `Game.getMemoryMapData()` returns 768-length `currentBits` in row-major visual order using distinct states: hole (`-2`), destroyed active (`-1`), live active `0`, live active `1`. `MemoryMap.drawBits` renders hole as background/empty-map hole color and destroyed active as empty-cell color (distinct), live bits as existing 0/1 colors. UI destroyed count uses active destroyed entries (`-1`) and still displays `/ 512`.
- **Rationale:** Preserves silhouette visibility and satisfies "distinguish hole vs active/destroyed".
- **Alternative:** Reuse -1 for both hole and destroyed (loses required distinction).

### 8. Docs/version
- **Decision:** Update README/AGENTS/DESIGN to 32x24 visual grid, 512 active bits, cyclic patterns, and save format 5 migration notes. Bump minor version (`0.11.0` -> `0.12.0`) and changelog/roadmap.
- **Rationale:** Required by repo workflow for new roadmap feature.

## Risks / Trade-offs

- [Old-save current-cell progress lost on migration] → Preserve sector/cycles/upgrades/achievements; regenerate only current cell; document in changelog/spec.
- [Pattern/data mismatch breaks counts] → Validate pattern dimensions/count at load/generation (dev-safe guard) and keep tests/checks for 512 active cells.
- [Shield scarcity on sparse patterns] → Allow no-shield sectors; keep first-sector "attempt" but not forced impossible placement.
- [Memory map color ambiguity] → Use explicit encoding for hole vs destroyed active; adjust only if existing palette lacks contrast.
- [Performance regression from larger grid] → Keep spatial lookup array and existing cached grid redraw/dirty behavior; no per-frame allocations.

## Migration Plan

1. Add `src/data/patterns.json` and switch Grid import.
2. Update config/grid/map/save constants and Grid generation/restore logic.
3. Update Game save/load/map data and UI/MemoryMap rendering.
4. Update Shield placement validation for active cells.
5. Update docs + version/changelog.
6. Run tests/build; manually sanity-check pattern cycle, holes passable, shields on `#`, save migration/load.

Rollback: revert code/data/docs/version changes together; format 5 saves would be incompatible with older code (acceptable for dev branch, note in changelog).

## Open Questions

- None blocking. User confirmed the key migration and representation decisions.
