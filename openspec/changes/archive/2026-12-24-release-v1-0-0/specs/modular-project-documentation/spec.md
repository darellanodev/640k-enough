## MODIFIED Requirements

### Requirement: Release metadata consistency
A documentation-only patch release SHALL keep release metadata and release
documentation consistent.

#### Scenario: Recording version 0.38.2
- **WHEN** the modularization change is complete
- **THEN** `package.json` reports 0.38.2 and `pnpm-lock.yaml` remains consistent
- **AND** `docs/CHANGELOG.md` records 0.38.2 in both its patch history and
  roadmap
- **AND** `AGENTS.md` directs roadmap and changelog maintenance to
  `docs/CHANGELOG.md`

#### Scenario: Recording version 1.0.0
- **WHEN** the 1.0.0 public-release change is complete
- **THEN** `package.json` reports 1.0.0
- **AND** `docs/CHANGELOG.md` records 1.0.0 as complete and summarizes the 640 KB playable journey and PWA/offline support
- **AND** README and AGENTS.md references to the current/public release SHALL agree with 1.0.0
- **AND** `src/config.ts` SHALL set `DEBUG_MODE` to false for the public release
