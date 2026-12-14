## MODIFIED Requirements

### Requirement: Accessible language selector

The game SHALL provide a compact `EN | ES` language selector that is visible in the top bar and mirrored inside the title screen, is reachable by keyboard, and exposes its active state to assistive technology.

#### Scenario: Selector is present in both locations

- **WHEN** the interface renders
- **THEN** the top bar shows the language selector next to the Sound and Help controls
- **AND** the title screen shows an equivalent language selector while it is open

#### Scenario: Active state is exposed

- **WHEN** a language is active
- **THEN** the matching selector button reports a pressed state and the other button does not

#### Scenario: Keyboard operation

- **WHEN** a selector button has focus and the player activates it with the keyboard
- **THEN** the language changes as it would with a pointer click

## ADDED Requirements

### Requirement: Help and debug banner copy is localized

All Help modal content, the Help button label, the Reboot labels and the DEBUG MODE banner text SHALL be defined in English and Spanish in the translation catalog and SHALL update immediately when the language changes.

#### Scenario: Help follows language changes

- **WHEN** the player switches language while the Help modal is open
- **THEN** the Help title, sections and close button use the new language immediately

#### Scenario: Banner follows language changes

- **WHEN** the player switches language while `DEBUG_MODE` is true
- **THEN** the debug banner shows the new language immediately
