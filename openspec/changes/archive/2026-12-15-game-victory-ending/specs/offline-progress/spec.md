## MODIFIED Requirements

### Requirement: Offline summary modal
After CONTINUE GAME, when there is valid offline progress, the game SHALL show a blocking pixel-art modal that follows the design system and keeps the title screen closed. The modal SHALL show the elapsed time (with a note when the cap was reached), the bits cleared, the sectors cleared, the CPU Cycles earned, and one COLLECT button. Escape SHALL NOT close the modal, and gameplay SHALL stay paused until COLLECT. When the offline result finishes the run, the victory modal and fanfare MUST wait until COLLECT; after COLLECT the offline modal closes and the victory sequence opens instead of resuming gameplay.

#### Scenario: Summary is shown
- **WHEN** CONTINUE GAME loads a run with valid offline progress
- **THEN** the title screen closes, the offline modal opens, gameplay is paused, and the numbers match the applied result.

#### Scenario: Cap note
- **WHEN** the offline result reached OFFLINE.maxHours
- **THEN** the modal shows the elapsed time with the localized maximum-time note.

#### Scenario: Victory is deferred while the summary is open
- **WHEN** offline progress reaches the final bit of Cell 10,240 and the offline summary is displayed
- **THEN** only the offline modal is open, the run is marked finished, and neither the victory modal nor the victory fanfare has started.

#### Scenario: Collect resumes play
- **WHEN** the player activates COLLECT and the offline result did not finish the run
- **THEN** the modal closes, gameplay resumes from the updated state, achievement toasts may appear, and the run is saved.

#### Scenario: Collect finishes the run and opens victory
- **WHEN** the player activates COLLECT and the offline result finished the run
- **THEN** the offline modal closes, achievements reconcile and their toasts may appear, the victory fanfare plays, the victory modal opens, the run is saved, and gameplay stays paused for the victory modal.

#### Scenario: Escape is ignored
- **WHEN** the player presses Escape while the offline modal is open
- **THEN** the modal stays open.
