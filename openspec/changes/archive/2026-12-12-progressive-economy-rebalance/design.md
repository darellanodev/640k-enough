## Context

- The player earns roughly 41.8M CPU Cycles over an 8-hour run to sector 10,240, plus about 6.84M from achievements.
- Today all capped upgrades cost only ~140K Cycles total and are exhausted by sector 55-126 (first 10-15 minutes). For the rest of the run only Extra Pulse and the unlimited Damage upgrades are purchasable.
- `extraPulse` has `maxLevel` 49 and `growth` 1.6, so its final price is ~3.1e11, unreachable in practice. The `Overclocked` achievement requires 50 pulses total (1 initial + 49 Extra Pulse).
- `PULSE.maxRadius` is 12 and base radius is 6, so each Size level adds 1 radius but levels beyond 6 are mechanically useless unless `RADIUS_PER_LEVEL` changes (out of scope).
- Speed upgrades add 10% speed per level with no mechanical ceiling, so higher `maxLevel` meaningfully extends late-game value.
- `Shop.load()` clamps saved levels to the new `maxLevel`, so lowering caps never breaks existing saves; `Save.clampLevel()` already enforces `maxLevel`. No save format bump is needed.
- `pulse-power` requires Normal and Blast Damage to stay unlimited (no `maxLevel`).

Sources read: `src/config.ts`, `src/Shop.ts`, `src/Save.ts`, `src/Game.ts`, `openspec/specs/pulse-power/spec.md`, proposal.md (this change).

## Goals / Non-Goals

**Goals:**

- Stretch capped upgrade costs so completing every capped upgrade takes about 10-14M Cycles total, staggered General -> Normal -> Blast -> Piercing.
- Keep the first 3 minutes agile: early prices for Extra Pulse, Normal Speed, Normal Damage, Click Size, and Click Bonus stay low so achievements fund a dynamic start.
- Make Extra Pulse reachable within total run income (~48M) while keeping `maxLevel` 49 so `Overclocked` stays achievable.
- Make Piercing Damage a mid-to-late goal (`maxLevel` 5 kept, base ~1200, growth ~2.4) since max bit health is 6.
- Raise Speed `maxLevel` to 15 (Normal/Blast/Piercing) and Click Bonus `maxLevel` to 20.
- Stretch Blast Pulse purchase and Click Size through higher `basePrice` and `growth`.
- Keep Temporary Piercing Pulse a meaningful decision: raise `basePrice` to the 800-1200 range.
- Safe save loading: formats 1..10 keep working; saved levels above a new `maxLevel` are clamped silently.
- Add economic simulation tests asserting agile opening, capped total, and reachability within total income.

**Non-Goals:**

- New upgrades or pulse types.
- Prestige, Offline progress, or any new shop UI.
- Pulse/Shield/Grid mechanics beyond `config.ts` constants (`RADIUS_PER_LEVEL`, `SPEED_PER_LEVEL`, `DAMAGE_PER_LEVEL` stay unchanged).
- Save format bump (no `SAVE.format` change).
- Changing `pulse-power` damage behavior.

## Decisions

### 1. Use only `basePrice`/`growth`/`maxLevel` constants in `src/config.ts`

**Rationale:** AGENTS.md mandates balance numbers live in `config.ts`, and no UI or mechanics changes are needed. `Shop.getPrice()` already computes `floor(basePrice * growth ** level)`, so no code change is required beyond constants.

**Alternative considered:** Adding per-upgrade flat cost tables in `Game.ts`. Rejected — would require new data structures and contradicts the "balance constants only" scope.

### 2. Extra Pulse: keep `maxLevel` 49, lower `growth` from 1.6 to ~1.22

**Rationale:** `Overclocked` needs 50 pulses total, so `maxLevel` must stay 49. Keeping `basePrice` 50 preserves the agile opening (L1=50, L2=61, L3=74). Lowering `growth` to 1.22 brings the full curve to ~4M instead of 8.4e11, making all 49 levels reachable within total income.

**Alternative considered:** Lowering `maxLevel` to ~30. Rejected — would make `Overclocked` unreachable.

### 3. Size upgrades keep `maxLevel` 6; stretch via `basePrice`/`growth`

**Rationale:** Radius is capped at 12 (base 6, +1 per level), so only 6 levels are usable. Raising `maxLevel` beyond 6 would sell mechanically useless levels, violating the "no mechanics changes" scope. Stretch through higher prices instead, staggered Normal < Blast < Piercing.

**Alternative considered:** Raising `RADIUS_PER_LEVEL` or `PULSE.maxRadius`. Rejected — out of scope, requires `Pulse.ts` changes.

### 4. Speed upgrades: `maxLevel` 10 -> 15, higher `growth`

**Rationale:** Speed has no mechanical ceiling (+10%/level), so extra levels are meaningful late-game. Raising `maxLevel` to 15 and `growth` makes each Speed line a mid-to-late goal.

**Alternative considered:** Keeping maxLevel 10 with extreme growth. Rejected — would price players out before they feel progression.

### 5. Click Bonus: `maxLevel` 10 -> 20, higher `growth`

**Rationale:** Click Bonus has no mechanical ceiling, so extra levels extend late-game clicking value without mechanics changes.

### 6. Piercing Damage: keep `maxLevel` 5, `basePrice` ~1200, growth ~2.4

**Rationale:** Max bit health is 6, so damage beyond 6 adds no value against bits. Keeping max at 5 avoids useless levels while the higher curve makes it a mid-to-late purchase. Normal and Blast Damage stay unlimited per `pulse-power`.

### 7. Temporary Piercing Pulse: `basePrice` 400 -> ~1000

**Rationale:** A base around 1000 keeps it affordable in mid sectors (50-200) but meaningful as a decision; growth 1.35 stays so repeated purchases within a Cell get more expensive.

### 8. Save compatibility without format bump

**Rationale:** Only balance constants change, not save shape. `Shop.load()` clamps `min(saved, maxLevel)`, so existing saves load safely even if a saved level exceeds a lowered cap. No `SAVE.format` bump is required.

## Risks / Trade-offs

[Size levels beyond 6 are mechanically useless] → Keep `maxLevel` 6; stretch via price only. Players can't buy useless levels.

[Extra Pulse at growth 1.22 may still feel too cheap late-game] → Total ~4M is well within ~48M income; acceptable stretch target. If later data shows it's too fast, tune `growth` down slightly (min 1.2 keeps L49 affordable).

[Speed maxLevel 15 may make pulses too fast late-game] → +10%/level compounds but speed only affects travel time, not damage or collisions. Acceptable; gameplay impact is modest.

[Capped total 10-14M is a soft target, not enforced] → Tests assert the target range; final balance can be tweaked post-release without code changes.

[Format<10 saves with old high levels clamp silently] → `Shop.load()` already clamps; no player-facing warning needed since levels restore to the new cap.

## Migration Plan

- Edit `src/config.ts` constants only (no format bump, no migration code).
- `Shop.load()` and `Save.clampLevel()` already handle saved levels above new caps.
- Rollback: revert `config.ts` constants; saves load fine either way since caps only clamp upward-saved levels.
