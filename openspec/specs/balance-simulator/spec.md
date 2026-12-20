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

### Requirement: v0.30.0 combat fidelity
The balance simulator SHALL model the combat constants and formulas introduced in v0.30.0.

#### Scenario: Tier pulse size damage
- **WHEN** a tier pulse size upgrade is applied
- **THEN** the simulator SHALL apply the same size damage multiplier as `Shop.ts` and `SIZE_DAMAGE_PER_LEVEL`.

#### Scenario: Tier manual click
- **WHEN** the realistic human profile performs a tier manual click
- **THEN** the simulator SHALL apply `(CLICK_DAMAGE + clickBonus) * TIER_ARCHITECTURES[tier].pulse.damage * CLICK_ARCHITECTURE_FACTOR`.

#### Scenario: Segmented quarter rewards
- **WHEN** a Chip or Bank unit crosses a 25% health quarter
- **THEN** the simulator SHALL credit the corresponding micro-reward once and SHALL avoid paying it again.

### Requirement: Dynamic Bit-tier cap fidelity
The balance simulator SHALL apply the same Cell-driven Bit-tier caps as the game when purchasing `extraPulse` and `explosivePulse` for both the greedy bot and realistic human profiles, blocking purchases at the current effective cap while preserving purchases already above it.

#### Scenario: Bit upgrades respect the dynamic cap
- **WHEN** the simulator evaluates an `extraPulse` or `explosivePulse` purchase in the Bit tier
- **THEN** it rejects the purchase when the current level is at or above the effective dynamic cap for the simulator's completed Cells

#### Scenario: Cap rises as Cells complete
- **WHEN** the simulator finishes additional Bit Cells
- **THEN** the effective caps used for later shop evaluations rise using the shared config formulas

### Requirement: Updated balance analysis documentation
`docs/balance-analysis.md` SHALL document the validated v0.35.0 release simulation results, profile parameters, per-tier breakdown, pulse-density targets, dynamic Bit-tier cap behavior, Bank finale tuning and the command to re-run `scripts/simulate-balance.ts`.

#### Scenario: Reviewing late-tier balance audit
- **WHEN** a developer reads `docs/balance-analysis.md`
- **THEN** they find measured results for the validated v0.35.0 release, realistic-human late-tier pulse counts, per-tier pacing, dynamic Bit-tier cap effects, Bank finale results, and reproducible run instructions.
