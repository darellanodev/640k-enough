import { BALL, CANVAS, COLORS } from './config.js';

// A ball that bounces on walls and blocks by itself.
export class Ball {
  constructor() {
    this.radius = BALL.radius;
    this.speed = BALL.speed;
    this.damage = BALL.damage;
    this.reset();
  }

  // Start near the bottom, moving up at a random angle.
  reset() {
    this.x = CANVAS.width * (0.25 + Math.random() * 0.5);
    this.y = CANVAS.height - 60;
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * (Math.PI / 2);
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

  // onBlockDestroyed(block) is called for every block this ball destroys.
  update(deltaTime, grid, onBlockDestroyed) {
    // Move in small steps so a fast ball cannot jump over a block.
    const distance = this.speed * deltaTime;
    const steps = Math.max(1, Math.ceil(distance / (this.radius / 2)));
    const stepTime = deltaTime / steps;

    for (let i = 0; i < steps; i++) {
      // One axis at a time tells us which side was hit.
      this.moveAxis('x', 'vx', stepTime, grid, onBlockDestroyed);
      this.moveAxis('y', 'vy', stepTime, grid, onBlockDestroyed);
    }
  }

  moveAxis(position, velocity, time, grid, onBlockDestroyed) {
    const previous = this[position];
    this[position] += this[velocity] * time;

    const block = grid.findCollision(this.x, this.y, this.radius);
    if (block) {
      this[position] = previous;
      this[velocity] = -this[velocity];
      if (grid.hit(block, this.damage)) onBlockDestroyed(block);
      return;
    }

    const limit = position === 'x' ? CANVAS.width : CANVAS.height;
    if (this[position] < this.radius) {
      this[position] = this.radius;
      this[velocity] = Math.abs(this[velocity]);
      this.addJitter();
    } else if (this[position] > limit - this.radius) {
      this[position] = limit - this.radius;
      this[velocity] = -Math.abs(this[velocity]);
      this.addJitter();
    }
  }

  // Turn a little, keeping the same quadrant and the same speed.
  addJitter() {
    const signX = Math.sign(this.vx) || 1;
    const signY = Math.sign(this.vy) || 1;
    const min = Math.asin(BALL.minAxisRatio);
    const max = Math.PI / 2 - min;
    let angle = Math.atan2(Math.abs(this.vy), Math.abs(this.vx));
    angle += (Math.random() - 0.5) * 2 * BALL.wallJitter;
    angle = Math.max(min, Math.min(max, angle));
    this.vx = signX * Math.cos(angle) * this.speed;
    this.vy = signY * Math.sin(angle) * this.speed;
  }

  draw(ctx) {
    ctx.fillStyle = COLORS.ball;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}
