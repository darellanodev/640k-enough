# cell-bit-patterns Specification

## Purpose

Define patterned 32x24 Cell layouts loaded from data, where only marked positions are active bits and saves preserve the active-bit state.

## Requirements

### Requirement: Patterned cell layouts
The system SHALL load Cell visual patterns from `src/data/patterns.json`. Each pattern MUST define a 32-column by 24-row layout using rows of `.` and `#` characters, where `#` marks an active bit position and `.` marks an empty hole. Each pattern MUST contain exactly 512 `#` positions.

#### Scenario: Pattern catalog is valid
- **WHEN** the game loads the pattern catalog
- **THEN** every pattern has 24 rows, 32 characters per row, and exactly 512 active `#` positions

#### Scenario: Pattern selected cyclically
- **WHEN** a sector is generated for global Cell index `n` (zero-based)
- **THEN** the system uses `patterns[n % patterns.length]` for that Cell

### Requirement: Active bits generated from pattern
When generating a Cell, the system SHALL create one bit block only for each `#` position in the selected pattern. Each active bit MUST be assigned value `0` or `1` at random using the existing value rules, and MUST use the existing health/reward rules. Positions marked `.` MUST remain empty and MUST NOT contain a bit block.

#### Scenario: Active bit count matches sector
- **WHEN** a patterned Cell is generated
- **THEN** exactly 512 active bit blocks exist and the Cell's remaining/total bit progress is measured against those 512 bits

#### Scenario: Empty hole is passable
- **WHEN** a pulse or click targets a `.` position
- **THEN** there is no bit block to hit there and the pulse may pass through the empty space

### Requirement: Patterned grid dimensions
The gameplay grid SHALL use 32 columns and 24 rows with the existing block size and gap (`26x18`, gap `2`). The grid MUST fit inside the playfield so its bottom edge remains above the pulse spawn area.

#### Scenario: Grid fits playfield
- **WHEN** the 32x24 grid is laid out
- **THEN** every block position stays within the canvas playfield and the grid bottom is above pulse spawn y (`540`)

### Requirement: Patterned cell save format
The save format SHALL be 14. Saving SHALL persist the current architecture tier, the active tier's board state (the active units, their health and, where the tier has them, shields), and the existing sector, cycles, upgrades, achievements and prestige data. Formats 1 through 13 SHALL keep loading with backward compatibility.

#### Scenario: Save and load current tier board
- **WHEN** a player saves and loads a format 14 game in the Cell, Chip or Bank tier
- **THEN** the same architecture tier and board state (unit health and shields where present) are restored

#### Scenario: Load an older save
- **WHEN** a format 1 through 13 save is loaded
- **THEN** sector, cycles, upgrade levels and achievements are preserved, the current board is regenerated cleanly for the saved progress and tier, and the game remains playable without corrupted state

#### Scenario: Format 5 through 12 saves keep their bits
- **WHEN** a format 5 through 12 save is loaded
- **THEN** the saved active bits, health and shields are kept and the run continues in the bit tier
