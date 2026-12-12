# shop-unlocks Specification

## Purpose

Define when Shop groups become visible and purchasable, so advanced pulse groups unlock only after the player first buys that pulse type, while keeping unlock state consistent across saves.

## Requirements

### Requirement: Groups unlock progressively
The Shop SHALL keep the General and Normal groups visible from the start and SHALL hide the Blast and Piercing groups until their pulse types are first bought.

#### Scenario: New game shows only General and Normal
- **WHEN** a new game starts
- **THEN** the General and Normal groups are visible
- **AND** the Blast and Piercing groups are hidden

#### Scenario: Buying a Blast Pulse unlocks Blast
- **WHEN** the player buys their first Blast Pulse (`explosivePulse` reaches level 1)
- **THEN** the Blast group becomes visible
- **AND** it stays visible for the rest of the run

#### Scenario: Buying a temporary Piercing Pulse unlocks Piercing
- **WHEN** the player buys their first temporary Piercing Pulse
- **THEN** the Piercing group becomes visible
- **AND** it stays visible for the rest of the run, including after the temporary pulse is removed when the Cell is cleared
- **AND** this also applies when the temporary pulse is bought by auto-buy

### Requirement: Locked groups cannot be bought
While a group is locked, no upgrade in that group SHALL be purchased by any path, whether the player clicks it or the purchase is programmatic.

#### Scenario: Direct purchase is blocked
- **WHEN** a purchase is attempted for an upgrade whose group is locked
- **THEN** the purchase fails without spending Cycles or changing levels

#### Scenario: Unlocked groups buy normally
- **WHEN** a purchase is attempted for an upgrade whose group is unlocked
- **THEN** it follows the existing Shop purchase flow

### Requirement: Unlock state persists
The Piercing unlock SHALL be saved and restored across sessions. The Blast unlock SHALL be restored from the saved Blast Pulse level.

#### Scenario: Piercing stays unlocked after reload
- **WHEN** the Piercing group is unlocked and the game is saved and reloaded
- **THEN** the Piercing group is still visible

#### Scenario: Old saves with Piercing investment are treated as unlocked
- **WHEN** a save from an earlier format has `piercingPulseDamage`, `piercingPulseSpeed` or `piercingPulseSize` above 0, or has `autoBuyPiercing` enabled
- **THEN** the save loads with the Piercing group unlocked

#### Scenario: Other groups follow saved levels
- **WHEN** a save has `explosivePulse` at level 1 or more
- **THEN** the Blast group is visible after loading
