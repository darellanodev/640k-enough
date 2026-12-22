# 640K Enough

An incremental / idle game in the style of Breakout, with a retro computing theme.
You have 640 KB of conventional memory. Break every single bit of it.

## Design pillars

- **Pixel art in dark mode:** crisp square pixels, soft colors that are easy on
  the eyes, no pure white or pure black.
- **Sound made by code:** every sound is generated with the Web Audio API.
  No audio files.
- **Pulses:** the balls are called "pulses", as electric pulses in a circuit.
  They still look like balls.
- **Natural bounces:** the angle going out matches the angle coming in, as the
  player expects.

## Credits

- Font: [VT323](https://fonts.google.com/specimen/VT323), SIL Open Font License 1.1
  (see `public/licenses/VT323-OFL.txt`).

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

## How to play

- On launch, the title screen offers **CONTINUE GAME** (only when a save exists)
  or **NEW GAME**. It also shows your best record, which is kept even after a
  new game. Gameplay stays paused until you choose.
- Use the compact **?** button in the title bar to open **Help**, a quick summary
  of the objective, bits, shields, pulses, offline progress and Reboot. It pauses
  the game while open; close it with **CLOSE** or Escape. The System Intro still
  opens automatically on **NEW GAME** and the first run, and there is no replay
  button.
- A new game or Reboot starts with no pulses. Click (or tap) bits yourself until
  you can buy your first **Normal Pulse** in the Shop for 20 CPU Cycles. Each
  pulse (an electric ball) bounces on its own and breaks bits. Buying a Cell,
  Chip or Bank architecture still gives one free pulse of the new tier.
- Click (or tap) a bit to break it yourself.
- A `1` gives 3 CPU Cycles. A `0` gives 1 CPU Cycle.
- Each Cell uses one of 10 cyclic visual bit patterns on a 32 x 24 grid.
  Only the 512 active bits count; empty pattern holes have no bit and let pulses pass.
- From Cell 3, some bits are **protected**. They have a steel frame and one pip
  for each hit they can still take. They pay more: reward x their health.
  Deeper Cells have more of them, and tougher ones (up to 6 hits).
- **Shields** are steel plates over a rectangle of bits. They block pulses,
  clicks and blasts. Every hit or click knocks off the nearest **Pin**. With no
  Pins left the plate is loose, and the next hit drops it, exposing the bits.
- Use the four tabs on the right (below the game on small screens). **Shop** sells
  upgrades in three sections. **Permanent Pulses** shows Normal Pulse with its
  **+ Damage**, **+ Speed** and **+ Size** upgrades nested below, and Blast Pulse
  with its own **+ Damage**, **+ Speed** and **+ Size** upgrades nested below;
  each group of sub-upgrades appears after the first pulse of that type.
  **Temporary Pulses** shows the Piercing Pulse purchase (with **Auto-buy**) and
  its **+ Damage**, **+ Speed** and **+ Size** upgrades nested below after the
  first temporary Piercing Pulse. **Manual Click** comes last with Click Size
  and Click Bonus. The three main pulse buttons show a pulse icon. Sub-upgrades
  stay visible for the rest of the run once unlocked. Upgrade prices stretch
  across the whole run: the first minutes stay cheap
  and fast, while finishing every capped upgrade takes tens of millions of CPU
  Cycles spread over thousands of Cells. A temporary
  **Piercing Pulse** lasts until the current Cell is cleared: buy up to three per
  Cell, or turn on **Auto-buy** to buy one when each new Cell starts. Blast still
  breaks a 3 x 3 area.
- **Arch.** shows the four architecture tiers in order: **Bit Architecture**
  (the classic 32 x 24 board of 512 bits), **Cell Architecture** (a 4 x 4 Chip
  of 16 Cells), **Chip Architecture** (an 8 x 8 Chip of 64 Chips) and **Bank
  Architecture** (a 5 x 2 Bank of 10 Banks). Each card shows its state
  (Completed, Active, Ready or Locked), requirements and cost. Buying the Ready
  tier switches the board and pulses to that tier, removes all previous pulses,
  resets the new tier's pulse stats and gives one free pulse. Higher tiers have
  their own shop group after the first pulse and their own pulse icons. The Bank
  tier starts with already completed Banks from the current run.
- **Awards** shows 19 goals in four groups. Each one pays CPU Cycles once
  when completed and shows a short notice on screen.
- **System** unlocks **Reboot** after you clear Bank 00 (64 KB). Rebooting starts a
  fresh run from Cell 1 and earns BIOS Chips for the memory cleared this run:
  the square root of the cleared KB (8 chips at 64 KB, 25 at 640 KB). Each chip
  adds a permanent +4% CPU Cycles bonus, including click bonuses and offline
  progress (achievement rewards stay fixed). Reboot keeps your BIOS Chips, cycle
  bonus, reboot count, achievements, best record, closed tips and settings, but
  resets the Cell, CPU Cycles, shop upgrades, click bonuses and Piercing, and
  removes temporary and Blast pulses. A confirmation dialog pauses the game and
  lists what resets and what you keep before you confirm.
- Clear Cell 10,240 to finish the System and open the **victory** modal: a short
  closing dialogue with the pixel portrait and a summary of Cells cleared
  (10,240 / 10,240), BIOS Chips including pending ones, Reboots and lifetime CPU
  Cycles. **REBOOT SYSTEM** reboots right away (25 BIOS Chips at 640 KB) without
  a confirmation dialog. **TITLE SCREEN** saves the completed run and returns to
  the menu, where **CONTINUE GAME** reopens the victory modal and **NEW GAME**
  starts over from scratch (only the best record remains). If offline progress
  reaches 640 KB, collect the offline summary first; victory opens right after.
- Click the **Location** card in the HUD to open the **640K RAM Map**. It starts
  with the whole System, and you can zoom into Banks, Chips and Cells. Right-click
  or use the breadcrumbs to zoom out. Gameplay pauses while the map is open; click
  the active Cell to go back to play.
- Protected bits slow down special pulses: a Blast Pulse only explodes when
  the first bit breaks, and a Piercing Pulse hits each bit once per pass.
  Clicks always do 1 damage.
- Clear all 512 active bits to move to the next Cell.
- The game is saved in your browser (`localStorage`) every 5 seconds, after each
  purchase and when you leave the page, with the last moment the page was
  visible. Pulses restart from the bottom.
- Sounds start after your first click or key press (a browser rule). Use the
  **Sound** button at the top to turn them off; the choice is remembered.
- Use the **EN | ES** selector next to the Sound button (also inside the title
  screen) to switch between English and Spanish. The whole interface changes
  instantly without reloading or losing progress, and the choice is remembered.
- **Reset game** erases the save. Click it twice to confirm.
- After at least 1 minute away, **CONTINUE GAME** estimates the progress made
  while the page was closed, up to 8 hours at 65% efficiency, and shows a summary
  to collect. Only permanent pulses of the active architecture tier count.

## Setup

You need [Node.js](https://nodejs.org/) 20.19 or newer (22.12 or newer on Node 22).

```bash
npm install
npm run dev        # development server, open the URL shown in the terminal
npm run typecheck  # check the types (TypeScript, strict mode)
npm test           # unit tests
npm run build      # typecheck, then production build in dist/
npm run preview    # serve the production build
```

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

## Roadmap

| Version | Content |
| --- | --- |
| **0.1.0** (done) | Playable base: 512-bit grid, one ball, click damage, counters, Cell progression |
| **0.2.0** (done) | Shop: buy extra balls and ball speed |
| **0.3.0** (done) | Save and load with `localStorage`, reset button |
| **0.4.0** (done) | Click upgrades and visual feedback (particles, floating numbers) |
| **0.5.0** (done) | Pixel art look: pixel font, pixel blocks and pulses, soft dark palette |
| **0.6.0** (done) | Sound generated by code (Web Audio API) and mute button |
| **0.7.0** (done) | Special pulses: piercing and blast |
| **0.8.0** (done) | Protected bits (more health), pulse damage upgrade and balance pass |
| **0.9.0** (done) | Achievements and sidebar tabs (Shop / Achievements) |
| **0.10.0** (done) | Shields: steel plates held by Pins |
| **0.11.0** (done) | 640K RAM Map: System, Banks, Chips and Cells views |
| **0.12.0** (done) | Bit patterns: 32x24 visual grid with 512 active bits |
| **0.13.0** (done) | TypeScript migration: strict types for the whole project and tests |
| **0.14.0** (done) | Intro screen with animated pixel portrait, typewriter dialogue and voice blips |
| **0.14.1** (done) | Center the intro modal on screen |
| **0.15.0** (done) | Title screen: CONTINUE / NEW GAME, best record and credits |
| **0.15.1** (done) | Center the RAM Map modal on screen |
| **0.16.0** (done) | Contextual TIP cards replace the static hint: four progressive tips with a queue |
| **0.17.0** (done) | Bilingual UI (English/Spanish): typed translations, language selector and instant switching |
| **0.17.1** (done) | Pulse Damage keeps piercing while power remains; the reserve refills on every bounce |
| **0.18.0** (done) | Per-pulse-type upgrades: independent Damage, Speed and Size for Normal, Blast and Piercing pulses |
| **0.19.0** (done) | Temporary Piercing Pulse per Cell, refund of the old unlock and Auto-buy |
| **0.19.1** (done) | Fix Temporaries Auto-buy toggle not updating or persisting |
| **0.20.0** (done) | Progressive shop unlocking: Blast and Piercing groups appear with their first pulse |
| **0.21.0** (done) | Economy rebalance: capped upgrades span the whole run, Extra Pulse reachable at level 49 |
| **0.22.0** (done) | Offline progress: estimated bits, Cells and CPU Cycles after a break |
| **0.23.0** (done) | Prestige system: "Reboot" for BIOS Chips and a permanent cycle bonus |
| **0.23.1** (done) | Debug tools for testing late-game paths, gated by `DEBUG_MODE` |
| **0.24.0** (done) | Help modal, persistent DEBUG MODE banner and always-visible prestige stats |
| **0.24.1** (done) | Remove redundant panel headers in the sidebar |
| **0.25.0** (done) | Nested Shop structure by pulse type: permanent, temporary and manual sections with pulse icons |
| **0.25.1** (done) | Unified Shop section title style (Temporary Pulses matches Permanent Pulses) |
| **0.25.2** (done) | Unify terminology: Cell/Cells replaces sector/sectors in UI and docs |
| **0.25.3** (done) | Calibrate offline progress and prevent double counting |
| **0.26.0** (done) | Game ending and victory sequence at 640 KB: fanfare, victory modal, direct Reboot and title return |
| **0.27.0** (done) | Chip cleared toast, pixel confetti burst and short chime for each 1 KB milestone during active play |
| **0.27.1** (done) | Keep the Chip toast visible 10 seconds longer and make its pixel confetti burst larger and clearly visible |
| **0.27.2** (done) | Larger, slower pixel confetti around the Chip toast card and a 13.5 second toast |
| **0.28.0** (done) | Full architecture tiers: Bit, Cell, Chip and Bank boards, tier pulses and shop groups, Architecture tab, format 14 saves and tier-aware offline and Reboot |
| **0.28.1** (done) | Debug Tools Complete Chip and Complete Bank buttons below Complete Cell |
| **0.28.2** (done) | Fixed bank tier board rendering (missing 'B' glyph in PixelArt GLYPHS crashed TierBlock.draw, causing black canvas in bank tier). Fixed architecture description typos in EN/ES. Added integration test for Bank tier activation mid-game. |
| **0.28.3** (done) | Rebalanced Cell, Chip and Bank architecture tiers and Bank upgrade base prices (`src/config.ts`, `src/i18n.ts`), and fixed `TierGrid` to assign remaining `stats.health` to partially cleared units. |
| **0.28.4** (done) | Rebalanced Cell, Chip and Bank pacing and tier upgrade prices for the deterministic balance targets, and updated the balance analysis. |
| **0.28.5** (done) | Zero-pulse start with a 20-Cycle first Normal Pulse and shorter nested shop labels. |
| **0.29.0** (done) | Achievement card layout and reward copy, Architecture block in the Help modal, and single-cost architecture unlocks (Cell, Chip and Bank use cleared units plus `unlockCost`) |
| **0.30.0** (done) | Segmented health bars and quarter rewards for Chip and Bank units, architecture-scaled manual clicks, and Size upgrade damage bonus |
| **0.31.0** (done) | Rebalanced Chip and Bank pulse density and late-tier damage, synchronized balance simulation combat, and updated human pacing analysis |
| **0.32.0** (done) | Bank cleared top-center banner and four-note arpeggio for every completed Bank (B00-B08), with localized copy and no Bank confetti |
| **0.33.0** (done) | Mobile and accessibility polish: primary-touch canvas input, 900px/600px responsive layers, viewport-safe dialogs, dialog semantics and labels, focus ring and contrast audit |
| **0.34.0** (done) | Dynamic top HUD progress for active architecture tiers, with live tier-grid damage and localized System RAM/Cleared Banks cards |
| **0.35.0** (done) | Dynamic Bit-tier pulse caps with a retro capacity-expanded toast, and Bank finale rebalance (`pulse.damage` 5,000, `damagePerLevel` 9,000) |
| **0.35.1** (done) | Subtle inner outline on destroyed Bit cells in the Bit grid |
| **0.36.0** (done) | Installable PWA with standalone display and offline startup through a generated precache |
| **0.36.1** (done) | GitHub Pages PWA paths use the deployed application base for manifest, icons and Service Worker |
| **0.37.0** (done) | ASCII pixel-art patterns and breathable margins for Cell, Chip and Bank tier boards |
| **0.38.0** (done) | Reliable PWA save lifecycle, deployment-safe author logo and compact localized sound control |
| **0.38.1** (done) | Strict pulse-scale restoration for saved higher architecture runs |
| 1.0.0 | Final balance, accessibility, mobile polish and public release |

## Changelog

### 0.38.1

- Restored higher architecture runs now rebuild pulses exclusively for the active
  Cell, Chip or Bank scale, preventing mixed pulses after CONTINUE GAME or offline restore.

### 0.38.0

- PWA runs now save periodically and synchronously when the page hides or closes,
  keeping the CONTINUE GAME option reliable on mobile.
- The Darellanodev author logo uses Vite asset resolution and is included in PWA
  precaching for GitHub Pages subpath deployments.
- The header sound control is now a compact pixel-art speaker icon with active
  and muted states and localized accessible labels.

### 0.37.0

- Integrated deterministic ASCII pixel-art silhouettes into Cell, Chip and Bank tier boards.
- Tier boards now use sparse pattern layouts with the catalog's real dimensions and centered breathable margins.
- Added catalog validation and focused tests for uniform rows and exact active-position counts.

### 0.36.1

- Fixed PWA entry, manifest, icon and Service Worker paths for GitHub Pages repository subpaths.
- Normalized HTML source entry URLs and verified generated PWA build output contains no origin-root PWA URLs.
- Verified required 192 px and 512 px `any` and `maskable` PNG icons in source and build output.

### 0.36.0

- Added installable PWA metadata for Android, iOS and desktop browsers.
- Added crisp pixel-art PWA icons and offline precaching for the application shell and local assets.
- Added clean Service Worker updates for new builds without changing `localStorage` game saves.

### 0.35.1

- Destroyed Bit cells now keep a subtle inner outline, so cleared slots stay
  visible in the Bit grid instead of vanishing into the background.
- The outline is drawn in the existing grid cache with the border color at low
  opacity and applies to destroyed protected bits too. Pattern holes stay empty.
- No gameplay, balance, save or tier-board changes.

### 0.35.0

- In the Bit tier, Extra Pulse capacity now grows from cleared Cells up to 49
  (one per two Cells), Blast Pulse up to 5 (one per four Cells), and temporary
  Piercing up to 3 (one per four Cells, still reset each Cell). Blocked shop
  rows disable their button and show the cap and next expansion Cell. Old saves
  keep their levels and pulses until the cap catches up.
- Completing a Bit Cell that raises a cap shows a reusable retro capacity toast
  in English and Spanish. Notices queue in order (normal before special), use
  the safe space below the Chip toast, stay silent, and respect reduced motion.
- Rebalanced Bank Pulse damage to 5,000 base and 9,000 per level, with prices,
  Cell, Chip and Bit upgrades unchanged. Updated the simulator and balance
  analysis.
- Updated shop copy and tests for the dynamic caps and finale balance.

### 0.34.0

- The two leading HUD progress cards now follow the active architecture. Bit keeps Current Chip and Current Bank, Cell uses live tier-grid health, Chip uses Current Bank and System RAM, and Bank uses System RAM and Cleared Banks.
- Live tier damage is weighted by unit span and includes partial visible-unit damage in global RAM progress. RAM Cleared remains unchanged.
- Added English and Spanish labels for System RAM and Cleared Banks.

### 0.33.0

- Canvas touch input now accepts only a primary left-button pointer tap;
  secondary touches are ignored. Only primary mouse movement updates hover,
  `pointerup`, `pointercancel` and `pointerleave` clear it, and the canvas
  context menu is prevented. The canvas also disables text selection and shows
  no tap highlight.
- The layout now collapses to one column at `900px` or less, with the location
  HUD card spanning the full row. A new `600px` compact layer reduces outer
  padding, wraps title, modal and stat rows, and gives tabs, shop buttons and
  dialog actions at least `40px` touch targets.
- Every dialog and the RAM map panel is capped to `calc(100vw - 16px)` and
  `92dvh` with vertical scrolling, so modals never overflow the viewport.
- Every native dialog now exposes `role="dialog"`, `aria-modal="true"` and an
  `aria-labelledby` title (the RAM map title has an id). Controls expose
  bilingual accessible labels for sound state, map/help/intro/offline actions,
  reboot cancel/confirm and victory actions; the sound label stays in sync with
  mute state and language changes.
- Keyboard focus uses a consistent `2px solid var(--star)` ring with `2px`
  offset on buttons, links and inputs, while preserving component highlights.
  Existing Escape behavior is unchanged, including blocking Escape on title,
  offline, victory and first-run intro dialogs.
- Added automated coverage for canvas pointer restrictions, dialog semantics
  and labels, bilingual accessible labels and Escape behavior. Documented the
  breakpoints, modal constraints, touch contract and contrast audit in
  `DESIGN.md`.

### 0.32.0

- Every completed Bank (B00-B08) now shows a top-center pixel-art banner
  reading `BANK XX CLEARED // 64 KB` (`BANCO XX COMPLETADO // 64 KB`) and plays
  a four-note ascending `bankCleared` arpeggio. The banner is reused and
  restarts its timer on rapid completions, moves below the Chip toast on narrow
  frames, refreshes on language change and respects reduced motion.
- Bank B09 stays silent for the victory sequence, Bank completion launches no
  extra confetti, and offline progress, save loading and debug shortcuts stay
  silent. The existing Chip toast, sound and confetti are unchanged.

### 0.31.0

- Rebalanced Chip and Bank extra pulse prices so normal human play reaches
  5-8 and 4-7 total pulses respectively.
- Compensated Chip and Bank base damage to keep the realistic human run near
  the 60-85 minute target.
- Updated the deterministic balance simulator for v0.30.0 tier size damage,
  tier-scaled manual clicks and segmented quarter rewards.

### 0.30.0

- Chip and Bank units now show four health segments. Emptying a segment pays
  its share of the unit reward right away with a floating number, a short flash
  and a light sound. Cell health stays continuous.
- One hit that empties several segments pays them together with a single
  floating number, flash and sound. The last segment keeps the full destruction
  sound and explosion. Save loading and scale changes derive paid segments from
  remaining health, so rewards are never paid twice.
- Manual click damage now scales with the active architecture tier and includes
  the click bonus: `(CLICK_DAMAGE + clickBonus) × tier pulse damage × 0.1`.
  Click bonus descriptions now say "per unit clicked".
- `+ Size` now adds 15% damage per level for bits and every architecture tier,
  and all Size upgrade descriptions in English and Spanish mention the bonus.
- Added tests for segmented payouts, combined rewards, save/restore safety, Cell
  behavior, click scaling and Size damage bonus.

### 0.29.0

- Fixed achievement cards so name, state, description and reward render as
  separate blocks with clear hierarchy. Rewards now show `+5,000 Cycles`
  (`+5.000 Ciclos` in Spanish).
- Added an Architecture block to the How to Play modal explaining that moving
  up from Bit to Cell, Chip and Bank breaks much larger blocks and pays far
  more CPU Cycles.
- Unified architecture unlocks: Cell, Chip and Bank now require only their
  cleared-unit requirement and a single `unlockCost` (`15,000`, `700,000` and
  `4,000,000` Cycles). Locked cards no longer show a second Cycles threshold.

### 0.28.5

- New games and Reboots start with no active pulses in the Bit tier. Click bits
  until you can buy your first Normal Pulse, now priced at 20 CPU Cycles.
- Cell, Chip and Bank architecture upgrades still grant one free pulse of the
  new tier.
- Renamed Extra Pulse to Normal Pulse (Pulso normal in Spanish) and shortened
  nested pulse upgrades to `+ Damage` / `+ Speed` / `+ Size` (`+ Daño` /
  `+ Velocidad` / `+ Tamaño`). Descriptions, upgrade keys and save format 14
  stay unchanged; old Bit saves with no extra pulses load with no pulses.
- Updated the economy and pulse tests, plus the How to Play text.

### 0.28.1

- Added **Complete Chip** and **Complete Bank** to Debug Tools, directly below
  **Complete Cell**, with English and Spanish labels.
- Each button jumps past the current Chip (16 Cells) or Bank (1,024 Cells) in
  any architecture tier, refreshes the active board and triggers the normal
  achievements, unlocks and victory check.

### 0.28.3

- Rebalanced Cell, Chip and Bank architecture tiers (`CELL_ARCHITECTURE`,
  `CHIP_ARCHITECTURE`, `BANK_ARCHITECTURE`) and Bank pulse upgrade base prices
  in `src/config.ts`, along with the matching EN/ES damage upgrade descriptions
  in `src/i18n.ts`.
- Fixed `TierGrid.generate` to assign `stats.health` instead of `stats.maxHealth`
  when creating partially cleared units.
- Added unit tests for the rebalanced tier constants, Bank base prices and
  partial unit health in `TierGrid`.

### 0.28.4

- Rebalanced `CELL_ARCHITECTURE`, `CHIP_ARCHITECTURE`,
  `BANK_ARCHITECTURE`, and tier pulse upgrade base prices in `src/config.ts`
  for the accepted relaxed pacing targets.
- Updated the deterministic balance audit in `docs/balance-analysis.md`.

### 0.28.2

- Fixed bank tier board rendering: missing 'B' glyph in PixelArt GLYPHS crashed
  TierBlock.draw inside redrawCache, causing the play canvas to go completely
  black/empty when architectureTier === 'bank' (B00-B09 units not drawn).
- Fixed architecture description typos in EN/ES: Chip Architecture changed
  "Un Chip de 8 x 8 con 64 Chips" → "Un Banco de 8 x 8 con 64 Chips"; Bank
  Architecture changed "Un Banco de 5 x 2 con 10 Bancos" → "Un Sistema de 5 x 2
  con 10 Bancos". English equivalents also updated ("An 8 × 8 Bank of 64
  Chips", "A 5 × 2 System with 10 Banks").
- Added integration test verifying 7 alive Banks in the 5x2 grid and at least
  1 active Bank Pulse when activating the Bank tier mid-game with 3 completed
  Banks.

### 0.28.0

- Added full architecture tiers: **Bit Architecture**, **Cell Architecture**
  (4 x 4 Cells), **Chip Architecture** (8 x 8 Chips) and **Bank Architecture**
  (5 x 2 Banks), with a new **Architecture** tab that shows each tier card as
  Completed, Active, Ready or Locked with requirements and cost.
- Tier upgrades are bought from the Ready card. Buying one removes all previous
  pulses, resets the new tier's pulse stats, regenerates the board at the current
  sector and grants one free pulse.
- Added Chip Pulse and Bank Pulse shop groups with Extra, Damage, Speed and Size
  upgrades, new pulse shapes, colors and icons, and gating by active tier.
- Chip boards can generate shields from the shield config; Bank boards have no
  shields. The Bank tier starts with completed Banks from the current run and
  keeps the current Bank alive.
- Victory at 640 KB remains reachable from any tier. Reboot returns to the Bit
  tier and resets all tier pulse upgrades; offline progress and Debug Tools are
  tier-aware.
- Save format 14 stores the active tier and generalized tier board while still
  loading formats 1-13 (format 13 Cell boards map to the Cell tier).
- Added English and Spanish copy for the Architecture tab, tier pulse groups and
  debug actions.

### 0.27.2

- Chip confetti pieces are now 16 px squares (double the previous 8 px) and 48 appear per burst from a fixed pool of 96, using six palette colors.
- The pieces drift much more slowly (speed 60-150, gravity 55) and last 3.2 seconds instead of 1.5, so they are easy to see.
- Confetti now starts along the bottom and right edges of the visible Chip toast card instead of a single point, so the burst emerges from around the card. The toast stays visible for 13.5 seconds. No balance, rewards, sound or save format changes.

### 0.27.1

- The Chip cleared toast now stays visible for 13.5 seconds instead of 3.5 seconds, 10 seconds longer, and still restarts its timer when a new Chip updates the same card.
- The pixel confetti burst is now clearly visible: 32 larger 8 px squares with a 1.5 s life, launched just below the toast card instead of under it, from a larger fixed pool of 48 pieces.
- No changes to game balance, rewards, sound or save format 12.

### 0.27.0

- Every completed Chip (16 Cells, 1 KB) during active play now shows a non-blocking top-left toast card with the Bank and Chip number, Bank progress bar and percentage, 8,192 bits, and the next destination.
- A new Chip completed while the card is visible updates the same card and restarts its 3.5-second timer instead of stacking toasts. The text refreshes when the language changes.
- Each Chip completion plays one short synthesized `chipCleared` chime, respecting mute, gaps and voice limits, plus one fixed-pool burst of 24 square pixel confetti pieces from the palette.
- Strict exclusions: the final Chip at Cell 10,240 only triggers victory, and offline progress, load and debug shortcuts never show Chip toasts, play the chime or launch confetti. No pausing, pulse reset or balance changes; save format stays 12.
- All texts are translated in English and Spanish.

### 0.26.0

- Game ending at 640 KB: breaking the final bit of Cell 10,240 stops the pulses,
  checks achievements (including **Enough For Anybody**), updates the best
  record and plays a synthesized **victory fanfare** (respecting mute).
- New victory modal with a retro header, the animated 16x16 portrait and typed
  closing dialogue with voice blips, plus a summary of Cells cleared
  (10,240 / 10,240), BIOS Chips including pending chips from the run (for
  example `35 (+25)`), Reboots and lifetime CPU Cycles earned.
- **REBOOT SYSTEM** performs the Reboot directly without the confirmation dialog,
  awards the pending chips (25 at 640 KB) and starts Cell 1 with the new
  multiplier. **TITLE SCREEN** saves the completed run and returns to the title;
  **CONTINUE GAME** on a finished save reopens the victory modal, while **NEW
  GAME** is still a total restart that keeps only the best record.
- Offline progress that reaches 640 KB shows the offline summary first; pressing
  **COLLECT** then finishes the run and opens the victory modal. Debug Tools has
  a new **Complete 640 KB** button while `DEBUG_MODE` is on. Save format stays 12
  and there are no balance changes. All new text is in English and Spanish.

### 0.25.3

- Offline progress now matches active play: a base Normal pulse hits about
  0.80 times per second. At 0.65 efficiency, 60 s gives about 31 bits (62
  Cycles) and 600 s gives about 312 bits, less than one complete Cell.
- Offline progress can no longer be counted twice: saving happens as soon as
  offline progress is applied, when the player presses COLLECT, and when the
  page unloads while the summary is still pending. Reloading does not grant
  the same time again. Save format stays 12.

### 0.25.2

- Terminology unified: every player-visible text now says **Cell/Cells**
  (EN) and **celda/celdas** (ES) instead of the old sector/sector wording,
  matching the memory hierarchy Bit > Cell > Chip > Bank > System shown in
  the HUD. This covers the canvas aria-label, the Help objective, the
  furthest Cell title, the offline Cells cleared label, the prestige
  "Back to Cell 1" label, the debug +64 KB button, the tips and the shop
  text in both languages, plus the `index.html` fallbacks and this document
  (`README.md` and `DESIGN.md`). Internal identifiers and saved games are
  unchanged: save format stays 12 and no internal `sector` key was renamed.

### 0.25.1

- The **Temporary Pulses** heading now uses the same style as **Permanent Pulses**
  and **Manual Click**. The separator line above that section was removed.

### 0.25.0

- The Shop is reorganized into three sections in order: **Permanent Pulses**
  (Extra Pulse with Normal Damage, Speed and Size nested below, then Blast Pulse
  with Blast Damage, Speed and Size nested below), **Temporary Pulses** (Piercing
  Pulse with Auto-buy and Piercing sub-upgrades nested below), and **Manual
  Click** (Click Size and Click Bonus) last. Sub-upgrades appear right under
  their pulse after the first purchase of that type, with a small indent and
  guide line.
- The three main pulse buttons (Extra Pulse, Blast Pulse and the temporary
  Piercing Pulse) now show a pixel-art pulse icon before their name. Prices,
  growth, combat and the save format (still format 12) are unchanged. Old saves
  with sub-upgrade levels but no pulse purchase keep those sub-upgrades visible.

### 0.24.1

- Removed redundant panel headers (**Shop**, **Awards** and **System**) that appeared when switching tabs, as the tab buttons already indicate the active panel.

### 0.24.0

- The INTRO button in the title bar is replaced by a compact **?** button that
  opens a new **Help** modal. It summarizes the objective (640 KB across 10,240
  Cells), bits and protected bits, shields and Pins, Normal/Blast/Piercing
  pulses and manual clicks, offline progress and Reboot, and points to the
  Location card and the achievement list.
- Help pauses the game while open and resumes only if the game was running.
  **CLOSE** or Escape closes it. The System Intro still opens automatically on
  the first run and on **NEW GAME**, and the old manual replay is removed.
- The System tab now always shows BIOS Chips, Reboots and the Cycle Bonus, even
  before Bank 00 (64 KB). The locked block keeps the progress bar and the
  disabled Reboot button next to those rows. The Spanish Reboot label is now
  **REBOOT DEL SISTEMA**.
- With `DEBUG_MODE` on in `src/config.ts`, a persistent yellow **DEBUG MODE**
  banner stays at the top of the screen, above open dialogs, so a test build is
  easy to spot. With the flag off, the banner is not created in the DOM.
- All new text is in English and Spanish, follows the active language at once,
  and the save format stays 12. No balance changes.

### 0.23.1

- Debug tools for testing: a small **Debug Tools** section at the end of the
  System tab with five buttons (+100K CPU Cycles, Clear Cell, +64 KB,
  Simulate 10m Offline and +10 BIOS Chips). It speeds up checks of late-game
  paths such as the Prestige unlock and offline progress.
- The section only exists while `DEBUG_MODE` is on in `src/config.ts` (on in
  this repo). With the flag off it is not created in the DOM and the debug
  actions do nothing. Set `DEBUG_MODE` to false before any public release.
- This is internal testing tooling: the save format stays 12 and normal play
  is unchanged. No balance changes.

### 0.23.0

- Prestige system: the new **System** tab (the sidebar now has three tabs: Shop,
  Awards and System) unlocks **Reboot** after Bank 00 (64 KB) is cleared.
- Rebooting earns BIOS Chips equal to the square root of the KB cleared this run
  (8 at 64 KB, 25 at 640 KB) and restarts the run from Cell 1 with the base
  pulse. Each chip adds a permanent +4% CPU Cycles bonus to bit rewards (click
  bonuses included) and to offline progress; integer-safe carry keeps the
  balance whole, and achievement rewards stay fixed.
- Reboot keeps BIOS Chips, the reboot count, achievements and counters, the best
  record, closed tips, the intro flag, language and sound setting. It resets
  Cell, CPU Cycles, shop levels, click bonuses, Piercing and Auto-buy, and
  discards temporary and Blast pulses.
- A native confirmation dialog lists what resets and what you keep, shows the
  chips earned now and the new total and bonus, and pauses the game while open.
  Cancel or Escape closes it with no changes; Reboot resumes play at once.
- Save format is now 12 and stores `prestigePoints` and `rebootCount`. Saves
  from formats 1 to 11 still load with 0 chips and 0 reboots, and an invalid
  format 12 save is rejected. NEW GAME also clears the prestige data.

### 0.22.1

- Fixed offline progress not appearing after a reload: leaving the page no longer
  overwrites `lastSeenAt` right before unload, so the time away is kept.
- Returning to a visible tab now shows the offline summary automatically, with no
  reload. The timestamp is marked when the tab hides, so the measured time is the
  real time away.
- Added tests for the save, return and summary flow, including the blocking modal.

### 0.22.0

- Offline progress: after at least 1 minute away, **CONTINUE GAME** estimates the
  bits and Cells cleared while the page was closed, adds the CPU Cycles earned
  and shows a blocking summary modal. Collect it to start playing.
- The estimate uses only permanent Normal and Blast pulses, their current speed,
  damage and size, plus the Cell health rules. Temporary and Piercing pulses,
  clicks and shield gameplay do not count.
- Time is capped at 8 hours and pays 65% efficiency. A full 640 KB run stops at
  the last Cell. All values live in the `OFFLINE` block of `config.ts`.
- Achievements from offline progress stay silent until the player collects the
  summary, then unlock with their usual toasts and rewards.
- The save format is now 11 and stores `lastSeenAt`, refreshed only while the
  page is visible. Saves from formats 1 to 10 still load and simply get no
  offline time until their next save.

### 0.21.0

- Rebalanced Shop prices so capped upgrades last across the whole run: buying
  every finite-cap upgrade to its maximum now costs about 14M CPU Cycles,
  staggered from General to Normal to Blast to Piercing.
- The opening stays agile: Extra Pulse, Click Size, Click Bonus, Normal Speed
  and Normal Damage still start at the same low first prices, and the starting
  achievements fund the first levels.
- Extra Pulse keeps level 49 for the Overclocked achievement, but its growth is
  now 1.22, so the full curve costs about 3.9M Cycles instead of an unreachable
  8.4e11.
- Speed upgrades now cap at level 15 and Click Bonus at level 20. Size upgrades
  stay capped at level 6, and Piercing Damage stays capped at level 5 with a
  higher first price (1200) as a mid-to-late goal. Normal and Blast Damage stay
  unlimited.
- The temporary Piercing Pulse now costs 1000 CPU Cycles (growth 1.35, up to
  three per Cell), so it stays a real decision in mid and late Cells.
- No save format change: saves from formats 1 to 10 still load, with saved
  levels clamped to the new caps when needed.

### 0.20.0

- The Shop now shows the **Blast** group only after the first Blast Pulse and the
  **Piercing** group only after the first temporary Piercing Pulse. The Piercing
  group stays visible after the Cell is cleared, for the rest of the run.
- Locked groups cannot be bought, even by code, and their headings stay hidden.
- The save format is now 10 and stores the Piercing unlock. Older saves stay
  compatible; a save with Piercing levels or Auto-buy on loads with Piercing
  already unlocked.
- Full Spec still needs one level in every permanent upgrade.

### 0.19.1

- Fix the Temporaries Auto-buy toggle so it updates, stays checked after shop
  refresh, and saves with the game.

### 0.19.0

- The Piercing Pulse is now a temporary upgrade. It costs 400 CPU Cycles, each
  buy in the same Cell costs 35% more, and it lasts until the Cell is cleared.
  Buy up to three per Cell; the counter resets on every new Cell.
- New **Temporaries** section in the Shop with the temporary Piercing Pulse
  control and an **Auto-buy** toggle. When enabled, one pulse is bought at the
  start of each new Cell if it is affordable, and the choice is saved.
- Piercing Damage is capped at level 5, matching the strongest protected bits.
- The old permanent Piercing Pulse unlock was removed. Save format 9 refunds its
  cost and any Piercing Damage above level 5, and stores the Auto-buy choice.
  Older saves (1-8) still load.

### 0.18.0

- Replaced global Pulse Speed and Pulse Damage with independent per-pulse-type
  upgrades for **Normal**, **Blast** and **Piercing** pulses: Damage, Speed and
  Size (9 upgrades total), each with its own level and price.
- Added Pulse Size as a new physical upgrade (larger radius and hit area) with a
  conservative max radius. Blast Size only changes the pulse body; the blast area
  stays 3 x 3.
- The Shop groups upgrades by General / Normal / Blast / Piercing using the
  existing UI style, with full English and Spanish text.
- Save format 8 migrates old global Speed/Damage levels to all three pulse types
  (clamped to each max level) and sets new Size upgrades to 0. Older saves (1-7)
  still load.

### 0.17.1

- Pulses carry their full damage as a power reserve and keep piercing bits while
  power remains. After every bounce the reserve is restored, so extra damage is
  always useful.
- Pulse Damage has no level cap now, and protected bits take partial damage when
  the pulse is not strong enough to break them.
- Piercing keeps its full pass-through, and Blast still detonates when it breaks
  a bit.

### 0.17.0

- Added a typed translation module (`src/i18n.ts`) with English as the base
  catalog and Spanish enforced key by key, so a missing translation is a type
  error.
- The whole interface is now bilingual: header, HUD, shop, achievements, RAM
  map, tips, toasts, intro, title screen and buttons. Language is picked from the
  browser on first launch and remembered afterwards.
- New compact **EN | ES** selector next to the Sound button, mirrored inside the
  title screen, changes the language instantly without reloading or losing
  progress.
- Numbers follow the active language (`10,240` in English, `10.240` in Spanish).
- The best record now stores the location as numbers and is formatted in the
  active language; old string records still work.
- `config.ts` keeps only data and balance values; all display text moved to the
  translation catalog. Save format stays 7.

### 0.16.0

- The static help text under the board is replaced by small contextual **TIP**
  cards. They appear at the bottom-left of the play area, and you close each one
  with its **Close** button.
- Four progressive tips teach the game as it happens: clicking bits, steel
  Shields, steel-framed protected Bits and opening the 640K RAM Map after the first
  Cell. Only one card shows at a time; the rest wait in a queue and never repeat.
- Closed tips are saved, so they do not show again. A full Reset clears them.
- Save format 7 adds the closed tip IDs; older saves still load.

### 0.15.1

- The RAM Map dialog is now centered both horizontally and vertically on screen.
  The global margin reset had removed the native dialog auto-centering. Panel
  size, backdrop and styles stay unchanged.

### 0.15.0

- New title screen on every launch, with the game paused behind it.
- **CONTINUE GAME** appears (and is highlighted) only when a valid save exists and
  resumes that run directly, without the System Intro. **NEW GAME** always starts a
  fresh run through the System Intro; when a save exists it asks for a second click
  before erasing it.
- New persistent **BEST RECORD**: the best RAM cleared and the furthest location are
  stored under their own `localStorage` key, so they survive New game and Reset. The
  record updates automatically whenever you beat it.
- Footer credits: a 64x64 creator logo (shown with a clean fallback if the file is
  missing), "Created by Darellanodev" and a "★ Star on GitHub" link that opens in a
  new tab.
- No save format change: the run save is still format 6, and the record is separate.

### 0.14.1

- The intro dialog now fills the viewport as a transparent grid and centers the
  panel on screen. The panel size, portrait, `START SYSTEM` button and DESIGN
  styles stay unchanged.

### 0.14.0

- New intro screen before the first game, with an animated 16x16 pixel portrait
  from `src/data/intro_avatar.json`, a typewriter dialogue and a `START SYSTEM` button.
- Eyes and mouth animate independently: the mouth moves while the text is typing,
  and the eyes blink at random. Reduced motion disables blinking.
- Clicking the intro completes the text at once. A compact `INTRO` button in the
  title bar opens it again and pauses the game until it closes.
- Retro voice blips play for visible non-space characters. They respect mute and
  stay silent while the browser has not allowed audio yet.
- Save format 6 adds `introSeen`, so the intro opens only once. Saves from formats
  1-5 still work; older saves show the intro once.

### 0.13.0

- The whole project is now TypeScript in `strict` mode: `src/` and `tests/` are `.ts`,
  with a new `tsconfig.json`. Imports still use the `.js` extension (Vite resolves it).
- New `npm run typecheck`. `npm run build` runs it first, and the GitHub workflow has a
  new Typecheck step before the tests.
- New `src/types.ts` (shared types) and `src/env.d.ts` (`__APP_VERSION__`, `window.game`).
  `vite.config.js` became `vite.config.ts`. TypeScript is the new development dependency.
- Data from `localStorage` is now `unknown` until `Save.ts` checks it. The checks are the
  same as before.
- Fixed, found by the type checker:
  - The Achievements tab showed every goal as locked and had no group titles. The UI read
    `unlocked` and `label`, but the data has `completed` and `name`.
  - `COLORS.border` (canvas frame) and `COLORS.mapHole` (empty holes in the Cell map) did
    not exist, so both were drawn in the browser's default black. They now use `#2B3544`
    and `#0D1117`.
- Removed `src/Ball.js`: it was not used and imported a `BALL` setting that no longer exists.
- Files now use LF line endings and no BOM.
- The Shield coverage tests no longer depend on the shape of the first pattern: they build a grid with a bit in every cell.
- Roadmap: Offline progress moved to 0.14.0, and Prestige to 0.15.0.
- No save format change (still format 5). Saves from older versions still work.

### 0.12.0

- Bit patterns: each Cell now uses one of 10 cyclic visual patterns on a 32 x 24 grid.
- Only the 512 active bits (`#`) are playable and counted. Empty pattern holes (`.`) are not bits and let pulses pass.
- Shields are placed only on valid active-bit rectangles; a Cell can have no shield when no valid area exists.
- The 640K RAM Map renders the 32 x 24 Cell view and distinguishes holes from destroyed active bits.
- Save format 5 stores active-bit order for patterned Cells. Formats 1-4 load and migrate safely by keeping Cell/cycles/levels/achievements and regenerating the current Cell.

### 0.11.0

- New **640K RAM Map**, opened from the HUD Location card.
- Four zoom levels: System (128 x 80 Cells), Banks, Chips and the 16 Cells of a
  Chip. Left-click zooms in; right-click, breadcrumbs, Close or Escape zoom out.
- The map shows real progress: completed Cells, the active Cell and empty Cells,
  with a blinking `YOU ARE HERE` marker at every level.
- Gameplay pauses while the map is open. Clicking the active Cell returns to play;
  completed and future Cells are informational only.
- No save format change. The map is built from the current Cell bits.

### 0.10.0

- Shields: from the first Cell, a steel plate can cover a rectangle of bits.
  Pulses, clicks and blasts cannot damage the bits under it.
- Every pulse hit or click knocks off the nearest Pin. When the last Pin is gone,
  the plate is loose and the next hit drops it. A falling plate stops blocking
  immediately, so the exposed bits can be hit in the same pulse movement.
- Pins and plates fall with gravity, a slight rotation and a fade out.
- New `pin` and `plate` sounds made with the Web Audio API.
- The first Cell always has a Shield; later Cells have a 70% chance of one.
- Save format 4 stores Shields. Formats 1 to 3 still load without Shields.
- Roadmap: Offline progress moved to 0.11.0.

### 0.9.0

- The right sidebar now has two tabs: **Shop** and **Achievements**.
- 19 achievements in four groups: Memory Milestones, Shields & Pins, Pulses &
  Upgrades, and CPU Cycles.
- Each achievement pays its CPU Cycles reward once and shows a short notice:
  `Achievement Unlocked: [Name] (+[Amount] CPU Cycles)`.
- Achievement progress and counters are saved. Old saves keep their progress and
  unlock eligible achievements silently.
- Save format 3 stores achievements. Formats 1 and 2 still load.
- Achievement sounds are generated with the Web Audio API.
- No more ZIP delivery files are created with each version.

### 0.8.0

- Protected bits: from Cell 3, some bits have 2 to 6 health. They have a steel
  frame, one pip per hit left, a short sound when hit but not broken, and pay
  reward x health.
- New upgrade: Pulse Damage (+1 damage per level, 9 levels). It works for all
  pulse types.
- Protected bits slow special pulses: a Blast Pulse only explodes when its first
  bit breaks, and a Piercing Pulse hits each bit once per pass (not once per step).
- Balance: Piercing Pulse costs 800 (was 300) with growth 2.4 (was 2.2), and
  Blast Pulse costs 600 (was 500). Levels already bought are kept.
- Save format 2 stores the health of each bit. Saves from older versions still
  work (all their bits have 1 health).

### 0.7.0

- New pulses in the shop: Piercing Pulse and Blast Pulse, each with its own look.
- Blast sound.
- More compact shop buttons.

### 0.6.0

- Sound effects generated by code: wall bounce, broken `0` and `1`, purchase
  and cleared Cell.
- Sound On/Off button, remembered between visits.

### 0.5.0

- Pixel art look: pixel tiles, pulse sprite, bitmap numbers and particles.
- Soft dark palette, retro panels and buttons.
- VT323 pixel font bundled with the project.
- Bits are 1 unit narrower so they sit on the pixel grid. Saves still work.

### 0.4.2

- Balls are now called "pulses" in the game and in the code.
- Natural bounces: removed the random turn on walls. A small turn happens only
  if a pulse breaks nothing for 20 seconds.
- Added design pillars and updated the roadmap (pixel art and sound come next).
- Older saves still work.

### 0.4.1

- Fixed: the game area now fits inside the window height on wide screens.
- The shop scrolls by itself when the window is short.

### 0.4.0

- New upgrades: Click Size and Click Bonus.
- Particles and floating numbers when a bit breaks.
- Click area preview and more compact shop buttons.
- Saves from 0.3.0 still work.

### 0.3.0

- Automatic save and load of Cell, bits, CPU Cycles and shop levels.
- Reset button with a second click to confirm.

### 0.2.0

- Shop in a side panel: Extra Ball and Ball Speed, with rising prices.
- Ball Damage moved to 0.6.0, because bits only have 1 health for now.

### 0.1.0

- Vite project with vanilla JavaScript and HTML5 Canvas.
- 32 x 16 grid of random bits in dark mode.
- One bouncing ball and manual click damage.
- HUD with bits left, percentage cleared, Cell and CPU Cycles.
- Automatic Cell progression and final "cleared" screen.
- Upgrade panel preview (locked).
