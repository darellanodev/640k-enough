## Why

Tier boards currently have fixed geometric layouts and do not use the ASCII art catalogs that have already been created for Cell, Chip and Bank units. Integrating those silhouettes gives each tier a recognizable pixel-art board while preserving open rebound space around the composition.

## What Changes

- Load and validate the tier ASCII catalogs (`cell-patterns.json`, `chip-patterns.json` and `bank-patterns.json`) when building tier boards.
- Replace fixed displayed layouts with global pattern silhouettes using the pattern's real dimensions; `#` positions create units and `.` positions remain empty holes.
- Select patterns deterministically: Cell from the current Chip index, Chip from the current Bank index, and Bank from the current Bank index.
- Center the selected board and add breathable perimeter margins (target 64–80 px where the available canvas geometry allows).
- Adapt tier-grid traversal, collision, click/highlight, shield and save/restore logic to sparse layouts.
- Preserve save format 14; no save-shape change is required.
- Add catalog/layout tests and run the standard typecheck, test and build validation.
- **BREAKING:** The rendered board dimensions and visual unit positions for non-Bit tiers will no longer follow the fixed 4×4, 8×8 and 5×2 layouts.

## Capabilities

### New Capabilities
- `tier-ascii-pattern-layout`: Validates and renders tier ASCII silhouettes, deterministic tier rotation and breathable board margins.

### Modified Capabilities
- `architecture-tiers`: Non-Bit board geometry is pattern-driven and sparse instead of fixed 4×4, 8×8 and 5×2 layouts.

## Impact

- Primary code: `src/TierGrid.ts`, `src/TierBlock.ts`, `src/config.ts` and `src/Game.ts`.
- Pattern data: `src/data/cell-patterns.json`, `src/data/chip-patterns.json` and `src/data/bank-patterns.json`.
- Save integration: `src/Save.ts` and tier-board save validation; format 14 remains accepted and restored deterministically.
- Tests: Tier grid/catalog tests and possibly save/game integration tests.
- Version/documentation: `0.36.1` to `0.37.0`, package metadata and `README.md`.
