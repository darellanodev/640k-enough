import { UPGRADES, PULSE, SPEED_PER_LEVEL, DAMAGE_PER_LEVEL } from './config.js';

// Upgrade logic and pricing. No DOM code here.
export class Shop {
  constructor(game) {
    this.game = game;
    this.levels = Object.fromEntries(UPGRADES.map((upgrade) => [upgrade.id, 0]));
  }

  // Each level costs more than the one before.
  getPrice(upgrade) {
    return Math.floor(upgrade.basePrice * upgrade.growth ** this.levels[upgrade.id]);
  }

  // Returns true if the purchase worked.
  buy(id) {
    const upgrade = UPGRADES.find((item) => item.id === id);
    if (!upgrade || this.levels[id] >= upgrade.maxLevel) return false;
    if (!this.game.spend(this.getPrice(upgrade))) return false;

    this.levels[id]++;
    this.apply(id);
    this.game.setUpgradeLevels?.(this.levels);
    return true;
  }

  // Give the game the effect of one level.
  apply(id) {
    if (id === 'extraPulse') this.game.addPulse();
    if (id === 'piercingPulse') this.game.addPulse('piercing');
    if (id === 'explosivePulse') this.game.addPulse('explosive');
    if (id === 'clickSize') this.game.clickSize = this.levels[id];
    if (id === 'clickBonus') this.game.clickBonus = this.levels[id];
    if (id === 'pulseDamage') this.game.setPulseDamage(PULSE.damage + this.levels[id] * DAMAGE_PER_LEVEL);
    if (id === 'pulseSpeed') this.game.setPulseSpeed(PULSE.speed * (1 + this.levels[id] * SPEED_PER_LEVEL));
  }

  // Restore saved levels on a new game, without paying again.
  load(levels) {
    for (const upgrade of UPGRADES) {
      const target = Math.min(levels[upgrade.id] ?? 0, upgrade.maxLevel);
      while (this.levels[upgrade.id] < target) {
        this.levels[upgrade.id]++;
        this.apply(upgrade.id);
      }
    }
    this.game.setUpgradeLevels?.(this.levels);
  }

  // Total cycles spent on upgrades for this save.
  getTotalSpent() {
    let total = 0;
    for (const upgrade of UPGRADES) {
      for (let level = 0; level < this.levels[upgrade.id]; level++) {
        total += Math.floor(upgrade.basePrice * upgrade.growth ** level);
      }
    }
    return total;
  }

  // What the UI needs to show the list.
  getItems() {
    return UPGRADES.map((upgrade) => {
      const level = this.levels[upgrade.id];
      const maxed = level >= upgrade.maxLevel;
      const price = this.getPrice(upgrade);
      return {
        id: upgrade.id,
        name: upgrade.name,
        description: upgrade.description,
        level,
        maxed,
        price,
        affordable: !maxed && this.game.state.cycles >= price,
      };
    });
  }
}
