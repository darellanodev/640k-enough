## ADDED Requirements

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
