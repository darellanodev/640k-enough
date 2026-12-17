# chip-cleared-toast Specification

## Purpose

Active-play celebration for every completed Chip (excluding the final Chip of the game), including the completion event, non-blocking top-left toast card lifecycle, pixel-art confetti burst, synthesized sound effect, and exclusions outside active play.

## Requirements

### Requirement: Chip completion event during active play
The game SHALL emit an `onChipCleared` event with the completed Chip data every time the player clears the last Cell of a Chip during active play.

The event data SHALL include the zero-based Bank index (0-9), the zero-based Chip index within the Bank (0-63), the number of Chips completed in the current Bank (1-64) and the global KB progress (1-640).

#### Scenario: Every sixteenth Cell completes a Chip
- **WHEN** the player clears the last Cell of a Chip during active play and the completed sector is a multiple of 16
- **THEN** the game emits `onChipCleared` once with the Bank index, Chip index, completed Chips in the Bank and global KB progress for that Chip

#### Scenario: Final Chip of the game is excluded
- **WHEN** the player clears the last Cell of the final Chip at sector 10,240
- **THEN** the game does not emit `onChipCleared`, while the existing victory sequence still runs

#### Scenario: Celebration does not interrupt active play
- **WHEN** a Chip completion event is emitted
- **THEN** the simulation continues without pausing, resetting pulses or requiring player input

### Requirement: No Chip celebration outside active play
The game MUST NOT emit `onChipCleared`, play the Chip sound or spawn confetti inside offline progress handling, saved-game loading or debug shortcuts.

#### Scenario: Offline progress
- **WHEN** offline progress is applied or finished through `applyOffline` or `finishOffline`
- **THEN** no Chip toast event, Chip sound or confetti burst is produced

#### Scenario: Saved game loading
- **WHEN** a saved game is loaded, including a saved game with completed Chips
- **THEN** no Chip toast event, Chip sound or confetti burst is produced

#### Scenario: Debug shortcuts
- **WHEN** a debug action clears a Cell, jumps sectors or completes the debug run
- **THEN** no Chip toast event, Chip sound or confetti burst is produced for those debug actions

### Requirement: Top-left Chip cleared toast card
The UI SHALL show a single non-blocking Chip cleared card anchored to the top-left of the game canvas, inside a frame matching the canvas bounds, without overlapping the top HUD, top-right achievement toasts or bottom-left tip cards.

The card SHALL display the header `1 KB CLEARED` / `1 KB LIBERADO` with a pixel-art chip icon, a title with the Bank and Chip index plus `VERIFIED` / `VERIFICADO`, a Bank progress bar with `X / 64 CHIPS` and a rounded percentage, the `8.192 BITS` label and the next destination `→ Bxx › Cxx`.

#### Scenario: Chip toast content
- **WHEN** an active-play Chip completion event is shown in English or Spanish
- **THEN** the card shows the localized header, Bank and Chip title, Bank progress bar, completed/total Chips text, rounded percentage, bits label and next destination

#### Scenario: Last Chip of a Bank
- **WHEN** the completed Chip has index 63
- **THEN** the progress bar shows 64 / 64 Chips and 100%, and the next destination points to Chip 00 of the following Bank

#### Scenario: Non-blocking placement
- **WHEN** the Chip toast is visible
- **THEN** it accepts no pointer events, does not pause the game and leaves the HUD, achievement toasts and tip cards unobstructed

### Requirement: Single toast updates and auto-dismisses
The UI SHALL reuse one Chip toast element. When another Chip completes while the toast is visible, the UI SHALL replace its content with the new Chip and restart the configured display timer instead of stacking cards.

The toast SHALL hide automatically after the duration configured in `src/config.ts`. Its appearance and dismiss transitions SHALL follow the pixel-art design tokens and respect reduced motion.

#### Scenario: Updating an already visible toast
- **WHEN** a second Chip completes while the Chip toast is still visible
- **THEN** the same card is updated with the new Chip data and its display timer restarts, with only one Chip toast element present

#### Scenario: Automatic hide
- **WHEN** the configured Chip toast duration elapses without another Chip completing
- **THEN** the toast hides automatically

#### Scenario: Language change while visible
- **WHEN** the player changes language while a Chip toast is visible
- **THEN** the visible toast text updates to the newly selected language

### Requirement: Pixel confetti burst for each Chip toast
For each Chip toast appearance or update during active play, the effects system SHALL launch one small burst of square pixel-art confetti from the top-left area of the game canvas using colors from the project palette.

The confetti MUST use a fixed-size preallocated pool, have a short lifetime with gravity and fan-shaped movement, vanish completely after its lifetime, and be cleared by the effects reset. The burst MUST NOT allocate objects per frame.

#### Scenario: Toast triggers one confetti burst
- **WHEN** a Chip toast appears or updates during active play
- **THEN** one confetti burst is launched from the top-left canvas area without creating an unbounded number of particles

#### Scenario: Confetti lifetime and cleanup
- **WHEN** the confetti lifetime elapses or the effects are cleared
- **THEN** all confetti particles are inactive and no longer drawn, with pool entries reused for later bursts

### Requirement: Chip cleared sound
The game SHALL report a short, pleasant `chipCleared` sound name when a Chip clears during active play. The sound system SHALL play it through the existing Web Audio system while respecting mute, `minGap`, `maxVoices` and the existing sound configuration pattern.

#### Scenario: Chip sound plays while unmuted
- **WHEN** a Chip completion event is emitted during active play and sound is unmuted
- **THEN** the game reports the `chipCleared` sound and the sound system plays the configured short effect

#### Scenario: Chip sound respects mute
- **WHEN** the sound is muted and a Chip completes during active play
- **THEN** the sound system does not produce audible output for `chipCleared`
