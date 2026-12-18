## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Updated balance analysis documentation
`docs/balance-analysis.md` SHALL document the validated release simulation results, profile parameters, per-tier breakdown, pulse-density targets, and the command to re-run `scripts/simulate-balance.ts`.

#### Scenario: Reviewing late-tier balance audit
- **WHEN** a developer reads `docs/balance-analysis.md`
- **THEN** they find measured results for the validated release, realistic-human late-tier pulse counts, per-tier pacing, and reproducible run instructions.
