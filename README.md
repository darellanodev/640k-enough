# 640K Enough

An incremental / idle game in the style of Breakout, with a retro computing theme.
You have 640 KB of conventional memory. Break every single bit of it.

The game combines manual canvas input with autonomous pulses. Progress moves
through a memory hierarchy from active Bits to Cells, Chips, Banks and the full
640 KB System.

Classic mode uses browser saves and can continue offline. Shops, architecture
upgrades, achievements, prestige, localized interface text and generated sound
all support that long-running loop.

## Play on Itch.io

Last version uploaded to Itch.io (may not be the latest build).

<https://darellanodev.itch.io/640k-enough>

## Try it online

Latest build from GitHub (usually more up to date).

<https://darellanodev.github.io/640k-enough/>

## Game modes

- **Classic Mode** clears Cells in stages and unlocks larger architectures
  from Bit to Cell, Chip and Bank.
- **Excavation Mode** clears the same 640 KB in one zoomable 2560 x 2048 map.
  Start in a small cave, click or tap the nearby bits to mine them, drag to pan
  and use the mouse wheel or on-screen controls to zoom. Buy Normal, Blast and
  temporary Piercing Pulses, their upgrades, and manual click upgrades with
  CPU Cycles. Excavation has its own browser save, separate from Classic.

Choose a mode on the title screen, then start or continue its run. See the
[Excavation guide](docs/how-to-play.md#excavation-mode) for details.

The project is built with strict TypeScript and Vite; it uses no game engine or
runtime application framework.

## Design pillars

- **Pixel art in dark mode:** crisp square pixels, soft colors that are easy on
  the eyes, no pure white or pure black.
- **Sound made by code:** every sound is generated with the Web Audio API.
  No audio files.
- **Pulses:** the balls are called "pulses", as electric pulses in a circuit.
  They still look like balls.
- **Natural bounces:** the angle going out matches the angle coming in, as the
  player expects.

## Historical inspiration

> "640K ought to be enough for anybody."

This sentence is famously attributed to Bill Gates, about the memory limit of the
first IBM PC compatibles. Gates has denied saying it, and there is no reliable
source for it. It is still one of the best known legends of computing, and the
starting point of this game.

## The numbers

| Item | Value |
| --- | --- |
| Total bits | 640 x 1024 x 8 = 5,242,880 |
| Bits per Cell | 512 active bits, placed on a 32 x 24 pattern (64 bytes) |
| Cells | 10,240 |

## Documentation

- [How to play](docs/how-to-play.md): controls, objectives, shop, architecture,
  progression, victory, reboot and offline play. Read this before starting a
  new run if you want the complete in-game guide.
- [Architecture](docs/architecture.md): repository layout and main-module
  connections. Use this as a map when navigating or changing the TypeScript
  modules.
- [Balance analysis](docs/balance-analysis.md): deterministic balance audit and
  human pacing. This document records the simulation profiles and accepted
  timing targets.
- [Changelog and Roadmap](docs/CHANGELOG.md): release history from 0.1.0 through
  the public 1.0.0 release. New release entries belong with the project
  roadmap.

## Setup

You need [Node.js](https://nodejs.org/) 20.19 or newer (22.12 or newer on Node 22).
Use pnpm for setup and project maintenance:

```bash
pnpm install
pnpm dev
pnpm typecheck
pnpm test:run
pnpm build
```

`pnpm build` runs the strict TypeScript check and creates the production output
in `dist/`. Vitest unit tests live in `tests/`.

### Release a new version to itch.io

Every new version:

1. Make your changes and raise the version number in `package.json` (for
   example, to `1.4.3`).
2. Run `pnpm release:itch`.
3. On itch.io, open **Edit game**, upload the new zip from `releases/`,
   check **This file will be played in the browser**, delete the old one and
   save.
4. Optionally, describe the changes in a devlog.

You do not need to change `DEBUG_MODE` by hand: the script sets it to `false`
while it builds and restores it afterwards. If the tests or the build fail, no
new zip is created.

### Development notes

- Use the existing TypeScript modules instead of introducing a runtime
  framework or game engine.
- Keep canvas drawing in the canvas-owning modules and HTML updates in `UI.ts`.
- Put balance constants in `src/config.ts`, display text in `src/i18n.ts`, and
  save/load browser state in `src/Save.ts`.
- Run the type checker and unit tests after documentation-adjacent release
  metadata changes, even though those changes do not affect game code.
- When adding a roadmap feature or patch, follow semantic versioning and update
  package metadata plus [Changelog and Roadmap](docs/CHANGELOG.md).

### Repository conventions

- English is used for project documentation, code comments and UI source text;
  player-facing translations are maintained in the typed locale catalog.
- Saved-game compatibility and format migrations take precedence over silently
  discarding progress.
- Generated Web Audio effects stay in `src/Sound.ts`; no audio media files are
  required.
- Pixel rendering uses the bundled font and the project's snap/grid rules.

## Credits

- Font: [VT323](https://fonts.google.com/specimen/VT323), SIL Open Font License 1.1
  (see `public/licenses/VT323-OFL.txt`).
- Project author and repository links are maintained in the title-screen
  application UI.
