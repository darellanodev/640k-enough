import { PULSE, CANVAS } from './config.js';
import { snap, createPulseSprite } from './PixelArt.js';

let sprite = null; // Shared by all pulses

// An electric pulse, drawn as a ball. It bounces on walls and blocks by itself.
export class Pulse {
  constructor() {
    this.radius = PULSE.radius;
    this.speed = PULSE.speed;
    this.damage = PULSE.damage;
    this.reset();
  }

  // Start near the bottom, moving up at a random angle.
  reset() {
    this.x = CANVAS.width * (0.25 + Math.random() * 0.5);
    this.y = CANVAS.height - 60;
    const spread = PULSE.minStartAngle + Math.random() * (PULSE.maxStartAngle - PULSE.minStartAngle);
    const side = Math.random() < 0.5 ? -1 : 1;
    const angle = ((-90 + side * spread) * Math.PI) / 180;
    this.idleTime = 0; // Seconds since the last destroyed bit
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

  // onBlockDestroyed(block) is called for every block this pulse destroys.
  // onWallBounce() is called every time it hits a wall.
  update(deltaTime, grid, onBlockDestroyed, onWallBounce) {
    this.idleTime += deltaTime;

    // Move in small steps so a fast pulse cannot jump over a block.
    const distance = this.speed * deltaTime;
    const steps = Math.max(1, Math.ceil(distance / (this.radius / 2)));
    const stepTime = deltaTime / steps;

    for (let i = 0; i < steps; i++) {
      // One axis at a time tells us which side was hit.
      this.moveAxis('x', 'vx', stepTime, grid, onBlockDestroyed, onWallBounce);
      this.moveAxis('y', 'vy', stepTime, grid, onBlockDestroyed, onWallBounce);
    }
  }

  moveAxis(position, velocity, time, grid, onBlockDestroyed, onWallBounce) {
    const previous = this[position];
    this[position] += this[velocity] * time;

    const block = grid.findCollision(this.x, this.y, this.radius);
    if (block) {
      this[position] = previous;
      this[velocity] = -this[velocity];
      if (grid.hit(block, this.damage)) {
        this.idleTime = 0;
        onBlockDestroyed(block);
      }
      return;
    }

    const limit = position === 'x' ? CANVAS.width : CANVAS.height;
    // Mirror the part that went past the wall, like a real reflection.
    if (this[position] < this.radius) {
      this[position] = 2 * this.radius - this[position];
      this[velocity] = Math.abs(this[velocity]);
      this.unstick();
      onWallBounce?.();
    } else if (this[position] > limit - this.radius) {
      this[position] = 2 * (limit - this.radius) - this[position];
      this[velocity] = -Math.abs(this[velocity]);
      this.unstick();
      onWallBounce?.();
    }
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
    sprite ??= createPulseSprite();
    const size = this.radius * 2;
    ctx.drawImage(sprite, snap(this.x - this.radius), snap(this.y - this.radius), size, size);
  }
}
