# contextual-tips Specification

## Purpose

Define the progressive contextual TIP cards that teach the game's core mechanics in place of the old static help text: a single queued card shown at the moment each mechanic becomes relevant, dismissed by the player, and remembered so it does not repeat.

## Requirements

### Requirement: Contextual tip card

The game SHALL display contextual tips as a compact card anchored to the bottom-left inside the play area, with a dark-mode hard-edge style that matches the rest of the interface. The header label and the dismiss control SHALL use the active locale.

#### Scenario: Tip card layout
- **WHEN** a tip is shown
- **THEN** the card appears inside the play area with roughly a 12-16 px inner margin from the bottom-left corner, using a panel background, a 2 px border, and a hard offset shadow without blur
- **AND** the card has a compact header with the localized tip label on the left and a localized close control on the right, followed by the tip text below

#### Scenario: Localized header and close control
- **WHEN** the active locale is Spanish
- **THEN** the header label reads `CONSEJO` and the dismiss control reads `Cerrar`
- **AND** when the active locale is English they read `TIP` and `Close`

#### Scenario: Only the Close control dismisses a tip
- **WHEN** a tip card is visible
- **THEN** it is dismissed only by activating its close control, and clicking on the canvas does not close it

### Requirement: Progressive tip triggers

The game SHALL show each tip once, at the moment its teaching becomes relevant, using simple text in the active language.

#### Scenario: Start tip
- **WHEN** the active locale is English, the player enters the play board, and the start tip has not been closed before
- **THEN** the game shows the tip: "Click bits to break them manually. Green '1's give 3x more CPU Cycles than '0's."
- **AND** when the active locale is Spanish the equivalent Spanish tip is shown

#### Scenario: Shield tip
- **WHEN** a Shield is present in the current sector and the shield tip has not been closed before
- **THEN** the game shows the shield tip in the active language

#### Scenario: Protected bit tip
- **WHEN** the current sector contains steel-framed protected bits (sector 3 and later) and the protected tip has not been closed before
- **THEN** the game shows the protected bit tip in the active language

#### Scenario: RAM map tip
- **WHEN** the player completes the first Cell and the map tip has not been closed before
- **THEN** the game shows the RAM map tip in the active language

### Requirement: Sequential tip queue

The game SHALL show at most one tip card at a time and SHALL queue additional tips without duplicates.

#### Scenario: One tip at a time
- **WHEN** a tip trigger fires while another tip is still visible
- **THEN** the new tip waits in a first-in, first-out queue and is not shown until the current tip is closed

#### Scenario: Next tip after closing
- **WHEN** the player closes the visible tip and the queue is not empty
- **THEN** the next queued tip appears automatically after a pause of about 300 ms

#### Scenario: No duplicate tips
- **WHEN** a tip is already queued or currently visible
- **THEN** the same tip is not added to the queue again

### Requirement: Closed tip persistence

The game SHALL remember closed tip IDs in saved data so a closed tip does not appear again, and SHALL migrate older saves.

#### Scenario: Closed tips are saved
- **WHEN** the player closes a tip
- **THEN** the tip ID is stored in the save data and loaded back on the next session so that tip does not reappear

#### Scenario: Older saves migrate
- **WHEN** a save created before this feature is loaded
- **THEN** it is accepted with an empty closed-tip list and the player sees tips they have not closed yet

#### Scenario: Full reset clears tip history
- **WHEN** the player performs a full reset of the game
- **THEN** the stored closed-tip history is cleared so tips can appear again
