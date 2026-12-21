## Why

640K Enough is served as a web app and should be available as a full-screen installed application on mobile and desktop while remaining usable after the first visit without a network connection.

This change adds install metadata and offline asset delivery while preserving the existing local save model.

## What Changes

- Add a Web App Manifest for installed, standalone PWA use.
- Add Android and iOS install metadata and 192 px, 512 px, and 180 px pixel-art icons.
- Add `vite-plugin-pwa` for build-generated Service Worker and precache support.
- Configure the PWA for relative URLs so it works from a domain root and, when applicable, a subdirectory such as GitHub Pages.
- Precache the application HTML, Vite bundles, local font, and PWA icons for first-visit startup and offline use.
- Configure clean Service Worker update handling without clearing or rewriting `localStorage` game saves.
- Update the project from `0.35.1` to `0.36.0` and document the PWA feature in the changelog and roadmap.

## Capabilities

### New Capabilities

- `pwa-installation`: Installed-app metadata, standalone display, platform icons, and manifest support.
- `offline-app-assets`: Precache and offline delivery of built application assets and clean PWA updates.

### Modified Capabilities

- None.

## Impact

- Affected files include `index.html`, `vite.config.ts`, `package.json`, `pnpm-lock.yaml`, `public/`, and `README.md`.
- Adds `vite-plugin-pwa` as a development dependency.
- Adds build-generated PWA output such as `manifest.webmanifest`, icons, and a Service Worker.
