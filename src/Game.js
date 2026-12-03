import { Grid } from './Grid.js';
import { Pulse } from './Pulse.js';
import { Effects } from './Effects.js';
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
} from './config.js';

// Main loop, game state and sector progression.
// This class draws on the canvas but never touches the HTML interface.
export class Game {
  // onStateChange(state) is called when the numbers on the HUD change.
  // onSound(name) is called when something should be heard.
  constructor(canvas, onStateChange, onSound) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onStateChange = onStateChange;
    this.onSound = onSound;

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

    // What the pulses report. Created once, not on every frame.
    this.pulseEvents = {
      destroyed: (block) => this.collect(block),
      armor: () => this.onSound('armor'),
      wall: () => this.onSound('wall'),
      blast: () => this.onSound('blast'),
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

    this.update(Math.min(elapsed, MAX_DELTA_TIME));
    this.draw();

    if (this.stateChanged) {
      this.onStateChange(this.state);
      this.stateChanged = false;
    }
    requestAnimationFrame(this.loop);
  }

  update(deltaTime) {
    this.effects.update(deltaTime);
    if (this.state.finished) return;

    for (const pulse of this.pulses) {
      pulse.update(deltaTime, this.grid, this.pulseEvents);
    }
    if (this.grid.cleared) this.advanceSector();
  }

  // Count a destroyed block and pay its reward.
  collect(block, bonus = 0) {
    const reward = block.reward + bonus;
    this.effects.burst(block, reward);
    this.onSound(block.value === 1 ? 'one' : 'zero');
    this.state.bitsLeft--;
    this.state.cycles += reward;
    this.stateChanged = true;
  }

  getSaveData() {
    return { sector: this.state.sector, cycles: this.state.cycles, ...this.grid.serialize() };
  }

  load({ sector, cycles, bits, health, maxHealth }) {
    this.grid.restore(bits, health, maxHealth);
    this.state.sector = sector;
    this.state.cycles = cycles;
    // Bits left comes from the sector and the grid, so they always agree.
    const destroyed = BITS_PER_SECTOR - this.grid.remaining;
    this.state.bitsLeft = TOTAL_BITS - (sector - 1) * BITS_PER_SECTOR - destroyed;
    this.state.finished = this.state.bitsLeft === 0;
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

  advanceSector() {
    this.onSound('sector');
    if (this.state.sector >= TOTAL_SECTORS) {
      this.state.finished = true;
    } else {
      this.state.sector++;
      this.grid.generate(this.state.sector);
      this.pulses.forEach((pulse) => pulse.reset());
    }
    this.stateChanged = true;
  }

  // Manual damage from a click or tap.
  clickAt(x, y) {
    if (this.state.finished) return;
    for (const block of this.grid.blocksInArea(x, y, CLICK_PATTERNS[this.clickSize])) {
      if (this.grid.hit(block, CLICK_DAMAGE)) this.collect(block, this.clickBonus);
      else this.onSound('armor');
    }
    if (this.grid.cleared) this.advanceSector();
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
