# Modular Project Documentation

## Purpose

The project documentation SHALL keep the README concise while specialized
documents provide play guidance, architecture details and release history.

## Requirements

### Requirement: README landing page
The repository README SHALL remain a concise project landing page and SHALL
link to specialized documentation under `docs/`.

#### Scenario: Opening the repository README
- **WHEN** a reader opens `README.md`
- **THEN** it presents the project title and description, design pillars,
  historical inspiration, numbers, documentation links, setup and credits
- **AND** the full play guide, folder structure and release history are not
  duplicated as exhaustive sections in the README

### Requirement: Specialized documentation
The repository SHALL provide specialized documents for play guidance,
architecture and release history.

#### Scenario: Finding play instructions
- **WHEN** a reader follows the play-guide documentation link
- **THEN** `docs/how-to-play.md` contains the complete moved How to play section
  and links back to `../README.md`

#### Scenario: Finding architecture
- **WHEN** a reader follows the architecture documentation link
- **THEN** `docs/architecture.md` contains the complete folder structure and a
  brief overview of main-module connections

#### Scenario: Finding release history
- **WHEN** a reader follows the changelog documentation link
- **THEN** `docs/CHANGELOG.md` contains the Roadmap table and Changelog history
  from 0.1.0 through the current release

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
