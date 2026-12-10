# pulse-power

## Purpose

How pulse energy behaves while a pulse travels: a per-leg power reserve lets strong pulses pierce bits and restores on every bounce.

## Requirements

### Requirement: Pulses carry a power reserve per leg
Each pulse SHALL track a `remainingPower` reserve initialized to its current `damage`. The reserve SHALL be restored to the full `damage` whenever the pulse bounces and whenever its damage value is set.

#### Scenario: New pulse starts with full power
- **WHEN** a pulse is created or reset with damage D
- **THEN** its `remainingPower` equals D

#### Scenario: Damage change syncs the reserve
- **WHEN** the player changes Pulse Damage while a pulse is alive
- **THEN** that pulse's `damage` and `remainingPower` both update to the new value

### Requirement: Residual perforation on bit hits
When a pulse hits a bit with current health H, it SHALL apply `amount = min(remainingPower, H)` damage and subtract `amount` from `remainingPower`. If the bit is destroyed and `remainingPower` stays above zero, the pulse SHALL continue in the same direction without bouncing. Otherwise (the bit survives, or power reaches exactly zero) the pulse SHALL rebound and restore its reserve to full damage.

#### Scenario: Power exceeds bit health (residual perforation)
- **WHEN** `remainingPower` is greater than the bit's current health
- **THEN** the bit is destroyed, `remainingPower` decreases by that health, and the pulse keeps moving without bouncing

#### Scenario: Power matches bit health
- **WHEN** `remainingPower` equals the bit's current health
- **THEN** the bit is destroyed, `remainingPower` reaches zero, the pulse bounces, and the reserve returns to full damage

#### Scenario: Power is below bit health (partial damage)
- **WHEN** `remainingPower` is less than the bit's current health
- **THEN** the bit loses `remainingPower` health and survives, the pulse bounces, and the reserve returns to full damage

### Requirement: Reserve refills on every bounce
The reserve SHALL return to full damage on wall bounces, Shield pin bounces, and bit bounces. A pulse MUST NOT disappear when its reserve reaches zero.

#### Scenario: Wall and Shield bounces refill
- **WHEN** a pulse bounces off a wall or a Shield pin
- **THEN** its `remainingPower` is restored to full damage and the pulse stays in play

### Requirement: Pulse types keep their behavior
Normal and Blast pulses SHALL use residual perforation. A Blast pulse SHALL detonate when it breaks a bit. A Piercing pulse SHALL keep its full perforation and hit each crossed bit once per pass with full damage, independent of the reserve.

#### Scenario: Blast detonates on break
- **WHEN** a Blast pulse breaks a bit
- **THEN** it explodes over the surrounding area

#### Scenario: Piercing ignores the reserve
- **WHEN** a Piercing pulse crosses bits
- **THEN** it damages each bit with full damage once per pass and does not consume or bounce on its reserve

### Requirement: Unlimited Pulse Damage upgrade
The Pulse Damage upgrade SHALL have no maximum level; its exponential price growth SHALL be the only limit.

#### Scenario: Buying past the old cap
- **WHEN** a player keeps buying Pulse Damage
- **THEN** the purchase never becomes unavailable because of a level cap
