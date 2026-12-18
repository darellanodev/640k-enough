# architecture-tab Specification

## Purpose

Define the Architecture tab in the right sidebar, showing the four architecture tier cards, their states, purchase interaction, and localization.

## Requirements

### Requirement: Architecture tab exposes four tier cards
The right sidebar SHALL include a dedicated Architecture tab that lists the four tiers in order Bit → Cell → Chip → Bank. Each card SHALL show the tier name, its grid scale (`32×24 Bits`, `4×4 Cells`, `8×8 Chips`, `5×2 Banks`), its current state and its requirement or cost.

#### Scenario: All four cards are listed in order
- **WHEN** the player opens the Architecture tab
- **THEN** four cards appear in the order Bit, Cell, Chip, Bank
- **AND** each card shows its grid scale

#### Scenario: Cards follow the active locale
- **WHEN** the active locale is Spanish
- **THEN** the tab and cards use Spanish labels and number formatting

### Requirement: Architecture card states

Each card SHALL show one of four states: Completed, Active, Ready (blinking when requirements are met and the cost is affordable) or Locked. A Locked card SHALL show the exact cleared-unit requirement and the single Cycle cost. The Cycle cost shown for the purchase SHALL be the same `unlockCost` used to make the tier available; no second Cycles threshold SHALL be shown.

#### Scenario: Completed and Active states

- **WHEN** the active tier is `cell`
- **THEN** the Bit card shows Completed and the Cell card shows Active

#### Scenario: Ready state blinks when affordable

- **WHEN** the next tier's requirements are met and the player has enough Cycles
- **THEN** that card shows Ready with a blinking animation

#### Scenario: Locked state shows exact requirements

- **WHEN** the next tier's requirements are not met or the player cannot afford it
- **THEN** that card shows Locked with the cleared-unit requirement and one Cycle cost
- **AND** no additional Cycles threshold is displayed

### Requirement: Architecture purchase from the Ready card
The Ready card SHALL contain the purchase button for its tier upgrade. Buying from the card SHALL apply the tier transition: set the tier, remove pulses from the previous tier and grant 1 free pulse of the new tier.

#### Scenario: Buy Chip Architecture from the card
- **WHEN** the player presses the buy button on the Ready Chip card
- **THEN** the purchase spends the Cycles and switches the game to the Chip tier
- **AND** the Card moves to Active and the Cell card to Completed

### Requirement: Shop no longer hosts the architecture upgrade
The Shop tab SHALL NOT show the architecture upgrade button or card.

#### Scenario: Shop tab has no architecture button
- **WHEN** the player opens the Shop tab
- **THEN** no upgrade-to-architecture control appears in the Shop panel

### Requirement: Architecture tab localization
All Architecture tab text SHALL come from `src/i18n.ts` in both English and Spanish, and SHALL update when the language changes.

#### Scenario: Hot language switch
- **WHEN** the player switches language while the Architecture tab is open
- **THEN** the tab label, card names, states and requirement texts update immediately
