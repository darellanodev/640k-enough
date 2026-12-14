## 1. Help entry point and dialog

- [x] 1.1 In `index.html`, remove the `#intro-button` control and add a compact `#help-button` (`?`) in the same header slot with a localized accessible name.
- [x] 1.2 Add a static `<dialog id="help" class="help">` with a panel, title, the four essential help blocks, the short map and achievements line, and a full-width CLOSE button using `data-i18n` keys.
- [x] 1.3 In `UI.ts`, replace the intro button field with nullable help dialog, help button, close button and callback fields, and remove the intro button click listener while keeping the automatic intro flow.
- [x] 1.4 Implement `bindHelp`, `openHelp` and `closeHelp` in `UI.ts`: open with `showModal`, focus CLOSE, close from the button or Escape, and report open and close through callbacks.
- [x] 1.5 Wire `bindHelp` in `main.ts` next to the map and intro bindings, pausing only when `gameStarted` is true and resuming only if it was running before Help opened.

## 2. Localization

- [x] 2.1 In `i18n.ts`, remove the unused `header.intro` and `header.openIntro` keys and add the `help.*` keys for the accessible name, title, close label, sections and RAM map line.
- [x] 2.2 Add the `debug.mode` label in English and Spanish and keep Spanish typed against the English dictionary.
- [x] 2.3 Update `applyLanguage` so the dynamically created debug banner text changes with the selected language while Help is open or the banner is visible.
- [x] 2.4 Save `i18n.ts` as UTF-8 without BOM.

## 3. Persistent debug banner

- [x] 3.1 In `UI.ts`, create one localized banner element when `DEBUG_MODE` is true with `popover="manual"`, `role="note"`, and no pointer events; keep a nullable UI field for inspection and leave the DOM untouched when the flag is false.
- [x] 3.2 Add a private helper that shows the banner and re-raises it after every `showModal()` call, feature-detecting `showPopover`/`hidePopover` so the Vitest fake DOM still works.
- [x] 3.3 Toggle a body class while the banner exists and add `style.css` rules for a fixed full-width top bar using `--star` with `--bg` text, reserving its height so page content is not covered.
- [x] 3.4 Add `style.css` rules for the Help dialog and compact help button that follow the existing intro/offline modal tokens, hard borders and shadows.

## 4. Prestige behavior coverage

- [x] 4.1 Leave the `renderPrestige` implementation unchanged.
- [x] 4.2 Add a UI regression test with `ramKb` below 64 asserting that the locked block and progress are shown, `#prestige-values` stays visible, pending/total chips, Reboots and Cycle Bonus are rendered, and the Reboot button is disabled.

## 5. Tests

- [x] 5.1 Update `tests/UI.test.ts` pre-created ids: remove `intro-button`, add the help button, dialog and close ids, and expose the banner through the UI field.
- [x] 5.2 Add a test that the `?` control opens the Help dialog, reports open and close, closes with CLOSE, and that no INTRO replay control remains.
- [x] 5.3 Extend the debug-mode tests: with `DEBUG_MODE` true the banner exists and has the localized label, and with the flag false no banner field or banner element exists.
- [x] 5.4 Add an i18n test that Help and debug banner keys exist in both English and Spanish.

## 6. Documentation and version

- [x] 6.1 Update `README.md`: changelog 0.24.0, roadmap, how-to-play Help reference, removal of the INTRO replay and debug banner note.
- [x] 6.2 Update `DESIGN.md`: Help button and dialog, debug banner above modals, and permanent prestige rows while locked.
- [x] 6.3 Bump the version with `npm version 0.24.0 --no-git-tag-version`, which updates `package.json` and `package-lock.json`.

## 7. Verification

- [x] 7.1 Run `pnpm typecheck` and fix any type errors.
- [x] 7.2 Run `pnpm test:run` and fix any failing tests.
- [x] 7.3 Run `pnpm build` and confirm success.
- [x] 7.4 Run `openspec validate help-modal-and-debug-banner --strict` and confirm the change is valid.
