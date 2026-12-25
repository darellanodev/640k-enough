import { describe, expect, it } from 'vitest';
import {
  countExcavated,
  createExcavationWorld,
  EXCAVATION_WORLD,
  isInTwoCellContour,
} from '../../src/modes/excavation/ExcavationWorld.js';

describe('Excavation world', () => {
  it('has exactly 5,242,880 cells', () => {
    expect(EXCAVATION_WORLD.width * EXCAVATION_WORLD.height).toBe(5_242_880);
    expect(EXCAVATION_WORLD.cellCount).toBe(5_242_880);
  });

  it('creates the centered starting room', () => {
    const world = createExcavationWorld();
    expect(world.length).toBe(EXCAVATION_WORLD.cellCount);
    expect(countExcavated(world)).toBe(EXCAVATION_WORLD.roomWidth * EXCAVATION_WORLD.roomHeight);
    expect(EXCAVATION_WORLD.roomWidth).toBe(8);
    expect(EXCAVATION_WORLD.roomHeight).toBe(6);
  });

  it('includes solid cells within two Chebyshev cells of excavation', () => {
    const world = new Uint8Array(EXCAVATION_WORLD.cellCount);
    world.fill(1);
    world[10 * EXCAVATION_WORLD.width + 10] = 0;
    expect(isInTwoCellContour(world, 12, 10)).toBe(true);
    expect(isInTwoCellContour(world, 13, 10)).toBe(false);
  });
});
