## MODIFIED Requirements

### Requirement: DEBUG_MODE flag gates all debug tooling
The game SHALL have a single boolean flag `DEBUG_MODE` in `src/config.ts` (starting as `true` in the repo, with a comment to set it to `false` before release) and a `DEBUG` values object with `cycles: 100_000`, `sectors: 1_024`, `offlineSeconds: 600` and `prestigePoints: 10`. When `DEBUG_MODE` is `false`, the Debug Tools section MUST NOT exist in the DOM and no debug action SHALL be reachable or executed from the UI. Normal play SHALL be identical with the flag on or off. When `DEBUG_MODE` is `true`, the Debug Tools section SHALL contain 7 full-width buttons, including the `Unlock Cell Arch.` button added by the Cell Architecture feature, all labeled from `src/i18n.ts` and updated on language change.

#### Scenario: Flag off leaves no debug DOM
- **WHEN** the game loads with `DEBUG_MODE = false`
- **THEN** no element with a `debug-` id exists in the document and the System tab shows only the Prestige content
- **AND** clicking is impossible because the buttons were never created

#### Scenario: Flag on shows Debug Tools at the end of the System tab
- **WHEN** the game loads with `DEBUG_MODE = true`
- **THEN** a visually separated "Debug Tools" section with 7 full-width buttons appears after the Reboot button in the System tab
- **AND** the `Unlock Cell Arch.` button is present among them
- **AND** the button texts come from `src/i18n.ts` in EN and ES and follow language changes

### Requirement: No save-format or normal-play behavior change
Debug actions SHALL modify only normal game state and persist through the usual save flow. `SAVE.format` SHALL be 13, matching the Cell Architecture feature save format, and no balance, combat, prestige-formula or offline rule SHALL be changed by debug tooling itself.

#### Scenario: Saves stay compatible
- **WHEN** any debug action runs and the game saves
- **THEN** the save keeps format 13 with the same fields as a normal save
- **AND** the same save loads unchanged in a build with `DEBUG_MODE = false`

## ADDED Requirements

### Requirement: Unlock Cell Architecture debug action
With `DEBUG_MODE` on, the Debug Tools section SHALL include an `Unlock Cell Arch.` button (Spanish: `Desbloquear Arq. Celda`). Activating it SHALL set `cellArchitectureUnlocked` to true in the current run when the tier is `bit`, so the blinking `Upgrade to Cell Architecture` offer appears immediately in the Shop tab without spending CPU Cycles or switching tier. When the tier is already `cell`, or the flag is already true, it SHALL be a no-op. The change SHALL persist through the normal save flow, and the action SHALL do nothing when `DEBUG_MODE` is false.

#### Scenario: Debug button enables the offer instantly
- **WHEN** the player activates `Unlock Cell Arch.` in a `bit` tier run with the offer locked
- **THEN** `cellArchitectureUnlocked` becomes true and the blinking offer appears at the top of the Shop tab
- **AND** no CPU Cycles are spent and the active tier stays `bit`
- **AND** saving and reloading keeps the offer unlocked

#### Scenario: Debug action is localized
- **WHEN** the language changes between English and Spanish while `DEBUG_MODE` is true
- **THEN** the button label switches between `Unlock Cell Arch.` and `Desbloquear Arq. Celda`

#### Scenario: Debug action does not switch the tier
- **WHEN** the player activates `Unlock Cell Arch.` while already in the `cell` tier or with the flag already true
- **THEN** the tier, cycles, pulses, board and save data do not change

#### Scenario: Debug button is absent when the flag is off
- **WHEN** the game loads with `DEBUG_MODE = false`
- **THEN** no unlock button exists in the DOM and the debug action cannot be invoked from the UI
