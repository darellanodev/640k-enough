export type ExcavationPulseType = 'normal' | 'explosive' | 'piercing';

export type ExcavationUpgradeId =
  | 'normalPulse'
  | 'explosivePulse'
  | 'piercingPulse'
  | 'normalDamage'
  | 'normalSpeed'
  | 'normalSize'
  | 'explosiveDamage'
  | 'explosiveSpeed'
  | 'explosiveSize'
  | 'piercingDamage'
  | 'piercingSpeed'
  | 'piercingSize'
  | 'clickSize'
  | 'clickBonus';

export type ExcavationUpgradeLevels = Record<ExcavationUpgradeId, number>;

export const ZERO_EXCAVATION_LEVELS: ExcavationUpgradeLevels = {
  normalPulse: 0,
  explosivePulse: 0,
  piercingPulse: 0,
  normalDamage: 0,
  normalSpeed: 0,
  normalSize: 0,
  explosiveDamage: 0,
  explosiveSpeed: 0,
  explosiveSize: 0,
  piercingDamage: 0,
  piercingSpeed: 0,
  piercingSize: 0,
  clickSize: 0,
  clickBonus: 0,
};

const BASE_PRICES: Record<ExcavationUpgradeId, number> = {
  normalPulse: 20,
  explosivePulse: 100,
  piercingPulse: 400,
  normalDamage: 60,
  normalSpeed: 80,
  normalSize: 120,
  explosiveDamage: 150,
  explosiveSpeed: 180,
  explosiveSize: 220,
  piercingDamage: 350,
  piercingSpeed: 400,
  piercingSize: 450,
  clickSize: 50,
  clickBonus: 75,
};

export interface ExcavationShopItem {
  id: ExcavationUpgradeId;
  name: string;
  level: number;
  price: number;
  affordable: boolean;
}

export function excavationUpgradePrice(id: ExcavationUpgradeId, level: number): number {
  return Math.floor(BASE_PRICES[id] * 1.35 ** level);
}

export class ExcavationShop {
  constructor(public levels: ExcavationUpgradeLevels = { ...ZERO_EXCAVATION_LEVELS }) {}

  getItems(cycles: number): ExcavationShopItem[] {
    const names: Record<ExcavationUpgradeId, string> = {
      normalPulse: 'Normal Pulse',
      explosivePulse: 'Blast Pulse',
      piercingPulse: 'Piercing Pulse',
      normalDamage: 'Normal Damage',
      normalSpeed: 'Normal Speed',
      normalSize: 'Normal Size',
      explosiveDamage: 'Blast Damage',
      explosiveSpeed: 'Blast Speed',
      explosiveSize: 'Blast Size',
      piercingDamage: 'Piercing Damage',
      piercingSpeed: 'Piercing Speed',
      piercingSize: 'Piercing Size',
      clickSize: 'Click Size',
      clickBonus: 'Click Bonus',
    };
    return (Object.keys(names) as ExcavationUpgradeId[]).map((id) => {
      const price = excavationUpgradePrice(id, this.levels[id]);
      return { id, name: names[id], level: this.levels[id], price, affordable: cycles >= price };
    });
  }

  buy(id: ExcavationUpgradeId, cycles: number): { cycles: number; purchased: boolean } {
    const price = excavationUpgradePrice(id, this.levels[id]);
    if (cycles < price) return { cycles, purchased: false };
    this.levels[id]++;
    return { cycles: cycles - price, purchased: true };
  }

  restore(levels: ExcavationUpgradeLevels): void {
    for (const id of Object.keys(ZERO_EXCAVATION_LEVELS) as ExcavationUpgradeId[]) {
      const value = levels[id];
      this.levels[id] = Number.isInteger(value) && value >= 0 ? value : 0;
    }
  }
}
