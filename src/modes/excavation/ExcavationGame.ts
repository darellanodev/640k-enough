import { CANVAS, COLORS } from '../../shared/config.js';
import { createPulseSprite, drawScaledGlyph } from '../../shared/PixelArt.js';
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

import {
  emptyProgress,
  EXCAVATION_ACHIEVEMENTS,
  type ExcavationAchievement,
  type ExcavationStats,
} from './ExcavationAchievements.js';

import { ExcavationSystemPanel } from './ExcavationSystemPanel.js';

interface Pulse {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  type: ExcavationPulseType;
  remaining: number | null;
  /** Bits a normal pulse can still break before it has to bounce. */
  power: number;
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
/** Longest move per sub-step, in cells, so pulses never skip over a bit. */
const MAX_SUB_STEP = 0.25;
/** Sprite size relative to the hitbox. Everything on the canvas scales with the zoom. */
const PULSE_DRAW_SCALE = 1.5;
const TOAST_MS = 4200;
const PULSE_TYPES: readonly ExcavationPulseType[] = ['normal', 'explosive', 'piercing'];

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
  private shopButtons = new Map<ExcavationUpgradeId, HTMLButtonElement>();
  private sprites = new Map<ExcavationPulseType, HTMLCanvasElement>();

  private progress = emptyProgress();
  private systemPanel = new ExcavationSystemPanel();
  private achievementViews = new Map<string, { card: HTMLElement; status: HTMLElement }>();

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
      this.progress = saved.achievements ?? this.progress;
      this.checkAchievements(false);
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
    this.progress = emptyProgress();
    this.onStateChange(this.getState());
    this.renderShop();
    this.renderAchievements();
  }

  getPulseCount(): number {
    return this.pulses.length;
  }

  getState(): ExcavationState {
    return { cpuCycles: this.cpuCycles, excavatedCount: this.excavatedCount };
  }

  getPulseSnapshot(): Pick<Pulse, 'x' | 'y' | 'vx' | 'vy' | 'radius' | 'type'>[] {
    return this.pulses.map(({ x, y, vx, vy, radius, type }) => ({ x, y, vx, vy, radius, type }));
  }

  getShopItems() {
    return this.shop.getItems(this.cpuCycles);
  }

  buyUpgrade(id: ExcavationUpgradeId): boolean {
    const result = this.shop.buy(id, this.cpuCycles);
    if (!result.purchased) return false;
    this.cpuCycles = result.cycles;
    for (const type of PULSE_TYPES) {
      if (id === `${type}Pulse`) this.addPulse(type);
      else if (id.startsWith(type)) this.updatePulseModifiers(type);
    }
    this.checkAchievements();
    this.save();
    this.onStateChange(this.getState());
    this.renderShop();
    return true;
  }

  private updatePulseModifiers(type: ExcavationPulseType): void {
    const speed = this.pulseSpeed(type);
    for (const pulse of this.pulses) {
      if (pulse.type !== type) continue;
      pulse.vx = (Math.sign(pulse.vx) || 1) * 3.2 * speed;
      pulse.vy = (Math.sign(pulse.vy) || 1) * 2.1 * speed;
      pulse.radius = this.pulseRadius(type);
      pulse.power = this.pulseDamage(type);
    }
  }

  private pulseSpeed(type: ExcavationPulseType): number {
    return 1 + this.shop.levels[`${type}Speed`] * 0.1;
  }

  private pulseRadius(type: ExcavationPulseType): number {
    return 0.22 + this.shop.levels[`${type}Size`] * 0.04;
  }

  private pulseDamage(type: ExcavationPulseType): number {
    return 1 + this.shop.levels[`${type}Damage`];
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
    const radius = this.pulseRadius(type);
    const location = this.findSpawnLocation(radius);
    const speed = this.pulseSpeed(type);
    return {
      x: location.x + 0.5,
      y: location.y + 0.5,
      vx: (index % 2 === 0 ? 3.2 : -3.2) * speed,
      vy: (index % 3 === 0 ? 2.1 : -2.1) * speed,
      radius,
      type,
      remaining: type === 'piercing' ? 18 : null,
      power: this.pulseDamage(type),
    };
  }

  /** Open cell closest to the camera. If none is on screen, the camera goes back to the cave center. */
  private findSpawnLocation(radius: number): { x: number; y: number } {
    const scale = BASE_CELL_SIZE * this.zoom;
    const reachX = Math.max(0, Math.floor(CANVAS.width / 2 / scale) - 1);
    const reachY = Math.max(0, Math.floor(CANVAS.height / 2 / scale) - 1);
    const originX = Math.floor(this.cameraX);
    const originY = Math.floor(this.cameraY);
    const fits = (x: number, y: number): boolean => {
      for (let cellY = Math.floor(y + 0.5 - radius); cellY <= Math.floor(y + 0.5 + radius); cellY++) {
        for (let cellX = Math.floor(x + 0.5 - radius); cellX <= Math.floor(x + 0.5 + radius); cellX++) {
          if (!isExcavated(this.world, cellX, cellY)) return false;
        }
      }
      return true;
    };
    for (let ring = 0; ring <= Math.max(reachX, reachY); ring++) {
      const limitX = Math.min(ring, reachX);
      const limitY = Math.min(ring, reachY);
      for (let dy = -limitY; dy <= limitY; dy++) {
        for (let dx = -limitX; dx <= limitX; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
          if (fits(originX + dx, originY + dy)) return { x: originX + dx, y: originY + dy };
        }
      }
    }
    // The starting room is always open.
    this.centerCamera();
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
    // Classic fills the list again when we return to the title.
    this.achievementViews.clear();
    document.getElementById('achievement-list')?.replaceChildren();
    document.getElementById('toast-container')?.replaceChildren();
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
    this.systemPanel.mount(() => {
      this.resetNewRun();
      // Saved at once, so CONTINUE GAME opens the new run.
      this.save();
    });
    this.renderAchievements();
    this.onStateChange(this.getState());
  }

  /** Redraws the sidebar and controls, for example after a language change. */
  refreshInterface(): void {
    this.removeInterface();
    this.createInterface();
  }

  getUnlockedAchievements(): readonly string[] {
    return this.progress.unlocked;
  }

  private stats(): ExcavationStats {
    const levels = this.shop.levels;
    let upgrades = 0;
    for (const type of PULSE_TYPES) upgrades += levels[`${type}Damage`] + levels[`${type}Speed`] + levels[`${type}Size`];
    return {
      manual: this.progress.manualBits,
      bits: this.excavatedCount,
      pulses: levels.normalPulse + levels.explosivePulse + levels.piercingPulse,
      blasts: this.progress.blasts,
      piercing: levels.piercingPulse,
      upgrades,
      reach: this.progress.reach,
    };
  }

  private checkAchievements(notify = true): void {
    const stats = this.stats();
    for (const achievement of EXCAVATION_ACHIEVEMENTS) {
      if (this.progress.unlocked.includes(achievement.id) || stats[achievement.metric] < achievement.target) continue;
      this.progress.unlocked.push(achievement.id);
      this.cpuCycles += achievement.reward;
      if (notify) this.showToast(achievement);
    }
    this.updateAchievementViews(stats);
    this.systemPanel.update(stats, this.progress.unlocked.length);
  }

  private renderAchievements(): void {
    if (typeof document === 'undefined') return;
    const list = document.getElementById('achievement-list');
    if (!list) return;
    list.replaceChildren();
    this.achievementViews.clear();
    const texts = messages().excavation.achievements;
    const element = (tag: string, className: string, text = ''): HTMLElement => {
      const node = document.createElement(tag);
      node.className = className;
      node.textContent = text;
      return node;
    };
    for (const { id, reward } of EXCAVATION_ACHIEVEMENTS) {
      const card = element('div', 'achievement');
      const head = element('div', 'achievement-head');
      const status = element('span', 'achievement-status');
      head.append(element('strong', '', texts[id].name), status);
      card.append(head, element('p', 'achievement-description', texts[id].description), element('span', 'achievement-reward', `+${formatNumber(reward)} Cycles`));
      list.append(card);
      this.achievementViews.set(id, { card, status });
    }
    this.updateAchievementViews(this.stats());
    this.systemPanel.update(this.stats(), this.progress.unlocked.length);
  }

  private updateAchievementViews(stats: ExcavationStats): void {
    for (const { id, metric, target } of EXCAVATION_ACHIEVEMENTS) {
      const view = this.achievementViews.get(id);
      if (!view) continue;
      const done = this.progress.unlocked.includes(id);
      const text = done ? messages().excavation.unlocked : `${formatNumber(Math.min(stats[metric], target))} / ${formatNumber(target)}`;
      if (view.status.textContent === text) continue;
      view.status.textContent = text;
      view.card.className = done ? 'achievement completed' : 'achievement';
    }
  }

  private showToast({ id, reward }: ExcavationAchievement): void {
    if (typeof document === 'undefined') return;
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast toast-visible';
    toast.textContent = `${messages().excavation.achievements[id].name} · +${formatNumber(reward)} Cycles`;
    container.append(toast);
    while (container.children.length > 3) container.children[0].remove();
    setTimeout(() => toast.remove(), TOAST_MS);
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
    this.shopButtons.clear();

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
      this.shopButtons.set(id, button);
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

  private updateShopAffordability(): void {
    for (const item of this.shop.getItems(this.cpuCycles)) {
      const button = this.shopButtons.get(item.id);
      if (button) button.disabled = !item.affordable;
    }
  }

  private button(text: string, action: () => void): HTMLButtonElement {
    const element = document.createElement('button');
    element.type = 'button';
    element.textContent = text;
    element.addEventListener('click', action);
    return element;
  }

  private removeInterface(): void {
    this.systemPanel.unmount();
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
    if (manual) this.progress.manualBits++;
    const offsetX = Math.abs((index % EXCAVATION_WORLD.width) - EXCAVATION_WORLD.centerX);
    const offsetY = Math.abs(Math.floor(index / EXCAVATION_WORLD.width) - EXCAVATION_WORLD.centerY);
    this.progress.reach = Math.max(this.progress.reach, offsetX, offsetY);
    this.cpuCycles += excavationCycleReward(value) + (manual ? this.shop.levels.clickBonus : 0);
    this.onMiningSound('break');
    this.spawnParticles(index % EXCAVATION_WORLD.width, Math.floor(index / EXCAVATION_WORLD.width), value);
    this.checkAchievements();
    this.updateHud();
    this.updateShopAffordability();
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
      achievements: this.progress,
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
    for (const pulse of this.pulses) {
      if (pulse.remaining !== null) {
        pulse.remaining -= deltaTime;
        if (pulse.remaining <= 0) continue;
      }
      const distance = Math.max(Math.abs(pulse.vx), Math.abs(pulse.vy)) * deltaTime;
      const steps = Math.max(1, Math.ceil(distance / MAX_SUB_STEP));
      for (let step = 0; step < steps; step++) {
        this.movePulseAxis(pulse, 'x', deltaTime / steps);
        this.movePulseAxis(pulse, 'y', deltaTime / steps);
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

  /** Moves along one axis and resolves the cells on the leading edge, so each axis flips at most once. */
  private movePulseAxis(pulse: Pulse, axis: 'x' | 'y', deltaTime: number): void {
    const horizontal = axis === 'x';
    const velocity = horizontal ? pulse.vx : pulse.vy;
    const previous = pulse[axis];
    pulse[axis] += velocity * deltaTime;
    const edge = pulse[axis] + Math.sign(velocity) * pulse.radius;
    const length = horizontal ? EXCAVATION_WORLD.width : EXCAVATION_WORLD.height;
    if (edge < 0 || edge >= length) {
      this.bouncePulse(pulse, axis, previous);
      return;
    }
    const lead = Math.floor(edge);
    const side = horizontal ? pulse.y : pulse.x;
    const first = Math.floor(side - pulse.radius);
    const last = Math.floor(side + pulse.radius);
    for (;;) {
      // The solid cell most in front of the pulse is hit first.
      let target: number | null = null;
      for (let other = first; other <= last; other++) {
        const x = horizontal ? lead : other;
        const y = horizontal ? other : lead;
        if (x < 0 || y < 0 || x >= EXCAVATION_WORLD.width || y >= EXCAVATION_WORLD.height) continue;
        if (this.world[y * EXCAVATION_WORLD.width + x] === 0) continue;
        if (target === null || Math.abs(other + 0.5 - side) < Math.abs(target + 0.5 - side)) target = other;
      }
      if (target === null) return;
      this.hitCell(pulse, horizontal ? lead : target, horizontal ? target : lead);
      if (pulse.type === 'piercing') continue;
      if (pulse.type === 'explosive' || pulse.power <= 0) {
        this.bouncePulse(pulse, axis, previous);
        return;
      }
    }
  }

  private bouncePulse(pulse: Pulse, axis: 'x' | 'y', previous: number): void {
    pulse[axis] = previous;
    if (axis === 'x') pulse.vx *= -1;
    else pulse.vy *= -1;
    pulse.power = this.pulseDamage(pulse.type);
  }

  private hitCell(pulse: Pulse, x: number, y: number): void {
    const damageLevel = this.shop.levels[`${pulse.type}Damage`];
    if (pulse.type === 'normal') {
      // Damage is spent on the bits it breaks: see power.
      this.excavateAt(x, y);
      pulse.power--;
      return;
    }
    const blast = pulse.type === 'explosive' ? 1 : 0;
    this.progress.blasts += blast;
    for (let dy = -blast; dy <= blast; dy++) {
      for (let dx = -blast; dx <= blast; dx++) this.excavateAt(x + dx, y + dy);
    }
    // Damage digs extra cells, starting outside the blast area.
    for (let offset = 1; offset <= damageLevel; offset++) {
      this.excavateAt(x + offset + blast, y + (offset % 2 === 0 ? 1 : -1));
    }
  }

  private excavateAt(x: number, y: number): void {
    if (x < 0 || y < 0 || x >= EXCAVATION_WORLD.width || y >= EXCAVATION_WORLD.height) return;
    this.excavate(y * EXCAVATION_WORLD.width + x);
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
        const isOne = this.world[index] === 2;
        ctx.fillStyle = isOne ? COLORS.oneBlock : COLORS.zeroBlock;
        ctx.fillRect(screenX, screenY, scale, scale);
        ctx.fillStyle = isOne ? COLORS.oneText : COLORS.zeroText;
        const glyphPixel = scale / 6;
        drawScaledGlyph(
          ctx,
          isOne ? '1' : '0',
          screenX + (scale - glyphPixel * 3) / 2,
          screenY + (scale - glyphPixel * 5) / 2,
          glyphPixel,
        );
      }
    }

    for (const pulse of this.pulses) {
      let sprite = this.sprites.get(pulse.type);
      if (!sprite) {
        sprite = createPulseSprite(pulse.type);
        this.sprites.set(pulse.type, sprite);
      }
      const size = pulse.radius * 2 * scale * PULSE_DRAW_SCALE;
      ctx.drawImage(sprite, worldToScreenX(pulse.x) - size / 2, worldToScreenY(pulse.y) - size / 2, size, size);
    }

    ctx.fillStyle = COLORS.number;
    for (const particle of this.particles) {
      ctx.globalAlpha = Math.max(0, particle.life / 0.55);
      ctx.fillRect(worldToScreenX(particle.x), worldToScreenY(particle.y), scale * 0.2, scale * 0.2);
    }
    ctx.globalAlpha = 1;
  }
}
