# cell-bit-patterns

## MODIFIED Requirements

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
