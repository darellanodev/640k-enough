## 1. Bit outline implementation

- [x] 1.1 Add `BitBlock.drawEmpty(ctx)` that draws a PIXEL-thick inner outline inset by PIXEL using `COLORS.border` at about 0.35 `globalAlpha`, with no fill, and restores the previous alpha.
- [x] 1.2 Call `drawEmpty(ctx)` from `Grid.redrawCache()` for non-alive blocks while keeping `draw(ctx)` for alive blocks.
- [x] 1.3 Confirm pattern holes stay empty and destroyed armored bits use the same outline.

## 2. Tests

- [x] 2.1 Add a unit test for `BitBlock.drawEmpty` covering the outline strips, `COLORS.border`, low alpha, no fill, alpha restoration and the armored-bit path.
- [x] 2.2 Add or update a Grid cache test confirming destroyed blocks are outlined and holes stay empty, using the existing canvas fakes if practical.

## 3. Documentation and version

- [x] 3.1 Bump the version to 0.35.1 with `npm version 0.35.1 --no-git-tag-version`.
- [x] 3.2 Update `README.md` roadmap and changelog for 0.35.1.
- [x] 3.3 Update `AGENTS.md` if the outline or cache behavior needs documentation.

## 4. Verification

- [x] 4.1 Run `pnpm typecheck`.
- [x] 4.2 Run `pnpm test:run`.
- [x] 4.3 Run `pnpm build`.
- [x] 4.4 Run `openspec validate destroyed-bit-outline --strict` and confirm `openspec status --change destroyed-bit-outline` is apply-ready.
