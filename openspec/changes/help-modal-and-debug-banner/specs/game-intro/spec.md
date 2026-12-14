## MODIFIED Requirements

### Requirement: Start and replay controls

The intro SHALL provide a prominent START SYSTEM button that closes the intro and begins play. The intro MUST open automatically for a new game or first run. A manual replay control MUST NOT be present in the title bar.

#### Scenario: Start begins the game

- **WHEN** the player activates START SYSTEM
- **THEN** the intro closes, `introSeen` is saved as true, and the game starts or resumes

#### Scenario: New game shows the intro

- **WHEN** the player starts a NEW GAME
- **THEN** the intro opens before the new run begins

#### Scenario: No replay control exists

- **WHEN** the game interface renders
- **THEN** the title bar has no INTRO replay button
- **AND** the intro cannot be reopened manually from the title bar

#### Scenario: Escape is protected on first run

- **WHEN** the intro is open for the first time and the player presses Escape
- **THEN** the intro stays open so the START SYSTEM action is not skipped
