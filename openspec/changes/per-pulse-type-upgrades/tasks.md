## 1. Config and i18n

- [x] 1.1 Replace global `pulseSpeed`/`pulseDamage` upgrades in `src/config.ts` with per-type Damage/Speed/Size upgrades (Normal/Blast/Piercing) plus General upgrades; add per-type base stats, steps, costs, growth, and conservative max caps (including max pulse radius).
- [x] 1.2 Update `src/i18n.ts` (EN/ES) with keys for the 9 new upgrades and shop group labels (General, Normal, Blast, Piercing); remove old global upgrade text keys.

## 2. Game, pulse, and physics

- [x] 2.1 Update `src/Pulse.ts` to support dynamic radius/speed/damage per type, keep `remainingPower` refill semantics, and use safe sub-steps (`min(radius / 2, PULSE.radius / 2)` floor) so larger radius never reduces step count.
- [x] 2.2 Update `src/Game.ts` to compute/apply per-type stats on pulse creation and after relevant purchases/load; keep blast detonation (3x3) and piercing behavior unchanged.
- [x] 2.3 Update rendering/collision paths (`src/PixelArt.ts`, `src/Grid.ts` usage as needed) so pulse drawing and hit checks use current radius without tunneling.

## 3. Shop and UI

- [x] 3.1 Update `src/Shop.ts` to handle the new upgrade ids (buy/getLevel/load normalization) and expose data needed for grouped rendering.
- [x] 3.2 Update `src/UI.ts` to render Shop upgrades under General/Normal/Blast/Piercing headers using existing DESIGN.md tokens/borders only; keep Full Spec evaluation dynamic over current upgrades.

## 4. Save migration

- [x] 4.1 Bump `SAVE.format` to 8 in `src/config.ts` and update `src/Save.ts` to accept 1-8.
- [x] 4.2 Implement 7->8 migration: copy old global `pulseSpeed`/`pulseDamage` levels to Normal/Blast/Piercing Speed/Damage (clamped to each maxLevel), set new `*Size` upgrades to 0, preserve existing progress and safe normalization.

## 5. Tests and verification

- [x] 5.1 Add/update Vitest tests for per-type damage/speed/size behavior (including `remainingPower`), dynamic-radius collisions/sub-step safety, Save 7->8 migration, and Full Spec with expanded upgrade tree.
- [x] 5.2 Run `pnpm typecheck`, `pnpm test:run`, and `pnpm build`; fix issues.

## 6. Docs and release metadata

- [x] 6.1 Update `README.md` changelog and upgrades description for per-pulse-type upgrades/size and save format 8.
- [x] 6.2 Bump version in `package.json` and `package-lock.json` (SemVer minor) and confirm README changelog/version notes match; update `DESIGN.md` only if a new visual shop pattern was introduced.
