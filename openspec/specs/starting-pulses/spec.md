# starting-pulses Specification

## Purpose
TBD - created by archiving change shop-pulse-naming-and-zero-start. Update Purpose after archive.
## Requirements
### Requirement: New runs start with zero active pulses

A new game, a reboot, and a bit-tier reset SHALL start with 0 active pulses. The player SHALL earn the first pulses by buying `extraPulse` in the Shop with Cycles earned from manual clicking. Entering the Cell, Chip or Bank architecture tier SHALL still grant exactly 1 free pulse of that tier.

#### Scenario: New game starts without pulses
- **WHEN** the player starts a new game
- **THEN** the `bit` tier board has 0 active pulses

#### Scenario: Reboot starts without pulses
- **WHEN** the player performs a reboot and the run resets to the bit tier
- **THEN** the board has 0 active pulses

#### Scenario: First Normal Pulse is affordable after a short manual start
- **WHEN** the player looks at the Normal Pulse (`extraPulse`) upgrade on a new game
- **THEN** its first price is 20 Cycles
- **AND** buying it adds 1 active pulse

#### Scenario: Entering a higher architecture tier grants one free pulse
- **WHEN** the player enters the Cell, Chip or Bank tier
- **THEN** the new board starts with exactly 1 active pulse of that tier

#### Scenario: Old bit-tier save without extra pulses loads with no pulses
- **WHEN** a saved bit-tier run with `extraPulse` level 0 is loaded
- **THEN** the run loads with 0 active pulses
- **AND** the save format remains unchanged

