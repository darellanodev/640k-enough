import { CANVAS } from '../../shared/config.js';

export class ExcavationGame {
  private frame = 0;
  private running = false;
  private returnButton: HTMLButtonElement | null = null;

  constructor(private canvas: HTMLCanvasElement, private onReturn: () => void) {}

  start(): void {
    this.canvas.width = CANVAS.width;
    this.canvas.height = CANVAS.height;
    this.running = true;
    this.returnButton = document.createElement('button');
    this.returnButton.type = 'button';
    this.returnButton.textContent = 'RETURN TO MENU';
    this.returnButton.className = 'excavation-return';
    this.returnButton.addEventListener('click', () => this.returnToMenu());
    this.canvas.parentElement?.appendChild(this.returnButton);
    requestAnimationFrame(this.loop);
  }

  private loop = (): void => {
    if (!this.running) return;
    const ctx = this.canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0D1117';
      ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
      ctx.fillStyle = '#F2CC60';
      ctx.fillRect(20 + (this.frame++ % 40), 20, 8, 8);
    }
    requestAnimationFrame(this.loop);
  };

  stop(): void {
    this.running = false;
    this.returnButton?.remove();
    this.returnButton = null;
  }

  returnToMenu(): void {
    this.stop();
    this.onReturn();
  }
}
