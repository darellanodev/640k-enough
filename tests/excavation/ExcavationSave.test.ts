import { describe, expect, it } from 'vitest';
import {
  deserializeExcavatedMap,
  serializeExcavatedMap,
} from '../../src/modes/excavation/ExcavationSave.js';
import { createExcavationWorld } from '../../src/modes/excavation/ExcavationWorld.js';

describe('Excavation save', () => {
  it('round trips excavated state compactly', () => {
    const world = createExcavationWorld();
    const serialized = serializeExcavatedMap(world);
    const restored = deserializeExcavatedMap(serialized);
    for (let i = 0; i < world.length; i++) {
      if (world[i] === 0) expect(restored[i]).toBe(0);
    }
    expect(serialized.length).toBeLessThan(900_000);
  });

  it('rejects invalid map length', () => {
    expect(() => deserializeExcavatedMap('AA==')).toThrow();
  });
});
