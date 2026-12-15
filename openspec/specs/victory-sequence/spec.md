# victory-sequence Specification

## Purpose

Define the victory sequence when the player clears all 640 KB (Cell 10,240): the finish condition, the victory modal and summary, fanfare, localization/focus, the REBOOT SYSTEM and TITLE SCREEN actions, offline completion deferring victory until COLLECT, and finished-save CONTINUE reopening the modal.

## Requirements

### Requirement: Victory triggers at 640 KB

When the final active bit of Cell 10,240 breaks during normal play, the game SHALL mark the run as finished, stop the pulse simulation, run the achievements check (including `enoughForAnybody`), update the best record when it improves, request the `victory` sound through the sound callback, and emit a victory event once. The victory sound SHALL be a synthesized fanfare defined in `SOUND` in `src/config.ts`, respecting global mute, `maxVoices` and `minGap`. The UI SHALL open the victory modal in response. A run that is already finished MUST NOT emit the victory event again.

#### Scenario: Clearing Cell 10,240 opens the victory modal

- **WHEN** the last active bit of Cell 10,240 is destroyed in normal play
- **THEN** the run is marked finished, pulse simulation stops, achievements are checked, the best record updates if improved, the `victory` sound is requested once, and the victory modal opens.

#### Scenario: Victory fires once

- **WHEN** the run is already finished and game updates continue
- **THEN** the victory event, fanfare and modal are not triggered again.

#### Scenario: Mute silences the fanfare

- **WHEN** global sound is muted and the final bit breaks
- **THEN** no audio is audible and the victory modal still opens.

### Requirement: Offline completion defers victory until COLLECT

When offline progress reaches the final bit of Cell 10,240, applying that offline progress SHALL mark the run as finished but MUST NOT open the victory modal or play the fanfare yet. The offline summary modal SHALL be shown first. Activating COLLECT SHALL finish the offline flow, run achievements, request the victory sound, emit the victory event once and open the victory modal instead of resuming play.

#### Scenario: Offline completion shows the offline summary first

- **WHEN** offline progress reaches 640 KB and the offline flow is applied
- **THEN** the run is finished, gameplay is paused, only the offline summary modal opens, and the victory modal and fanfare are not triggered.

#### Scenario: COLLECT after offline completion opens victory

- **WHEN** the player activates COLLECT in the offline summary after offline progress finished the run
- **THEN** the offline modal closes, achievements reconcile, the `victory` sound is requested, and the victory modal opens with gameplay still paused.

### Requirement: Victory modal and summary

The game SHALL show a blocking native dialog with id `victory` that follows `DESIGN.md`. The modal SHALL contain a retro header about 640 KB cleared and memory liberated, a dialogue area using the animated pixel portrait from `src/data/intro_avatar.json` with the typewriter effect and synthesized intro voice, and a summary with the total Cells cleared (`10,240 / 10,240`), BIOS Chips total including pending chips from the completed run with a pending note (for example `35 (+25)`), Reboots performed, and lifetime CPU Cycles earned (`achievements.stats.cyclesEarned`). Summary numbers SHALL use the active locale number formatting. Clicking the dialogue area SHALL complete the typewriter text. Escape MUST NOT close the victory modal.

#### Scenario: Modal shows header, portrait dialogue and summary

- **WHEN** the victory modal opens after a completed run
- **THEN** it shows the localized retro header, the animated 16x16 portrait, typed dialogue, and summary rows for Cells cleared `10,240 / 10,240`, BIOS Chips total including pending chips with the pending note, Reboots performed, and lifetime CPU Cycles earned.

#### Scenario: Dialogue uses the intro presentation

- **WHEN** the victory modal opens
- **THEN** the portrait animates, the closing dialogue is typed with the synthesized voice, and clicking the dialogue panel completes the text immediately.

#### Scenario: Escape is ignored

- **WHEN** the player presses Escape while the victory modal is open
- **THEN** the victory modal stays open.

### Requirement: REBOOT SYSTEM action in the victory modal

The victory modal SHALL offer a REBOOT SYSTEM action. Activating it SHALL close the victory modal and perform the existing Prestige Reboot directly without opening the System-tab confirmation dialog. It SHALL award the pending BIOS Chips from the completed 640 KB run (25 at 640 KB), add them to the total, increase the Reboot count, apply the new multiplier, reset the run to Cell 1 with the starting pulse, shop upgrades, click bonuses and temporary pulse state reset, preserve BIOS Chips, Reboot count, achievements and counters, best record, closed tips and settings, save the result and resume play on the fresh run.

#### Scenario: Direct reboot from the victory modal

- **WHEN** the player activates REBOOT SYSTEM in the victory modal after clearing 640 KB
- **THEN** the victory modal closes, no Reboot confirmation dialog opens, the total BIOS Chips increase by 25, the Reboot count increases by 1, the multiplier updates, the run resets to Cell 1, the shop resets, achievements and best record are preserved, and the game saves.

#### Scenario: Fresh run starts after reboot

- **WHEN** the direct Reboot from the victory modal finishes
- **THEN** gameplay resumes on Cell 1 of a new run with the starting pulse and no leftover victory lock.

### Requirement: TITLE SCREEN action and finished-save CONTINUE

The victory modal SHALL offer a TITLE SCREEN action that saves the completed run, updates the best record, closes the victory modal and opens the title screen. On the title screen, CONTINUE GAME SHALL remain available for the finished save and selecting it SHALL reopen the victory modal instead of resuming the stopped simulation. Choosing NEW GAME from the title screen SHALL keep the existing total-restart semantics: it erases the save (including achievements and BIOS Chips) and opens the System Intro, while the best record survives.

#### Scenario: Title screen action returns to the menu

- **WHEN** the player activates TITLE SCREEN in the victory modal
- **THEN** the completed run is saved, the victory modal closes, the title screen opens, and CONTINUE GAME is available.

#### Scenario: Continue on a finished save reopens victory

- **WHEN** the player activates CONTINUE GAME on a finished save
- **THEN** the title screen closes and the victory modal opens for that completed run without showing the System Intro.

#### Scenario: New game after victory is a total restart

- **WHEN** the player confirms NEW GAME from the title screen after a victory
- **THEN** the save, achievements and BIOS Chips reset, the System Intro opens, and only the best record remains.

### Requirement: Victory modal localization and focus

All victory modal text, dialogue, summary labels, pending note and action labels SHALL come from `src/i18n.ts` with matching English and Spanish keys. Changing the language while the victory modal is open SHALL update all visible victory text and the dialogue language without closing the modal or losing the completed run. Opening the victory modal SHALL move keyboard focus to the primary action and keep both actions reachable by keyboard.

#### Scenario: Language change updates an open victory modal

- **WHEN** the player changes the language while the victory modal is open
- **THEN** the header, dialogue, summary labels, pending note, action buttons and the Complete 640 KB debug label update to the selected language and the modal stays open.

#### Scenario: Focus moves to the primary action

- **WHEN** the victory modal opens
- **THEN** keyboard focus moves to the REBOOT SYSTEM button and both final actions are reachable with the keyboard.
