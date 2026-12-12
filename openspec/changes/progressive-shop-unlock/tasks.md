## 1. Config and state

- [x] 1.1 Bump `SAVE.format` from 9 to 10 in `src/config.ts`
- [x] 1.2 Add a `piercingUnlocked` boolean to `Game` runtime state, default `false`, reset on New Game
- [x] 1.3 Set `piercingUnlocked = true` in `Game.buyTemporaryPiercing()` on the first purchase (includes auto-buy)

## 2. Shop visibility and guard

- [x] 2.1 Add `piercingUnlocked` to the `ShopGame` Pick in `src/Shop.ts`
- [x] 2.2 Add a helper that reports whether a group is unlocked (General/Normal always, Blast when `explosivePulse` level >= 1, Piercing when `piercingUnlocked`)
- [x] 2.3 Make `Shop.getItems()` return only items from unlocked groups
- [x] 2.4 Make `Shop.buy()` return `false` for a locked group before spending; keep `load()`/`apply()` able to restore saved levels

## 3. Save and migration

- [x] 3.1 Persist `piercingUnlocked` in `src/Save.ts` (`GameSave`/`SaveData`/`StoredSave`)
- [x] 3.2 Accept formats 1..10 in `isValid` and `readSave`
- [x] 3.3 For formats < 10, derive `piercingUnlocked` from Piercing levels > 0 or `autoBuyPiercing === true`

## 4. UI

- [x] 4.1 Store the `onBuy` handler and the last visible id set in `UI`
- [x] 4.2 Rebuild the shop list when the visible id set changes so unlocked groups appear; keep `updateShop` mutating rows otherwise
- [x] 4.3 Confirm locked groups show no heading (existing `createShop` skips empty groups)

## 5. Wiring

- [x] 5.1 Pass `piercingUnlocked` through the `ShopGame` view in `src/main.ts`
- [x] 5.2 Verify `refresh()` reflects unlock state and the temporary Piercing purchase updates the shop

## 6. Tests

- [x] 6.1 `tests/Shop.test.ts`: new game hides Blast and Piercing; Blast unlocks at `explosivePulse >= 1`; buy guard blocks a locked group
- [x] 6.2 `tests/Game.test.ts`: temporary Piercing purchase sets `piercingUnlocked` and it survives `advanceSector` clearing the pulse
- [x] 6.3 `tests/Save.test.ts`: round-trip of `piercingUnlocked`; migration from format 9 derives it from Piercing levels or `autoBuyPiercing`
- [x] 6.4 `tests/Achievements.test.ts`: Full Spec still requires level >= 1 in every permanent upgrade (unchanged)

## 7. Docs and release

- [x] 7.1 Update `README.md` how-to-play with progressive shop unlocking
- [x] 7.2 Update README roadmap (0.20.0 this feature; Offline progress -> 0.21.0; Prestige -> 0.22.0) and changelog
- [x] 7.3 Bump to 0.20.0 with `npm version 0.20.0 --no-git-tag-version`
- [x] 7.4 Run `pnpm typecheck`, `pnpm test:run` and `pnpm build`
