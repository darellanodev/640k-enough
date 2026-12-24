import { describe, expect, it } from 'vitest';
import { ExcavationGame } from '../../src/modes/excavation/ExcavationGame.js';
import { EXCAVATION_SAVE_KEY } from '../../src/modes/excavation/ExcavationSave.js';
import { excavationCycleReward, excavateWorldCell } from '../../src/modes/excavation/ExcavationWorld.js';

function useMemoryStorage(): Map<string, string> {
  const values = new Map<string, string>();
  const storage = {
    get length() { return values.size; },
    clear: () => values.clear(),
    getItem: (key: string) => values.get(key) ?? null,
    key: (index: number) => [...values.keys()][index] ?? null,
    removeItem: (key: string) => { values.delete(key); },
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
  // The browser Storage API is faked once for this Node test environment.
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: storage as unknown as Storage,
  });
  return values;
}

describe('Excavation mining', () => {
  it('breaks one solid cell and returns its value', () => {
    const world = new Uint8Array([1, 2, 0]);
    expect(excavateWorldCell(world, 1)).toBe(2);
    expect(world[1]).toBe(0);
  });

  it('does not excavate an already empty cell', () => {
    const world = new Uint8Array([1, 2, 0]);
    expect(excavateWorldCell(world, 2)).toBe(0);
  });

  it('uses 0/1 bit rewards and syncs pulse, manual and saved cycles', () => {
    useMemoryStorage();
    expect(excavationCycleReward(1)).toBe(1);
    expect(excavationCycleReward(2)).toBe(3);

    const pulseStates: number[] = [];
    const pulseGame = new ExcavationGame(
      {} as HTMLCanvasElement,
      () => undefined,
      undefined,
      (state) => pulseStates.push(state.cpuCycles),
    );
    for (let i = 0; i < 200 && pulseGame.getState().cpuCycles === 0; i++) pulseGame.update(0.1);
    expect(pulseGame.getState().cpuCycles).toBeGreaterThan(0);
    expect(pulseStates.at(-1)).toBe(pulseGame.getState().cpuCycles);

    useMemoryStorage();
    const manualStates: number[] = [];
    const manualGame = new ExcavationGame(
      {} as HTMLCanvasElement,
      () => undefined,
      undefined,
      (state) => manualStates.push(state.cpuCycles),
    );
    manualGame.mineWorldCell(1270, 1024);
    expect(manualGame.getState().cpuCycles).toBeGreaterThan(0);
    expect(manualStates.at(-1)).toBe(manualGame.getState().cpuCycles);
    manualGame.save();

    const savedCycles = manualGame.getState().cpuCycles;
    const restored = new ExcavationGame({} as HTMLCanvasElement, () => undefined);
    expect(restored.getState().cpuCycles).toBe(savedCycles);
    expect(localStorage.getItem(EXCAVATION_SAVE_KEY)).not.toBeNull();
  });
});
