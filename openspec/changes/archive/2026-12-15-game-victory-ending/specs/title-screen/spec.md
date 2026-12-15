## MODIFIED Requirements

### Requirement: Continue game
CONTINUE GAME SHALL resume the saved run directly without showing the System Intro. When the save contains valid offline progress, CONTINUE GAME SHALL first show the offline summary modal, paused, and resume play only after the player activates COLLECT. When the saved run is already finished and has no pending offline progress to collect, CONTINUE GAME SHALL reopen the victory modal for that completed run instead of resuming the stopped simulation.

#### Scenario: Resume a saved run
- **WHEN** the player activates CONTINUE GAME and the save is not finished and there is no valid offline progress
- **THEN** the title screen closes and play resumes from saved progress without opening the System Intro.

#### Scenario: Resume with offline progress
- **WHEN** the player activates CONTINUE GAME and the save is not finished and has valid offline progress
- **THEN** the title screen closes, the offline summary modal opens with gameplay paused, and play resumes after COLLECT without opening the System Intro.

#### Scenario: Resume a finished run
- **WHEN** the player activates CONTINUE GAME and the save is already finished at 640 KB
- **THEN** the title screen closes and the victory modal opens for that completed run without opening the System Intro or the offline summary modal.
