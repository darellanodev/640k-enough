# Tier Pulse Restoration

## Purpose

This specification defines pulse restoration and scale exclusivity for saved
higher-architecture runs.

## Requirements

### Requirement: Active architecture pulse exclusivity
The game SHALL maintain only pulses belonging to the active architecture.

#### Scenario: Loading a higher architecture save
- **WHEN** a saved run restores `cell`, `chip` or `bank`
- **THEN** every active pulse SHALL have the same scale as `architectureTier`
- **AND** no Bit pulse or pulse from another tier SHALL remain active

#### Scenario: Restoring historical tier upgrades
- **WHEN** shop levels include pulse upgrades for tiers other than the active tier
- **THEN** those inactive upgrades SHALL NOT create pulses in the active run

### Requirement: Active tier upgrade count
A restored higher-tier run SHALL contain the initial active-tier pulse plus the
saved extra-pulse level for that active tier.

#### Scenario: Restored Cell run
- **WHEN** a save restores architecture `cell` with `extraCellPulse` level N
- **THEN** the active pulses SHALL have `scale === 'cell'`
- **AND** the pulse count SHALL reflect 1 initial pulse plus N extra pulses
