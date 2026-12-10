## Context

Protected bits cap at 6 health, so Pulse Damage above 6 currently adds nothing. Pulses deal their full `damage` on every block hit and always bounce on the first hit (unless Piercing), so extra damage never carries into a second bit. The change makes damage a physical reserve that lets a pulse break through several bits before it rebounds.

Relevant code: `src/Pulse.ts` (movement, collisions, block damage), `src/Game.ts` (pulse creation and damage updates), `src/config.ts` (upgrade table), `src/BitBlock.ts` (`health`, `damage()`), `src/Grid.ts` (`hit()`, `findCollision()`).

## Goals / Non-Goals

**Goals:**
- Make every extra point of Pulse Damage useful.
- Keep motion physical and intuitive: a pulse keeps going only while it has power left.
- Preserve Normal, Blast and Piercing semantics.
- No save format change; the reserve is runtime only.

**Non-Goals:**
- No new pulse type, UI text, or sound.
- No change to click damage or to `MAX_BLOCK_HEALTH`.
- No artificial per-wall reload rules.

## Decisions

- **Reserve on the pulse.** Add `remainingPower`, reset in `reset()`, and a `setDamage(damage)` that sets both `damage` and the reserve. `Game.addPulse` and `Game.setPulseDamage` call `setDamage` so buying damage mid-flight keeps the reserve in sync.
- **Current health, not max health.** Residual math uses `block.health` (remaining life), so wounded bits cost less power.
- **Unified hit resolver.** `resolveBlockHit` applies `amount = min(remainingPower, health)`, calls `grid.hit`, subtracts `amount`, fires `destroyed` or `armor`, then either keeps moving (destroyed with power left) or calls `replenish()` and returns "bounce".
- **Residual loop only for Normal/Blast.** The non-piercing branch of `moveAxis` loops `findCollision` while power remains; on a bounce it reverts the position and flips velocity, matching the old behavior. A guard bound prevents infinite loops; destroyed bits are skipped because they are no longer alive.
- **Blast unchanged in trigger.** Blast detonates whenever it directly breaks a bit, as today.
- **Piercing unchanged.** It still uses `breakBlock` (full damage, no bounce) and never touches the reserve.
- **Refill on bounces.** Call `replenish()` on wall reflection and Shield pin bounce, alongside the existing velocity flip.
- **Unlimited upgrade.** `pulseDamage.maxLevel = Number.POSITIVE_INFINITY`. `Shop.buy`, `getItems` (MAX label) and `load` clamp all keep working because `level >= Infinity` is never true; `growth: 2` keeps prices self-limiting.
- **Versioning.** PATCH bump to 0.17.1; the 0.18.0 roadmap row stays.

## Risks / Trade-offs

- **Very high damage clears long rows in one pass.** Intended; the exponential price keeps it earned. Mitigation: none needed, but balance can tune `growth`.
- **Combat feel could shift for early players.** With base damage 1 and bit health 1, behavior matches the old game (equal case bounces).
- **Loop cost on dense rows.** Bounded by the guard and by bits actually in the path; candidate checks stay local to nearby cells.
- **Blast may detonate more than once per flight** because it fires on each direct break, as today. Acceptable and unchanged.
- **Float growth price overflow at absurd levels.** Practically unreachable; documented as a non-issue.

## Migration Plan

No data migration. The reserve lives only in memory; saves are untouched and `SAVE.format` stays 7. Rollback is a code revert.

## Open Questions

- None blocking. The finite-vs-infinite cap and mid-flight refill were confirmed by the owner (unlimited; refill on purchase).
