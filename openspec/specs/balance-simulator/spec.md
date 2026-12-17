# balance-simulator Specification

## Purpose

Define the deterministic balance simulation script (`scripts/simulate-balance.ts`) and its reproducible pacing audit output in `docs/balance-analysis.md`.

## Requirements

### Requirement: Deterministic balance simulation script
The repository SHALL include `scripts/simulate-balance.ts` executable via `node scripts/simulate-balance.ts` using constants from `src/config.ts` and patterns from `src/data/patterns.json` without modifying `src/` or `package.json`.

#### Scenario: Running the simulation script
- **WHEN** a developer runs `node scripts/simulate-balance.ts`
- **THEN** the script executes deterministic seeded simulations for both `Greedy Tier-Up` and `Realistic Human` profiles across `0`-Reboot and `1`-Reboot (`64 KB`, `128 KB`, `192 KB`, `256 KB`) scenarios and prints per-tier and total completion times.

### Requirement: Realistic human and greedy bot profiles
The simulator SHALL model both an optimal `Greedy Tier-Up` bot (`0.05 s` shop evaluation, strict saving once unit requirements are met) and a `Realistic Human` player (`20–25 s` shop evaluation, varied affordable tier upgrades, `~2–3 clicks/s` during the first `2–3 min` in `Bit`, and `~1–2 clicks/s` bursts for `10–15 s` upon entering `Cell`, `Chip`, and `Bank`).

#### Scenario: Comparing bot vs human pacing
- **WHEN** both profiles run from `0` to `640 KB` with `0` BIOS Chips
- **THEN** the output reports per-tier duration (`Bit`, `Cell`, `Chip`, `Bank`), cumulative time, and KB cleared at each tier transition for both profiles.

### Requirement: Updated balance analysis documentation
`docs/balance-analysis.md` SHALL document the `v0.28.3` simulation results, including profile parameters, per-tier breakdown, `0`-Reboot vs `1`-Reboot prestige comparison, `v1.0.0` bottleneck diagnostics against the `60–90 min` target, and the command to re-run `scripts/simulate-balance.ts`.

#### Scenario: Reviewing v0.28.3 balance audit
- **WHEN** a developer reads `docs/balance-analysis.md`
- **THEN** they find measured `v0.28.3` timings for both profiles, optimal `1`-Reboot threshold analysis, bottleneck identification (`>15–20 min` stalls or `<2 min` tiers), and reproducible run instructions.
