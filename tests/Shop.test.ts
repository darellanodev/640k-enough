import { describe, it, expect, vi } from 'vitest';
import { Shop } from '../src/modes/classic/Shop.js';
import type { ShopGame } from '../src/modes/classic/Shop.js';
import {
  BANK_ARCHITECTURE,
  CELL_ARCHITECTURE,
  CHIP_ARCHITECTURE,
  PULSE,
  SIZE_DAMAGE_PER_LEVEL,
  UPGRADES,
} from '../src/modes/classic/config.js';

const extraPulse = UPGRADES.find((upgrade) => upgrade.id === 'extraPulse');
if (!extraPulse) throw new Error('The extraPulse upgrade is missing from config.ts');

function createShop(game: ShopGame = {} as ShopGame): Shop {
  return new Shop(game);
}

function makeShopGame(overrides: Partial<ShopGame> = {}): ShopGame {
  return {
    state: { cycles: 1_000_000, pulses: 1, architectureTier: 'bit', sector: 1, finished: false },
    spend: vi.fn(() => true),
    addPulse: vi.fn(),
    addCellPulse: vi.fn(),
    addChipPulse: vi.fn(),
    addBankPulse: vi.fn(),
    setPulseSpeed: vi.fn(),
    setPulseDamage: vi.fn(),
    setPulseRadius: vi.fn(),
    setCellPulseSpeed: vi.fn(),
    setCellPulseDamage: vi.fn(),
    setCellPulseRadius: vi.fn(),
    setChipPulseSpeed: vi.fn(),
    setChipPulseDamage: vi.fn(),
    setChipPulseRadius: vi.fn(),
    setBankPulseSpeed: vi.fn(),
    setBankPulseDamage: vi.fn(),
    setBankPulseRadius: vi.fn(),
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
      state: { cycles: 0, pulses: 1, architectureTier: 'bit' },
      spend: vi.fn(() => true),
      addPulse: vi.fn(),
      addCellPulse: vi.fn(),
      addChipPulse: vi.fn(),
      addBankPulse: vi.fn(),
      setPulseSpeed: vi.fn(),
      setPulseDamage: vi.fn(),
      setPulseRadius: vi.fn(),
      setCellPulseSpeed: vi.fn(),
      setCellPulseDamage: vi.fn(),
      setCellPulseRadius: vi.fn(),
      setChipPulseSpeed: vi.fn(),
      setChipPulseDamage: vi.fn(),
      setChipPulseRadius: vi.fn(),
      setBankPulseSpeed: vi.fn(),
      setBankPulseDamage: vi.fn(),
      setBankPulseRadius: vi.fn(),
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
    expect(game.setPulseDamage).toHaveBeenCalledWith(
      'explosive',
      PULSE.damage * (1 + SIZE_DAMAGE_PER_LEVEL),
    );
    expect(game.setPulseSpeed).not.toHaveBeenCalledWith('normal', expect.anything());
  });

  it('adds a damage bonus per size level to bit and tier pulses', () => {
    const game = makeShopGame();
    const shop = new Shop(game);

    shop.load({
      normalPulseDamage: 2,
      normalPulseSize: 2,
      cellPulseDamage: 2,
      cellPulseSize: 2,
      bankPulseSize: 6,
    });

    expect(game.setPulseDamage).toHaveBeenCalledWith(
      'normal',
      (PULSE.damage + 2) * (1 + 2 * SIZE_DAMAGE_PER_LEVEL),
    );
    expect(game.setCellPulseDamage).toHaveBeenCalledWith(
      (CELL_ARCHITECTURE.pulse.damage + 2 * CELL_ARCHITECTURE.damagePerLevel) *
        (1 + 2 * SIZE_DAMAGE_PER_LEVEL),
    );
    expect(game.setBankPulseDamage).toHaveBeenLastCalledWith(
      BANK_ARCHITECTURE.pulse.damage * (1 + 6 * SIZE_DAMAGE_PER_LEVEL),
    );
  });

  it('applies permanent unlock upgrades by adding a pulse of that type', () => {
    const game = {
      state: { cycles: 0, pulses: 1, architectureTier: 'bit' },
      spend: vi.fn(() => true),
      addPulse: vi.fn(),
      addCellPulse: vi.fn(),
      addChipPulse: vi.fn(),
      addBankPulse: vi.fn(),
      setPulseSpeed: vi.fn(),
      setPulseDamage: vi.fn(),
      setPulseRadius: vi.fn(),
      setCellPulseSpeed: vi.fn(),
      setCellPulseDamage: vi.fn(),
      setCellPulseRadius: vi.fn(),
      setChipPulseSpeed: vi.fn(),
      setChipPulseDamage: vi.fn(),
      setChipPulseRadius: vi.fn(),
      setBankPulseSpeed: vi.fn(),
      setBankPulseDamage: vi.fn(),
      setBankPulseRadius: vi.fn(),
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

  it('shows Chip Pulses and hides bit and Cell groups in the chip tier', () => {
    const game = makeShopGame({
      state: { cycles: 1_000_000, architectureTier: 'chip' } as unknown as ShopGame['state'],
    });
    const shop = new Shop(game);

    expect(shop.getItems().map((item) => item.id)).toEqual([
      'extraChipPulse',
      'chipPulseDamage',
      'chipPulseSpeed',
      'chipPulseSize',
      'clickSize',
      'clickBonus',
    ]);
    expect(shop.buy('extraPulse')).toBe(false);
    expect(shop.buy('extraCellPulse')).toBe(false);
    expect(shop.buy('extraBankPulse')).toBe(false);
    expect(shop.buy('extraChipPulse')).toBe(true);
    expect(game.addChipPulse).toHaveBeenCalledTimes(1);
    expect(shop.buy('chipPulseDamage')).toBe(true);
    expect(game.setChipPulseDamage).toHaveBeenCalledWith(
      CHIP_ARCHITECTURE.pulse.damage + CHIP_ARCHITECTURE.damagePerLevel,
    );
  });

  it('shows Bank Pulses and applies their typed stats in the bank tier', () => {
    const game = makeShopGame({
      state: { cycles: 1_000_000, architectureTier: 'bank' } as unknown as ShopGame['state'],
    });
    const shop = new Shop(game);

    expect(shop.getItems().map((item) => item.id)).toEqual([
      'extraBankPulse',
      'bankPulseDamage',
      'bankPulseSpeed',
      'bankPulseSize',
      'clickSize',
      'clickBonus',
    ]);
    expect(shop.buy('extraChipPulse')).toBe(false);
    expect(shop.buy('extraBankPulse')).toBe(true);
    expect(game.addBankPulse).toHaveBeenCalledTimes(1);
    expect(shop.buy('bankPulseSpeed')).toBe(true);
    expect(game.setBankPulseSpeed).toHaveBeenCalledWith(
      BANK_ARCHITECTURE.pulse.speed * (1 + BANK_ARCHITECTURE.speedPerLevel),
    );
    expect(shop.buy('bankPulseSize')).toBe(true);
    expect(game.setBankPulseRadius).toHaveBeenCalledWith(
      Math.min(
        BANK_ARCHITECTURE.pulse.maxRadius,
        BANK_ARCHITECTURE.pulse.radius + BANK_ARCHITECTURE.radiusPerLevel,
      ),
    );
  });
});

describe('Shop dynamic Bit pulse caps', () => {
  it('blocks extra pulses at the current cap and shows the next expansion Cell', () => {
    const game = makeShopGame();
    const shop = new Shop(game);
    shop.load({ extraPulse: 3 });

    const blocked = shop.getItems().find((item) => item.id === 'extraPulse');
    expect(blocked).toMatchObject({
      level: 3,
      cap: 3,
      capBlocked: true,
      affordable: false,
      nextCapCell: 2,
    });
    expect(shop.buy('extraPulse')).toBe(false);
    expect(game.spend).not.toHaveBeenCalled();

    game.state.sector = 3;
    const expanded = shop.getItems().find((item) => item.id === 'extraPulse');
    expect(expanded).toMatchObject({
      cap: 4,
      capBlocked: false,
      affordable: true,
      nextCapCell: 4,
    });
    expect(shop.buy('extraPulse')).toBe(true);
    expect(game.spend).toHaveBeenCalledTimes(1);
  });

  it('applies the same dynamic cap to Blast pulses on a four-Cell cadence', () => {
    const game = makeShopGame();
    const shop = new Shop(game);
    shop.load({ explosivePulse: 1 });

    const blocked = shop.getItems().find((item) => item.id === 'explosivePulse');
    expect(blocked).toMatchObject({
      level: 1,
      cap: 1,
      capBlocked: true,
      affordable: false,
      nextCapCell: 4,
    });
    expect(shop.buy('explosivePulse')).toBe(false);
    expect(game.spend).not.toHaveBeenCalled();

    game.state.sector = 5;
    const expanded = shop.getItems().find((item) => item.id === 'explosivePulse');
    expect(expanded).toMatchObject({
      cap: 2,
      capBlocked: false,
      affordable: true,
      nextCapCell: 8,
    });
    expect(shop.buy('explosivePulse')).toBe(true);
    expect(shop.buy('explosivePulse')).toBe(false);
    expect(game.spend).toHaveBeenCalledTimes(1);
  });

  it('keeps legacy levels above the cap and reports them as blocked', () => {
    const game = makeShopGame();
    const shop = new Shop(game);
    shop.load({ extraPulse: 5, explosivePulse: 4 });

    expect(shop.levels.extraPulse).toBe(5);
    expect(shop.levels.explosivePulse).toBe(4);
    const items = shop.getItems();
    expect(items.find((item) => item.id === 'extraPulse')).toMatchObject({
      level: 5,
      cap: 3,
      capBlocked: true,
      affordable: false,
      nextCapCell: 2,
    });
    expect(items.find((item) => item.id === 'explosivePulse')).toMatchObject({
      level: 4,
      cap: 1,
      capBlocked: true,
      affordable: false,
      nextCapCell: 4,
    });
    expect(shop.buy('extraPulse')).toBe(false);
    expect(shop.buy('explosivePulse')).toBe(false);
    expect(game.spend).not.toHaveBeenCalled();
  });
});

describe('Shop architecture rebalance', () => {
  it('uses the rebalanced architecture tiers and Bank upgrade base prices', () => {
    expect(CELL_ARCHITECTURE.pulse.damage).toBe(250);
    expect(CELL_ARCHITECTURE.pulse.speed).toBe(360);
    expect(CELL_ARCHITECTURE.damagePerLevel).toBe(50);

    expect(CHIP_ARCHITECTURE.unlockCost).toBe(700_000);
    expect(CHIP_ARCHITECTURE.pulse.damage).toBe(450);
    expect(CHIP_ARCHITECTURE.pulse.speed).toBe(340);
    expect(CHIP_ARCHITECTURE.damagePerLevel).toBe(250);

    expect(BANK_ARCHITECTURE.unlockCost).toBe(4_000_000);
    expect(BANK_ARCHITECTURE.pulse.damage).toBe(5000);
    expect(BANK_ARCHITECTURE.pulse.speed).toBe(320);
    expect(BANK_ARCHITECTURE.damagePerLevel).toBe(9000);

    const priceOf = (id: string) => UPGRADES.find((item) => item.id === id)?.basePrice;
    expect(priceOf('extraChipPulse')).toBe(200_000);
    expect(priceOf('extraBankPulse')).toBe(750_000);
    expect(priceOf('bankPulseDamage')).toBe(1_800_000);
    expect(priceOf('bankPulseSpeed')).toBe(1_300_000);
    expect(priceOf('bankPulseSize')).toBe(2_000_000);
  });
});

describe('Shop.reset', () => {
  it('zeroes every level, clears click bonuses and restores base pulse stats', () => {
    const game = {
      state: { cycles: 0, pulses: 1, architectureTier: 'bit' },
      spend: vi.fn(() => true),
      addPulse: vi.fn(),
      addCellPulse: vi.fn(),
      addChipPulse: vi.fn(),
      addBankPulse: vi.fn(),
      setPulseSpeed: vi.fn(),
      setPulseDamage: vi.fn(),
      setPulseRadius: vi.fn(),
      setCellPulseSpeed: vi.fn(),
      setCellPulseDamage: vi.fn(),
      setCellPulseRadius: vi.fn(),
      setChipPulseSpeed: vi.fn(),
      setChipPulseDamage: vi.fn(),
      setChipPulseRadius: vi.fn(),
      setBankPulseSpeed: vi.fn(),
      setBankPulseDamage: vi.fn(),
      setBankPulseRadius: vi.fn(),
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

  it('resets Cell, Chip and Bank levels and restores their base stats', () => {
    const game = makeShopGame();
    const shop = new Shop(game);

    shop.load({
      extraChipPulse: 1,
      chipPulseDamage: 2,
      chipPulseSpeed: 2,
      chipPulseSize: 2,
      extraBankPulse: 1,
      bankPulseDamage: 2,
      bankPulseSpeed: 2,
      bankPulseSize: 2,
    });
    vi.clearAllMocks();
    shop.reset();

    for (const id of [
      'extraChipPulse',
      'chipPulseDamage',
      'chipPulseSpeed',
      'chipPulseSize',
      'extraBankPulse',
      'bankPulseDamage',
      'bankPulseSpeed',
      'bankPulseSize',
    ] as const) {
      expect(shop.levels[id]).toBe(0);
    }
    expect(game.setChipPulseDamage).toHaveBeenCalledWith(CHIP_ARCHITECTURE.pulse.damage);
    expect(game.setChipPulseSpeed).toHaveBeenCalledWith(CHIP_ARCHITECTURE.pulse.speed);
    expect(game.setChipPulseRadius).toHaveBeenCalledWith(CHIP_ARCHITECTURE.pulse.radius);
    expect(game.setBankPulseDamage).toHaveBeenCalledWith(BANK_ARCHITECTURE.pulse.damage);
    expect(game.setBankPulseSpeed).toHaveBeenCalledWith(BANK_ARCHITECTURE.pulse.speed);
    expect(game.setBankPulseRadius).toHaveBeenCalledWith(BANK_ARCHITECTURE.pulse.radius);
    expect(game.addChipPulse).not.toHaveBeenCalled();
    expect(game.addBankPulse).not.toHaveBeenCalled();
  });
});
