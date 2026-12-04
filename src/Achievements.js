import { ACHIEVEMENTS } from './config.js';

const STAT_KEYS = ['bitsCleared', 'sectorsCleared', 'pinsKnocked', 'platesBroken', 'cyclesEarned'];

function normalizeCount(value) {
  return Number.isInteger(value) && value >= 0 ? value : 0;
}

function isMet(achievement, values) {
  if (achievement.condition === 'finished') return values.finished === true;
  if (achievement.condition === 'allUpgrades') {
    const levels = Array.isArray(values.upgradeLevels) ? values.upgradeLevels : [];
    return levels.length > 0 && levels.every((level) => normalizeCount(level) >= achievement.threshold);
  }
  return (values[achievement.condition] ?? 0) >= achievement.threshold;
}

// Achievement progress and one-time unlocks. No DOM, audio or storage here.
export class Achievements {
  constructor() {
    this.completed = new Set();
    this.stats = Object.fromEntries(STAT_KEYS.map((key) => [key, 0]));
  }

  recordBits(count = 1) {
    this.stats.bitsCleared += normalizeCount(count);
  }

  recordSector(count = 1) {
    this.stats.sectorsCleared += normalizeCount(count);
  }

  recordPin(count = 1) {
    this.stats.pinsKnocked += normalizeCount(count);
  }

  recordPlate(count = 1) {
    this.stats.platesBroken += normalizeCount(count);
  }

  recordCycles(amount = 0) {
    this.stats.cyclesEarned += normalizeCount(amount);
  }

  // Returns only the achievements unlocked by this check.
  check(context = {}) {
    const values = { ...this.stats };
    for (const [key, value] of Object.entries(context)) {
      if (value !== undefined) values[key] = value;
    }

    const unlocked = [];
    for (const achievement of ACHIEVEMENTS) {
      if (this.completed.has(achievement.id) || !isMet(achievement, values)) continue;
      this.completed.add(achievement.id);
      unlocked.push(achievement);
    }
    return unlocked;
  }

  // Same as check, with a name that says why it is used on old saves.
  reconcile(context = {}) {
    return this.check(context);
  }

  getItems() {
    return ACHIEVEMENTS.map((achievement) => ({
      ...achievement,
      completed: this.completed.has(achievement.id),
    }));
  }

  serialize() {
    return {
      completed: [...this.completed],
      stats: { ...this.stats },
    };
  }

  load(data) {
    if (!data || typeof data !== 'object') return;

    const ids = Array.isArray(data.completed) ? data.completed : [];
    const known = new Set(ACHIEVEMENTS.map((achievement) => achievement.id));
    this.completed = new Set(ids.filter((id) => typeof id === 'string' && known.has(id)));

    const stats = data.stats && typeof data.stats === 'object' ? data.stats : {};
    for (const key of STAT_KEYS) this.stats[key] = normalizeCount(stats[key]);
  }

  // Rebuild counters from a save made before achievements existed.
  reconstruct({ bitsCleared = 0, sectorsCleared = 0, pinsKnocked = 0, platesBroken = 0, cyclesEarned = 0 } = {}) {
    this.stats = {
      bitsCleared: normalizeCount(bitsCleared),
      sectorsCleared: normalizeCount(sectorsCleared),
      pinsKnocked: normalizeCount(pinsKnocked),
      platesBroken: normalizeCount(platesBroken),
      cyclesEarned: normalizeCount(cyclesEarned),
    };
  }
}
