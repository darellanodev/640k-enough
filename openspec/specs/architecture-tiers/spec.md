# architecture-tiers Specification

## Purpose

Define the four architecture tiers (`bit`, `cell`, `chip`, `bank`), generic tier boards, tier upgrade requirements, tier transitions, tier pulse combat, shields per tier, and final victory.

## Requirements

### Requirement: Four architecture tiers with generic boards
The game SHALL support four architecture tiers in order: `bit`, `cell`, `chip` and `bank`. Each tier SHALL render through one generic tier grid driven by a tier configuration: `bit` renders the 32×24 bit grid; `cell`, `chip` and `bank` render sparse global ASCII silhouettes using their selected tier catalog and real pattern dimensions. Each non-Bit unit SHALL show its label (Cells `CELL 00`.., Chips `C00`..`C63`, Banks `B00`..`B09`), remaining health and an integrity bar.

#### Scenario: Cell tier board
- **WHEN** the architecture tier is `cell`
- **THEN** the canvas renders the selected 6-column-class pattern layout of 16 active Cells at `#` positions
- **AND** `.` positions remain empty

#### Scenario: Chip tier board
- **WHEN** the architecture tier is `chip`
- **THEN** the canvas renders the selected 8-row × 12-column pattern layout of 64 active Chips at `#` positions
- **AND** `.` positions remain empty

#### Scenario: Bank tier board
- **WHEN** the architecture tier is `bank`
- **THEN** the canvas renders the selected 4-row × 7-column pattern layout of 10 active Banks at `#` positions
- **AND** `.` positions remain empty
- **AND** Banks cleared earlier are shown as destroyed
- **AND** active Banks show remaining health

### Requirement: Architecture upgrade requirements and costs
Each tier upgrade SHALL unlock when its minimum cleared units and Cycle cost are met. Cell Architecture SHALL require at least 1 cleared Chip (`CELL_ARCHITECTURE.minChipsCleared`) and `CELL_ARCHITECTURE.unlockCost` Cycles. Chip Architecture SHALL require at least 1 cleared Bank (`CHIP_ARCHITECTURE.minBanksCleared`, i.e. 64 cleared Chips) and `CHIP_ARCHITECTURE.unlockCost` Cycles. Bank Architecture SHALL require at least 3 cleared Banks (`BANK_ARCHITECTURE.minBanksCleared`, i.e. 192 cleared Chips) and `BANK_ARCHITECTURE.unlockCost` Cycles.

#### Scenario: Chip Architecture unlocks after one cleared Bank
- **WHEN** at least 1 Bank (64 Chips) is cleared and the player has `CHIP_ARCHITECTURE.unlockCost` Cycles or more
- **THEN** Chip Architecture becomes available to purchase

#### Scenario: Bank Architecture unlocks after three cleared Banks
- **WHEN** at least 3 Banks (192 Chips) are cleared and the player has `BANK_ARCHITECTURE.unlockCost` Cycles or more
- **THEN** Bank Architecture becomes available to purchase

#### Scenario: Requirements not met
- **WHEN** the cleared-unit or Cycle requirement is not met
- **THEN** the upgrade cannot be purchased and no Cycles are spent

### Requirement: Tier upgrade transition
Purchasing a tier upgrade SHALL set `architectureTier` to the new tier, remove every active pulse from the previous tier, reset the new tier's pulse stats to base, and grant exactly 1 free pulse of the new tier. The new board SHALL start from the player's current cleared progress. Upgrades SHALL only move forward. Loading or restoring a tier SHALL apply the same scale exclusivity before the run becomes active.

#### Scenario: Cell to Chip transition
- **WHEN** the player buys Chip Architecture from the Cell tier
- **THEN** `architectureTier` becomes `chip`
- **AND** all Cell Pulses are removed
- **AND** exactly 1 Chip Pulse is active
- **AND** the 8×8 board reflects cleared progress

#### Scenario: Chip to Bank transition
- **WHEN** the player buys Bank Architecture from the Chip tier
- **THEN** `architectureTier` becomes `bank`
- **AND** all Chip Pulses are removed
- **AND** exactly 1 Bank Pulse is active
- **AND** the 5×2 board marks already cleared Banks as destroyed

#### Scenario: Upgrades cannot be skipped downwards
- **WHEN** the player is already at a higher tier
- **THEN** lower tier upgrades are shown as completed and cannot be bought again

#### Scenario: Restoring a higher tier
- **WHEN** a save restores `cell`, `chip` or `bank`
- **THEN** every active pulse SHALL match the restored architecture scale
- **AND** pulses from every other scale SHALL be absent

### Requirement: Bank tier pre-destroyed Banks
On entering the Bank tier, the number of Banks marked destroyed SHALL be `min(9, floor(chipsCleared / 64))`, so at least the current Bank stays alive.

#### Scenario: Three Banks cleared before upgrade
- **WHEN** the player enters the Bank tier with 3 Banks (192 Chips) cleared
- **THEN** Banks `B00` to `B02` are marked destroyed and `B03` is the active Bank

#### Scenario: Nine or more Banks cleared before upgrade
- **WHEN** the player enters the Bank tier with 10 or more Banks cleared
- **THEN** `B00` to `B08` are marked destroyed and `B09` stays alive as the active Bank

### Requirement: Tier pulse combat
Each tier SHALL have its own pulse type and stats from `src/config.ts`. Pulses SHALL damage the current tier's units using their tier damage and carry leftover power across unit hits. A unit's health SHALL equal the combined health of its child units. Bank Architecture SHALL use a tuned `pulse.damage` and `damagePerLevel` for the finale so base Bank hits visibly advance the Bank's 25% progress quarters, while Bank prices, layout, unlock rules and combat formulas stay unchanged.

#### Scenario: Chip Pulse damages a Chip
- **WHEN** a Chip Pulse hits a living Chip
- **THEN** the Chip loses health equal to the pulse damage
- **AND** leftover power carries to the next unit hit

#### Scenario: Bank Pulse damages a Bank
- **WHEN** a Bank Pulse hits a living Bank
- **THEN** the Bank loses health equal to the pulse damage

#### Scenario: Bank hits visibly advance quarters
- **WHEN** a base Bank Pulse hits a living Bank
- **THEN** the Bank's emptied-quarter progress visibly advances according to its remaining health

#### Scenario: Late-tier rebalance preserves combat formulas
- **WHEN** Chip or Bank base damage or damage upgrades are rebased
- **THEN** runtime size damage, tier manual-click damage and pulse hit formulas SHALL remain unchanged.

#### Scenario: Bank finale is agile for the human profile
- **WHEN** the balance simulator runs the realistic human profile from Bank Architecture to 640 KB
- **THEN** the Bank stretch completes in about 6-9 minutes and the greedy bot remains above about 2.5-3 minutes

### Requirement: Shields per tier
Cell and Chip tiers SHALL generate shields using their tier shield configuration (`CELL_SHIELD`, `CHIP_SHIELD`). Bank tier SHALL NOT generate shields.

#### Scenario: Chip tier shields
- **WHEN** a Chip tier board is generated
- **THEN** shields follow `CHIP_SHIELD` and cover Chip blocks like shields cover blocks at lower tiers

#### Scenario: Bank tier has no shields
- **WHEN** the Bank tier board is generated
- **THEN** no shields are placed

### Requirement: Final victory
Clearing the last Bank (the 10th Bank, `B09`) SHALL reach `640.0 / 640 KB` and trigger the final victory sequence. Victory SHALL also remain reachable from lower tiers when a run clears all 640 KB.

#### Scenario: Destroying the last Bank triggers victory
- **WHEN** the player destroys `B09` in the Bank tier
- **THEN** progress reaches 640.0 / 640 KB and the victory sequence fires

#### Scenario: Victory from a lower tier
- **WHEN** a run clears all 640 KB while in the Bit, Cell or Chip tier
- **THEN** the victory sequence fires as before
