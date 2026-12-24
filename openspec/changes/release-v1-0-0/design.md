## Context

The repository is at 0.38.2 and the main 640 KB game and PWA/offline experience are complete. The title currently presents an Early Access badge, and release metadata and documentation still describe 1.0.0 only as planned work. The project keeps release versioning in package metadata, renders the version through Vite and UI code, and maintains release history in docs/CHANGELOG.md.

## Goals / Non-Goals

**Goals:**

- Present a stable title-screen version label.
- Publish package and documentation metadata for 1.0.0.
- Set DEBUG_MODE to false for the public release.
- Verify the release through the existing checks.

**Non-Goals:**

- Change gameplay, save formats or PWA behavior.
- Start the next multi-mode architecture.
- Change DEBUG_MODE for public release.

## Decisions

- Use `v{version}` for both English and Spanish title badges. The existing i18n interpolation and UI version transport can remain unchanged.
- Keep the static index.html fallback aligned with the stable label while package metadata supplies the rendered value.
- Update package.json directly to 1.0.0 and run pnpm lockfile-only maintenance. The lockfile importer does not currently store project version, so no lockfile edit is required unless pnpm produces an actual consistent change.
- Update only release-summary references that describe 1.0.0 or the current release; preserve unrelated roadmap and historical text.
- Set DEBUG_MODE to false in src/config.ts.

## Risks / Trade-offs

- Documentation and metadata can drift → Mitigate with a final consistency search for 0.38.2/current-release references.
- pnpm lockfile maintenance could rewrite unrelated lock data → Mitigate by inspecting the diff and retaining only necessary/version-consistent changes.
- Debug tests that exercise debug-only behavior require explicit true mocks when the repository release flag is false → Mock DEBUG_MODE true only in those tests.

