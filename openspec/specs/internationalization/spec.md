# internationalization Specification

## Purpose

Define how the game holds all user-facing text in a typed English/Spanish catalog, detects and persists the locale, exposes an accessible language selector, switches languages without reload or progress loss, and formats numbers and the best-record location for the active locale.

## Requirements

### Requirement: Typed translation catalog with English base and Spanish parity

The game SHALL provide a single `src/i18n.ts` module that holds all user-facing text in a typed catalog. The English catalog SHALL be the base schema, and the Spanish catalog SHALL be typed against that schema so that any missing or unknown key fails the TypeScript type check.

#### Scenario: Spanish catalog matches the English schema

- **WHEN** the project type check runs
- **THEN** the Spanish catalog must contain exactly the same keys as the English catalog
- **AND** a missing or unknown Spanish key is reported as a type error

#### Scenario: English remains the base schema

- **WHEN** a new user-facing string is added
- **THEN** it is added to the English catalog first and the Spanish catalog must provide the matching key

### Requirement: Simple interpolation for dynamic values

The translation catalog SHALL support simple placeholder interpolation so dynamic values such as achievement names, cycle amounts, locations, and percentages can be inserted into translated templates.

#### Scenario: Placeholder is replaced

- **WHEN** a template such as `Logro desbloqueado: {name} (+{amount} Ciclos de CPU)` is rendered
- **THEN** each `{placeholder}` is replaced with the supplied value
- **AND** no placeholder markers remain in the visible text

#### Scenario: Word order can differ per language

- **WHEN** a translated template places a dynamic value differently from the English template
- **THEN** the rendered text follows the active language template word order

### Requirement: Locale detection on first launch

When no locale preference has been saved, the game SHALL choose Spanish when `navigator.language` starts with `es` (case-insensitive) and English otherwise.

#### Scenario: Spanish browser language

- **WHEN** no saved preference exists and `navigator.language` is `es-ES`
- **THEN** the active locale is Spanish

#### Scenario: Non-Spanish browser language

- **WHEN** no saved preference exists and `navigator.language` is `en-US` or another non-Spanish language
- **THEN** the active locale is English

### Requirement: Locale preference persists

The game SHALL store the player's locale choice in `localStorage` through the save module and SHALL load it on the next session.

#### Scenario: Preference is saved

- **WHEN** the player selects a language
- **THEN** the chosen locale is written to `localStorage`

#### Scenario: Preference is restored

- **WHEN** the game starts and a saved locale exists
- **THEN** that locale is used instead of browser detection

#### Scenario: Invalid saved value is ignored

- **WHEN** the stored locale is missing or is neither `en` nor `es`
- **THEN** the game falls back to browser detection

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

### Requirement: Hot language switching without reload or progress loss

Changing the language SHALL update the whole interface immediately, without reloading the page and without resetting or losing game progress, and SHALL update the document language attribute.

#### Scenario: Interface updates instantly

- **WHEN** the player selects Spanish while the game is running
- **THEN** the HUD, shop, achievements, memory map, tips, toasts, intro, title screen, and buttons show Spanish text immediately

#### Scenario: Progress is preserved

- **WHEN** the language changes during an active run
- **THEN** the current sector, bits, cycles, upgrades, achievements, and closed tips are unchanged

#### Scenario: Document language is updated

- **WHEN** the active locale changes
- **THEN** the root document `lang` attribute matches the active locale

### Requirement: Locale-aware number formatting

The game SHALL format numbers with a shared locale-aware formatter so grouped counts and percentages follow the active language conventions.

#### Scenario: English number formatting

- **WHEN** the active locale is English and the value is 10240
- **THEN** it is displayed as `10,240`
- **AND** a percentage such as 56.2 is displayed as `56.2%`

#### Scenario: Spanish number formatting

- **WHEN** the active locale is Spanish and the value is 10240
- **THEN** it is displayed as `10.240`
- **AND** a percentage such as 56.2 is displayed as `56,2%`

### Requirement: User-facing text lives only in the translation catalog

All user-facing text, including titles, labels, descriptions, tips, toasts, intro dialogue, and button labels, SHALL come from the translation catalog, and configuration modules SHALL hold only data such as ids, prices, thresholds, and geometry.

#### Scenario: Configuration holds no display text

- **WHEN** a contributor inspects the configuration module
- **THEN** upgrade, achievement, category, tip, and intro display strings are not defined there
- **AND** they are resolved from the translation catalog

### Requirement: Localized best record location

The best record SHALL be stored as structured location values and formatted for display in the active locale, while older records that only contain a formatted location string SHALL still be displayed.

#### Scenario: Structured record is localized

- **WHEN** the best record contains bank, chip, and cell values and the player switches language
- **THEN** the displayed record location uses the active language labels and number formatting

#### Scenario: Legacy record still displays

- **WHEN** the best record only contains a previously formatted location string
- **THEN** that string is shown as a fallback

### Requirement: Help and debug banner copy is localized

All Help modal content, the Help button label, the Reboot labels and the DEBUG MODE banner text SHALL be defined in English and Spanish in the translation catalog and SHALL update immediately when the language changes.

#### Scenario: Help follows language changes

- **WHEN** the player switches language while the Help modal is open
- **THEN** the Help title, sections and close button use the new language immediately

#### Scenario: Banner follows language changes
- **WHEN** the player switches language while `DEBUG_MODE` is true
- **THEN** the debug banner shows the new language immediately

### Requirement: Dynamic architecture HUD labels are localized
The translation catalog SHALL include localized labels for System RAM and Cleared Banks.

#### Scenario: English dynamic HUD labels
- **WHEN** English is active
- **THEN** the labels are `System RAM` and `Cleared Banks`

#### Scenario: Spanish dynamic HUD labels
- **WHEN** Spanish is active
- **THEN** the labels are `Sistema RAM` and `Bancos limpios`

### Requirement: Compact localized sound control
The header SHALL provide a compact pixel-art sound control with distinct
active and muted states, localized accessible names, and an exposed pressed state.

#### Scenario: Sound is active
- **WHEN** sound is active
- **THEN** the control SHALL show a speaker with sound waves and SHALL expose the localized active-state description and pressed state

#### Scenario: Sound is muted
- **WHEN** sound is muted
- **THEN** the control SHALL show a speaker with a pixel-art X and SHALL expose the localized muted-state description and pressed state

#### Scenario: Language changes
- **WHEN** the player changes between English and Spanish
- **THEN** the sound control accessible label SHALL immediately use the active language
