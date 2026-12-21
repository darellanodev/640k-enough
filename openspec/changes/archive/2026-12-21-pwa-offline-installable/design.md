## Context

The app is a Vite 8 TypeScript application with `base: "./"`. Assets are built under `dist/`, the UI font is bundled locally, and progress is persisted only through `Save.ts` and `localStorage`. There is currently no manifest or Service Worker.

The PWA work crosses build configuration, HTML metadata, public assets, generated output, and release documentation. It must remain compatible with domain-root hosting and subdirectory hosting.

## Goals / Non-Goals

**Goals:**

- Installable manifest and platform metadata.
- Offline startup after assets are cached by a successful first visit.
- Generated precache and clean update behavior using `vite-plugin-pwa`.
- Relative PWA URLs that respect Vite's configured base.
- Preservation of game saves and existing offline-progress behavior.

**Non-Goals:**

- Synchronizing saves across devices or accounts.
- Replacing the existing application offline-progress calculation.
- A custom Service Worker implementation.
- Supporting arbitrary hosting bases or server-side routing beyond Vite-relative assets.

## Decisions

- Use `vite-plugin-pwa`: it generates manifest and Service Worker output, integrates with Vite builds, and avoids maintaining a custom precache implementation.
- Keep `base: "./"` and configure PWA URLs relative to Vite's base. Absolute root URLs must not be introduced for manifest, icons, or Service Worker registration.
- Configure manifest and PWA metadata in Vite where practical, and keep platform-specific tags in `index.html`.
- Generate crisp, square pixel-art icons under `public/icons/`. Provide 192 px and 512 px entries for both `any` and `maskable` purposes, plus a 180 px Apple touch icon.
- Let the plugin precache the application shell and hashed build assets. Include public icons and the bundled local font in that precache scope.
- Use the plugin update mode that prepares updates promptly without deleting or rewriting `localStorage` save data.
- Verify plugin/Vite compatibility before committing a dependency version.

## Risks / Trade-offs

- Relative PWA URLs may behave differently in different hosting setups → Validate root deployment and explicitly test subdirectory builds.
- iOS install support differs from Chromium install criteria → Provide Apple metadata and touch icon; do not promise browser add-to-home-screen behavior identical across platforms.
- Service Worker updates can leave stale application shells → Use plugin-generated precache/update behavior and test a controlled update rebuild.
- Maskable icon safe-area cropping → Keep critical artwork inside the maskable safe zone.
- A dependency version may not support Vite 8 → Check compatibility and choose a compatible plugin release.

## Migration Plan

1. Add and configure `vite-plugin-pwa`.
2. Add manifest metadata, platform tags, and PWA icons.
3. Build and inspect the generated manifest and Service Worker.
4. Run type checks and tests.
5. Update version and release documentation.
6. Test an initial online visit, offline reload, and an update build before release.

## Rollback

Remove PWA plugin registration and metadata/asset additions, restore the previous package version and lockfile, and rebuild. Existing `localStorage` saves are not modified by the PWA change and require no migration.

## Open Questions

- Confirmed plugin/Vite compatibility will be resolved during implementation.
- GitHub Pages compatibility will be preserved by relative configuration even though root-domain hosting is the current priority.
