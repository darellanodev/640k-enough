# hud-memory-hierarchy Specification

## Purpose

Define how the HUD presents the player's position in the memory hierarchy (Bank, Chip, Cell), the progress through the active Cell, cumulative RAM cleared, and the preserved CPU Cycles counter.

## Requirements

### Requirement: Current cell progress display
The HUD SHALL show the active Cell's destroyed-bit progress as `X / 512`, where `X` is the number of destroyed active bits in the current patterned Cell and increases as active bits are destroyed.

#### Scenario: Bit destroyed in active cell
- **WHEN** a player destroys one or more active bits in the active Cell
- **THEN** the CURRENT CELL counter increases to reflect destroyed active bits and displays the value as `X / 512`

#### Scenario: New cell starts
- **WHEN** the game advances to the next Cell
- **THEN** the CURRENT CELL counter resets to `0 / 512` for the new active Cell

### Requirement: Current cell progress bar
The HUD SHALL display a visible horizontal progress bar for the active Cell that fills from 0% to 100% as the Cell's destroyed bits go from 0 to 512, uses bright green `#10b981` on a dark background, and resets when the next Cell becomes active.

#### Scenario: Partial cell progress
- **WHEN** the active Cell has between 1 and 511 destroyed bits
- **THEN** the progress bar fill width matches the destroyed-bit percentage of 512

#### Scenario: Cell completed
- **WHEN** the active Cell reaches 512 destroyed bits
- **THEN** the progress bar is shown at 100%

### Requirement: Memory hierarchy location display
The HUD SHALL keep the LOCATION card showing the current memory hierarchy path in `B00 > C00 > CELL 00` format and a secondary global index line showing `Cell X / 10,240` for the active patterned Cell.

#### Scenario: First cell location
- **WHEN** the player is on the first Cell
- **THEN** the LOCATION card shows `B00 > C00 > CELL 00` and `Cell 1 / 10,240`

#### Scenario: Later cell location
- **WHEN** the player is on a later Cell
- **THEN** the LOCATION card shows the corresponding Bank, Chip, and Cell values and the correct global Cell index out of 10,240

### Requirement: Location is clickable-ready
The LOCATION card SHALL be rendered as a clickable-ready UI element for a future memory map without changing current gameplay behavior.

#### Scenario: Location element is interactive-ready
- **WHEN** the HUD renders
- **THEN** the LOCATION block uses an interactive-ready element or affordance that can be wired to open a map in a future change

### Requirement: RAM cleared in kilobytes
The HUD SHALL show cumulative RAM cleared as `X.X / 640 KB`, calculated from completed bits/cells over the total 640 KB.

#### Scenario: RAM progress updates
- **WHEN** the player clears bits
- **THEN** the RAM CLEARED value increases and is formatted as `X.X / 640 KB`

### Requirement: CPU cycles counter preserved
The HUD SHALL keep the existing CPU Cycles counter value and update behavior.

#### Scenario: Cycles change
- **WHEN** CPU Cycles are earned or spent
- **THEN** the CPU CYCLES card shows the updated cycle value as before

### Requirement: Cell cleared achievement triggers before advance
The game SHALL trigger the Cell Cleared achievement when the active Cell reaches 512 / 512 destroyed bits, before advancing to the next Cell.

#### Scenario: Cell reaches full completion
- **WHEN** the final bit of the active Cell is destroyed
- **THEN** the Cell Cleared achievement condition is recorded and checked before the next Cell becomes active
