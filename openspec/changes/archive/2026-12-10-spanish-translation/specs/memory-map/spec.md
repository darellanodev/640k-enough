# memory-map Specification

## MODIFIED Requirements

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
