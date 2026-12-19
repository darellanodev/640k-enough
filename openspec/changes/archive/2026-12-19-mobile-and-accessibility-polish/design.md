## Context

The game is a fixed 960x600 pixel canvas inside a desktop two-column layout: the play area on the left and a 260px tabbed sidebar on the right. `Game.ts` already maps pointer coordinates through the canvas CSS box and handles `pointerdown`, while `style.css` only collapses the layout below 700px. Dialogs use native `<dialog>` elements but do not declare explicit modal roles, and focus styling is spread across individual controls without using the `--star` token. The project is restricted to strict TypeScript, no new dependencies, crisp pixel styling, English code and bilingual English/Spanish UI strings.

## Goals / Non-Goals

**Goals:**
- Make canvas taps immediate and safe on touch devices without changing mouse behavior.
- Keep the title bar, HUD, canvas, tabs, shop and all modals usable and free of horizontal overflow from tablet down to phone widths.
- Give keyboard and screen-reader users explicit dialog semantics, bilingual control names and a consistent visible focus ring.
- Preserve the retro pixel design, existing color palette, sound rules, save format and game balance.

**Non-Goals:**
- New gameplay mechanics, upgrades, sound effects or balance changes.
- Changes to save format or offline progress calculations.
- Rewriting the HUD, tabs, dialogs or input architecture.
- Swipe gestures, pinch zoom or virtual controls on the canvas.

## Decisions

- **Filter touch input at the source in `Game.ts`.** Only primary pointers (`event.isPrimary`) on the left button trigger `clickAt`. Touch and pen movement does not set hover, and `pointerup`/`pointercancel` clears hover for non-mouse pointers. `contextmenu` on the canvas is prevented. This avoids ghost breaks from a second finger and long-press menus without adding click listeners or delaying taps.
- **Keep the canvas CSS touch contract.** Retain `touch-action: manipulation` so vertical page scrolling still reaches the sidebar, and add `user-select: none` plus `-webkit-tap-highlight-color: transparent`. This keeps taps instant while allowing the page to scroll when the finger starts on the canvas.
- **Layer responsive breakpoints instead of rewriting the grid.** Replace the single 700px collapse with a 900px collapse to one column (areas `title`, `hud`, `screen`, `shop`), a full-width canvas and a static, unconstrained sidebar. Add a 600px compact layer for smaller padding, a two-column HUD with LOCATION spanning the full row, roomier 40px-minimum tab and shop button targets, and compact modal padding. Existing 960px toast positioning stays unchanged.
- **Constrain every dialog panel consistently.** Give each panel a viewport-relative maximum height (`92dvh`), vertical scrolling and a width capped by `calc(100vw - 16px)`. Keep the map's custom viewport behavior, but ensure the dialog and its scroll regions cannot push controls off-screen. Compact the same panels at 600px.
- **Declare dialog semantics in HTML and keep behavior in UI code.** Add `role="dialog"`, `aria-modal="true"` and `aria-labelledby` to each native dialog; give the RAM map title an id. Do not change existing Escape handling: title, offline, victory and first-run intro still prevent cancel, while Help, RAM Map, Reboot and normal intro close. Add new English/Spanish labels in `i18n.ts` for any control whose label is not already clear from visible text.
- **One focus-visible treatment using the existing star token.** Add a shared `:focus-visible` outline using `var(--star)` with offset, while preserving component-specific border or path highlights that add context. Verify text contrast against `--bg` and `--panel` and adjust any failing informative text token rather than adding a new palette.
- **Version and documentation as a roadmap feature.** Bump MINOR from `0.32.0` to `0.33.0` with `npm version 0.33.0 --no-git-tag-version`, then update the README changelog/roadmap and `DESIGN.md` notes.

## Risks / Trade-offs

- [Touch scrolling starts on the canvas] → Keeping `touch-action: manipulation` and avoiding `preventDefault` on `pointerdown` preserves page scroll while taps still register on `pointerdown`.
- [Large sidebar on small screens pushes content down] → Collapsing at 900px puts the canvas above the tabs and makes the shop static, so players scroll naturally after the play area.
- [Tall dialogs clipped on landscape phones] → All panels use `max-height: 92dvh` with `overflow-y: auto`; action rows stay reachable by scrolling.
- [Focus ring clashes with pixel borders] → Use a 2px `--star` outline with offset outside the existing border, which is visually distinct without blur or shadow changes.
- [Contrast tweak changes pixel art] → Limit any adjustment to informative text tokens and verify against the existing dark surfaces; canvas block colors stay unchanged.
- [Escape behavior regression] → Keep native dialog cancel handlers as they are and cover the blocked/allowed cases in existing UI tests.
