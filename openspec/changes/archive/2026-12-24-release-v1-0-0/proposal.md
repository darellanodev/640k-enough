## Why

The main 640K play mode is complete, including the full 640 KB journey and the offline PWA experience. It should leave Early Access presentation and be identified as the public 1.0.0 release without changing the repository's debug-development setup.

## What Changes

- Replace the title-screen Early Access badge in English and Spanish with the stable `v{version}` label.
- Raise package release metadata to 1.0.0 and keep the pnpm lockfile consistent.
- Record 1.0.0 in the Roadmap and Changelog as the complete 640 KB playable release with PWA/offline support.
- Align release references in README and AGENTS.md where they describe the current public release.
- Set `DEBUG_MODE` to false for the public 1.0.0 release.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `title-screen`: the launch badge SHALL present a stable localized version label rather than an Early Access label.
- `modular-project-documentation`: release metadata and release-history documentation SHALL include the 1.0.0 public-release milestone.

## Impact

- UI copy: `index.html`, `src/i18n.ts`; `src/UI.ts` and `src/Game.ts` remain the existing version transport and rendering path unless implementation inspection proves otherwise.
- Release metadata: `package.json` and `pnpm-lock.yaml` if pnpm reports a required lockfile update.
- Documentation: `docs/CHANGELOG.md`, `README.md`, and `AGENTS.md`.
- `src/config.ts`: set `DEBUG_MODE` to false for release.
- Validation: `pnpm typecheck`, `pnpm test:run`, and `pnpm build`.
