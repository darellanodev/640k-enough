## Context

The project uses `vite-plugin-pwa` to generate `manifest.webmanifest`, `sw.js`, `registerSW.js` and the precache. The checked-in build already uses `base: "./"` and plugin-generated PWA registration, but source HTML still contains root-absolute entry URLs and a rebuilt output must be verified rather than assumed.

## Goals / Non-Goals

**Goals:**
- Keep Vite, manifest, icon, Service Worker and precache URLs compatible with a GitHub Pages repository subpath.
- Verify that generated PWA output contains required relative paths and real PNG icon files.
- Preserve the existing plugin-generated PWA approach.

**Non-Goals:**
- Change application gameplay, save format or PWA runtime behavior beyond deployment path correctness.
- Add a custom Service Worker or manual manifest when the existing plugin output is correct.

## Decisions

- Keep `vite-plugin-pwa` and set/retain relative Vite/PWA base values. GitHub Pages repository names are deployment-specific, so hard-coded `/<repo>/` bases are avoided.
- Normalize the HTML entry URLs to relative URLs so source and build behavior agree.
- Treat plugin-generated manifest/SW output as authoritative and validate `dist/` after build instead of maintaining duplicate public manifest/SW files.
- Run build-output checks over `dist/index.html`, `dist/manifest.webmanifest`, `dist/sw.js` and `dist/registerSW.js` for origin-root PWA URLs.

## Risks / Trade-offs

- [A relative manifest URL can resolve differently in nested routes] → Keep manifest `start_url` and `scope` relative and navigate to the application base, avoiding nested-route assumptions.
- [Generated precache entries can vary between builds] → Verify root-absolute PWA URLs structurally instead of asserting fixed hashed filenames.
- [Changing HTML entry URLs may affect local development] → Vite relative URLs resolve correctly from the project root and generated assets still use the configured base.
