# sidebar-tabs

## MODIFIED Requirements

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
shows the Extra Pulse purchase with its Normal Damage/Speed/Size nested
directly below it, then the Blast Pulse purchase with its Blast
Damage/Speed/Size nested directly below it. Temporary Pulses shows the
temporary Piercing Pulse purchase (with its Auto-buy toggle) with its
Piercing Damage/Speed/Size nested directly below it. Manual Click shows
Click Size and Click Bonus last. Nested sub-upgrades SHALL be visually
indented with a vertical guide so their pulse is clear at a glance. A
pixel-art pulse icon SHALL appear before the text of only the three main
pulse purchases (Extra Pulse, Blast Pulse and temporary Piercing Pulse);
no icon SHALL appear on sub-upgrades or Manual Click items. Locked
sub-upgrades and their nested rows SHALL NOT be listed. The old
General/Normal/Blast/Piercing group headings SHALL NOT appear. The
architecture upgrade SHALL NOT appear in the Shop tab; it lives in the
Architecture tab.

#### Scenario: Rendering shop upgrades nested by pulse type
- **WHEN** the Shop tab is rendered
- **THEN** every returned upgrade is listed in its section with its price
  in CPU Cycles and its current level
- **AND** Normal sub-upgrades sit directly below Extra Pulse, Blast
  sub-upgrades directly below Blast Pulse, and Piercing sub-upgrades
  directly below the temporary Piercing Pulse purchase
- **AND** Click Size and Click Bonus are listed last, under Manual Click
- **AND** unaffordable and maxed items are disabled

#### Scenario: Pulse icons only on the three main pulse purchases
- **WHEN** the Shop tab is rendered
- **THEN** the Extra Pulse, Blast Pulse and temporary Piercing Pulse
  buttons each show a pixel-art pulse icon before their text
- **AND** no sub-upgrade or Manual Click item shows a pulse icon

#### Scenario: Locked sub-upgrades are not rendered
- **WHEN** a pulse type is locked
- **THEN** its Damage/Speed/Size upgrades are not listed anywhere in the
  Shop tab

#### Scenario: Newly unlocked pulse type appears nested without reload
- **WHEN** the player buys the first pulse of a type (Extra Pulse, Blast
  Pulse, or a temporary Piercing Pulse directly or by Auto-buy)
- **THEN** that type's sub-upgrades appear nested directly below its
  purchase without reloading the page

#### Scenario: Buying an upgrade
- **WHEN** the player buys an available upgrade through the Shop flow
- **THEN** the purchase succeeds and the listed price, level and disabled
  state refresh without replacing the buttons being clicked

#### Scenario: No architecture upgrade in Shop
- **WHEN** the Shop tab is rendered in any tier
- **THEN** no architecture upgrade button appears in the Shop panel
