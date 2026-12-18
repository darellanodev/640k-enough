# Tasks

## 1. Zero-pulse start and first pulse price

- [x] 1.1 Set `INITIAL_STATE.pulses` to `0` in `src/config.ts` so new games, reset runs and reboots start without active pulses.
- [x] 1.2 Set `extraPulse.basePrice` to `20` in `src/config.ts` so the first Normal Pulse is reachable with a few manual clicks.
- [x] 1.3 Keep the free base pulse granted when entering Cell, Chip and Bank tiers, and keep the bit-tier load path rebuilding saved pulses through `shop.load`.

## 2. Shop naming in English and Spanish

- [x] 2.1 Rename the `extraPulse` visible name to `Normal Pulse` (EN) and `Pulso normal` (ES) without changing its id or description.
- [x] 2.2 Shorten nested shop sub-upgrade names to `+ Damage`, `+ Speed`, `+ Size` (EN) and `+ DaÃ±o`, `+ Velocidad`, `+ TamaÃ±o` (ES) across Normal, Blast, Piercing, Cell, Chip and Bank groups, keeping descriptions and keys unchanged.

## 3. Update tests

- [x] 3.1 Update `tests/Economy.test.ts` opening prices and Extra Pulse price assertions for base price 20.
- [x] 3.2 Update `tests/Game.test.ts` temporary pulse achievement test for 0 starting pulses and add coverage for the new run state.
- [x] 3.3 Check `tests/Shop.test.ts` for any affected pulse counts, names or price expectations and adjust only where the behavior changed.

## 4. Version and documentation

- [x] 4.1 Bump the version to `0.28.5` in `package.json` and `package-lock.json`.
- [x] 4.2 Update `README.md` version, changelog and roadmap notes, and any gameplay text that still says the game starts with one pulse or uses the old shop labels.
- [x] 4.3 Review related docs/specs wording for zero-pulse start and shortened shop labels, then validate the OpenSpec change.

## 5. Verification

- [x] 5.1 Run `pnpm typecheck`.
- [x] 5.2 Run `pnpm test:run` and fix any failing tests.
- [x] 5.3 Run `pnpm build`.
- [x] 5.4 Run `openspec validate shop-pulse-naming-and-zero-start --strict` and mark tasks complete.
