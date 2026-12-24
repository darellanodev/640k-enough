## 1. World and visibility

- [x] 1.1 Create Excavation-local world constants/helpers for 2560 x 2048 and exact 5,242,880-cell accounting.
- [x] 1.2 Initialize solid 0/1 values and excavated state, including the centered 18 x 14 starting room and one base pulse.
- [x] 1.3 Implement viewport-aware two-cell contour visibility and tests.

## 2. Mining and camera

- [x] 2.1 Implement pulse substeps, nearby solid-cell collision and health/excavation.
- [x] 2.2 Implement manual visible-contour mining with primary pointer/touch input and drag threshold.
- [x] 2.3 Implement camera pan, bounded wheel/button zoom and center controls.
- [x] 2.4 Add Excavation-local particles and retro sound callbacks for mining events.

## 3. HUD and persistence

- [x] 3.1 Add Excavation HUD counters and title/zoom/center controls.
- [x] 3.2 Add i18n Excavation strings if not already sufficient.
- [x] 3.3 Implement validated compact Excavation save/load and round-trip tests.

## 4. Tests and release

- [x] 4.1 Add Excavation tests for exact world size/count, contour, collision/excavation and serialization.
- [x] 4.2 Run focused tests, full relevant test suite, typecheck and build.
- [x] 4.3 Update `package.json`, run lockfile-only pnpm install and update `docs/CHANGELOG.md` for 1.2.0.
