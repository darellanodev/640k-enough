## MODIFIED Requirements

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
General/Normal/Blast/Piercing group headings SHALL NOT appear.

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
