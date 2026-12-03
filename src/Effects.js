import { EFFECTS, COLORS, PIXEL } from './config.js';
import { snap, drawGlyphs } from './PixelArt.js';

// Particles and floating numbers. Objects are created once and reused,
// so nothing new is allocated while the game runs.
export class Effects {
  constructor() {
    this.particles = Array.from({ length: EFFECTS.maxParticles }, () => ({ life: 0, x: 0, y: 0, vx: 0, vy: 0, value: 0 }));
    this.numbers = Array.from({ length: EFFECTS.maxNumbers }, () => ({ life: 0, x: 0, y: 0, text: '' }));
    this.nextParticle = 0;
    this.nextNumber = 0;
  }

  // Called when a block is destroyed. When a pool is full, the oldest is reused.
  burst(block, reward) {
    const x = block.x + block.width / 2;
    const y = block.y + block.height / 2;

    for (let i = 0; i < EFFECTS.particlesPerBlock; i++) {
      const particle = this.particles[this.nextParticle];
      this.nextParticle = (this.nextParticle + 1) % this.particles.length;
      const angle = Math.random() * Math.PI * 2;
      const speed = EFFECTS.particleSpeed * (0.4 + Math.random() * 0.6);
      particle.life = EFFECTS.particleLife;
      particle.x = x;
      particle.y = y;
      particle.vx = Math.cos(angle) * speed;
      particle.vy = Math.sin(angle) * speed;
      particle.value = block.value;
    }

    const number = this.numbers[this.nextNumber];
    this.nextNumber = (this.nextNumber + 1) % this.numbers.length;
    number.life = EFFECTS.numberLife;
    number.x = x;
    number.y = y;
    number.text = `+${reward}`;
  }

  update(deltaTime) {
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
  }

  draw(ctx) {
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

  // One color at a time. Particles shrink as they get old.
  drawParticles(ctx, value, color) {
    ctx.fillStyle = color;
    for (const particle of this.particles) {
      if (particle.life <= 0 || particle.value !== value) continue;
      // Big first, then one art pixel.
      const size = particle.life > EFFECTS.particleLife / 2 ? EFFECTS.particleSize : PIXEL;
      ctx.fillRect(snap(particle.x - size / 2), snap(particle.y - size / 2), size, size);
    }
  }
}
