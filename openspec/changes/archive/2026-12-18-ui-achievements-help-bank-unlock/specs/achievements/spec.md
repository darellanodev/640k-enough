## ADDED Requirements

### Requirement: Achievement cards show clear hierarchy and reward copy

Each achievement card SHALL render a header row with the achievement name and its state (`Unlocked` or `Locked` localized), a separate muted description block, and a cyan reward line formatted as `+{reward} Cycles` (English) or `+{reward} Ciclos` (Spanish). Completed cards SHALL use the accent border and full opacity; locked cards SHALL remain muted.

#### Scenario: Completed achievement card in English

- **WHEN** an achievement worth 5000 Cycles is unlocked in English
- **THEN** its card shows the name and `Unlocked` in the header row
- **AND** the description appears on its own muted line
- **AND** the reward line reads `+5,000 Cycles`

#### Scenario: Locked achievement card in Spanish

- **WHEN** an achievement worth 5000 Cycles is locked in Spanish
- **THEN** its header row shows the name and `Bloqueado`
- **AND** the reward line reads `+5.000 Ciclos`

#### Scenario: Language change rebuilds the cards

- **WHEN** the player switches between English and Spanish
- **THEN** the state and reward text are rebuilt in the active locale
