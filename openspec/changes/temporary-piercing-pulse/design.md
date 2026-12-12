## Context

The game is an idle/incremental Breakout variant (`Game.ts` loop/state, `Shop.ts` upgrade logic, `UI.ts` DOM, `Save.ts` only localStorage). Pulses are the only moving damage source; permanent upgrades live in `UPGRADES` in `src/config.ts`. Current state:
- `piercingPulse` is a permanent general upgrade (800, growth 2.4, max 5) that adds a fixed piercing pulse via `Shop.ts -> Game.addPulse('piercing')`.
- Pulses persist across sectors; `Game.advanceSector()` resets positions and generates the next grid but does not remove pulses.
- `piercingPulseDamage` is uncapped (`maxLevel: Infinity`) while protected bits cap at `MAX_BLOCK_HEALTH = 6`, so damage above 6 gives no benefit.
- `Save.format` is 8; saves 1-8 are accepted and migrated by name/normalization helpers.
- `Full Spec` (`Achievements.ts`) checks that every permanent upgrade in `UPGRADES` has `level >= 1`.
- Shop UI groups permanent upgrades by `general/normal/blast/piercing`.

Constraints: follow AGENTS.md (English in project, config constants, no ball naming, canvas/DOM separation, no new deps, version bump on feature delivery). The user confirmed the three provisional decisions in this proposal.

## Goals / Non-Goals

**Goals:**
- Make Piercing Pulse a repeatable per-sector CPU Cycles sink without breaking idle play.
- Keep temporary pulses compatible with existing piercing stat upgrades and pulse-count achievements.
- Remove dead Piercing Damage levels and migrate old saves fairly.
- Keep the change small and local to existing modules.

**Non-Goals:**
- Hide Blast/Piercing upgrades until unlocked.
- General rebalance of permanent prices, sector income, or shields.
- New pulse types or new sound effects beyond existing sound names.

## Decisions

### 1. Separate temporary item config from permanent `UPGRADES`
- Decision: Add a `TEMPORARY_ITEMS` (or equivalent) config block in `config.ts` for `piercingPulse` with `basePrice: 400`, `growth: 1.35`, `sectorLimit: 3`, and keep permanent upgrades in `UPGRADES`.
- Rationale: Temporaries have different lifecycle/price rules than permanent upgrades; mixing them would complicate `Shop.getItems()`, `Full Spec`, and save/load.
- Alternatives: Keep in `UPGRADES` with a `temporary` flag. Rejected because it leaks special cases into every upgrade loop and risks Full Spec regressions.

### 2. Sector-scoped price and count
- Decision: Track `temporaryPiercingBoughtThisSector` in `Game` (runtime only). Price for next buy = `floor(basePrice * growth ** temporaryPiercingBoughtThisSector)`. Buying increments the counter and spawns one piercing pulse. Counter resets on sector advance.
- Rationale: Matches "se puede comprar varias veces en el mismo sector" and the confirmed growth/limit; no save-field needed for the counter.
- Alternative: Global escalating price. Rejected because it becomes unaffordable and stops being a per-sector sink.

### 3. Temporary pulse lifetime
- Decision: Mark spawned pulse objects with `temporary: true` (or equivalent pulse metadata owned by `Game`/pulse creation path). On `advanceSector()`, remove only temporary piercing pulses, then reset/reposition remaining permanent pulses as today. Also reset the per-sector temporary counter.
- Rationale: Clear lifetime rule ("disappear when sector is cleared / next sector starts") with minimal state.
- Alternative: TTL timer. Rejected; not requested and harder to reason about in idle.

### 4. Auto-buy buys exactly 1 per new Cell
- Decision: Store `autoBuyPiercing: boolean` (saved). When a new sector starts, if enabled, attempt exactly one temporary purchase if under sector limit and enough cycles; otherwise do nothing. Auto-buy does not loop to the limit.
- Rationale: Confirmed by user; predictable and avoids draining all cycles.
- Alternative: Buy up to limit/affordable. Rejected by product decision.

### 5. Piercing Damage cap
- Decision: Set `piercingPulseDamage.maxLevel = 5` (damage = 1 + level => 6 max). Shop buy logic already respects `maxLevel`; UI shows maxed.
- Rationale: `MAX_BLOCK_HEALTH` is 6, so higher damage has no effect.
- Alternative: Keep uncapped but hide. Rejected; dead levels remain in saves.

### 6. Save v9 migration with exact geometric refunds
- Decision: Bump `SAVE.format` to 9 (accept 1-9). For saves <= 8:
  - If `piercingPulse` level > 0 exists in saved upgrades, refund `sum_{i=0}^{level-1} floor(800 * 2.4^i)` into CPU Cycles and remove the key.
  - If `piercingPulseDamage` level > 5, refund `sum_{i=5}^{level-1} floor(220 * 2.2^i)` and clamp level to 5.
  - Set `autoBuyPiercing = false` when missing.
  Migration runs in `Save.ts` normalization/migration path; result is clamped to safe numbers.
- Rationale: Exact geometric sum is deterministic and fair; confirmed by user.
- Alternative: Flat refund / convert to temporary purchases. Rejected as less fair and ambiguous.

### 7. Shop UI structure
- Decision: Add a `Temporaries` section in the Shop tab rendered after permanent groups (or in a clearly separated block) using existing shop card/button/toggle styling tokens and pixel-art rules from `DESIGN.md`. The row shows name, effect ("+1 piercing pulse this Cell"), price, bought-this-Cell/limit, and an Auto-buy toggle. No new visual language.
- Rationale: Keeps separation clear without adding a new tab.
- Alternative: Inline in Piercing group. Rejected because temporary lifecycle differs.

## Risks / Trade-offs

- [Old saves with many piercing levels] -> Large refund is intentional (exact geometric sum); costs are already exponential so value is bounded.
- [Auto-buy surprises players] -> Default off, explicit toggle label/state persisted, buys only 1.
- [Temporary pulses interact with pulse-count achievements] -> Intended; count uses active `pulses.length`.
- [Full Spec regression] -> `Full Spec` must continue to iterate only `UPGRADES`; add/keep test coverage.
- [UI clutter in shop] -> Separate small section with one row + toggle, same tokens.

## Migration Plan

1. Add config/types/save fields and migration (format 9) first, keeping load tolerant.
2. Update shop/game runtime for temporary purchase, lifetime, and auto-buy.
3. Update UI/i18n.
4. Add tests for migration, purchase/lifetime, auto-buy, and achievements.
5. Run `pnpm typecheck`, `pnpm test:run`, `pnpm build`.
6. Rollback strategy: revert code; format 9 saves remain loadable only after this change ships, so avoid writing v9 until feature is complete.

## Open Questions

- None blocking (price/limit/auto-buy/refund confirmed by user).
