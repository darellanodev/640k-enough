## MODIFIED Requirements

### Requirement: Four architecture tiers with generic boards
The game SHALL support four architecture tiers in order: `bit`, `cell`, `chip` and `bank`. Each tier SHALL render through one generic tier grid driven by a tier configuration: `bit` renders the 32×24 bit grid; `cell`, `chip` and `bank` render sparse global ASCII silhouettes using their selected tier catalog and real pattern dimensions. Each non-Bit unit SHALL show its label (Cells `CELL 00`.., Chips `C00`..`C63`, Banks `B00`..`B09`), remaining health and an integrity bar.

#### Scenario: Cell tier board
- **WHEN** the architecture tier is `cell`
- **THEN** the canvas renders the selected 6-column-class pattern layout of 16 active Cells at `#` positions
- **AND** `.` positions remain empty

#### Scenario: Chip tier board
- **WHEN** the architecture tier is `chip`
- **THEN** the canvas renders the selected 8-row × 12-column pattern layout of 64 active Chips at `#` positions
- **AND** `.` positions remain empty

#### Scenario: Bank tier board
- **WHEN** the architecture tier is `bank`
- **THEN** the canvas renders the selected 4-row × 7-column pattern layout of 10 active Banks at `#` positions
- **AND** `.` positions remain empty
- **AND** Banks cleared earlier are shown as destroyed
- **AND** active Banks show remaining health
