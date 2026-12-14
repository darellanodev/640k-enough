## Context

The header currently has an INTRO button that replays the intro at any time. Once a run starts it adds little value, and the game has no quick in-game rules reference. The System tab already shows prestige stats before unlock (HEAD 0fcf2ef), but this behavior needs a regression test. Debug tools are gated by `DEBUG_MODE`, yet nothing warns when a build still has that flag on.

The project is vanilla TypeScript with Vite and Vitest. HTML lives in `index.html`, all DOM changes live in `UI.ts`, pause/resume wiring lives in `main.ts`, text lives in `i18n.ts`, and visual tokens live in `style.css` and `DESIGN.md`. Native `<dialog>` elements are already used for intro, title, map, offline and reboot modals. Dialogs opened with `showModal()` enter the browser top layer, which paints above ordinary fixed elements.

## Goals / Non-Goals

**Goals:**

- Replace the INTRO control with a compact `?` Help control and a Help dialog.
- Keep the intro automatic on NEW GAME and first run, without a manual replay control.
- Pause the game while Help is open and resume only if it was running before.
- Keep the localized DEBUG MODE banner visible above every modal while `DEBUG_MODE` is true.
- Keep prestige stats permanently visible, including below 64 KB, and cover them with a regression test.
- Keep all new copy in `i18n.ts` in English and Spanish.

**Non-Goals:**

- No gameplay, balance, prestige, offline or save-format changes.
- No new dependencies or frameworks.
- No settings screen, tutorial flow or help content beyond a short scannable summary.
- No change to the intro dialogue, portrait or sound behavior.
- No new palette colors or fonts.

## Decisions

### Help modal reuses the existing dialog pattern

Add a static `<dialog id="help" class="help">` in `index.html` with a panel like the intro and offline dialogs: `min(92vw, 560px)`, hard border and shadow, and vertical scrolling when the viewport is short. The `?` button uses the compact header button style already shared by Sound and language controls. The Help dialog has a full-width CLOSE button and closes on Escape through the native dialog behavior.

`UI.ts` gains nullable help fields plus `bindHelp`, `openHelp` and `closeHelp`. `main.ts` passes pause and resume callbacks that only act when `gameStarted` is true, matching the memory map and intro wiring. The old `#intro-button`, its UI field and its listener are removed. `bindIntro` and `openIntro` stay for the automatic first-run intro.

Alternative: build the Help dialog dynamically like Debug Tools. Rejected because modal markup is static everywhere else and `data-i18n` localization already handles static nodes.

### The debug banner is a manual popover re-raised after every modal opens

When `DEBUG_MODE` is true, `UI.ts` creates one banner element with `popover="manual"`, `role="note"`, a localized `DEBUG MODE` label, and no pointer events. It calls `showPopover()` during construction and again after every `showModal()` call, using a small private helper. Re-showing it after each modal keeps it last in the top layer, so it paints above the dialog without cloning it or changing focus.

The banner is fixed at the top, full width, uses the existing `--star` token (#F2CC60) with dark text (`--bg`), bold and uppercase, and reserves its height by toggling a body class so the page content is not covered. If the browser lacks popover support, the helper skips the top-layer call and the banner remains a fixed top element; the game still works, but a modal may cover it on that browser.

Alternative: clone the banner into each open dialog. Rejected because it creates multiple banner instances and complicates localization and tests. Alternative: a very high `z-index`. Rejected because `z-index` cannot beat the native top layer.

### Prestige code stays unchanged

`renderPrestige` already keeps `#prestige-values` visible and only toggles the locked block. The change keeps that code as-is and adds a UI regression test with `ramKb` below 64, asserting that BIOS Chips, Reboots and Cycle Bonus remain visible while the Reboot button is disabled. Documentation still describes the permanent rows, because the current guide only describes the unlocked layout.

### Copy lives in typed i18n keys

Remove the unused `header.intro` and `header.openIntro` keys, add `help.*` keys for the title, close label, sections and header accessible name, and add a `debug.mode` label. English remains the base dictionary and Spanish stays typed against it, so missing Spanish keys fail typecheck. `applyLanguage` updates static `data-i18n` nodes and the dynamically created banner text.

## Risks / Trade-offs

- [Popover ordering differs across browsers] → Re-raise the banner after every modal open and verify intro, title, map, offline, reboot and Help manually; keep a fixed fallback when popovers are unavailable.
- [Banner overlaps a dialog on very short screens] → Keep it one compact line at the top, reserve its height in normal layout and never position controls under it.
- [Removing the INTRO button breaks a player habit] → The compact `?` button occupies the same header slot; the intro still auto-opens on NEW GAME and saved `introSeen` state is unchanged.
- [Duplicate work on prestige stats] → Do not touch the already-correct rendering; add only the regression test and documentation.
- [Fake DOM lacks popover APIs in Vitest] → Feature-detect `showPopover`/`hidePopover` before calling them and assert the banner element through a UI field.

## Migration Plan

No save migration is needed; save format 12 is unchanged. Ship as a minor version (0.24.0), update `README.md` and `DESIGN.md`, and verify `pnpm typecheck`, `pnpm test:run` and `pnpm build`. Rollback is a normal revert because no persistent data shape changes.
