## 1. PWA Dependency and Build Integration

- [x] 1.1 Confirm a `vite-plugin-pwa` release compatible with Vite 8 and add it through pnpm.
- [x] 1.2 Configure the plugin with relative manifest, scope, and Service Worker paths based on `base: "./"`.
- [x] 1.3 Configure generated precache for application HTML, hashed JS/CSS, bundled font, and PWA icons.

## 2. Manifest and Platform Metadata

- [x] 2.1 Configure manifest name, short name, relative start URL and scope, standalone display, orientation, background color, and theme color.
- [x] 2.2 Add Android manifest and theme metadata plus Apple mobile metadata and touch icon linkage to `index.html`.

## 3. Pixel-Art Icons

- [x] 3.1 Create 192 px and 512 px `any` and `maskable` icons with crisp 1981-computer/chip aesthetics.
- [x] 3.2 Create a 180 px Apple touch icon and place PWA assets under `public/icons/`.

## 4. Offline and Update Behavior

- [x] 4.1 Verify generated Service Worker registration and precache output use relative deployment paths.
- [x] 4.2 Verify update activation does not clear or rewrite `localStorage` game saves.
- [x] 4.3 Inspect and test root and subdirectory build URL resolution.

## 5. Versioning and Documentation

- [x] 5.1 Update the project to `0.36.0` using the project's pnpm/npm versioning convention.
- [x] 5.2 Update `README.md` changelog and roadmap entries for `0.36.0`.

## 6. Verification

- [x] 6.1 Run `pnpm typecheck` successfully.
- [x] 6.2 Run `pnpm test:run` successfully.
- [x] 6.3 Run `pnpm build` successfully.
- [x] 6.4 Inspect `dist/` for manifest, icons, and generated Service Worker output.
