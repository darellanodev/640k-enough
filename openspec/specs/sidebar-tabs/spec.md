# sidebar-tabs Specification

## Purpose

Define the right sidebar's Shop, Awards and System tabs, their accessible tab semantics, the achievements list, the temporary unlock toast, and usability on small screens.
## Requirements
### Requirement: Right sidebar exposes Shop, Awards and System tabs
The right sidebar SHALL present exactly four tabs whose labels come from the active locale (English `Shop`, `Arch.`, `Awards` and `System`; Spanish `Tienda`, `Arq.`, `Logros` and `Sistema`), and it SHALL show only the panel for the selected tab.

#### Scenario: Default tab on load
- **WHEN** the page loads
- **THEN** the Shop tab is selected and the Shop panel is visible
- **AND** the Architecture, Awards and System panels are hidden

#### Scenario: Switching between tabs
- **WHEN** the player selects the Awards tab
- **THEN** the Awards panel becomes visible
- **AND** the Shop, Architecture and System panels become hidden
- **AND** selecting the Architecture tab shows the Architecture panel
- **AND** selecting the System tab shows the System panel
- **AND** selecting the Shop tab restores the Shop panel

#### Scenario: Tab labels follow the active locale
- **WHEN** the active locale is Spanish
- **THEN** the four tabs are labeled `Tienda`, `Arq.`, `Logros` and `Sistema`
- **AND** switching back to English restores `Shop`, `Arch.`, `Awards` and `System`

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
- **THEN** `ArrowLeft` and `ArrowRight` move selection between the four tabs
- **AND** `Home` selects the first tab and `End` selects the last tab
- **AND** selecting a tab moves focus to the selected tab

### Requirement: Shop tab keeps the existing upgrade experience
The Shop tab SHALL render the upgrade list with each item's name,
description, price and level, and SHALL disable unaffordable or maxed
items. The list SHALL be organized in three sections, in this order:
Permanent Pulses, Temporary Pulses and Manual Click. Permanent Pulses
shows the Normal Pulse purchase (`extraPulse`, displayed as `Normal Pulse`
in English and `Pulso normal` in Spanish) with its `+ Damage`, `+ Speed`
and `+ Size` (`+ Daño`, `+ Velocidad` and `+ Tamaño`) sub-upgrades nested
directly below it, then the Blast Pulse purchase with its `+ Damage`,
`+ Speed` and `+ Size` sub-upgrades nested directly below it. Temporary
Pulses shows the temporary Piercing Pulse purchase (with its Auto-buy
toggle) with its `+ Damage`, `+ Speed` and `+ Size` sub-upgrades nested
directly below it. Manual Click shows Click Size and Click Bonus last.
Nested sub-upgrades SHALL be visually indented with a vertical guide so
their pulse is clear at a glance. A pixel-art pulse icon SHALL appear
before the text of only the three main pulse purchases (Normal Pulse,
Blast Pulse and temporary Piercing Pulse); no icon SHALL appear on
sub-upgrades or Manual Click items. Locked sub-upgrades and their nested
rows SHALL NOT be listed. The old General/Normal/Blast/Piercing group
headings SHALL NOT appear. The architecture upgrade SHALL NOT appear in
the Shop tab; it lives in the Architecture tab.

#### Scenario: Rendering shop upgrades nested by pulse type
- **WHEN** the Shop tab is rendered
- **THEN** every returned upgrade is listed in its section with its price
  in CPU Cycles and its current level
- **AND** Normal's `+ Damage`, `+ Speed` and `+ Size` sit directly below
  Normal Pulse, Blast's `+ Damage`, `+ Speed` and `+ Size` sit directly
  below Blast Pulse, and Piercing's `+ Damage`, `+ Speed` and `+ Size`
  sit directly below the temporary Piercing Pulse purchase
- **AND** Click Size and Click Bonus are listed last, under Manual Click
- **AND** unaffordable and maxed items are disabled

#### Scenario: Pulse icons only on the three main pulse purchases
- **WHEN** the Shop tab is rendered
- **THEN** the Normal Pulse, Blast Pulse and temporary Piercing Pulse
  buttons each show a pixel-art pulse icon before their text
- **AND** no sub-upgrade or Manual Click item shows a pulse icon

#### Scenario: Locked sub-upgrades are not rendered
- **WHEN** a pulse type is locked
- **THEN** its `+ Damage`, `+ Speed` and `+ Size` upgrades are not listed
  anywhere in the Shop tab

#### Scenario: Newly unlocked pulse type appears nested without reload
- **WHEN** the player buys the first pulse of a type (Normal Pulse, Blast
  Pulse, a temporary Piercing Pulse directly or by Auto-buy, or a Tier
  Extra Pulse)
- **THEN** that type's sub-upgrades appear nested directly below its
  purchase without reloading the page

#### Scenario: Buying an upgrade
- **WHEN** the player buys an available upgrade through the Shop flow
- **THEN** the purchase succeeds and the listed price, level and disabled
  state refresh without replacing the buttons being clicked

#### Scenario: No architecture upgrade in Shop
- **WHEN** the Shop tab is rendered in any tier
- **THEN** no architecture upgrade button appears in the Shop panel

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

### Requirement: Sidebar layout remains usable on small screens
The tabbed sidebar SHALL remain operable and comfortable to use when the layout stacks at 900px wide or narrower, with compact touch-friendly adjustments at 600px wide or narrower.

#### Scenario: Stacked mobile layout
- **WHEN** the viewport is 900px wide or narrower
- **THEN** the tab controls remain visible and selectable below the game canvas
- **AND** the active panel remains readable without horizontal overflow
- **AND** the sidebar is not sticky or height-constrained

#### Scenario: Touch-friendly tabs on phones
- **WHEN** the viewport is 600px wide or narrower
- **THEN** the four tab controls remain visible in the tab list with a touch height of at least 40px
- **AND** selecting a tab continues to show only its panel
- **AND** keyboard arrow, Home and End navigation continues to work

