import {
  CELL_ARCHITECTURE,
  DAMAGE_PER_LEVEL,
  PULSE,
  RADIUS_PER_LEVEL,
  SPEED_PER_LEVEL,
  UPGRADES,
} from './config.js';
import type { Upgrade, UpgradeGroup, UpgradeId } from './config.js';
import type { Game } from './Game.js';
import { messages } from './i18n.js';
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
  | 'setPulseDamage'
  | 'setPulseSpeed'
  | 'setPulseRadius'
  | 'setCellPulseDamage'
  | 'setCellPulseSpeed'
  | 'setCellPulseRadius'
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
}

const TYPE_BY_GROUP: Partial<Record<UpgradeGroup, PulseType>> = {
  normal: 'normal',
  blast: 'explosive',
  piercing: 'piercing',
  cellPulse: 'normal',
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
    if (group === 'normal') {
      if (this.game.state.architectureTier === 'cell') return false;
      return (
        this.levels.extraPulse >= 1 ||
        this.levels.normalPulseDamage > 0 ||
        this.levels.normalPulseSpeed > 0 ||
        this.levels.normalPulseSize > 0
      );
    }
    if (group === 'blast') {
      if (this.game.state.architectureTier === 'cell') return false;
      return (
        this.levels.explosivePulse >= 1 ||
        this.levels.explosivePulseDamage > 0 ||
        this.levels.explosivePulseSpeed > 0 ||
        this.levels.explosivePulseSize > 0
      );
    }
    if (group === 'piercing') {
      if (this.game.state.architectureTier === 'cell') return false;
      return (
        this.game.piercingUnlocked === true ||
        this.levels.piercingPulseDamage > 0 ||
        this.levels.piercingPulseSpeed > 0 ||
        this.levels.piercingPulseSize > 0
      );
    }
    if (group === 'cellPulse') {
      return this.game.state.architectureTier === 'cell';
    }
    return true;
  }

  isUpgradeVisible(upgrade: Upgrade): boolean {
    if (
      this.game.state.architectureTier === 'cell' &&
      (upgrade.id === 'extraPulse' || upgrade.id === 'explosivePulse')
    ) {
      return false;
    }
    return this.isGroupUnlocked(upgrade.group);
  }

  // Returns true if the purchase worked.
  buy(id: UpgradeId): boolean {
    const upgrade = UPGRADES.find((item) => item.id === id);
    if (!upgrade || !this.isUpgradeVisible(upgrade) || this.levels[id] >= upgrade.maxLevel) return false;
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
    if (id === 'clickSize') this.game.clickSize = this.levels[id];
    if (id === 'clickBonus') this.game.clickBonus = this.levels[id];
    this.applyTypedUpgrade(id);
  }

  private applyTypedUpgrade(id: UpgradeId): void {
    const upgrade = UPGRADES.find((item) => item.id === id);
    if (!upgrade) return;
    if (upgrade.group === 'cellPulse') {
      this.applyCellTypedUpgrade(upgrade);
      return;
    }
    const type = TYPE_BY_GROUP[upgrade.group];
    if (!type) return;
    const level = this.levels[id];
    if (id.endsWith('Damage')) {
      this.game.setPulseDamage(type, PULSE.damage + level * DAMAGE_PER_LEVEL);
      return;
    }
    if (id.endsWith('Speed')) {
      this.game.setPulseSpeed(type, PULSE.speed * (1 + level * SPEED_PER_LEVEL));
      return;
    }
    if (id.endsWith('Size')) {
      const radius = Math.min(PULSE.maxRadius, PULSE.radius + level * RADIUS_PER_LEVEL);
      this.game.setPulseRadius(type, radius);
    }
  }

  // Cell Pulse stats come from CELL_ARCHITECTURE.pulse with per-level steps.
  private applyCellTypedUpgrade(upgrade: Upgrade): void {
    const level = this.levels[upgrade.id];
    if (upgrade.id.endsWith('Damage')) {
      this.game.setCellPulseDamage(
        CELL_ARCHITECTURE.pulse.damage + level * CELL_ARCHITECTURE.damagePerLevel,
      );
      return;
    }
    if (upgrade.id.endsWith('Speed')) {
      this.game.setCellPulseSpeed(
        CELL_ARCHITECTURE.pulse.speed * (1 + level * CELL_ARCHITECTURE.speedPerLevel),
      );
      return;
    }
    if (upgrade.id.endsWith('Size')) {
      const radius = Math.min(
        CELL_ARCHITECTURE.pulse.maxRadius,
        CELL_ARCHITECTURE.pulse.radius + level * CELL_ARCHITECTURE.radiusPerLevel,
      );
      this.game.setCellPulseRadius(radius);
    }
  }

  // Restore saved levels on a new game, without paying again.
  load(levels: LevelMap): void {
    for (const upgrade of UPGRADES) {
      const target = Math.min(levels[upgrade.id] ?? 0, upgrade.maxLevel);
      while (this.levels[upgrade.id] < target) {
        this.levels[upgrade.id]++;
        this.apply(upgrade.id);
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
      return {
        id: upgrade.id,
        group: upgrade.group,
        name: text[upgrade.id].name,
        description: text[upgrade.id].description,
        level,
        maxed,
        price,
        affordable: !maxed && this.game.state.cycles >= price,
      };
    });
  }
}
