import avatarJson from './data/intro_avatar.json';
import { INTRO } from './config.js';
import { get2d } from '../../shared/PixelArt.js';

// Owns the intro dialogue and the portrait animation. It has no DOM access:
// UI.ts owns the dialog and passes the canvas and text/voice callbacks.

export type EyeState = 'open' | 'closed';
export type MouthState = 'closed' | 'open';
export type IntroFrame = 'idle_closed' | 'talk_open' | 'blink_closed' | 'blink_open';

interface AvatarData {
  name: string;
  width: number;
  height: number;
  palette: Record<string, string | null>;
  animations: {
    talkIntervalMs: number;
    blinkMinIntervalMs: number;
    blinkMaxIntervalMs: number;
    blinkDurationMs: number;
  };
  frames: Record<IntroFrame, string[]>;
}

interface IntroOptions {
  onText: (text: string) => void;
  onVoice: () => void;
  reduceMotion: boolean;
}

const FRAME_NAMES: readonly IntroFrame[] = ['idle_closed', 'talk_open', 'blink_closed', 'blink_open'];

export function frameFor(eyes: EyeState, mouth: MouthState): IntroFrame {
  if (eyes === 'closed') return mouth === 'open' ? 'blink_open' : 'blink_closed';
  return mouth === 'open' ? 'talk_open' : 'idle_closed';
}

// Spaces stay silent; every other visible character gets a voice blip.
export function speaksFor(character: string): boolean {
  return character.trim().length > 0;
}

function isPositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

// Reject a broken JSON file early, before the game draws anything.
function readAvatar(data: unknown): AvatarData {
  if (!data || typeof data !== 'object') throw new Error('Intro avatar must be an object');
  const avatar = data as Partial<AvatarData>;
  if (avatar.width !== 16 || avatar.height !== 16) throw new Error('Intro avatar must be 16 x 16');
  if (!avatar.palette || typeof avatar.palette !== 'object') throw new Error('Intro avatar needs a palette');
  if (!avatar.frames) throw new Error('Intro avatar needs frames');

  for (const name of FRAME_NAMES) {
    const frame = avatar.frames[name];
    if (!Array.isArray(frame) || frame.length !== 16) throw new Error(`Intro frame ${name} must have 16 rows`);
    if (frame.some((row) => typeof row !== 'string' || row.length !== 16)) {
      throw new Error(`Intro frame ${name} must have 16 columns`);
    }
  }

  const animations = avatar.animations;
  if (
    !animations ||
    !isPositiveNumber(animations.talkIntervalMs) ||
    !isPositiveNumber(animations.blinkMinIntervalMs) ||
    !isPositiveNumber(animations.blinkMaxIntervalMs) ||
    !isPositiveNumber(animations.blinkDurationMs)
  ) {
    throw new Error('Intro avatar needs positive animation timings');
  }

  return avatar as AvatarData;
}

const AVATAR = readAvatar(avatarJson);

export class Intro {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly options: IntroOptions;
  private text: string;
  private characters: string[];

  private lastTime: number | null = null;
  private running = false;

  private visible = 0;
  private typing = false;
  private typingClock = 0;
  private talkClock = 0;

  private mouth: MouthState = 'closed';
  private blinking = false;
  private blinkClock = 0;
  private nextBlink = 0;
  private blinkRemaining = 0;

  constructor(canvas: HTMLCanvasElement, options: IntroOptions) {
    this.canvas = canvas;
    this.ctx = get2d(canvas);
    this.options = options;
    this.text = '';
    this.characters = [];

    this.canvas.width = AVATAR.width;
    this.canvas.height = AVATAR.height;
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.clearRect(0, 0, AVATAR.width, AVATAR.height);
  }

  // Swap the dialogue text (for example, on a language change). Restarting is
  // up to the caller through start().
  setText(text: string): void {
    this.text = text;
    this.characters = Array.from(text);
  }

  start(): void {
    this.visible = 0;
    this.typing = true;
    this.typingClock = 0;
    this.talkClock = 0;
    this.mouth = 'open';
    this.blinking = false;
    this.blinkClock = 0;
    this.blinkRemaining = 0;
    this.nextBlink = this.randomBlinkDelay();
    this.options.onText('');
    this.draw();

    if (!this.running) {
      this.running = true;
      this.lastTime = null;
      requestAnimationFrame(this.loop);
    }
  }

  stop(): void {
    this.running = false;
    this.lastTime = null;
    this.typing = false;
    this.mouth = 'closed';
    this.blinking = false;
  }

  // Reveal the full line now. Used when the player clicks the dialog.
  complete(): void {
    if (!this.typing) return;
    this.visible = this.characters.length;
    this.typing = false;
    this.mouth = 'closed';
    this.options.onText(this.text);
    this.draw();
  }

  private readonly loop = (time: number): void => {
    if (!this.running) return;
    const elapsed = this.lastTime === null ? 0 : Math.min((time - this.lastTime) / 1000, 0.1);
    this.lastTime = time;

    this.update(elapsed);
    this.draw();
    requestAnimationFrame(this.loop);
  };

  private update(elapsed: number): void {
    if (this.typing) {
      const interval = INTRO.typeMs / 1000;
      this.typingClock += elapsed;
      this.talkClock += elapsed;

      while (this.typingClock >= interval && this.visible < this.characters.length) {
        this.typingClock -= interval;
        const character = this.characters[this.visible];
        this.visible++;
        this.options.onText(this.characters.slice(0, this.visible).join(''));
        if (speaksFor(character)) this.options.onVoice();
      }

      if (this.visible >= this.characters.length) {
        this.typing = false;
        this.mouth = 'closed';
      }

      const talkInterval = AVATAR.animations.talkIntervalMs / 1000;
      while (this.talkClock >= talkInterval) {
        this.talkClock -= talkInterval;
        this.mouth = this.mouth === 'open' ? 'closed' : 'open';
      }

      if (!this.typing) this.mouth = 'closed';
    }

    this.updateBlink(elapsed);
  }

  private updateBlink(elapsed: number): void {
    if (this.options.reduceMotion) {
      this.blinking = false;
      return;
    }

    if (this.blinking) {
      this.blinkRemaining -= elapsed;
      if (this.blinkRemaining <= 0) {
        this.blinking = false;
        this.blinkClock = 0;
        this.nextBlink = this.randomBlinkDelay();
      }
      return;
    }

    this.blinkClock += elapsed;
    if (this.blinkClock >= this.nextBlink) {
      this.blinking = true;
      this.blinkRemaining = AVATAR.animations.blinkDurationMs / 1000;
    }
  }

  private randomBlinkDelay(): number {
    const { blinkMinIntervalMs, blinkMaxIntervalMs } = AVATAR.animations;
    return (blinkMinIntervalMs + Math.random() * (blinkMaxIntervalMs - blinkMinIntervalMs)) / 1000;
  }

  private draw(): void {
    const eyes: EyeState = this.blinking ? 'closed' : 'open';
    const name = frameFor(eyes, this.mouth);
    const frame = AVATAR.frames[name];

    this.ctx.clearRect(0, 0, AVATAR.width, AVATAR.height);
    for (let row = 0; row < AVATAR.height; row++) {
      const line = frame[row];
      for (let column = 0; column < AVATAR.width; column++) {
        const color = AVATAR.palette[line[column]];
        if (!color) continue;
        this.ctx.fillStyle = color;
        this.ctx.fillRect(column, row, 1, 1);
      }
    }
  }
}
