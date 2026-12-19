## MODIFIED Requirements

### Requirement: HUD scale order and finished state
The HUD SHALL present progress cards in ascending memory scale order: current Chip, current Bank, Location, RAM cleared, and CPU Cycles, using the active locale labels. The first two cards SHALL adapt to the active architecture as follows: Bit SHALL preserve Current Chip and Current Bank; Cell SHALL preserve those labels and calculate both from live tier-grid health; Chip SHALL show Current Bank and System RAM; and Bank SHALL show System RAM and Cleared Banks. When the full 640 KB is completed, the leading cards SHALL show their architecture-specific finished values and progress bars SHALL be full where applicable.

#### Scenario: HUD renders in Bit architecture
- **WHEN** the HUD renders in Bit architecture
- **THEN** the first two cards are Current Chip and Current Bank and retain existing Bit progress behavior

#### Scenario: HUD renders in Cell architecture
- **WHEN** the HUD renders in Cell architecture
- **THEN** the first two cards remain labeled Current Chip and Current Bank
- **AND** their values and bars use live weighted `tierGrid` health

#### Scenario: HUD renders in Chip architecture
- **WHEN** the HUD renders in Chip architecture
- **THEN** the first card is Current Bank for the visible Bank
- **AND** the second card is System RAM with live partial visible-Chip damage

#### Scenario: HUD renders in Bank architecture
- **WHEN** the HUD renders in Bank architecture
- **THEN** the first card is System RAM
- **AND** the second card is Cleared Banks with a count and bar out of 10

#### Scenario: Game is finished
- **WHEN** the player has cleared the full 640 KB
- **THEN** leading cards SHALL show architecture-specific completed values and applicable bars SHALL be full

## ADDED Requirements

### Requirement: Live tier health weighting
The HUD SHALL calculate live tier progress as weighted destroyed unit health using `1 - unit.health / unit.maxHealth` multiplied by `spanSector * 512`, and SHALL update continuously as unit health changes.

#### Scenario: A tier unit is partially damaged
- **WHEN** a tier unit loses health but remains alive
- **THEN** the corresponding live progress includes the proportional weighted damage

### Requirement: System RAM global progress includes visible partial damage
The global System RAM HUD percentage SHALL include partial damage in visible units and SHALL be formatted to one decimal.

#### Scenario: Visible unit has partial damage
- **WHEN** an active-tier unit has partial health damage
- **THEN** System RAM progress includes that weighted damage toward 640 KB

### Requirement: Cleared Banks count includes pre-cleared Banks
The Cleared Banks card SHALL count Banks with health less than or equal to zero, including pre-cleared Banks outside the active board, and SHALL divide the count by 10 for the bar percentage.

#### Scenario: Cleared Banks card renders
- **WHEN** Banks completed before the active board plus cleared units in the active board reach X
- **THEN** the card shows `X / 10` and a fill of `X / 10 * 100`

### Requirement: RAM Cleared card remains unchanged
The RAM Cleared card SHALL retain its existing `X / 640 KB` behavior and SHALL not be changed to System RAM percentage behavior.

#### Scenario: RAM Cleared card renders
- **WHEN** the HUD updates
- **THEN** card #4 continues to show RAM cleared in kilobytes
