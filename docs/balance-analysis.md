# Balance Analysis and Layer Times - v0.31.0

This deterministic audit uses `scripts/simulate-balance.ts`, three fixed seeds
(101, 202, 303), the patterns in `src/data/patterns.json`, and the constants in
`src/config.ts`.

The simulation now applies v0.30.0 combat behavior: tier pulse size damage,
tier-scaled manual clicks, and exactly once-per-quarter micro-rewards for
segmented Chip and Bank units.

## Validated v0.31.0 human run

| Profile | Bit -> Cell | Cell -> Chip | Chip -> Bank | Bank -> 640 KB | Total |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Realistic human | 7.83 min | 22.78 min | 12.47 min | 17.12 min | **60.20 min** |

The realistic human profile finishes within the 60-85 minute target and all
strict tier ranges: Bit -> Cell 7-9 min, Cell -> Chip 20-30 min,
Chip -> Bank 12-20 min, and Bank -> 640 KB 12-20 min.

The human profile reaches 6 total pulses in Chip and 5 total pulses in Bank
(including the free tier pulse). These are within the requested density ranges
and near the comfort targets of 6-7 and 5-6 pulses.

| Late tier | Base pulse damage | Extra pulse base price | Growth | Human comfort cap |
| :--- | ---: | ---: | ---: | ---: |
| Chip | 450 | 200,000 | 2.0 | 7 extra levels |
| Bank | 2,000 | 750,000 | 1.8 | 6 extra levels |

Bit and Cell upgrade definitions are unchanged.

## Profiles

- Greedy Tier-Up: 0.05 second shop evaluations and immediate tier unlock
  saving after requirements are met.
- Realistic Human: 22 second shop evaluations, varied affordable upgrades,
  manual Bit clicks, and tier entry bursts.

## Re-run

Node.js 20.19+ or 22.12+:

```bash
node scripts/simulate-balance.ts
```
