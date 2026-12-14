## MODIFIED Requirements

### Requirement: Guide documents the language selector

The design guide SHALL document the compact `EN | ES` language selector, including its placement, styling, and accessible active state.

#### Scenario: Language selector is specified
- **WHEN** a contributor adds or changes the language selector
- **THEN** `DESIGN.md` states that it appears in the top bar next to the Sound and Help controls and is mirrored in the title screen, uses the same compact button styling and VT323 typography, shows the active language with an accent state, and exposes the pressed state to assistive technology

### Requirement: Guide documents intro modal and portrait

The design guide SHALL document the intro modal and its pixelated portrait canvas using the existing dark retro terminal rules.

#### Scenario: Intro visuals are documented

- **WHEN** a contributor looks for intro styling guidance
- **THEN** `DESIGN.md` describes the native dialog, panel border and hard shadow, backdrop color, typography, pixelated 128x128 portrait, and START SYSTEM button

#### Scenario: No replay control is documented

- **WHEN** a contributor adds or changes title-bar controls
- **THEN** `DESIGN.md` states that the intro opens automatically for a new game or first run and that the title bar has no INTRO replay control

## ADDED Requirements

### Requirement: Guide documents the Help modal

The design guide SHALL document the Help button and the Help modal, including layout, spacing, typography, close button and pause behavior.

#### Scenario: Help visuals are specified

- **WHEN** a contributor builds or changes the Help modal
- **THEN** `DESIGN.md` states that the compact `?` button uses the standard top-bar button styling
- **AND** the modal uses a centered native dialog panel, hard border and shadow, the existing backdrop, VT323 typography, scannable sections and a full-width CLOSE/CERRAR button

### Requirement: Guide documents the debug banner

The design guide SHALL document the persistent DEBUG MODE banner shown while `DEBUG_MODE` is true.

#### Scenario: Debug banner is specified

- **WHEN** a contributor builds or changes debug UI
- **THEN** `DESIGN.md` states that the banner is a fixed full-width yellow bar with dark bold text, uses the existing star/alert token, stays visible above dialogs and is absent when the flag is false

### Requirement: Guide documents permanent prestige rows

The design guide SHALL document that BIOS Chips, Reboots and Cycle Bonus rows stay visible in the System panel before Reboot unlocks.

#### Scenario: Locked prestige layout is specified

- **WHEN** a contributor changes the System panel
- **THEN** `DESIGN.md` states that the locked state shows the progress toward 64 KB together with the permanent prestige rows and a disabled Reboot button
