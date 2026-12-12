import { type Direction } from '@bombarena/shared';

export type InputCallback = (direction: Direction, placeBomb: boolean) => void;

export class InputHandler {
  private activeKeys = new Set<string>();
  private keyOrder: string[] = [];
  private rafId: number | null = null;
  private isRunning = false;
  private onInput: InputCallback | null = null;
  private lastSentDirection: Direction = 'NONE';
  private lastSendTime = 0;
  private bombQueued = false;
  private spaceHandled = false;

  // Tần suất kiểm tra và gửi vector di chuyển liên tục trong 60 FPS loop (ms)
  private readonly STREAM_INTERVAL_MS = 60;

  constructor() {
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleBlur = this.handleBlur.bind(this);
    this.loop = this.loop.bind(this);
  }

  /**
   * Bắt đầu lắng nghe phím và khởi động Game Loop 60 FPS (requestAnimationFrame)
   */
  public start(callback: InputCallback) {
    if (this.isRunning) return;
    this.isRunning = true;
    this.onInput = callback;
    this.activeKeys.clear();
    this.keyOrder = [];
    this.lastSentDirection = 'NONE';
    this.lastSendTime = 0;
    this.bombQueued = false;
    this.spaceHandled = false;

    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp, { passive: false });
    window.addEventListener('blur', this.handleBlur);

    this.rafId = requestAnimationFrame(this.loop);
  }

  /**
   * Dừng lắng nghe phím và hủy animation frame
   */
  public stop() {
    this.isRunning = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);

    // Gửi tín hiệu dừng nếu trước đó đang di chuyển
    if (this.lastSentDirection !== 'NONE' && this.onInput) {
      this.onInput('NONE', false);
    }
    this.activeKeys.clear();
    this.keyOrder = [];
    this.lastSentDirection = 'NONE';
  }

  private handleBlur() {
    this.bombQueued = false;
    this.spaceHandled = false;
    this.activeKeys.clear();
    this.keyOrder = [];
    if (this.lastSentDirection !== 'NONE' && this.onInput) {
      this.lastSentDirection = 'NONE';
      this.onInput('NONE', false);
    }
  }

  private handleKeyDown(e: KeyboardEvent) {
    if (e.code === 'Space' && e.target instanceof HTMLButtonElement) return;
    const controlledKeys = [
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'KeyW',
      'KeyS',
      'KeyA',
      'KeyD',
      'Space',
    ];

    if (!controlledKeys.includes(e.code)) return;
    e.preventDefault();

    if (e.code === 'Space') {
      if (!this.spaceHandled) {
        this.bombQueued = true;
        this.spaceHandled = true;
      }
      return;
    }

    // Thêm phím vào Set và lưu thứ tự phím để ưu tiên phím bấm sau cùng
    if (!this.activeKeys.has(e.code)) {
      this.activeKeys.add(e.code);
      this.keyOrder.push(e.code);
      this.sendDirectionChange();
    }
  }

  private handleKeyUp(e: KeyboardEvent) {
    if (e.code === 'Space') {
      this.spaceHandled = false;
      return;
    }

    // Xóa phím khỏi Set khi người chơi thả phím
    this.activeKeys.delete(e.code);
    this.keyOrder = this.keyOrder.filter((k) => k !== e.code);
    this.sendDirectionChange();
  }

  private sendDirectionChange() {
    const direction = this.getCurrentDirection();
    if (direction !== this.lastSentDirection) this.sendInput(direction, false, performance.now());
  }

  private sendInput(direction: Direction, placeBomb: boolean, timestamp: number) {
    this.onInput?.(direction, placeBomb);
    this.lastSentDirection = direction;
    this.lastSendTime = timestamp;
  }

  /**
   * Tính toán hướng di chuyển dựa trên các phím trong Set
   */
  public getCurrentDirection(): Direction {
    // Ưu tiên phím mới nhất đang được giữ trong Set
    for (let i = this.keyOrder.length - 1; i >= 0; i--) {
      const code = this.keyOrder[i];
      if (this.activeKeys.has(code)) {
        if (code === 'KeyW' || code === 'ArrowUp') return 'UP';
        if (code === 'KeyS' || code === 'ArrowDown') return 'DOWN';
        if (code === 'KeyA' || code === 'ArrowLeft') return 'LEFT';
        if (code === 'KeyD' || code === 'ArrowRight') return 'RIGHT';
      }
    }

    // Fallback nếu Set có phím nhưng order chưa khớp
    if (this.activeKeys.has('KeyW') || this.activeKeys.has('ArrowUp')) return 'UP';
    if (this.activeKeys.has('KeyS') || this.activeKeys.has('ArrowDown')) return 'DOWN';
    if (this.activeKeys.has('KeyA') || this.activeKeys.has('ArrowLeft')) return 'LEFT';
    if (this.activeKeys.has('KeyD') || this.activeKeys.has('ArrowRight')) return 'RIGHT';

    return 'NONE';
  }

  /**
   * Vòng lặp 60 FPS requestAnimationFrame liên tục gửi vector di chuyển
   */
  private loop(timestamp: number) {
    if (!this.isRunning) return;

    const currentDirection = this.getCurrentDirection();
    const shouldPlaceBomb = this.bombQueued;
    if (this.bombQueued) {
      this.bombQueued = false; // Tiêu thụ lệnh đặt bom
    }

    const directionChanged = currentDirection !== this.lastSentDirection;
    const timeSinceLastSend = timestamp - this.lastSendTime;
    const isHolding = currentDirection !== 'NONE' && timeSinceLastSend >= this.STREAM_INTERVAL_MS;

    // Gửi ngay khi đổi hướng, khi đang đè giữ phím liên tục, hoặc khi đặt bom
    if (directionChanged || isHolding || shouldPlaceBomb) {
      this.sendInput(currentDirection, shouldPlaceBomb, timestamp);
    }

    this.rafId = requestAnimationFrame(this.loop);
  }
}

export const inputHandler = new InputHandler();
