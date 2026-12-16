import { describe, it, expect, vi } from 'vitest';
import { Shop } from '../src/Shop.js';
import type { ShopGame } from '../src/Shop.js';
import { PULSE, UPGRADES } from '../src/config.js';

const extraPulse = UPGRADES.find((upgrade) => upgrade.id === 'extraPulse');
if (!extraPulse) throw new Error('The extraPulse upgrade is missing from config.ts');

function createShop(game: ShopGame = {} as ShopGame): Shop {
  return new Shop(game);
}

function makeShopGame(overrides: Partial<ShopGame> = {}): ShopGame {
  return {
    state: { cycles: 1_000_000, pulses: 1 },
    spend: vi.fn(() => true),
    addPulse: vi.fn(),
    addCellPulse: vi.fn(),
    setPulseSpeed: vi.fn(),
    setPulseDamage: vi.fn(),
    setPulseRadius: vi.fn(),
    setCellPulseSpeed: vi.fn(),
    setCellPulseDamage: vi.fn(),
    setCellPulseRadius: vi.fn(),
    setUpgradeLevels: vi.fn(),
    clickSize: 0,
    clickBonus: 0,
    piercingUnlocked: false,
    ...overrides,
  } as unknown as ShopGame;
}

describe('Shop.getPrice', () => {
  it('returns the base price at level 0', () => {
    const shop = createShop();
    expect(shop.getPrice(extraPulse)).toBe(extraPulse.basePrice);
  });

  it('grows with each level', () => {
    const shop = createShop();
    shop.levels.extraPulse = 1;
    expect(shop.getPrice(extraPulse)).toBe(Math.floor(extraPulse.basePrice * extraPulse.growth));
  });

  it('always returns a whole number', () => {
    const shop = createShop();
    shop.levels.extraPulse = 3;
    expect(Number.isInteger(shop.getPrice(extraPulse))).toBe(true);
  });
});

describe('Shop per-type upgrades', () => {
  it('applies damage, speed and size only to the matching pulse type', () => {
    const game = {
      state: { cycles: 0, pulses: 1 },
      spend: vi.fn(() => true),
      addPulse: vi.fn(),
    addCellPulse: vi.fn(),
      setPulseSpeed: vi.fn(),
      setPulseDamage: vi.fn(),
      setPulseRadius: vi.fn(),
    setCellPulseSpeed: vi.fn(),
    setCellPulseDamage: vi.fn(),
    setCellPulseRadius: vi.fn(),
      setUpgradeLevels: vi.fn(),
      clickSize: 0,
      clickBonus: 0,
    } as unknown as ShopGame;
    const shop = new Shop(game);

    shop.load({
      normalPulseDamage: 2,
      explosivePulseSpeed: 3,
      piercingPulseSize: 4,
      explosivePulseSize: 1,
    });

    expect(game.setPulseDamage).toHaveBeenCalledWith('normal', PULSE.damage + 2);
    expect(game.setPulseSpeed).toHaveBeenCalledWith('explosive', PULSE.speed * 1.3);
    expect(game.setPulseRadius).toHaveBeenCalledWith('piercing', PULSE.radius + 4);
    expect(game.setPulseRadius).toHaveBeenCalledWith('explosive', PULSE.radius + 1);
    expect(game.setPulseDamage).not.toHaveBeenCalledWith('explosive', expect.anything());
    expect(game.setPulseSpeed).not.toHaveBeenCalledWith('normal', expect.anything());
  });

  it('applies permanent unlock upgrades by adding a pulse of that type', () => {
    const game = {
      state: { cycles: 0, pulses: 1 },
      spend: vi.fn(() => true),
      addPulse: vi.fn(),
    addCellPulse: vi.fn(),
      setPulseSpeed: vi.fn(),
      setPulseDamage: vi.fn(),
      setPulseRadius: vi.fn(),
    setCellPulseSpeed: vi.fn(),
    setCellPulseDamage: vi.fn(),
    setCellPulseRadius: vi.fn(),
      setUpgradeLevels: vi.fn(),
      clickSize: 0,
      clickBonus: 0,
    } as unknown as ShopGame;
    const shop = new Shop(game);

    shop.load({
      explosivePulse: 1,
      piercingPulse: 2,
    });

    expect(game.addPulse).toHaveBeenCalledWith('explosive');
    expect(game.addPulse).not.toHaveBeenCalledWith('piercing');
    expect(game.addPulse).toHaveBeenCalledTimes(1);
  });
});

describe('Shop progressive unlocking', () => {
  it('shows only the main pulses and manual click upgrades on a new game', () => {
    const shop = new Shop(makeShopGame());
    const items = shop.getItems();

    expect(items.map((item) => item.id)).toEqual(['extraPulse', 'explosivePulse', 'clickSize', 'clickBonus']);
  });

  it('unlocks Normal after the first Extra Pulse', () => {
    const shop = new Shop(makeShopGame());
    expect(shop.getItems().some((item) => item.group === 'normal')).toBe(false);

    shop.levels.extraPulse = 1;

    expect(shop.getItems().map((item) => item.id)).toEqual([
      'extraPulse',
      'normalPulseDamage',
      'normalPulseSpeed',
      'normalPulseSize',
      'explosivePulse',
      'clickSize',
      'clickBonus',
    ]);
  });

  it('keeps sub-upgrades visible on old saves with levels but no pulse purchase', () => {
    const game = makeShopGame();
    const shop = new Shop(game);
    shop.load({ normalPulseDamage: 2, explosivePulseSpeed: 1, piercingPulseSize: 1 });

    const ids = shop.getItems().map((item) => item.id);
    expect(ids).toContain('normalPulseDamage');
    expect(ids).toContain('explosivePulseDamage');
    expect(ids).toContain('piercingPulseDamage');
    expect(shop.buy('normalPulseSpeed')).toBe(true);
    expect(shop.buy('explosivePulseDamage')).toBe(true);
    expect(shop.buy('piercingPulseDamage')).toBe(true);
    expect(game.spend).toHaveBeenCalledTimes(3);
  });

  it('unlocks Blast after the first Blast Pulse', () => {
    const shop = new Shop(makeShopGame());
    expect(shop.getItems().some((item) => item.group === 'blast')).toBe(false);

    shop.levels.explosivePulse = 1;

    expect(shop.getItems().some((item) => item.group === 'blast')).toBe(true);
  });

  it('blocks buying upgrades of a locked group', () => {
    const game = makeShopGame();
    const shop = new Shop(game);

    expect(shop.buy('normalPulseDamage')).toBe(false);
    expect(shop.buy('explosivePulseDamage')).toBe(false);
    expect(shop.buy('piercingPulseDamage')).toBe(false);
    expect(shop.levels.normalPulseDamage).toBe(0);
    expect(game.spend).not.toHaveBeenCalled();
    expect(shop.levels.explosivePulseDamage).toBe(0);
    expect(shop.levels.piercingPulseDamage).toBe(0);
  });

  it('unlocks Piercing once the first temporary Piercing Pulse is bought', () => {
    const game = makeShopGame({ piercingUnlocked: true });
    const shop = new Shop(game);

    expect(shop.getItems().some((item) => item.group === 'piercing')).toBe(true);
    expect(shop.buy('piercingPulseDamage')).toBe(true);
    expect(game.spend).toHaveBeenCalledTimes(1);
  });

  it('shows Cell Pulses and Manual Click in the cell tier and hides bit pulse groups', () => {
    const game = makeShopGame({
      state: { cycles: 1_000_000, architectureTier: 'cell' } as unknown as ShopGame['state'],
    });
    const shop = new Shop(game);

    const ids = shop.getItems().map((item) => item.id);
    expect(ids).toEqual([
      'extraCellPulse',
      'cellPulseDamage',
      'cellPulseSpeed',
      'cellPulseSize',
      'clickSize',
      'clickBonus',
    ]);
    expect(shop.buy('extraPulse')).toBe(false);
    expect(shop.buy('extraCellPulse')).toBe(true);
    expect(game.addCellPulse).toHaveBeenCalledTimes(1);
  });
});

describe('Shop.reset', () => {
  it('zeroes every level, clears click bonuses and restores base pulse stats', () => {
    const game = {
      state: { cycles: 0, pulses: 1 },
      spend: vi.fn(() => true),
      addPulse: vi.fn(),
    addCellPulse: vi.fn(),
      setPulseSpeed: vi.fn(),
      setPulseDamage: vi.fn(),
      setPulseRadius: vi.fn(),
    setCellPulseSpeed: vi.fn(),
    setCellPulseDamage: vi.fn(),
    setCellPulseRadius: vi.fn(),
      setUpgradeLevels: vi.fn(),
      clickSize: 0,
      clickBonus: 0,
      piercingUnlocked: false,
    } as unknown as ShopGame & {
      setPulseDamage: ReturnType<typeof vi.fn>;
      setPulseSpeed: ReturnType<typeof vi.fn>;
      setPulseRadius: ReturnType<typeof vi.fn>;
      setUpgradeLevels: ReturnType<typeof vi.fn>;
      addPulse: ReturnType<typeof vi.fn>;
    };
    const shop = new Shop(game);

    shop.load({
      extraPulse: 2,
      explosivePulse: 1,
      clickSize: 3,
      clickBonus: 4,
      normalPulseDamage: 2,
      normalPulseSpeed: 1,
      normalPulseSize: 5,
    });
    game.clickSize = 9;
    game.clickBonus = 7;
    vi.clearAllMocks();

    shop.reset();

    for (const upgrade of UPGRADES) expect(shop.levels[upgrade.id]).toBe(0);
    expect(game.clickSize).toBe(0);
    expect(game.clickBonus).toBe(0);
    expect(game.setUpgradeLevels).toHaveBeenCalledWith(shop.levels);
    expect(game.setPulseDamage).toHaveBeenCalledWith('normal', PULSE.damage);
    expect(game.setPulseSpeed).toHaveBeenCalledWith('normal', PULSE.speed);
    expect(game.setPulseRadius).toHaveBeenCalledWith('normal', PULSE.radius);
    expect(game.addPulse).not.toHaveBeenCalled();
  });
});
