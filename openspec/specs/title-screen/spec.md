# title-screen

## Purpose

Provide a launch title screen that lets the player continue a saved run or start a new one, shows the persistent best record, and credits the author.

## Requirements

### Requirement: Launch title screen
The app SHALL present a centered title screen overlay on launch before gameplay begins, and gameplay SHALL remain stopped while it is shown.

#### Scenario: Launch without a save
- **WHEN** the app loads and no valid save exists
- **THEN** the title screen is shown and only NEW GAME is offered

#### Scenario: Launch with a save
- **WHEN** the app loads and a valid save exists
- **THEN** the title screen is shown with CONTINUE GAME (highlighted) and NEW GAME

### Requirement: Continue game
CONTINUE GAME SHALL resume the saved run directly without showing the System Intro. When the save contains valid offline progress, CONTINUE GAME SHALL first show the offline summary modal, paused, and resume play only after the player activates COLLECT. When the saved run is already finished and has no pending offline progress to collect, CONTINUE GAME SHALL reopen the victory modal for that completed run instead of resuming the stopped simulation.

#### Scenario: Resume a saved run
- **WHEN** the player activates CONTINUE GAME and the save is not finished and there is no valid offline progress
- **THEN** the title screen closes and play resumes from saved progress without opening the System Intro

#### Scenario: Resume with offline progress
- **WHEN** the player activates CONTINUE GAME and the save is not finished and has valid offline progress
- **THEN** the title screen closes, the offline summary modal opens with gameplay paused, and play resumes after COLLECT without opening the System Intro

#### Scenario: Resume a finished run
- **WHEN** the player activates CONTINUE GAME and the save is already finished at 640 KB
- **THEN** the title screen closes and the victory modal opens for that completed run without opening the System Intro or the offline summary modal.

### Requirement: New game
NEW GAME SHALL always be available; when a save exists it SHALL require an in-button confirmation before discarding, and SHALL open the System Intro before play starts.

#### Scenario: New game without a save
- **WHEN** the player activates NEW GAME with no save
- **THEN** the System Intro opens and, after START SYSTEM, a fresh run begins

#### Scenario: New game with a save
- **WHEN** the player activates NEW GAME while a save exists
- **THEN** the button asks for a second confirmation and, once confirmed, the save is erased, the System Intro opens, and a fresh run begins after START SYSTEM

### Requirement: Persistent best record
The game SHALL store best historical progress (best RAM KB + furthest location) in `localStorage` under a key separate from the run save, keep it across run deletion, and update it when current progress exceeds it.

#### Scenario: Improve the record
- **WHEN** current progress exceeds the stored best record
- **THEN** the record is updated and persisted

#### Scenario: Reset independence
- **WHEN** the run is erased via NEW GAME or Reset
- **THEN** the best record remains stored

#### Scenario: Show the record
- **WHEN** the title screen is shown
- **THEN** it displays the best record as "X / 640.0 KB (Y%)" and the furthest location as "B.. › C.. › CELL .."

### Requirement: Footer credits
The title footer SHALL show a 64x64 author logo resolved through the deployed application base with a clean fallback when missing, "Created by Darellanodev", and a "★ Star on GitHub" link opening `https://github.com` in a new tab.

#### Scenario: Logo present
- **WHEN** the logo asset exists
- **THEN** it SHALL render at 64x64 with pixelated scaling on root and GitHub Pages subpath deployments

#### Scenario: Logo missing
- **WHEN** the logo fails to load
- **THEN** a monogram fallback SHALL be shown and the layout SHALL stay intact

#### Scenario: GitHub link
- **WHEN** the player activates the GitHub link
- **THEN** `https://github.com` SHALL open in a new tab

### Requirement: Stable release title badge
The title screen SHALL show a stable release version badge and SHALL NOT present an Early Access label.

#### Scenario: English title screen
- **WHEN** the title screen renders in English
- **THEN** the badge SHALL read `v{version}` with the package version interpolated

#### Scenario: Spanish title screen
- **WHEN** the title screen renders in Spanish
- **THEN** the badge SHALL read `v{version}` with the package version interpolated

#### Scenario: Static fallback
- **WHEN** index.html is read before i18n initializes
- **THEN** its title badge fallback SHALL represent the stable release format without an Early Access label
