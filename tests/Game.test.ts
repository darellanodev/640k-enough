import { beforeAll, describe, expect, it } from 'vitest';
import { Game } from '../src/Game.js';
import { ACHIEVEMENTS, UPGRADES } from '../src/config.js';

// Fake just enough of the browser for Game and Grid to construct and run logic.
function fakeContext(): CanvasRenderingContext2D {
  const noop = () => {};
  return new Proxy({} as Record<string, unknown>, {
    get: (target, property) => (property in target ? target[property as string] : noop),
    set: (target, property, value) => {
      target[property as string] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

function makeCanvas(): HTMLCanvasElement {
  const ctx = fakeContext();
  return {
    clientWidth: 640,
    clientLeft: 0,
    clientTop: 0,
    width: 0,
    height: 0,
    addEventListener: () => {},
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
    getContext: () => ctx,
  } as unknown as HTMLCanvasElement;
}

function makeGame(): Game {
  return new Game(makeCanvas(), () => {}, () => {});
}

beforeAll(() => {
  globalThis.document = {
    createElement: () => makeCanvas(),
  } as unknown as Document;
  globalThis.window = { devicePixelRatio: 1 } as unknown as Window & typeof globalThis;
  globalThis.ResizeObserver = class {
    observe(): void {}
  } as unknown as typeof ResizeObserver;
});

function fund(game: Game): void {
  game.state.cycles = 1_000_000;
}

// Stop achievement rewards from changing the cycle count while testing a price.
function lockAchievements(game: Game): void {
  for (const achievement of ACHIEVEMENTS) game.achievements.completed.add(achievement.id);
}

describe('temporary piercing pulse', () => {
  it('setAutoBuyPiercing updates state for UI/save', () => {
    const game = makeGame();
    expect(game.state.autoBuyPiercing).toBe(false);
    game.setAutoBuyPiercing(true);
    expect(game.autoBuyPiercing).toBe(true);
    expect(game.state.autoBuyPiercing).toBe(true);
    game.setAutoBuyPiercing(false);
    expect(game.state.autoBuyPiercing).toBe(false);
  });

  it('buys one temporary piercing pulse and charges the price', () => {
    const game = makeGame();
    fund(game);
    lockAchievements(game);
    const before = game.pulses.length;

    expect(game.buyTemporaryPiercing()).toBe(true);

    expect(game.pulses).toHaveLength(before + 1);
    const bought = game.pulses[game.pulses.length - 1];
    expect(bought.type).toBe('piercing');
    expect(bought.temporary).toBe(true);
    expect(game.state.cycles).toBe(1_000_000 - 1000);
  });

  it('allows at most three purchases per Cell', () => {
    const game = makeGame();
    fund(game);

    expect(game.buyTemporaryPiercing()).toBe(true);
    expect(game.buyTemporaryPiercing()).toBe(true);
    expect(game.buyTemporaryPiercing()).toBe(true);
    expect(game.buyTemporaryPiercing()).toBe(false);
    expect(game.piercingPurchasedThisSector).toBe(3);
    expect(game.getTemporaryPiercingItem().count).toBe(3);
    expect(game.getTemporaryPiercingItem().canBuy).toBe(false);
  });

  it('removes temporary pulses but keeps permanent ones on sector advance', () => {
    const game = makeGame();
    fund(game);
    game.addPulse('normal');
    game.buyTemporaryPiercing();
    expect(game.pulses.some((pulse) => pulse.temporary)).toBe(true);

    game.pendingAdvance = true;
    game.advanceSector();

    expect(game.pulses.every((pulse) => !pulse.temporary)).toBe(true);
    expect(game.pulses.some((pulse) => pulse.type === 'normal')).toBe(true);
    expect(game.piercingPurchasedThisSector).toBe(0);
  });

  it('auto-buys exactly one pulse when enabled and affordable', () => {
    const game = makeGame();
    fund(game);
    game.setAutoBuyPiercing(true);

    game.pendingAdvance = true;
    game.advanceSector();

    expect(game.piercingPurchasedThisSector).toBe(1);
    expect(game.pulses.filter((pulse) => pulse.temporary)).toHaveLength(1);
  });

  it('does not auto-buy when disabled or when the price is too high', () => {
    const disabled = makeGame();
    fund(disabled);
    disabled.pendingAdvance = true;
    disabled.advanceSector();
    expect(disabled.piercingPurchasedThisSector).toBe(0);

    const poor = makeGame();
    poor.state.cycles = 0;
    lockAchievements(poor);
    poor.setAutoBuyPiercing(true);
    poor.pendingAdvance = true;
    poor.advanceSector();
    expect(poor.piercingPurchasedThisSector).toBe(0);
  });

  it('counts temporary pulses for pulse achievements', () => {
    const game = makeGame();
    fund(game);
    expect(game.pulses).toHaveLength(1);

    game.buyTemporaryPiercing();

    expect(game.pulses).toHaveLength(2);
    expect(game.achievements.completed.has('secondPulse')).toBe(true);
  });

  it('does not count temporary pulses toward Full Spec', () => {
    const game = makeGame();
    fund(game);
    expect(game.upgradeLevels).toEqual(UPGRADES.map(() => 0));

    game.buyTemporaryPiercing();

    expect(game.upgradeLevels).toEqual(UPGRADES.map(() => 0));
    expect(game.achievements.completed.has('fullSpec')).toBe(false);
  });
});

describe('progressive shop unlock', () => {
  it('starts locked and unlocks on the first temporary Piercing purchase', () => {
    const game = makeGame();
    fund(game);
    expect(game.piercingUnlocked).toBe(false);

    game.buyTemporaryPiercing();

    expect(game.piercingUnlocked).toBe(true);
  });

  it('stays unlocked after a Cell clear removes the temporary pulse', () => {
    const game = makeGame();
    fund(game);
    game.buyTemporaryPiercing();

    game.pendingAdvance = true;
    game.advanceSector();

    expect(game.pulses.some((pulse) => pulse.temporary)).toBe(false);
    expect(game.piercingUnlocked).toBe(true);
  });

  it('unlocks through auto-buy on a new Cell', () => {
    const game = makeGame();
    fund(game);
    game.setAutoBuyPiercing(true);

    game.pendingAdvance = true;
    game.advanceSector();

    expect(game.piercingPurchasedThisSector).toBe(1);
    expect(game.piercingUnlocked).toBe(true);
  });
});
