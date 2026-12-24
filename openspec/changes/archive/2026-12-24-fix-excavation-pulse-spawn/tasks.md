## 1. Excavation pulse model

- [x] 1.1 Convert `ExcavationGame` to an active pulse collection and update/collide/render every pulse.
- [x] 1.2 Centralize valid excavated-cell pulse spawning and expose pulse synchronization APIs.

## 2. Integration and persistence

- [ ] 2.1 Connect authorized external purchase/debug integration points to `ExcavationGame`.
- [x] 2.2 Persist and validate Excavation pulse count with legacy save compatibility.

## 3. Regression and release

- [x] 3.1 Add an Excavation regression test for active count, excavated coordinates and movement.
- [ ] 3.2 Run typecheck, test suite and build, then fix regressions.
- [x] 3.3 Update package version and changelog to 1.2.1 and refresh the lockfile.
