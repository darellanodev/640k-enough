## MODIFIED Requirements

### Requirement: Updated balance analysis documentation
`docs/balance-analysis.md` SHALL document the `v0.28.4` simulation results, including profile parameters, per-tier breakdown (`Bit` → `Cell` `~6–9 min`, `Cell` → `Chip` `~20–26 min`, `Chip` → `Bank` `~14–20 min`, and `Bank` → `640 KB` `~14–20 min` for realistic human within `65–80 min` total, and `35–48 min` total for greedy bot with no tier `< 2 min` or `> 28 min`), `0`-Reboot vs `1`-Reboot prestige comparison, `v1.0.0` pacing diagnostics, and the command to re-run `scripts/simulate-balance.ts`.

#### Scenario: Reviewing v0.28.4 balance audit
- **WHEN** a developer reads `docs/balance-analysis.md`
- **THEN** they find measured `v0.28.4` timings for both profiles, redistributed tier pacing across `Cell`, `Chip`, and `Bank`, optimal `1`-Reboot threshold analysis, and reproducible run instructions
