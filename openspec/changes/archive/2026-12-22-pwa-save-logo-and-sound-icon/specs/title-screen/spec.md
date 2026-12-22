## MODIFIED Requirements

### Requirement: Footer credits
The title footer SHALL show a 64x64 author logo resolved through the deployed application base with a clean fallback when missing, "Created by Darellanodev", and a "★ Star on GitHub" link opening `https://github.com` in a new tab.

#### Scenario: Logo present
- **WHEN** the logo asset exists
- **THEN** it SHALL render at 64x64 with pixelated scaling on root and GitHub Pages subpath deployments

#### Scenario: Logo missing
- **WHEN** the logo fails to load
- **THEN** a monogram fallback SHALL be shown and the layout SHALL stay intact

#### Scenario: GitHub link
- **WHEN** the player activates the GitHub link
- **THEN** `https://github.com` SHALL open in a new tab
