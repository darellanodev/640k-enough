# Balance Analysis and Layer Times - v0.35.0

This deterministic audit uses `scripts/simulate-balance.ts`, three fixed seeds
(101, 202, 303), the patterns in `src/data/patterns.json`, and the constants in
`src/config.ts`.

The simulation applies v0.30.0 combat behavior (tier pulse size damage,
tier-scaled manual clicks, and once-per-quarter micro-rewards for segmented Chip
and Bank units) and v0.35.0 dynamic Bit-tier pulse caps.

## Validated v0.35.0 runs

| Profile | Bit -> Cell | Cell -> Chip | Chip -> Bank | Bank -> 640 KB | Total |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Greedy Tier-Up | 5.26 min | 3.73 min | 15.90 min | 7.93 min | **32.82 min** |
| Realistic human | 7.70 min | 23.15 min | 11.62 min | 8.33 min | **50.80 min** |

The human Bank stretch is within the 6-9 minute target and the greedy Bank
stretch stays above the 2.5-3 minute floor. Bit, Cell and Chip definitions keep
their previous balance.

The human profile ends Chip with 6.0 total pulses and Bank with 4.7 total pulses
(including the free tier pulse), near the comfort targets of 6-7 and 5-6 pulses.

Reboot totals remain slower than waiting to 640 KB: greedy reaches 35.77, 46.60,
50.79 and 52.50 minutes when rebooting at 64, 128, 192 and 256 KB; human reaches
79.67, 83.40, 88.41 and 90.36 minutes at the same points.

Bit-tier pulse caps come from cleared Cells:

| Upgrade | Start | Growth | Maximum |
| :--- | ---: | :--- | ---: |
| Extra Pulse | 3 | +1 every 2 cleared Cells | 49 |
| Blast Pulse | 1 | +1 every 4 cleared Cells | 5 |
| Temporary Piercing | 1 | +1 every 4 cleared Cells | 3 |

| Late tier | Base pulse damage | Damage per level | Extra pulse base price | Growth | Human comfort cap |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Chip | 450 | 250 | 200,000 | 2.0 | 7 extra levels |
| Bank | 5,000 | 9,000 | 750,000 | 1.8 | 6 extra levels |

Bit and Cell pulse damage definitions are unchanged, and all upgrade prices are
unchanged.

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
