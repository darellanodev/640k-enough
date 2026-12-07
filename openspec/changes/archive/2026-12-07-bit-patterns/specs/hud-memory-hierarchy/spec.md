## MODIFIED Requirements

### Requirement: Current cell progress display
The HUD SHALL show the active Cell's destroyed-bit progress as `X / 512`, where `X` is the number of destroyed active bits in the current patterned Cell and increases as active bits are destroyed.

#### Scenario: Bit destroyed in active cell
- **WHEN** a player destroys one or more active bits in the active Cell
- **THEN** the CURRENT CELL counter increases to reflect destroyed active bits and displays the value as `X / 512`

#### Scenario: New cell starts
- **WHEN** the game advances to the next Cell
- **THEN** the CURRENT CELL counter resets to `0 / 512` for the new active Cell

### Requirement: Memory hierarchy location display
The HUD SHALL keep the LOCATION card showing the current memory hierarchy path in `B00 > C00 > CELL 00` format and a secondary global index line showing `Cell X / 10,240` for the active patterned Cell.

#### Scenario: First cell location
- **WHEN** the player is on the first Cell
- **THEN** the LOCATION card shows `B00 > C00 > CELL 00` and `Cell 1 / 10,240`

#### Scenario: Later cell location
- **WHEN** the player is on a later Cell
- **THEN** the LOCATION card shows the corresponding Bank, Chip, and Cell values and the correct global Cell index out of 10,240
