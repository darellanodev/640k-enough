import { CANVAS, COLORS, PIXEL } from '../../shared/config.js';
import { createPulseSprite } from '../../shared/PixelArt.js';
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
  deleteExcavationSave,
  readExcavationSave,
  serializeExcavatedMap,
  writeExcavationSave,
  type ExcavationSaveData,
} from './ExcavationSave.js';
import {
  ExcavationShop,
  type ExcavationPulseType,
  type ExcavationUpgradeId,
} from './ExcavationShop.js';

interface Pulse {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  type: ExcavationPulseType;
  remaining: number | null;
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
  private shop = new ExcavationShop();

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
    if (saved?.format === 4) {
      this.shop.restore(saved.upgrades);
      this.pulses = saved.pulseTypes.map((type, index) => this.createPulse(index, type));
      return;
    }
    this.pulses = [];
    const pulseCount = saved?.format === 3 ? saved.pulseCount : 0;
    this.setPulseCount(pulseCount);
  }

  isRunning(): boolean {
    return this.running;
  }

  resetNewRun(): void {
    deleteExcavationSave();
    this.world = createExcavationWorld();
    this.excavatedCount = countExcavated(this.world);
    this.cpuCycles = 0;
    this.cameraX = EXCAVATION_WORLD.centerX;
    this.cameraY = EXCAVATION_WORLD.centerY;
    this.zoom = 1.2;
    this.pulses = [];
    this.particles = [];
    this.shop = new ExcavationShop();
    this.frame = 0;
    this.saveAccumulator = 0;
    this.onStateChange(this.getState());
    this.renderShop();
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

  getShopItems() {
    return this.shop.getItems(this.cpuCycles);
  }

  buyUpgrade(id: ExcavationUpgradeId): boolean {
    const result = this.shop.buy(id, this.cpuCycles);
    if (!result.purchased) return false;
    this.cpuCycles = result.cycles;
    if (id === 'normalPulse') this.addPulse('normal');
    if (id === 'explosivePulse') this.addPulse('explosive');
    if (id === 'piercingPulse') this.addPulse('piercing');
    if (id.endsWith('Speed') || id.endsWith('Size') || id.endsWith('Damage')) this.updatePulseModifiers();
    this.save();
    this.onStateChange(this.getState());
    this.renderShop();
    return true;
  }

  private updatePulseModifiers(): void {
    for (const pulse of this.pulses) {
      const speedLevel = pulse.type === 'normal'
        ? this.shop.levels.normalSpeed
        : pulse.type === 'explosive'
          ? this.shop.levels.explosiveSpeed
          : this.shop.levels.piercingSpeed;
      const sizeLevel = pulse.type === 'normal'
        ? this.shop.levels.normalSize
        : pulse.type === 'explosive'
          ? this.shop.levels.explosiveSize
          : this.shop.levels.piercingSize;
      const speed = 1 + speedLevel * 0.1;
      const directionX = pulse.vx === 0 ? 1 : Math.sign(pulse.vx);
      const directionY = pulse.vy === 0 ? 1 : Math.sign(pulse.vy);
      pulse.vx = directionX * (pulse.type === 'normal' ? 3.2 : 3.2) * speed;
      pulse.vy = directionY * (pulse.type === 'normal' ? 2.1 : 2.1) * speed;
      pulse.radius = 0.22 + sizeLevel * 0.04;
    }
  }

  addPulse(type: ExcavationPulseType = 'normal'): void {
    this.pulses.push(this.createPulse(this.pulses.length, type));
    this.save();
  }

  setPulseCount(count: number): void {
    if (!Number.isInteger(count) || count < 0) return;
    while (this.pulses.length < count) this.pulses.push(this.createPulse(this.pulses.length, 'normal'));
    if (this.pulses.length > count) this.pulses.length = count;
  }

  private createPulse(index: number, type: ExcavationPulseType = 'normal'): Pulse {
    const location = this.findSpawnLocation(index);
    const speedLevel = type === 'normal' ? this.shop.levels.normalSpeed
      : type === 'explosive' ? this.shop.levels.explosiveSpeed
      : this.shop.levels.piercingSpeed;
    const sizeLevel = type === 'normal' ? this.shop.levels.normalSize
      : type === 'explosive' ? this.shop.levels.explosiveSize
      : this.shop.levels.piercingSize;
    const speed = 1 + speedLevel * 0.1;
    return {
      x: location.x + 0.5,
      y: location.y + 0.5,
      vx: (index % 2 === 0 ? 3.2 : -3.2) * speed,
      vy: (index % 3 === 0 ? 2.1 : -2.1) * speed,
      radius: 0.22 + sizeLevel * 0.04,
      type,
      remaining: type === 'piercing' ? 18 : null,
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
    const architectureTab = document.getElementById('architecture-tab');
    if (architectureTab) architectureTab.hidden = false;
    const temporaryButton = document.getElementById('buy-temporary-piercing');
    if (temporaryButton) temporaryButton.hidden = false;
  }

  returnToMenu(): void {
    this.save();
    this.stop();
    this.onReturn();
  }

  private createInterface(): void {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    this.controls = document.createElement('div');
    this.controls.className = 'excavation-controls';
    const labels = messages().excavation;
    this.controls.appendChild(this.button(labels.zoomOut, () => this.zoomBy(-0.2)));
    this.controls.appendChild(this.button(labels.zoomIn, () => this.zoomBy(0.2)));
    this.controls.appendChild(this.button(labels.center, () => this.centerCamera()));
    this.controls.appendChild(this.button(labels.return, () => this.returnToMenu()));
    parent.appendChild(this.controls);
    const architectureTab = document.getElementById('architecture-tab');
    if (architectureTab) architectureTab.hidden = true;
    const temporariesSection = document.getElementById('temporaries-section');
    if (temporariesSection) temporariesSection.hidden = false;
    const temporaryButton = document.getElementById('buy-temporary-piercing');
    if (temporaryButton) temporaryButton.hidden = true;
    this.renderShop();
    this.onStateChange(this.getState());
  }

  private renderShop(): void {
    if (typeof document === 'undefined') return;
    const permanentList = document.getElementById('shop-list');
    const piercingList = document.getElementById('piercing-shop-list');
    const manualList = document.getElementById('shop-manual-list');
    if (!permanentList || !piercingList || !manualList) return;
    permanentList.replaceChildren();
    piercingList.replaceChildren();
    manualList.replaceChildren();

    const appendHeading = (list: HTMLElement, text: string): void => {
      const heading = document.createElement('li');
      heading.className = 'shop-section';
      heading.textContent = text;
      list.append(heading);
    };
    const appendCard = (
      list: HTMLElement,
      id: ExcavationUpgradeId,
      name: string,
      description: string,
      level: number,
      price: number,
      affordable: boolean,
      pulseType?: ExcavationPulseType,
      nested = false,
    ): void => {
      const button = document.createElement('button');
      button.type = 'button';
      if (pulseType) {
        button.className = 'has-pulse-icon';
        const icon = createPulseSprite(pulseType);
        icon.className = 'pulse-icon';
        icon.setAttribute('aria-hidden', 'true');
        button.append(icon);
      }
      const title = document.createElement('strong');
      title.textContent = name;
      const priceElement = document.createElement('span');
      priceElement.className = 'price';
      priceElement.textContent = String(price);
      const descriptionElement = document.createElement('span');
      descriptionElement.textContent = description;
      const levelElement = document.createElement('span');
      levelElement.className = 'level';
      levelElement.textContent = `Lv ${level}`;
      button.append(title, priceElement, descriptionElement, levelElement);
      button.disabled = !affordable;
      button.addEventListener('click', () => this.buyUpgrade(id));
      const row = document.createElement('li');
      if (nested) row.className = 'shop-sub-item';
      row.append(button);
      list.append(row);
    };
    const items = new Map(this.shop.getItems(this.cpuCycles).map((item) => [item.id, item]));
    const card = (list: HTMLElement, id: ExcavationUpgradeId, name: string, description: string, pulseType?: ExcavationPulseType, nested = false): void => {
      const item = items.get(id);
      if (!item) return;
      appendCard(list, id, name, description, item.level, item.price, item.affordable, pulseType, nested);
    };
    appendHeading(permanentList, 'Permanent Pulses');
    card(permanentList, 'normalPulse', 'Normal Pulse', 'One more pulse', 'normal');
    if (this.shop.levels.normalPulse > 0) {
      card(permanentList, 'normalDamage', '+ Damage', '+1 normal pulse damage', undefined, true);
      card(permanentList, 'normalSpeed', '+ Speed', '+10% normal pulse speed', undefined, true);
      card(permanentList, 'normalSize', '+ Size', '+1 normal pulse size', undefined, true);
    }
    card(permanentList, 'explosivePulse', 'Blast Pulse', 'Adds a blast pulse', 'explosive');
    if (this.shop.levels.explosivePulse > 0) {
      card(permanentList, 'explosiveDamage', '+ Damage', '+1 blast pulse damage', undefined, true);
      card(permanentList, 'explosiveSpeed', '+ Speed', '+10% blast pulse speed', undefined, true);
      card(permanentList, 'explosiveSize', '+ Size', '+1 blast pulse size', undefined, true);
    }

    const temporariesTitle = document.getElementById('temporaries-title');
    if (temporariesTitle) temporariesTitle.textContent = 'Temporary Pulses';
    card(piercingList, 'piercingPulse', 'Piercing Pulse', '18 s lifetime', 'piercing');
    if (this.shop.levels.piercingPulse > 0) {
      card(piercingList, 'piercingDamage', '+ Damage', '+1 piercing pulse damage', undefined, true);
      card(piercingList, 'piercingSpeed', '+ Speed', '+10% piercing pulse speed', undefined, true);
      card(piercingList, 'piercingSize', '+ Size', '+1 piercing pulse size', undefined, true);
    }

    appendHeading(manualList, 'Manual Click');
    card(manualList, 'clickSize', 'Click Size', 'Bigger manual mining area');
    card(manualList, 'clickBonus', 'Click Bonus', '+1 per manual bit');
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
    const radius = this.shop.levels.clickSize;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const px = x + dx;
        const py = y + dy;
        if (px < 0 || py < 0 || px >= EXCAVATION_WORLD.width || py >= EXCAVATION_WORLD.height) continue;
        const index = py * EXCAVATION_WORLD.width + px;
        if (this.world[index] === 0 || !isInTwoCellContour(this.world, px, py)) continue;
        this.excavate(index, true);
      }
    }
  }

  private excavate(index: number, manual = false): void {
    const value = this.world[index];
    if (value === 0) return;
    this.world[index] = 0;
    this.excavatedCount++;
    this.cpuCycles += excavationCycleReward(value) + (manual ? this.shop.levels.clickBonus : 0);
    this.onMiningSound('break');
    this.spawnParticles(index % EXCAVATION_WORLD.width, Math.floor(index / EXCAVATION_WORLD.width), value);
    this.updateHud();
    this.renderShop();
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
      format: 4,
      progress: this.excavatedCount / EXCAVATION_WORLD.cellCount,
      cpuCycles: this.cpuCycles,
      map: serializeExcavatedMap(this.world),
      pulseTypes: this.pulses.map((pulse) => pulse.type),
      upgrades: this.shop.levels,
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
      if (pulse.remaining !== null) {
        pulse.remaining -= deltaTime;
        if (pulse.remaining <= 0) continue;
      }
      for (let step = 0; step < steps; step++) {
        pulse.x += pulse.vx * deltaTime / steps;
        pulse.y += pulse.vy * deltaTime / steps;
        this.collidePulse(pulse);
      }
    }
    this.pulses = this.pulses.filter((pulse) => pulse.remaining === null || pulse.remaining > 0);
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
        if (pulse.type === 'explosive') {
          for (let areaY = y - 1; areaY <= y + 1; areaY++) {
            for (let areaX = x - 1; areaX <= x + 1; areaX++) {
              if (areaX < 0 || areaY < 0 || areaX >= EXCAVATION_WORLD.width || areaY >= EXCAVATION_WORLD.height) continue;
              this.excavate(areaY * EXCAVATION_WORLD.width + areaX);
            }
          }
        } else {
          this.excavate(index);
        }
        const damageLevel = pulse.type === 'normal'
          ? this.shop.levels.normalDamage
          : pulse.type === 'explosive'
            ? this.shop.levels.explosiveDamage
            : this.shop.levels.piercingDamage;
        for (let offset = 1; offset <= damageLevel; offset++) {
          const neighborX = x + offset;
          const neighborY = y + (offset % 2 === 0 ? 1 : -1);
          if (neighborX < 0 || neighborY < 0 || neighborX >= EXCAVATION_WORLD.width || neighborY >= EXCAVATION_WORLD.height) continue;
          this.excavate(neighborY * EXCAVATION_WORLD.width + neighborX);
        }
        if (pulse.type === 'piercing') continue;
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
