import { beforeEach, describe, expect, it } from 'vitest';
import { ExcavationGame } from '../../src/modes/excavation/ExcavationGame.js';

const create = (): ExcavationGame => new ExcavationGame({} as HTMLCanvasElement, () => undefined);

describe('Excavation achievements', () => {
  beforeEach(() => {
    const values = new Map<string, string>();
    // Fake of the browser Storage API for Node.
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => { values.set(key, value); },
        removeItem: (key: string) => { values.delete(key); },
      },
    });
    Object.defineProperty(globalThis, 'document', { configurable: true, value: undefined });
  });

  it('unlocks once, pays the reward, persists and resets', () => {
    const game = create();
    game.mineWorldCell(1284, 1024);
    expect(game.getUnlockedAchievements()).toEqual(['firstBit']);
    const cycles = game.getState().cpuCycles;
    expect(cycles).toBeGreaterThanOrEqual(6);
    game.save();

    const restored = create();
    expect(restored.getUnlockedAchievements()).toEqual(['firstBit']);
    expect(restored.getState().cpuCycles).toBe(cycles);

    restored.resetNewRun();
    expect(restored.getUnlockedAchievements()).toEqual([]);
  });
});
