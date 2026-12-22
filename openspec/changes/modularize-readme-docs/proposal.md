## Why

`README.md` currently combines a project landing page with the full play guide,
architecture overview, roadmap and complete changelog. This makes the primary
project entry point slow to scan and harder to maintain as the game grows.

## What Changes

- Split the full play guide from `README.md` into `docs/how-to-play.md`.
- Split the folder structure and module overview from `README.md` into
  `docs/architecture.md`.
- Move the Roadmap table and full Changelog history into
  `docs/CHANGELOG.md`.
- Reduce `README.md` to a linked project landing page while preserving the
  title, description, design pillars, historical inspiration, numbers, setup
  and credits.
- Add a 0.38.2 patch release entry and update project version metadata and
  assistant-maintenance rules.

## Capabilities

### New Capabilities
- `modular-project-documentation`: Organizes player, architecture and release
  documentation as specialized, cross-linked documents.

### Modified Capabilities

None.

## Impact

- `README.md`
- `docs/how-to-play.md`
- `docs/architecture.md`
- `docs/CHANGELOG.md`
- `AGENTS.md`
- `package.json`
- `package-lock.json`
