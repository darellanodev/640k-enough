# memory-map Specification

## Purpose

Define the 640K RAM Map: a zoomable modal that opens from the HUD LOCATION card and shows the whole memory as nested System, Banks, Chips and Cells levels derived from real progress.

## Requirements

### Requirement: Memory map opens from the LOCATION card
The HUD LOCATION card SHALL act as a control that opens the 640K RAM Map modal when activated.

#### Scenario: Open from the HUD
- **WHEN** the player activates the LOCATION card
- **THEN** the memory map modal opens over the game with the System level visible

#### Scenario: Location affordance
- **WHEN** the HUD renders the LOCATION card
- **THEN** the card shows a pointer cursor and a hover/focus affordance indicating it can be opened

### Requirement: System level shows the whole 640 KB
The System level SHALL render all 10,240 Cells as a 128 x 80 grid of pixels, where each pixel represents one Cell colored as complete, partial or empty from real game progress.

#### Scenario: System view colors
- **WHEN** the player opens the map at the System level
- **THEN** Cells before the active Cell are shown complete, the active Cell is shown partial (complete when the game is finished) and later Cells are shown empty

#### Scenario: System zoom in
- **WHEN** the player left-clicks the System view
- **THEN** the map switches to the Banks level

### Requirement: Banks and Chips levels show real sub-grids
The Banks level SHALL show the 10 Banks as cards, each with a 32 x 32 mini-grid of its 1,024 Cells, and the Chips level SHALL show the 64 Chips of a Bank as cards, each with a 4 x 4 mini-grid of its 16 Cells. Card labels SHALL use the active locale (English `Bank`/`Chip`, Spanish `Banco`/`Chip`).

#### Scenario: Enter a bank
- **WHEN** the player left-clicks a Bank card
- **THEN** the map shows the 64 Chips of that Bank

#### Scenario: Enter a chip
- **WHEN** the player left-clicks a Chip card
- **THEN** the map shows the 16 Cells of that Chip

#### Scenario: Card labels are localized
- **WHEN** the active locale is Spanish and a Bank or Chip level renders
- **THEN** card labels read `BANCO 00` and `CHIP 00` style text in Spanish
- **AND** in English they read `Bank 00` and `Chip 00` style text

### Requirement: Cells level shows the 16 Cells of a Chip
The Cells level SHALL show the 16 Cells of the selected Chip as cards, each with a 32 x 24 mini-grid reflecting real Cell state, and SHALL show progress for the active Cell based on the 512 active bits. Cell labels and the progress text SHALL use the active locale.

#### Scenario: Active Cell bits
- **WHEN** the player enters the Cells level for the active Chip
- **THEN** the active Cell's mini-grid reflects the real patterned state of the current game Cell, distinguishing empty holes (`.`), live active bits, and destroyed active bits

#### Scenario: Active Cell progress text
- **WHEN** the active Cell is shown in the map
- **THEN** the progress text shows destroyed active bits out of 512 for that Cell using the active locale labels and number formatting

#### Scenario: Only the active Cell is actionable
- **WHEN** the player clicks the active Cell
- **THEN** the map closes and the player returns to play

#### Scenario: Completed and future Cells are informational
- **WHEN** the player clicks a completed or future Cell
- **THEN** the map stays open and no Cell is played or modified

### Requirement: You are here marker
The map SHALL display a blinking marker identifying the active Cell at every zoom level. The marker text SHALL use the active locale (English `YOU ARE HERE`, Spanish `ESTÁS AQUÍ`).

#### Scenario: Marker at System level
- **WHEN** the System level renders
- **THEN** the active-locale marker points at the active Cell's pixel

#### Scenario: Marker at deeper levels
- **WHEN** a Bank, Chip or Cell level renders
- **THEN** the card containing the active Cell is visually highlighted and marked with the active-locale marker

#### Scenario: Reduced motion
- **WHEN** the user prefers reduced motion
- **THEN** the marker is shown without blinking

### Requirement: Map navigation and dismissal
The map SHALL support left-click zoom in, right-click zoom out, breadcrumb navigation back to a parent level, and dismissal with a Close button or the Escape key. Breadcrumbs and the Close button SHALL use the active locale.

#### Scenario: Zoom out by right-click
- **WHEN** the player right-clicks inside the map viewport at a level below System
- **THEN** the map moves up one level

#### Scenario: Breadcrumb navigation
- **WHEN** the player activates an earlier breadcrumb
- **THEN** the map returns to that level

#### Scenario: Localized breadcrumbs
- **WHEN** the active locale is Spanish
- **THEN** the breadcrumb root and grouping labels use `Sistema`, `Bancos`, `Chips`, and `Celdas`

#### Scenario: Dismiss with Escape
- **WHEN** the player presses Escape or activates the Close control
- **THEN** the modal closes and the game becomes visible again

### Requirement: Game pauses while the map is open
The game SHALL pause pulse simulation while the memory map is open and resume it when the map closes.

#### Scenario: Pause on open
- **WHEN** the memory map opens
- **THEN** pulses stop moving and no game progress is lost

#### Scenario: Resume on close
- **WHEN** the memory map closes
- **THEN** pulses resume from their previous state

### Requirement: Map derives from real progress without save changes
The map SHALL derive Cell states from the current sector and current Cell bits, and SHALL NOT change the save format.

#### Scenario: Progress matches the game
- **WHEN** the map opens after loading a save
- **THEN** completed, partial and empty Cells match the loaded `sector` and current Cell state

#### Scenario: Save format unchanged
- **WHEN** the map feature ships
- **THEN** the save format is unchanged by the map feature and supported save formats still load

### Requirement: Patterned cell mini-grid encoding
The system SHALL provide Cell mini-map data as a 32x24 row-major grid (768 positions) for the active Cell. Each position MUST encode one of: empty hole, live active bit value 0, live active bit value 1, or destroyed active bit.

#### Scenario: Hole and destroyed bit are distinct
- **WHEN** the active Cell mini-grid is rendered
- **THEN** empty pattern holes are visually distinct from destroyed active bit positions

#### Scenario: Dense bit counters remain 512-based
- **WHEN** the active Cell contains empty holes
- **THEN** only active bit positions contribute to the 512-bit cleared counter
