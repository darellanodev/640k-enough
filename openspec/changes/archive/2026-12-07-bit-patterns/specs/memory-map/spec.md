## MODIFIED Requirements

### Requirement: Cells level shows the 16 Cells of a Chip
The Cells level SHALL show the 16 Cells of the selected Chip as cards, each with a 32 x 24 mini-grid reflecting real Cell state, and SHALL show progress for the active Cell based on the 512 active bits.

#### Scenario: Active Cell bits
- **WHEN** the player enters the Cells level for the active Chip
- **THEN** the active Cell's mini-grid reflects the real patterned state of the current game Cell, distinguishing empty holes (`.`), live active bits, and destroyed active bits

#### Scenario: Active Cell progress text
- **WHEN** the active Cell is shown in the map
- **THEN** the progress text shows destroyed active bits out of 512 for that Cell

#### Scenario: Only the active Cell is actionable
- **WHEN** the player clicks the active Cell
- **THEN** the map closes and the player returns to play

#### Scenario: Completed and future Cells are informational
- **WHEN** the player clicks a completed or future Cell
- **THEN** the map stays open and no Cell is played or modified

## ADDED Requirements

### Requirement: Patterned cell mini-grid encoding
The system SHALL provide Cell mini-map data as a 32x24 row-major grid (768 positions) for the active Cell. Each position MUST encode one of: empty hole, live active bit value 0, live active bit value 1, or destroyed active bit.

#### Scenario: Hole and destroyed bit are distinct
- **WHEN** the active Cell mini-grid is rendered
- **THEN** empty pattern holes are visually distinct from destroyed active bit positions

#### Scenario: Dense bit counters remain 512-based
- **WHEN** the active Cell contains empty holes
- **THEN** only active bit positions contribute to the 512-bit cleared counter
