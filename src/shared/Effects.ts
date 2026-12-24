import { COLORS, PIXEL } from './config.js';
import { EFFECTS, SHIELD, CHIP_TOAST } from '../modes/classic/config.js';
import { snap, drawGlyphs } from './PixelArt.js';
import type { BitBlock } from '../modes/classic/BitBlock.js';
import type { BitValue, Rect } from '../modes/classic/types.js';

// Every pool item has a `life` in seconds. At 0 or less it is free to reuse.
interface Particle {
  life: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: BitValue;
}

interface FloatingNumber {
  life: number;
  x: number;
  y: number;
  text: string;
}

interface FallingPin {
  life: number;
  maxLife: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  spin: number;
}

interface FallingPlate extends FallingPin {
  width: number;
  height: number;
}

interface Confetti {
  life: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
}

interface Flash {
  life: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

// Particles, floating numbers and falling Shield pieces. Objects are created
// once and reused, so nothing new is allocated while the game runs.
export class Effects {
  particles: Particle[] = Array.from({ length: EFFECTS.maxParticles }, (): Particle => ({ life: 0, x: 0, y: 0, vx: 0, vy: 0, value: 0 }));
  numbers: FloatingNumber[] = Array.from({ length: EFFECTS.maxNumbers }, (): FloatingNumber => ({ life: 0, x: 0, y: 0, text: '' }));
  pins: FallingPin[] = Array.from({ length: SHIELD.maxFallingPins }, (): FallingPin => ({
    life: 0, maxLife: 1, x: 0, y: 0, vx: 0, vy: 0, rotation: 0, spin: 0,
  }));
  plates: FallingPlate[] = Array.from({ length: SHIELD.maxFallingPlates }, (): FallingPlate => ({
    life: 0, maxLife: 1, x: 0, y: 0, width: 0, height: 0, vx: 0, vy: 0, rotation: 0, spin: 0,
  }));
  confetti: Confetti[] = Array.from({ length: CHIP_TOAST.maxConfetti }, (): Confetti => ({
    life: 0, x: 0, y: 0, vx: 0, vy: 0, color: 0,
  }));
  flashes: Flash[] = Array.from({ length: EFFECTS.maxFlashes }, (): Flash => ({
    life: 0, x: 0, y: 0, width: 0, height: 0,
  }));
  nextParticle = 0;
  nextNumber = 0;
  nextPin = 0;
  nextPlate = 0;
  nextConfetti = 0;
  nextFlash = 0;

  // Turns every pool item off. Used when a run restarts.
  clear(): void {
    for (const particle of this.particles) particle.life = 0;
    for (const number of this.numbers) number.life = 0;
    for (const pin of this.pins) pin.life = 0;
    for (const plate of this.plates) plate.life = 0;
    for (const piece of this.confetti) piece.life = 0;
    for (const flash of this.flashes) flash.life = 0;
  }

  // One fan of thick square pixels from the toast bottom and right edges.
  burstConfetti(
    x: number,
    y: number,
    width = CHIP_TOAST.toastWidthPx,
    height = CHIP_TOAST.toastHeightPx,
  ): void {
    const colors = CHIP_TOAST.confettiColors.length;
    const spread = CHIP_TOAST.confettiAngleMax - CHIP_TOAST.confettiAngleMin;
    for (let i = 0; i < CHIP_TOAST.confettiPerBurst; i++) {
      const piece = this.confetti[this.nextConfetti];
      const color = this.nextConfetti % colors;
      this.nextConfetti = (this.nextConfetti + 1) % this.confetti.length;
      const angle = CHIP_TOAST.confettiAngleMin + Math.random() * spread;
      const speed = CHIP_TOAST.confettiSpeedMin
        + Math.random() * (CHIP_TOAST.confettiSpeedMax - CHIP_TOAST.confettiSpeedMin);
      piece.life = CHIP_TOAST.confettiLife;
      if (i % 2 === 0) {
        piece.x = x - Math.random() * width;
        piece.y = y + Math.random() * 8;
      } else {
        piece.x = x + Math.random() * 8;
        piece.y = y - Math.random() * height;
      }
      piece.vx = Math.cos(angle) * speed;
      piece.vy = Math.sin(angle) * speed;
      piece.color = color;
    }
  }

  // Called when a block is destroyed. When a pool is full, the oldest is reused.
  burst(block: BitBlock, reward: number): void {
    this.burstRect(block.x, block.y, block.width, block.height, block.value, reward);
  }

  // A burst centered on any rectangular board tile.
  burstRect(x: number, y: number, width: number, height: number, value: BitValue, reward: number): void {
    const centerX = x + width / 2;
    const centerY = y + height / 2;

    for (let i = 0; i < EFFECTS.particlesPerBlock; i++) {
      const particle = this.particles[this.nextParticle];
      this.nextParticle = (this.nextParticle + 1) % this.particles.length;
      const angle = Math.random() * Math.PI * 2;
      const speed = EFFECTS.particleSpeed * (0.4 + Math.random() * 0.6);
      particle.life = EFFECTS.particleLife;
      particle.x = centerX;
      particle.y = centerY;
      particle.vx = Math.cos(angle) * speed;
      particle.vy = Math.sin(angle) * speed;
      particle.value = value;
    }

    this.popup(x, y, width, height, reward);
  }

  // Floating Cycles text only, used when a unit quarter is emptied.
  popup(x: number, y: number, width: number, height: number, reward: number): void {
    const number = this.numbers[this.nextNumber];
    this.nextNumber = (this.nextNumber + 1) % this.numbers.length;
    number.life = EFFECTS.numberLife;
    number.x = x + width / 2;
    number.y = y + height / 2;
    number.text = `+${reward}`;
  }

  // Short pixel flash over a unit tile when a quarter is emptied.
  flash(x: number, y: number, width: number, height: number): void {
    const flash = this.flashes[this.nextFlash];
    this.nextFlash = (this.nextFlash + 1) % this.flashes.length;
    flash.life = EFFECTS.flashLife;
    flash.x = x;
    flash.y = y;
    flash.width = width;
    flash.height = height;
  }

  fallPin(x: number, y: number): void {
    const pin = this.pins[this.nextPin];
    this.nextPin = (this.nextPin + 1) % this.pins.length;
    pin.life = SHIELD.pinFadeSeconds;
    pin.maxLife = SHIELD.pinFadeSeconds;
    pin.x = x;
    pin.y = y;
    pin.vx = (Math.random() - 0.5) * 50;
    pin.vy = -20;
    pin.rotation = 0;
    pin.spin = (Math.random() - 0.5) * 8;
  }

  fallPlate(rect: Rect): void {
    const plate = this.plates[this.nextPlate];
    this.nextPlate = (this.nextPlate + 1) % this.plates.length;
    plate.life = SHIELD.plateFadeSeconds;
    plate.maxLife = SHIELD.plateFadeSeconds;
    plate.x = rect.x;
    plate.y = rect.y;
    plate.width = rect.width;
    plate.height = rect.height;
    plate.vx = (Math.random() - 0.5) * 20;
    plate.vy = 0;
    plate.rotation = 0;
    plate.spin = (Math.random() - 0.5) * 0.7;
  }

  update(deltaTime: number): void {
    for (const particle of this.particles) {
      if (particle.life <= 0) continue;
      particle.life -= deltaTime;
      particle.vy += EFFECTS.gravity * deltaTime;
      particle.x += particle.vx * deltaTime;
      particle.y += particle.vy * deltaTime;
    }
    for (const number of this.numbers) {
      if (number.life <= 0) continue;
      number.life -= deltaTime;
      number.y -= EFFECTS.numberRise * deltaTime;
    }
    for (const pin of this.pins) {
      if (pin.life <= 0) continue;
      pin.life -= deltaTime;
      pin.vy += SHIELD.fallGravity * deltaTime;
      pin.x += pin.vx * deltaTime;
      pin.y += pin.vy * deltaTime;
      pin.rotation += pin.spin * deltaTime;
    }
    for (const plate of this.plates) {
      if (plate.life <= 0) continue;
      plate.life -= deltaTime;
      plate.vy += SHIELD.fallGravity * deltaTime;
      plate.x += plate.vx * deltaTime;
      plate.y += plate.vy * deltaTime;
      plate.rotation += plate.spin * deltaTime;
    }
    for (const piece of this.confetti) {
      if (piece.life <= 0) continue;
      piece.life -= deltaTime;
      piece.vy += CHIP_TOAST.confettiGravity * deltaTime;
      piece.x += piece.vx * deltaTime;
      piece.y += piece.vy * deltaTime;
    }
    for (const flash of this.flashes) {
      if (flash.life <= 0) continue;
      flash.life -= deltaTime;
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    this.drawFlashes(ctx);
    this.drawPlates(ctx);
    this.drawPins(ctx);
    this.drawConfetti(ctx);
    this.drawParticles(ctx, 0, COLORS.zeroText);
    this.drawParticles(ctx, 1, COLORS.oneBlock);

    ctx.fillStyle = COLORS.number;
    for (const number of this.numbers) {
      if (number.life <= 0) continue;
      ctx.globalAlpha = number.life / EFFECTS.numberLife;
      drawGlyphs(ctx, number.text, number.x, number.y);
    }
    ctx.globalAlpha = 1;
  }

  drawFlashes(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = COLORS.oneLight;
    for (const flash of this.flashes) {
      if (flash.life <= 0) continue;
      ctx.globalAlpha = (flash.life / EFFECTS.flashLife) * 0.4;
      ctx.fillRect(snap(flash.x), snap(flash.y), flash.width, flash.height);
    }
    ctx.globalAlpha = 1;
  }

  drawPlates(ctx: CanvasRenderingContext2D): void {
    for (const plate of this.plates) {
      if (plate.life <= 0) continue;
      const alpha = Math.max(0, plate.life / plate.maxLife);
      ctx.save();
      ctx.translate(snap(plate.x + plate.width / 2), snap(plate.y + plate.height / 2));
      ctx.rotate(plate.rotation);
      ctx.globalAlpha = alpha * (SHIELD.plateAlpha + 0.25);
      ctx.fillStyle = COLORS.shieldPlate;
      ctx.fillRect(-plate.width / 2, -plate.height / 2, plate.width, plate.height);
      ctx.fillStyle = COLORS.shieldPlateShade;
      ctx.fillRect(-plate.width / 2, plate.height / 2 - PIXEL, plate.width, PIXEL);
      ctx.restore();
    }
  }

  drawPins(ctx: CanvasRenderingContext2D): void {
    for (const pin of this.pins) {
      if (pin.life <= 0) continue;
      const alpha = Math.max(0, pin.life / pin.maxLife);
      const size = SHIELD.pinSize;
      ctx.save();
      ctx.translate(snap(pin.x), snap(pin.y));
      ctx.rotate(pin.rotation);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = COLORS.shieldPin;
      ctx.fillRect(-size / 2, -size / 2, size, size);
      ctx.fillStyle = COLORS.shieldPinShade;
      ctx.fillRect(-size / 2, size / 2 - PIXEL, size, PIXEL);
      ctx.restore();
    }
  }

  // One color at a time, hard pixel squares with no blur or rotation.
  drawConfetti(ctx: CanvasRenderingContext2D): void {
    const size = CHIP_TOAST.confettiSize;
    const colors = CHIP_TOAST.confettiColors;
    for (let color = 0; color < colors.length; color++) {
      ctx.fillStyle = colors[color];
      for (const piece of this.confetti) {
        if (piece.life <= 0 || piece.color !== color) continue;
        ctx.fillRect(snap(piece.x), snap(piece.y), size, size);
      }
    }
  }

  // One color at a time. Particles shrink as they get old.
  drawParticles(ctx: CanvasRenderingContext2D, value: BitValue, color: string): void {
    ctx.fillStyle = color;
    for (const particle of this.particles) {
      if (particle.life <= 0 || particle.value !== value) continue;
      // Big first, then one art pixel.
      const size = particle.life > EFFECTS.particleLife / 2 ? EFFECTS.particleSize : PIXEL;
      ctx.fillRect(snap(particle.x - size / 2), snap(particle.y - size / 2), size, size);
    }
  }
}
