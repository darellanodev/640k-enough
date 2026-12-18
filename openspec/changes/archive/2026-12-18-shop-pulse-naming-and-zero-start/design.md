## Context

New runs currently begin with one active pulse, and `extraPulse` costs 50 Cycles. The Shop also names every nested sub-upgrade with its pulse type (`Normal Damage`, `Blast Speed`, `Cell Size`, and so on), which repeats the parent card and is harder to scan. This change starts a fresh run with no active pulses and shortens nested labels while keeping saves compatible.

## Goals / Non-Goals

### Goals
- Start every new run, reset and reboot with 0 active pulses in the `bit` tier.
- Price the first `extraPulse` at 20 Cycles so the first pulse arrives after roughly 20 manual clicks.
- Keep the free base pulse when entering the `cell`, `chip` and `bank` tiers.
- Rename the `extraPulse` display name to `Normal Pulse` / `Pulso normal`.
- Shorten every nested pulse sub-upgrade label to `+ Damage` / `+ Speed` / `+ Size` (or `+ Daño` / `+ Velocidad` / `+ Tamaño`).
- Keep internal upgrade ids, save keys, descriptions, `SAVE.format` 14, and existing unlock rules.

### Non-Goals
- No new upgrade types, shop sections, UI layout or CSS changes.
- No save format change or migration.
- No change to pulse physics, damage, speed or size mechanics.
- No change to tier unlock requirements or architecture costs.

## Decisions

- Set `INITIAL_STATE.pulses` to `0` in `src/config.ts`. All new-game paths already build pulses from `INITIAL_STATE.pulses`: the field initializer, `Game.resetRun`, the `bit` branch of `Game.load`, and `debugSetTier('bit')`. Offline progress already returns `null` when there are no pulses.
- Keep `Game.enterTier` and the non-bit `load` branch unchanged: they still create exactly one free pulse for the new tier, as specified by `architecture-tiers`.
- Lower `extraPulse.basePrice` from `50` to `20` and keep `growth: 1.22`, `maxLevel: 49`. Early prices become `20, 24, 29` Cycles. Other upgrade prices stay untouched.
- Change only display `name` values in `src/i18n.ts` for `extraPulse` and every nested sub-upgrade. Descriptions stay type-specific (`+1 normal pulse damage`, etc.), and keys/ids stay unchanged.
- Old saves do not store the pulse count. A saved `bit` tier run with `extraPulse` level 0 now loads with 0 pulses; a run with level N loads N pulses. `SAVE.format` stays 14.
- Update unit tests whose expectations depend on the opening price or starting pulse count, including the temporary Piercing Pulse achievement test that needs one extra pulse source before reaching two total pulses.

## Risks / Trade-offs

- A fresh bit board has no moving pulse until the player buys the first one. Manual clicking destroys bits and earns Cycles, so the first `extraPulse` at 20 Cycles is reachable quickly. Existing intro/help wording that implies a starting pulse should be reviewed and adjusted if it conflicts.
- Old bit saves created before this change with `extraPulse` level 0 load with no active pulse. The player can buy the first `extraPulse` for 20 Cycles; no migration is needed.
- Short labels rely on the existing nested indentation to show which pulse type they belong to. Descriptions keep the full type name for accessibility and clarity.
