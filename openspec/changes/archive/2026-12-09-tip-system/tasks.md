## 1. Content and types

- [x] 1.1 Add `TIPS` constant with the four English texts (`bits`, `shield`, `protected`, `map`) to `src/config.ts` and export `type TipId = keyof typeof TIPS`
- [x] 1.2 Bump `SAVE.format` from 6 to 7 in `src/config.ts`

## 2. Game triggers

- [x] 2.1 Add optional 5th constructor param `onTip?: (id: TipId) => void` to `src/Game.ts` and import `TipId`
- [x] 2.2 Add private `tipsFired = new Set<TipId>()` and `emitTip(id)` that fires once per session
- [x] 2.3 Add `checkTips()`: emit `shield` when `grid.shields.length > 0`, `protected` when a live armored block exists, `map` when `achievements.stats.sectorsCleared >= 1`
- [x] 2.4 Emit `bits` first then `checkTips()` in `start()`; call `checkTips()` in `advanceSector()` after generate and `recordSector()`; do not emit in `load()`

## 3. Save persistence

- [x] 3.1 Add `tips: string[]` to `SaveData` and `tips?: string[]` to `StoredSave` in `src/Save.ts`
- [x] 3.2 Extend `isValid` to accept formats 1-7 and normalize `tips` (array of strings, else `[]`) in `readSave`
- [x] 3.3 Update the save-format note in `AGENTS.md` to record format 7 (closed tip IDs)

## 4. UI tip card and queue

- [x] 4.1 Add tip state (`tipContainer`, `tipQueue`, `visibleTip`, `activeTipId`, `tipCloseTimer`) and `onTipClosed?` to `src/UI.ts`; import `TIPS`/`TipId`
- [x] 4.2 Implement `queueTip(id)` (dedupe against active and queued) and `drainTips()` (show at most one, build header with `TIP` label and `Close` button, `p.tip-text`, add `.tip-visible`)
- [x] 4.3 Implement `dismissTip()` (fade out, remove on `transitionend` with fallback, call `onTipClosed`, then re-drain after ~300 ms)

## 5. Markup and styling

- [x] 5.1 Remove the `<p class="hint">` from `index.html` and add `<div id="tip-container" class="tip-container" aria-live="polite">` inside `section.screen`
- [x] 5.2 In `src/style.css` remove `.screen .hint` and the `.hint,` shared selector, then add `.tip-container`/`.tip`/`.tip-visible`/`.tip-leaving`/`.tip-header`/`.tip-label`/`.tip-close`/`.tip-text` rules (absolute bottom-left, panel bg, 2 px border, hard shadow, pointer-events only on card)
- [x] 5.3 Add `.tip` to the `prefers-reduced-motion` block

## 6. Wiring

- [x] 6.1 In `src/main.ts` create `closedTips` from `saved?.tips`, pass the `onTip` callback to `Game`, set `ui.onTipClosed` to add and save
- [x] 6.2 Persist `tips: [...closedTips]` in `save()` and clear `closedTips` in `newGame()`

## 7. Docs and version

- [x] 7.1 Add subsection 4.6 Tips to `DESIGN.md` and update sections 4.5 and 5.3 to drop the static hint
- [x] 7.2 Run `npm version 0.16.0 --no-git-tag-version` and update the `README.md` changelog (0.16.0) and roadmap

## 8. Tests and verification

- [x] 8.1 Extend `tests/Save.test.ts` for tips round-trip, junk normalization, format 7 acceptance, and legacy formats 1-6
- [x] 8.2 Run `pnpm typecheck`, `pnpm test:run`, and `pnpm build`; confirm all pass
