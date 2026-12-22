# Architecture

[Back to README](../README.md)

## Folder structure

```
640k-enough/
├── index.html        # Page layout: HUD, canvas and upgrade panel
├── package.json
├── tsconfig.json     # TypeScript settings (strict)
├── vite.config.ts
├── AGENTS.md         # Rules for AI coding assistants
├── README.md
├── tests/            # Unit tests (Vitest)
└── src/
    ├── main.ts       # Entry point, connects the parts
    ├── config.ts     # All game constants
    ├── i18n.ts       # English/Spanish translations and locale formatting
    ├── types.ts      # Types shared by several modules
    ├── env.d.ts      # Global declarations (version, dev console)
    ├── Game.ts       # Main loop, state, Cells, input
    ├── Grid.ts       # The 32x24 pattern grid, 512 active bits and collision search
    ├── BitBlock.ts   # One bit
    ├── TierBlock.ts  # One unit (Cell, Chip or Bank) in a higher architecture tier
    ├── TierGrid.ts   # Generic tier board: generation, collision, shields and saves
    ├── Shield.ts     # Shield plate, Pins and their state
    ├── MemoryMap.ts  # 640K RAM map: Cell states and zoom views
    ├── Intro.ts      # Intro portrait, dialogue typing and animation
    ├── Pulse.ts      # Pulse movement, bounces and damage
    ├── Effects.ts    # Particles and floating numbers
    ├── PixelArt.ts   # Pixel glyphs, pulse sprite, pixel snapping
    ├── data/         # Intro portrait JSON and bit patterns
    ├── assets/fonts/ # Bundled pixel font
    ├── Shop.ts       # Upgrade data and pricing
    ├── Prestige.ts   # BIOS Chips, cycle bonus and reboot (no DOM)
    ├── Achievements.ts # Achievement progress, unlocks and stats
    ├── Save.ts       # Save and load with localStorage
    ├── Offline.ts    # Offline progress estimate (no DOM)
    ├── Sound.ts      # Sound effects made with the Web Audio API
    ├── UI.ts         # HTML updates (HUD, tabs, shop, architecture, awards and System)
    └── style.css     # Dark mode styles
```

## Main module connections

`main.ts` is the entry point and connects `Game`, `Shop`, and `UI`. `Game.ts`
owns the play loop and reports state to `UI.ts` through callbacks. `Grid.ts`
and the higher-tier grids own board state and collision search, while `Pulse.ts`
owns movement and combat, and `Effects.ts` owns pooled visual feedback.
`Shop.ts` and `Prestige.ts` implement upgrade and reboot logic without DOM or
canvas code. `Save.ts` is the only module that uses `localStorage`, and
`Offline.ts` estimates closed-tab progress without DOM access.

[Back to README](../README.md)
