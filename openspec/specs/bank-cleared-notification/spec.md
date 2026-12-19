# bank-cleared-notification Specification

## Purpose

Active-play celebration for every completed Bank (B00 through B08, excluding the final Bank B09), including the completion event, the single top-center banner lifecycle, localized copy, synthesized Bank sound effect, and exclusions outside active play.

## Requirements

### Requirement: Bank completion event during active play
The game SHALL emit an `onBankCleared` event every time the player clears the 64th Chip of a Bank during active play for Banks B00 through B08.

The event data SHALL include the zero-based Bank index and the cumulative KB cleared after that Bank (`(bank + 1) * 64`).

#### Scenario: Every 64th Chip completes a Bank
- **WHEN** the player clears Chip 63 (the 64th Chip) of a Bank during active play
- **THEN** the game emits `onBankCleared` once with the Bank index and cumulative KB cleared

#### Scenario: Final Bank is excluded
- **WHEN** the player clears the last Chip of Bank B09 at sector 10,240
- **THEN** the game does not emit `onBankCleared`, while the existing victory sequence still runs

#### Scenario: Bank event follows Chip event
- **WHEN** a Bank completes during active play
- **THEN** the game emits the Chip cleared event first and then the Bank cleared event, and the simulation continues without interruption

### Requirement: No Bank celebration outside active play
The game MUST NOT emit `onBankCleared` and MUST NOT report the Bank sound inside offline progress handling, saved-game loading or debug shortcuts.

#### Scenario: Offline progress
- **WHEN** offline progress is applied or finished through `applyOffline` or `finishOffline`
- **THEN** no Bank cleared event or Bank sound is produced

#### Scenario: Saved game loading
- **WHEN** a saved game is loaded, including a saved game with completed Banks
- **THEN** no Bank cleared event or Bank sound is produced

#### Scenario: Debug shortcuts
- **WHEN** a debug action clears a Bank, advances sectors or completes the debug run
- **THEN** no Bank cleared event or Bank sound is produced for those debug actions

### Requirement: Top-center Bank cleared banner
The UI SHALL show a single non-blocking Bank cleared banner anchored at the top-center of the game frame, without covering the center of the canvas or overlapping the top HUD, achievement toasts or tip cards.

The banner SHALL display `BANK XX CLEARED // 64 KB` in English and `BANCO XX COMPLETADO // 64 KB` in Spanish, using a two-digit zero-based Bank index and the `--star` yellow accent.

#### Scenario: Bank banner content
- **WHEN** a Bank cleared event is shown in English or Spanish
- **THEN** the banner shows the localized text with the two-digit Bank index and 64 KB

#### Scenario: Non-blocking placement
- **WHEN** the Bank banner is visible
- **THEN** it accepts no pointer events, does not pause the game and does not cover the center of the play area

#### Scenario: Narrow game frame
- **WHEN** the game frame is narrow
- **THEN** the Bank banner moves below the Chip toast so the two banners do not overlap

### Requirement: Single Bank banner updates and auto-dismisses
The UI SHALL reuse one Bank banner element. When another Bank completes while the banner is visible, the UI SHALL replace its content and restart the configured display timer instead of stacking banners.

The banner SHALL hide automatically after the duration configured in `src/config.ts`. Its appearance and dismiss transitions SHALL follow the pixel-art design tokens and respect reduced motion.

#### Scenario: Updating an already visible banner
- **WHEN** a second Bank completes while the Bank banner is still visible
- **THEN** the same banner is updated with the new Bank data and its display timer restarts, with only one Bank banner element present

#### Scenario: Automatic hide
- **WHEN** the configured Bank banner duration elapses without another Bank completing
- **THEN** the banner hides automatically

#### Scenario: Language change while visible
- **WHEN** the player changes language while a Bank banner is visible
- **THEN** the visible banner text updates to the newly selected language

### Requirement: Bank cleared sound
The game SHALL report a `bankCleared` sound name when a Bank completes during active play. The sound system SHALL play a synthesized four-note ascending arpeggio through the existing Web Audio system while respecting mute, `minGap`, `maxVoices` and the sound configuration pattern.

#### Scenario: Bank sound plays while unmuted
- **WHEN** a Bank completion event is emitted during active play and sound is unmuted
- **THEN** the game reports the `bankCleared` sound and the sound system plays the configured four-note arpeggio

#### Scenario: Bank sound respects mute
- **WHEN** the sound is muted and a Bank completes during active play
- **THEN** the sound system does not produce audible output for `bankCleared`

### Requirement: Bank feedback does not add confetti
Bank completion MUST NOT launch its own confetti burst. The existing Chip toast, Chip sound and Chip confetti SHALL remain unchanged.

#### Scenario: Bank completion without extra confetti
- **WHEN** a Bank completes during active play
- **THEN** only the existing Chip confetti burst is launched and no additional Bank confetti burst is created
