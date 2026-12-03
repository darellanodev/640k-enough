# 640K Enough

An incremental / idle game in the style of Breakout, with a retro computing theme.
You have 640 KB of conventional memory. Break every single bit of it.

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
| Bits per sector | 512 (64 bytes), 32 columns x 16 rows |
| Sectors | 10,240 |

## How to play

- One ball bounces on its own and breaks bits.
- Click (or tap) a bit to break it yourself.
- A `1` gives 3 CPU Cycles. A `0` gives 1 CPU Cycle.
- Buy upgrades in the shop on the right (below the game on small screens):
  Extra Ball, Ball Speed, Click Size (up to 15 bits per click) and Click Bonus.
- Clear all 512 bits to move to the next sector.
- The game is saved in your browser (`localStorage`) every 5 seconds, after each
  purchase and when you leave the page. Balls restart from the bottom.
- **Reset game** erases the save. Click it twice to confirm.
- Nothing happens while the page is closed (offline progress comes later).

## Setup

You need [Node.js](https://nodejs.org/) 20.19 or newer (22.12 or newer on Node 22).

```bash
npm install
npm run dev      # development server, open the URL shown in the terminal
npm run build    # production build in dist/
npm run preview  # serve the production build
```

## Folder structure

```
640k-enough/
├── index.html        # Page layout: HUD, canvas and upgrade panel
├── package.json
├── vite.config.js
├── AGENTS.md         # Rules for AI coding assistants
├── README.md
└── src/
    ├── main.js       # Entry point, connects the parts
    ├── config.js     # All game constants
    ├── Game.js       # Main loop, state, sectors, input
    ├── Grid.js       # The 512 bits of a sector, collision search
    ├── BitBlock.js   # One bit
    ├── Ball.js       # Ball movement, bounces and damage
    ├── Effects.js    # Particles and floating numbers
    ├── Shop.js       # Upgrade data and pricing
    ├── Save.js       # Save and load with localStorage
    ├── UI.js         # HTML updates (HUD and shop)
    └── style.css     # Dark mode styles
```

## Roadmap

| Version | Content |
| --- | --- |
| **0.1.0** (done) | Playable base: 512-bit grid, one ball, click damage, counters, sector progression |
| **0.2.0** (done) | Shop: buy extra balls and ball speed |
| **0.3.0** (done) | Save and load with `localStorage`, reset button |
| **0.4.0** (done) | Click upgrades and visual feedback (particles, floating numbers) |
| 0.5.0 | Special balls (for example: explosive, piercing, overclocked) |
| 0.6.0 | Tougher bits (more health, protected memory), ball damage upgrade and balance pass |
| 0.7.0 | Offline progress |
| 0.8.0 | Prestige system ("Reboot") |
| 0.9.0 | Achievements, statistics, sound and settings |
| 1.0.0 | Final balance, accessibility, mobile polish and public release |

## Changelog

### 0.4.1

- Fixed: the game area now fits inside the window height on wide screens.
- The shop scrolls by itself when the window is short.

### 0.4.0

- New upgrades: Click Size and Click Bonus.
- Particles and floating numbers when a bit breaks.
- Click area preview and more compact shop buttons.
- Saves from 0.3.0 still work.

### 0.3.0

- Automatic save and load of sector, bits, CPU Cycles and shop levels.
- Reset button with a second click to confirm.

### 0.2.0

- Shop in a side panel: Extra Ball and Ball Speed, with rising prices.
- Ball Damage moved to 0.6.0, because bits only have 1 health for now.

### 0.1.0

- Vite project with vanilla JavaScript and HTML5 Canvas.
- 32 x 16 grid of random bits in dark mode.
- One bouncing ball and manual click damage.
- HUD with bits left, percentage cleared, sector and CPU Cycles.
- Automatic sector progression and final "cleared" screen.
- Upgrade panel preview (locked).
