# Design System

Visual guide for **640K Enough**. This document is the strict reference for future UI and canvas work. New features must follow these rules to keep the game coherent.

## 1. Identity and General Aesthetic

- **Theme:** technical dark mode with a retro terminal / RAM-memory feel.
- **Tone:** clean, readable, high contrast, calm. The screen should feel like a memory debugger, not a neon arcade.
- **Shapes:** hard edges. No large rounded corners. Default radius is none.
- **Depth:** flat pixel UI. Depth is suggested with 3 px borders and hard offset shadows (`4px 4px 0` / `3px 3px 0` / `6px 6px 0`), never blur shadows.
- **Pixel art rules:** draw on the logical pixel grid (`PIXEL = 2` canvas units, use `snap()` from `src/PixelArt.ts`). Disable image smoothing (`imageSmoothingEnabled = false`; map canvases also use `image-rendering: pixelated`). No blur, no smooth gradients, no soft glow.
- **Color discipline:** no pure white (`#FFFFFF`) and no pure black (`#000000`). Keep new colors in `src/config.ts` (`COLORS`) or as CSS tokens in `:root` in `src/style.css`.
- **Motion:** functional and short. Only the `YOU ARE HERE` marker blinks (`map-blink`, 1s, `steps(1)`). It must stop blinking under `prefers-reduced-motion: reduce`. UI transitions are small (progress fill width `80ms linear`; toast opacity/translate `0.25s`).
- **Naming:** UI/code/docs use "pulse" (never "ball").

## 2. Color Palette (Tokens)

### 2.1 CSS UI Tokens (`src/style.css :root`)

| Token | Hex | Use |
| --- | --- | --- |
| `--bg` | `#0D1117` | Page background, canvas area background, inner button/card background. |
| `--panel` | `#151B24` | HUD, shop, modal, and toast surface. |
| `--border` | `#2B3544` | Default frame/border for panels, buttons, bars, cards. |
| `--shadow` | `#070A0E` | Hard offset shadow for frames and buttons. |
| `--text` | `#C3CCD8` | Main body text and default values. |
| `--muted` | `#8490A1` | Secondary labels, hints, notes, locked/secondary state. |
| `--accent` | `#34C796` | Brand green: title, headings, selected tab, hover/focus border, primary accents. |
| `--cyan` | `#5CC8DA` | Data accent: CPU Cycles value, prices, category names, breadcrumbs, current marker. |
| `--danger` | `#E8837C` | Destructive confirm state (Reset game second click). |
| `--star` | `#F2CC60` | Star icon and GitHub hover accent, and the global keyboard focus ring (`2px solid`, offset `2px`). |

### 2.2 UI Fixed Colors (CSS literals)

| Hex / Value | Use |
| --- | --- |
| `#10B981` | Chip/Bank progress fill and active map accent. |
| `rgba(16, 185, 129, 0.35)` | Inner inset line on progress fill. |
| `#7DE6BF` | Hover/focus color for LOCATION path text. |
| `rgba(7, 10, 14, 0.78)` | Modal backdrop overlay. |

### 2.3 Canvas / Game Tokens (`src/config.ts COLORS`)

| Token | Hex | Use |
| --- | --- | --- |
| `background` | `#0D1117` | Canvas clear color. |
| `backgroundDot` | `#161B22` | Decorative background dots. |
| `zeroBlock` | `#1E293B` | `0` bit base fill. |
| `zeroLight` | `#2C3A52` | `0` bit top/left bevel. |
| `zeroShade` | `#131C2B` | `0` bit bottom/right bevel. |
| `zeroText` | `#64748B` | `0` glyph and `0` particle color. |
| `oneBlock` | `#10B981` | `1` bit base fill. |
| `oneLight` | `#4FD1A5` | `1` bit top/left bevel. |
| `oneShade` | `#0A7F5A` | `1` bit bottom/right bevel. |
| `oneText` | `#052E22` | `1` glyph (dark ink on green). |
| `hover` | `#06B6D4` | Click target outline on canvas. |
| `number` | `#7DD3E0` | Floating reward numbers (`+N`). |

### 2.4 Pulse, Shield, and Map State Colors

| Group | Tokens / Hex | Use |
| --- | --- | --- |
| Normal pulse | `pulse #F2CC60`, `pulseLight #FCEBB6`, `pulseShade #B98A2E` | Default pulse sprite. |
| Blast pulse | `explosive #EF8A6F`, `explosiveLight #FBD0C3`, `explosiveShade #A8503C` | Blast pulse identity. |
| Piercing pulse | `piercing #9D9BF0`, `piercingLight #DAD9FB`, `piercingShade #605DB4` | Piercing pulse identity. |
| Protected bit frame | `armor #8B9BB4`, `armorLight #B4C0D4`, `armorShade #56647C`, `armorPip #CBD5E1` | Steel frame and remaining-hit pips. |
| Shield plate | `shieldPlate #A9B7CC`, `shieldPlateLight #C9D3E2`, `shieldPlateShade #6B7A93` | Shield plate fill/bevel (plate alpha `0.55`). |
| Shield pin | `shieldPin #D7DEE9`, `shieldPinShade #7C8AA3` | Pin body/shade and falling-pin debris. |
| Memory map states | `mapDone #10B981`, `mapPartial #F2CC60`, `mapEmpty #161B22`, `mapHere #5CC8DA`, `mapLine #2B3544` | Completed, active/partial, empty, current marker, map line/border tone. |

### 2.5 Color Usage Rules

- Green (`--accent` / `#10B981`) = progress, success, active/complete, brand.
- Cyan (`--cyan` / `#5CC8DA`) = numeric/data accent, current location, navigation.
- Yellow (`#F2CC60`) = active/partial or normal pulse energy.
- Coral/red (`--danger` / explosive tones) = destructive action or blast identity only.
- Muted (`--muted`) = secondary information; never for primary values.
- Do not introduce ad-hoc hex values when an existing token fits. Add new tokens to `src/config.ts` or `:root`.

### 2.6 Contrast Audit

All informative UI text meets WCAG AA (at least 4.5:1) against both `--bg` (`#0D1117`) and `--panel` (`#151B24`):

| Color | On `--bg` | On `--panel` |
| --- | --- | --- |
| `--text` `#C3CCD8` | 11.67:1 | 10.67:1 |
| `--muted` `#8490A1` | 5.84:1 | 5.34:1 |
| `--accent` `#34C796` | 8.79:1 | 8.04:1 |
| `--cyan` `#5CC8DA` | 9.67:1 | 8.84:1 |
| `--danger` `#E8837C` | 7.18:1 | 6.56:1 |
| `--star` `#F2CC60` | 12.24:1 | 11.19:1 |
| Location hover `#7DE6BF` | 12.57:1 | 11.48:1 |
| Map active accent `#10B981` | 7.46:1 | 6.82:1 |

The canvas `0` glyph `#64748B` is decorative pixel art and is intentionally left unchanged.

## 3. Typography and Hierarchy

### 3.1 Font

- **Only font:** `VT323` (monospace), bundled locally at `src/assets/fonts/vt323-latin-400-normal.woff2`. No remote fonts.
- **Fallback:** `monospace`.
- **Rendering:** `font-synthesis: none` globally. Do not use fake bold/italic; pixel fonts must stay crisp.

### 3.2 Type Scale (UI)

| Element | Size | Color / Weight | Notes |
| --- | --- | --- | --- |
| Body | `18px` | `--text`, line-height `1` | Base for the whole app. |
| H1 (`.title-bar h1`) | `36px` | `--accent`, weight `400` | Hard text shadow `3px 3px 0 var(--shadow)`. |
| H2 (`.shop h2`) | `24px` | `--accent`, weight `400` | Section title. |
| HUD value (`.value`) | `28px` | `--text` (currency uses `--cyan`) | Main readable number. |
| Shop/achievement name (`strong`) | `20px` | `--accent`, weight `400` | Hierarchy by size/color, not bold. |
| Map title | `24px` | `--accent` | Modal title. |
| Map card label | `16px` | `--text` | Compact card label. |
| Map "YOU ARE HERE" | `12px` | `--cyan` | Blinking marker label. |
| Secondary stat (`.stat-secondary`) | `10px` | `--muted` | Small supporting metadata. |

### 3.3 Hierarchy and Formatting Rules

- **Labels:** `.label` uses `--muted` and `text-transform: uppercase`.
- **Numbers:** format with `Intl.NumberFormat('en-US')` (thousands separators). CPU Cycles are the main currency.
- **Primary value pattern:** muted uppercase label + large value.
- **Text weight:** keep `h1, h2, strong { font-weight: 400; }`.
- **Case:** HUD labels uppercase; button/content text in short sentence/title case. All user-facing text comes from `src/i18n.ts` and is shown in the active language (English or Spanish).
- **Text style:** short, direct, muted hints/notes.

## 4. UI Components

### 4.1 Panels / Cards

- **Main panels (`.hud`, `.shop`):** background `--panel`, border `3px solid var(--border)`, hard shadow `4px 4px 0 var(--shadow)`.
- **Canvas frame (`#game-canvas`):** same 3 px border + hard shadow.
- **Inner cards (`.achievement`, `.map-card`):** background `--bg`, border `2px solid var(--border)`, hard shadow `2px`/`3px` offset.
- **Completed achievement:** `.achievement.completed` gets accent border and full opacity (`1`); default locked opacity is `0.75`.
- **Achievement card layout:** `.achievement-head` is a baseline-aligned flex row with the `20px` accent name on the left and the muted state on the right; the muted description sits below (`margin-top: 4px`), and the cyan reward line (`+5,000 Cycles`) is a separate block line (`margin-top: 4px`).
- **Current map card:** `.map-card.map-here` uses cyan border and `YOU ARE HERE` label.

### 4.2 Buttons

- **Base shop/action button:** full width, grid layout (name/price + description/level), `padding: 3px 8px`, inherited font, text `--text`, bg `--bg`, border `2px solid var(--border)`, shadow `3px 3px 0 var(--shadow)`, pointer cursor.
- **Shop sections:** headings (`.shop-section`) use `20px` `--cyan` with `margin-top: 10px`. Order is Permanent Pulses, Temporary Pulses, then Manual Click last.
- **Nested sub-upgrades:** rows (`.shop-sub-item`) sit directly below their pulse with `margin-left: 12px`, `padding-left: 8px` and a `2px` `--border` left guide line. No icon on sub-upgrades.
- **Pulse icons:** only the three main pulse buttons (`.has-pulse-icon`) show a `24px` canvas sprite (`.pulse-icon`, `image-rendering: pixelated`) before the name; those buttons use a `24px 1fr auto` grid so the sprite spans both rows. The icon is decorative (`aria-hidden="true"`).
- **Hover/focus (enabled):** `border-color: var(--accent)`. Keep visible focus.
- **Active/pressed (enabled):** `transform: translate(3px, 3px); box-shadow: none;` (button moves into its shadow).
- **Disabled:** `opacity: 0.55; cursor: default;` no hover movement.
- **Sound button:** compact panel button (`padding 0 8px`, 2 px border), same accent hover/focus.
- **Help button:** compact panel button showing `?`, same style as the Sound button, with the accessible name from `help.openAria`. It opens the Help modal (4.12).
- **Language selector:** compact `EN | ES` group (`.language-selector`, `role="group"`) next to the Sound and Help buttons, and mirrored inside the title screen. Two `EN`/`ES` buttons use the same compact panel style as the Sound button (`padding 0 8px`, 2 px border) with `4px` gap. The active button uses accent text and border (`aria-pressed="true"`); inactive stays muted. Keep the pressed state exposed for screen readers.
- **Reset button:** single-column centered. Confirm state adds `.confirm` (`--danger` text and border).
- **Keyboard focus:** every focusable `button`, `a` and `input` shows `outline: 2px solid var(--star)` with `outline-offset: 2px` on `:focus-visible`; pointer clicks do not show the ring. Component accent/cyan border highlights on hover/focus are kept.
- **Touch targets:** at `max-width: 600px`, tabs, shop buttons and dialog action buttons use a minimum height of `40px`.
- **Location card button:** looks like content, not a framed button; full-width transparent button, hover/focus turns path to `#7DE6BF`, focus uses the global `2px solid var(--star)` ring with a `2px` offset.
- **Tab buttons:** 2 px border, no shadow, muted text; selected tab uses accent text/border and panel background.
- **Map close/crumb buttons:** small framed controls; hover/focus use accent/cyan border as appropriate.
- **Dialog accessibility:** every native `<dialog>` has `role="dialog"`, `aria-modal="true"` and `aria-labelledby`. The RAM map title has `id="map-title"`. Controls with state or icon-only labels expose bilingual `aria-label` values (sound state, map/help/intro/offline close and collect, reboot cancel/confirm, victory reboot/title screen).

### 4.3 Progress Bars (Current Chip / Current Bank)

- Track: `width: 100%`, `height: 10px`, `margin-top: 6px`, `border: 1px solid var(--border)`, background `--bg`.
- Fill: green `#10B981`, width by percent, `transition: width 80ms linear`, inset line `box-shadow: inset 0 0 0 1px rgba(16,185,129,0.35)`.
- `CURRENT CHIP`: label + percent with one decimal (example `56.2%`) + bar. Progress is continuous by destroyed bits in the active Chip (`bitsInCurrentChip / 8192`) and resets at Chip boundary.
- `CURRENT BANK`: label + percent with one decimal (example `0.6%`) + bar. Progress is continuous by destroyed bits in the active Bank (`bitsInCurrentBank / 524288`) and resets at Bank boundary. RAM CLEARED is the only HUD card that shows kilobytes.
- Finished game state: `CURRENT CHIP` shows `100.0%`, `CURRENT BANK` shows `100.0%`, and both bars are full.

### 4.4 Tabs

- Container: `.tabs` 4-column grid (Shop / Arch. / Awards / System labels), `gap: 4px`, inside the 260 px sidebar. Labels are short so English and Spanish fit without wrapping; icons accompany the labels in the tab buttons.
- Roles/states: `role="tablist/tab/tabpanel"`, `aria-selected`, `aria-controls`, `hidden` on inactive panel.
- Visual: inactive = muted; active = accent border/text.
- Architecture panel: shows the tier note and four tier cards in order Bit, Cell, Chip, Bank. Each card shows its name, description, state (`Completed`, `Active`, `Ready` or `Locked`), cleared-unit requirement and single cost when locked, and cost when ready. Unlock readiness uses the same `unlockCost` shown as the price, so no second Cycles threshold appears. The Ready card contains the purchase button with the standard full-width button style; Ready uses a blinking accent outline, disabled on reduced motion. Completed and Active cards are informational; Locked cards stay muted. The old architecture offer is not shown in the Shop panel.

### 4.5 Toasts

- Container: anchored inside `.screen` (game area), top-right (`top: 12px`, `right: 12px`, `z-index: 10`), width `min(320px, calc(100% - 24px))`, stacked column, `pointer-events: none`.
- Toast: panel bg, `2px solid var(--accent)`, hard shadow `3px 3px 0`, compact left-aligned text, VT323 styling preserved.
- Behavior: max 3 visible (`ACHIEVEMENT_SETTINGS.maxToasts`), queue extras, show ~4200 ms, stack vertically without overlap, enter by fading/sliding in from the right and leave by fading/sliding out to the right (`.toast-visible` / `.toast-leaving`). Placement keeps the canvas frame unobstructed.
- Chip toast: single reusable card anchored at the top-left inside `.game-frame` (`top: 15px`, `left: 15px`), so it never covers the HUD, the top-right award toasts or the bottom-left TIP cards. Hard panel bg, `2px solid var(--accent)`, `3px 3px 0` shadow, no radius, `pointer-events: none`, hidden/visible fade and `translateY` over `0.25s`; reduced motion disables the transition.
- Chip toast content: pixel chip icon and header `1 KB CLEARED` / `1 KB LIBERADO`; title `B00 › CHIP 00 VERIFIED` / `B00 › CHIP 00 VERIFICADO`; a `10px` Bank progress bar (`1px solid var(--border)`, `--bg` track, green `#10B981` fill, `80ms linear` width transition) with `X / 64 CHIPS` and the rounded percentage; footer with `8,192 BITS` (English) or `8.192 BITS` (Spanish) and the next destination `→ B00 › C01` (last Chip of a Bank points to the next Bank `C00`). One timer of `13500ms` (`CHIP_TOAST.durationMs`) hides the card. A new Chip while visible updates the same card and restarts the timer instead of stacking; a language change re-renders the visible card.
- Chip toast trigger: emitted by active play only when every 16 Cells (one Chip, 1 KB) are cleared, except the final Cell `10,240` which runs the victory sequence. Offline progress, loading a save and debug shortcuts never emit the event. Each event also plays the short `chipCleared` Web Audio chime (mute, gap and voice limits apply) and launches one fixed-pool burst of 48 thicker 16 px square pixel confetti pieces from a six-color palette (green, cyan, yellow, pale yellow, steel and light cyan). They spawn along the bottom and right edges of the visible toast card, drift slowly with gentle gravity 55, and live 3.2 s. Nothing pauses and pulses are not reset beyond the normal sector advance.
- Bank cleared banner: single reusable banner anchored at the top-center inside `.game-frame`, styled with the `--star` yellow border, text and a hard `4px 4px 0` shadow, `pointer-events: none`, hidden/visible fade and `translateY` over `0.25s`; reduced motion disables the transition. Text: `BANK XX CLEARED // 64 KB` (English) or `BANCO XX COMPLETADO // 64 KB` (Spanish). One timer of `5000ms` (`BANK_TOAST.durationMs`) hides it; a new Bank while visible updates the same banner and restarts the timer. On frames narrower than `960px` it moves below the Chip toast to avoid overlap. Triggered during active play by every 64th Chip of Banks B00 through B08; the final Bank B09 stays silent for the victory sequence. Each Bank event plays the four-note `bankCleared` arpeggio and adds no confetti. Offline progress, saved-game loading and debug shortcuts never emit it.

### 4.6 Tips

- Container: anchored inside `.screen` (game area), bottom-left (`left: 12px`, `bottom: 12px`, `z-index: 10`), width `min(320px, calc(100% - 24px))`, `pointer-events: none`.
- Card: panel bg, `2px solid var(--border)`, hard shadow `3px 3px 0`, VT323 styling preserved; `pointer-events: auto` so the Close control works.
- Header: `TIP` label (`--accent`, letter-spacing) on the left, compact `Close` button on the right (bg `--bg`, `2px` border, hover border `--accent`); text below in simple English.
- Behavior: only one card is visible at a time and the player closes it with the Close button (canvas clicks do not dismiss it). Pending tips wait in a first-in-first-out queue with no duplicates and the next card appears ~300 ms after Close. Enter by fading/sliding up from below (`translateY(12px)`), over `0.25s` (`.tip-visible` / `.tip-leaving`). Closed tip IDs are saved so each tip is shown once; reduced motion disables the transition.

### 4.7 Modal (Memory Map)

- Native `<dialog id="memory-map" class="memory-map">` with `role="dialog"`, `aria-modal="true"` and `aria-labelledby="map-title"`.
- Panel: `width: min(92vw, 880px)`, `max-width: calc(100vw - 16px)`, `max-height: 92dvh`, `overflow-y: auto`, panel bg, 3 px border, `6px 6px 0` shadow.
- Backdrop: `rgba(7, 10, 14, 0.78)`.
- Header: title + breadcrumbs + stats left, Close button right.
- Breadcrumbs: cyan clickable crumbs, current crumb plain text, `>` separator muted.
- Viewport: System canvas (`image-rendering: pixelated`, max-width 640px, cursor zoom-in) or card grids (Banks 5 cols, Chips 8 cols, Cells 4 cols).
- Close affordances: Close button and Escape (native dialog). Clicking the active Cell closes and returns to play.

### 4.8 Intro Modal

- Native `<dialog class="intro">`, opened automatically before the first game and on **NEW GAME**. There is no replay button in the title bar.
- Centering: the dialog fills the viewport as a transparent grid and centers `.intro-panel` both ways.
- Panel: `width: min(92vw, 560px)`, `max-width: calc(100vw - 16px)`, `max-height: 92dvh`, `overflow-y: auto`, panel bg, 3 px border, `6px 6px 0` shadow; backdrop `rgba(7, 10, 14, 0.78)`.
- Escape is prevented on the first-run intro so it ends through START SYSTEM; later intros (for example from NEW GAME) close on Escape.
- Body: 16x16 portrait canvas shown at 128x128 CSS pixels (`image-rendering: pixelated`, smoothing off) beside the dialogue text. At `max-width: 900px` the text goes below the portrait.
- Dialogue: VT323, readable size, fixed minimum height, typed letter by letter. Clicking the panel completes the text. `START SYSTEM` is a full-width accent button with the standard hard shadow.
- Portrait: `80s_engineer` palette and four 16x16 frames from `src/data/intro_avatar.json`; eyes and mouth animate independently. Reduced motion disables blinking.

### 4.9 Canvas / In-Game Visuals

- Canvas: logical `960x600` (`8/5`), CSS scaled; `cursor: crosshair`; touch-action `manipulation`, `user-select: none` and transparent tap highlight.
- Canvas input contract: only a primary left-button `pointerdown` taps (`isPrimary` and `button === 0`); secondary touches are ignored. Only primary mouse movement updates hover. `pointerup`, `pointercancel` and `pointerleave` clear hover, and the canvas context menu is prevented.
- Bit blocks: raised pixel tile (light top/left, shade bottom/right). `0` is dark slate, `1` is green. Protected bits add steel frame + pips (one pip per health left).
- Hover target: cyan outline (`hover #06B6D4`).
- Pulses: 6x6 sprite pixels scaled to radius; normal yellow, blast coral, piercing violet, Cell purple, Chip violet-blue and Bank pink.
- Tier boards: the active tier draws its board inside the same canvas frame. Cell boards show 4 x 4 Cells, Chip boards 8 x 8 Chips and Bank boards 5 x 2 Banks. Each unit shows a label and an integrity bar; cleared units stay dark. Cell boards keep shield plates, Chip boards use `CHIP_SHIELD` plates and Bank boards have no shields.
- Floating numbers: cyan `+reward` glyphs.
- Particles: square pixels, colored by bit value, shrink over life.
- Chip confetti: one-shot burst of 48 hard-edged 16 px square pixels from a six-color palette, spawned along the bottom and right edges of the Chip toast card when it appears or updates so the card does not hide them. Fixed preallocated pool (96), gentle gravity 55, 3.2 s life, chunky squares snapped to the pixel grid, no fade blur or per-frame allocations.
- Shield: semi-transparent plate (`alpha 0.55`) + perimeter pins; falling pins/plate fade out.
- Memory map drawing: crisp 1-pixel cells/colors by status; active cell marked with `mapHere`.

### 4.10 Title Screen

- Native `<dialog class="title-screen">`, opened on every launch with the game paused behind it.
- Centering: the dialog fills the viewport as a transparent grid and centers `.title-panel`; backdrop `rgba(7, 10, 14, 0.78)`. Escape is prevented so the choice is explicit.
- Panel: `width: min(92vw, 540px)`, `max-width: calc(100vw - 16px)`, `max-height: 92dvh`, `overflow-y: auto`, panel bg, 3 px border, `6px 6px 0` shadow, centered column.
- Header: small accent badge showing the early access version from `package.json` (`EARLY ACCESS // v{version}` / `ACCESO ANTICIPADO // v{version}` with a 1 px accent border), `36px` accent heading with `3px 3px 0` text shadow, muted subtitle.
- Record box: bg `--bg`, `2px` border; two rows using the primary value pattern (muted uppercase label + accent value). Shows best RAM as `X / 640.0 KB (Y%)` and the furthest location as `B00 › C14 › CELL 03`.
- Actions: full-width buttons using the base button style (aria: CONTINUE GAME hidden when no save). CONTINUE GAME is the primary action (accent text, border and `rgba(16, 185, 129, 0.12)` tint). NEW GAME asks for a second click (`.confirm`, `--danger`) only when a save would be erased.
- Footer: top `2px` border; 64x64 logo frame (`image-rendering: pixelated`) with a monogram `DA` fallback shown when the image fails; `Created by <strong>Darellanodev</strong>`; and a `★ Star on GitHub` link (`--star` hover) with `target="_blank"` and `rel="noopener noreferrer"`.

### 4.11 Offline Summary Modal

- Native `<dialog class="offline">`, opened after CONTINUE GAME when the run earned offline progress, or on returning to a visible tab while the game is running. It fills the viewport as a transparent grid and centers `.offline-panel`; backdrop `rgba(7, 10, 14, 0.78)`. Escape is prevented, so the only way out is COLLECT.
- Native `<dialog class="reboot">` for the Prestige **Reboot** confirmation, opened from the System tab. It fills the viewport as a transparent grid and centers `.reboot-panel`; backdrop `rgba(7, 10, 14, 0.78)`. The game pauses while open. It lists what resets and what you keep, plus chips earned now, total chips and the new cycle bonus. Escape closes it like Cancel (native close), and only the REBOOT button confirms.
- System panel (prestige): inside the sidebar tabs. The current BIOS Chips, reboot count and cycle bonus rows are always visible in `--cyan`. Before 64 KB, a muted locked line and a progress bar toward the threshold sit above those rows and the Reboot button stays disabled. After 64 KB, the panel also shows the chips pending from this run and enables the danger-styled REBOOT button.
- Panel: `width: min(92vw, 480px)`, `max-width: calc(100vw - 16px)`, `max-height: 92dvh`, `overflow-y: auto`, panel bg, 3 px border, `6px 6px 0` shadow, no radius.
- Header: accent uppercase kicker (`SYSTEM LOG`) and a `28px` accent title with `3px 3px 0` text shadow.
- Elapsed row: inner card (`--bg` bg, 2 px border); muted uppercase label plus cyan `formatDuration` value such as `2h 15m`. When the 8 hour cap is reached, append `· max time reached` after the value.
- Stats: three inner rows with the primary value pattern (muted uppercase label + `28px` cyan value) for BITS CLEARED, CELLS CLEARED and CPU CYCLES EARNED.
- Action: one full-width COLLECT button in the primary style (accent text and border, `rgba(16, 185, 129, 0.12)` tint, hard `3px 3px 0` shadow, pressed state translates 3 px).
- Focus moves to COLLECT on open. The modal stays up until the player collects, so gameplay behind it is always paused.

### 4.12 Help Modal

- Native `<dialog class="help">`, opened from the compact `?` button in the title bar. It fills the viewport as a transparent grid and centers `.help-panel`; backdrop `rgba(7, 10, 14, 0.78)`. Escape closes it like CLOSE.
- Panel: `width: min(92vw, 560px)`, `max-width: calc(100vw - 16px)`, `max-height: 92dvh`, `overflow-y: auto`, panel bg, 3 px border, `6px 6px 0` shadow, no radius.
- Content: a `24px` accent title and five short blocks with cyan uppercase `14px` headings: objective, bits, pulses, architecture tiers (Bit to Cell, Chip and Bank break larger blocks and pay more Cycles), and offline/Reboot. A muted extras line with a top border points to the Location card and the achievements, followed by a full-width accent CLOSE button in the standard hard-shadow style.
- The game pauses while open and resumes on close only if it was running before. Copy is short and scannable, and follows the active language instantly.

### 4.13 Debug Banner

- Shown only while `DEBUG_MODE` is on in `src/config.ts`. With the flag off, no element is created in the DOM.
- One fixed bar at the top, centered and only as wide as its label: `--star` background
  (`#F2CC60`), near-black `--shadow` bold uppercase text, letter-spacing, `pointer-events: none`.
- The bar sits in the browser top layer (`popover="manual"`) and is raised again after every modal opens, so it stays visible above dialogs. `body.debug-mode` adds top padding so it never covers the title bar or controls.
- Label comes from `debug.mode` (`DEBUG MODE` / `MODO DEBUG`) and updates with the active language.

### 4.14 Victory Modal

- Native `<dialog id="victory" class="victory">`, opened when Cell 10,240 is cleared (or after COLLECT when offline progress finished the run). It fills the viewport as a transparent grid and centers `.victory-panel`; backdrop `rgba(7, 10, 14, 0.78)`. Escape is prevented so the completion stays on screen until an action is chosen.
- Panel: `width: min(92vw, 560px)`, `max-width: calc(100vw - 16px)`, `max-height: 92dvh`, `overflow-y: auto`, panel bg, 3 px border, `6px 6px 0` shadow, no radius.
- Header: accent uppercase kicker (`SYSTEM COMPLETE`), `28px` accent title (`640.0 / 640 KB CLEARED`) with `3px 3px 0` text shadow, and a cyan uppercase subtitle (`SYSTEM MEMORY LIBERATED`).
- Portrait dialogue: reuses the intro presentation (`.intro-body`, 128x128 pixelated canvas, `.intro-text` typed letter by letter with the synthesized voice and click-to-complete). The portrait comes from `src/data/intro_avatar.json` and reduced motion disables blinking.
- Summary: inner rows with the primary value pattern (muted uppercase label + `28px` cyan value) for CELLS CLEARED (`10,240 / 10,240`), BIOS CHIPS (total including pending chips with a pending note such as `35 (+25)`), REBOOTS and CPU CYCLES EARNED (lifetime). Numbers use the active locale formatting.
- Actions: two full-width buttons in a vertical stack with the standard hard `3px 3px 0` shadow. **REBOOT SYSTEM** is primary (accent text and border, `rgba(16, 185, 129, 0.12)` tint) and performs the Reboot directly with no confirmation dialog. **TITLE SCREEN** is secondary (bg `--bg`, `2px` border) and saves the run before opening the title screen. Hover/focus borders use `--text`; pressed state translates 3 px and drops the shadow.
- Focus moves to **REBOOT SYSTEM** on open; both actions are reachable by keyboard. The title screen keeps CONTINUE GAME available for a finished save and reopens this modal. Language changes update all labels, the summary and the dialogue without closing the modal.

## 5. Layout and Spacing Rules

### 5.1 Main Structure

- Page: `body` padding `16px`, min height `100vh`, bg `--bg`.
- App container: `.app` max-width `1260px`, centered, CSS grid.
- Desktop grid:
  - columns: `minmax(0, 1fr) 260px` (main screen + fixed side shop)
  - areas: `title title` / `hud hud` / `screen shop`
  - gap: `12px`

### 5.2 Top Area (Title + HUD)

- Title bar: flex row, baseline aligned, wrap, gap `4px 16px`; version pushed right (`margin-left: auto`). A compact `?` Help button sits next to the Sound button, and the compact `EN | ES` language selector sits between them (see 4.2). The bar must wrap cleanly at narrow widths.
- HUD: full-width panel, 5 equal columns (`repeat(5, minmax(0, 1fr))`), gap `6px 10px`, padding `8px 10px 10px`.
- HUD order (left to right, ascending scale): `CURRENT CHIP`, `CURRENT BANK`, `LOCATION`, `RAM CLEARED`, `CPU CYCLES`.
- HUD stat: vertical stack (`label` over `value`); currency value uses cyan.
- LOCATION keeps the clickable memory-map control (`B00 › C00 › CELL 00` path + `Cell X / 10,240` secondary line) and must remain readable on one line.
- Localized text must not overflow: Spanish labels (longer words and `10.240` grouping) must fit the 5-column HUD, the 260 px sidebar tabs and shop buttons, and the title buttons. The HUD uses the short location form (`B00 › C00 › CELDA 00`) so it stays on one line.

### 5.3 Main Screen and Right Sidebar

- Screen (left): the canvas fills the screen area inside `.game-frame`; the TIP card is absolutely positioned at the bottom-left inside the screen (see 4.6), the Chip toast at the top-left of the frame (see 4.5), and award toasts at the top-right.
- Canvas sizing: `.game-frame` uses `width: min(100%, max(320px, (100vh - 214px) * 1.6)); margin: 0 auto;` with the canvas at `width: 100%`, so it stays visible without overflowing short windows.
- Shop (right): sticky `top: 16px`, `align-self: start`, `max-height: calc(100vh - 185px)`, `overflow-y: auto`, padding `6px 12px 8px`.
- Shop list: vertical grid, gap `8px`; notes use muted color and small vertical margin.

### 5.4 Spacing Scale (use existing values)

- Micro: `2px`, `4px`, `6px`, `8px`
- Standard: `10px`, `12px`, `14px`, `16px`
- Layout: `20px`, `24px`
- Prefer reusing these values; avoid one-off spacing unless required by pixel alignment.

### 5.5 Responsive Behavior

All dialogs and the RAM map are capped to `max-width: calc(100vw - 16px)`, `max-height: 92dvh` and `overflow-y: auto`, so no modal overflows the viewport at any width.

At **`max-width: 900px`**:

- App collapses to one column: `title`, `hud`, `screen`, `shop`.
- Frame and canvas become `width: 100%`.
- Shop loses sticky/scroll cap (`position: static; max-height: none; overflow-y: visible`).
- HUD becomes 2 columns; the LOCATION card spans the full row (`grid-column: 1 / -1`).
- Intro body stacks the portrait above the dialogue text.

At **`max-width: 600px`**:

- Compact layout: `body` padding drops to `8px`; shop, modal and title panels use tighter padding.
- Bank toast uses a smaller font and padding below the Chip toast; the Chip toast stays below `960px`.
- Tabs and shop buttons use at least `40px` min height; dialog actions (title, intro, help, offline, reboot, victory) use at least `40px` min height.
- Title record/action rows, map header, offline/reboot/victory stat rows and reboot actions wrap instead of overflowing; reboot buttons keep a `120px` min width.

Spanish text must not overflow at any of these widths: keep the one-line short location path and short tab/button labels so nothing is clipped or hidden.

## 6. Implementation Checklist

- Put new colors in `src/config.ts` (`COLORS`) or `:root` tokens; do not scatter literals.
- Put new balance/size constants in `src/config.ts`.
- Keep UI text in simple English and use "pulse" (never "ball").
- For canvas additions: snap to `PIXEL`, no smoothing, no per-frame allocations.
- For UI additions: keep hard borders/shadows, VT323, muted labels, accent/cyan semantics.
- Verify reduced-motion behavior for any blinking/animation.
