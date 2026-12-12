## Context

Current state (v0.17.x codebase): `config.ts` defines 7 permanent upgrades including global `pulseSpeed` and `pulseDamage` (`SPEED_PER_LEVEL`, `DAMAGE_PER_LEVEL`, no damage cap). `Game.ts` stores one `pulseSpeed` and one `pulseDamage` and propagates them to all pulses on buy/init. `Pulse.ts` carries per-instance `radius` (fixed from `PULSE.radius`), `speed`, `damage`, and `remainingPower`; it moves in sub-steps (`ceil(distance / (radius / 2))`), refills reserve on bounces/damage set, and normal/blast use residual perforation while piercing ignores reserve and hits once per pass. `Shop.ts`/`UI.ts` render a flat upgrade list; `i18n.ts` has 7 upgrade entries. `Save.ts` is format 7 and migrates formats 1-7. `pulse-power` spec currently states "Pulse Damage upgrade" is unlimited; `achievements` Full Spec means one level in every upgrade.

Constraints from AGENTS/user: one feature, no consumables, constants in `config.ts`, no new visual pattern (reuse DESIGN.md tokens/borders), EN/ES UI text, keep `remainingPower`, save format bump with backward compat 1-7, no ZIPs.

## Goals / Non-Goals

**Goals:**
- Independent per-type progression for Normal, Blast, and Piercing pulses: Damage, Speed, Size (9 upgrades) plus existing Extra/Blast/Piercing unlock/Click upgrades as General.
- Per-type stats applied at pulse creation and when upgrades change; existing pulses of that type update consistently.
- Dynamic radius affects movement sub-steps, wall/block/Shield collisions, and canvas rendering without tunneling.
- Save format 8 migration preserves old global Speed/Damage by copying to all 3 types (clamped to target maxLevel) and sets new Size upgrades to level 0.
- Full Spec and shop/i18n reflect the expanded upgrade tree dynamically.

**Non-Goals:**
- Temporary/consumable Piercing Pulse or any consumables shop section.
- Changes to Shield/Pin behavior, bit patterns, base income, or sound effects.
- New visual patterns beyond existing shop row/header styles and tokens.

## Decisions

### 1) Upgrade model: replace globals with 9 typed upgrades
- **Decision:** Remove `pulseSpeed` and `pulseDamage` from `UPGRADES`. Add `normalDamage`, `normalSpeed`, `normalSize`, `blastDamage`, `blastSpeed`, `blastSize`, `piercingDamage`, `piercingSpeed`, `piercingSize`. Keep `extraPulse`, `explosivePulse`, `piercingPulse`, `clickSize`, `clickBonus` as General.
- **Rationale:** Makes progression/identity independent per type and keeps all balance data in `config.ts`.
- **Alternative considered:** Keep globals as hidden multipliers. Rejected because it conflicts with "independent progression/identity per pulse type".

### 2) Per-type stat config with conservative size cap
- **Decision:** Add per-type config blocks (or tables) in `config.ts` for base radius/speed/damage and per-upgrade `step`/`maxLevel`/cost curve. Size uses a small max level and conservative `maxRadius` cap (kept well below cell/gap sizes) so large pulses remain playable.
- **Rationale:** Centralizes balance and enforces the confirmed safety cap.
- **Caps (conservative):** `SIZE_MAX_LEVEL` small (e.g. 4), `MAX_PULSE_RADIUS` fixed constant; size step small (e.g. +1 px/level). Speed/Damage get per-type max levels where sensible (at least to allow migration clamp and balance); values chosen to preserve old max-equivalent for Normal/Blast/Piercing speed (old cap 10 -> maxLevel 10, same step) and keep Damage uncapped/high-capped per product decision (no hard cap required by pulse-power except price growth; but migration needs clamp target - use very high maxLevel/Infinity-safe handling consistently).
- **Alternative considered:** Unlimited size. Rejected due to collision/tunneling/readability risk.

### 3) Pulse owns type stats; Game propagates by type
- **Decision:** `Pulse` stores `type` and exposes setters/apply helpers for type stats (`setDamage`, `setSpeed`, `setRadius` as needed). `Game` computes current stats per type from Shop/config and applies to pulses of matching type (on creation, on buy, on load/reconcile). `remainingPower` continues to reset to full `damage` on damage set and on bounces (per pulse-power).
- **Rationale:** Minimal surface change; preserves existing pulse behavior.
- **Alternative considered:** Global multiplier in Pulse. Rejected; not independent.

### 4) Dynamic radius physics without tunneling
- **Decision:** Use radius in wall clamp, grid collision query, and block collision distance (`radius + halfBit`). Movement sub-step uses `stepSize = max(1, min(radius / 2, PULSE.radius / 2))` (or equivalent) so increasing radius never reduces sub-step count; keep existing `MAX_DELTA_TIME`/step loop. Also cap radius by `MAX_PULSE_RADIUS`.
- **Rationale:** Directly satisfies the confirmed safety rule and prevents tunneling/regressions.
- **Alternative considered:** `radius / 2` only. Rejected because larger radius would reduce steps.

### 5) Rendering scales with radius
- **Decision:** `drawPulse`/`PixelArt` renders the pulse sprite/shape scaled to `radius * 2` (or uses radius directly) with existing dark pixel-art palette; no smoothing. Blast explosion remains 3x3 grid cells.
- **Rationale:** Visual matches physical radius; keeps pixel-art pillar.

### 6) Shop grouping in UI only
- **Decision:** Keep `Shop` logic generic over `UPGRADES`. Add a small group metadata map/order in `config.ts` or `UI.ts` (data-only in config preferred) for `General/Normal/Blast/Piercing`; `UI` renders group headers and rows using existing `.shop-*`/panel styles and tokens. `i18n` adds group labels + 9 upgrade names/descriptions.
- **Rationale:** Clear organization with no new visual pattern.
- **Alternative considered:** New card/tab pattern. Rejected by confirmation.

### 7) Save format 8 migration (confirmed)
- **Decision:** Bump `SAVE.format` to 8. Accept 1-8. For format < 8, read legacy `pulseSpeed`/`pulseDamage` levels (including old key forms already supported) and copy them into `normal/blast/piercing` speed/damage upgrades, clamped to each target `maxLevel`. Set all new `*Size` upgrades to level 0. Keep existing migration behavior (v1 regeneration, extraBall->extraPulse mapping, etc.). Unknown/missing values normalize safely.
- **Rationale:** Preserves player progress with no loss.
- **Alternative considered:** Reset to defaults. Rejected.

### 8) Full Spec remains dynamic
- **Decision:** No special-case list; `isAllUpgradesOwned()`/achievement evaluation continues to check every upgrade id in `UPGRADES` for level >= 1. Tests updated for expanded tree.
- **Rationale:** Matches existing dynamic design and acceptance criteria.

## Risks / Trade-offs

- [Large radius makes tight gaps harder / odd bounces] → Conservative `MAX_PULSE_RADIUS` cap and small max level; keep bounce reflection logic unchanged.
- [Bigger radius could tunnel if step size grows] → Sub-step uses `min(radius / 2, PULSE.radius / 2)` so steps never decrease; cap radius.
- [Save migration gives high levels to specialized types] → Intended per confirmation; clamp to per-upgrade maxLevel to avoid invalid state.
- [Shop becomes longer] → Group headers and existing compact row style; no new UI pattern.
- [Piercing/Blast semantics regress] → Keep type-specific rules (piercing ignores reserve/once-per-pass; blast detonates on break, explosion stays 3x3) and add tests.

## Migration Plan

1. Add config/types/i18n keys and new upgrade definitions.
2. Update Pulse/Game/Shop/UI/PixelArt for per-type stats and radius-safe physics.
3. Bump Save to format 8 with 7->8 migration + validation; keep 1-7 readable.
4. Update/add Vitest tests (Pulse, Save, Shop/Achievements, collision radius cases).
5. Run `pnpm typecheck`, `pnpm test:run`, `pnpm build`.
6. Update README changelog/upgrade description; update DESIGN.md only if a new visual shop pattern is introduced (not expected).
7. Rollback: revert change; format 8 saves would not be readable by older builds (standard for format bumps) but in-repo rollback during development is trivial.

## Open Questions

- None blocking (product decisions confirmed by user: blast size radius-only, 7->8 copy+clamp, grouped shop headers with existing tokens, safe sub-step + conservative max radius).
- Balance numbers (exact per-type base/cost/max) to be chosen in `config.ts` during implementation, respecting confirmed constraints.
