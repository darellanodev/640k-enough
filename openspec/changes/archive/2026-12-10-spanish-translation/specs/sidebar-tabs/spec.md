# sidebar-tabs Specification

## MODIFIED Requirements

### Requirement: Right sidebar exposes Shop and Achievements tabs
The right sidebar SHALL present exactly two tabs whose labels come from the active locale (English `Shop` and `Achievements`, Spanish `Tienda` and `Logros`), and it SHALL show only the panel for the selected tab.

#### Scenario: Default tab on load
- **WHEN** the page loads
- **THEN** the Shop tab is selected and the Shop panel is visible
- **AND** the Achievements panel is hidden

#### Scenario: Switching between tabs
- **WHEN** the player selects the Achievements tab
- **THEN** the Achievements panel becomes visible
- **AND** the Shop panel becomes hidden
- **AND** selecting the Shop tab restores the Shop panel

#### Scenario: Tab labels follow the active locale
- **WHEN** the active locale is Spanish
- **THEN** the two tabs are labeled `Tienda` and `Logros`
- **AND** switching back to English restores `Shop` and `Achievements`

### Requirement: Achievements tab lists achievements by category
The Achievements tab SHALL show a vertical grouped list of every achievement, grouped by its category and showing its status and reward. Category headings, achievement names, descriptions, and status labels SHALL use the active locale.

#### Scenario: Achievement item content
- **WHEN** the Achievements tab is visible
- **THEN** achievements are grouped under the category headings for the active locale
- **AND** each achievement shows its name, description, reward in the active locale CPU Cycles label, and a visible unlocked or locked status
- **AND** completed achievements are visually distinct from locked achievements

#### Scenario: No achievements completed yet
- **WHEN** no achievements have been completed
- **THEN** every achievement is shown with the locked status label for the active locale

#### Scenario: Spanish category headings
- **WHEN** the active locale is Spanish
- **THEN** the group headings are shown in Spanish instead of `Memory Milestones`, `Shields & Pins`, `Pulses & Upgrades`, and `CPU Cycles`

### Requirement: Unlock toast is temporary and non-intrusive
On an achievement unlock, the UI SHALL show a toast whose text follows the active locale template and disappears automatically. The English template SHALL remain `Achievement Unlocked: [Achievement Name] (+[Amount] CPU Cycles)` and the Spanish template SHALL be `Logro desbloqueado: [Achievement Name] (+[Amount] Ciclos de CPU)`.

#### Scenario: English toast format
- **WHEN** the active locale is English and the achievement `First Bit` with a reward of `25` unlocks
- **THEN** a toast appears with the text `Achievement Unlocked: First Bit (+25 CPU Cycles)`

#### Scenario: Spanish toast format
- **WHEN** the active locale is Spanish and an achievement named `Primer Bit` with a reward of `25` unlocks
- **THEN** a toast appears with the text `Logro desbloqueado: Primer Bit (+25 Ciclos de CPU)`

#### Scenario: Automatic dismissal
- **WHEN** an unlock toast appears
- **THEN** it remains visible for the duration configured in `ACHIEVEMENT_SETTINGS.toastMs`
- **AND** it fades out and is removed without player interaction

#### Scenario: Multiple unlocks
- **WHEN** more than one achievement unlocks close together
- **THEN** at most three toasts are visible at the same time
- **AND** additional toasts are queued and shown as slots become free
- **AND** the toast layer does not block canvas input or game controls
