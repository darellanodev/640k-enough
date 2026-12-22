## 1. Catalog Validation

- [x] 1.1 Validate every tier pattern for uniform rows and exact `#` totals (16, 64 and 10).
- [x] 1.2 Add focused unit tests for catalog dimensions and `#` counts.

## 2. Pattern Selection and Sparse Layout

- [x] 2.1 Load the three tier ASCII catalogs in `TierGrid.ts`.
- [x] 2.2 Implement hierarchy-based deterministic pattern selection for Cell, Chip and Bank.
- [x] 2.3 Derive sparse board dimensions and unit coordinates from selected pattern rows and `#` positions.
- [x] 2.4 Center and fit pattern layouts within breathable perimeter margins on the 960×600 canvas.

## 3. TierGrid Integration

- [x] 3.1 Update TierGrid traversal and coordinate lookup for holes and sparse layouts.
- [x] 3.2 Update collision, click/highlight, area damage and shield routing for sparse units.
- [x] 3.3 Update TierBlock drawing/layout integration for pattern-derived unit geometry.
- [x] 3.4 Update Game tier-generation and transition call sites for pattern layouts.

## 4. Save and Restore Compatibility

- [x] 4.1 Keep save format 14 and validate deterministic pattern/offset reconstruction.
- [x] 4.2 Verify partially damaged and cleared units restore correctly after reload or tier switch.
- [x] 4.3 Add or adjust Save/TierGrid/Game tests for format 14 sparse boards.

## 5. Verification and Versioning

- [x] 5.1 Run focused TierGrid/Save/Game tests and resolve regressions.
- [x] 5.2 Run `pnpm typecheck`, `pnpm test:run` and `pnpm build`.
- [x] 5.3 Update `package.json`, `package-lock.json`, `README.md` changelog and roadmap to 0.37.0.
