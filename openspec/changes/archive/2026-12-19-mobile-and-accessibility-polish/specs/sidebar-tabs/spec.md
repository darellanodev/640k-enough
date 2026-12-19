# sidebar-tabs Specification

## MODIFIED Requirements

### Requirement: Sidebar layout remains usable on small screens
The tabbed sidebar SHALL remain operable and comfortable to use when the layout stacks at 900px wide or narrower, with compact touch-friendly adjustments at 600px wide or narrower.

#### Scenario: Stacked mobile layout
- **WHEN** the viewport is 900px wide or narrower
- **THEN** the tab controls remain visible and selectable below the game canvas
- **AND** the active panel remains readable without horizontal overflow
- **AND** the sidebar is not sticky or height-constrained

#### Scenario: Touch-friendly tabs on phones
- **WHEN** the viewport is 600px wide or narrower
- **THEN** the four tab controls remain visible in the tab list with a touch height of at least 40px
- **AND** selecting a tab continues to show only its panel
- **AND** keyboard arrow, Home and End navigation continues to work
