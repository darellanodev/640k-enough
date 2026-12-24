# AGENTS.md

Context and rules for AI coding assistants working on **640K Enough** (`640k-enough`).

## Language rules (strict)

- Chat replies and explanations to the project owner: **Spanish**.
- Everything inside the project (UI text, code, names, comments, docs, commit
  messages): **simple, clear English**.

## Project summary

Incremental / idle Breakout-style game. The player clears 5,242,880 bits (640 KB),
in 10,240 sectors. Each sector is a 32 x 24 visual pattern with 512 active bits.

## Design pillars

- **Pixel art in dark mode:** crisp square pixels, soft colors that are easy on
  the eyes, no pure white or pure black.
- **Sound made by code:** every sound is generated with the Web Audio API.
  No audio files.
- **Pulses:** the balls are called "pulses", as electric pulses in a circuit.
  They still look like balls.
- **Natural bounces:** the angle going out matches the angle coming in, as the
  player expects.

Rules that follow from the pillars:

- Always say "pulse" in UI text, code and docs. Do not use "ball" as a name
  (old changelog entries and old save keys are the exception).
- Do not add random angles to normal bounces. The only exception is the
  anti-stuck turn (`stuckSeconds` in `config.ts`).
- Pixel art: turn off image smoothing, draw on the `PIXEL` grid (use `snap()`
  from `PixelArt.ts`), keep colors in `config.ts` and CSS variables, no blur or
  smooth gradients. Any pixel font must be bundled in the project with a
  license that allows it, never loaded from another server.
- Sound: only `Sound.ts` uses the Web Audio API. Start it after a player action,
  keep the limits (`maxVoices`, `minGap`) and always offer mute. Sound values
  live in `config.ts`. `Game.ts` only reports sound names through a callback.

## Workflow

- Build one agreed feature at a time. Do not add features that were not requested.
- Deliver changes directly in the project. Do not create delivery ZIP files.
- End each delivery by stating the version, what it contains, and 2 or 3 suggested
  next features from the roadmap in `docs/CHANGELOG.md`.

## Versioning (Semantic Versioning, strict)

- New roadmap feature: increase **MINOR** (`0.1.0` -> `0.2.0`) and reset PATCH.
- Bug fix or balance tweak: increase **PATCH** (`0.1.0` -> `0.1.1`).
- `1.0.0` is reserved for the first complete public release.
- On every version change, update `package.json` and run
  `pnpm install --lockfile-only` to keep `pnpm-lock.yaml` consistent, then
  update the changelog and roadmap in `docs/CHANGELOG.md`. A new dependency
  also needs `pnpm-lock.yaml` updated (`pnpm add -D name` does it). pnpm is
  the only supported package-manager workflow.
- The current release is recorded in `package.json` (currently 1.0.0); the
  version shown in the game comes from `package.json`. Do not hard-code it.

## Architecture

## Mode isolation

- Classic mode lives in `src/modes/classic/` and shared code lives in `src/shared/`.
- Excavation mode lives in `src/modes/excavation/`. When working in Excavation,
  do not read or modify files inside `src/modes/classic/` unless the owner
  explicitly requests it. Excavation may import `src/shared/`, but it must not
  depend on Classic modules or saves.

| File | Responsibility |
| --- | --- |
| `src/main.ts` | Entry point; connects Game, Shop and UI |
| `src/config.ts` | All constants and balance values. Pure data: no display text (text lives in `src/i18n.ts`) |
| `src/i18n.ts` | Typed EN/ES translation catalog, locale detection and locale-aware number formatting (no DOM) |
| `src/Game.ts` | Loop, state, sector progression, canvas input |
| `src/Grid.ts` | Blocks of the current sector, collision search, grid drawing |
| `src/BitBlock.ts` | A single bit: value, health, protected look, reward, drawing |
| `src/Shield.ts` | Shield plate, its Pins and their state (no DOM) |
| `src/MemoryMap.ts` | 640K RAM map: Cell states, zoom views and pixel drawing (no DOM) |
| `src/Intro.ts` | Intro portrait, dialogue typing and animation (no DOM) |
| `src/Pulse.ts` | Movement, bouncing, damage |
| `src/PixelArt.ts` | Pixel glyphs, pulse sprite, pixel snapping |
| `src/Sound.ts` | Sound effects made with the Web Audio API |
| `src/Effects.ts` | Particles and floating numbers (pooled) |
| `src/Shop.ts` | Upgrade logic and scalable pricing |
| `src/Prestige.ts` | BIOS Chips, reboot count, cycle bonus and reboot preview (no DOM) |
| `src/Achievements.ts` | Achievement progress, counters and unlocks (no DOM) |
| `src/UI.ts` | All HTML updates |
| `src/Save.ts` | The only file that uses `localStorage` |
| `src/Offline.ts` | Offline progress estimate and duration text (no DOM) |
| `src/types.ts` | Types shared by several modules (types used by one module live in that module) |
| `src/env.d.ts` | Global declarations: `__APP_VERSION__` and `window.game` |

### Canvas and DOM separation

- Canvas drawing happens only in `Game.ts`, `Grid.ts`, `BitBlock.ts`, `Pulse.ts`,
  `Effects.ts`, `PixelArt.ts`, `MemoryMap.ts` and `Intro.ts`.
- HTML elements are read and changed only in `UI.ts`.
  Exceptions: `main.ts` finds the canvas, `Game.ts` listens to canvas events,
  `Grid.ts` creates a hidden canvas as a drawing cache, and `UI.ts` creates the
  map canvases and passes them to `MemoryMap.ts`.
- `Game.ts` reports state through a callback. It never imports `UI.ts`.
- `Shop.ts` has no DOM or canvas code.
- `Prestige.ts` has no DOM or canvas code. It owns BIOS Chips and the reboot
  count, and reboots through a small target interface (`resetRun` on Game,
  `resetShop` on Shop); it never imports `Game.ts`.
- The prestige cycle bonus (`1 + prestigePoints * bonusPerPoint`) multiplies bit
  rewards (including click bonuses) through the integer-safe carry in
  `Game.collect`, and offline cycles through `OfflineInput.cycleMultiplier`.
  Achievement rewards are never multiplied.
- `main.ts` may listen to page events (`pagehide`, `visibilitychange`) to save.
- If the saved data shape changes, update `SAVE.format` and handle old saves,
  so players do not lose progress. Format 2 (0.8.0) adds `health` and `maxHealth`
  strings (base 36, one character per bit). Format 3 (0.9.0) adds achievement
  progress and counters. Format 4 (0.10.0) adds shield plates and Pins.
  Format 5 (0.12.0) stores active-bit state for 32x24 patterned Cells.
  Format 6 (0.14.0) adds `introSeen`. Format 7 (0.16.0) adds closed tip IDs.
  Formats 8-10 add pulse health state, temporary Piercing data and its unlock.
  Format 11 (0.22.0) adds `lastSeenAt`: it is marked when the tab hides and on
  visible saves, while `pagehide` keeps the old value so a reload does not erase
  offline time.
  Format 12 (0.23.0) adds `prestigePoints` and `rebootCount` (non-negative
  integers). Formats 1-11 load prestige as 0/0, and format 12 saves with invalid
  prestige values are rejected.
  Formats 1-10 load with no offline time until their next save. All formats are
  still accepted.
  Formats 1-4 migrate by regenerating the current Cell; formats 5-12 keep their grid.
- The chosen language is stored by `Save.ts` under the dedicated `LOCALE.key`
  (`640k-enough-locale`), separate from the save and the sound settings key, so a
  language change never touches progress or mute. The best record may store the
  location as `bestBank`/`bestChip`/`bestCell` numbers and keeps the old
  `bestLocation` string as a fallback.
- Debug tools (0.23.1): `DEBUG_MODE` in `config.ts` gates a Debug Tools
  section that `UI.ts` creates dynamically at the end of `#system-panel`
  (nullable refs, never `byId`, no static markup in `index.html`). When the
  flag is off the section is absent from the DOM, `bindDebug` is not wired
  in `main.ts`, and the `Game` debug methods return at once. The +10 chips
  action goes through `Prestige.addPoints` plus `Game.setPrestige`, so the
  save and the multiplier stay in sync. DEBUG_MODE is false in the public
  1.0.0 release; enable it only for repository testing.

### Bit pulse caps and capacity toast (0.35.0)

- In the Bit tier, `extraPulse` capacity is
  `min(49, 3 + floor(cellsCleared / 2))`, `explosivePulse` is
  `min(5, 1 + floor(cellsCleared / 4))`, and temporary Piercing is
  `min(3, 1 + floor(cellsCleared / 4))`. `cellsCleared` is the number of
  finished Cells (`TOTAL_SECTORS` when finished). Later tiers and prices are
  not capped.
- Cap helpers live in `config.ts`. `Shop.buy`,
  `Game.canBuyTemporaryPiercing` and `Game.buyTemporaryPiercing` enforce the
  limits. Old saves keep levels and pulses above a cap, but cannot buy more
  until the cap catches up.
- `Game` reports `CapacityExpandedEvent` through optional
  `onCapacityExpanded` only during active Bit play when a Cell completion
  raises a cap (normal before special). `UI.ts` queues notices FIFO in one
  reusable `#capacity-toast` below a visible Chip toast. `CAPACITY_TOAST` sets
  the duration at 5 seconds; the toast is silent, localized and respects
  reduced motion.

### Destroyed Bit outline (0.35.1)

- `BitBlock.drawEmpty(ctx)` draws a PIXEL-thick inner outline inset by
  `PIXEL` in `COLORS.border` at 0.35 alpha, restores the previous canvas
  alpha, and never fills the slot. `Grid.redrawCache()` calls it for every
  non-alive block, so destroyed Bits (including protected ones) keep a faint
  slot in the cached grid. Pattern holes have no `BitBlock` and stay empty.
- The outline lives in the cached grid canvas, so it adds no per-frame work
  and does not change gameplay, saves, caps, toasts or tier-board rendering.

### Pulse types

- `Pulse.type` is `normal`, `explosive` (shown as "Blast Pulse") or `piercing`.
- Piercing pulses do not bounce on blocks; this is the intended exception.
  They remember the bits they are crossing (`pierced`) and hit each one once per pass.
- Blast pulses explode only when the first bit breaks.
- Damage comes from `pulse.damage` (Pulse Damage upgrade). Clicks always use `CLICK_DAMAGE`.
- A new type needs: a shop entry, a sprite and colors, and its effect in `Pulse.ts`.

## Naming conventions

- Files with one class: `PascalCase.ts`. Other files: lowercase (`main.ts`).
- Classes: `PascalCase`. Variables and functions: `camelCase`.
- Exported constants: `UPPER_SNAKE_CASE`.
- HTML ids and CSS classes: `kebab-case`.
- ES Modules only. Imports keep the `.js` extension even though the files are
  `.ts` (`import { Game } from './Game.js'`); Vite, Vitest and TypeScript
  resolve it to the `.ts` file.

## TypeScript

- The whole project is TypeScript, with `strict` turned on (see `tsconfig.json`).
  `pnpm typecheck` must pass before any delivery. `pnpm build` runs it too.
- Do not use `any`. Data from outside the program (`localStorage`, JSON) is
  `unknown` until a check proves its shape. Do not silence errors with
  `@ts-ignore` or `as any`.
- Use `import type` for imports that are only types.
- A type used by one module lives in that module. Types shared by several
  modules go in `src/types.ts`.
- Domain types come from `config.ts` when they describe its data (`UpgradeId`,
  `SoundName`, `AchievementDefinition`). Do not repeat their string unions.
- Tests are TypeScript too. Fakes for browser objects (canvas, `localStorage`)
  are cast once, in the test, with a short comment on what is faked.

## Dependencies

- No frameworks, game engines or runtime libraries.
- Vite, Vitest and TypeScript are the only development dependencies. Ask the owner before adding anything.

## Performance (target: 60 FPS with many pulses)

- All movement uses `deltaTime` (seconds), limited by `MAX_DELTA_TIME`.
- Pulses move in sub-steps so they do not pass through blocks.
- Collision checks only look at grid cells near the pulse. Never loop over all
  512 blocks for each pulse.
- Blocks are cached on a hidden canvas and redrawn only when the grid changes.
  With many pulses the grid changes on most frames; if profiling shows a problem,
  redraw only the destroyed cells.
- Effects use fixed-size pools. Never grow them while the game runs.
- Avoid creating objects or closures inside the frame loop.
- Update the DOM only when a value changed, at most once per frame.
- Avoid `shadowBlur` and per-pulse style changes. Batch drawing when possible.

## Code style

- Short functions with one job. Short comments in simple English that explain why.
- Put new balance numbers in `config.ts`, not inside classes.
