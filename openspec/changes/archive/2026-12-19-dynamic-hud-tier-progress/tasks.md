## 1. HUD state and architecture calculations

- [x] 1.1 Extend HUD state with architecture-specific leading-card labels and values.
- [x] 1.2 Implement live weighted tier-grid progress for Bit, Cell, Chip, and Bank architectures.
- [x] 1.3 Include live partial visible-unit damage in global System RAM progress.
- [x] 1.4 Implement Cleared Banks count including pre-cleared Banks.

## 2. HUD rendering and localization

- [x] 2.1 Update the two leading HUD labels and values for all architecture modes.
- [x] 2.2 Preserve card #4 RAM Cleared behavior.
- [x] 2.3 Add English and Spanish System RAM and Cleared Banks labels.

## 3. Tests

- [x] 3.1 Add HUD state tests for Bit, Cell, Chip, and Bank architectures.
- [x] 3.2 Add UI tests for dynamic labels, values, bars, and preserved RAM Cleared behavior.
- [x] 3.3 Add localization catalog coverage for the new labels.

## 4. Release

- [x] 4.1 Update project version from `0.33.0` to `0.34.0` and release documentation.
- [x] 4.2 Run `pnpm typecheck`, `pnpm test:run`, and `pnpm build`.
