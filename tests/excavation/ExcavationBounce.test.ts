import { beforeEach, describe, expect, it } from 'vitest';
import { ExcavationGame } from '../../src/modes/excavation/ExcavationGame.js';
import { EXCAVATION_WORLD } from '../../src/modes/excavation/ExcavationWorld.js';

interface TestPulse { x: number; y: number; vx: number; vy: number; type: string }
// The tests place pulses and read the map directly, so private fields are exposed once here.
interface Internals { world: Uint8Array; pulses: TestPulse[]; cpuCycles: number }

const index = (x: number, y: number): number => y * EXCAVATION_WORLD.width + x;

function createGame(): { game: ExcavationGame; internals: Internals } {
  const game = new ExcavationGame({} as HTMLCanvasElement, () => undefined);
  return { game, internals: game as unknown as Internals };
}

function launch(motion: Partial<TestPulse>, type: 'normal' | 'explosive' | 'piercing' = 'normal') {
  const { game, internals } = createGame();
  game.addPulse(type);
  Object.assign(internals.pulses[0], { x: 1280.5, y: 1024.5, vx: 0, vy: 0, ...motion });
  return { game, internals, pulse: internals.pulses[0] };
}

function run(game: ExcavationGame, pulse: TestPulse, seconds: number): boolean {
  const start = { vx: pulse.vx, vy: pulse.vy };
  for (let time = 0; time < seconds; time += 1 / 60) {
    game.update(1 / 60);
    if (pulse.vx !== start.vx || pulse.vy !== start.vy) return true;
  }
  return false;
}

// The starting room spans x 1276..1283 and y 1021..1026.
describe('Excavation bounce', () => {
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
  });

  it.each([
    ['right, mid row', { vx: 3.2 }, 'vx', [1284, 1024]],
    ['right, across two rows', { vx: 3.2, y: 1024.95 }, 'vx', [1284, 1024]],
    ['left, across two rows', { vx: -3.2, y: 1024.95 }, 'vx', [1275, 1024]],
    ['down, across two columns', { vy: 3.2, x: 1280.95 }, 'vy', [1280, 1027]],
    ['up, across two columns', { vy: -3.2, x: 1280.95 }, 'vy', [1280, 1020]],
  ] as const)('breaks only one bit and reflects: %s', (_name, motion, axis, [x, y]) => {
    const { game, internals, pulse } = launch(motion);
    const before = internals.pulses[0][axis];
    expect(run(game, pulse, 3)).toBe(true);
    expect(Math.sign(pulse[axis])).toBe(-Math.sign(before));
    expect(game.getState().excavatedCount).toBe(49);
    expect(internals.world[index(x, y)]).toBe(0);
  });

  it('does not tunnel with a long frame at high speed', () => {
    const { game, internals, pulse } = launch({ vx: 60 });
    game.update(0.1);
    expect(pulse.vx).toBe(-60);
    expect(internals.world[index(1284, 1024)]).toBe(0);
    expect(internals.world[index(1285, 1024)]).not.toBe(0);
  });

  it('spends extra normal damage before bouncing', () => {
    const { game, internals } = createGame();
    internals.cpuCycles = 1000;
    game.buyUpgrade('normalDamage');
    game.addPulse('normal');
    const pulse = internals.pulses[0];
    Object.assign(pulse, { vx: 3.2, vy: 0 });
    expect(run(game, pulse, 3)).toBe(true);
    expect(game.getState().excavatedCount).toBe(50);
    expect(internals.world[index(1286, 1024)]).not.toBe(0);
  });

  it('blasts a 3x3 area and bounces', () => {
    const { game, internals, pulse } = launch({ vx: 3.2 }, 'explosive');
    expect(run(game, pulse, 3)).toBe(true);
    // Centered on (1284, 1024): the column at x 1283 was already open.
    for (let y = 1023; y <= 1025; y++) {
      for (let x = 1283; x <= 1285; x++) expect(internals.world[index(x, y)]).toBe(0);
    }
    expect(game.getState().excavatedCount).toBe(54);
  });

  it('pierces several bits without bouncing', () => {
    const { game, internals, pulse } = launch({ vx: 3.2 }, 'piercing');
    expect(run(game, pulse, 3)).toBe(false);
    for (let x = 1284; x <= 1288; x++) expect(internals.world[index(x, 1024)]).toBe(0);
  });

  it('reflects at the edge of the world', () => {
    const { game, pulse } = launch({ x: 0.5, y: 0.5, vx: -3.2 }, 'piercing');
    game.update(0.2);
    expect(pulse.vx).toBe(3.2);
    expect(pulse.x).toBeGreaterThanOrEqual(0);
  });
});
