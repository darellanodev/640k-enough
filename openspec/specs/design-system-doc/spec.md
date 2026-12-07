# design-system-doc Specification

## Purpose

Define the root `DESIGN.md` design guide that serves as the strict reference for the game's visual design system: identity, color tokens, typography, component rules, layout, and spacing.

## Requirements

### Requirement: Design system guide exists

The project SHALL include a root `DESIGN.md` file that documents the current visual design system as the strict reference for future UI and canvas work.

#### Scenario: Guide is present at project root
- **WHEN** a contributor looks for visual guidance
- **THEN** `DESIGN.md` exists at the repository root and describes the game's design system

### Requirement: Guide documents identity and color tokens

The design guide SHALL describe the dark technical retro memory/RAM identity and SHALL list the exact color tokens used by the UI and canvas with hex values and intended use.

#### Scenario: Palette is explicit
- **WHEN** a contributor needs a color for a new feature
- **THEN** `DESIGN.md` lists the CSS tokens, fixed UI colors, and canvas/map state colors with hex values and usage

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
