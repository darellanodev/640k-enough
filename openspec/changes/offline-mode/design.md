## Context

A saved run freezes when the page closes: `Save.ts` stores the full run every 5 seconds and on page hide, but there is no record of when the player left and no way to resume time. The game already knows the active pulse stats, sector health rules, shield cost and bit rewards, so an offline estimate can reuse those numbers without simulating the canvas.

This change adds a pure calculation module, a save timestamp and a blocking summary modal. It keeps the existing save chain working for all old formats and does not touch shop, prestige or economy balance beyond the new constants.

## Goals / Non-Goals

**Goals:**
- Estimate offline bits, sectors and CPU Cycles deterministically from the permanent pulse setup.
- Persist the last visible timestamp and apply progress once, on CONTINUE GAME.
- Clamp progress at the 8 hour cap and at the 640 KB / 10,240 sector end.
- Show a clear pixel-art summary and let the player collect the result.
- Keep saves without a timestamp safe: no offline time, no errors.

**Non-Goals:**
- No prestige, statistics or settings work (0.23.0).
- No shop items that change offline cap or efficiency.
- No background tab progress without a reload.
- No simulation of shields, pins, blast bursts or temporary piercing pulses; the model estimates their time cost.
- No offline autobuy of temporary pulses.

## Decisions

### 1. Pure module `src/Offline.ts` (no DOM)

`calculateOffline(elapsedSeconds, input)` returns `OfflineResult | null`. It is pure, testable and does not import canvas, UI or save code.

```ts
export interface OfflinePulse {
  type: 'normal' | 'explosive';
  speed: number;
  damage: number;
  radius: number;
}

export interface OfflineInput {
  sector: number;
  remainingBits: number;
  bitsLeft: number;
  pulses: OfflinePulse[];
}

export interface OfflineResult {
  elapsedSeconds: number;
  appliedSeconds: number;
  capped: boolean;
  bitsCleared: number;
  sectorsCleared: number;
  cyclesEarned: number;
  finalSector: number;
  bitsLeft: number;
  partialBits: number;
  finished: boolean;
}
```

Rules:
- Return `null` when `elapsedSeconds < OFFLINE.minSeconds`, `elapsedSeconds <= 0`, no permanent pulses, or `bitsLeft <= 0`.
- `appliedSeconds = min(elapsedSeconds, OFFLINE.maxHours * 3600)`; `capped` is true when the cap is reached.
- Hit rate per permanent pulse: `(speed / OFFLINE.hitSpacing) * sizeFactor`, where `sizeFactor = 1 + ((radius - PULSE.radius) / PULSE.radius) * OFFLINE.sizeWeight`.
- Damage per second: sum of `hitRate * damage`, with explosive pulses multiplied by `OFFLINE.blastFactor`.
- Average damage per hit: hit-rate weighted mean damage of the permanent pulses (used to price shield pins).
- Sector health: `chance = sector < PROTECTED.firstSector ? 0 : min(PROTECTED.maxChance, PROTECTED.baseChance + (sector - PROTECTED.firstSector) * PROTECTED.chancePerSector)`; `tierHp = highest PROTECTED.healthTiers entry at or below sector` (1 if none); `extraHp = chance * (tierHp - 1)`.
- Shield cost in HP: average pins per plate `11` varies by plate size; multiply by `1` for the guaranteed first sector, otherwise `SHIELD.baseChance`, then by average damage. Shields add time, not bits.
- Cycles per cleared sector: `floor(512 * 2 * (1 + extraHp))`, because the mean bit reward is `(REWARD.zero + REWARD.one) / 2 = 2` and armor multiplies reward.
- Budget: `appliedSeconds * OFFLINE.efficiency * damagePerSecond` in HP.
- Spend budget on the current sector first, using `remainingBits` so a partly cleared sector costs proportionally less. Then clear full sectors until the budget or the end of the game.
- A partial final sector destroys `floor(remainingBudget / hpPerBit)` bits in scan order. Counting a sector as cleared requires its full HP cost.
- `bitsLeft` is clamped to `max(0, input.bitsLeft - bitsCleared)`, and `finalSector` never passes `TOTAL_SECTORS`.

`formatDuration(seconds)` returns compact text such as `2h 15m`, `45m` or `30s`. It is shared by the UI and tests.

Alternative considered: simulate real pulses on the grid with fixed time steps. Rejected: slow, non-deterministic across upgrades, and it would need shield and blast behavior with no visible benefit.

### 2. Config block `OFFLINE`

Add to `src/config.ts`:

```ts
export const OFFLINE = {
  minSeconds: 60,
  maxHours: 8,
  efficiency: 0.65,
  hitSpacing: 24,
  sizeWeight: 0.35,
  blastFactor: 1.35,
};
```

All balance stays in `config.ts`; `Offline.ts` only reads it.

### 3. Save format 11 with a visible-only timestamp

- Add `lastSeenAt: number | null` to the stored save and to `LoadedSave`.
- `writeSave` persists `lastSeenAt` only while `document.visibilityState` is `'visible'` (or when `document` is absent, as in tests). A hidden autosave keeps the previous timestamp, so leaving the page does not erase offline time.
- `readSave` accepts formats 1..11. Missing or invalid `lastSeenAt` loads as `null`: the run loads normally with zero offline time.
- `isValid` accepts format 11 and optionally validates `lastSeenAt` as a positive finite number.

Alternative considered: use `Date.now()` at every save. Rejected: the pagehide save would record the moment of leaving, not the moment the player was last active, and background autosaves would reset the offline window.

### 4. Game application without simulation

Add to `Game.ts`:
- `getOfflineInput()` exposes sector, `grid.remaining`, `state.bitsLeft` and the permanent pulse entries (`temporary === false`, normal/explosive only).
- `applyOffline(result)` sets `offlinePending = true`, destroys bits with a new `Grid.forceClear(count)` helper that clears shields and destroys the first living blocks in scan order, advances sectors directly (records sectors, regenerates the grid), adds cycles, records bit/cycle stats, recomputes `bitsLeft` and `finished`, and resets permanent pulse positions when a sector changed.
- `finishOffline()` clears `offlinePending` and runs the normal achievement check, so toasts appear only after COLLECT.
- `checkAchievements` returns early while `loading || offlinePending`.

`applyOffline` never calls `advanceSector`, `collect`, sound callbacks, effects or `autoBuyTemporaryPiercing`. It ignores temporary pulses and does not spend cycles.

### 5. Flow in `main.ts`

```
TITLE SCREEN
  └─ CONTINUE GAME
       ├─ game.load(saved)
       ├─ shop.load(saved.levels)
       ├─ game.reconcileAchievements(...)
       ├─ elapsed = Date.now() - saved.lastSeenAt
       ├─ result = calculateOffline(elapsed, game.getOfflineInput())
       ├─ ui.closeTitleScreen()
       ├─ if result:
       │    game.applyOffline(result)
       │    gameStarted = true
       │    game.pause()
       │    ui.openOffline(result)
       │    refresh()
       └─ else: startGame(); save()
```

On COLLECT: `ui.closeOffline()`, `game.finishOffline()`, `startGame()` (resumes), `refresh()`, `save()`.

`gameStarted` becomes true before showing the modal so the pause is meaningful and the save after COLLECT is allowed. The loop only starts on COLLECT.

### 6. Modal design

Add a native `<dialog id="offline" class="offline">` after the title screen, following the intro and memory-map dialog pattern:

- `offline-panel`: `--panel` background, 3px `--border`, 6px hard offset shadow, no radius.
- Kicker in accent, title in VT323.
- Elapsed line built with `formatDuration`; append the localized "max reached" note when `capped`.
- Three stat rows: bits cleared, sectors cleared, CPU Cycles earned, using large cyan values and muted uppercase labels.
- One full-width COLLECT button (RECOGER in Spanish).
- `cancel` event is prevented, so Esc does not close it; the backdrop has the standard `rgba(7,10,14,0.78)` color.
- Reduced motion and keyboard focus follow existing modal behavior.

UI gets `bindOffline(onCollect)`, `openOffline(result)` and `closeOffline()`. New EN/ES keys live under `offline` in `i18n.ts`, written as UTF-8 without BOM.

## Risks / Trade-offs

- The model approximates shields, blast area damage and bounces; the efficiency factor keeps it below real play. → Keep all weights in `config.ts` for tuning and test the boundaries.
- A hidden tab can stay open for hours without gaining offline progress until reload. → Accepted; the feature is defined as load-time only.
- Applying many sectors in one loop could be heavy at the cap with strong upgrades. → The loop is bounded by 10,240 sectors, uses no objects per iteration and only touches grid blocks when a sector is cleared.
- Old saves have no timestamp, so the first update gives no gift. → Explicitly intended; documented in README.
- Offline sector jumps skip shield gameplay. → The estimated shield cost is charged in HP before bits are applied, and the visual shields are cleared for the sectors that offline progress touched.

## Migration Plan

1. Raise `SAVE.format` to 11 and accept 1..11.
2. Old saves load normally; `lastSeenAt` starts as `null` and the first visible save writes a timestamp.
3. No data is rewritten or lost; no rollback needed because older builds ignore the extra field.

## Open Questions

None. Values are provisional and easy to tune in `config.ts`.
