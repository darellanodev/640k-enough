# shop-unlocks Specification

## Purpose

Define when nested Shop pulse sub-upgrades become visible and purchasable, so each pulse type's Damage, Speed and Size upgrades unlock only after the player first buys that pulse type (nested directly below its purchase), while keeping unlock state consistent across saves.
## Requirements
### Requirement: Groups unlock progressively
The Shop SHALL show pulse groups for the active architecture tier. In the `bit` tier it SHALL always show the three main pulse purchases (Normal Pulse from the existing `extraPulse` upgrade, Blast Pulse and the temporary Piercing Pulse) and the Manual Click upgrades (Click Size, Click Bonus), with each pulse type's Damage, Speed and Size upgrades nested directly below that pulse's purchase and hidden until the pulse type is unlocked:

- Normal sub-upgrades appear when at least one normal pulse has been bought (`extraPulse` level 1 or more).
- Blast sub-upgrades appear when the Blast Pulse has been bought (`explosivePulse` level 1 or more) and stay visible for the rest of the run.
- Piercing sub-upgrades appear when a temporary Piercing Pulse is first bought (directly or by Auto-buy) and stay visible for the rest of the run, even after the current Cell is cleared.

In the `cell` tier the Shop SHALL show the Cell Pulse group (`Extra Cell Pulse` with its Cell sub-upgrades) and hide the bit-tier pulse groups. In the `chip` tier it SHALL show the Chip Pulse group (`Extra Chip Pulse` with its Chip sub-upgrades) and hide the Cell and bit-tier groups. In the `bank` tier it SHALL show the Bank Pulse group (`Extra Bank Pulse` with its Bank sub-upgrades) and hide the Chip, Cell and bit-tier groups. Each tier group's main purchase SHALL show its pixel-art pulse icon before the text; sub-upgrades SHALL NOT show an icon. Nested sub-upgrade labels SHALL be shortened to `+ Damage`, `+ Speed` and `+ Size` (English) or `+ Daño`, `+ Velocidad` and `+ Tamaño` (Spanish), since the parent purchase already identifies the pulse type.

#### Scenario: New game shows only main purchases and Manual Click
- **WHEN** a new `bit` tier game opens the Shop
- **THEN** the Shop shows Normal Pulse, Blast Pulse, the temporary Piercing Pulse, Click Size and Click Bonus
- **AND** the Normal, Blast and Piercing `+ Damage`, `+ Speed` and `+ Size` upgrades are hidden

#### Scenario: Buying an Extra Pulse reveals Normal upgrades nested below it
- **WHEN** the player buys the first Normal Pulse (`extraPulse` level 1)
- **THEN** Normal's `+ Damage`, `+ Speed` and `+ Size` upgrade rows appear directly below the Normal Pulse purchase

#### Scenario: Buying a Blast Pulse unlocks Blast upgrades below it
- **WHEN** the player buys the Blast Pulse (`explosivePulse` level 1)
- **THEN** Blast's `+ Damage`, `+ Speed` and `+ Size` upgrade rows appear directly below the Blast Pulse purchase
- **AND** they stay visible for the rest of the run

#### Scenario: Buying a temporary Piercing Pulse unlocks Piercing upgrades below it
- **WHEN** the player buys a temporary Piercing Pulse for the first time (directly or with Auto-buy enabled)
- **THEN** Piercing's `+ Damage`, `+ Speed` and `+ Size` upgrade rows appear directly below the temporary Piercing Pulse purchase
- **AND** they stay visible for the rest of the run, even after the current Cell is cleared

#### Scenario: Cell tier shows only Cell Pulse group
- **WHEN** the architecture tier is `cell`
- **THEN** the Shop shows Extra Cell Pulse with Cell `+ Damage`, `+ Speed` and `+ Size` nested below it
- **AND** the bit-tier pulse groups are hidden

#### Scenario: Chip tier shows only Chip Pulse group
- **WHEN** the architecture tier is `chip`
- **THEN** the Shop shows Extra Chip Pulse with Chip `+ Damage`, `+ Speed` and `+ Size` nested below it
- **AND** the Cell and bit-tier pulse groups are hidden
- **AND** the Extra Chip Pulse purchase shows its pulse icon

#### Scenario: Bank tier shows only Bank Pulse group
- **WHEN** the architecture tier is `bank`
- **THEN** the Shop shows Extra Bank Pulse with Bank `+ Damage`, `+ Speed` and `+ Size` nested below it
- **AND** the Chip, Cell and bit-tier pulse groups are hidden
- **AND** the Extra Bank Pulse purchase shows its pulse icon

### Requirement: Locked groups cannot be bought
No upgrade whose pulse type is locked SHALL be purchasable through any
path (direct purchase, Auto-buy or loaded state), and attempting to buy
one SHALL NOT spend Cycles or change any level.

#### Scenario: Direct purchase is blocked
- **WHEN** a purchase is attempted for an upgrade of a locked pulse type
- **THEN** no Cycles are spent and no level changes

#### Scenario: Normal upgrades are blocked before the first Extra Pulse
- **WHEN** a purchase is attempted for Normal's `+ Damage`, `+ Speed` or
  `+ Size` while no normal pulse has been bought and all three
  Normal upgrade levels are 0
- **THEN** no Cycles are spent and no level changes

#### Scenario: Unlocked groups buy normally
- **WHEN** the pulse type is unlocked and the player can afford the
  upgrade and it is below its maximum level
- **THEN** the purchase succeeds exactly as before this change

### Requirement: Unlock state persists
Unlock state SHALL survive save and reload. Piercing unlock state SHALL
be saved and restored as today. Each pulse type SHALL also be treated as
unlocked when loaded levels show prior investment in its sub-upgrades,
even if the matching pulse purchase level is 0 or, for Piercing, the
saved unlock flag is false. This covers old saves (including saves
before format 10, where Piercing unlock state is derived from Piercing
sub-upgrade levels or Auto-buy being enabled).

#### Scenario: Piercing stays unlocked after reload
- **WHEN** the game is saved after buying a temporary Piercing Pulse and
  then reloaded
- **THEN** the Piercing sub-upgrades are visible below the temporary
  Piercing Pulse purchase

#### Scenario: Old saves with Piercing investment are treated as unlocked
- **WHEN** an old save loads with any Piercing sub-upgrade level above 0,
  or with Auto-buy for Piercing enabled and no saved unlock flag
- **THEN** the Piercing sub-upgrades are visible below the temporary
  Piercing Pulse purchase

#### Scenario: Old saves with Normal investment are treated as unlocked
- **WHEN** a save loads with any of Normal's `+ Damage`, `+ Speed` or
  `+ Size` above level 0 while `extraPulse` level is 0
- **THEN** the Normal sub-upgrades are visible below the Normal Pulse
  purchase and prior progress is not hidden

#### Scenario: Old saves with Blast investment are treated as unlocked
- **WHEN** a save loads with any Blast sub-upgrade level above 0 while
  `explosivePulse` level is 0
- **THEN** the Blast sub-upgrades are visible below the Blast Pulse
  purchase and prior progress is not hidden

#### Scenario: Other groups follow saved levels
- **WHEN** a save loads with `explosivePulse` level 1 or more
- **THEN** the Blast sub-upgrades are visible below the Blast Pulse
  purchase
- **WHEN** a save loads with `extraPulse` level 1 or more
- **THEN** the Normal sub-upgrades are visible below the Normal Pulse
  purchase

