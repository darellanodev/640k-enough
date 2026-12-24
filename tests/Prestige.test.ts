import { describe, it, expect, vi } from 'vitest';
import { Prestige } from '../src/modes/classic/Prestige.js';
import type { PrestigeRebootTarget } from '../src/modes/classic/Prestige.js';

describe('Prestige', () => {
  it('should start with zero points and reboot count', () => {
    const prestige = new Prestige();
    expect(prestige.points).toBe(0);
    expect(prestige.rebootCount).toBe(0);
    expect(prestige.multiplier).toBe(1);
  });

  it('should unlock at Bank 00 (64 KB)', () => {
    const prestige = new Prestige();
    expect(prestige.isUnlocked({ sector: 1, ramKb: 0 })).toBe(false);
    expect(prestige.isUnlocked({ sector: 1024, ramKb: 63.9 })).toBe(false);
    expect(prestige.isUnlocked({ sector: 1025, ramKb: 64 })).toBe(true);
    expect(prestige.isUnlocked({ sector: 1024, ramKb: 64 })).toBe(true);
  });

  it('should calculate pending chips correctly', () => {
    const prestige = new Prestige();
    // Below threshold
    expect(prestige.pendingChips({ sector: 1, ramKb: 0 })).toBe(0);
    expect(prestige.pendingChips({ sector: 1024, ramKb: 63.99 })).toBe(0);

    // At threshold (64 KB) -> floor(sqrt(64)) = 8
    expect(prestige.pendingChips({ sector: 1024, ramKb: 64 })).toBe(8);

    // Mid progress
    expect(prestige.pendingChips({ sector: 5000, ramKb: 256 })).toBe(16);

    // Max progress (640 KB) -> floor(sqrt(640)) = 25
    expect(prestige.pendingChips({ sector: 10240, ramKb: 640 })).toBe(25);
  });

  it('should calculate multiplier correctly', () => {
    const prestige = new Prestige();
    prestige.load(10, 1);
    // 1 + 10 * 0.04 = 1.4
    expect(prestige.multiplier).toBe(1.4);
  });

  it('should execute reboot correctly', () => {
    const prestige = new Prestige();
    const target: PrestigeRebootTarget = {
      resetRun: vi.fn(),
      resetShop: vi.fn(),
    };

    // Failed reboot (below threshold)
    const gain0 = prestige.reboot({ sector: 1, ramKb: 0 }, target);
    expect(gain0).toBe(0);
    expect(prestige.points).toBe(0);
    expect(target.resetRun).not.toHaveBeenCalled();

    // Successful reboot
    const gain8 = prestige.reboot({ sector: 1024, ramKb: 64 }, target);
    expect(gain8).toBe(8);
    expect(prestige.points).toBe(8);
    expect(prestige.rebootCount).toBe(1);
    
    // Multiplier for 8 chips: 1 + 8 * 0.04 = 1.32
    expect(target.resetRun).toHaveBeenCalledWith(1.32);
    expect(target.resetShop).toHaveBeenCalled();
  });

  it('should provide preview for UI', () => {
    const prestige = new Prestige();
    prestige.load(5, 1);
    
    const preview = prestige.getPreview({ sector: 1024, ramKb: 100 });
    expect(preview.unlocked).toBe(true);
    expect(preview.pendingChips).toBe(10); // floor(sqrt(100))
    expect(preview.totalPoints).toBe(15); // 5 + 10
    expect(preview.multiplier).toBe(1.2); // 1 + 5 * 0.04
    expect(preview.nextMultiplier).toBe(1.6); // 1 + 15 * 0.04
  });

  it('should add debug points with addPoints', () => {
    const prestige = new Prestige();
    prestige.load(5, 1);

    prestige.addPoints(10);
    expect(prestige.points).toBe(15);
    expect(prestige.multiplier).toBeCloseTo(1.6);

    prestige.addPoints(2.9);
    expect(prestige.points).toBe(17);

    prestige.addPoints(-3);
    prestige.addPoints(Number.NaN);
    prestige.addPoints(Number.POSITIVE_INFINITY);
    expect(prestige.points).toBe(17);
  });
});
