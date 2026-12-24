import { Grid } from './Grid.js';
import type { ShieldHit } from './Grid.js';
import { TierGrid, cellBoardToTierBoard } from './TierGrid.js';
import type { TierBoardTier, TierShieldHit } from './TierGrid.js';
import type { TierBlock } from './TierBlock.js';
import { Pulse } from './Pulse.js';
import type { PulseEvents } from './Pulse.js';
import { Effects } from '../../shared/Effects.js';
import { Achievements } from './Achievements.js';
import type { AchievementItem } from './Achievements.js';
import type { BitBlock } from './BitBlock.js';
import type { Shield, KnockedPin } from './Shield.js';
import type { LevelMap } from './Shop.js';
import type { GameSave, LoadedSave } from './Save.js';
import { get2d } from '../../shared/PixelArt.js';
import type { OfflineInput, OfflinePulse, OfflineResult } from './Offline.js';
import type {
  ArchitectureCardState,
  BankClearedEvent,
  CapacityExpandedEvent,
  ChipClearedEvent,
  GameState,
  HudState,
  MapBit,
  MapData,
  Point,
  PulseType,
  Rect,
  TemporaryPiercingItem,
} from './types.js';
import {
  PULSE,
  CELL_ARCHITECTURE,
  CHIP_ARCHITECTURE,
  BANK_ARCHITECTURE,
  TIER_ARCHITECTURES,
  CANVAS,
  COLORS,
  PIXEL,
  TOTAL_BITS,
  BITS_PER_SECTOR,
  TOTAL_SECTORS,
  CLICK_DAMAGE,
  CLICK_ARCHITECTURE_FACTOR,
  CLICK_PATTERNS,
  INITIAL_STATE,
  UNIT_SEGMENTS,
  MAX_DELTA_TIME,
  UPGRADES,
  TEMPORARY_UPGRADES,
  MAP,
  CHIP_TOAST,
  PRESTIGE,
  DEBUG,
  DEBUG_MODE,
  getBitPulseCap,
  getTemporaryPiercingCap,
} from './config.js';
import type { AchievementDefinition, ArchitectureTier, SoundName, TipId } from './config.js';
import { messages, interpolate, formatNumber } from '../../shared/i18n.js';

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

const TIER_ORDER: readonly ArchitectureTier[] = ['bit', 'cell', 'chip', 'bank'];

function baseTierPulse(tier: TierBoardTier): { speed: number; damage: number; radius: number } {
  const pulse = TIER_ARCHITECTURES[tier].pulse;
  return { speed: pulse.speed, damage: pulse.damage, radius: pulse.radius };
}

function tierConfig(tier: TierBoardTier): typeof CELL_ARCHITECTURE | typeof CHIP_ARCHITECTURE | typeof BANK_ARCHITECTURE {
  return tier === 'cell' ? CELL_ARCHITECTURE : tier === 'chip' ? CHIP_ARCHITECTURE : BANK_ARCHITECTURE;
}

// Main loop, game state and sector progression.
// This class draws on the canvas but never touches the HTML interface.
export class Game {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  onStateChange: (state: HudState) => void;
  onSound: (name: SoundName) => void;
  onAchievement: ((achievement: AchievementDefinition) => void) | null;
  onTip: ((id: TipId) => void) | null;
  onVictory: (() => void) | null;
  onChipCleared: ((event: ChipClearedEvent) => void) | null;
  onBankCleared: ((event: BankClearedEvent) => void) | null;
  onCapacityExpanded: ((event: CapacityExpandedEvent) => void) | null;
  victoryNotified = false;

  state: GameState = {
    bitsLeft: TOTAL_BITS,
    sector: 1,
    cycles: INITIAL_STATE.cycles,
    finished: false,
    autoBuyPiercing: false,
    architectureTier: 'bit',
    cellArchitectureUnlocked: false,
    chipArchitectureUnlocked: false,
    bankArchitectureUnlocked: false,
  };
  stateChanged = true;

  grid = new Grid();
  tierGrid = new TierGrid('cell');
  pulseStats: Record<PulseType, { speed: number; damage: number; radius: number }> = {
    normal: { speed: PULSE.speed, damage: PULSE.damage, radius: PULSE.radius },
    explosive: { speed: PULSE.speed, damage: PULSE.damage, radius: PULSE.radius },
    piercing: { speed: PULSE.speed, damage: PULSE.damage, radius: PULSE.radius },
  };
  tierPulseStats: Record<TierBoardTier, { speed: number; damage: number; radius: number }> = {
    cell: baseTierPulse('cell'),
    chip: baseTierPulse('chip'),
    bank: baseTierPulse('bank'),
  };
  effects = new Effects();
  clickSize = 0; // Index in CLICK_PATTERNS
  clickBonus = 0; // Extra cycles per clicked unit
  pulses: Pulse[] = Array.from({ length: INITIAL_STATE.pulses }, () => new Pulse());
  pointer: Point | null = null;
  lastTime: number | null = null;
  achievements = new Achievements();
  upgradeLevels: number[] = UPGRADES.map(() => 0);
  loading = false;
  needsLegacyReconcile = false;
  offlinePending = false;
  cycleCarry = 0;
  cycleMultiplier = 1;
  prestigePoints = 0;
  rebootCount = 0;
  pendingAdvance = false;
  paused = false;
  tipsFired = new Set<TipId>();
  autoBuyPiercing = false;
  piercingPurchasedThisSector = 0;
  // Stays true for the rest of the run once the first Piercing Pulse is bought.
  piercingUnlocked = false;

  // What the pulses report. Created once, not on every frame.
  pulseEvents: PulseEvents = {
    destroyed: (block) => this.collect(block),
    unitDestroyed: (unit, scale) => this.collectUnit(unit, scale as TierBoardTier),
    unitDamaged: (unit) => this.handleUnitDamaged(unit),
    armor: () => this.armorHit(),
    wall: () => this.onSound('wall'),
    blast: () => this.onSound('blast'),
    shieldPin: (shield, pin) => this.handlePin(shield, pin),
    shieldDrop: (shield) => this.handleDrop(shield),
  };

  get activeBoard(): Grid | TierGrid {
    return this.state.architectureTier === 'bit' ? this.grid : this.tierGrid;
  }

  // onStateChange(state) is called when the numbers on the HUD change.
  // onSound(name) is called when something should be heard.
  // onAchievement(achievement) is called once for each new unlock.
  constructor(
    canvas: HTMLCanvasElement,
    onStateChange: (state: HudState) => void,
    onSound: (name: SoundName) => void,
    onAchievement: ((achievement: AchievementDefinition) => void) | null = null,
    onTip: ((id: TipId) => void) | null = null,
    onVictory: (() => void) | null = null,
    onChipCleared: ((event: ChipClearedEvent) => void) | null = null,
    onBankCleared: ((event: BankClearedEvent) => void) | null = null,
    onCapacityExpanded: ((event: CapacityExpandedEvent) => void) | null = null,
  ) {
    this.canvas = canvas;
    this.ctx = get2d(canvas);
    this.onStateChange = onStateChange;
    this.onSound = onSound;
    this.onAchievement = onAchievement;
    this.onTip = onTip;
    this.onVictory = onVictory;
    this.onChipCleared = onChipCleared;
    this.onBankCleared = onBankCleared;
    this.onCapacityExpanded = onCapacityExpanded;

    this.bindInput();
    this.resize();
    new ResizeObserver(() => this.resize()).observe(canvas);
  }

  start(): void {
    // The first tip appears only when the play board is shown.
    this.emitTip('bits');
    this.checkTips();
    requestAnimationFrame(this.loop);
  }

  // An arrow function, so it keeps `this` when requestAnimationFrame calls it.
  loop = (time: number): void => {
    // Seconds since the last frame, so speed does not depend on frame rate.
    const elapsed = this.lastTime === null ? 0 : (time - this.lastTime) / 1000;
    this.lastTime = time;

    if (!this.paused) this.update(Math.min(elapsed, MAX_DELTA_TIME));
    this.draw();

    if (this.stateChanged) {
      this.onStateChange(this.getState());
      this.stateChanged = false;
    }
    requestAnimationFrame(this.loop);
  };

  update(deltaTime: number): void {
    this.effects.update(deltaTime);
    if (this.pendingAdvance) {
      this.advanceSector();
      return;
    }
    if (this.state.finished) return;

    const board = this.activeBoard;
    for (const pulse of this.pulses) {
      pulse.update(deltaTime, board, this.pulseEvents);
    }
    const cleared = this.state.architectureTier === 'bit' ? this.grid.cleared : this.tierGrid.cleared;
    if (cleared) this.completeCell();
  }

  // Converts a reward into whole Cycles, keeping the small fractional carry.
  private payCycles(baseReward: number): number {
    const exact = baseReward * this.cycleMultiplier + this.cycleCarry;
    const credited = Math.floor(exact);
    this.cycleCarry = exact - credited;
    this.state.cycles += credited;
    this.achievements.recordCycles(credited);
    return credited;
  }

  // Count a destroyed block, its counters and its reward.
  collect(block: BitBlock, bonus = 0): void {
    const credited = this.payCycles(block.reward + bonus);
    this.effects.burst(block, credited);
    this.onSound(block.value === 1 ? 'one' : 'zero');
    this.state.bitsLeft--;
    this.achievements.recordBits();
    this.stateChanged = true;
    this.checkAchievements();
    this.checkArchitectureUnlocks();
  }

  // Pays the reward of every newly emptied quarter, never paying one twice.
  private payUnitQuarters(unit: TierBlock): number {
    const emptied = unit.emptiedQuarters;
    if (emptied <= unit.paidQuarters) return 0;
    const before = Math.floor((unit.reward * unit.paidQuarters) / UNIT_SEGMENTS);
    const after = Math.floor((unit.reward * emptied) / UNIT_SEGMENTS);
    unit.paidQuarters = emptied;
    return this.payCycles(after - before);
  }

  // A hit that left the unit alive. Returns true when it emptied a quarter.
  handleUnitDamaged(unit: TierBlock): boolean {
    if (!unit.segmented || unit.rewarded || !unit.alive) return false;
    if (unit.emptiedQuarters <= unit.paidQuarters) return false;
    const credited = this.payUnitQuarters(unit);
    this.effects.flash(unit.x, unit.y, unit.width, unit.height);
    this.effects.popup(unit.x, unit.y, unit.width, unit.height, credited);
    this.onSound('segment');
    this.stateChanged = true;
    this.checkAchievements();
    this.checkArchitectureUnlocks();
    return true;
  }

  // A destroyed tier unit (Cell, Chip or Bank) pays its remaining reward once
  // and advances the cleared progress by its child span.
  collectUnit(unit: TierBlock, tier: TierBoardTier): void {
    if (unit.alive || unit.rewarded) return;
    unit.rewarded = true;
    let credited: number;
    if (unit.segmented) {
      credited = this.payUnitQuarters(unit);
      this.effects.flash(unit.x, unit.y, unit.width, unit.height);
    } else {
      credited = this.payCycles(unit.reward);
    }
    this.effects.burstRect(unit.x, unit.y, unit.width, unit.height, 1, credited);
    this.onSound('one');
    this.state.bitsLeft = Math.max(0, this.state.bitsLeft - unit.activeBits);
    this.achievements.recordBits(unit.activeBits);
    const span = TIER_ARCHITECTURES[tier].sectorsPerUnit;
    for (let index = 0; index < span; index += 1) this.achievements.recordSector();
    this.state.sector = Math.min(TOTAL_SECTORS, this.state.sector + span);
    this.stateChanged = true;
    this.checkAchievements();
    this.checkArchitectureUnlocks();
  }

  // A hit that did not break the bit.
  armorHit(): void {
    this.onSound('armor');
  }

  // A real Shield lost a Pin, or started falling.
  handlePin(shield: Shield, pin: KnockedPin): void {
    this.achievements.recordPin();
    this.effects.fallPin(pin.x, pin.y);
    this.onSound('pin');
    this.stateChanged = true;
    this.checkAchievements();
    this.checkArchitectureUnlocks();
  }

  handleDrop(shield: Shield): void {
    this.achievements.recordPlate();
    this.effects.fallPlate(this.activeBoard.shieldRect(shield));
    this.onSound('plate');
    this.stateChanged = true;
    this.checkAchievements();
    this.checkArchitectureUnlocks();
  }

  hitShield(shield: Shield, x: number, y: number): boolean {
    const result: ShieldHit | TierShieldHit | null = this.activeBoard.hitShield(shield, x, y);
    if (!result) return false;
    if (result.kind === 'pin') this.handlePin(result.shield, result.pin);
    else this.handleDrop(result.shield);
    return true;
  }

  checkAchievements({ silent = false } = {}): AchievementDefinition[] {
    if (this.loading || this.offlinePending) return [];
    const unlocked = this.achievements.check({
      pulses: this.pulses.length,
      upgradeLevels: this.upgradeLevels,
      finished: this.state.finished,
    });
    if (unlocked.length === 0) return unlocked;

    // Rewards are paid directly, so they never count as earned cycles.
    for (const achievement of unlocked) this.state.cycles += achievement.reward;
    this.stateChanged = true;
    if (!silent) {
      for (const achievement of unlocked) this.onAchievement?.(achievement);
      this.checkArchitectureUnlocks();
    }
    return unlocked;
  }

  // Unlock the next architecture offer permanently for the run once its
  // cleared-unit requirement and Cycle cost are reached.
  private checkArchitectureUnlocks(): void {
    if (this.loading || this.offlinePending) return;
    const clearedCells = this.state.finished ? TOTAL_SECTORS : this.state.sector - 1;
    const chipsCleared = Math.floor(clearedCells / MAP.cellsPerChip);
    const banksCleared = Math.floor(clearedCells / (MAP.cellsPerChip * MAP.chipsPerBank));
    let changed = false;
    if (
      this.state.architectureTier === 'bit' &&
      !this.state.cellArchitectureUnlocked &&
      chipsCleared >= CELL_ARCHITECTURE.minChipsCleared &&
      this.state.cycles >= CELL_ARCHITECTURE.unlockCost
    ) {
      this.state.cellArchitectureUnlocked = true;
      changed = true;
    }
    if (
      this.state.architectureTier === 'cell' &&
      !this.state.chipArchitectureUnlocked &&
      banksCleared >= CHIP_ARCHITECTURE.minBanksCleared &&
      this.state.cycles >= CHIP_ARCHITECTURE.unlockCost
    ) {
      this.state.chipArchitectureUnlocked = true;
      changed = true;
    }
    if (
      this.state.architectureTier === 'chip' &&
      !this.state.bankArchitectureUnlocked &&
      banksCleared >= BANK_ARCHITECTURE.minBanksCleared &&
      this.state.cycles >= BANK_ARCHITECTURE.unlockCost
    ) {
      this.state.bankArchitectureUnlocked = true;
      changed = true;
    }
    if (changed) this.stateChanged = true;
  }

  // Report a tip once, so the queue never repeats it.
  emitTip(id: TipId): void {
    if (this.tipsFired.has(id)) return;
    this.tipsFired.add(id);
    this.onTip?.(id);
  }

  // Fire any tip that matches the current sector contents.
  checkTips(): void {
    if (this.state.architectureTier !== 'bit') return;
    if (this.grid.shields.length > 0) this.emitTip('shield');
    if (this.grid.blocks.some((block) => block.armored && block.alive)) this.emitTip('protected');
    if (this.achievements.stats.sectorsCleared >= 1) this.emitTip('map');
  }

  setUpgradeLevels(levels: LevelMap): void {
    this.upgradeLevels = UPGRADES.map((upgrade) => levels?.[upgrade.id] ?? 0);
    if (!this.loading) this.checkAchievements();
  }

  getAchievementItems(): AchievementItem[] {
    return this.achievements.getItems();
  }

  // Lifetime CPU Cycles earned, shown in the victory summary.
  getLifetimeCycles(): number {
    return this.achievements.stats.cyclesEarned;
  }

  // Total NEW GAME reset of achievements and lifetime counters.
  resetAchievements(): void {
    this.achievements.reset();
  }

  // The map freezes the simulation, but the scene stays visible behind it.
  pause(): void {
    this.paused = true;
  }

  resume(): void {
    this.paused = false;
    this.lastTime = null; // Do not simulate the time spent in the map.
  }

  // Plain data for the map. The UI never receives Grid or BitBlock objects.
  getMemoryMapData(): MapData {
    return {
      sector: this.state.sector,
      currentIndex: this.state.sector - 1,
      finished: this.state.finished,
      // -2 hole, -1 destroyed active bit, 0/1 live active bit.
      currentBits: this.grid.cells.map((block): MapBit => {
        if (!block) return -2;
        return block.alive ? block.value : -1;
      }),
    };
  }

  getState(): HudState {
    const sectorIndex = this.state.sector - 1;
    const bank = Math.floor(sectorIndex / 1024);
    const chip = Math.floor((sectorIndex % 1024) / 16);
    const cell = sectorIndex % 16;
    const destroyedInCell = this.pendingAdvance ? BITS_PER_SECTOR : BITS_PER_SECTOR - this.grid.remaining;
    const bitsInChip = (sectorIndex % MAP.cellsPerChip) * BITS_PER_SECTOR + destroyedInCell;
    const cellsPerBank = MAP.cellsPerChip * MAP.chipsPerBank;
    const bitsInBank = (sectorIndex % cellsPerBank) * BITS_PER_SECTOR + destroyedInCell;
    let chipPercent = (bitsInChip / (BITS_PER_SECTOR * MAP.cellsPerChip)) * 100;
    let bankPercent = (bitsInBank / (BITS_PER_SECTOR * cellsPerBank)) * 100;
    const text = messages().hud;
    let chipLabel = text.currentChip;
    let bankLabel = text.currentBank;
    let chipPercentText = `${formatNumber(chipPercent, 1)}%`;
    let bankPercentText = `${formatNumber(bankPercent, 1)}%`;
    const ramKb = (TOTAL_BITS - this.state.bitsLeft) / 8192;

    const tier = this.state.architectureTier;
    if (tier !== 'bit') {
      const config = TIER_ARCHITECTURES[tier];
      const unitCapacity = config.sectorsPerUnit * BITS_PER_SECTOR;
      const boardCapacity = config.unitsPerBoard * unitCapacity;
      const weightedUnitDamage = (health: number, maxHealth: number): number => {
        if (maxHealth <= 0) return 0;
        const ratio = Math.max(0, Math.min(1, 1 - health / maxHealth));
        return ratio * unitCapacity;
      };
      const boardDestroyed = this.tierGrid.units.reduce(
        (sum, unit) => sum + weightedUnitDamage(unit.health, unit.maxHealth),
        0,
      );
      const boardPercent = (boardDestroyed / boardCapacity) * 100;
      const liveVisibleDamage = this.tierGrid.units.reduce(
        (sum, unit) => (unit.alive ? sum + weightedUnitDamage(unit.health, unit.maxHealth) : sum),
        0,
      );
      const systemPercent = ((TOTAL_BITS - this.state.bitsLeft + liveVisibleDamage) / TOTAL_BITS) * 100;
      const clampedSystemPercent = Math.max(0, Math.min(100, systemPercent));

      if (tier === 'cell') {
        chipPercent = boardPercent;
        const sectorsBeforeBoard = (this.tierGrid.boardStart - 1) % (MAP.cellsPerChip * MAP.chipsPerBank);
        const bankDestroyedBits = sectorsBeforeBoard * BITS_PER_SECTOR + boardDestroyed;
        bankPercent = (bankDestroyedBits / (cellsPerBank * BITS_PER_SECTOR)) * 100;
        chipPercentText = `${formatNumber(chipPercent, 1)}%`;
        bankPercentText = `${formatNumber(bankPercent, 1)}%`;
      } else if (tier === 'chip') {
        chipLabel = text.currentBank;
        bankLabel = text.systemRam;
        chipPercent = boardPercent;
        bankPercent = clampedSystemPercent;
        chipPercentText = `${formatNumber(chipPercent, 1)}%`;
        bankPercentText = `${formatNumber(bankPercent, 1)}%`;
      } else {
        chipLabel = text.systemRam;
        bankLabel = text.clearedBanks;
        chipPercent = clampedSystemPercent;
        const completedSystems = Math.floor((this.tierGrid.boardStart - 1) / (config.unitsPerBoard * config.sectorsPerUnit));
        const clearedInBoard = this.tierGrid.units.filter((unit) => unit.health <= 0).length;
        const clearedBanks = Math.min(config.unitsPerBoard * 10, completedSystems * config.unitsPerBoard + clearedInBoard);
        chipPercentText = `${formatNumber(chipPercent, 1)}%`;
        bankPercent = (clearedBanks / 10) * 100;
        bankPercentText = `${formatNumber(clearedBanks)} / 10`;
      }
    }
    return {
      ...this.state,
      chipLabel,
      chipPercentText,
      chipPercent,
      bankLabel,
      bankPercentText,
      bankPercent,
      locationPath: interpolate(text.shortPath, { bank: pad2(bank), chip: pad2(chip), cell: pad2(cell) }),
      locationIndex: interpolate(text.locationIndex, {
        cell: formatNumber(sectorIndex + 1),
        total: formatNumber(TOTAL_SECTORS),
      }),
      ramCleared: interpolate(text.ramValue, { used: formatNumber(ramKb, 1) }),
      ramKb,
      bank,
      chip,
      cell,
      prestigePoints: this.prestigePoints,
      rebootCount: this.rebootCount,
      prestigeMultiplier: this.cycleMultiplier,
      pendingChips:
        this.state.sector > PRESTIGE.unlockSector || Math.floor(ramKb) >= PRESTIGE.unlockRamKb
          ? Math.floor(Math.sqrt(Math.floor(ramKb)))
          : 0,
      prestigeUnlocked:
        this.state.sector > PRESTIGE.unlockSector || Math.floor(ramKb) >= PRESTIGE.unlockRamKb,
    };
  }

  getSaveData(): GameSave {
    const tier = this.state.architectureTier;
    return {
      sector: this.state.sector,
      cycles: this.state.cycles,
      ...this.grid.serialize(),
      achievements: this.achievements.serialize(),
      autoBuyPiercing: this.autoBuyPiercing,
      piercingUnlocked: this.piercingUnlocked,
      prestigePoints: this.prestigePoints,
      rebootCount: this.rebootCount,
      architectureTier: tier,
      cellArchitectureUnlocked: this.state.cellArchitectureUnlocked,
      chipArchitectureUnlocked: this.state.chipArchitectureUnlocked,
      bankArchitectureUnlocked: this.state.bankArchitectureUnlocked,
      ...(tier !== 'bit' ? { tierBoard: this.tierGrid.serialize() } : {}),
    };
  }

  // The permanent pulses are the only source of offline damage.
  getOfflineInput(): OfflineInput {
    const tier = this.state.architectureTier;
    const pulses: OfflinePulse[] = [];
    if (tier !== 'bit') {
      for (const pulse of this.pulses) {
        if (pulse.temporary || pulse.scale !== tier) continue;
        pulses.push({ type: 'normal', speed: pulse.speed, damage: pulse.damage, radius: pulse.radius, tier });
      }
      return {
        sector: this.state.sector,
        remainingBits: 0,
        bitsLeft: this.state.bitsLeft,
        pulses,
        cycleMultiplier: this.cycleMultiplier,
        tier,
      };
    }
    for (const pulse of this.pulses) {
      if (pulse.temporary || (pulse.type !== 'normal' && pulse.type !== 'explosive')) continue;
      pulses.push({ type: pulse.type, speed: pulse.speed, damage: pulse.damage, radius: pulse.radius, tier: 'bit' });
    }
    return {
      sector: this.state.sector,
      remainingBits: this.grid.remaining,
      bitsLeft: this.state.bitsLeft,
      pulses,
      cycleMultiplier: this.cycleMultiplier,
      tier: 'bit',
    };
  }

  // Applies an offline result directly, with no simulation, sounds or effects.
  applyOffline(result: OfflineResult): void {
    this.offlinePending = true;
    this.enforceActivePulseScale();
    const startSector = this.state.sector;
    const tier = this.state.architectureTier;

    if (tier === 'bit') {
      let fullSectors = result.sectorsCleared;
      if (result.finished) {
        this.grid.generate(TOTAL_SECTORS);
        this.grid.forceClear(this.grid.remaining);
      } else {
        const finalSector = Math.min(TOTAL_SECTORS, Math.max(startSector, result.finalSector));
        for (let sector = startSector; sector <= finalSector; sector++) {
          if (sector !== startSector) this.grid.generate(sector);
          if (fullSectors > 0) {
            this.grid.forceClear(this.grid.remaining);
            fullSectors--;
          } else if (sector === finalSector && result.partialBits > 0) {
            this.grid.forceClear(result.partialBits);
          }
        }
      }
    } else {
      const finalSector = Math.min(TOTAL_SECTORS, Math.max(startSector, result.finalSector));
      this.tierGrid.configure(tier);
      this.tierGrid.generate(finalSector);
      if (result.finished) {
        for (const unit of this.tierGrid.units) {
          unit.health = 0;
          unit.rewarded = true;
        }
      } else if (result.partialBits > 0) {
        let remaining = result.partialBits;
        for (const unit of this.tierGrid.units) {
          if (remaining <= 0) break;
          if (!unit.alive) continue;
          const take = Math.min(remaining, unit.health);
          unit.health -= take;
          remaining -= take;
          if (unit.health === 0) unit.rewarded = true;
        }
      }
      for (const unit of this.tierGrid.units) unit.syncPaidQuarters();
      this.tierGrid.dirty = true;
    }

    for (let index = 0; index < result.sectorsCleared; index++) this.achievements.recordSector();
    this.achievements.recordBits(result.bitsCleared);
    this.achievements.recordCycles(result.cyclesEarned);

    this.state.cycles += result.cyclesEarned;
    this.state.sector = Math.min(TOTAL_SECTORS, Math.max(startSector, result.finalSector));
    this.state.bitsLeft = Math.max(0, result.bitsLeft);
    this.state.finished = result.finished;
    this.pendingAdvance = false;

    if (this.state.sector !== startSector) {
      this.pulses = this.pulses.filter((pulse) => !pulse.temporary);
      this.pulses.forEach((pulse) => pulse.reset());
      this.piercingPurchasedThisSector = 0;
    }
    this.stateChanged = true;
  }

  // Achievements and their toasts wait until the player collects the result.
  finishOffline(): void {
    this.offlinePending = false;
    this.checkAchievements();
    this.checkArchitectureUnlocks();
    if (this.state.finished) this.notifyVictory();
    this.stateChanged = true;
  }

  private notifyVictory(): void {
    if (this.victoryNotified) return;
    this.victoryNotified = true;
    this.onSound('victory');
    this.onVictory?.();
  }

  // Restore permanent prestige data. The multiplier is active before any
  // offline estimate, and no achievement check runs while loading.
  setPrestige(points: number, rebootCount: number): void {
    this.prestigePoints = Math.max(0, Math.floor(points));
    this.rebootCount = Math.max(0, Math.floor(rebootCount));
    this.cycleMultiplier = 1 + this.prestigePoints * PRESTIGE.bonusPerPoint;
    this.cycleCarry = 0;
    this.stateChanged = true;
  }

  // Start a fresh run after a reboot. Achievements stay untouched.
  resetRun(cycleMultiplier: number): void {
    this.state.sector = 1;
    this.state.cycles = INITIAL_STATE.cycles;
    this.state.bitsLeft = TOTAL_BITS;
    this.state.finished = false;
    this.state.architectureTier = 'bit';
    this.state.cellArchitectureUnlocked = false;
    this.state.chipArchitectureUnlocked = false;
    this.state.bankArchitectureUnlocked = false;
    this.autoBuyPiercing = false;
    this.state.autoBuyPiercing = false;
    this.pendingAdvance = false;
    this.grid.generate(1);
    this.tierGrid.configure('cell');
    this.tierGrid.generate(1);
    this.pulseStats = {
      normal: { speed: PULSE.speed, damage: PULSE.damage, radius: PULSE.radius },
      explosive: { speed: PULSE.speed, damage: PULSE.damage, radius: PULSE.radius },
      piercing: { speed: PULSE.speed, damage: PULSE.damage, radius: PULSE.radius },
    };
    this.tierPulseStats = {
      cell: baseTierPulse('cell'),
      chip: baseTierPulse('chip'),
      bank: baseTierPulse('bank'),
    };
    this.pulses = Array.from({ length: INITIAL_STATE.pulses }, () => new Pulse());
    for (const pulse of this.pulses) this.applyPulseStats(pulse);
    this.clickSize = 0;
    this.clickBonus = 0;
    this.upgradeLevels = UPGRADES.map(() => 0);
    this.piercingUnlocked = false;
    this.piercingPurchasedThisSector = 0;
    this.cycleMultiplier = Number.isFinite(cycleMultiplier) && cycleMultiplier > 0 ? cycleMultiplier : 1;
    this.cycleCarry = 0;
    this.effects.clear();
    this.victoryNotified = false;
    this.paused = false;
    this.lastTime = null;
    this.stateChanged = true;
  }

  load({
    sector,
    cycles,
    bits,
    health,
    maxHealth,
    shields,
    achievements,
    autoBuyPiercing,
    piercingUnlocked,
    prestigePoints,
    rebootCount,
    architectureTier,
    cellArchitectureUnlocked,
    chipArchitectureUnlocked,
    bankArchitectureUnlocked,
    cellBoard,
    tierBoard,
    needsRegeneration,
  }: Pick<
    LoadedSave,
    | 'sector'
    | 'cycles'
    | 'bits'
    | 'health'
    | 'maxHealth'
    | 'shields'
    | 'achievements'
    | 'autoBuyPiercing'
    | 'piercingUnlocked'
    | 'prestigePoints'
    | 'rebootCount'
    | 'architectureTier'
    | 'cellArchitectureUnlocked'
    | 'chipArchitectureUnlocked'
    | 'bankArchitectureUnlocked'
    | 'cellBoard'
    | 'tierBoard'
    | 'needsRegeneration'
  >): void {
    this.loading = true;
    this.needsLegacyReconcile = !achievements;
    this.grid.generate(sector);
    if (!needsRegeneration && typeof bits === 'string') {
      this.grid.restore(bits, health, maxHealth, shields);
    }
    this.state.sector = sector;
    this.state.cycles = cycles;
    const tier: ArchitectureTier =
      architectureTier === 'cell' || architectureTier === 'chip' || architectureTier === 'bank'
        ? architectureTier
        : 'bit';
    this.state.architectureTier = tier;
    this.state.cellArchitectureUnlocked = cellArchitectureUnlocked === true;
    this.state.chipArchitectureUnlocked = chipArchitectureUnlocked === true;
    this.state.bankArchitectureUnlocked = bankArchitectureUnlocked === true;
    this.pendingAdvance = false;
    this.tierPulseStats = {
      cell: baseTierPulse('cell'),
      chip: baseTierPulse('chip'),
      bank: baseTierPulse('bank'),
    };
    if (tier !== 'bit') {
      this.tierGrid.configure(tier);
      this.tierGrid.generate(sector);
      const board = tierBoard ?? (cellBoard ? cellBoardToTierBoard(cellBoard) : undefined);
      if (board && board.tier === tier) this.tierGrid.restore(board);
      this.pulses = [this.createTierPulse(tier)];
    } else {
      this.tierGrid.configure('cell');
      this.tierGrid.generate(sector);
      this.pulses = Array.from({ length: INITIAL_STATE.pulses }, () => new Pulse());
    }
    this.enforceActivePulseScale();
    this.autoBuyPiercing = autoBuyPiercing === true;
    this.state.autoBuyPiercing = this.autoBuyPiercing;
    this.piercingUnlocked = piercingUnlocked === true;
    this.piercingPurchasedThisSector = 0;
    this.setPrestige(prestigePoints ?? 0, rebootCount ?? 0);
    if (tier !== 'bit') {
      this.state.bitsLeft = Math.max(0, TOTAL_BITS - (sector - 1) * BITS_PER_SECTOR);
    } else {
      // Bits left comes from the sector and the grid, so they always agree.
      const destroyed = BITS_PER_SECTOR - this.grid.remaining;
      this.state.bitsLeft = TOTAL_BITS - (sector - 1) * BITS_PER_SECTOR - destroyed;
    }
    this.state.finished = this.state.bitsLeft === 0;
    this.victoryNotified = this.state.finished;
    this.achievements.load(achievements);
    this.stateChanged = true;
  }

  // Called after the shop restores its levels. Old saves get counters rebuilt
  // here and unlock their achievements without toasts or callbacks.
  reconcileAchievements(levels: LevelMap, spent = 0): void {
    this.upgradeLevels = UPGRADES.map((upgrade) => levels?.[upgrade.id] ?? 0);
    if (this.needsLegacyReconcile) {
      const sectorsCleared = this.state.finished ? TOTAL_SECTORS : this.state.sector - 1;
      this.achievements.reconstruct({
        bitsCleared: TOTAL_BITS - this.state.bitsLeft,
        sectorsCleared,
        pinsKnocked: 0,
        platesBroken: 0,
        cyclesEarned: this.state.cycles + spent,
      });
      this.needsLegacyReconcile = false;
    }
    this.loading = false;
    this.checkAchievements({ silent: true });
    this.stateChanged = true;
  }

  reconcileRestoredPulses(levels: LevelMap): void {
    const tier = this.state.architectureTier;
    if (tier === 'bit') return;
    const upgradeId = tier === 'cell' ? 'extraCellPulse' : tier === 'chip' ? 'extraChipPulse' : 'extraBankPulse';
    const extraCount = Math.max(0, Math.floor(levels[upgradeId] ?? 0));
    this.pulses = [];
    for (let index = 0; index <= extraCount; index++) this.pulses.push(this.createTierPulse(tier));
    this.enforceActivePulseScale();
  }

  private enforceActivePulseScale(): void {
    const tier = this.state.architectureTier;
    this.pulses = this.pulses.filter((pulse) => pulse.scale === tier);
  }

  // Pay for something. Returns false if there are not enough cycles.
  spend(amount: number): boolean {
    if (this.state.cycles < amount) return false;
    this.state.cycles -= amount;
    this.stateChanged = true;
    return true;
  }

  addPulse(type?: PulseType, temporary = false): void {
    const pulse = new Pulse(type, temporary);
    this.applyPulseStats(pulse);
    this.pulses.push(pulse);
  }

  addTierPulse(tier: TierBoardTier): void {
    this.pulses.push(this.createTierPulse(tier));
  }

  addCellPulse(): void {
    this.addTierPulse('cell');
  }

  addChipPulse(): void {
    this.addTierPulse('chip');
  }

  addBankPulse(): void {
    this.addTierPulse('bank');
  }

  private createTierPulse(tier: TierBoardTier): Pulse {
    const pulse = new Pulse('normal', false, tier);
    this.applyTierPulseStats(pulse);
    return pulse;
  }

  getArchitectureCards(): ArchitectureCardState[] {
    const tier = this.state.architectureTier;
    const currentIndex = TIER_ORDER.indexOf(tier);
    const clearedCells = this.state.finished ? TOTAL_SECTORS : this.state.sector - 1;
    const chipsCleared = Math.floor(clearedCells / MAP.cellsPerChip);
    const banksCleared = Math.floor(clearedCells / (MAP.cellsPerChip * MAP.chipsPerBank));
    const cards: ArchitectureCardState[] = [];
    for (let index = 0; index < TIER_ORDER.length; index += 1) {
      const cardTier = TIER_ORDER[index];
      let unlocked = cardTier === 'bit';
      let price = 0;
      let clearedUnits = 0;
      let requiredUnits = 0;
      if (cardTier === 'cell') {
        unlocked = this.state.cellArchitectureUnlocked;
        price = CELL_ARCHITECTURE.unlockCost;
        clearedUnits = chipsCleared;
        requiredUnits = CELL_ARCHITECTURE.minChipsCleared;
      } else if (cardTier === 'chip') {
        unlocked = this.state.chipArchitectureUnlocked;
        price = CHIP_ARCHITECTURE.unlockCost;
        clearedUnits = banksCleared;
        requiredUnits = CHIP_ARCHITECTURE.minBanksCleared;
      } else if (cardTier === 'bank') {
        unlocked = this.state.bankArchitectureUnlocked;
        price = BANK_ARCHITECTURE.unlockCost;
        clearedUnits = banksCleared;
        requiredUnits = BANK_ARCHITECTURE.minBanksCleared;
      }
      let state: ArchitectureCardState['state'];
      if (index < currentIndex) state = 'completed';
      else if (index === currentIndex) state = 'active';
      else if (index === currentIndex + 1) state = unlocked ? 'ready' : 'locked';
      else state = 'locked';
      cards.push({
        tier: cardTier,
        state,
        unlocked,
        affordable: unlocked && this.state.cycles >= price,
        price,
        clearedUnits,
        requiredUnits,
      });
    }
    return cards;
  }

  buyArchitecture(target: TierBoardTier): boolean {
    const grade = tierConfig(target);
    const current = this.state.architectureTier;
    const allowed =
      (current === 'bit' && target === 'cell' && this.state.cellArchitectureUnlocked) ||
      (current === 'cell' && target === 'chip' && this.state.chipArchitectureUnlocked) ||
      (current === 'chip' && target === 'bank' && this.state.bankArchitectureUnlocked);
    if (!allowed) return false;
    if (!this.spend(grade.unlockCost)) return false;
    this.enterTier(target);
    this.checkAchievements();
    return true;
  }

  private enterTier(tier: TierBoardTier): void {
    this.state.architectureTier = tier;
    this.pulses = [];
    this.tierPulseStats[tier] = baseTierPulse(tier);
    this.tierGrid.configure(tier);
    this.tierGrid.generate(this.state.sector);
    this.pendingAdvance = false;
    this.state.bitsLeft = Math.max(0, TOTAL_BITS - (this.state.sector - 1) * BITS_PER_SECTOR);
    this.addTierPulse(tier);
    this.stateChanged = true;
  }

  private applyTierPulseStats(pulse: Pulse): void {
    const tier = pulse.scale;
    if (tier === 'bit') return;
    const stats = this.tierPulseStats[tier];
    pulse.setSpeed(stats.speed);
    pulse.setDamage(stats.damage);
    pulse.setRadius(stats.radius);
  }

  setCellPulseSpeed(speed: number): void {
    this.setTierPulseSpeed('cell', speed);
  }

  setCellPulseDamage(damage: number): void {
    this.setTierPulseDamage('cell', damage);
  }

  setCellPulseRadius(radius: number): void {
    this.setTierPulseRadius('cell', radius);
  }

  setChipPulseSpeed(speed: number): void {
    this.setTierPulseSpeed('chip', speed);
  }

  setChipPulseDamage(damage: number): void {
    this.setTierPulseDamage('chip', damage);
  }

  setChipPulseRadius(radius: number): void {
    this.setTierPulseRadius('chip', radius);
  }

  setBankPulseSpeed(speed: number): void {
    this.setTierPulseSpeed('bank', speed);
  }

  setBankPulseDamage(damage: number): void {
    this.setTierPulseDamage('bank', damage);
  }

  setBankPulseRadius(radius: number): void {
    this.setTierPulseRadius('bank', radius);
  }

  setTierPulseSpeed(tier: TierBoardTier, speed: number): void {
    this.tierPulseStats[tier].speed = speed;
    for (const pulse of this.pulses) {
      if (pulse.scale === tier) pulse.setSpeed(speed);
    }
  }

  setTierPulseDamage(tier: TierBoardTier, damage: number): void {
    this.tierPulseStats[tier].damage = damage;
    for (const pulse of this.pulses) {
      if (pulse.scale === tier) pulse.setDamage(damage);
    }
  }

  setTierPulseRadius(tier: TierBoardTier, radius: number): void {
    this.tierPulseStats[tier].radius = radius;
    for (const pulse of this.pulses) {
      if (pulse.scale === tier) pulse.setRadius(radius);
    }
  }

  getTemporaryPiercingPrice(): number {
    const upgrade = TEMPORARY_UPGRADES.piercingPulse;
    return Math.floor(upgrade.basePrice * upgrade.growth ** this.piercingPurchasedThisSector);
  }

  private getCellsCleared(): number {
    return this.state.finished ? TOTAL_SECTORS : Math.max(0, this.state.sector - 1);
  }

  canBuyTemporaryPiercing(): boolean {
    return (
      this.piercingPurchasedThisSector < getTemporaryPiercingCap(this.getCellsCleared()) &&
      this.state.cycles >= this.getTemporaryPiercingPrice()
    );
  }

  buyTemporaryPiercing(): boolean {
    if (this.piercingPurchasedThisSector >= getTemporaryPiercingCap(this.getCellsCleared())) return false;
    if (!this.spend(this.getTemporaryPiercingPrice())) return false;
    this.piercingPurchasedThisSector++;
    this.piercingUnlocked = true;
    this.addPulse('piercing', true);
    this.checkAchievements();
    this.stateChanged = true;
    return true;
  }

  getTemporaryPiercingItem(): TemporaryPiercingItem {
    const text = messages().temporaries.piercingPulse;
    const price = this.getTemporaryPiercingPrice();
    const limit = getTemporaryPiercingCap(this.getCellsCleared());
    const maxed = this.piercingPurchasedThisSector >= limit;
    const affordable = !maxed && this.state.cycles >= price;
    return {
      name: text.name,
      description: text.description,
      price,
      count: this.piercingPurchasedThisSector,
      limit,
      affordable,
      canBuy: affordable,
    };
  }

  private applyPulseStats(pulse: Pulse): void {
    const stats = this.pulseStats[pulse.type];
    pulse.setSpeed(stats.speed);
    pulse.setDamage(stats.damage);
    pulse.setRadius(stats.radius);
  }

  setPulseSpeed(type: PulseType, speed: number): void {
    this.pulseStats[type].speed = speed;
    for (const pulse of this.pulses) {
      if (pulse.scale === 'bit' && pulse.type === type) pulse.setSpeed(speed);
    }
  }

  setPulseDamage(type: PulseType, damage: number): void {
    this.pulseStats[type].damage = damage;
    for (const pulse of this.pulses) {
      if (pulse.scale === 'bit' && pulse.type === type) pulse.setDamage(damage);
    }
  }

  setPulseRadius(type: PulseType, radius: number): void {
    this.pulseStats[type].radius = radius;
    for (const pulse of this.pulses) {
      if (pulse.scale === 'bit' && pulse.type === type) pulse.setRadius(radius);
    }
  }

  completeCell(): void {
    if (this.pendingAdvance || this.state.finished) return;
    this.pendingAdvance = true;
    this.stateChanged = true;
  }

  // Launch confetti from the bottom-right edges of the visible toast card.
  private launchChipConfetti(): void {
    const cssWidth = this.canvas.clientWidth || CANVAS.width;
    const scale = CANVAS.width / cssWidth;
    const inset = CHIP_TOAST.toastInsetPx * scale;
    const cssToastWidth = Math.min(CHIP_TOAST.toastWidthPx, Math.max(0, cssWidth - CHIP_TOAST.toastInsetPx * 2));
    const width = cssToastWidth * scale;
    const height = CHIP_TOAST.toastHeightPx * scale;
    this.effects.burstConfetti(inset + width, inset + height, width, height);
  }

  private announceChipCleared(chipIndex: number): void {
    const chip = chipIndex % MAP.chipsPerBank;
    const event: ChipClearedEvent = {
      bank: Math.floor(chipIndex / MAP.chipsPerBank),
      chip,
      bankChips: chip + 1,
      totalKb: chipIndex + 1,
    };
    this.onChipCleared?.(event);
    this.onSound('chipCleared');
    this.launchChipConfetti();
    // The final Bank is left to the victory sequence.
    if (chip === MAP.chipsPerBank - 1 && event.bank < MAP.banks - 1) {
      this.onBankCleared?.({ bank: event.bank, totalKb: (event.bank + 1) * MAP.chipsPerBank });
      this.onSound('bankCleared');
    }
  }

  private advanceTierBoard(announceChip: boolean): void {
    this.pendingAdvance = false;
    this.onSound('sector');
    const finished = this.state.sector >= TOTAL_SECTORS;
    if (!finished) {
      if (announceChip && this.state.sector % MAP.cellsPerChip === 1) {
        const chipIndex = Math.floor((this.state.sector - 1) / MAP.cellsPerChip) - 1;
        if (chipIndex >= 0) this.announceChipCleared(chipIndex);
      }
      this.tierGrid.generate(this.state.sector);
      for (const pulse of this.pulses) pulse.reset();
    } else {
      this.state.finished = true;
    }
    this.checkAchievements();
    if (this.state.finished) this.notifyVictory();
    this.stateChanged = true;
  }

  private notifyCapacityExpanded(cellsBefore: number): void {
    if (!this.onCapacityExpanded) return;
    const cellsAfter = this.getCellsCleared();
    if (cellsAfter <= cellsBefore) return;
    const normalBefore = getBitPulseCap('extraPulse', cellsBefore) ?? 0;
    const normalAfter = getBitPulseCap('extraPulse', cellsAfter) ?? 0;
    if (normalAfter > normalBefore) {
      this.onCapacityExpanded({ kind: 'normal', limit: normalAfter });
    }
    const specialBefore = getBitPulseCap('explosivePulse', cellsBefore) ?? 0;
    const specialAfter = getBitPulseCap('explosivePulse', cellsAfter) ?? 0;
    if (specialAfter > specialBefore) {
      this.onCapacityExpanded({ kind: 'special', limit: specialAfter });
    }
  }

  advanceSector(announceChip = true): void {
    if (!this.pendingAdvance || this.state.finished) return;
    if (this.state.architectureTier !== 'bit') {
      this.advanceTierBoard(announceChip);
      return;
    }
    const cellsBefore = this.getCellsCleared();
    this.pendingAdvance = false;
    this.onSound('sector');
    if (announceChip && this.state.sector % MAP.cellsPerChip === 0 && this.state.sector < TOTAL_SECTORS) {
      const chipIndex = this.state.sector / MAP.cellsPerChip - 1;
      this.announceChipCleared(chipIndex);
    }
    // Record and check the cleared Cell before the next Cell becomes active.
    this.achievements.recordSector();
    if (this.state.sector >= TOTAL_SECTORS) this.state.finished = true;
    this.checkAchievements();
    if (!this.state.finished) {
      this.state.sector++;
      this.grid.generate(this.state.sector);
      this.pulses = this.pulses.filter((pulse) => !pulse.temporary);
      this.pulses.forEach((pulse) => pulse.reset());
      this.piercingPurchasedThisSector = 0;
      this.autoBuyTemporaryPiercing();
    } else {
      this.pulses = this.pulses.filter((pulse) => !pulse.temporary);
      this.piercingPurchasedThisSector = 0;
    }
    this.checkArchitectureUnlocks();
    if (this.state.finished) this.notifyVictory();
    this.checkTips();
    if (announceChip) this.notifyCapacityExpanded(cellsBefore);
    this.stateChanged = true;
  }

  // Debug only: add cycles directly, with no multiplier or achievements.
  addDebugCycles(): void {
    if (!DEBUG_MODE || this.state.finished) return;
    this.state.cycles += DEBUG.cycles;
    this.checkArchitectureUnlocks();
    this.stateChanged = true;
  }

  // Debug only: clear the current board and advance through the normal path.
  clearCellNow(): void {
    if (!DEBUG_MODE || this.state.finished) return;
    const tier = this.state.architectureTier;
    if (tier !== 'bit') {
      let bits = 0;
      for (const unit of this.tierGrid.units) {
        if (!unit.alive) continue;
        bits += unit.activeBits;
        unit.health = 0;
        unit.rewarded = true;
      }
      this.state.bitsLeft = Math.max(0, this.state.bitsLeft - bits);
      this.tierGrid.dirty = true;
      const cfg = TIER_ARCHITECTURES[tier];
      const nextStart = this.tierGrid.boardStart + cfg.unitsPerBoard * cfg.sectorsPerUnit;
      this.state.sector = Math.min(TOTAL_SECTORS, Math.max(this.state.sector, nextStart));
      this.completeCell();
      this.advanceSector(false);
      return;
    }
    const left = this.grid.remaining;
    this.state.bitsLeft = Math.max(0, this.state.bitsLeft - left);
    this.grid.forceClear(left);
    this.completeCell();
    this.advanceSector(false);
  }

  // Debug only: jump past the current chip or bank, with normal checks and unlocks.
  private completeDebugSpan(span: number): void {
    if (!DEBUG_MODE || this.state.finished) return;
    const boundary = (Math.floor((this.state.sector - 1) / span) + 1) * span;
    const target = boundary + 1;
    const finished = target > TOTAL_SECTORS;
    this.pendingAdvance = false;
    this.onSound('sector');
    if (this.state.architectureTier !== 'bit') {
      const tier = this.state.architectureTier;
      if (finished) {
        this.state.sector = TOTAL_SECTORS;
        this.state.bitsLeft = 0;
        this.state.finished = true;
        this.tierGrid.configure(tier);
        this.tierGrid.generate(TOTAL_SECTORS);
        for (const unit of this.tierGrid.units) {
          unit.health = 0;
          unit.rewarded = true;
        }
        this.tierGrid.dirty = true;
      } else {
        this.state.sector = target;
        this.state.bitsLeft = TOTAL_BITS - (target - 1) * BITS_PER_SECTOR;
        this.tierGrid.configure(tier);
        this.tierGrid.generate(target);
      }
      this.pulses = this.pulses.filter((pulse) => pulse.scale === tier);
      this.pulses.forEach((pulse) => pulse.reset());
    } else {
      if (finished) {
        this.state.sector = TOTAL_SECTORS;
        this.state.bitsLeft = 0;
        this.state.finished = true;
        this.grid.generate(TOTAL_SECTORS);
        this.grid.forceClear(this.grid.remaining);
      } else {
        this.state.sector = target;
        this.state.bitsLeft = TOTAL_BITS - (target - 1) * BITS_PER_SECTOR;
        this.grid.generate(target);
      }
      this.pulses = this.pulses.filter((pulse) => !pulse.temporary);
      this.pulses.forEach((pulse) => pulse.reset());
      this.piercingPurchasedThisSector = 0;
    }
    this.checkAchievements();
    this.checkArchitectureUnlocks();
    if (this.state.finished) this.notifyVictory();
    this.checkTips();
    this.stateChanged = true;
  }

  // Debug only: complete the current chip.
  completeChipNow(): void {
    this.completeDebugSpan(MAP.cellsPerChip);
  }

  // Debug only: complete the current bank.
  completeBankNow(): void {
    this.completeDebugSpan(MAP.cellsPerChip * MAP.chipsPerBank);
  }

  // Debug only: jump to the last board and clear it through the normal path.
  completeDebugRun(): void {
    if (!DEBUG_MODE || this.state.finished) return;
    const tier = this.state.architectureTier;
    if (tier !== 'bit') {
      const cfg = TIER_ARCHITECTURES[tier];
      const span = cfg.unitsPerBoard * cfg.sectorsPerUnit;
      const lastStart = TOTAL_SECTORS - span + 1;
      this.state.sector = lastStart;
      this.tierGrid.configure(tier);
      this.tierGrid.generate(lastStart);
      let bits = 0;
      for (const unit of this.tierGrid.units) {
        if (unit.alive) bits += unit.activeBits;
      }
      this.state.bitsLeft = bits;
      this.pulses = this.pulses.filter((pulse) => pulse.scale === tier);
      this.pulses.forEach((pulse) => pulse.reset());
      this.clearCellNow();
      return;
    }
    this.state.sector = TOTAL_SECTORS;
    this.state.bitsLeft = BITS_PER_SECTOR;
    this.grid.generate(TOTAL_SECTORS);
    this.pulses = this.pulses.filter((pulse) => !pulse.temporary);
    this.pulses.forEach((pulse) => pulse.reset());
    this.piercingPurchasedThisSector = 0;
    this.clearCellNow();
  }

  // Debug only: jump forward silently, with no rewards or achievements.
  advanceDebugBank(): void {
    if (!DEBUG_MODE || this.state.finished) return;
    const startSector = this.state.sector;
    const target = startSector + DEBUG.sectors;
    this.pendingAdvance = false;
    if (this.state.architectureTier !== 'bit') {
      const tier = this.state.architectureTier;
      if (target > TOTAL_SECTORS) {
        this.state.sector = TOTAL_SECTORS;
        this.state.bitsLeft = 0;
        this.state.finished = true;
        this.tierGrid.configure(tier);
        this.tierGrid.generate(TOTAL_SECTORS);
        for (const unit of this.tierGrid.units) {
          unit.health = 0;
          unit.rewarded = true;
        }
        this.tierGrid.dirty = true;
      } else {
        this.state.sector = target;
        this.state.bitsLeft = TOTAL_BITS - (target - 1) * BITS_PER_SECTOR;
        this.tierGrid.configure(tier);
        this.tierGrid.generate(target);
      }
      if (this.state.sector !== startSector) {
        this.pulses = this.pulses.filter((pulse) => pulse.scale === tier);
        this.pulses.forEach((pulse) => pulse.reset());
      }
      this.stateChanged = true;
      return;
    }
    if (target > TOTAL_SECTORS) {
      this.state.sector = TOTAL_SECTORS;
      this.state.bitsLeft = 0;
      this.state.finished = true;
      this.grid.generate(TOTAL_SECTORS);
      this.grid.forceClear(this.grid.remaining);
    } else {
      this.state.sector = target;
      this.state.bitsLeft = TOTAL_BITS - (target - 1) * BITS_PER_SECTOR;
      this.grid.generate(target);
    }
    if (this.state.sector !== startSector) {
      this.pulses = this.pulses.filter((pulse) => !pulse.temporary);
      this.pulses.forEach((pulse) => pulse.reset());
      this.piercingPurchasedThisSector = 0;
    }
    this.stateChanged = true;
  }

  // Debug only: jump to the next architecture tier, skipping requirements.
  debugNextArchitecture(): void {
    if (!DEBUG_MODE || this.state.finished) return;
    const next = TIER_ORDER[TIER_ORDER.indexOf(this.state.architectureTier) + 1];
    if (!next || next === 'bit') return;
    this.debugSetTier(next);
  }

  // Debug only: jump straight to a tier for free, skipping requirements.
  debugSetTier(tier: ArchitectureTier): void {
    if (!DEBUG_MODE || this.state.finished) return;
    if (tier === this.state.architectureTier) return;
    if (tier === 'cell' || tier === 'chip' || tier === 'bank') this.state.cellArchitectureUnlocked = true;
    if (tier === 'chip' || tier === 'bank') this.state.chipArchitectureUnlocked = true;
    if (tier === 'bank') this.state.bankArchitectureUnlocked = true;
    if (tier === 'bit') {
      this.state.architectureTier = 'bit';
      this.pulses = [];
      this.grid.generate(this.state.sector);
      this.state.bitsLeft = Math.max(0, TOTAL_BITS - (this.state.sector - 1) * BITS_PER_SECTOR);
      this.pendingAdvance = false;
      this.pulses = Array.from({ length: INITIAL_STATE.pulses }, () => new Pulse());
      for (const pulse of this.pulses) this.applyPulseStats(pulse);
      this.stateChanged = true;
      return;
    }
    this.enterTier(tier);
    this.checkAchievements();
  }

  setAutoBuyPiercing(enabled: boolean): void {
    this.autoBuyPiercing = enabled;
    this.state.autoBuyPiercing = enabled;
    this.stateChanged = true;
  }

  private autoBuyTemporaryPiercing(): void {
    if (!this.autoBuyPiercing) return;
    this.buyTemporaryPiercing();
  }

  // Manual damage from a click or tap.
  clickAt(x: number, y: number): void {
    if (this.state.finished || this.pendingAdvance) return;
    const grid = this.activeBoard;
    const shield = grid.shieldAt(x, y);
    if (shield) {
      this.hitShield(shield, x, y);
      return;
    }
    if (this.state.architectureTier !== 'bit') {
      const tier = this.state.architectureTier;
      const damage =
        (CLICK_DAMAGE + this.clickBonus) * TIER_ARCHITECTURES[tier].pulse.damage * CLICK_ARCHITECTURE_FACTOR;
      for (const unit of this.tierGrid.unitsInArea(x, y, CLICK_PATTERNS[this.clickSize])) {
        if (this.tierGrid.hitUnit(unit, damage)) this.collectUnit(unit, tier);
        else if (!this.handleUnitDamaged(unit)) this.armorHit();
      }
      if (this.tierGrid.cleared) this.completeCell();
      return;
    }
    for (const block of this.grid.blocksInArea(x, y, CLICK_PATTERNS[this.clickSize])) {
      if (this.grid.hit(block, CLICK_DAMAGE)) this.collect(block, this.clickBonus);
      else this.armorHit();
    }
    if (this.grid.cleared) this.completeCell();
  }

  bindInput(): void {
    this.canvas.addEventListener('pointerdown', (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      const { x, y } = this.toCanvasPoint(event);
      this.clickAt(x, y);
    });
    this.canvas.addEventListener('pointermove', (event) => {
      if (!event.isPrimary || event.pointerType !== 'mouse') return;
      this.pointer = this.toCanvasPoint(event);
    });
    const clearPointer = (): void => {
      this.pointer = null;
    };
    this.canvas.addEventListener('pointerup', clearPointer);
    this.canvas.addEventListener('pointercancel', clearPointer);
    this.canvas.addEventListener('pointerleave', clearPointer);
    this.canvas.addEventListener('contextmenu', (event) => {
      event.preventDefault();
    });
  }

  // Convert a mouse position into logical canvas coordinates.
  toCanvasPoint(event: PointerEvent): Point {
    const bounds = this.canvas.getBoundingClientRect();
    // clientLeft/clientTop and clientWidth/clientHeight skip the CSS border.
    return {
      x: ((event.clientX - bounds.left - this.canvas.clientLeft) / this.canvas.clientWidth) * CANVAS.width,
      y: ((event.clientY - bounds.top - this.canvas.clientTop) / this.canvas.clientHeight) * CANVAS.height,
    };
  }

  // The canvas holds a whole number of screen pixels per art pixel, so every
  // art pixel has the same size. CSS then fits it to the window.
  resize(): void {
    const shown = (this.canvas.clientWidth || CANVAS.width) * (window.devicePixelRatio || 1);
    const zoom = Math.max(1, Math.ceil(shown / (CANVAS.width / PIXEL)));
    const scale = zoom / PIXEL;
    this.canvas.width = CANVAS.width * scale;
    this.canvas.height = CANVAS.height * scale;
    this.ctx.setTransform(scale, 0, 0, scale, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    this.grid.setScale(scale);
    this.tierGrid.setScale(scale);
  }

  draw(): void {
    this.ctx.clearRect(0, 0, CANVAS.width, CANVAS.height);

    this.ctx.strokeStyle = COLORS.border;
    this.ctx.lineWidth = PIXEL;
    this.ctx.strokeRect(1, 1, CANVAS.width - 2, CANVAS.height - 2);

    const pattern = CLICK_PATTERNS[this.clickSize];
    if (this.state.architectureTier !== 'bit') {
      const highlighted: Rect[] = this.pointer === null ? [] : this.tierGrid.unitsInArea(this.pointer.x, this.pointer.y, pattern);
      this.tierGrid.draw(this.ctx, highlighted);
    } else {
      const highlighted = this.pointer === null ? [] : this.grid.blocksInArea(this.pointer.x, this.pointer.y, pattern);
      this.grid.draw(this.ctx, highlighted);
    }
    this.effects.draw(this.ctx);

    if (this.state.finished) return;
    for (const pulse of this.pulses) {
      pulse.draw(this.ctx);
    }
  }
}
