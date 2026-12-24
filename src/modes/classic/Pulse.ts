import { CANVAS, PULSE, SQUARE, TIER_ARCHITECTURES } from './config.js';
import { snap, createPulseSprite, createTierPulseSprite } from '../../shared/PixelArt.js';
import type { BitBlock } from './BitBlock.js';
import type { TierBlock } from './TierBlock.js';
import type { TierGrid } from './TierGrid.js';
import type { Grid } from './Grid.js';
import type { KnockedPin, Shield } from './Shield.js';
import type { PulseType } from './types.js';

// What a pulse reports while it moves. Game gives one set of handlers to all pulses.
export interface PulseEvents {
  destroyed(block: BitBlock): void;
  unitDestroyed?(unit: TierBlock, scale: PulseScale): void;
  // Returns true when the hit paid at least one unit quarter.
  unitDamaged?(unit: TierBlock, scale: PulseScale): boolean;
  armor(block?: BitBlock | TierBlock): void;
  wall(): void;
  blast(): void;
  shieldPin?(shield: Shield, pin: KnockedPin): void;
  shieldDrop?(shield: Shield): void;
}

export type PulseScale = 'bit' | 'cell' | 'chip' | 'bank';
type TierScale = Exclude<PulseScale, 'bit'>;

const sprites: Partial<Record<PulseType, HTMLCanvasElement>> = {}; // One per type, shared by all pulses
const tierSprites: Partial<Record<TierScale, HTMLCanvasElement>> = {};

// An electric pulse, drawn as a ball. It bounces on walls and blocks by itself.
export class Pulse {
  type: PulseType;
  temporary = false;
  scale: PulseScale;
  radius = PULSE.radius;
  speed = PULSE.speed;
  damage = PULSE.damage;
  // Strength left in the current leg. Extra power lets the pulse pierce bits
  // until it runs out; then it bounces and refills.
  remainingPower = PULSE.damage;
  // Bits a piercing pulse is crossing right now. Each one is hit once per pass.
  pierced: BitBlock[] = [];
  // The Shield this pulse just bounced from, so one arrival knocks one Pin.
  shieldIgnore: Shield | null = null;
  // Position and velocity are set by reset().
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  idleTime = 0; // Seconds since the last hit
  private bouncedThisStep = false; // A bounce already happened in this sub-step

  constructor(type: PulseType = 'normal', temporary = false, scale: PulseScale = 'bit') {
    this.type = type;
    this.temporary = temporary;
    this.scale = scale;
    if (scale !== 'bit') {
      const base = TIER_ARCHITECTURES[scale].pulse;
      this.radius = base.radius;
      this.speed = base.speed;
      this.damage = base.damage;
      this.remainingPower = base.damage;
    }
    this.reset();
  }

  // Start near the bottom, moving up at a random angle.
  reset(): void {
    this.x = CANVAS.width * (0.25 + Math.random() * 0.5);
    this.y = CANVAS.height - 60;
    const spread = PULSE.minStartAngle + Math.random() * (PULSE.maxStartAngle - PULSE.minStartAngle);
    const side = Math.random() < 0.5 ? -1 : 1;
    const angle = ((-90 + side * spread) * Math.PI) / 180;
    this.idleTime = 0; // Seconds since the last hit
    this.pierced.length = 0;
    this.shieldIgnore = null;
    this.remainingPower = this.damage;
    this.vx = Math.cos(angle) * this.speed;
    this.vy = Math.sin(angle) * this.speed;
  }

  // Change speed without changing direction.
  setSpeed(speed: number): void {
    const ratio = speed / this.speed;
    this.vx *= ratio;
    this.vy *= ratio;
    this.speed = speed;
  }

  // Update damage and refill the reserve. Used when the player buys damage.
  setDamage(damage: number): void {
    this.damage = damage;
    this.remainingPower = damage;
  }

  setRadius(radius: number): void {
    const maxRadius = this.scale === 'bit' ? PULSE.maxRadius : TIER_ARCHITECTURES[this.scale].pulse.maxRadius;
    this.radius = Math.min(maxRadius, Math.max(1, radius));
    this.keepInside();
  }

  // Refill the reserve to the full damage value.
  private replenish(): void {
    this.remainingPower = this.damage;
  }

  // Handlers report what happened: destroyed, armor, wall, blast, shieldPin and shieldDrop.
  update(deltaTime: number, grid: Grid | TierGrid, events: PulseEvents): void {
    this.idleTime += deltaTime;

    // Move in small steps so a fast pulse cannot jump over a block.
    // Never use fewer steps than the base radius would produce.
    const distance = this.speed * deltaTime;
    const baseRadius = this.scale === 'bit' ? PULSE.radius : TIER_ARCHITECTURES[this.scale].pulse.radius;
    const baseStep = Math.max(1, baseRadius / 2);
    const stepSize = Math.max(1, Math.min(this.radius / 2, baseStep));
    const steps = Math.max(1, Math.ceil(distance / stepSize));
    const stepTime = deltaTime / steps;

    for (let i = 0; i < steps; i++) {
      // One axis at a time tells us which side was hit.
      this.bouncedThisStep = false;
      this.moveAxis('x', 'vx', stepTime, grid, events);
      this.moveAxis('y', 'vy', stepTime, grid, events);
      if (this.scale === 'bit' && this.pierced.length > 0) this.forgetLeftBlocks(grid as Grid);
      if (this.shieldIgnore && !grid.findShieldCollision(this.x, this.y, this.radius)) {
        this.shieldIgnore = null;
      }
    }

    this.keepInside();
  }

  keepInside(): void {
    this.x = Math.min(CANVAS.width - this.radius, Math.max(this.radius, this.x));
    this.y = Math.min(CANVAS.height - this.radius, Math.max(this.radius, this.y));
  }

  moveAxis(position: 'x' | 'y', velocity: 'vx' | 'vy', time: number, grid: Grid | TierGrid, events: PulseEvents): void {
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
        this.replenish();
        events.shieldPin?.(result.shield, result.pin);
        return;
      }
      if (result?.kind === 'drop') events.shieldDrop?.(result.shield);
    }

    if (this.scale !== 'bit') {
      if (!this.bouncedThisStep) {
        const tierGrid = grid as TierGrid;
        let bounced = false;
        for (let guard = 0; guard < 128; guard++) {
          const unit = tierGrid.findCollision(this.x, this.y, this.radius);
          if (!unit) break;
          const keepsGoing = this.resolveUnitHit(unit, tierGrid, events);
          if (!keepsGoing) {
            bounced = true;
            break;
          }
        }
        if (bounced) {
          this[position] = previous;
          this[velocity] = -this[velocity];
          this.bouncedThisStep = true;
          return;
        }
      }
    } else if (this.type === 'piercing') {
      const bitGrid = grid as Grid;
      // Hit everything on the way and keep going. A bit that survives is
      // remembered, so it takes one hit per pass and not one per step.
      let block = bitGrid.findCollision(this.x, this.y, this.radius, this.pierced);
      while (block) {
        if (!this.breakBlock(block, bitGrid, events)) this.pierced.push(block);
        block = bitGrid.findCollision(this.x, this.y, this.radius, this.pierced);
      }
    } else if (!this.bouncedThisStep) {
      const bitGrid = grid as Grid;
      // Spend the reserve on bits in the way. Extra power keeps the pulse
      // moving; when the reserve runs out it bounces and refills.
      let bounced = false;
      for (let guard = 0; guard < 128; guard++) {
        const block = bitGrid.findCollision(this.x, this.y, this.radius);
        if (!block) break;
        const keepsGoing = this.resolveBlockHit(block, bitGrid, events);
        // A blast only goes off when a bit breaks, so protected bits slow it down.
        if (this.type === 'explosive' && !block.alive) this.blast(block, bitGrid, events);
        if (!keepsGoing) {
          bounced = true;
          break;
        }
      }
      if (bounced) {
        this[position] = previous;
        this[velocity] = -this[velocity];
        this.bouncedThisStep = true;
        return;
      }
    }

    const limit = position === 'x' ? CANVAS.width : CANVAS.height;
    // Mirror the part that went past the wall, like a real reflection.
    if (this[position] < this.radius) {
      this[position] = 2 * this.radius - this[position];
      this[velocity] = Math.abs(this[velocity]);
      this.replenish();
      this.unstick();
      events.wall();
    } else if (this[position] > limit - this.radius) {
      this[position] = 2 * (limit - this.radius) - this[position];
      this[velocity] = -Math.abs(this[velocity]);
      this.replenish();
      this.unstick();
      events.wall();
    }
  }

  // Spend reserve on one bit. Returns true while the pulse keeps moving,
  // false when it should bounce (reserve ran out).
  resolveBlockHit(block: BitBlock, grid: Grid, events: PulseEvents): boolean {
    this.idleTime = 0;
    const amount = Math.min(this.remainingPower, block.health);
    const destroyed = grid.hit(block, amount);
    this.remainingPower -= amount;
    if (destroyed) events.destroyed(block);
    else events.armor(block);
    if (destroyed && this.remainingPower > 0) return true;
    this.replenish();
    return false;
  }

  // Spend reserve on one unit. Leftover power carries past a destroyed unit.
  resolveUnitHit(unit: TierBlock, grid: TierGrid, events: PulseEvents): boolean {
    this.idleTime = 0;
    const amount = Math.min(this.remainingPower, unit.health);
    const destroyed = grid.hitUnit(unit, amount);
    this.remainingPower -= amount;
    if (destroyed) {
      events.unitDestroyed?.(unit, this.scale);
    } else {
      const segmentPaid = events.unitDamaged?.(unit, this.scale) ?? false;
      if (!segmentPaid) events.armor(unit);
    }
    if (destroyed && this.remainingPower > 0) return true;
    this.replenish();
    return false;
  }

  // Returns true if the block was destroyed.
  breakBlock(block: BitBlock, grid: Grid, events: PulseEvents): boolean {
    this.idleTime = 0;
    if (!grid.hit(block, this.damage)) {
      events.armor(block);
      return false;
    }
    events.destroyed(block);
    return true;
  }

  // Forget the bits this piercing pulse has left, so the next pass hits them again.
  forgetLeftBlocks(grid: Grid): void {
    for (let i = this.pierced.length - 1; i >= 0; i--) {
      const block = this.pierced[i];
      if (block.alive && grid.touches(block, this.x, this.y, this.radius)) continue;
      this.pierced[i] = this.pierced[this.pierced.length - 1];
      this.pierced.pop();
    }
  }

  // Also damage the blocks around the one that was hit.
  blast(center: BitBlock, grid: Grid, events: PulseEvents): void {
    const x = center.x + center.width / 2;
    const y = center.y + center.height / 2;
    for (const block of grid.blocksInArea(x, y, SQUARE)) this.breakBlock(block, grid, events);
    events.blast();
  }

  // Only acts when the pulse has not broken anything for a long time.
  unstick(): void {
    if (this.idleTime < PULSE.stuckSeconds) return;
    this.idleTime = 0;

    // Turn a little, keeping the same quadrant and the same speed.
    let angle = Math.atan2(Math.abs(this.vy), Math.abs(this.vx));
    angle += angle > Math.PI / 4 ? -PULSE.stuckTurn : PULSE.stuckTurn;
    this.vx = (Math.sign(this.vx) || 1) * Math.cos(angle) * this.speed;
    this.vy = (Math.sign(this.vy) || 1) * Math.sin(angle) * this.speed;
  }

  draw(ctx: CanvasRenderingContext2D): void {
    let sprite: HTMLCanvasElement;
    if (this.scale === 'bit') {
      sprite = (sprites[this.type] ??= createPulseSprite(this.type));
    } else {
      sprite = (tierSprites[this.scale] ??= createTierPulseSprite(this.scale));
    }
    const size = this.radius * 2;
    ctx.drawImage(sprite, snap(this.x - this.radius), snap(this.y - this.radius), size, size);
  }
}
