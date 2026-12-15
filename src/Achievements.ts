import { ACHIEVEMENTS } from './config.js';
import type { AchievementDefinition } from './config.js';

export type StatKey = 'bitsCleared' | 'sectorsCleared' | 'pinsKnocked' | 'platesBroken' | 'cyclesEarned';

export type AchievementStats = Record<StatKey, number>;

// The saved form of the achievements.
export interface AchievementData {
  completed: string[];
  stats: AchievementStats;
}

// Extra facts that are not counters, passed to check().
export interface AchievementContext extends Partial<AchievementStats> {
  pulses?: number;
  upgradeLevels?: readonly number[];
  finished?: boolean;
}

// What the UI needs to show one achievement.
export interface AchievementItem extends AchievementDefinition {
  completed: boolean;
}

const STAT_KEYS: readonly StatKey[] = ['bitsCleared', 'sectorsCleared', 'pinsKnocked', 'platesBroken', 'cyclesEarned'];

function normalizeCount(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : 0;
}

function emptyStats(): AchievementStats {
  return { bitsCleared: 0, sectorsCleared: 0, pinsKnocked: 0, platesBroken: 0, cyclesEarned: 0 };
}

function isMet(achievement: AchievementDefinition, values: AchievementContext): boolean {
  if (achievement.condition === 'finished') return values.finished === true;
  if (achievement.condition === 'allUpgrades') {
    const levels = Array.isArray(values.upgradeLevels) ? values.upgradeLevels : [];
    return levels.length > 0 && levels.every((level) => normalizeCount(level) >= achievement.threshold);
  }
  return (values[achievement.condition] ?? 0) >= achievement.threshold;
}

// Achievement progress and one-time unlocks. No DOM, audio or storage here.
export class Achievements {
  completed = new Set<string>();
  stats: AchievementStats = emptyStats();

  recordBits(count = 1): void {
    this.stats.bitsCleared += normalizeCount(count);
  }

  recordSector(count = 1): void {
    this.stats.sectorsCleared += normalizeCount(count);
  }

  recordPin(count = 1): void {
    this.stats.pinsKnocked += normalizeCount(count);
  }

  recordPlate(count = 1): void {
    this.stats.platesBroken += normalizeCount(count);
  }

  recordCycles(amount = 0): void {
    this.stats.cyclesEarned += normalizeCount(amount);
  }

  // Returns only the achievements unlocked by this check.
  check(context: AchievementContext = {}): AchievementDefinition[] {
    const values: AchievementContext = { ...this.stats };
    for (const [key, value] of Object.entries(context)) {
      if (value !== undefined) Object.assign(values, { [key]: value });
    }

    const unlocked: AchievementDefinition[] = [];
    for (const achievement of ACHIEVEMENTS) {
      if (this.completed.has(achievement.id) || !isMet(achievement, values)) continue;
      this.completed.add(achievement.id);
      unlocked.push(achievement);
    }
    return unlocked;
  }

  // Same as check, with a name that says why it is used on old saves.
  reconcile(context: AchievementContext = {}): AchievementDefinition[] {
    return this.check(context);
  }

  getItems(): AchievementItem[] {
    return ACHIEVEMENTS.map((achievement) => ({
      ...achievement,
      completed: this.completed.has(achievement.id),
    }));
  }

  // Erase all progress for a total NEW GAME restart.
  reset(): void {
    this.completed = new Set<string>();
    this.stats = emptyStats();
  }

  serialize(): AchievementData {
    return {
      completed: [...this.completed],
      stats: { ...this.stats },
    };
  }

  // Saved data comes from localStorage, so nothing in it can be trusted.
  load(data: unknown): void {
    if (!data || typeof data !== 'object') return;
    const saved = data as { completed?: unknown; stats?: unknown };

    const ids = Array.isArray(saved.completed) ? saved.completed : [];
    const known = new Set<string>(ACHIEVEMENTS.map((achievement) => achievement.id));
    this.completed = new Set(ids.filter((id): id is string => typeof id === 'string' && known.has(id)));

    const stats = (saved.stats && typeof saved.stats === 'object' ? saved.stats : {}) as Partial<Record<StatKey, unknown>>;
    for (const key of STAT_KEYS) this.stats[key] = normalizeCount(stats[key]);
  }

  // Rebuild counters from a save made before achievements existed.
  reconstruct({ bitsCleared = 0, sectorsCleared = 0, pinsKnocked = 0, platesBroken = 0, cyclesEarned = 0 }: Partial<AchievementStats> = {}): void {
    this.stats = {
      bitsCleared: normalizeCount(bitsCleared),
      sectorsCleared: normalizeCount(sectorsCleared),
      pinsKnocked: normalizeCount(pinsKnocked),
      platesBroken: normalizeCount(platesBroken),
      cyclesEarned: normalizeCount(cyclesEarned),
    };
  }
}
