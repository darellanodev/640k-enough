import { describe, expect, it } from 'vitest';
import { excavateWorldCell } from '../../src/modes/excavation/ExcavationWorld.js';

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
});
