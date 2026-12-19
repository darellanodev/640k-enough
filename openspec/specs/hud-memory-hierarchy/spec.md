# hud-memory-hierarchy Specification

## Purpose

Define how the HUD presents the player's position in the memory hierarchy (Bank, Chip, Cell), the progress through the active Cell, cumulative RAM cleared, and the preserved CPU Cycles counter.

## Requirements

### Requirement: Current cell progress display
The HUD SHALL show the active Chip's progress as a percentage with one decimal, where the percentage is calculated continuously from destroyed bits in the active Chip (`bitsInCurrentChip / 8192 * 100`) and increases on every destroyed bit. The percentage and its decimal separator SHALL follow the active locale.

#### Scenario: Bit destroyed in active chip
- **WHEN** a player destroys one or more active bits in the active Chip
- **THEN** the CURRENT CHIP value increases to reflect the destroyed-bit percentage of 8,192 and displays the value with one decimal using the active locale separator (for example `56.2%` in English or `56,2%` in Spanish)

#### Scenario: Chip boundary reached
- **WHEN** the game advances past the last Cell of the active Chip
- **THEN** the CURRENT CHIP value resets according to the next Chip's destroyed-bit progress (for a newly started Chip with no destroyed bits, `0.0%` or `0,0%` depending on the locale)

### Requirement: Current cell progress bar
The HUD SHALL display visible horizontal progress bars for the active Chip and the active Bank that fill from 0% to 100%, use bright green `#10B981` on a dark background consistent with the existing progress bar style, and update continuously as bits are destroyed.

#### Scenario: Partial chip and bank progress
- **WHEN** the active Chip or active Bank has partial destroyed-bit progress
- **THEN** the corresponding progress bar fill width matches its destroyed-bit percentage of 8,192 for Chip or 524,288 for Bank

#### Scenario: Chip or bank completed
- **WHEN** the active Chip reaches 8,192 destroyed bits or the active Bank reaches 524,288 destroyed bits
- **THEN** the corresponding progress bar is shown at 100% and resets for the next Chip or Bank when it becomes active

### Requirement: Current bank progress display
The HUD SHALL show the active Bank's progress as a percentage with one decimal, where the percentage is calculated continuously from destroyed bits in the active Bank (`bitsInCurrentBank / 524288 * 100`) and increases on every destroyed bit. The percentage and its decimal separator SHALL follow the active locale.

#### Scenario: Bit destroyed in active bank
- **WHEN** a player destroys one or more active bits in the active Bank
- **THEN** the CURRENT BANK value increases and displays the destroyed-bit percentage of 524,288 with one decimal using the active locale separator (for example `0.6%` in English or `0,6%` in Spanish)

#### Scenario: Bank boundary reached
- **WHEN** the game advances past the last Chip of the active Bank
- **THEN** the CURRENT BANK value resets according to the next Bank's destroyed-bit progress (for a newly started Bank with no destroyed bits, `0.0%` or `0,0%` depending on the locale)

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

### Requirement: Location is clickable-ready
The LOCATION card SHALL remain a clickable-ready UI control for the memory map without changing current gameplay behavior.

#### Scenario: Location element is interactive-ready
- **WHEN** the HUD renders
- **THEN** the LOCATION block uses an interactive-ready element or affordance that opens the memory map when wired

### Requirement: RAM cleared in kilobytes
The HUD SHALL show cumulative RAM cleared as `X.X / 640 KB`, calculated from completed bits/cells over the total 640 KB. The decimal separator and any grouped values SHALL follow the active locale.

#### Scenario: RAM progress updates
- **WHEN** the player clears bits
- **THEN** the RAM CLEARED value increases and is formatted as `X.X / 640 KB` in English or `X,X / 640 KB` in Spanish

### Requirement: CPU cycles counter preserved
The HUD SHALL keep the existing CPU Cycles counter value, update behavior, and rightmost position in the HUD. Grouped cycle numbers SHALL follow the active locale.

#### Scenario: Cycles change
- **WHEN** CPU Cycles are earned or spent
- **THEN** the CPU CYCLES card shows the updated cycle value formatted for the active locale (for example `10,240` in English or `10.240` in Spanish)

### Requirement: Cell cleared achievement triggers before advance
The game SHALL trigger the Cell Cleared achievement when the active Cell reaches 512 / 512 destroyed bits, before advancing to the next Cell.

#### Scenario: Cell reaches full completion
- **WHEN** the final bit of the active Cell is destroyed
- **THEN** the Cell Cleared achievement condition is recorded and checked before the next Cell becomes active

### Requirement: HUD scale order and finished state
The HUD SHALL present progress cards in ascending memory scale order: current Chip, current Bank, Location, RAM cleared, and CPU Cycles, using the active locale labels. The first two cards SHALL adapt to the active architecture as follows: Bit SHALL preserve Current Chip and Current Bank; Cell SHALL preserve those labels and calculate both from live tier-grid health; Chip SHALL show Current Bank and System RAM; and Bank SHALL show System RAM and Cleared Banks. When the full 640 KB is completed, the leading cards SHALL show their architecture-specific finished values and progress bars SHALL be full where applicable.

#### Scenario: HUD renders during play
- **WHEN** the HUD renders during normal gameplay
- **THEN** the five cards appear in ascending memory scale order with CPU CYCLES last
- **AND** each card label uses the active locale

#### Scenario: Game is finished
- **WHEN** the player has cleared the final 640 KB
- **THEN** CURRENT CHIP and CURRENT BANK show their finished percentage in the active locale and both progress bars are filled to 100%

#### Scenario: HUD renders in Chip architecture
- **WHEN** the HUD renders in Chip architecture
- **THEN** the first card is Current Bank for the visible Bank
- **AND** the second card is System RAM with live partial visible-Chip damage

#### Scenario: HUD renders in Bank architecture
- **WHEN** the HUD renders in Bank architecture
- **THEN** the first card is System RAM
- **AND** the second card is Cleared Banks with a count and bar out of 10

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

### Requirement: Responsive HUD readability
The HUD SHALL keep a 2-column layout at `max-width: 700px` (resulting in 3 rows for 5 cards) so labels and progress bars remain readable on small screens. Localized labels, including Spanish labels, SHALL not overflow their cards or the HUD.

#### Scenario: Small viewport layout
- **WHEN** the viewport width is 700px or less
- **THEN** the HUD uses 2 columns and preserves readable Chip and Bank labels and progress bars

#### Scenario: Spanish labels fit
- **WHEN** the active locale is Spanish at any supported viewport width
- **THEN** every HUD label and the short location path stay inside their cards without horizontal overflow
