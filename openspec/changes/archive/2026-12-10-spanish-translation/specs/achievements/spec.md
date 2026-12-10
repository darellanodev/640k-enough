# achievements Specification

## MODIFIED Requirements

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
