## MODIFIED Requirements

### Requirement: Guide documents typography and component rules

The design guide SHALL define typography (VT323, sizes, weight rules, uppercase/tabular/label conventions) and SHALL define visual rules for HUD cards, buttons (normal/hover/disabled/confirm where applicable), progress bars, tabs, toasts, contextual tips, and modals.

#### Scenario: Component styling is unambiguous
- **WHEN** a contributor adds or changes a UI component
- **THEN** `DESIGN.md` states the expected font treatment, borders/shadows, states, and color semantics for those components, including the Chip/Bank HUD progress bars

#### Scenario: Achievement toast presentation is documented
- **WHEN** a contributor changes achievement toast visuals or motion
- **THEN** `DESIGN.md` specifies that toasts are anchored to the top-right inside the game screen area with a 12-16 px margin, use compact left-aligned text, preserve dark-mode panel/border/shadow/VT323 styling, stack vertically without overlapping for sequential unlocks, and use a smooth right-side fade/slide entrance with a matching exit that does not cover the canvas frame or the bottom-left tip card

#### Scenario: Contextual tip presentation is documented
- **WHEN** a contributor changes contextual tip visuals or behavior
- **THEN** `DESIGN.md` specifies that the tip card is anchored to the bottom-left inside the game screen area with a 12-16 px margin, shows a compact header with a `TIP` label and a `Close` control, uses dark-mode panel/border/hard-shadow/VT323 styling, displays a single card at a time in a first-in, first-out queue with a short pause after closing, and uses a small fade/slide transition
