## Why

The PWA build must work when hosted below a repository subpath on GitHub Pages. Root-absolute PWA and entry URLs can bypass the deployed base and prevent the manifest, icons or Service Worker from loading.

## What Changes

- Ensure Vite, HTML entry URLs, generated manifest metadata and generated Service Worker registration use application-relative paths.
- Preserve plugin-generated manifest and Service Worker output, and verify that its precache contains no origin-root PWA URLs.
- Verify the 192 px and 512 px PNG icons are present in `public/` and `dist/`.
- Add build-output checks to the change tasks and release version 0.36.1.

## Capabilities

### New Capabilities

- None.

### Modified Capabilities

- `pwa-installation`: Require application-relative PWA navigation and install assets when deployed at a GitHub Pages repository subpath.

## Impact

- `vite.config.ts`
- `index.html`
- Generated PWA output in `dist/`
- PWA installation specification
- Package and README version metadata
