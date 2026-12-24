import {
  CELL_ARCHITECTURE,
  CHIP_ARCHITECTURE,
  BANK_ARCHITECTURE,
  DAMAGE_PER_LEVEL,
  PULSE,
  RADIUS_PER_LEVEL,
  SIZE_DAMAGE_PER_LEVEL,
  SPEED_PER_LEVEL,
  TOTAL_SECTORS,
  UPGRADES,
  getBitPulseCap,
  getNextBitPulseCapCell,
} from './config.js';
import type { Upgrade, UpgradeGroup, UpgradeId } from './config.js';
import type { Game } from './Game.js';
import { messages } from '../../shared/i18n.js';
import type { PulseType } from './types.js';

// Purchased level of each upgrade. Saves can hold ids this version does not know.
export type LevelMap = Partial<Record<string, number>>;

// The part of Game that the Shop uses.
export type ShopGame = Pick<
  Game,
  | 'state'
  | 'spend'
  | 'addPulse'
  | 'addCellPulse'
  | 'addChipPulse'
  | 'addBankPulse'
  | 'setPulseDamage'
  | 'setPulseSpeed'
  | 'setPulseRadius'
  | 'setCellPulseDamage'
  | 'setCellPulseSpeed'
  | 'setCellPulseRadius'
  | 'setChipPulseDamage'
  | 'setChipPulseSpeed'
  | 'setChipPulseRadius'
  | 'setBankPulseDamage'
  | 'setBankPulseSpeed'
  | 'setBankPulseRadius'
  | 'setUpgradeLevels'
  | 'clickSize'
  | 'clickBonus'
  | 'piercingUnlocked'
>;

// What the UI needs to show one upgrade.
export interface ShopItem {
  id: UpgradeId;
  group: UpgradeGroup;
  name: string;
  description: string;
  level: number;
  maxed: boolean;
  price: number;
  affordable: boolean;
  cap: number | null;
  capBlocked: boolean;
  nextCapCell: number | null;
}

const TYPE_BY_GROUP: Partial<Record<UpgradeGroup, PulseType>> = {
  normal: 'normal',
  blast: 'explosive',
  piercing: 'piercing',
  cellPulse: 'normal',
  chipPulse: 'normal',
  bankPulse: 'normal',
};

// Display order in the shop: each pulse purchase first, its sub-upgrades
// nested right below it, and the manual click upgrades last. The UPGRADES
// order in config stays unchanged because load() applies levels in it.
const DISPLAY_ORDER: readonly UpgradeId[] = [
  'extraPulse',
  'normalPulseDamage',
  'normalPulseSpeed',
  'normalPulseSize',
  'explosivePulse',
  'explosivePulseDamage',
  'explosivePulseSpeed',
  'explosivePulseSize',
  'piercingPulseDamage',
  'piercingPulseSpeed',
  'piercingPulseSize',
  'extraCellPulse',
  'cellPulseDamage',
  'cellPulseSpeed',
  'cellPulseSize',
  'extraChipPulse',
  'chipPulseDamage',
  'chipPulseSpeed',
  'chipPulseSize',
  'extraBankPulse',
  'bankPulseDamage',
  'bankPulseSpeed',
  'bankPulseSize',
  'clickSize',
  'clickBonus',
];

// Upgrade logic and pricing. No DOM code here.
export class Shop {
  game: ShopGame;
  levels = Object.fromEntries(UPGRADES.map((upgrade) => [upgrade.id, 0])) as Record<UpgradeId, number>;

  constructor(game: ShopGame) {
    this.game = game;
  }

  // Each level costs more than the one before.
  getPrice(upgrade: Upgrade): number {
    return Math.floor(upgrade.basePrice * upgrade.growth ** this.levels[upgrade.id]);
  }

  // Each per-type group opens with its first pulse. Normal needs an Extra
  // Pulse, Blast a Blast Pulse and Piercing a temporary Piercing Pulse.
  // Old saves can hold sub-upgrade levels without the pulse purchase, so
  // any sub-upgrade level above zero also keeps the group visible.
  // Cell Pulses are only visible when architecture tier is 'cell'.
  isGroupUnlocked(group: UpgradeGroup): boolean {
    const tier = this.game.state.architectureTier;
    if (group === 'normal') {
      if (tier !== 'bit') return false;
      return (
        this.levels.extraPulse >= 1 ||
        this.levels.normalPulseDamage > 0 ||
        this.levels.normalPulseSpeed > 0 ||
        this.levels.normalPulseSize > 0
      );
    }
    if (group === 'blast') {
      if (tier !== 'bit') return false;
      return (
        this.levels.explosivePulse >= 1 ||
        this.levels.explosivePulseDamage > 0 ||
        this.levels.explosivePulseSpeed > 0 ||
        this.levels.explosivePulseSize > 0
      );
    }
    if (group === 'piercing') {
      if (tier !== 'bit') return false;
      return (
        this.game.piercingUnlocked === true ||
        this.levels.piercingPulseDamage > 0 ||
        this.levels.piercingPulseSpeed > 0 ||
        this.levels.piercingPulseSize > 0
      );
    }
    if (group === 'cellPulse') return tier === 'cell';
    if (group === 'chipPulse') return tier === 'chip';
    if (group === 'bankPulse') return tier === 'bank';
    return true;
  }

  isUpgradeVisible(upgrade: Upgrade): boolean {
    if (
      this.game.state.architectureTier !== 'bit' &&
      (upgrade.id === 'extraPulse' || upgrade.id === 'explosivePulse')
    ) {
      return false;
    }
    return this.isGroupUnlocked(upgrade.group);
  }

  private getCellsCleared(): number {
    return this.game.state.finished ? TOTAL_SECTORS : Math.max(0, this.game.state.sector - 1);
  }

  private getCap(upgrade: Upgrade): number | null {
    if (this.game.state.architectureTier !== 'bit') return null;
    return getBitPulseCap(upgrade.id, this.getCellsCleared());
  }

  // Returns true if the purchase worked.
  buy(id: UpgradeId): boolean {
    const upgrade = UPGRADES.find((item) => item.id === id);
    if (!upgrade || !this.isUpgradeVisible(upgrade) || this.levels[id] >= upgrade.maxLevel) return false;
    const cap = this.getCap(upgrade);
    if (cap !== null && this.levels[id] >= cap) return false;
    if (!this.game.spend(this.getPrice(upgrade))) return false;

    this.levels[id]++;
    this.apply(id);
    this.game.setUpgradeLevels(this.levels);
    return true;
  }

  // Give the game the effect of one level.
  apply(id: UpgradeId): void {
    if (id === 'extraPulse') this.game.addPulse();
    if (id === 'explosivePulse') this.game.addPulse('explosive');
    if (id === 'extraCellPulse') this.game.addCellPulse();
    if (id === 'extraChipPulse') this.game.addChipPulse();
    if (id === 'extraBankPulse') this.game.addBankPulse();
    if (id === 'clickSize') this.game.clickSize = this.levels[id];
    if (id === 'clickBonus') this.game.clickBonus = this.levels[id];
    this.applyTypedUpgrade(id);
  }

  private applyTypedUpgrade(id: UpgradeId): void {
    const upgrade = UPGRADES.find((item) => item.id === id);
    if (!upgrade) return;
    if (upgrade.group === 'cellPulse' || upgrade.group === 'chipPulse' || upgrade.group === 'bankPulse') {
      this.applyTierTypedUpgrade(upgrade);
      return;
    }
    const type = TYPE_BY_GROUP[upgrade.group];
    if (!type) return;
    const level = this.levels[id];
    if (id.endsWith('Damage')) {
      const sizeLevel = this.levels[id.replace(/Damage$/, 'Size') as UpgradeId] ?? 0;
      const damage = (PULSE.damage + level * DAMAGE_PER_LEVEL) * (1 + sizeLevel * SIZE_DAMAGE_PER_LEVEL);
      this.game.setPulseDamage(type, damage);
      return;
    }
    if (id.endsWith('Speed')) {
      this.game.setPulseSpeed(type, PULSE.speed * (1 + level * SPEED_PER_LEVEL));
      return;
    }
    if (id.endsWith('Size')) {
      const radius = Math.min(PULSE.maxRadius, PULSE.radius + level * RADIUS_PER_LEVEL);
      this.game.setPulseRadius(type, radius);
      const damageLevel = this.levels[id.replace(/Size$/, 'Damage') as UpgradeId] ?? 0;
      const damage = (PULSE.damage + damageLevel * DAMAGE_PER_LEVEL) * (1 + level * SIZE_DAMAGE_PER_LEVEL);
      this.game.setPulseDamage(type, damage);
    }
  }

  // Tier Pulse stats come from their architecture config with per-level steps.
  private applyTierTypedUpgrade(upgrade: Upgrade): void {
    const tier =
      upgrade.group === 'cellPulse' ? 'cell' : upgrade.group === 'chipPulse' ? 'chip' : 'bank';
    const config =
      tier === 'cell' ? CELL_ARCHITECTURE : tier === 'chip' ? CHIP_ARCHITECTURE : BANK_ARCHITECTURE;
    const level = this.levels[upgrade.id];
    if (upgrade.id.endsWith('Damage')) {
      const sizeLevel = this.levels[upgrade.id.replace(/Damage$/, 'Size') as UpgradeId] ?? 0;
      const value =
        (config.pulse.damage + level * config.damagePerLevel) * (1 + sizeLevel * SIZE_DAMAGE_PER_LEVEL);
      if (tier === 'cell') this.game.setCellPulseDamage(value);
      else if (tier === 'chip') this.game.setChipPulseDamage(value);
      else this.game.setBankPulseDamage(value);
      return;
    }
    if (upgrade.id.endsWith('Speed')) {
      const value = config.pulse.speed * (1 + level * config.speedPerLevel);
      if (tier === 'cell') this.game.setCellPulseSpeed(value);
      else if (tier === 'chip') this.game.setChipPulseSpeed(value);
      else this.game.setBankPulseSpeed(value);
      return;
    }
    if (upgrade.id.endsWith('Size')) {
      const radius = Math.min(
        config.pulse.maxRadius,
        config.pulse.radius + level * config.radiusPerLevel,
      );
      if (tier === 'cell') this.game.setCellPulseRadius(radius);
      else if (tier === 'chip') this.game.setChipPulseRadius(radius);
      else this.game.setBankPulseRadius(radius);
      const damageLevel = this.levels[upgrade.id.replace(/Size$/, 'Damage') as UpgradeId] ?? 0;
      const damage =
        (config.pulse.damage + damageLevel * config.damagePerLevel) * (1 + level * SIZE_DAMAGE_PER_LEVEL);
      if (tier === 'cell') this.game.setCellPulseDamage(damage);
      else if (tier === 'chip') this.game.setChipPulseDamage(damage);
      else this.game.setBankPulseDamage(damage);
    }
  }

  // Restore saved levels on a new game, without paying again.
  load(levels: LevelMap): void {
    for (const upgrade of UPGRADES) {
      const target = Math.min(levels[upgrade.id] ?? 0, upgrade.maxLevel);
      while (this.levels[upgrade.id] < target) {
        this.levels[upgrade.id]++;
        if (
          upgrade.id === 'extraCellPulse' ||
          upgrade.id === 'extraChipPulse' ||
          upgrade.id === 'extraBankPulse'
        ) {
          this.applyTypedUpgrade(upgrade.id);
        } else {
          this.apply(upgrade.id);
        }
      }
    }
    this.game.setUpgradeLevels(this.levels);
  }

  // Back to level zero for a reboot. Typed stats return to their base values;
  // extra pulses are discarded by the game reset, never added here.
  reset(): void {
    for (const upgrade of UPGRADES) this.levels[upgrade.id] = 0;
    this.game.clickSize = 0;
    this.game.clickBonus = 0;
    for (const upgrade of UPGRADES) this.applyTypedUpgrade(upgrade.id);
    this.game.setUpgradeLevels(this.levels);
  }

  // Total cycles spent on upgrades for this save.
  getTotalSpent(): number {
    let total = 0;
    for (const upgrade of UPGRADES) {
      for (let level = 0; level < this.levels[upgrade.id]; level++) {
        total += Math.floor(upgrade.basePrice * upgrade.growth ** level);
      }
    }
    return total;
  }

  // What the UI needs to show the list.
  getItems(): ShopItem[] {
    const text = messages().upgrades;
    const byId = new Map(UPGRADES.map((upgrade) => [upgrade.id, upgrade]));
    const visible = DISPLAY_ORDER.flatMap((id) => {
      const upgrade = byId.get(id);
      return upgrade && this.isUpgradeVisible(upgrade) ? [upgrade] : [];
    });
    return visible.map((upgrade) => {
      const level = this.levels[upgrade.id];
      const maxed = level >= upgrade.maxLevel;
      const price = this.getPrice(upgrade);
      const cap = this.getCap(upgrade);
      const capBlocked = cap !== null && !maxed && level >= cap;
      const nextCapCell = cap === null ? null : getNextBitPulseCapCell(upgrade.id, this.getCellsCleared());
      return {
        id: upgrade.id,
        group: upgrade.group,
        name: text[upgrade.id].name,
        description: text[upgrade.id].description,
        level,
        maxed,
        price,
        affordable: !maxed && !capBlocked && this.game.state.cycles >= price,
        cap,
        capBlocked,
        nextCapCell,
      };
    });
  }
}
