import { describe, it, expect } from 'vitest';
import { Shop } from '../src/Shop.js';
import type { ShopGame } from '../src/Shop.js';
import { UPGRADES } from '../src/config.js';

const extraPulse = UPGRADES.find((upgrade) => upgrade.id === 'extraPulse');
if (!extraPulse) throw new Error('The extraPulse upgrade is missing from config.ts');

// getPrice() does not use the game, so an empty one is enough here.
function createShop(): Shop {
  return new Shop({} as ShopGame);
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
