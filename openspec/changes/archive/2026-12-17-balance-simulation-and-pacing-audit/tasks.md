## 1. Balance Simulator Script

- [x] 1.1 Create `scripts/simulate-balance.ts` importing constants from `src/config.ts` and patterns from `src/data/patterns.json` with deterministic PRNG and real `dt = 0.05s` physics, shields, protected bits, achievements, shop pricing, and prestige multipliers.
- [x] 1.2 Implement the `Greedy Tier-Up` bot profile (`0.05s` evaluation, strict saving once unit requirements are met) and the `Realistic Human` profile (`20–25s` shop evaluation, varied tier upgrades, `~2.5 clicks/s` for the first `2.5 min` in `Bit`, and `~1.5 clicks/s` for `12s` on entering `Cell`, `Chip`, and `Bank`).
- [x] 1.3 Run `node scripts/simulate-balance.ts` across multiple seeds for `0`-Reboot and `1`-Reboot (`64 KB`, `128 KB`, `192 KB`, `256 KB`) scenarios for both profiles and record the output metrics.

## 2. Balance Analysis Documentation

- [x] 2.1 Update `docs/balance-analysis.md` with the `v0.28.3` simulation profiles, per-tier timing breakdown (`Bit` → `Cell` → `Chip` → `Bank`), `0`-Reboot vs `1`-Reboot prestige comparison, `v1.0.0` bottleneck diagnostics against the `60–90 min` target, and the command to re-run `scripts/simulate-balance.ts`.

## 3. Verification

- [x] 3.1 Run `pnpm typecheck`, `pnpm test:run`, and `git status` to verify that `src/`, `tests/`, and `package.json` are untouched and all checks pass.
