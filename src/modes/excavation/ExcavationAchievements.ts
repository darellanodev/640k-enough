// Excavation achievements: pure data and rules, no DOM. Texts live in shared/i18n.ts.

export type ExcavationMetric = 'manual' | 'bits' | 'pulses' | 'blasts' | 'piercing' | 'upgrades' | 'reach';

export type ExcavationStats = Record<ExcavationMetric, number>;

export const EXCAVATION_ACHIEVEMENTS = [
  { id: 'firstBit', metric: 'manual', target: 1, reward: 5 },
  { id: 'miner', metric: 'manual', target: 250, reward: 150 },
  { id: 'cavern', metric: 'bits', target: 1000, reward: 100 },
  { id: 'kb1', metric: 'bits', target: 8192, reward: 500 },
  { id: 'kb64', metric: 'bits', target: 524288, reward: 10000 },
  { id: 'kb320', metric: 'bits', target: 2621440, reward: 50000 },
  { id: 'kb640', metric: 'bits', target: 5242880, reward: 250000 },
  { id: 'firstPulse', metric: 'pulses', target: 1, reward: 10 },
  { id: 'swarm', metric: 'pulses', target: 10, reward: 500 },
  { id: 'firstBlast', metric: 'blasts', target: 1, reward: 50 },
  { id: 'demolition', metric: 'blasts', target: 250, reward: 1500 },
  { id: 'drill', metric: 'piercing', target: 1, reward: 200 },
  { id: 'tuned', metric: 'upgrades', target: 10, reward: 1000 },
  { id: 'explorer', metric: 'reach', target: 64, reward: 500 },
  { id: 'frontier', metric: 'reach', target: 512, reward: 10000 },
] as const satisfies readonly { id: string; metric: ExcavationMetric; target: number; reward: number }[];

export type ExcavationAchievement = (typeof EXCAVATION_ACHIEVEMENTS)[number];

/** Counters that cannot be derived from the map or the shop. */
export interface ExcavationProgress {
  unlocked: string[];
  manualBits: number;
  blasts: number;
  reach: number;
}

export function emptyProgress(): ExcavationProgress {
  return { unlocked: [], manualBits: 0, blasts: 0, reach: 0 };
}

export function readProgress(value: unknown): ExcavationProgress {
  const record = (typeof value === 'object' && value !== null ? value : {}) as Partial<Record<keyof ExcavationProgress, unknown>>;
  const count = (n: unknown): number => (typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : 0);
  return {
    unlocked: Array.isArray(record.unlocked) ? record.unlocked.filter((id): id is string => typeof id === 'string') : [],
    manualBits: count(record.manualBits),
    blasts: count(record.blasts),
    reach: count(record.reach),
  };
}
