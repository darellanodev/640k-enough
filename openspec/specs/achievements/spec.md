# achievements Specification

## Purpose

Define how the game tracks progression counters, unlocks achievements across four categories, awards each bonus exactly once, reports unlocks without coupling to presentation, and persists and validates achievement state across save formats.

## Requirements

### Requirement: Achievement definitions cover four progression categories
The game SHALL define 19 achievements in `src/config.ts`, each with a stable id, category, condition, threshold, and CPU Cycle reward. Display names and descriptions SHALL live in the translation catalog keyed by achievement id, with English as the base text.

#### Scenario: Memory Milestones definitions
- **WHEN** achievement definitions are loaded
- **THEN** the Memory Milestones category contains the achievements shown in English as `First Bit` (1 bit cleared, 25), `First Byte` (8 bits cleared, 100), `Cell Cleared` (1 sector cleared, 500), `Kilobyte Club` (16 sectors cleared, 5,000), `Memory Bank` (1,024 sectors cleared, 100,000), `Halfway There` (5,120 sectors cleared, 500,000), and `Enough For Anybody` (640 KB system finished, 5,000,000)

#### Scenario: Shields & Pins definitions
- **WHEN** achievement definitions are loaded
- **THEN** the Shields & Pins category contains the achievements shown in English as `Loose Screw` (1 pin knocked off, 300), `Unscrewed` (1 plate broken, 1,500), `Heavy Duty` (25 plates broken, 15,000), and `Demolition Expert` (100 plates broken, 75,000)

#### Scenario: Pulses & Upgrades definitions
- **WHEN** achievement definitions are loaded
- **THEN** the Pulses & Upgrades category contains the achievements shown in English as `Second Pulse` (2 active pulses, 250), `Swarm` (10 active pulses, 2,500), `Overclocked` (50 active pulses, 25,000), and `Full Spec` (at least one level in every upgrade, 10,000)

#### Scenario: CPU Cycles definitions
- **WHEN** achievement definitions are loaded
- **THEN** the CPU Cycles category contains the achievements shown in English as `Pocket Change` (1,000 cycles earned, 200), `Processor Power` (50,000 cycles earned, 5,000), `Mega Hertz` (1,000,000 cycles earned, 100,000), and `Giga Hertz` (10,000,000 cycles earned, 1,000,000)

#### Scenario: Spanish display text
- **WHEN** the active locale is Spanish
- **THEN** each achievement shows its Spanish name and description from the translation catalog
- **AND** the definition data still uses the same stable ids and rewards as English

### Requirement: Progression counters are recorded from gameplay events
The game SHALL record the counters needed to evaluate every achievement: bits cleared, sectors cleared, pins knocked, plates broken, cycles earned, active pulse count, and owned upgrade levels.

#### Scenario: Destroying a bit
- **WHEN** a bit drops to zero health
- **THEN** the bits-cleared counter increases by one
- **AND** the cycles-earned counter increases by the block reward

#### Scenario: Hitting and breaking armored bits
- **WHEN** an armored bit is hit but not destroyed
- **THEN** the pins-knocked counter increases by one
- **WHEN** an armored bit is destroyed
- **THEN** the plates-broken counter increases for that armored bit

#### Scenario: Clearing a sector
- **WHEN** all bits in the current sector are cleared
- **THEN** the sectors-cleared counter increases by one

#### Scenario: Achievement bonuses do not inflate cycles earned
- **WHEN** an achievement reward is paid
- **THEN** the cycles-earned counter is unchanged
- **AND** only cycles from destroyed bits count toward CPU Cycles achievements

#### Scenario: Derived values are read from live state
- **WHEN** an achievement condition depends on active pulses or upgrades
- **THEN** the active pulse count is read from the current pulse list
- **AND** upgrade levels are read from the current Shop state

### Requirement: Achievement unlocks award each bonus exactly once
The game SHALL evaluate achievement conditions after bit destruction, sector clearing, save loading, and Shop purchases, and SHALL award each achievement's bonus only on its first unlock. Unlock events SHALL report the achievement id and reward, and the presentation layer SHALL resolve the localized name.

#### Scenario: First unlock
- **WHEN** a condition becomes satisfied and the achievement is not completed
- **THEN** the achievement is marked completed
- **AND** its CPU Cycle reward is added to the player's cycles
- **AND** an unlock event is reported with the achievement id and reward

#### Scenario: Repeated checks
- **WHEN** an already completed achievement's condition remains satisfied
- **THEN** no reward is paid again
- **AND** no new unlock event is reported

#### Scenario: Multiple achievements unlock at once
- **WHEN** one gameplay event satisfies several incomplete achievements
- **THEN** each achievement unlocks once
- **AND** each reward is paid once in the same evaluation pass

#### Scenario: Localized unlock presentation
- **WHEN** an unlock event is shown in Spanish
- **THEN** the presentation layer resolves the Spanish achievement name from the reported id

### Requirement: Unlocks are reported without coupling to presentation
The achievements logic SHALL report unlock events through a callback and MUST NOT read or change the DOM, play audio, or access local storage.

#### Scenario: Unlock reporting
- **WHEN** an achievement unlocks
- **THEN** the achievements logic reports the unlock to the game layer
- **AND** the presentation layer decides how to show the toast and play the achievement sound

#### Scenario: Logic isolation
- **WHEN** achievement conditions are evaluated in a test or in the game loop
- **THEN** the achievements module works without a document, audio context, or `localStorage`

### Requirement: Achievement progress persists and old saves remain loadable
The game SHALL persist completed achievements and progression counters in save format 3, and SHALL continue to load save formats 1 and 2.

#### Scenario: Saving achievement progress
- **WHEN** the game saves
- **THEN** the save contains the completed achievement ids and the achievement counters
- **AND** the stored format is 3

#### Scenario: Loading a format 3 save
- **WHEN** a format 3 save is loaded
- **THEN** completed achievements are restored
- **AND** counters are restored
- **AND** no completed achievement pays its reward again

#### Scenario: Loading a format 1 or 2 save
- **WHEN** a save without achievement data is loaded
- **THEN** the save is accepted
- **AND** achievement counters are reconstructed from the restored game and Shop progress where possible
- **AND** achievements satisfied by reconstructed values are completed silently
- **AND** their bonuses are paid without showing unlock toasts
- **AND** counters that cannot be reconstructed start at zero

### Requirement: Achievement state is validated safely
Save loading SHALL reject or normalize invalid achievement data without preventing the rest of the save from loading.

#### Scenario: Unknown or duplicate achievement ids
- **WHEN** a save contains an unknown or duplicate achievement id
- **THEN** unknown ids are ignored and duplicates are collapsed
- **AND** the rest of the save still loads

#### Scenario: Invalid counters
- **WHEN** a saved counter is missing, negative, or not an integer
- **THEN** that counter is treated as zero
- **AND** the rest of the save still loads

### Requirement: Achievement cards show clear hierarchy and reward copy

Each achievement card SHALL render a header row with the achievement name and its state (`Unlocked` or `Locked` localized), a separate muted description block, and a cyan reward line formatted as `+{reward} Cycles` (English) or `+{reward} Ciclos` (Spanish). Completed cards SHALL use the accent border and full opacity; locked cards SHALL remain muted.

#### Scenario: Completed achievement card in English

- **WHEN** an achievement worth 5000 Cycles is unlocked in English
- **THEN** its card shows the name and `Unlocked` in the header row
- **AND** the description appears on its own muted line
- **AND** the reward line reads `+5,000 Cycles`

#### Scenario: Locked achievement card in Spanish

- **WHEN** an achievement worth 5000 Cycles is locked in Spanish
- **THEN** its header row shows the name and `Bloqueado`
- **AND** the reward line reads `+5.000 Ciclos`

#### Scenario: Language change rebuilds the cards

- **WHEN** the player switches between English and Spanish
- **THEN** the state and reward text are rebuilt in the active locale
