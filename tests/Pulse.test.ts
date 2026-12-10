import { describe, it, expect, vi } from 'vitest';
import { Pulse } from '../src/Pulse.js';
import { BitBlock } from '../src/BitBlock.js';
import type { Grid } from '../src/Grid.js';
import type { PulseEvents } from '../src/Pulse.js';

interface FakeGridOptions {
  blocks?: BitBlock[];
  area?: BitBlock[];
}

// The Grid is faked once here and cast, so the tests stay small.
function fakeGrid(options: FakeGridOptions = {}): Grid {
  const blocks = options.blocks ?? [];
  const area = options.area ?? [];
  const grid = {
    hit(block: BitBlock, amount: number): boolean {
      return block.damage(amount);
    },
    findCollision(): BitBlock | null {
      return blocks.find((block) => block.alive) ?? null;
    },
    findShieldCollision(): null {
      return null;
    },
    touches(): boolean {
      return true;
    },
    blocksInArea(): BitBlock[] {
      return area;
    },
  };
  return grid as unknown as Grid;
}

function fakeEvents(): PulseEvents {
  return {
    destroyed: vi.fn(),
    armor: vi.fn(),
    wall: vi.fn(),
    blast: vi.fn(),
  };
}

function makePulse(type: 'normal' | 'explosive' | 'piercing' = 'normal'): Pulse {
  const pulse = new Pulse(type);
  pulse.x = 200;
  pulse.y = 200;
  return pulse;
}

function makeBlock(health: number): BitBlock {
  return new BitBlock(190, 190, 20, 20, 1, health);
}

const TINY_STEP = 0.0001;

describe('Pulse residual power', () => {
  it('keeps piercing while power remains after breaking bits', () => {
    const pulse = makePulse();
    pulse.setDamage(5);
    pulse.vx = 0;
    pulse.vy = 0;
    const first = makeBlock(2);
    const second = makeBlock(1);
    const grid = fakeGrid({ blocks: [first, second] });
    const events = fakeEvents();

    pulse.update(TINY_STEP, grid, events);

    expect(first.alive).toBe(false);
    expect(second.alive).toBe(false);
    expect(pulse.remainingPower).toBe(2);
    expect(events.destroyed).toHaveBeenCalledTimes(2);
    expect(events.armor).not.toHaveBeenCalled();
  });

  it('breaks an equal bit, bounces and refills the reserve', () => {
    const pulse = makePulse();
    pulse.setDamage(2);
    pulse.vx = 100;
    pulse.vy = 0;
    const block = makeBlock(2);
    const grid = fakeGrid({ blocks: [block] });
    const events = fakeEvents();

    pulse.update(TINY_STEP, grid, events);

    expect(block.alive).toBe(false);
    expect(pulse.vx).toBe(-100);
    expect(pulse.remainingPower).toBe(2);
    expect(events.destroyed).toHaveBeenCalledTimes(1);
  });

  it('deals partial damage to a harder bit, bounces and refills', () => {
    const pulse = makePulse();
    pulse.setDamage(1);
    pulse.vx = 100;
    pulse.vy = 0;
    const block = makeBlock(3);
    const grid = fakeGrid({ blocks: [block] });
    const events = fakeEvents();

    pulse.update(TINY_STEP, grid, events);

    expect(block.alive).toBe(true);
    expect(block.health).toBe(2);
    expect(pulse.vx).toBe(-100);
    expect(pulse.remainingPower).toBe(1);
    expect(events.armor).toHaveBeenCalledTimes(1);
    expect(events.destroyed).not.toHaveBeenCalled();
  });

  it('refills the reserve after a wall bounce', () => {
    const pulse = makePulse();
    pulse.setDamage(4);
    pulse.x = 2;
    pulse.vx = -100;
    pulse.vy = 0;
    pulse.remainingPower = 0;
    const grid = fakeGrid();
    const events = fakeEvents();

    pulse.update(TINY_STEP, grid, events);

    expect(pulse.remainingPower).toBe(4);
    expect(pulse.vx).toBeGreaterThan(0);
    expect(events.wall).toHaveBeenCalled();
  });

  it('detonates a Blast pulse when it breaks a bit', () => {
    const pulse = makePulse('explosive');
    pulse.setDamage(3);
    pulse.vx = 0;
    pulse.vy = 0;
    const center = makeBlock(1);
    const neighbor = makeBlock(1);
    const grid = fakeGrid({ blocks: [center], area: [neighbor] });
    const events = fakeEvents();

    pulse.update(TINY_STEP, grid, events);

    expect(center.alive).toBe(false);
    expect(neighbor.alive).toBe(false);
    expect(events.blast).toHaveBeenCalledTimes(1);
    expect(events.destroyed).toHaveBeenCalledTimes(2);
  });
});
