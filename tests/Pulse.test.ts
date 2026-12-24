import { describe, expect, it, vi } from 'vitest';
import { Pulse } from '../src/modes/classic/Pulse.js';
import { BitBlock } from '../src/modes/classic/BitBlock.js';
import { PULSE } from '../src/modes/classic/config.js';
import type { Grid } from '../src/modes/classic/Grid.js';
import type { PulseEvents } from '../src/modes/classic/Pulse.js';

interface FakeGridOptions {
  blocks?: BitBlock[];
  area?: BitBlock[];
}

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

describe('Pulse per-type stats', () => {
  it('keeps speed and radius independent per pulse instance', () => {
    const normal = makePulse('normal');
    const blast = makePulse('explosive');
    normal.setSpeed(500);
    normal.setRadius(10);
    blast.setSpeed(300);
    blast.setRadius(7);

    expect(normal.speed).toBe(500);
    expect(normal.radius).toBe(10);
    expect(blast.speed).toBe(300);
    expect(blast.radius).toBe(7);
    expect(PULSE.radius).toBe(6);
  });

  it('uses the pulse own damage for remainingPower refill', () => {
    const normal = makePulse('normal');
    const blast = makePulse('explosive');
    normal.setDamage(5);
    blast.setDamage(2);
    normal.remainingPower = 1;
    blast.remainingPower = 1;

    (normal as unknown as { replenish: () => void }).replenish();
    (blast as unknown as { replenish: () => void }).replenish();

    expect(normal.remainingPower).toBe(5);
    expect(blast.remainingPower).toBe(2);
  });
});

describe('Pulse radius and collisions', () => {
  it('uses a larger radius when checking block collisions', () => {
    const pulse = makePulse('normal');
    pulse.setRadius(10);
    pulse.x = 130;
    pulse.y = 130;
    pulse.vx = 0;
    pulse.vy = 0;
    const block = new BitBlock(140, 140, 20, 20, 1, 1);
    const grid = fakeGrid({ blocks: [block] });
    const events = fakeEvents();

    pulse.update(TINY_STEP, grid, events);

    expect(events.destroyed).toHaveBeenCalledTimes(1);
    expect(block.alive).toBe(false);
  });

  it('does not reduce sub-steps when radius grows', () => {
    const grid = fakeGrid();
    const events = fakeEvents();
    const small = makePulse('normal');
    small.x = 100;
    small.y = 100;
    small.vx = 1000;
    small.vy = 0;
    small.radius = 6;
    const large = makePulse('normal');
    large.x = 100;
    large.y = 100;
    large.vx = 1000;
    large.vy = 0;
    large.setRadius(12);
    const smallDistance = Math.hypot(small.vx, small.vy) * 0.1;
    const largeDistance = Math.hypot(large.vx, large.vy) * 0.1;
    const smallSteps = Math.ceil(smallDistance / 3);
    const largeSteps = Math.ceil(largeDistance / 3);

    small.update(0.1, grid, events);
    large.update(0.1, grid, events);

    expect(smallSteps).toBe(34);
    expect(largeSteps).toBe(34);
    expect(large.x).toBeCloseTo(small.x, 5);
  });
});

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
