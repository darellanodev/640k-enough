# sidebar-tabs Specification

## Purpose

Define the right sidebar's Shop and Achievements tabs, their accessible tab semantics, the achievements list, the temporary unlock toast, and usability on small screens.

## Requirements

### Requirement: Right sidebar exposes Shop and Achievements tabs
The right sidebar SHALL present exactly two tabs labeled `Shop` and `Achievements`, and it SHALL show only the panel for the selected tab.

#### Scenario: Default tab on load
- **WHEN** the page loads
- **THEN** the `Shop` tab is selected and the Shop panel is visible
- **AND** the Achievements panel is hidden

#### Scenario: Switching between tabs
- **WHEN** the player selects the `Achievements` tab
- **THEN** the Achievements panel becomes visible
- **AND** the Shop panel becomes hidden
- **AND** selecting the `Shop` tab restores the Shop panel

### Requirement: Tabs use accessible tab semantics
The tab controls and their panels MUST use accessible tab semantics and MUST be operable from the keyboard.

#### Scenario: Tab semantics
- **WHEN** the tab list is rendered
- **THEN** the tab list has `role="tablist"`
- **AND** each tab has `role="tab"`, `aria-controls`, and `aria-selected` matching the selected state
- **AND** each panel has `role="tabpanel"` and `aria-labelledby` pointing to its tab
- **AND** inactive panels are hidden

#### Scenario: Keyboard navigation
- **WHEN** a tab has focus
- **THEN** `ArrowLeft` and `ArrowRight` move selection between the two tabs
- **AND** `Home` selects the first tab and `End` selects the last tab
- **AND** selecting a tab moves focus to the selected tab

### Requirement: Shop tab keeps the existing upgrade experience
The Shop tab SHALL render the existing upgrade list with each upgrade's name, description, price, level, and disabled state.

#### Scenario: Rendering shop upgrades
- **WHEN** the Shop tab is visible
- **THEN** every upgrade returned by the Shop is listed
- **AND** each item shows its price in CPU Cycles and its current level
- **AND** items that are unaffordable or maxed are disabled

#### Scenario: Buying an upgrade
- **WHEN** the player activates an affordable upgrade button
- **THEN** the purchase is attempted through the existing Shop flow
- **AND** the refreshed price, level, and disabled state are shown

### Requirement: Achievements tab lists achievements by category
The Achievements tab SHALL show a vertical grouped list of every achievement, grouped by its category and showing its status and reward.

#### Scenario: Achievement item content
- **WHEN** the Achievements tab is visible
- **THEN** achievements are grouped under `Memory Milestones`, `Shields & Pins`, `Pulses & Upgrades`, and `CPU Cycles`
- **AND** each achievement shows its name, description, reward in CPU Cycles, and a visible `Completed` or `Locked` status
- **AND** completed achievements are visually distinct from locked achievements

#### Scenario: No achievements completed yet
- **WHEN** no achievements have been completed
- **THEN** every achievement is shown as `Locked`

### Requirement: Unlock toast is temporary and non-intrusive
On an achievement unlock, the UI SHALL show a toast with the exact text `Achievement Unlocked: [Achievement Name] (+[Amount] CPU Cycles)` that disappears automatically.

#### Scenario: Toast format
- **WHEN** the achievement `First Bit` with a reward of `25` unlocks
- **THEN** a toast appears with the text `Achievement Unlocked: First Bit (+25 CPU Cycles)`

#### Scenario: Automatic dismissal
- **WHEN** an unlock toast appears
- **THEN** it remains visible for the duration configured in `ACHIEVEMENT_SETTINGS.toastMs`
- **AND** it fades out and is removed without player interaction

#### Scenario: Multiple unlocks
- **WHEN** more than one achievement unlocks close together
- **THEN** at most three toasts are visible at the same time
- **AND** additional toasts are queued and shown as slots become free
- **AND** the toast layer does not block canvas input or game controls

### Requirement: Sidebar layout remains usable on small screens
The tabbed sidebar SHALL remain operable when the layout stacks below 700px wide.

#### Scenario: Stacked mobile layout
- **WHEN** the viewport is 700px wide or narrower
- **THEN** the tab controls remain visible and selectable
- **AND** the active panel remains readable without horizontal overflow
