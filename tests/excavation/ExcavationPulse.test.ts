import { describe, expect, it } from 'vitest';
import { ExcavationGame } from '../../src/modes/excavation/ExcavationGame.js';
import { createExcavationWorld, EXCAVATION_WORLD, isExcavated } from '../../src/modes/excavation/ExcavationWorld.js';

describe('Excavation pulses', () => {
  it('adds, spawns and moves active pulses in excavated world cells', () => {
    // The test only needs the canvas type; Excavation pulse simulation does not draw here.
    const canvas = {} as HTMLCanvasElement;
    const game = new ExcavationGame(canvas, () => undefined);

    expect(game.getPulseCount()).toBe(1);
    game.addPulse();
    expect(game.getPulseCount()).toBe(2);

    const pulses = game.getPulseSnapshot();
    const world = createExcavationWorld();
    for (const pulse of pulses) {
      expect(pulse.x).toBeGreaterThanOrEqual(0);
      expect(pulse.y).toBeGreaterThanOrEqual(0);
      expect(pulse.x).toBeLessThan(EXCAVATION_WORLD.width);
      expect(pulse.y).toBeLessThan(EXCAVATION_WORLD.height);
      expect(isExcavated(world, Math.floor(pulse.x), Math.floor(pulse.y))).toBe(true);
    }

    const before = game.getPulseSnapshot();
    game.update(0.1);
    const after = game.getPulseSnapshot();
    expect(after.some((pulse, index) =>
      pulse.x !== before[index].x || pulse.y !== before[index].y,
    )).toBe(true);
  });
});
