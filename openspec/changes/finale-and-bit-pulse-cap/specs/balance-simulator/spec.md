## ADDED Requirements

### Requirement: Dynamic Bit-tier cap fidelity
The balance simulator SHALL apply the same Cell-driven Bit-tier caps as the game when purchasing `extraPulse` and `explosivePulse` for both the greedy bot and realistic human profiles, blocking purchases at the current effective cap while preserving purchases already above it.

#### Scenario: Bit upgrades respect the dynamic cap
- **WHEN** the simulator evaluates an `extraPulse` or `explosivePulse` purchase in the Bit tier
- **THEN** it rejects the purchase when the current level is at or above the effective dynamic cap for the simulator's completed Cells

#### Scenario: Cap rises as Cells complete
- **WHEN** the simulator finishes additional Bit Cells
- **THEN** the effective caps used for later shop evaluations rise using the shared config formulas

## MODIFIED Requirements

### Requirement: Updated balance analysis documentation
`docs/balance-analysis.md` SHALL document the validated v0.35.0 release simulation results, profile parameters, per-tier breakdown, pulse-density targets, dynamic Bit-tier cap behavior, Bank finale tuning and the command to re-run `scripts/simulate-balance.ts`.

#### Scenario: Reviewing late-tier balance audit
- **WHEN** a developer reads `docs/balance-analysis.md`
- **THEN** they find measured results for the validated v0.35.0 release, realistic-human late-tier pulse counts, per-tier pacing, dynamic Bit-tier cap effects, Bank finale results, and reproducible run instructions.
