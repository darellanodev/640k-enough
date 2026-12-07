## MODIFIED Requirements

### Requirement: Shield generation
The system SHALL generate at most one Shield per sector. The first sector MUST attempt to contain a Shield. Later sectors SHALL attempt to contain a Shield with a 70% chance. Shield placement MUST choose a random width between 3 and 5 columns and a random height between 3 and 4 rows. Plates MUST stay inside the grid with at least a one-cell outer margin. Plates MUST NOT overlap another Shield. Every cell covered by a Shield MUST be an active patterned bit cell (`#`) that is not already covered. If no valid Shield placement exists for the selected pattern, the sector SHALL be generated without a Shield.

#### Scenario: First sector attempts a Shield
- **WHEN** the player starts a new game or loads a save that regenerates sector 1
- **THEN** the system attempts to place exactly one Shield and places it when the pattern has a valid active-bit area

#### Scenario: Later sectors use the configured chance
- **WHEN** any sector after the first is generated
- **THEN** the system attempts one Shield with a 70% probability and places no Shield otherwise

#### Scenario: Shield dimensions and placement are valid
- **WHEN** a Shield is generated
- **THEN** its width is between 3 and 5 columns, its height is between 3 and 4 rows, it keeps a one-cell margin from the grid edge, it does not overlap an existing Shield, and every covered cell is an active patterned bit cell

#### Scenario: Pattern has no valid Shield area
- **WHEN** the selected pattern has no rectangle that satisfies Shield placement rules
- **THEN** the sector loads without a Shield and remains playable
