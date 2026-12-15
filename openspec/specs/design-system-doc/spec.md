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

### Requirement: Guide documents layout and spacing

The design guide SHALL document the main grid structure, top HUD, right sidebar, and the standard spacing/margin values used by the interface.

#### Scenario: Layout can be reproduced
- **WHEN** a contributor builds a new screen section
- **THEN** `DESIGN.md` provides the grid areas, panel placement, and spacing scale to keep the layout consistent, including the 5-column HUD order (`CURRENT CHIP`, `CURRENT BANK`, `LOCATION`, `RAM CLEARED`, `CPU CYCLES`) and the 2-column small-screen HUD layout
### Requirement: Guide documents the language selector

The design guide SHALL document the compact `EN | ES` language selector, including its placement, styling, and accessible active state.

#### Scenario: Language selector is specified

- **WHEN** a contributor adds or changes the language selector
- **THEN** `DESIGN.md` states that it appears in the top bar next to the Sound and Help controls and is mirrored in the title screen, uses the same compact button styling and VT323 typography, shows the active language with an accent state, and exposes the pressed state to assistive technology

### Requirement: Guide documents the Help modal

The design guide SHALL document the Help button and the Help modal, including layout, spacing, typography, close button and pause behavior.

#### Scenario: Help visuals are specified

- **WHEN** a contributor builds or changes the Help modal
- **THEN** `DESIGN.md` states that the compact `?` button uses the standard top-bar button styling
- **AND** the modal uses a centered native dialog panel, hard border and shadow, the existing backdrop, VT323 typography, scannable sections and a full-width CLOSE/CERRAR button

### Requirement: Guide documents the debug banner

The design guide SHALL document the persistent DEBUG MODE banner shown while `DEBUG_MODE` is true.

#### Scenario: Debug banner is specified

- **WHEN** a contributor changes debug UI
- **THEN** `DESIGN.md` states that the banner is a fixed full-width yellow bar with dark bold text, uses the existing star/alert token, stays visible above dialogs and is absent when the flag is false

### Requirement: Guide documents permanent prestige rows

The design guide SHALL document that BIOS Chips, Reboots and Cycle Bonus rows stay visible in the System panel before Reboot unlocks.

#### Scenario: Locked prestige layout is specified

- **WHEN** a contributor changes the System panel
- **THEN** `DESIGN.md` states that the locked state shows the progress toward 64 KB together with the permanent prestige rows and a disabled Reboot button

### Requirement: Guide documents localized label layout

The design guide SHALL document that all UI labels are localized and that Spanish labels must not overflow the HUD, sidebar tabs, shop buttons, title buttons, or map controls.

#### Scenario: No-overflow rule is documented
- **WHEN** a contributor adds a localized label
- **THEN** `DESIGN.md` states that the label must fit its container at every supported viewport width, including the 5-column HUD, the 2-column HUD below 700px, and the 260px sidebar
- **AND** it states that the HUD location path stays on one line using the short localized form

### Requirement: Guide documents intro modal and portrait

The design guide SHALL document the intro modal and its pixelated portrait canvas using the existing dark retro terminal rules.

#### Scenario: Intro visuals are documented

- **WHEN** a contributor looks for intro styling guidance
- **THEN** `DESIGN.md` describes the native dialog, panel border and hard shadow, backdrop color, typography, pixelated 128x128 portrait, and START SYSTEM button

#### Scenario: No replay control is documented

- **WHEN** a contributor adds or changes title-bar controls
- **THEN** `DESIGN.md` states that the intro opens automatically for a new game or first run and that the title bar has no INTRO replay control

### Requirement: Guide documents the victory modal

`DESIGN.md` SHALL document the victory modal as part of the modal components, covering its native dialog structure, dark backdrop, panel border and hard shadow, retro header typography, pixel portrait and typed dialogue area, summary rows for Cells, BIOS Chips, Reboots and CPU Cycles, the REBOOT SYSTEM and TITLE SCREEN actions, Escape behavior, focus handling and localization on language change.

#### Scenario: Victory modal section exists

- **WHEN** a maintainer reads `DESIGN.md`
- **THEN** there is a victory modal section that describes the dialog structure, portrait dialogue, summary rows, two actions, focus and Escape behavior, and its localization behavior.
