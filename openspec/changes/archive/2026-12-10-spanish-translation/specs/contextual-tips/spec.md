# contextual-tips Specification

## MODIFIED Requirements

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
