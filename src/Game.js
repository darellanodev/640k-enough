import { Grid } from './Grid.js';
import { Pulse } from './Pulse.js';
import { Effects } from './Effects.js';
import { Achievements } from './Achievements.js';
import {
  PULSE,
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
} from './config.js';

const formatNumber = new Intl.NumberFormat('en-US');

function pad2(value) {
  return String(value).padStart(2, '0');
}

// Main loop, game state and sector progression.
// This class draws on the canvas but never touches the HTML interface.
export class Game {
  // onStateChange(state) is called when the numbers on the HUD change.
  // onSound(name) is called when something should be heard.
  // onAchievement(achievement) is called once for each new unlock.
  constructor(canvas, onStateChange, onSound, onAchievement = null) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onStateChange = onStateChange;
    this.onSound = onSound;
    this.onAchievement = onAchievement;

    this.state = {
      bitsLeft: TOTAL_BITS,
      sector: 1,
      cycles: INITIAL_STATE.cycles,
      finished: false,
    };
    this.stateChanged = true;

    this.grid = new Grid();
    this.pulseSpeed = PULSE.speed;
    this.effects = new Effects();
    this.clickSize = 0; // Index in CLICK_PATTERNS
    this.clickBonus = 0; // Extra cycles per clicked bit
    this.pulseDamage = PULSE.damage;
    this.pulses = Array.from({ length: INITIAL_STATE.pulses }, () => new Pulse());
    this.pointer = null;
    this.lastTime = null;
    this.achievements = new Achievements();
    this.upgradeLevels = UPGRADES.map(() => 0);
    this.loading = false;
    this.needsLegacyReconcile = false;
    this.pendingAdvance = false;
    this.paused = false;

    // What the pulses report. Created once, not on every frame.
    this.pulseEvents = {
      destroyed: (block) => this.collect(block),
      armor: (block) => this.armorHit(block),
      wall: () => this.onSound('wall'),
      blast: () => this.onSound('blast'),
      shieldPin: (shield, pin) => this.handlePin(shield, pin),
      shieldDrop: (shield) => this.handleDrop(shield),
    };
    this.loop = this.loop.bind(this);

    this.bindInput();
    this.resize();
    new ResizeObserver(() => this.resize()).observe(canvas);
  }

  start() {
    requestAnimationFrame(this.loop);
  }

  loop(time) {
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
  }

  update(deltaTime) {
    this.effects.update(deltaTime);
    if (this.pendingAdvance) {
      this.advanceSector();
      return;
    }
    if (this.state.finished) return;

    for (const pulse of this.pulses) {
      pulse.update(deltaTime, this.grid, this.pulseEvents);
    }
    if (this.grid.cleared) this.completeCell();
  }

  // Count a destroyed block, its counters and its reward.
  collect(block, bonus = 0) {
    const reward = block.reward + bonus;
    this.effects.burst(block, reward);
    this.onSound(block.value === 1 ? 'one' : 'zero');
    this.state.bitsLeft--;
    this.state.cycles += reward;
    this.achievements.recordBits();
    this.achievements.recordCycles(reward);
    this.stateChanged = true;
    this.checkAchievements();
  }

  // A hit that did not break the bit.
  armorHit() {
    this.onSound('armor');
  }

  // A real Shield lost a Pin, or started falling.
  handlePin(shield, pin) {
    this.achievements.recordPin();
    this.effects.fallPin(pin.x, pin.y);
    this.onSound('pin');
    this.stateChanged = true;
    this.checkAchievements();
  }

  handleDrop(shield) {
    this.achievements.recordPlate();
    this.effects.fallPlate(this.grid.shieldRect(shield));
    this.onSound('plate');
    this.stateChanged = true;
    this.checkAchievements();
  }

  hitShield(shield, x, y) {
    const result = this.grid.hitShield(shield, x, y);
    if (!result) return false;
    if (result.kind === 'pin') this.handlePin(result.shield, result.pin);
    else this.handleDrop(result.shield);
    return true;
  }

  checkAchievements({ silent = false } = {}) {
    if (this.loading) return [];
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
    }
    return unlocked;
  }

  setUpgradeLevels(levels) {
    this.upgradeLevels = UPGRADES.map((upgrade) => levels?.[upgrade.id] ?? 0);
    if (!this.loading) this.checkAchievements();
  }

  getAchievementItems() {
    return this.achievements.getItems();
  }

  // The map freezes the simulation, but the scene stays visible behind it.
  pause() {
    this.paused = true;
  }

  resume() {
    this.paused = false;
    this.lastTime = null; // Do not simulate the time spent in the map.
  }

  // Plain data for the map. The UI never receives Grid or BitBlock objects.
  getMemoryMapData() {
    return {
      sector: this.state.sector,
      currentIndex: this.state.sector - 1,
      finished: this.state.finished,
      currentBits: this.grid.blocks.map((block) => (block.alive ? block.value : -1)),
    };
  }

  getState() {
    const sectorIndex = this.state.sector - 1;
    const bank = Math.floor(sectorIndex / 1024);
    const chip = Math.floor((sectorIndex % 1024) / 16);
    const cell = sectorIndex % 16;
    const cellDestroyed = this.pendingAdvance ? BITS_PER_SECTOR : BITS_PER_SECTOR - this.grid.remaining;
    const cellPercent = (cellDestroyed / BITS_PER_SECTOR) * 100;
    const ramKb = (TOTAL_BITS - this.state.bitsLeft) / 8192;
    return {
      ...this.state,
      cellProgress: `${cellDestroyed} / ${BITS_PER_SECTOR}`,
      cellPercent,
      locationPath: `B${pad2(bank)} › C${pad2(chip)} › CELL ${pad2(cell)}`,
      locationIndex: `Cell ${formatNumber.format(sectorIndex + 1)} / ${formatNumber.format(TOTAL_SECTORS)}`,
      ramCleared: `${ramKb.toFixed(1)} / 640 KB`,
    };
  }

  getSaveData() {
    return {
      sector: this.state.sector,
      cycles: this.state.cycles,
      ...this.grid.serialize(),
      achievements: this.achievements.serialize(),
    };
  }

  load({ sector, cycles, bits, health, maxHealth, shields, achievements }) {
    this.loading = true;
    this.needsLegacyReconcile = !achievements;
    this.grid.restore(bits, health, maxHealth, shields);
    this.state.sector = sector;
    this.state.cycles = cycles;
    // Bits left comes from the sector and the grid, so they always agree.
    const destroyed = BITS_PER_SECTOR - this.grid.remaining;
    this.state.bitsLeft = TOTAL_BITS - (sector - 1) * BITS_PER_SECTOR - destroyed;
    this.state.finished = this.state.bitsLeft === 0;
    this.achievements.load(achievements);
    this.stateChanged = true;
  }

  // Called after the shop restores its levels. Old saves get counters rebuilt
  // here and unlock their achievements without toasts or callbacks.
  reconcileAchievements(levels, spent = 0) {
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
  spend(amount) {
    if (this.state.cycles < amount) return false;
    this.state.cycles -= amount;
    this.stateChanged = true;
    return true;
  }

  addPulse(type) {
    const pulse = new Pulse(type);
    pulse.setSpeed(this.pulseSpeed);
    pulse.damage = this.pulseDamage;
    this.pulses.push(pulse);
  }

  setPulseSpeed(speed) {
    this.pulseSpeed = speed;
    this.pulses.forEach((pulse) => pulse.setSpeed(speed));
  }

  setPulseDamage(damage) {
    this.pulseDamage = damage;
    this.pulses.forEach((pulse) => {
      pulse.damage = damage;
    });
  }

  completeCell() {
    if (this.pendingAdvance || this.state.finished) return;
    this.pendingAdvance = true;
    this.stateChanged = true;
  }

  advanceSector() {
    if (!this.pendingAdvance || this.state.finished) return;
    this.pendingAdvance = false;
    this.onSound('sector');
    // Record and check the cleared Cell before the next Cell becomes active.
    this.achievements.recordSector();
    if (this.state.sector >= TOTAL_SECTORS) this.state.finished = true;
    this.checkAchievements();
    if (!this.state.finished) {
      this.state.sector++;
      this.grid.generate(this.state.sector);
      this.pulses.forEach((pulse) => pulse.reset());
    }
    this.stateChanged = true;
  }

  // Manual damage from a click or tap.
  clickAt(x, y) {
    if (this.state.finished || this.pendingAdvance) return;
    const shield = this.grid.shieldAt(x, y);
    if (shield) {
      this.hitShield(shield, x, y);
      return;
    }
    for (const block of this.grid.blocksInArea(x, y, CLICK_PATTERNS[this.clickSize])) {
      if (this.grid.hit(block, CLICK_DAMAGE)) this.collect(block, this.clickBonus);
      else this.armorHit(block);
    }
    if (this.grid.cleared) this.completeCell();
  }

  bindInput() {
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
  toCanvasPoint(event) {
    const bounds = this.canvas.getBoundingClientRect();
    // clientLeft/clientTop and clientWidth/clientHeight skip the CSS border.
    return {
      x: ((event.clientX - bounds.left - this.canvas.clientLeft) / this.canvas.clientWidth) * CANVAS.width,
      y: ((event.clientY - bounds.top - this.canvas.clientTop) / this.canvas.clientHeight) * CANVAS.height,
    };
  }

  // The canvas holds a whole number of screen pixels per art pixel, so every
  // art pixel has the same size. CSS then fits it to the window.
  resize() {
    const shown = (this.canvas.clientWidth || CANVAS.width) * (window.devicePixelRatio || 1);
    const zoom = Math.max(1, Math.ceil(shown / (CANVAS.width / PIXEL)));
    const scale = zoom / PIXEL;
    this.canvas.width = CANVAS.width * scale;
    this.canvas.height = CANVAS.height * scale;
    this.ctx.setTransform(scale, 0, 0, scale, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    this.grid.setScale(scale);
  }

  draw() {
    const { ctx } = this;
    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    ctx.fillStyle = COLORS.backgroundDot;
    for (let y = 400; y < CANVAS.height; y += 40) {
      for (let x = 20; x < CANVAS.width; x += 40) ctx.fillRect(x, y, PIXEL, PIXEL);
    }

    const highlighted =
      this.pointer && !this.state.finished
        ? this.grid.blocksInArea(this.pointer.x, this.pointer.y, CLICK_PATTERNS[this.clickSize])
        : [];
    this.grid.draw(ctx, highlighted);

    if (this.state.finished) {
      ctx.fillStyle = COLORS.oneBlock;
      ctx.font = '64px VT323, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ALL 640K CLEARED', CANVAS.width / 2, CANVAS.height / 2);
      return;
    }

    this.effects.draw(ctx);
    for (const pulse of this.pulses) pulse.draw(ctx);
  }
}
