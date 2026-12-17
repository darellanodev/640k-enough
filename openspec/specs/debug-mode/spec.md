# debug-mode Specification

## Purpose
TBD - created by archiving change debug-mode. Update Purpose after archive.
## Requirements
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

### Requirement: Complete 640 KB jumps to the end and triggers victory

The Debug Tools section SHALL include a Complete 640 KB button only when `DEBUG_MODE` is true. Activating it SHALL jump the current run to Cell 10,240, clear that Cell through the normal completion path, unlock victory achievements (including `enoughForAnybody`), request the victory sound, emit the victory event and open the victory modal. It MUST NOT simulate the skipped Cells or award their bit rewards, and it SHALL do nothing when the run is already finished.

#### Scenario: Complete 640 KB triggers the victory sequence

- **WHEN** the player activates the Complete 640 KB debug button in an unfinished run with `DEBUG_MODE = true`
- **THEN** the run is placed on Cell 10,240, the final Cell is cleared through the normal completion path, achievements check runs, the victory fanfare is requested, and the victory modal opens.

#### Scenario: Complete 640 KB is a no-op after victory

- **WHEN** the player activates Complete 640 KB after the run is already finished
- **THEN** the run state does not change and no duplicate victory sequence is triggered.

#### Scenario: Complete 640 KB label is localized

- **WHEN** the language changes while `DEBUG_MODE` is true
- **THEN** the Complete 640 KB button label updates between English and Spanish together with the other Debug Tools buttons.

### Requirement: +100K Cycles adds cycles directly
With `DEBUG_MODE` on, the cycles button SHALL add exactly `DEBUG.cycles` (100,000) CPU Cycles to the current balance, without the Prestige multiplier, without the fractional carry and without counting as earned cycles for achievements.

#### Scenario: Balance increases by exactly 100,000
- **WHEN** the player clicks "+100K Cycles" with any balance, multiplier and carry
- **THEN** the balance increases by exactly 100,000
- **AND** achievement cycle counters are unchanged
- **AND** the new balance is shown by the HUD and saved by the normal save flow

### Requirement: Clear Cell completes the current Cell
With `DEBUG_MODE` on, the clear-cell button SHALL destroy all remaining bits of the current Cell and run the normal sector-advance path, moving to the next sector. When the game is finished it SHALL do nothing.

#### Scenario: Current Cell clears and sector advances
- **WHEN** the player clicks "Clear Cell" mid-game
- **THEN** the current sector is complete and the game advances to the next sector with a fresh Cell
- **AND** temporary pulses are removed as in a normal sector advance

#### Scenario: Finished game ignores Clear Cell
- **WHEN** the game is finished and the player clicks "Clear Cell"
- **THEN** the sector, bits and finished state do not change

### Requirement: +64 KB silently advances one Bank
With `DEBUG_MODE` on, the bank button SHALL advance `DEBUG.sectors` (1,024) completed sectors from the current sector, clamped at the end of the game, without granting cycle rewards and without recording bits, sectors or cycles for achievements. From sector 1 it SHALL land on sector 1025 with 64 KB cleared, unlocking Prestige. If the jump would complete or pass the last sector, the game SHALL become finished with 0 bits left. Temporary pulses SHALL be removed when the sector changes.

#### Scenario: One Bank jump unlocks Prestige
- **WHEN** the player at sector 1 clicks "+64 KB"
- **THEN** the sector becomes 1025 and bits left decrease by 1,024 × 512
- **AND** Prestige is unlocked (64 KB cleared)
- **AND** cycles, achievement counters and the fractional carry are unchanged

#### Scenario: Jump near the end clamps to finished
- **WHEN** the player clicks "+64 KB" with fewer than 1,024 sectors remaining
- **THEN** the game becomes finished with 0 bits left at the last sector
- **AND** no cycles or achievement rewards are granted

### Requirement: Simulate 10m Offline reuses the real offline flow
With `DEBUG_MODE` on, the offline button SHALL run the offline calculation as if `DEBUG.offlineSeconds` (600) seconds passed, using the same permanent-pulse input as real offline progress. On a valid result it SHALL apply the progress silently, pause the game and open the existing offline modal, so COLLECT resumes, toasts achievements and saves exactly like a real offline return. If the calculation returns null or no progress, it SHALL do nothing (no modal, no pause). While the modal is open or the game is already paused by it, the button SHALL NOT start a second simulation.

#### Scenario: Simulated offline opens the modal
- **WHEN** the player clicks "Simulate 10m Offline" and progress is possible
- **THEN** sectors/bits/cycles advance as in a real 10-minute offline return
- **AND** the offline modal opens showing the simulated elapsed time and gains, with the game paused
- **AND** COLLECT closes the modal, resumes play and saves

#### Scenario: No progress means no modal
- **WHEN** the player clicks "Simulate 10m Offline" and the calculation yields null (e.g. no permanent pulses or finished game)
- **THEN** nothing changes: no modal opens and the game keeps running

### Requirement: +10 BIOS Chips updates Prestige, Game and save together
With `DEBUG_MODE` on, the chips button SHALL add `DEBUG.prestigePoints` (10) BIOS Chips through the `Prestige` owner, then sync `Game` (points and multiplier `1 + points × 0.04`) and save, so the permanent multiplier and the next reload agree.

#### Scenario: Chips and multiplier increase together
- **WHEN** the player clicks "+10 BIOS Chips" with 0 chips
- **THEN** `Prestige.points` becomes 10 and the game multiplier becomes 1.4
- **AND** the System tab shows 10 chips and +40%
- **AND** after saving and reloading, chips and multiplier are still 10 and 1.4

### Requirement: No save-format or normal-play behavior change
Debug actions SHALL modify only normal game state and persist through the usual save flow. They SHALL NOT add debug-only fields to the save, and no balance, combat, prestige-formula or offline rule SHALL change because of debug tooling.

#### Scenario: Saves stay compatible
- **WHEN** any debug action runs and the game saves
- **THEN** the save uses the same current format with the same fields as normal play
- **AND** the save still loads unchanged in a build with `DEBUG_MODE = false`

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

### Requirement: Persistent DEBUG MODE banner

While `DEBUG_MODE` is true, the game SHALL render a persistent localized DEBUG MODE banner with a yellow background and high-contrast dark bold text. The banner MUST stay visible above open dialogs and MUST NOT cover critical controls. When `DEBUG_MODE` is false, the banner MUST NOT exist in the DOM.

#### Scenario: Banner is visible while debug mode is on

- **WHEN** the game loads with `DEBUG_MODE = true`
- **THEN** a yellow DEBUG MODE banner is visible at all times
- **AND** its text follows the active language

#### Scenario: Banner stays above dialogs

- **WHEN** a modal dialog is open with `DEBUG_MODE = true`
- **THEN** the DEBUG MODE banner remains visible above the dialog

#### Scenario: No banner when debug mode is off

- **WHEN** the game loads with `DEBUG_MODE = false`
- **THEN** no debug banner element exists in the document

