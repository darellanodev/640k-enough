# shop-unlocks

## MODIFIED Requirements

### Requirement: Groups unlock progressively
The Shop SHALL show pulse groups for the active architecture tier. In the `bit` tier it SHALL always show the three main pulse purchases (Extra Pulse, Blast Pulse and the temporary Piercing Pulse) and the Manual Click upgrades (Click Size, Click Bonus), with each pulse type's Damage, Speed and Size upgrades nested directly below that pulse's purchase and hidden until the pulse type is unlocked:

- Normal sub-upgrades appear when at least one normal pulse has been bought (`extraPulse` level 1 or more).
- Blast sub-upgrades appear when the Blast Pulse has been bought (`explosivePulse` level 1 or more) and stay visible for the rest of the run.
- Piercing sub-upgrades appear when a temporary Piercing Pulse is first bought (directly or by Auto-buy) and stay visible for the rest of the run, even after the current Cell is cleared.

In the `cell` tier the Shop SHALL show the Cell Pulse group (`Extra Cell Pulse`, Cell Damage, Cell Speed, Cell Size) and hide the bit-tier pulse groups. In the `chip` tier it SHALL show the Chip Pulse group (`Extra Chip Pulse`, Chip Damage, Chip Speed, Chip Size) and hide the Cell and bit-tier groups. In the `bank` tier it SHALL show the Bank Pulse group (`Extra Bank Pulse`, Bank Damage, Bank Speed, Bank Size) and hide the Chip, Cell and bit-tier groups. Each tier group's main purchase SHALL show its pixel-art pulse icon before the text; sub-upgrades SHALL NOT show an icon.

#### Scenario: New game shows only main purchases and Manual Click
- **WHEN** a new game starts
- **THEN** the Shop shows Extra Pulse, Blast Pulse, the temporary Piercing Pulse, Click Size and Click Bonus
- **AND** the Normal, Blast and Piercing Damage/Speed/Size upgrades are hidden

#### Scenario: Buying an Extra Pulse reveals Normal upgrades nested below it
- **WHEN** the player buys the first Extra Pulse (`extraPulse` level 1)
- **THEN** Normal Damage, Normal Speed and Normal Size appear directly below the Extra Pulse purchase

#### Scenario: Buying a Blast Pulse unlocks Blast upgrades below it
- **WHEN** the player buys the Blast Pulse (`explosivePulse` level 1)
- **THEN** Blast Damage, Blast Speed and Blast Size appear directly below the Blast Pulse purchase
- **AND** they stay visible for the rest of the run

#### Scenario: Buying a temporary Piercing Pulse unlocks Piercing upgrades below it
- **WHEN** the player buys a temporary Piercing Pulse for the first time (directly or with Auto-buy enabled)
- **THEN** Piercing Damage, Piercing Speed and Piercing Size appear directly below the temporary Piercing Pulse purchase
- **AND** they stay visible for the rest of the run, even after the current Cell is cleared

#### Scenario: Cell tier shows only Cell Pulse group
- **WHEN** the architecture tier is `cell`
- **THEN** the Shop shows Extra Cell Pulse with Cell Damage, Cell Speed and Cell Size nested below it
- **AND** the bit-tier pulse groups are hidden

#### Scenario: Chip tier shows only Chip Pulse group
- **WHEN** the architecture tier is `chip`
- **THEN** the Shop shows Extra Chip Pulse with Chip Damage, Chip Speed and Chip Size nested below it
- **AND** the Cell and bit-tier pulse groups are hidden
- **AND** the Extra Chip Pulse purchase shows its pulse icon

#### Scenario: Bank tier shows only Bank Pulse group
- **WHEN** the architecture tier is `bank`
- **THEN** the Shop shows Extra Bank Pulse with Bank Damage, Bank Speed and Bank Size nested below it
- **AND** the Chip, Cell and bit-tier pulse groups are hidden
- **AND** the Extra Bank Pulse purchase shows its pulse icon
