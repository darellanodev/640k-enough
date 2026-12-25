import { beforeEach, describe, expect, it } from 'vitest';
import { ExcavationGame } from '../../src/modes/excavation/ExcavationGame.js';
import { createExcavationWorld, isExcavated } from '../../src/modes/excavation/ExcavationWorld.js';
import { COLORS } from '../../src/shared/config.js';

// Minimal fake of the DOM calls used by the shop and the canvas drawing.
class FakeElement {
  children: FakeElement[] = [];
  className = '';
  textContent = '';
  disabled = false;
  hidden = false;
  width = 0;
  height = 0;
  colors: string[] = [];
  draws: { sprite: FakeElement; size: number }[] = [];
  private clicks: (() => void)[] = [];
  private context = {
    fillStyle: '',
    globalAlpha: 1,
    imageSmoothingEnabled: true,
    fillRect: () => { this.colors.push(this.context.fillStyle); },
    drawImage: (sprite: FakeElement, _x: number, _y: number, size: number) => { this.draws.push({ sprite, size }); },
  };
  append(...nodes: FakeElement[]): void { this.children.push(...nodes); }
  replaceChildren(): void { this.children = []; }
  setAttribute(): void {}
  addEventListener(_type: string, listener: () => void): void { this.clicks.push(listener); }
  click(): void { if (!this.disabled) this.clicks.forEach((listener) => listener()); }
  getContext() { return this.context; }
  find(match: (node: FakeElement) => boolean): FakeElement | undefined {
    if (match(this)) return this;
    for (const child of this.children) {
      const found = child.find(match);
      if (found) return found;
    }
    return undefined;
  }
}

interface Internals { cpuCycles: number; world: Uint8Array; cameraX: number; draw(): void; renderShop(): void }

let lists: Record<string, FakeElement>;

function button(name: string): FakeElement {
  for (const list of Object.values(lists)) {
    const found = list.find((node) => node.children.some((child) => child.textContent === name));
    if (found) return found;
  }
  throw new Error(`No shop button: ${name}`);
}

function createGame(cycles = 100_000) {
  const canvas = new FakeElement();
  const game = new ExcavationGame(canvas as unknown as HTMLCanvasElement, () => undefined);
  const internals = game as unknown as Internals;
  internals.cpuCycles = cycles;
  internals.renderShop();
  return { game, internals, canvas };
}

describe('Excavation shop purchases', () => {
  beforeEach(() => {
    const values = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => { values.set(key, value); },
        removeItem: (key: string) => { values.delete(key); },
      },
    });
    lists = { 'shop-list': new FakeElement(), 'piercing-shop-list': new FakeElement(), 'shop-manual-list': new FakeElement() };
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: { getElementById: (id: string) => lists[id] ?? null, createElement: () => new FakeElement() },
    });
  });

  it.each([
    ['Normal Pulse', 'normal', 20, 10],
    ['Blast Pulse', 'explosive', 100, 10],
    ['Piercing Pulse', 'piercing', 400, 210],
  ] as const)('%s: click charges, levels up, spawns in the cave and shows sub-upgrades', (name, type, price, reward) => {
    const { game, internals } = createGame();
    button(name).click();
    expect(game.getState().cpuCycles).toBe(100_000 - price + reward); // the purchase also unlocks achievements
    expect(game.getShopItems().find((item) => item.id === `${type}Pulse`)?.level).toBe(1);
    const [pulse] = game.getPulseSnapshot();
    expect(pulse.type).toBe(type);
    expect(isExcavated(internals.world, Math.floor(pulse.x), Math.floor(pulse.y))).toBe(true);
    for (const sub of ['+ Damage', '+ Speed', '+ Size']) expect(button(sub)).toBeDefined();
  });

  it('keeps the same buttons while bits break, so a click is not lost', () => {
    const { game } = createGame();
    button('Normal Pulse').click();
    const blast = button('Blast Pulse');
    const cycles = game.getState().cpuCycles;
    for (let i = 0; i < 600; i++) game.update(1 / 60);
    expect(game.getState().cpuCycles).toBeGreaterThan(cycles);
    expect(button('Blast Pulse')).toBe(blast);
    blast.click();
    expect(game.getPulseSnapshot().map((pulse) => pulse.type)).toEqual(['normal', 'explosive']);
  });

  it('enables a button as soon as mining makes it affordable', () => {
    const { game } = createGame(19);
    expect(button('Normal Pulse').disabled).toBe(true);
    game.mineWorldCell(1284, 1024);
    expect(button('Normal Pulse').disabled).toBe(false);
  });

  it('spawns on screen: near the camera, or recentering it', () => {
    const { game, internals } = createGame();
    internals.cameraX = 1283.5;
    game.addPulse('explosive');
    expect(Math.floor(game.getPulseSnapshot()[0].x)).toBe(1283);
    internals.cameraX = 100;
    game.addPulse('explosive');
    expect(internals.cameraX).toBe(1280);
    expect(Math.floor(game.getPulseSnapshot()[1].x)).toBe(1280);
    expect(isExcavated(createExcavationWorld(), 1280, 1024)).toBe(true);
  });

  it('draws each type with its own sprite and grows it with Size', () => {
    const { internals, canvas } = createGame();
    for (const name of ['Normal Pulse', 'Blast Pulse', 'Piercing Pulse']) button(name).click();
    internals.draw();
    const colors = canvas.draws.map((draw) => draw.sprite.colors);
    expect(colors[0]).toContain(COLORS.pulse);
    expect(colors[1]).toContain(COLORS.explosive);
    expect(colors[2]).toContain(COLORS.piercing);
    const before = canvas.draws.map((draw) => draw.size);
    // The second "+ Size" button belongs to the Blast pulse.
    const sizeButtons: FakeElement[] = [];
    const collect = (node: FakeElement): void => {
      if (node.children.some((child) => child.textContent === '+ Size')) sizeButtons.push(node);
      node.children.forEach(collect);
    };
    collect(lists['shop-list']);
    sizeButtons[1].click();
    canvas.draws = [];
    internals.draw();
    expect(canvas.draws[1].size).toBeGreaterThan(before[1]);
    expect(canvas.draws[0].size).toBe(before[0]);
    expect(canvas.draws[2].size).toBe(before[2]);
  });

  it('scales pulses in proportion to the zoom', () => {
    const { internals, canvas } = createGame();
    button('Normal Pulse').click();
    const sizeAt = (zoom: number): number => {
      (internals as unknown as { zoom: number }).zoom = zoom;
      canvas.draws = [];
      internals.draw();
      return canvas.draws[0].size;
    };
    expect(sizeAt(0.12) / sizeAt(1.2)).toBeCloseTo(0.1);
    expect(sizeAt(2.4) / sizeAt(1.2)).toBeCloseTo(2);
  });

  it('upgrades one type without touching the others, and restores them from the save', () => {
    const { game } = createGame();
    for (const name of ['Normal Pulse', 'Blast Pulse', 'Piercing Pulse']) button(name).click();
    for (let i = 0; i < 30; i++) game.update(1 / 60);
    const [normal, blast, piercing] = game.getPulseSnapshot();
    for (const id of ['explosiveDamage', 'explosiveSpeed', 'explosiveSize'] as const) expect(game.buyUpgrade(id)).toBe(true);
    const after = game.getPulseSnapshot();
    expect(after[0]).toEqual(normal);
    expect(after[2]).toEqual(piercing);
    expect(after[1].x).toBe(blast.x);
    expect(Math.abs(after[1].vx)).toBeCloseTo(3.52);
    expect(after[1].radius).toBeCloseTo(0.26);

    const restored = createGame().game;
    expect(restored.getPulseSnapshot().map((pulse) => pulse.type)).toEqual(['normal', 'explosive', 'piercing']);
    const levels = Object.fromEntries(restored.getShopItems().map((item) => [item.id, item.level]));
    expect(levels).toMatchObject({ normalPulse: 1, explosivePulse: 1, piercingPulse: 1, explosiveDamage: 1, explosiveSpeed: 1, explosiveSize: 1, normalSpeed: 0 });
  });
});
