import { PULSE, CANVAS, SQUARE } from './config.js';
import { snap, createPulseSprite } from './PixelArt.js';

const sprites = {}; // One per type, shared by all pulses

// An electric pulse, drawn as a ball. It bounces on walls and blocks by itself.
export class Pulse {
  // type: 'normal', 'explosive' or 'piercing'
  constructor(type = 'normal') {
    this.type = type;
    this.radius = PULSE.radius;
    this.speed = PULSE.speed;
    this.damage = PULSE.damage;
    // Bits a piercing pulse is crossing right now. Each one is hit once per pass.
    this.pierced = [];
    // The Shield this pulse just bounced from, so one arrival knocks one Pin.
    this.shieldIgnore = null;
    this.reset();
  }

  // Start near the bottom, moving up at a random angle.
  reset() {
    this.x = CANVAS.width * (0.25 + Math.random() * 0.5);
    this.y = CANVAS.height - 60;
    const spread = PULSE.minStartAngle + Math.random() * (PULSE.maxStartAngle - PULSE.minStartAngle);
    const side = Math.random() < 0.5 ? -1 : 1;
    const angle = ((-90 + side * spread) * Math.PI) / 180;
    this.idleTime = 0; // Seconds since the last hit
    this.pierced.length = 0;
    this.shieldIgnore = null;
    this.vx = Math.cos(angle) * this.speed;
    this.vy = Math.sin(angle) * this.speed;
  }

  // Change speed without changing direction.
  setSpeed(speed) {
    const ratio = speed / this.speed;
    this.vx *= ratio;
    this.vy *= ratio;
    this.speed = speed;
  }

  // Handlers report what happened: destroyed, armor, wall, blast, shieldPin and shieldDrop.
  update(deltaTime, grid, events) {
    this.idleTime += deltaTime;

    // Move in small steps so a fast pulse cannot jump over a block.
    const distance = this.speed * deltaTime;
    const steps = Math.max(1, Math.ceil(distance / (this.radius / 2)));
    const stepTime = deltaTime / steps;

    for (let i = 0; i < steps; i++) {
      // One axis at a time tells us which side was hit.
      this.moveAxis('x', 'vx', stepTime, grid, events);
      this.moveAxis('y', 'vy', stepTime, grid, events);
      if (this.pierced.length > 0) this.forgetLeftBlocks(grid);
      if (this.shieldIgnore && !grid.findShieldCollision(this.x, this.y, this.radius)) {
        this.shieldIgnore = null;
      }
    }
  }

  moveAxis(position, velocity, time, grid, events) {
    const previous = this[position];
    this[position] += this[velocity] * time;

    const touching = grid.findShieldCollision(this.x, this.y, this.radius);
    if (this.shieldIgnore && touching !== this.shieldIgnore) this.shieldIgnore = null;
    const shield = this.shieldIgnore ? null : touching;
    if (shield) {
      const result = grid.hitShield(shield, this.x, this.y);
      if (result?.kind === 'pin') {
        this.idleTime = 0;
        this[position] = previous;
        this[velocity] = -this[velocity];
        this.shieldIgnore = shield;
        events.shieldPin?.(result.shield, result.pin);
        return;
      }
      if (result?.kind === 'drop') events.shieldDrop?.(result.shield);
    }

    if (this.type === 'piercing') {
      // Hit everything on the way and keep going. A bit that survives is
      // remembered, so it takes one hit per pass and not one per step.
      let block = grid.findCollision(this.x, this.y, this.radius, this.pierced);
      while (block) {
        if (!this.breakBlock(block, grid, events)) this.pierced.push(block);
        block = grid.findCollision(this.x, this.y, this.radius, this.pierced);
      }
    } else {
      const block = grid.findCollision(this.x, this.y, this.radius);
      if (block) {
        this[position] = previous;
        this[velocity] = -this[velocity];
        // A blast only goes off when the first bit breaks, so protected bits slow it down.
        if (this.breakBlock(block, grid, events) && this.type === 'explosive') this.blast(block, grid, events);
        return;
      }
    }

    const limit = position === 'x' ? CANVAS.width : CANVAS.height;
    // Mirror the part that went past the wall, like a real reflection.
    if (this[position] < this.radius) {
      this[position] = 2 * this.radius - this[position];
      this[velocity] = Math.abs(this[velocity]);
      this.unstick();
      events.wall();
    } else if (this[position] > limit - this.radius) {
      this[position] = 2 * (limit - this.radius) - this[position];
      this[velocity] = -Math.abs(this[velocity]);
      this.unstick();
      events.wall();
    }
  }

  // Returns true if the block was destroyed.
  breakBlock(block, grid, events) {
    this.idleTime = 0;
    if (!grid.hit(block, this.damage)) {
      events.armor(block);
      return false;
    }
    events.destroyed(block);
    return true;
  }

  // Forget the bits this piercing pulse has left, so the next pass hits them again.
  forgetLeftBlocks(grid) {
    for (let i = this.pierced.length - 1; i >= 0; i--) {
      const block = this.pierced[i];
      if (block.alive && grid.touches(block, this.x, this.y, this.radius)) continue;
      this.pierced[i] = this.pierced[this.pierced.length - 1];
      this.pierced.pop();
    }
  }

  // Also damage the blocks around the one that was hit.
  blast(center, grid, events) {
    const x = center.x + center.width / 2;
    const y = center.y + center.height / 2;
    for (const block of grid.blocksInArea(x, y, SQUARE)) this.breakBlock(block, grid, events);
    events.blast();
  }

  // Only acts when the pulse has not broken anything for a long time.
  unstick() {
    if (this.idleTime < PULSE.stuckSeconds) return;
    this.idleTime = 0;

    // Turn a little, keeping the same quadrant and the same speed.
    let angle = Math.atan2(Math.abs(this.vy), Math.abs(this.vx));
    angle += angle > Math.PI / 4 ? -PULSE.stuckTurn : PULSE.stuckTurn;
    this.vx = (Math.sign(this.vx) || 1) * Math.cos(angle) * this.speed;
    this.vy = (Math.sign(this.vy) || 1) * Math.sin(angle) * this.speed;
  }

  draw(ctx) {
    const sprite = (sprites[this.type] ??= createPulseSprite(this.type));
    const size = this.radius * 2;
    ctx.drawImage(sprite, snap(this.x - this.radius), snap(this.y - this.radius), size, size);
  }
}
