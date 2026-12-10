# design-system-doc Specification

## ADDED Requirements

### Requirement: Guide documents the language selector

The design guide SHALL document the compact `EN | ES` language selector, including its placement, styling, and accessible active state.

#### Scenario: Language selector is specified
- **WHEN** a contributor adds or changes the language selector
- **THEN** `DESIGN.md` states that it appears in the top bar next to the Sound and Intro controls and is mirrored in the title screen, uses the same compact button styling and VT323 typography, shows the active language with an accent state, and exposes the pressed state to assistive technology

### Requirement: Guide documents localized label layout

The design guide SHALL document that all UI labels are localized and that Spanish labels must not overflow the HUD, sidebar tabs, shop buttons, title buttons, or map controls.

#### Scenario: No-overflow rule is documented
- **WHEN** a contributor adds a localized label
- **THEN** `DESIGN.md` states that the label must fit its container at every supported viewport width, including the 5-column HUD, the 2-column HUD below 700px, and the 260px sidebar
- **AND** it states that the HUD location path stays on one line using the short localized form
