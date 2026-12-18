# help-modal Specification

## Purpose

Define the Help dialog that replaces the INTRO replay control: a compact `?` button in the top bar opens a pixel-art modal that pauses the running game and explains the essentials (objective, bits and shields, pulses and clicks, architecture tiers, offline progress and Reboot, RAM Map and achievements), with a full-width CLOSE/CERRAR button and Escape-to-close.

## Requirements

### Requirement: Help entry point replaces intro replay

The title bar SHALL show a compact `?` Help button in place of the INTRO replay button. The button MUST use the existing compact top-bar button styling and SHALL expose a localized accessible name. The intro cinematic MUST NOT be replayable from the title bar.

#### Scenario: Help button is visible during play

- **WHEN** the game interface renders
- **THEN** the title bar shows a compact `?` button
- **AND** no INTRO replay button is present

#### Scenario: Help button has an accessible name

- **WHEN** assistive technology reads the Help button
- **THEN** it reports the localized Help label for the active language

### Requirement: Help modal opens and pauses the game

Activating the Help button SHALL open a pixel-art modal and pause the running game. While the modal is open the simulation MUST NOT advance. Closing the modal SHALL resume the game only when it was running before the modal opened.

#### Scenario: Opening Help pauses play

- **WHEN** the player activates the Help button during an active run
- **THEN** the Help modal opens
- **AND** the simulation stops until the modal closes

#### Scenario: Closing Help resumes play

- **WHEN** the player closes the Help modal from an active run
- **THEN** the game resumes from the same state

#### Scenario: Help from a paused game stays paused

- **WHEN** the player opens Help while the game is not running
- **THEN** closing the modal does not start the game

### Requirement: Help modal content explains the essentials

The Help modal SHALL present short, scannable instructions covering the objective, bits and shields, pulses and clicks, architecture tiers, offline progress and Reboot, and where to find the RAM Map and achievements. All text SHALL come from the translation catalog.

#### Scenario: Core rules are listed

- **WHEN** the Help modal is open
- **THEN** it states that the goal is to clear 640 KB in 10,240 cells
- **AND** it explains `0` bits, `1` bits, protected bits and breaking shield Pins
- **AND** it describes Normal, Blast and Piercing pulses and manual clicks
- **AND** it explains that moving up the architecture layers Bit -> Cell -> Chip -> Bank breaks larger blocks and pays far more Cycles
- **AND** it mentions offline progress and the permanent Reboot multiplier

#### Scenario: Map and achievements are referenced

- **WHEN** the Help modal is open
- **THEN** it mentions that the LOCATION card opens the 640 KB RAM Map
- **AND** it mentions that achievements are in the sidebar

### Requirement: Help modal closes with a button or Escape

The Help modal SHALL provide a full-width CLOSE/CERRAR button and SHALL close when the player presses Escape. Both paths MUST use the same close-and-resume behavior.

#### Scenario: Close button closes Help

- **WHEN** the player activates CLOSE/CERRAR
- **THEN** the modal closes and the game resumes as described above

#### Scenario: Escape closes Help

- **WHEN** the Help modal is open and the player presses Escape
- **THEN** the modal closes and the game resumes as described above
