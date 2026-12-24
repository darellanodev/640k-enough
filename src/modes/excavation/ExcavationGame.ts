import { CANVAS, COLORS, PIXEL } from '../../shared/config.js';
import { formatNumber, messages } from '../../shared/i18n.js';
import {
  countExcavated,
  createExcavationWorld,
  EXCAVATION_WORLD,
  excavationCycleReward,
  isExcavated,
  isInTwoCellContour,
  type ExcavationWorld,
} from './ExcavationWorld.js';
import {
  deserializeExcavatedMap,
  readExcavationSave,
  serializeExcavatedMap,
  writeExcavationSave,
  type ExcavationSaveData,
} from './ExcavationSave.js';

interface Pulse {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

interface Particle {
  life: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface ExcavationState {
  cpuCycles: number;
  excavatedCount: number;
}

const BASE_CELL_SIZE = 8;
const MIN_ZOOM = 0.12;
const MAX_ZOOM = 3;

export class ExcavationGame {
  private running = false;
  private frame = 0;
  private world: ExcavationWorld;
  private excavatedCount = 0;
  private cpuCycles = 0;
  private cameraX = EXCAVATION_WORLD.centerX;
  private cameraY = EXCAVATION_WORLD.centerY;
  private zoom = 1.2;
  private pulses: Pulse[];
  private particles: Particle[] = [];
  private hud: HTMLDivElement | null = null;
  private controls: HTMLDivElement | null = null;
  private pointerStart: { x: number; y: number } | null = null;
  private pointerWorld: { x: number; y: number } | null = null;
  private dragging = false;
  private lastPointer = { x: 0, y: 0 };
  private saveAccumulator = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    private onReturn: () => void,
    private onMiningSound: (name: 'mine' | 'break') => void = (): void => undefined,
    private onStateChange: (state: ExcavationState) => void = (): void => undefined,
  ) {
    const saved = readExcavationSave();
    this.world = saved?.map ? deserializeExcavatedMap(saved.map) : createExcavationWorld();
    this.excavatedCount = countExcavated(this.world);
    this.cpuCycles = saved?.cpuCycles ?? 0;
    const pulseCount = saved?.format === 3 ? saved.pulseCount : 1;
    this.pulses = [];
    this.setPulseCount(pulseCount);
  }

  isRunning(): boolean {
    return this.running;
  }

  getPulseCount(): number {
    return this.pulses.length;
  }

  getState(): ExcavationState {
    return { cpuCycles: this.cpuCycles, excavatedCount: this.excavatedCount };
  }

  getPulseSnapshot(): { x: number; y: number }[] {
    return this.pulses.map((pulse) => ({ x: pulse.x, y: pulse.y }));
  }

  addPulse(): void {
    this.pulses.push(this.createPulse(this.pulses.length));
    this.save();
  }

  setPulseCount(count: number): void {
    if (!Number.isInteger(count) || count < 1) return;
    while (this.pulses.length < count) this.pulses.push(this.createPulse(this.pulses.length));
    if (this.pulses.length > count) this.pulses.length = count;
  }

  private createPulse(index: number): Pulse {
    const location = this.findSpawnLocation(index);
    return {
      x: location.x + 0.5,
      y: location.y + 0.5,
      vx: index % 2 === 0 ? 3.2 : -3.2,
      vy: index % 3 === 0 ? 2.1 : -2.1,
      radius: 0.22,
    };
  }

  private findSpawnLocation(index: number): { x: number; y: number } {
    if (isExcavated(this.world, EXCAVATION_WORLD.centerX, EXCAVATION_WORLD.centerY)) {
      return { x: EXCAVATION_WORLD.centerX, y: EXCAVATION_WORLD.centerY };
    }
    for (let radius = 1; radius < Math.max(EXCAVATION_WORLD.width, EXCAVATION_WORLD.height); radius++) {
      for (let offset = -radius; offset <= radius; offset++) {
        const candidates = [
          { x: EXCAVATION_WORLD.centerX + offset, y: EXCAVATION_WORLD.centerY - radius },
          { x: EXCAVATION_WORLD.centerX + radius, y: EXCAVATION_WORLD.centerY + offset },
          { x: EXCAVATION_WORLD.centerX - offset, y: EXCAVATION_WORLD.centerY + radius },
          { x: EXCAVATION_WORLD.centerX - radius, y: EXCAVATION_WORLD.centerY - offset },
        ];
        for (const candidate of candidates) {
          if (isExcavated(this.world, candidate.x, candidate.y)) return candidate;
        }
      }
    }
    return { x: EXCAVATION_WORLD.centerX, y: EXCAVATION_WORLD.centerY };
  }

  start(): void {
    this.canvas.width = CANVAS.width;
    this.canvas.height = CANVAS.height;
    this.running = true;
    this.createInterface();
    this.bindInput();
    requestAnimationFrame(this.loop);
  }

  stop(): void {
    this.running = false;
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerCancel);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.removeInterface();
  }

  returnToMenu(): void {
    this.save();
    this.stop();
    this.onReturn();
  }

  private createInterface(): void {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    this.hud = document.createElement('div');
    this.hud.className = 'excavation-hud';
    parent.appendChild(this.hud);

    this.controls = document.createElement('div');
    this.controls.className = 'excavation-controls';
    const labels = messages().excavation;
    this.controls.appendChild(this.button(labels.zoomOut, () => this.zoomBy(-0.2)));
    this.controls.appendChild(this.button(labels.zoomIn, () => this.zoomBy(0.2)));
    this.controls.appendChild(this.button(labels.center, () => this.centerCamera()));
    this.controls.appendChild(this.button(labels.return, () => this.returnToMenu()));
    parent.appendChild(this.controls);
    this.updateHud();
    this.onStateChange(this.getState());
  }

  private button(text: string, action: () => void): HTMLButtonElement {
    const element = document.createElement('button');
    element.type = 'button';
    element.textContent = text;
    element.addEventListener('click', action);
    return element;
  }

  private removeInterface(): void {
    this.hud?.remove();
    this.controls?.remove();
    this.hud = null;
    this.controls = null;
  }

  private bindInput(): void {
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerCancel);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
  }

  private onPointerDown = (event: PointerEvent): void => {
    if (!event.isPrimary || event.button !== 0) return;
    const point = this.canvasPoint(event);
    this.pointerStart = point;
    this.pointerWorld = this.screenToWorld(point.x, point.y);
    this.lastPointer = point;
    this.dragging = false;
  };

  private onPointerMove = (event: PointerEvent): void => {
    if (!this.pointerStart || !event.isPrimary) return;
    const point = this.canvasPoint(event);
    const dx = point.x - this.pointerStart.x;
    const dy = point.y - this.pointerStart.y;
    if (Math.hypot(dx, dy) > 6) {
      this.dragging = true;
      const scale = BASE_CELL_SIZE * this.zoom;
      this.cameraX -= (point.x - this.lastPointer.x) / scale;
      this.cameraY -= (point.y - this.lastPointer.y) / scale;
    }
    this.lastPointer = point;
  };

  private onPointerUp = (event: PointerEvent): void => {
    if (!this.pointerStart) return;
    if (!this.dragging && this.pointerWorld) this.mineWorldCell(this.pointerWorld.x, this.pointerWorld.y);
    this.pointerStart = null;
    this.pointerWorld = null;
    this.dragging = false;
  };

  private onPointerCancel = (): void => {
    this.pointerStart = null;
    this.pointerWorld = null;
    this.dragging = false;
  };

  private onWheel = (event: WheelEvent): void => {
    event.preventDefault();
    const point = this.canvasPoint(event);
    const before = this.screenToWorld(point.x, point.y);
    this.zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, this.zoom * (event.deltaY > 0 ? 0.9 : 1.1)));
    const after = this.screenToWorld(point.x, point.y);
    this.cameraX += before.x - after.x;
    this.cameraY += before.y - after.y;
  };

  private canvasPoint(event: MouseEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (CANVAS.width / rect.width),
      y: (event.clientY - rect.top) * (CANVAS.height / rect.height),
    };
  }

  private screenToWorld(screenX: number, screenY: number): { x: number; y: number } {
    const scale = BASE_CELL_SIZE * this.zoom;
    return {
      x: this.cameraX + (screenX - CANVAS.width / 2) / scale,
      y: this.cameraY + (screenY - CANVAS.height / 2) / scale,
    };
  }

  mineWorldCell(worldX: number, worldY: number): void {
    const x = Math.floor(worldX);
    const y = Math.floor(worldY);
    if (x < 0 || y < 0 || x >= EXCAVATION_WORLD.width || y >= EXCAVATION_WORLD.height) return;
    const index = y * EXCAVATION_WORLD.width + x;
    if (this.world[index] === 0 || !isInTwoCellContour(this.world, x, y)) return;
    this.excavate(index);
  }

  private excavate(index: number): void {
    const value = this.world[index];
    if (value === 0) return;
    this.world[index] = 0;
    this.excavatedCount++;
    this.cpuCycles += excavationCycleReward(value);
    this.onMiningSound('break');
    this.spawnParticles(index % EXCAVATION_WORLD.width, Math.floor(index / EXCAVATION_WORLD.width), value);
    this.updateHud();
    this.onStateChange(this.getState());
  }

  private spawnParticles(worldX: number, worldY: number, value: number): void {
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const speed = 18 + (i % 3) * 5;
      this.particles.push({
        life: 0.55,
        x: worldX,
        y: worldY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
      });
    }
  }

  private zoomBy(delta: number): void {
    this.zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, this.zoom + delta));
  }

  private centerCamera(): void {
    this.cameraX = EXCAVATION_WORLD.centerX;
    this.cameraY = EXCAVATION_WORLD.centerY;
  }

  private updateHud(): void {
    if (!this.hud) return;
    const labels = messages().excavation;
    const kb = this.excavatedCount / 8192;
    const percent = this.excavatedCount / EXCAVATION_WORLD.cellCount * 100;
    this.hud.textContent =
      `${labels.bits}: ${formatNumber(this.excavatedCount)}  |  ${labels.kb}: ${formatNumber(kb, 2)} / 640 KB  |  ${labels.percent}: ${formatNumber(percent, 2)}%  |  ${labels.cycles}: ${formatNumber(this.cpuCycles)}`;
  }

  save(): void {
    const data: ExcavationSaveData = {
      format: 3,
      progress: this.excavatedCount / EXCAVATION_WORLD.cellCount,
      cpuCycles: this.cpuCycles,
      map: serializeExcavatedMap(this.world),
      pulseCount: this.pulses.length,
    };
    writeExcavationSave(data);
  }

  private loop = (time: number): void => {
    if (!this.running) return;
    const deltaTime = Math.min(0.033, (time - (this.frame || time)) / 1000);
    this.frame = time;
    this.update(deltaTime);
    this.draw();
    this.saveAccumulator += deltaTime;
    if (this.saveAccumulator >= 5) {
      this.saveAccumulator = 0;
      this.save();
    }
    requestAnimationFrame(this.loop);
  };

  update(deltaTime: number): void {
    const steps = 3;
    for (const pulse of this.pulses) {
      for (let step = 0; step < steps; step++) {
        pulse.x += pulse.vx * deltaTime / steps;
        pulse.y += pulse.vy * deltaTime / steps;
        this.collidePulse(pulse);
      }
    }
    for (const particle of this.particles) {
      if (particle.life <= 0) continue;
      particle.life -= deltaTime;
      particle.x += particle.vx * deltaTime;
      particle.y += particle.vy * deltaTime;
    }
    this.particles = this.particles.filter((particle) => particle.life > 0);
  }

  private collidePulse(pulse: Pulse): void {
    const minX = Math.max(0, Math.floor(pulse.x - pulse.radius));
    const maxX = Math.min(EXCAVATION_WORLD.width - 1, Math.ceil(pulse.x + pulse.radius));
    const minY = Math.max(0, Math.floor(pulse.y - pulse.radius));
    const maxY = Math.min(EXCAVATION_WORLD.height - 1, Math.ceil(pulse.y + pulse.radius));
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const index = y * EXCAVATION_WORLD.width + x;
        if (this.world[index] === 0) continue;
        const closestX = Math.max(x, Math.min(pulse.x, x + 1));
        const closestY = Math.max(y, Math.min(pulse.y, y + 1));
        const dx = pulse.x - closestX;
        const dy = pulse.y - closestY;
        if (dx * dx + dy * dy > pulse.radius * pulse.radius) continue;
        this.excavate(index);
        const left = Math.abs(pulse.x - x);
        const right = Math.abs(pulse.x - (x + 1));
        const top = Math.abs(pulse.y - y);
        const bottom = Math.abs(pulse.y - (y + 1));
        if (Math.min(left, right) < Math.min(top, bottom)) pulse.vx *= -1;
        else pulse.vy *= -1;
      }
    }
  }

  private draw(): void {
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    const scale = BASE_CELL_SIZE * this.zoom;
    const left = Math.max(0, Math.floor(this.cameraX - CANVAS.width / 2 / scale));
    const right = Math.min(EXCAVATION_WORLD.width - 1, Math.ceil(this.cameraX + CANVAS.width / 2 / scale));
    const top = Math.max(0, Math.floor(this.cameraY - CANVAS.height / 2 / scale));
    const bottom = Math.min(EXCAVATION_WORLD.height - 1, Math.ceil(this.cameraY + CANVAS.height / 2 / scale));
    const worldToScreenX = (x: number): number => CANVAS.width / 2 + (x - this.cameraX) * scale;
    const worldToScreenY = (y: number): number => CANVAS.height / 2 + (y - this.cameraY) * scale;

    ctx.fillStyle = COLORS.backgroundDot;
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const index = y * EXCAVATION_WORLD.width + x;
        if (this.world[index] !== 0) continue;
        ctx.fillRect(Math.round(worldToScreenX(x)), Math.round(worldToScreenY(y)), Math.max(1, Math.ceil(scale)), Math.max(1, Math.ceil(scale)));
      }
    }

    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const index = y * EXCAVATION_WORLD.width + x;
        if (this.world[index] === 0 || !isInTwoCellContour(this.world, x, y)) continue;
        const screenX = worldToScreenX(x);
        const screenY = worldToScreenY(y);
        ctx.fillStyle = this.world[index] === 1 ? COLORS.zeroBlock : COLORS.oneBlock;
        ctx.fillRect(screenX, screenY, scale, scale);
        ctx.fillStyle = this.world[index] === 1 ? COLORS.zeroText : COLORS.oneText;
        ctx.fillRect(screenX + scale * 0.35, screenY + scale * 0.28, Math.max(PIXEL, scale * 0.18), Math.max(PIXEL, scale * 0.44));
        ctx.fillRect(screenX + scale * 0.35, screenY + scale * 0.28, Math.max(PIXEL, scale * 0.46), Math.max(PIXEL, scale * 0.16));
      }
    }

    ctx.fillStyle = COLORS.pulse;
    for (const pulse of this.pulses) {
      ctx.fillRect(
        worldToScreenX(pulse.x) - scale * 0.25,
        worldToScreenY(pulse.y) - scale * 0.25,
        scale * 0.5,
        scale * 0.5,
      );
    }

    ctx.fillStyle = COLORS.number;
    for (const particle of this.particles) {
      ctx.globalAlpha = Math.max(0, particle.life / 0.55);
      ctx.fillRect(worldToScreenX(particle.x), worldToScreenY(particle.y), PIXEL, PIXEL);
    }
    ctx.globalAlpha = 1;
  }
}
