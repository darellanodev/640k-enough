## MODIFIED Requirements

### Requirement: Tier upgrade transition
Purchasing a tier upgrade SHALL set `architectureTier` to the new tier, remove every active pulse from the previous tier, reset the new tier's pulse stats to base, and grant exactly 1 free pulse of the new tier. The new board SHALL start from the player's current cleared progress. Upgrades SHALL only move forward. Loading or restoring a tier SHALL apply the same scale exclusivity before the run becomes active.

#### Scenario: Cell to Chip transition
- **WHEN** the player buys Chip Architecture from the Cell tier
- **THEN** `architectureTier` becomes `chip`
- **AND** all Cell Pulses are removed
- **AND** exactly 1 Chip Pulse is active
- **AND** the 8×8 board reflects cleared progress

#### Scenario: Chip to Bank transition
- **WHEN** the player buys Bank Architecture from the Chip tier
- **THEN** `architectureTier` becomes `bank`
- **AND** all Chip Pulses are removed
- **AND** exactly 1 Bank Pulse is active
- **AND** the 5×2 board marks already cleared Banks as destroyed

#### Scenario: Upgrades cannot be skipped downwards
- **WHEN** the player is already at a higher tier
- **THEN** lower tier upgrades are shown as completed and cannot be bought again

#### Scenario: Restoring a higher tier
- **WHEN** a save restores `cell`, `chip` or `bank`
- **THEN** every active pulse SHALL match the restored architecture scale
- **AND** pulses from every other scale SHALL be absent
