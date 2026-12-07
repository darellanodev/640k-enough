## MODIFIED Requirements

### Requirement: Current bank progress display
The HUD SHALL show the active Bank's progress as a percentage with one decimal, where the percentage is calculated continuously from destroyed bits in the active Bank (`bitsInCurrentBank / 524288 * 100`) and increases on every destroyed bit.

#### Scenario: Bit destroyed in active bank
- **WHEN** a player destroys one or more active bits in the active Bank
- **THEN** the CURRENT BANK value increases and displays the destroyed-bit percentage of 524,288 as `X.X%` (for example `0.6%`)

#### Scenario: Bank boundary reached
- **WHEN** the game advances past the last Chip of the active Bank
- **THEN** the CURRENT BANK value resets according to the next Bank's destroyed-bit progress (for a newly started Bank with no destroyed bits, `0.0%`)

### Requirement: HUD scale order and finished state
The HUD SHALL present progress cards in ascending memory scale order: `CURRENT CHIP`, `CURRENT BANK`, `LOCATION`, `RAM CLEARED`, `CPU CYCLES`. When the full 640 KB is completed, the HUD SHALL show the finished-state values `100.0%` for CURRENT CHIP and `100.0%` for CURRENT BANK with both progress bars full.

#### Scenario: HUD renders during play
- **WHEN** the HUD renders during normal gameplay
- **THEN** the five cards appear in ascending memory scale order with CPU CYCLES last

#### Scenario: Game is finished
- **WHEN** the player has cleared the final 640 KB
- **THEN** CURRENT CHIP shows `100.0%`, CURRENT BANK shows `100.0%`, and both progress bars are filled to 100%
