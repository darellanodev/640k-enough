## Why

Installed mobile PWAs can lose the most recent run when lifecycle events do not
persist synchronously, and deployed GitHub Pages subpaths can break
origin-root asset URLs. The title controls also need the requested compact,
accessible sound icon polish before the 1.0.0 release.

## What Changes

- Make PWA run persistence resilient: periodic saving plus synchronous saves on
  hidden visibility, page hide and before unload, with purchase/save paths
  covered and offline timestamps preserved.
- Verify and correct PWA manifest/navigation paths and author-logo asset
  resolution for GitHub Pages repository subpaths.
- Precache the Darellanodev author logo and retain a clean title-screen fallback.
- Replace the text sound control with compact pixel-art SVG states for sound on
  and muted, preserving localized descriptive accessible names and pressed state.
- Add/update focused tests and PWA build-output checks.
- **BREAKING:** None.

## Capabilities

### New Capabilities
- `pwa-save-persistence`: Reliable run saving and resume availability in installed PWAs.

### Modified Capabilities
- `pwa-installation`: Manifest and deployed asset/subpath behavior is verified for the current PWA.
- `offline-app-assets`: The author logo asset is included in the offline precache contract.
- `title-screen`: The author logo uses deployment-safe asset resolution and remains robust on failure.
- `internationalization`: The compact sound control exposes localized EN/ES accessible labels.

## Impact

- `src/main.ts`, `src/Save.ts`, `vite.config.ts`, `src/UI.ts`, `src/i18n.ts`,
  `src/style.css`, `index.html`, PWA/public assets and related tests.
- `src/Sound.ts` remains the Web Audio owner; no `src/Audio.ts` file exists.
- README/changelog/roadmap and package version metadata move to `0.38.0`.
