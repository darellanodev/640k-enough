## 1. Pulse power reserve

- [x] 1.1 Add `remainingPower` field to `Pulse` (init `PULSE.damage`) and reset it in `reset()`
- [x] 1.2 Add `setDamage(damage)` that updates `damage` and refills `remainingPower`
- [x] 1.3 Add private `replenish()` setting `remainingPower = damage`
- [x] 1.4 Refill on Shield pin bounce and on both wall bounces in `moveAxis`

## 2. Residual hit resolution

- [x] 2.1 Add `resolveBlockHit(block, grid, events)`: apply `min(remainingPower, block.health)`, subtract, fire `destroyed`/`armor`, return keep-moving vs bounce
- [x] 2.2 Replace non-piercing single-hit branch with a bounded loop that keeps moving while power remains and reverts + flips velocity only on bounce
- [x] 2.3 Trigger `blast()` for Blast pulses on each directly broken bit inside the loop
- [x] 2.4 Leave Piercing branch and `breakBlock`/`blast` using full damage with no reserve use

## 3. Game wiring

- [x] 3.1 Use `pulse.setDamage(this.pulseDamage)` in `addPulse`
- [x] 3.2 Update `setPulseDamage` to call `p.setDamage(damage)` for every live pulse

## 4. Config

- [x] 4.1 Set `pulseDamage.maxLevel` to `Number.POSITIVE_INFINITY` in `UPGRADES`

## 5. Tests

- [x] 5.1 Add `tests/Pulse.test.ts` with a fake `Grid` (cast once) and event spies
- [x] 5.2 Test residual multi-perforation while power remains (no bounce)
- [x] 5.3 Test exact-power break (bounce + full refill)
- [x] 5.4 Test partial damage against a harder bit (survives, bounce, refill, `armor` fired)
- [x] 5.5 Test reserve restoration after a bounce
- [x] 5.6 Test Blast detonation when a bit breaks

## 6. Docs and version

- [x] 6.1 Run `npm version 0.17.1 --no-git-tag-version`
- [x] 6.2 Add a `### 0.17.1` changelog entry in `README.md`
- [x] 6.3 Note 0.17.1 in the roadmap without moving the 0.18.0 row

## 7. Verification

- [x] 7.1 Run `pnpm typecheck`
- [x] 7.2 Run `pnpm test:run`
- [x] 7.3 Run `pnpm build`
