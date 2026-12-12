## Why

Piercing Pulse is a permanent upgrade that is exhausted quickly, and Piercing Damage can be bought past the point where it has any effect (protected bit max health is 6). This leaves little to spend CPU Cycles on during a long run and creates dead upgrade levels. Making Piercing Pulse a temporary, per-sector purchase adds a repeatable sink that fits the idle loop.

## What Changes

- Remove the permanent `piercingPulse` upgrade from the permanent shop upgrades.
- Add a temporary "Piercing Pulse" purchase that spawns one active Piercing Pulse for the current Cell (sector). It can be bought multiple times in the same Cell, up to a per-Cell limit, with a sector-scoped price.
- Temporary Piercing Pulses disappear when the sector is cleared / the next sector starts. They do not count toward the Extra Pulse limit or Extra Pulse price, but they do count as active pulses for pulse-count achievements.
- Add a `Temporaries` section in the Shop, visually separate from permanent upgrades, with an Auto-buy toggle for temporary Piercing Pulse. Auto-buy buys 1 temporary Piercing Pulse at the start of each new Cell when enabled and when enough CPU Cycles are available. The toggle state is saved.
- Cap `piercingDamage` at `maxLevel: 5` (max damage 6, equal to max protected bit health) to remove dead levels. Existing permanent Piercing upgrades (damage, speed, size) still apply to every temporary Piercing Pulse.
- Keep `Full Spec` based on permanent upgrades only (temporary purchases are not required).
- Bump save format to v9 and migrate saves from formats 1-8 without progress loss: refund old permanent `piercingPulse` levels by exact geometric sum, clamp/refund excess `piercingDamage` above 5, initialize `autoBuyPiercing` to false.
- Add English and Spanish i18n keys for the new shop section and control (UTF-8, no BOM).

## Capabilities

### New Capabilities
- `temporary-piercing-pulse`: Temporary per-sector Piercing Pulse purchases, Temporaries shop section, Auto-buy toggle, and v9 save migration for the old piercing upgrade state.

### Modified Capabilities
- `pulse-power`: Piercing Damage gains a real max level (5) instead of unlimited scaling past useful damage.

## Impact

- `src/config.ts`: remove permanent `piercingPulse` upgrade; add temporary item config (basePrice 400, growth 1.35, sectorLimit 3) and `piercingDamage` maxLevel 5; bump save format to 9.
- `src/types.ts` / `src/Pulse.ts` / `src/Game.ts`: mark temporary pulses, spawn on purchase, clear on sector advance, run auto-buy on new Cell.
- `src/Shop.ts`: expose temporary purchase/price/limit helpers and auto-buy state; keep permanent-upgrade logic separate.
- `src/UI.ts` / `index.html` / `src/style.css`: render Temporaries section and Auto-buy toggle with existing pixel-art tokens.
- `src/i18n.ts`: new EN/ES keys (UTF-8, no BOM).
- `src/Save.ts`: format 9 payload, migration/refunds from <=8, persist `autoBuyPiercing`.
- `src/Achievements.ts`: confirm `Full Spec` uses permanent upgrades only (no code change expected if it already iterates `UPGRADES`).
- `tests/`: new Vitest coverage for temporary purchase/lifetime, auto-buy, achievements, and v9 migration.
- `README.md` (and `DESIGN.md` only if a new visual control rule is documented): feature/version notes.
