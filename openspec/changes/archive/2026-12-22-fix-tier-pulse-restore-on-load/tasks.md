## 1. Audit and Regression

- [x] 1.1 Trace save/load, shop restoration, tier switching, debug switching and offline pulse reconstruction.
- [x] 1.2 Add a focused save/load regression covering a restored `cell` run with inactive tier pulse levels.

## 2. Pulse Restoration

- [x] 2.1 Implement strict active-architecture pulse reconstruction after load/shop restoration.
- [x] 2.2 Prevent inactive tier pulse upgrades from adding pulses during `Shop.load()`.
- [x] 2.3 Verify tier/debug/offline entry points preserve scale exclusivity.

## 3. Verification and Release

- [x] 3.1 Run `pnpm typecheck`, `pnpm test:run` and `pnpm build`.
- [x] 3.2 Bump PATCH `0.38.0` to `0.38.1` and update package manifests, changelog and roadmap.
- [x] 3.3 Validate the OpenSpec change and mark completed tasks.
