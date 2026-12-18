## 1. Config Rebalance

- [x] 1.1 Tune `CELL_ARCHITECTURE`, `CHIP_ARCHITECTURE`, `BANK_ARCHITECTURE`, and `cellPulse*` / `chipPulse*` / `bankPulse*` entries in `src/config.ts` while keeping `Bit` tier upgrades and `CELL_ARCHITECTURE.unlockCost` unchanged.
- [x] 1.2 Run `node scripts/simulate-balance.ts` iteratively until realistic human reaches `65–80 min` total (`Bit` `~6–9 min`, `Cell` `~20–26 min`, `Chip` `~14–20 min`, `Bank` `~14–20 min`) and greedy bot reaches `35–48 min` total (no tier `< 2 min` or `> 28 min`).

## 2. Tests and Documentation

- [x] 2.1 Update hardcoded architecture and `bankPulse*` assertions in `tests/Shop.test.ts` (`describe('Shop architecture rebalance')`) to match the validated `src/config.ts` values.
- [x] 2.2 Update `docs/balance-analysis.md` with the `v0.28.4` simulation results, prestige comparison, and pacing diagnosis.
- [x] 2.3 Bump version from `0.28.3` to `0.28.4` in `package.json` and `package-lock.json` (`npm version 0.28.4 --no-git-tag-version`), and update the changelog/roadmap in `README.md`.

## 3. Verification

- [x] 3.1 Run `pnpm typecheck`, `pnpm test:run`, and `pnpm build` and verify all checks pass.
