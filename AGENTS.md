# AGENTS.md

Context and rules for AI coding assistants working on **640K Enough** (`640k-enough`).

## Language rules (strict)

- Chat replies and explanations to the project owner: **Spanish**.
- Everything inside the project (UI text, code, names, comments, docs, commit
  messages): **simple, clear English**.

## Project summary

Incremental / idle Breakout-style game. The player clears 5,242,880 bits (640 KB),
in 10,240 sectors of 512 bits each (32 columns x 16 rows).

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
  anti-stuck turn (`stuckSeconds` in `config.js`).
- Pixel art: turn off image smoothing, draw on the `PIXEL` grid (use `snap()`
  from `PixelArt.js`), keep colors in `config.js` and CSS variables, no blur or
  smooth gradients. Any pixel font must be bundled in the project with a
  license that allows it, never loaded from another server.
- Sound: only `Sound.js` uses the Web Audio API. Start it after a player action,
  keep the limits (`maxVoices`, `minGap`) and always offer mute. Sound values
  live in `config.js`. `Game.js` only reports sound names through a callback.

## Workflow

- Build one agreed feature at a time. Do not add features that were not requested.
- Every delivery is a zip of the full project, named `640k-enough-vX.Y.Z.zip`,
  without `node_modules/` or `dist/`. It must run with `npm install && npm run dev`.
- The project files must be at the **root of the zip**, with no top-level folder
  inside it (`package.json` is at the root). From the project folder:
  `zip -r ../640k-enough-vX.Y.Z.zip . -x 'node_modules/*' 'dist/*' '.git/*'`
- End each delivery by stating the version, what it contains, and 2 or 3 suggested
  next features from the roadmap in `README.md`.

## Versioning (Semantic Versioning, strict)

- New roadmap feature: increase **MINOR** (`0.1.0` -> `0.2.0`) and reset PATCH.
- Bug fix or balance tweak: increase **PATCH** (`0.1.0` -> `0.1.1`).
- `1.0.0` is reserved for the first complete public release.
- On every version change, update `package.json`, `package-lock.json`
  (`npm version X.Y.Z --no-git-tag-version` does both) and the changelog and
  roadmap in `README.md`.
- The version shown in the game comes from `package.json`. Do not hard-code it.

## Architecture

| File | Responsibility |
| --- | --- |
| `src/main.js` | Entry point; connects Game, Shop and UI |
| `src/config.js` | All constants and balance values |
| `src/Game.js` | Loop, state, sector progression, canvas input |
| `src/Grid.js` | Blocks of the current sector, collision search, grid drawing |
| `src/BitBlock.js` | A single bit: value, health, protected look, reward, drawing |
| `src/Pulse.js` | Movement, bouncing, damage |
| `src/PixelArt.js` | Pixel glyphs, pulse sprite, pixel snapping |
| `src/Sound.js` | Sound effects made with the Web Audio API |
| `src/Effects.js` | Particles and floating numbers (pooled) |
| `src/Shop.js` | Upgrade logic and scalable pricing |
| `src/UI.js` | All HTML updates |
| `src/Save.js` | The only file that uses `localStorage` |

### Canvas and DOM separation

- Canvas drawing happens only in `Game.js`, `Grid.js`, `BitBlock.js`, `Pulse.js`,
  `Effects.js` and `PixelArt.js`.
- HTML elements are read and changed only in `UI.js`.
  Exceptions: `main.js` finds the canvas, `Game.js` listens to canvas events, and
  `Grid.js` creates a hidden canvas as a drawing cache.
- `Game.js` reports state through a callback. It never imports `UI.js`.
- `Shop.js` has no DOM or canvas code.
- `main.js` may listen to page events (`pagehide`, `visibilitychange`) to save.
- If the saved data shape changes, update `SAVE.format` and handle old saves,
  so players do not lose progress. Format 2 (0.8.0) adds `health` and `maxHealth`
  strings (base 36, one character per bit); format 1 is still accepted.

### Pulse types

- `Pulse.type` is `normal`, `explosive` (shown as "Blast Pulse") or `piercing`.
- Piercing pulses do not bounce on blocks; this is the intended exception.
  They remember the bits they are crossing (`pierced`) and hit each one once per pass.
- Blast pulses explode only when the first bit breaks.
- Damage comes from `pulse.damage` (Pulse Damage upgrade). Clicks always use `CLICK_DAMAGE`.
- A new type needs: a shop entry, a sprite and colors, and its effect in `Pulse.js`.

## Naming conventions

- Files with one class: `PascalCase.js`. Other files: lowercase (`main.js`).
- Classes: `PascalCase`. Variables and functions: `camelCase`.
- Exported constants: `UPPER_SNAKE_CASE`.
- HTML ids and CSS classes: `kebab-case`.
- ES Modules only, with explicit `.js` extensions in imports.

## Dependencies

- No frameworks, game engines or runtime libraries.
- Vite is the only development dependency. Ask the owner before adding anything.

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
- Put new balance numbers in `config.js`, not inside classes.
