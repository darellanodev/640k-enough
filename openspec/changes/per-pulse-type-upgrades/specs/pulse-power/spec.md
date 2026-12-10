## MODIFIED Requirements

### Requirement: Pulses carry a power reserve per leg
Each pulse SHALL track a `remainingPower` reserve initialized to its current `damage`. The reserve SHALL be restored to the full `damage` whenever the pulse bounces and whenever its damage value is set. A pulse's `damage` value SHALL come from its own pulse type's Damage upgrade.

#### Scenario: New pulse starts with full power
- **WHEN** a pulse is created or reset with damage D for its pulse type
- **THEN** its `remainingPower` equals D

#### Scenario: Damage change syncs the reserve
- **WHEN** the player changes that pulse type's Damage upgrade while a pulse is alive
- **THEN** that pulse's `damage` and `remainingPower` both update to the new value for that type

### Requirement: Unlimited Pulse Damage upgrade
Each pulse type's Damage upgrade SHALL have no maximum level unless a conservative cap is explicitly defined in `config.ts`; its exponential price growth SHALL remain the primary limit. Buying Damage for one pulse type SHALL NOT change another type's damage.

#### Scenario: Buying past the old cap
- **WHEN** a player keeps buying a pulse type's Damage upgrade
- **THEN** the purchase never becomes unavailable because of a hidden global damage cap

#### Scenario: Damage is per type
- **WHEN** a player buys Normal Damage
- **THEN** Normal pulses use the increased damage and reserve
- **AND** Blast and Piercing pulses keep their own damage values
