## MODIFIED Requirements

### Requirement: Continue game
CONTINUE GAME SHALL resume the saved run directly without showing the System Intro. When the save contains valid offline progress, CONTINUE GAME SHALL first show the offline summary modal, paused, and resume play only after the player activates COLLECT.

#### Scenario: Resume a saved run
- **WHEN** the player activates CONTINUE GAME and there is no valid offline progress
- **THEN** the title screen closes and play resumes from saved progress without opening the System Intro

#### Scenario: Resume with offline progress
- **WHEN** the player activates CONTINUE GAME and the save has valid offline progress
- **THEN** the title screen closes, the offline summary modal opens with gameplay paused, and play resumes after COLLECT without opening the System Intro
