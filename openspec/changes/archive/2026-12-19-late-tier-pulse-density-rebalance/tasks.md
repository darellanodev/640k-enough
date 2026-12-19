## 1. Simulator fidelity

- [x] 1.1 Import and apply tier size damage in `scripts/simulate-balance.ts`.
- [x] 1.2 Apply tier-scaled manual click damage in the realistic human profile.
- [x] 1.3 Model Chip and Bank segmented quarter rewards exactly once per crossed quarter.
- [x] 1.4 Update human comfort caps and pulse-count reporting for Chip and Bank.

## 2. Late-tier rebalance

- [x] 2.1 Tune Chip and Bank extra-pulse prices/growth and validate 5–8 / 4–7 total pulse ranges.
- [x] 2.2 Compensate Chip and Bank base/upgrade damage and validate human pacing targets.
- [x] 2.3 Keep Bit and Cell upgrade definitions unchanged.

## 3. Tests and documentation

- [x] 3.1 Update `tests/Shop.test.ts` with validated late-tier prices and damage values.
- [x] 3.2 Update `docs/balance-analysis.md` and the simulator header with the validated simulation table.
- [x] 3.3 Update `README.md` changelog and roadmap for `0.31.0`.

## 4. Release metadata and verification

- [x] 4.1 Run `npm version 0.31.0 --no-git-tag-version` and verify lockfile metadata.
- [x] 4.2 Run targeted tests, typecheck and build.
- [x] 4.3 Run the balance simulator and confirm the human pacing targets.
