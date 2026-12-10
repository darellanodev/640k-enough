# contextual-tips Specification

## Purpose

Define the progressive contextual TIP cards that teach the game's core mechanics in place of the old static help text: a single queued card shown at the moment each mechanic becomes relevant, dismissed by the player, and remembered so it does not repeat.

## Requirements

### Requirement: Contextual tip card

The game SHALL display contextual tips as a compact card anchored to the bottom-left inside the play area, with a dark-mode hard-edge style that matches the rest of the interface.

#### Scenario: Tip card layout
- **WHEN** a tip is shown
- **THEN** the card appears inside the play area with roughly a 12-16 px inner margin from the bottom-left corner, using a panel background, a 2 px border, and a hard offset shadow without blur
- **AND** the card has a compact header with a `TIP` label on the left and a clickable `Close` control on the right, followed by the tip text below

#### Scenario: Only the Close control dismisses a tip
- **WHEN** a tip card is visible
- **THEN** it is dismissed only by activating its `Close` control, and clicking on the canvas does not close it

### Requirement: Progressive tip triggers

The game SHALL show each tip once, at the moment its teaching becomes relevant, using simple English text.

#### Scenario: Start tip
- **WHEN** the player enters the play board and the start tip has not been closed before
- **THEN** the game shows the tip: "Click bits to break them manually. Green '1's give 3x more CPU Cycles than '0's."

#### Scenario: Shield tip
- **WHEN** a Shield is present in the current sector and the shield tip has not been closed before
- **THEN** the game shows the tip: "Steel Shields block pulses. Hit them to knock off all Pins, then hit once more to drop the plate."

#### Scenario: Protected bit tip
- **WHEN** the current sector contains steel-framed protected bits (sector 3 and later) and the protected tip has not been closed before
- **THEN** the game shows the tip: "Bits with steel frames take multiple hits (one pip per hit) and pay multiplied rewards."

#### Scenario: RAM map tip
- **WHEN** the player completes the first Cell and the map tip has not been closed before
- **THEN** the game shows the tip: "Click the LOCATION card in the top HUD to open the 640K RAM Map and inspect your progress."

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
