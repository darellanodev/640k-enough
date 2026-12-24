## ADDED Requirements

### Requirement: Stable release title badge
The title screen SHALL show a stable release version badge and SHALL NOT present an Early Access label.

#### Scenario: English title screen
- **WHEN** the title screen renders in English
- **THEN** the badge SHALL read `v{version}` with the package version interpolated

#### Scenario: Spanish title screen
- **WHEN** the title screen renders in Spanish
- **THEN** the badge SHALL read `v{version}` with the package version interpolated

#### Scenario: Static fallback
- **WHEN** index.html is read before i18n initializes
- **THEN** its title badge fallback SHALL represent the stable release format without an Early Access label
