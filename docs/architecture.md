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
    ├── main.ts
    ├── style.css
    ├── shared/
    │   ├── config.ts # Canvas, palette and debug constants
    │   ├── i18n.ts
    │   ├── Sound.ts
    │   ├── PixelArt.ts
    │   └── Effects.ts
    └── modes/
        ├── classic/ # Complete Classic mode and its 640K-specific data
        └── excavation/ # Isolated Excavation entry point and save
```

Excavation must not read or modify `src/modes/classic/` unless explicitly
requested. It may use `src/shared/`, and has an independent save namespace.

## Main module connections

`main.ts` is the entry point and connects `Game`, `Shop`, and `UI`. `Game.ts`
owns the play loop and reports state to `UI.ts` through callbacks. `Grid.ts`
and the higher-tier grids own board state and collision search, while `Pulse.ts`
owns movement and combat, and `Effects.ts` owns pooled visual feedback.
`Shop.ts` and `Prestige.ts` implement upgrade and reboot logic without DOM or
canvas code. `Save.ts` is the only module that uses `localStorage`, and
`Offline.ts` estimates closed-tab progress without DOM access.

[Back to README](../README.md)
