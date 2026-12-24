## 1. Stable title badge

- [x] 1.1 Replace the English and Spanish title badge copy with `v{version}`.
- [x] 1.2 Update the static index.html title badge fallback to the stable release format.
- [x] 1.3 Verify the existing UI version transport renders the localized badge correctly.

## 2. Release metadata

- [x] 2.1 Raise package.json from 0.38.2 to 1.0.0.
- [x] 2.2 Run pnpm lockfile-only maintenance and retain only necessary consistent lockfile changes.
- [x] 2.3 Set src/config.ts DEBUG_MODE to false and confirm the public release flag.

## 3. Release documentation

- [x] 3.1 Mark 1.0.0 as complete in the docs/CHANGELOG.md Roadmap and summarize the full 640 KB journey and PWA/offline support in a 1.0.0 changelog entry.
- [x] 3.2 Align README 1.0.0/public-release references.
- [x] 3.3 Align AGENTS.md current-release guidance with 1.0.0.

## 4. Validation

- [x] 4.1 Run pnpm typecheck.
- [x] 4.2 Run pnpm test:run.
- [x] 4.3 Run pnpm build.
- [x] 4.4 Inspect the final diff for unintended changes and release/documentation consistency.
