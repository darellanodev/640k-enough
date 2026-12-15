## MODIFIED Requirements

### Requirement: DEBUG_MODE flag gates all debug tooling
The game SHALL have a single boolean flag DEBUG_MODE in src/config.ts (starting as true in the repo, with a comment to set it to false before release) and a DEBUG values object with cycles: 100_000, sectors: 1_024, offlineSeconds: 600 and prestigePoints: 10. When DEBUG_MODE is false, the Debug Tools section MUST NOT exist in the DOM and no debug action SHALL be reachable or executed from the UI. Normal play SHALL be identical with the flag on or off.

#### Scenario: Flag off leaves no debug DOM
- **WHEN** the game loads with DEBUG_MODE = false
- **THEN** no element with a debug- id exists in the document and the System tab shows only the Prestige content
- **AND** clicking is impossible because the buttons were never created.

#### Scenario: Flag on shows Debug Tools at the end of the System tab
- **WHEN** the game loads with DEBUG_MODE = true
- **THEN** a visually separated "Debug Tools" section with 6 full-width buttons appears after the Reboot button in the System tab
- **AND** the button texts come from src/i18n.ts in EN and ES and follow language changes.

## ADDED Requirements

### Requirement: Complete 640 KB jumps to the end and triggers victory
The Debug Tools section SHALL include a Complete 640 KB button only when DEBUG_MODE is true. Activating it SHALL jump the current run to Cell 10,240, clear that Cell through the normal completion path, unlock victory achievements (including `enoughForAnybody`), request the victory sound, emit the victory event and open the victory modal. It MUST NOT simulate the skipped Cells or award their bit rewards, and it SHALL do nothing when the run is already finished.

#### Scenario: Complete 640 KB triggers the victory sequence
- **WHEN** the player activates the Complete 640 KB debug button in an unfinished run with DEBUG_MODE = true
- **THEN** the run is placed on Cell 10,240, the final Cell is cleared through the normal completion path, achievements check runs, the victory fanfare is requested, and the victory modal opens.

#### Scenario: Complete 640 KB is a no-op after victory
- **WHEN** the player activates Complete 640 KB after the run is already finished
- **THEN** the run state does not change and no duplicate victory sequence is triggered.

#### Scenario: Complete 640 KB label is localized
- **WHEN** the language changes while DEBUG_MODE is true
- **THEN** the Complete 640 KB button label updates between English and Spanish together with the other Debug Tools buttons.
