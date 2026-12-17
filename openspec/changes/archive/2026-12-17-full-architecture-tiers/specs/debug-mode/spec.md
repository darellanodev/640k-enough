# debug-mode

## ADDED Requirements

### Requirement: Debug architecture tier controls
With `DEBUG_MODE` enabled, Debug Tools SHALL provide a `Next Architecture Tier` action and direct actions to jump to the Cell, Chip and Bank tiers. Each jump SHALL skip the tier's requirements and cost, set the architecture tier, remove pulses from the previous tier, and grant 1 free pulse of the target tier.

#### Scenario: Next Architecture Tier advances one step
- **WHEN** the player presses Next Architecture Tier from the `bit` tier
- **THEN** the tier becomes `cell`, prior pulses are removed and 1 Cell Pulse is active

#### Scenario: Direct jump to Bank
- **WHEN** the player presses the Bank jump
- **THEN** the tier becomes `bank` and 1 Bank Pulse is active
- **AND** the 5×2 board is shown immediately

#### Scenario: Debug jumps are hidden when the flag is off
- **WHEN** `DEBUG_MODE` is `false`
- **THEN** the architecture jump actions do not exist in the DOM

## MODIFIED Requirements

### Requirement: DEBUG_MODE flag gates all debug tooling
The game SHALL have a single boolean flag `DEBUG_MODE` in `src/config.ts` (starting as `true` in the repo, with a comment to set it to `false` before release) and a `DEBUG` values object with `cycles: 100_000`, `sectors: 1_024`, `offlineSeconds: 600` and `prestigePoints: 10`. When `DEBUG_MODE` is `false`, the Debug Tools section MUST NOT exist in the DOM and no debug action SHALL be reachable or executed from the UI. Normal play SHALL be identical with the flag on or off.

#### Scenario: Flag off leaves no debug DOM
- **WHEN** the game loads with `DEBUG_MODE = false`
- **THEN** no element with a `debug-` id exists in the document and the System tab shows only the Prestige content
- **AND** clicking is impossible because the buttons were never created

#### Scenario: Flag on shows Debug Tools at the end of the System tab
- **WHEN** the game loads with `DEBUG_MODE = true`
- **THEN** a visually separated "Debug Tools" section with full-width buttons appears after the Reboot button in the System tab
- **AND** the buttons include the existing actions plus the architecture tier jumps
- **AND** the button texts come from `src/i18n.ts` in EN and ES and follow language changes

### Requirement: No save-format or normal-play behavior change
Debug actions SHALL modify only normal game state and persist through the usual save flow. They SHALL NOT add debug-only fields to the save, and no balance, combat, prestige-formula or offline rule SHALL change because of debug tooling.

#### Scenario: Saves stay compatible
- **WHEN** any debug action runs and the game saves
- **THEN** the save uses the same current format with the same fields as normal play
- **AND** the save still loads unchanged in a build with `DEBUG_MODE = false`
