import { Grid } from './Grid.js';
import type { ShieldHit } from './Grid.js';
import { CellGrid } from './CellGrid.js';
import type { CellShieldHit } from './CellGrid.js';
import type { CellBlock } from './CellBlock.js';
import { Pulse } from './Pulse.js';
import type { PulseEvents } from './Pulse.js';
import { Effects } from './Effects.js';
import { Achievements } from './Achievements.js';
import type { AchievementItem } from './Achievements.js';
import type { BitBlock } from './BitBlock.js';
import type { Shield, KnockedPin } from './Shield.js';
import type { LevelMap } from './Shop.js';
import type { GameSave, LoadedSave } from './Save.js';
import { get2d } from './PixelArt.js';
import type { OfflineInput, OfflinePulse, OfflineResult } from './Offline.js';
import type {
  ArchitectureOffer,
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
  CANVAS,
  COLORS,
  PIXEL,
  TOTAL_BITS,
  BITS_PER_SECTOR,
  TOTAL_SECTORS,
  CLICK_DAMAGE,
  CLICK_PATTERNS,
  INITIAL_STATE,
  MAX_DELTA_TIME,
  UPGRADES,
  TEMPORARY_UPGRADES,
  MAP,
  CHIP_TOAST,
  PRESTIGE,
  DEBUG,
  DEBUG_MODE,
} from './config.js';
import type { AchievementDefinition, SoundName, TipId } from './config.js';
import { messages, interpolate, formatNumber } from './i18n.js';

function pad2(value: number): string {
  return String(value).padStart(2, '0');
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
  victoryNotified = false;

  state: GameState = {
    bitsLeft: TOTAL_BITS,
    sector: 1,
    cycles: INITIAL_STATE.cycles,
    finished: false,
    autoBuyPiercing: false,
    architectureTier: 'bit',
    cellArchitectureUnlocked: false,
  };
  stateChanged = true;

  grid = new Grid();
  cellGrid = new CellGrid();
  pulseStats: Record<PulseType, { speed: number; damage: number; radius: number }> = {
    normal: { speed: PULSE.speed, damage: PULSE.damage, radius: PULSE.radius },
    explosive: { speed: PULSE.speed, damage: PULSE.damage, radius: PULSE.radius },
    piercing: { speed: PULSE.speed, damage: PULSE.damage, radius: PULSE.radius },
  };
  cellPulseStats = {
    speed: CELL_ARCHITECTURE.pulse.speed,
    damage: CELL_ARCHITECTURE.pulse.damage,
    radius: CELL_ARCHITECTURE.pulse.radius,
  };
  effects = new Effects();
  clickSize = 0; // Index in CLICK_PATTERNS
  clickBonus = 0; // Extra cycles per clicked bit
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
    cellDestroyed: (cell) => this.collectCell(cell),
    armor: () => this.armorHit(),
    wall: () => this.onSound('wall'),
    blast: () => this.onSound('blast'),
    shieldPin: (shield, pin) => this.handlePin(shield, pin),
    shieldDrop: (shield) => this.handleDrop(shield),
  };

  get activeBoard(): Grid | CellGrid {
    return this.state.architectureTier === 'cell' ? this.cellGrid : this.grid;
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
  ) {
    this.canvas = canvas;
    this.ctx = get2d(canvas);
    this.onStateChange = onStateChange;
    this.onSound = onSound;
    this.onAchievement = onAchievement;
    this.onTip = onTip;
    this.onVictory = onVictory;
    this.onChipCleared = onChipCleared;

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
    const cleared = this.state.architectureTier === 'cell' ? this.cellGrid.cleared : this.grid.cleared;
    if (cleared) this.completeCell();
  }

  // Count a destroyed block, its counters and its reward.
  collect(block: BitBlock, bonus = 0): void {
    const baseReward = block.reward + bonus;
    const exact = baseReward * this.cycleMultiplier + this.cycleCarry;
    const credited = Math.floor(exact);
    this.cycleCarry = exact - credited;
    this.effects.burst(block, credited);
    this.onSound(block.value === 1 ? 'one' : 'zero');
    this.state.bitsLeft--;
    this.state.cycles += credited;
    this.achievements.recordBits();
    this.achievements.recordCycles(credited);
    this.stateChanged = true;
    this.checkAchievements();
    this.checkCellArchitectureUnlock();
  }

  // A destroyed Cell pays its whole stored reward once and advances the count.
  collectCell(cell: CellBlock): void {
    if (cell.alive || cell.rewarded) return;
    cell.rewarded = true;
    const exact = cell.reward * this.cycleMultiplier + this.cycleCarry;
    const credited = Math.floor(exact);
    this.cycleCarry = exact - credited;
    this.effects.burstRect(cell.x, cell.y, cell.width, cell.height, 1, credited);
    this.onSound('one');
    this.state.bitsLeft = Math.max(0, this.state.bitsLeft - cell.activeBits);
    this.state.cycles += credited;
    this.achievements.recordBits(cell.activeBits);
    this.achievements.recordSector();
    this.achievements.recordCycles(credited);
    if (this.state.sector < TOTAL_SECTORS) this.state.sector++;
    this.stateChanged = true;
    this.checkAchievements();
    this.checkCellArchitectureUnlock();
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
    this.checkCellArchitectureUnlock();
  }

  handleDrop(shield: Shield): void {
    this.achievements.recordPlate();
    this.effects.fallPlate(this.activeBoard.shieldRect(shield));
    this.onSound('plate');
    this.stateChanged = true;
    this.checkAchievements();
    this.checkCellArchitectureUnlock();
  }

  hitShield(shield: Shield, x: number, y: number): boolean {
    const result: ShieldHit | CellShieldHit | null = this.activeBoard.hitShield(shield, x, y);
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
      this.checkCellArchitectureUnlock();
    }
    return unlocked;
  }

  // Unlock the Cell Architecture offer permanently for the run once at least
  // one Chip is cleared and the cycle threshold is reached.
  private checkCellArchitectureUnlock(): void {
    if (this.loading || this.offlinePending) return;
    if (this.state.architectureTier !== 'bit' || this.state.cellArchitectureUnlocked) return;
    const clearedCells = this.state.finished ? TOTAL_SECTORS : this.state.sector - 1;
    const chipsCleared = Math.floor(clearedCells / MAP.cellsPerChip);
    if (
      chipsCleared >= CELL_ARCHITECTURE.minChipsCleared &&
      this.state.cycles >= CELL_ARCHITECTURE.unlockCycles
    ) {
      this.state.cellArchitectureUnlocked = true;
      this.stateChanged = true;
    }
  }

  // Report a tip once, so the queue never repeats it.
  emitTip(id: TipId): void {
    if (this.tipsFired.has(id)) return;
    this.tipsFired.add(id);
    this.onTip?.(id);
  }

  // Fire any tip that matches the current sector contents.
  checkTips(): void {
    if (this.state.architectureTier === 'cell') return;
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
    const chipPercent = (bitsInChip / (BITS_PER_SECTOR * MAP.cellsPerChip)) * 100;
    const bankPercent = (bitsInBank / (BITS_PER_SECTOR * cellsPerBank)) * 100;
    const ramKb = (TOTAL_BITS - this.state.bitsLeft) / 8192;
    const text = messages().hud;
    return {
      ...this.state,
      chipPercentText: `${formatNumber(chipPercent, 1)}%`,
      chipPercent,
      bankPercentText: `${formatNumber(bankPercent, 1)}%`,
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
    const cellTier = this.state.architectureTier === 'cell';
    return {
      sector: this.state.sector,
      cycles: this.state.cycles,
      ...this.grid.serialize(),
      achievements: this.achievements.serialize(),
      autoBuyPiercing: this.autoBuyPiercing,
      piercingUnlocked: this.piercingUnlocked,
      prestigePoints: this.prestigePoints,
      rebootCount: this.rebootCount,
      architectureTier: this.state.architectureTier,
      cellArchitectureUnlocked: this.state.cellArchitectureUnlocked,
      ...(cellTier ? { cellBoard: this.cellGrid.serialize() } : {}),
    };
  }

  // The permanent pulses are the only source of offline damage.
  getOfflineInput(): OfflineInput {
    const pulses: OfflinePulse[] = [];
    if (this.state.architectureTier === 'cell') {
      for (const pulse of this.pulses) {
        if (pulse.scale !== 'cell') continue;
        pulses.push({ type: 'normal', speed: pulse.speed, damage: pulse.damage, radius: pulse.radius });
      }
      return {
        sector: this.state.sector,
        remainingBits: 0,
        bitsLeft: this.state.bitsLeft,
        pulses,
        cycleMultiplier: this.cycleMultiplier,
      };
    }
    for (const pulse of this.pulses) {
      if (pulse.temporary || (pulse.type !== 'normal' && pulse.type !== 'explosive')) continue;
      pulses.push({ type: pulse.type, speed: pulse.speed, damage: pulse.damage, radius: pulse.radius });
    }
    return {
      sector: this.state.sector,
      remainingBits: this.grid.remaining,
      bitsLeft: this.state.bitsLeft,
      pulses,
      cycleMultiplier: this.cycleMultiplier,
    };
  }

  // Applies an offline result directly, with no simulation, sounds or effects.
  applyOffline(result: OfflineResult): void {
    this.offlinePending = true;
    const startSector = this.state.sector;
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
    this.checkCellArchitectureUnlock();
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
    this.autoBuyPiercing = false;
    this.state.autoBuyPiercing = false;
    this.pendingAdvance = false;
    this.grid.generate(1);
    this.cellGrid.generate(1);
    this.pulseStats = {
      normal: { speed: PULSE.speed, damage: PULSE.damage, radius: PULSE.radius },
      explosive: { speed: PULSE.speed, damage: PULSE.damage, radius: PULSE.radius },
      piercing: { speed: PULSE.speed, damage: PULSE.damage, radius: PULSE.radius },
    };
    this.cellPulseStats = {
      speed: CELL_ARCHITECTURE.pulse.speed,
      damage: CELL_ARCHITECTURE.pulse.damage,
      radius: CELL_ARCHITECTURE.pulse.radius,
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
    cellBoard,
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
    | 'cellBoard'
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
    this.state.architectureTier = architectureTier === 'cell' ? 'cell' : 'bit';
    this.state.cellArchitectureUnlocked = cellArchitectureUnlocked === true;
    this.pendingAdvance = false;
    this.cellPulseStats = {
      speed: CELL_ARCHITECTURE.pulse.speed,
      damage: CELL_ARCHITECTURE.pulse.damage,
      radius: CELL_ARCHITECTURE.pulse.radius,
    };
    if (this.state.architectureTier === 'cell') {
      this.cellGrid.generate(sector);
      if (cellBoard) this.cellGrid.restore(cellBoard);
      this.pulses = [this.createCellPulse()];
    } else {
      this.pulses = Array.from({ length: INITIAL_STATE.pulses }, () => new Pulse());
    }
    this.autoBuyPiercing = autoBuyPiercing === true;
    this.state.autoBuyPiercing = this.autoBuyPiercing;
    this.piercingUnlocked = piercingUnlocked === true;
    this.piercingPurchasedThisSector = 0;
    this.setPrestige(prestigePoints ?? 0, rebootCount ?? 0);
    if (this.state.architectureTier === 'cell') {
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

  addCellPulse(): void {
    this.pulses.push(this.createCellPulse());
  }

  private createCellPulse(): Pulse {
    const pulse = new Pulse('normal', false, 'cell');
    this.applyCellPulseStats(pulse);
    return pulse;
  }

  getArchitectureOffer(): ArchitectureOffer {
    const visible = this.state.architectureTier === 'bit';
    const clearedCells = this.state.finished ? TOTAL_SECTORS : this.state.sector - 1;
    const chipsCleared = Math.floor(clearedCells / MAP.cellsPerChip);
    const unlocked = this.state.cellArchitectureUnlocked;
    return {
      visible,
      unlocked,
      affordable: visible && unlocked && this.state.cycles >= CELL_ARCHITECTURE.unlockCost,
      price: CELL_ARCHITECTURE.unlockCost,
      chipsCleared,
      requiredChips: CELL_ARCHITECTURE.minChipsCleared,
      unlockCycles: CELL_ARCHITECTURE.unlockCycles,
    };
  }

  buyCellArchitecture(): boolean {
    if (this.state.architectureTier !== 'bit' || !this.state.cellArchitectureUnlocked) return false;
    if (!this.spend(CELL_ARCHITECTURE.unlockCost)) return false;
    this.state.architectureTier = 'cell';
    this.pulses = [];
    this.cellPulseStats = {
      speed: CELL_ARCHITECTURE.pulse.speed,
      damage: CELL_ARCHITECTURE.pulse.damage,
      radius: CELL_ARCHITECTURE.pulse.radius,
    };
    this.cellGrid.generate(this.state.sector);
    this.pendingAdvance = false;
    this.addCellPulse();
    this.stateChanged = true;
    this.checkAchievements();
    return true;
  }

  private applyCellPulseStats(pulse: Pulse): void {
    pulse.setSpeed(this.cellPulseStats.speed);
    pulse.setDamage(this.cellPulseStats.damage);
    pulse.setRadius(this.cellPulseStats.radius);
  }

  setCellPulseSpeed(speed: number): void {
    this.cellPulseStats.speed = speed;
    for (const pulse of this.pulses) {
      if (pulse.scale === 'cell') pulse.setSpeed(speed);
    }
  }

  setCellPulseDamage(damage: number): void {
    this.cellPulseStats.damage = damage;
    for (const pulse of this.pulses) {
      if (pulse.scale === 'cell') pulse.setDamage(damage);
    }
  }

  setCellPulseRadius(radius: number): void {
    this.cellPulseStats.radius = radius;
    for (const pulse of this.pulses) {
      if (pulse.scale === 'cell') pulse.setRadius(radius);
    }
  }

  getTemporaryPiercingPrice(): number {
    const upgrade = TEMPORARY_UPGRADES.piercingPulse;
    return Math.floor(upgrade.basePrice * upgrade.growth ** this.piercingPurchasedThisSector);
  }

  canBuyTemporaryPiercing(): boolean {
    const upgrade = TEMPORARY_UPGRADES.piercingPulse;
    return this.piercingPurchasedThisSector < upgrade.sectorLimit && this.state.cycles >= this.getTemporaryPiercingPrice();
  }

  buyTemporaryPiercing(): boolean {
    const upgrade = TEMPORARY_UPGRADES.piercingPulse;
    if (this.piercingPurchasedThisSector >= upgrade.sectorLimit) return false;
    if (!this.spend(this.getTemporaryPiercingPrice())) return false;
    this.piercingPurchasedThisSector++;
    this.piercingUnlocked = true;
    this.addPulse('piercing', true);
    this.checkAchievements();
    this.stateChanged = true;
    return true;
  }

  getTemporaryPiercingItem(): TemporaryPiercingItem {
    const upgrade = TEMPORARY_UPGRADES.piercingPulse;
    const text = messages().temporaries.piercingPulse;
    const price = this.getTemporaryPiercingPrice();
    const maxed = this.piercingPurchasedThisSector >= upgrade.sectorLimit;
    const affordable = !maxed && this.state.cycles >= price;
    return {
      name: text.name,
      description: text.description,
      price,
      count: this.piercingPurchasedThisSector,
      limit: upgrade.sectorLimit,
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
  }

  private advanceCellChip(announceChip: boolean): void {
    this.pendingAdvance = false;
    this.onSound('sector');
    const finished = !this.state.finished && this.state.sector >= TOTAL_SECTORS;
    if (!finished) {
      if (announceChip && this.state.sector % MAP.cellsPerChip === 1) {
        const chipIndex = Math.floor((this.state.sector - 1) / MAP.cellsPerChip) - 1;
        if (chipIndex >= 0) this.announceChipCleared(chipIndex);
      }
      this.cellGrid.generate(this.state.sector);
      for (const pulse of this.pulses) pulse.reset();
    } else {
      this.state.finished = true;
    }
    this.checkAchievements();
    if (this.state.finished) this.notifyVictory();
    this.stateChanged = true;
  }

  advanceSector(announceChip = true): void {
    if (!this.pendingAdvance || this.state.finished) return;
    if (this.state.architectureTier === 'cell') {
      this.advanceCellChip(announceChip);
      return;
    }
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
    this.checkCellArchitectureUnlock();
    if (this.state.finished) this.notifyVictory();
    this.checkTips();
    this.stateChanged = true;
  }

  // Debug only: add cycles directly, with no multiplier or achievements.
  addDebugCycles(): void {
    if (!DEBUG_MODE || this.state.finished) return;
    this.state.cycles += DEBUG.cycles;
    this.checkCellArchitectureUnlock();
    this.stateChanged = true;
  }

  // Debug only: clear the current Cell and advance through the normal path.
  clearCellNow(): void {
    if (!DEBUG_MODE || this.state.finished) return;
    if (this.state.architectureTier === 'cell') {
      let bits = 0;
      for (const cell of this.cellGrid.cells) {
        if (!cell.alive) continue;
        bits += cell.activeBits;
        cell.health = 0;
        cell.rewarded = true;
      }
      this.state.bitsLeft = Math.max(0, this.state.bitsLeft - bits);
      this.cellGrid.dirty = true;
      this.state.sector = Math.min(TOTAL_SECTORS, this.cellGrid.chipStart + CELL_ARCHITECTURE.cellsPerChip);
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

  // Debug only: jump to the last Cell and clear it through the normal path.
  completeDebugRun(): void {
    if (!DEBUG_MODE || this.state.finished) return;
    if (this.state.architectureTier === 'cell') {
      const cellsPerChip = CELL_ARCHITECTURE.cellsPerChip;
      const lastChipStart = Math.floor((TOTAL_SECTORS - 1) / cellsPerChip) * cellsPerChip + 1;
      this.state.sector = lastChipStart;
      this.cellGrid.generate(lastChipStart);
      let bits = 0;
      for (const cell of this.cellGrid.cells) {
        if (cell.alive) bits += cell.activeBits;
      }
      this.state.bitsLeft = bits;
      this.pulses = this.pulses.filter((pulse) => pulse.scale === 'cell');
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
    if (this.state.architectureTier === 'cell') {
      if (target > TOTAL_SECTORS) {
        this.state.sector = TOTAL_SECTORS;
        this.state.bitsLeft = 0;
        this.state.finished = true;
        this.cellGrid.generate(TOTAL_SECTORS);
        for (const cell of this.cellGrid.cells) {
          cell.health = 0;
          cell.rewarded = true;
        }
        this.cellGrid.dirty = true;
      } else {
        this.state.sector = target;
        this.state.bitsLeft = TOTAL_BITS - (target - 1) * BITS_PER_SECTOR;
        this.cellGrid.generate(target);
      }
      if (this.state.sector !== startSector) {
        this.pulses = this.pulses.filter((pulse) => pulse.scale === 'cell');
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

  // Debug only: unlock the architecture offer without spending Cycles.
  debugUnlockCellArchitecture(): void {
    if (!DEBUG_MODE || this.state.architectureTier !== 'bit' || this.state.cellArchitectureUnlocked) return;
    this.state.cellArchitectureUnlocked = true;
    this.stateChanged = true;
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
    if (this.state.architectureTier === 'cell') {
      const damage = CLICK_DAMAGE + this.clickBonus;
      for (const cell of this.cellGrid.cellsInArea(x, y, CLICK_PATTERNS[this.clickSize])) {
        if (this.cellGrid.hitCell(cell, damage)) this.collectCell(cell);
        else this.armorHit();
      }
      if (this.cellGrid.cleared) this.completeCell();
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
      if (event.button !== 0) return;
      const { x, y } = this.toCanvasPoint(event);
      this.clickAt(x, y);
    });
    this.canvas.addEventListener('pointermove', (event) => {
      this.pointer = this.toCanvasPoint(event);
    });
    this.canvas.addEventListener('pointerleave', () => {
      this.pointer = null;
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
    this.cellGrid.setScale(scale);
  }

  draw(): void {
    this.ctx.clearRect(0, 0, CANVAS.width, CANVAS.height);

    this.ctx.strokeStyle = COLORS.border;
    this.ctx.lineWidth = PIXEL;
    this.ctx.strokeRect(1, 1, CANVAS.width - 2, CANVAS.height - 2);

    const pattern = CLICK_PATTERNS[this.clickSize];
    if (this.state.architectureTier === 'cell') {
      const highlighted: Rect[] = this.pointer === null ? [] : this.cellGrid.cellsInArea(this.pointer.x, this.pointer.y, pattern);
      this.cellGrid.draw(this.ctx, highlighted, messages().cell.codePrefix);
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
