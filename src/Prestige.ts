import { PRESTIGE } from './config.js';

export interface PrestigeProgress {
  sector: number;
  ramKb: number;
}

export interface PrestigeRebootTarget {
  resetRun(cycleMultiplier: number): void;
  resetShop(): void;
}

export interface PrestigePreview {
  unlocked: boolean;
  pendingChips: number;
  totalPoints: number;
  rebootCount: number;
  multiplier: number;
  nextMultiplier: number;
}


export class Prestige {
  points = 0;
  rebootCount = 0;

  get multiplier(): number {
    return 1 + this.points * PRESTIGE.bonusPerPoint;
  }

  isUnlocked(progress: PrestigeProgress): boolean {
    return (
      progress.sector > PRESTIGE.unlockSector ||
      Math.floor(progress.ramKb) >= PRESTIGE.unlockRamKb
    );
  }

  pendingChips(progress: PrestigeProgress): number {
    if (!this.isUnlocked(progress)) return 0;
    return Math.floor(Math.sqrt(Math.floor(progress.ramKb)));
  }

  getPreview(progress: PrestigeProgress): PrestigePreview {
    const pendingChips = this.pendingChips(progress);
    const totalPoints = this.points + pendingChips;
    return {
      unlocked: this.isUnlocked(progress),
      pendingChips,
      totalPoints,
      rebootCount: this.rebootCount,
      multiplier: this.multiplier,
      nextMultiplier: 1 + totalPoints * PRESTIGE.bonusPerPoint,
    };
  }

  load(points: number, rebootCount: number): void {
    this.points = Math.max(0, Math.floor(points));
    this.rebootCount = Math.max(0, Math.floor(rebootCount));
  }

  addPoints(amount: number): void {
    const gain = Math.max(0, Math.floor(amount));
    if (!Number.isFinite(gain)) return;
    this.points += gain;
  }

  reboot(progress: PrestigeProgress, target: PrestigeRebootTarget): number {
    const gain = this.pendingChips(progress);
    if (gain <= 0) return 0;

    this.points += gain;
    this.rebootCount++;
    target.resetRun(this.multiplier);
    target.resetShop();
    return gain;
  }
}
