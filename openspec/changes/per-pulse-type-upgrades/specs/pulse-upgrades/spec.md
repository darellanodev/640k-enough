## ADDED Requirements

### Requirement: Per-pulse-type permanent upgrades
The game SHALL provide independent permanent upgrades for each pulse type: Normal, Blast, and Piercing. Each type SHALL have Damage, Speed, and Size upgrades. Extra Pulse, Blast Pulse unlock, Piercing Pulse unlock, Click Size, and Click Bonus SHALL remain available as General upgrades. All upgrade ids, base values, steps, costs, growth, and max levels/caps SHALL be defined in `config.ts`.

#### Scenario: Independent progression
- **WHEN** the player buys a Normal Damage upgrade
- **THEN** only Normal pulses gain damage
- **AND** Blast and Piercing pulse damage remain unchanged

#### Scenario: Size is physical and capped
- **WHEN** the player buys a Size upgrade for any pulse type
- **THEN** that pulse type's radius increases by the configured step up to a conservative max radius cap
- **AND** Size upgrades are unavailable at max level

### Requirement: Pulses use their own type stats
Each pulse SHALL use the current damage, speed, and radius for its own type. Newly created pulses SHALL start with current type stats. When a type stat changes, existing pulses of that type SHALL update to the new value.

#### Scenario: Existing pulses update
- **WHEN** a player buys Blast Speed
- **THEN** active Blast pulses move at the new Blast speed
- **AND** active Normal and Piercing pulses keep their own speeds

### Requirement: Dynamic radius keeps collisions safe
Pulse movement and collision checks SHALL use the pulse's current radius against walls, bits, and Shield pins. Increasing radius MUST NOT reduce movement sub-step count; the movement step size SHALL be capped so sub-steps never become fewer than the base-radius calculation, and radius SHALL NOT exceed the configured max.

#### Scenario: Large pulse does not tunnel
- **WHEN** a pulse has an increased radius and moves at high speed
- **THEN** collision checks still run with no fewer sub-steps than the base pulse size would use
- **AND** the pulse cannot pass through bits or Shield pins due to the larger radius

#### Scenario: Wall bounce uses radius
- **WHEN** a large pulse reaches a playfield edge
- **THEN** it bounces using its current radius

### Requirement: Blast Size affects radius only
Blast Size SHALL change only the Blast pulse's physical and visual radius. The Blast explosion area SHALL remain 3x3.

#### Scenario: Larger Blast pulse explodes normally
- **WHEN** a larger Blast pulse breaks a bit
- **THEN** it detonates over the same 3x3 area as before

### Requirement: Shop groups upgrades by pulse type
The Shop SHALL present upgrades in groups labeled General, Normal, Blast, and Piercing. The grouping SHALL reuse existing DESIGN.md shop/panel tokens and borders and SHALL NOT introduce a new visual pattern. Upgrade names/descriptions and group labels SHALL be available in English and Spanish.

#### Scenario: Grouped shop display
- **WHEN** the player opens the Shop tab
- **THEN** upgrades are shown under General, Normal, Blast, and Piercing group headers
- **AND** each per-pulse upgrade shows its localized name and description

### Requirement: Save format 8 migrates global pulse upgrades
The game SHALL store save format 8 and SHALL load formats 1-7. When loading a save older than format 8, old global `pulseSpeed` and `pulseDamage` levels SHALL be copied to the equivalent Normal, Blast, and Piercing Speed/Damage upgrades, clamped to each target upgrade's max level. New Size upgrades SHALL start at level 0 for migrated saves. The migration SHALL NOT lose player progress.

#### Scenario: Format 7 migration
- **WHEN** a format 7 save with global Pulse Speed level S and Pulse Damage level D is loaded
- **THEN** Normal, Blast, and Piercing Speed levels are set to S clamped to each speed upgrade max level
- **AND** Normal, Blast, and Piercing Damage levels are set to D clamped to each damage upgrade max level
- **AND** Normal, Blast, and Piercing Size levels are set to 0
- **AND** existing cycles, bit progress, and other owned upgrades remain unchanged

#### Scenario: Old saves remain loadable
- **WHEN** a valid format 1-7 save is loaded
- **THEN** the game loads it without error
- **AND** missing or invalid new upgrade levels normalize safely
