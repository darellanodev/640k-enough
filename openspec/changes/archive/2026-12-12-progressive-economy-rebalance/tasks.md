## 1. Config constants

- [x] 1.1 Extra Pulse: keep `basePrice` 50 and `maxLevel` 49, lower `growth` from 1.6 to about 1.22 (full curve ~4M, opening prices 50/61/74)
- [x] 1.2 Speed upgrades (Normal, Blast, Piercing): raise `maxLevel` from 10 to 15 and raise `growth` so each is a mid-to-late goal, staggered Normal < Blast < Piercing
- [x] 1.3 Click Bonus: raise `maxLevel` from 10 to 20 and raise `growth`; Click Size: stretch via higher `basePrice`/`growth` (keep `maxLevel` 4, keep early price low)
- [x] 1.4 Size upgrades (Normal, Blast, Piercing): keep `maxLevel` 6, stretch via higher `basePrice`/`growth`, staggered Normal < Blast < Piercing
- [x] 1.5 Blast Pulse purchase (`explosivePulse`): stretch via higher `basePrice` and/or `growth`, keep `maxLevel` 5
- [x] 1.6 Piercing Pulse Damage: keep `maxLevel` 5, set `basePrice` about 1200 and growth about 2.4; Normal and Blast Damage stay unlimited
- [x] 1.7 Temporary Piercing Pulse: raise `basePrice` from 400 to the 800-1200 range (about 1000), keep `growth` 1.35 and `sectorLimit` 3
- [x] 1.8 Verify the sum of every finite-cap upgrade at max level is between 10M and 14M Cycles

## 2. Economic simulation tests

- [x] 2.1 `tests/Shop.test.ts` or a new `tests/Economy.test.ts`: opening agility — starting achievements fund the first level of Extra Pulse, Normal Speed, Normal Damage, Click Size, and Click Bonus at their low base prices
- [x] 2.2 Economic test: total cost of all finite-cap upgrades is between 10M and 14M, and per-type totals increase General -> Normal -> Blast -> Piercing
- [x] 2.3 Economic test: Extra Pulse full curve (49 levels) is below total run income (~48M) and its early prices are 50/61/74
- [x] 2.4 Economic test: caps — Speed `maxLevel` 15, Click Bonus 20, Size 6, Piercing Damage 5 with base about 1200/growth about 2.4, Normal/Blast Damage unlimited
- [x] 2.5 Economic test: Temporary Piercing Pulse `basePrice` between 800 and 1200, growth 1.35, sectorLimit 3

## 3. Save compatibility

- [x] 3.1 Confirm `SAVE.format` stays 10 (no bump) and formats 1..10 still load; no change needed in `src/Save.ts`
- [x] 3.2 `tests/Save.test.ts`: loading a save with a level above a lowered cap clamps to the new `maxLevel` without error; a level below a raised cap is kept (update for the raised Speed/Click Bonus caps)

## 4. Docs and release

- [x] 4.1 Update `README.md` how-to-play with a short balance note (upgrades now span the whole run; first minutes stay cheap)
- [x] 4.2 Update README roadmap: mark 0.21.0 done (this feature), Offline progress -> 0.22.0, Prestige -> 0.23.0; add changelog `### 0.21.0`
- [x] 4.3 Bump to 0.21.0 with `npm version 0.21.0 --no-git-tag-version`
- [x] 4.4 Run `pnpm typecheck`, `pnpm test:run` and `pnpm build`

## 5. Victory condition

- [x] 5.1 The early game (first 3 minutes) feels as agile as 0.20.0, capped upgrades last until sectors 3000-7000+, Extra Pulse level 49 is reachable within run income, and all saves 1..10 still load
