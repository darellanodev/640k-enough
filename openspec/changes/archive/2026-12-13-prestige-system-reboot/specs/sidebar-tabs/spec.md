## MODIFIED Requirements

### Requirement: Right sidebar exposes Shop, Awards and System tabs
The right sidebar SHALL present exactly three tabs whose labels come from the active locale (English `Shop`, `Awards` and `System`, Spanish `Tienda`, `Logros` and `Sistema`), and it SHALL show only the panel for the selected tab.

#### Scenario: Default tab on load
- **WHEN** the page loads
- **THEN** the Shop tab is selected and the Shop panel is visible
- **AND** the Awards and System panels are hidden

#### Scenario: Switching between tabs
- **WHEN** the player selects the Awards tab
- **THEN** the Awards panel becomes visible
- **AND** the Shop and System panels become hidden
- **AND** selecting the System tab shows the System panel
- **AND** selecting the Shop tab restores the Shop panel

#### Scenario: Tab labels follow the active locale
- **WHEN** the active locale is Spanish
- **THEN** the three tabs are labeled `Tienda`, `Logros` and `Sistema`
- **AND** switching back to English restores `Shop`, `Awards` and `System`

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
- **THEN** `ArrowLeft` and `ArrowRight` move selection between the three tabs
- **AND** `Home` selects the first tab and `End` selects the last tab
- **AND** selecting a tab moves focus to the selected tab
