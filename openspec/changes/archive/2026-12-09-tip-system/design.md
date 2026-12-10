## Context

The play area currently shows a static help paragraph below the canvas (`index.html`, `<p class="hint">` inside `section.screen`). Players ignore it, and it consumes vertical space that the canvas needs. The game already teaches achievements and sector progress through event callbacks: `Game` has no DOM access and reports state through `onStateChange`, `onSound`, and `onAchievement`. The toast component (`UI.showAchievement` / `drainToasts` / `dismissToast` and `.toast` styles) proves the callback + queue + transition pattern the tips need.

Constraints from `AGENTS.md` and `DESIGN.md`:
- Canvas drawing stays in canvas modules; all HTML reads/writes stay in `UI.ts`. `Game.ts` never imports `UI.ts`.
- Dark mode, hard edges, 2 px borders, hard offset shadows, VT323; no blur or pure black/white.
- Persistent fields require a `SAVE.format` bump plus `StoredSave`, `isValid`, and `readSave` normalization, while still accepting older formats.
- UI text in simple English, using "pulse" rather than "ball".

## Goals / Non-Goals

**Goals:**
- Replace the static help paragraph with a single, dismissible TIP card anchored bottom-left inside the play area.
- Teach four mechanics at the moment they become relevant: manual clicking, Shields, protected bits, and the RAM map.
- Show only one tip at a time from a duplicate-free FIFO queue, with a short pause after closing.
- Remember closed tips across sessions and keep old saves working.
- Document the tip component in `DESIGN.md`.

**Non-Goals:**
- No tips beyond the four listed, no analytics, no settings to re-enable tips (a full reset clears history).
- No canvas rendering of tips; tips are DOM, consistent with toasts.
- No new dependencies or runtime libraries.
- No change to gameplay balance.

## Decisions

**Tip text lives in `config.ts`.** Add a `TIPS` constant keyed by tip id (`bits`, `shield`, `protected`, `map`) and derive `export type TipId = keyof typeof TIPS`. Rationale: `AGENTS.md` says balance/content values live in `config.ts`; a typed key set prevents invalid ids and keeps English copy in one place. Alternative: text inside `UI.ts` — rejected because `Game` needs the id type to emit triggers.

**`Game` emits tip ids through a new callback.** Add optional 5th constructor param `onTip?: (id: TipId) => void`, mirroring `onAchievement`. A private `tipsFired = new Set<TipId>()` and `emitTip(id)` ensure each trigger fires at most once per session before the callback is invoked. Rationale: keeps the canvas/DOM separation intact; `Game` already owns the state that decides when a tip applies.

**Trigger sources.**
- `start()`: emit `bits` first, then `checkTips()`. Running `bits` first keeps it first in the queue on resumed games and ensures the start tip only appears when entering the play board, never behind the menu or intro.
- `checkTips()`: `shield` when `grid.shields.length > 0`; `protected` when `grid.blocks.some(b => b.armored && b.alive)` (protected bits start at sector 3, so this naturally only fires then); `map` when `achievements.stats.sectorsCleared >= 1`.
- `advanceSector()`: call `checkTips()` after `grid.generate()` and `achievements.recordSector()`, so completing the first Cell emits `map` and entering sector 3 emits `protected`.
- `load()`: no emission; `start()` covers restored state.

**`UI` owns the queue and DOM.** Add `tipContainer = byId('tip-container')`, `tipQueue: TipId[]`, `visibleTip`, `activeTipId`, `tipCloseTimer`, and a public `onTipClosed?: (id: TipId) => void`. `queueTip(id)` dedupes against the active id and the queue, then calls `drainTips()`. `drainTips()` shows at most one card (shift, build `div.tip` with `role="status"`, header span `TIP` + `Close` button, `p.tip-text`), adds `.tip-visible` on the next frame. `dismissTip()` fades out, removes the node on `transitionend` (with a fallback timeout), calls `onTipClosed(id)`, then `setTimeout(drainTips, 300)`. Rationale: copies the proven toast queue pattern and keeps the ~300 ms gap requirement.

**Persistence via a new save field.** `SaveData`/`StoredSave` gain `tips: string[]`; bump `SAVE.format` 6 → 7; `isValid` accepts formats 1-7; `readSave` normalizes `tips = Array.isArray(raw.tips) ? raw.tips.filter(x => typeof x === 'string') : []`. `main.ts` holds `closedTips = new Set<string>(saved?.tips ?? [])`, passes an `onTip` that skips already-closed ids and calls `ui.queueTip(id)`, sets `ui.onTipClosed` to add the id and `save()`, persists `tips: [...closedTips]` in `save()`, and clears the set in `newGame()`. Rationale: matches `AGENTS.md` migration rules and keeps `Save.ts` the only `localStorage` user.

**Styling: new `.tip*` rules.** `position:absolute; left:12px; bottom:12px; z-index:10; width:min(320px, calc(100% - 24px)); pointer-events:none` on the container with `pointer-events:auto` on the card only, so the tip does not block canvas input around it. Panel background, 2 px `--border`, `3px 3px 0 --shadow`, `TIP` label in `--accent`, `Close` button matching compact button rules, `translateY(12px)` + opacity fade over 0.25 s, and inclusion in the `prefers-reduced-motion` block. Remove the old `.hint` rules and the `<p class="hint">` markup.

**Migration.** Saving happens immediately when a tip is closed and on the existing interval/page-hide triggers. Because old formats are still accepted and tips default to `[]`, existing players simply begin seeing tips they have not closed.

## Risks / Trade-offs

- Tips overlapping the toasts: toasts are top-right and tips bottom-left, so they do not collide; both are inside `section.screen`. → Keep both containers absolute within the same section and verify at narrow widths.
- Pointer blocking: an absolute card could intercept canvas clicks. → `pointer-events:none` on the container, `auto` only on `.tip`.
- Transition end not firing (reduced motion or interrupted): a stuck card would block the queue. → Use a fallback timeout alongside `transitionend`, and re-drain after the 300 ms pause.
- Trigger missed when a saved game is resumed mid-sector: `load()` does not emit. → `start()` emits `bits` then `checkTips()`, which inspects the restored grid and counters.
- Duplicate triggers within a session: `tipsFired` guards `Game`, and `queueTip` dedupes `UI`. → Both layers are intentional.
- Old saves rejected if the format array is not extended: → Update `isValid` to include 7 and test legacy formats.

## Migration Plan

1. Land code and content together (config, Game, Save, UI, main, HTML, CSS).
2. Bump the version to `0.16.0` and document the format 7 change in `AGENTS.md`/`README.md`.
3. Rollback: revert the files and the version; saves written as format 7 would be unreadable by the old code, so a rollback should also restore the previous save format handling. No external services or data stores are involved.

## Open Questions

None blocking. The two prior decisions are settled: the start tip fires in `Game.start()`, and tips close only via the `Close` control (a full reset clears closed-tip history).
