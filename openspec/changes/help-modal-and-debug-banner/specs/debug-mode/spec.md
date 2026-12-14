## ADDED Requirements

### Requirement: Persistent DEBUG MODE banner

While `DEBUG_MODE` is true, the game SHALL render a persistent localized DEBUG MODE banner with a yellow background and high-contrast dark bold text. The banner MUST stay visible above open dialogs and MUST NOT cover critical controls. When `DEBUG_MODE` is false, the banner MUST NOT exist in the DOM.

#### Scenario: Banner is visible while debug mode is on

- **WHEN** the game loads with `DEBUG_MODE = true`
- **THEN** a yellow DEBUG MODE banner is visible at all times
- **AND** its text follows the active language

#### Scenario: Banner stays above dialogs

- **WHEN** a modal dialog is open with `DEBUG_MODE = true`
- **THEN** the DEBUG MODE banner remains visible above the dialog

#### Scenario: No banner when debug mode is off

- **WHEN** the game loads with `DEBUG_MODE = false`
- **THEN** no debug banner element exists in the document
