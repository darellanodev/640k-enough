## 1. PWA save persistence

- [x] 1.1 Update lifecycle saving in `main.ts` for hidden visibility, `pagehide`, and `beforeunload`.
- [x] 1.2 Reconcile hidden-save timestamp semantics in `Save.ts` and preserve offline-away boundaries.
- [x] 1.3 Add or update focused save/lifecycle tests.

## 2. Author logo and PWA assets

- [x] 2.1 Resolve the title author logo through Vite's deployed application base.
- [x] 2.2 Include the author logo in PWA precaching and verify generated PWA output paths.

## 3. Compact sound control

- [x] 3.1 Add inline pixel-art active/muted SVG states to the header sound control.
- [x] 3.2 Preserve localized `aria-label`, `aria-pressed`, and a comfortable touch target.
- [x] 3.3 Update focused UI/i18n tests.

## 4. Verification and release

- [x] 4.1 Run `pnpm typecheck`, `pnpm test:run`, and `pnpm build`.
- [x] 4.2 Inspect production PWA output for relative manifest, assets and Service Worker paths.
- [x] 4.3 Update package/lockfile version to `0.38.0` and README changelog/roadmap.
