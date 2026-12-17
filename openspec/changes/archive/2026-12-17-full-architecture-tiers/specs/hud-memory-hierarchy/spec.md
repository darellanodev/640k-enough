# hud-memory-hierarchy

## MODIFIED Requirements

### Requirement: Memory hierarchy location display
The HUD SHALL keep the LOCATION card showing the current memory hierarchy path and a secondary global index line for the active patterned Cell, in every architecture tier. The path SHALL use the active locale short form (English `B00 · C00 · CELL 00`, Spanish `B00 · C00 · CELDA 00`) and the global index SHALL use localized labels and number formatting (English `Cell 1 / 10,240`, Spanish `Celda 1 / 10.240`). The path and index SHALL derive from the current sector, so they stay valid in the Bit, Cell, Chip and Bank tiers. The path SHALL remain readable on one line in the 5-column HUD layout.

#### Scenario: First cell location
- **WHEN** the player is on the first Cell in English
- **THEN** the LOCATION card shows `B00 · C00 · CELL 00` and `Cell 1 / 10,240`

#### Scenario: First cell location in Spanish
- **WHEN** the player is on the first Cell in Spanish
- **THEN** the LOCATION card shows `B00 · C00 · CELDA 00` and `Celda 1 / 10.240`

#### Scenario: Later cell location
- **WHEN** the player is on a later Cell
- **THEN** the LOCATION card shows the corresponding Bank, Chip, and Cell values and the correct localized global Cell index out of 10,240

#### Scenario: Location in every architecture tier
- **WHEN** the player advances through sectors in the Cell, Chip or Bank tier
- **THEN** the LOCATION card and global index still reflect the corresponding sector
