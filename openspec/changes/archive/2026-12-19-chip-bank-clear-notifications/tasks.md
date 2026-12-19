## 1. Data and Configuration

- [x] 1.1 Add `BankClearedEvent` (`bank`, `totalKb`) to `src/types.ts`
- [x] 1.2 Add `BANK_TOAST` duration and the four-note `SOUND.effects.bankCleared` sound to `src/config.ts`
- [x] 1.3 Add `bankToast` English and Spanish copy to `src/i18n.ts` with matching keys

## 2. Game Logic

- [x] 2.1 Add the optional `onBankCleared` callback to `Game` and emit it from the Chip cleared path when a Bank completes (B00-B08), followed by the `bankCleared` sound and no confetti
- [x] 2.2 Wire `onBankCleared` to the UI in `src/main.ts`

## 3. UI Banner

- [x] 3.1 Add the `#bank-toast` markup inside `.game-frame` in `index.html`
- [x] 3.2 Add Bank banner refs, show/render/timer logic and language refresh in `src/UI.ts`
- [x] 3.3 Add `.bank-toast` pixel-art styles, visible state, narrow-screen placement and reduced-motion support in `src/style.css`

## 4. Tests and Verification

- [x] 4.1 Extend `tests/Game.test.ts` for Bank events, final-Bank exclusion, sound reporting, silence outside active play and Bank-tier coverage
- [x] 4.2 Extend `tests/i18n.test.ts` for the `bankToast` copy and key parity
- [x] 4.3 Extend `tests/UI.test.ts` for showing, updating, auto-hiding and language-refreshing the Bank banner
- [x] 4.4 Run `pnpm typecheck`, `pnpm test:run` and `pnpm build`

## 5. Version and Docs

- [x] 5.1 Bump the version to 0.32.0 and update `README.md` roadmap and changelog
- [x] 5.2 Document the Bank banner and sound in `DESIGN.md`
