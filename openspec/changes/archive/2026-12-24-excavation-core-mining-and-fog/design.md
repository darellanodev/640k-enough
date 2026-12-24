## Context

Excavation is isolated in `src/modes/excavation/` and currently contains a placeholder canvas engine and a progress-only save. Shared modules exist, but several are Classic-dependent. The target 960 x 600 canvas must present a 2560 x 2048 world while keeping rendering and interaction bounded to the camera viewport.

## Goals / Non-Goals

**Goals:**
- Implement the playable 1.2.0 Excavation core without changing Classic behavior or saves.
- Preserve exact world dimensions and 5,242,880-cell accounting.
- Keep camera rendering and collision work viewport/spatially bounded.
- Persist independent Excavation state compactly and safely.

**Non-Goals:**
- Implement the complete progression/shop economy, prestige or all later Excavation features.
- Modify `src/modes/classic/`.
- Add a new runtime dependency.

## Decisions

- Represent the world as Excavation-local typed arrays: a 5,242,880-byte solid/value array and an excavated bitset, with separate health where resistance is enabled. Excavated remains distinct from solid values 1/2.
- Initialize 18 x 14 centered solid-free room cells and one pulse.
- Compute two-cell contour visibility with viewport-aware Chebyshev neighborhood checks rather than scanning all world cells. Dynamic excavation invalidates only visibility/collision regions affected by changed cells.
- Use world/camera coordinates: transform screen to world for taps and drag. Treat gestures above approximately 6 px as pan; below 6 px as tap mine.
- Keep pulse substeps and nearby-cell collision checks so pulses cannot tunnel through walls.
- Use Excavation-local effects and sound orchestration for the core. Reuse shared neutral drawing/config helpers; do not import Classic-dependent shared Effects/Sound implementations or Classic saves/types.
- Store excavated state as a validated compact RLE/bitset string in `ExcavationSave.ts`, plus supported run counters. Keep schema/version and reject malformed data.
- Prefer i18n keys for user-facing HUD/control copy. Shared code edits remain i18n-only unless a neutral shared API is required.

## Risks / Trade-offs

- [Large world and dense draws] → crop every draw pass to viewport and visible contour; avoid per-frame world scans.
- [Storage limits] → exact excavated bitset may approach 655 KB uncompressed, so use RLE/Base64 or a more compact encoding and test localStorage size.
- [Shared module coupling] → avoid shared modules that import Classic config/types; localize Excavation effects/sound if necessary.
- [Pointer/touch ambiguity] → fixed drag threshold and primary-pointer guards.

## Migration Plan

- Introduce versioned Excavation save fields while retaining legacy progress-only saves as readable when safe.
- Update 1.2.0 metadata and changelog after implementation and lockfile-only install.
- Roll back by reverting Excavation and OpenSpec files if tests fail; no Classic save format changes.

## Open Questions

- Radial resistance is optional for the core. The implementation will default to 1 hit unless a simple health mapping can be integrated without destabilizing core tests.
