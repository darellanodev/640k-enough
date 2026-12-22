## 1. Modularize Documentation

- [x] 1.1 Move the complete How to play section into `docs/how-to-play.md`
  with links back to `README.md`.
- [x] 1.2 Move the complete Folder structure section into
  `docs/architecture.md` and add a brief main-module connection overview.
- [x] 1.3 Move the complete Roadmap and Changelog from `README.md` into
  `docs/CHANGELOG.md`, preserving 0.1.0 through the current history.
- [x] 1.4 Reduce `README.md` to the requested landing-page sections and relative
  documentation links.

## 2. Update Release Metadata

- [x] 2.1 Add the 0.38.2 patch entry and roadmap row to
  `docs/CHANGELOG.md`.
- [x] 2.2 Raise `package.json` and `package-lock.json` from 0.38.1 to 0.38.2.
- [x] 2.3 Update `AGENTS.md` so roadmap and changelog maintenance points to
  `docs/CHANGELOG.md`.

## 3. Validate

- [x] 3.1 Verify all moved content is present and relative documentation links
  resolve.
- [x] 3.2 Run `pnpm typecheck`.
- [x] 3.3 Run `pnpm test:run`.
- [x] 3.4 Run `pnpm build`.
