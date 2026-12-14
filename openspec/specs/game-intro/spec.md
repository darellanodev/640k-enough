# game-intro Specification

## Purpose

Define the first-run intro modal that introduces the game's 640 KB premise, renders an animated pixel portrait, types the dialogue with retro voice blips, and persists that it was seen.

## Requirements

### Requirement: First-run intro presentation

The system SHALL show the intro modal before gameplay when there is no saved game or when the saved game has `introSeen` set to false. The game loop MUST NOT start until the intro closes.

#### Scenario: First visit shows intro

- **WHEN** the game loads without a saved game
- **THEN** the intro modal is visible and the game has not started

#### Scenario: Saved player skips intro

- **WHEN** the game loads with a valid save where `introSeen` is true
- **THEN** the intro modal does not open automatically and the game starts normally

#### Scenario: Old save without introSeen shows intro

- **WHEN** the game loads a save from an older format that has no `introSeen` value
- **THEN** `introSeen` is treated as false and the intro modal opens before gameplay

### Requirement: Pixel portrait animation

The intro SHALL render the `80s_engineer` 16x16 portrait from `src/data/intro_avatar.json` on a canvas scaled to 128x128 CSS pixels with smoothing disabled. Eyes and mouth MUST animate independently using the frame combinations defined in the JSON.

#### Scenario: Portrait is pixelated

- **WHEN** the intro modal opens
- **THEN** the portrait is drawn from 16x16 frames and scaled to 128x128 without image smoothing

#### Scenario: Mouth moves while typing

- **WHEN** dialogue text is being typed
- **THEN** the mouth alternates between closed and open frames every 90 ms

#### Scenario: Mouth closes when typing ends

- **WHEN** the dialogue finishes or is completed instantly
- **THEN** the portrait uses a closed-mouth frame while the eyes may continue to blink

#### Scenario: Portrait blinks while idle or talking

- **WHEN** the intro is open
- **THEN** the eyes blink for 150 ms at a random interval between 2.5 and 4 seconds

#### Scenario: Reduced motion disables blinking

- **WHEN** the user prefers reduced motion
- **THEN** the portrait does not run the blink animation

### Requirement: Typewriter dialogue

The intro SHALL type this dialogue letter by letter: "In 1981, 64 KB was standard, and 640 KB felt like magic. The rumor says: '640K ought to be enough for anybody.' Well, it wasn't. Prove them wrong and wipe every last bit of this 640 KB memory!" The player MUST be able to complete the text immediately.

#### Scenario: Text types progressively

- **WHEN** the intro opens for the first time in a session
- **THEN** the dialogue appears one character at a time

#### Scenario: Click completes the text

- **WHEN** the player clicks the intro content while text is still typing
- **THEN** the full dialogue appears immediately and the mouth closes

#### Scenario: Start button does not complete only

- **WHEN** the player clicks the START SYSTEM button
- **THEN** the click activates the button instead of being handled as a request to complete the text

#### Scenario: Replay starts from the beginning

- **WHEN** the player opens the intro again from the title bar
- **THEN** the dialogue starts typing from the first character

### Requirement: Retro voice blips

For each visible non-space character shown by the typewriter, the system SHALL attempt to play one short retro voice blip. A blip MUST last about 30-40 ms, use a square or triangle wave around 140-170 Hz with slight random frequency variation, and respect the game's mute setting and audio limits.

#### Scenario: Blip per visible character

- **WHEN** a non-space character becomes visible during typing
- **THEN** one short low-pitched blip is requested

#### Scenario: Spaces stay silent

- **WHEN** a space character becomes visible
- **THEN** no voice blip is played

#### Scenario: Muted intro is silent

- **WHEN** the game sound is muted
- **THEN** the intro plays no voice blips

#### Scenario: Locked audio does not break the intro

- **WHEN** the browser has not allowed audio playback yet
- **THEN** voice blips are skipped without errors and the dialogue keeps typing

### Requirement: Start and replay controls

The intro SHALL provide a prominent START SYSTEM button that closes the intro and begins play. The intro MUST open automatically for a new game or first run. A manual replay control MUST NOT be present in the title bar.

#### Scenario: Start begins the game

- **WHEN** the player activates START SYSTEM
- **THEN** the intro closes, `introSeen` is saved as true, and the game starts or resumes

#### Scenario: New game shows the intro

- **WHEN** the player starts a NEW GAME
- **THEN** the intro opens before the new run begins

#### Scenario: No replay control exists

- **WHEN** the game interface renders
- **THEN** the title bar has no INTRO replay button
- **AND** the intro cannot be reopened manually from the title bar

#### Scenario: Escape is protected on first run

- **WHEN** the intro is open for the first time and the player presses Escape
- **THEN** the intro stays open so the START SYSTEM action is not skipped

### Requirement: Intro persistence and migration

The save data SHALL store `introSeen`. The save format SHALL increase to 6, and the system SHALL accept formats 1 through 6 without losing progress.

#### Scenario: Intro seen is persisted

- **WHEN** the player completes the intro and the game saves
- **THEN** the stored save contains `introSeen` as true

#### Scenario: Older saves migrate

- **WHEN** the system reads a format 1-5 save
- **THEN** the save loads normally and `introSeen` defaults to false

#### Scenario: Reset shows intro again

- **WHEN** the player resets the game and the save is deleted
- **THEN** the next load shows the intro again
