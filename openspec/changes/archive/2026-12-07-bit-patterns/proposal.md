## Why

Cells are currently a uniform 32x16 block of 512 bits, which makes every level look the same. Introducing visual bit patterns gives each Cell a recognizable silhouette while keeping the core challenge (clear 512 active bits) intact and compatible with existing progression.

## What Changes

- Add a pattern catalog (`src/data/patterns.json`) with 10 visual Cell layouts (32 columns x 24 rows), each marking 512 active bit positions (`#`) and empty holes (`.`).
- Select the Cell pattern cyclically by global Cell index (`patterns[(globalCellIndex) % patterns.length]`) during sector generation.
- Expand the logical grid to 32x24 visual cells while keeping block size/gap and `BITS_PER_SECTOR = 512` active bits per Cell.
- Generate bit blocks only at `#` positions, assigning each active bit a random value (`0` or `1`) with existing value/health/reward rules; `.` positions remain empty and passable.
- Refactor grid state to separate active-bit storage (dense 512-bit list for progress/save/rewards) from spatial lookup (32x24 cells for collisions, clicks, drawing, shields).
- Constrain Shield placement to rectangles whose cells are active `#` cells and not covered; sectors may have no Shield when a pattern lacks a valid area.
- Update Memory Map cell view/data to 32x24 (768 positions) so holes, live active bits, and destroyed active bits are visually distinct, while Cell progress remains measured against 512 active bits.
- **BREAKING**: Bump save format to 5. Loading formats 1-4 migrates safely by preserving sector/cycles/upgrade levels/achievements and regenerating the current Cell with the new pattern layout (current-cell partial bit layout is not preserved).
- Update player-facing/docs text and versioning for the new 32x24 visual / 512 active-bit model.

## Capabilities

### New Capabilities
- `cell-bit-patterns`: Cyclic visual Cell patterns (32x24) that define 512 active bit positions and empty pass-through holes, with random 0/1 assignment per active bit.

### Modified Capabilities
- `shield-obstacles`: Shield generation/validation must require active patterned bit cells (`#`) rather than any in-bounds grid rectangle.
- `memory-map`: Cell-level map data/rendering changes from 32x16 dense bits to 32x24 patterned cells that distinguish holes, live bits, and destroyed active bits.
- `hud-memory-hierarchy`: HUD/map copy and counters remain 512-bit based but must align with patterned 32x24 Cells.

## Impact

- Affected code: `src/config.js`, `src/Grid.js`, `src/Game.js`, `src/Save.js`, `src/Shield.js`, `src/MemoryMap.js`, `src/UI.js`, `src/main.js` (load path compatibility), `src/data/patterns.json` (new location).
- Affected specs: `openspec/specs/shield-obstacles/spec.md`, `openspec/specs/memory-map/spec.md`, `openspec/specs/hud-memory-hierarchy/spec.md` (delta specs) plus new `cell-bit-patterns` spec.
- Save/state: save format 5 with migration for formats 1-4; old dense 16x32 current-cell layout is regenerated on migration.
- Docs/version: `README.md`, `AGENTS.md`, `DESIGN.md`, `package.json`/lockfile and changelog/roadmap version bump (minor feature).
