## MODIFIED Requirements

### Requirement: Guide documents typography and component rules

The design guide SHALL define typography (VT323, sizes, weight rules, uppercase/tabular/label conventions) and SHALL define visual rules for HUD cards, buttons (normal/hover/disabled/confirm where applicable), progress bars, tabs, toasts, and modals.

#### Scenario: Component styling is unambiguous
- **WHEN** a contributor adds or changes a UI component
- **THEN** `DESIGN.md` states the expected font treatment, borders/shadows, states, and color semantics for those components, including the Chip/Bank HUD progress bars

### Requirement: Guide documents layout and spacing

The design guide SHALL document the main grid structure, top HUD, right sidebar, and the standard spacing/margin values used by the interface.

#### Scenario: Layout can be reproduced
- **WHEN** a contributor builds a new screen section
- **THEN** `DESIGN.md` provides the grid areas, panel placement, and spacing scale to keep the layout consistent, including the 5-column HUD order (`CURRENT CHIP`, `CURRENT BANK`, `LOCATION`, `RAM CLEARED`, `CPU CYCLES`) and the 2-column small-screen HUD layout
