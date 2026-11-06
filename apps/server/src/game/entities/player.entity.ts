import { GAME_CONSTANTS, type Direction, type PlayerState } from '@bombarena/shared';

export class PlayerEntity implements PlayerState {
  id: string;
  name: string;
  avatarColor: string;
  x: number;
  y: number;
  direction: Direction;
  isAlive: boolean;
  score: number;
  bombCount: number;
  maxBombs: number;
  bombRange: number;
  speed: number;
  hasShield: boolean;

  // Extended Stats
  hp: number;
  currentHp: number;
  maxHp: number;
  defense: number; // percentage (0 - 80%)
  cdr: number;     // Cooldown reduction %
  luck: number;    // % luck for drops
  coins: number;

  lastMoveTime: number = 0;

  isStunned?: boolean;
  stunExpiresAt?: number;
  isInBush?: boolean;
  isFrozen?: boolean;
  freezeExpiresAt?: number;
  slideVelocity?: { dx: number; dy: number };

  constructor(id: string, name: string, avatarColor: string, x: number, y: number) {
    this.id = id;
    this.name = name;
    this.avatarColor = avatarColor;
    this.x = x;
    this.y = y;
    this.direction = 'NONE';
    this.isAlive = true;
    this.score = 0;
    this.bombCount = 0;
    this.maxBombs = 1;
    this.bombRange = 1;
    this.speed = GAME_CONSTANTS.DEFAULT_SPEED;
    this.hasShield = false;

    this.maxHp = 100;
    this.hp = 100;
    this.currentHp = 100;
    this.defense = 0;
    this.cdr = 0;
    this.luck = 10;
    this.coins = 0;
  }

  /**
   * Nhận sát thương dựa trên chỉ số giáp (defense) và khiên
   * Trả về true nếu người chơi vẫn sống, false nếu tử vong
   */
  takeDamage(baseDamage: number, isPvP: boolean = false): boolean {
    if (!this.isAlive) return false;

    // Khiên chắn hấp thụ toàn bộ 1 lần đánh
    if (this.hasShield) {
      this.hasShield = false;
      return true;
    }

    // Chế độ PvP thuần túy: bom nổ 1 phát chết ngay nếu không có khiên
    if (isPvP) {
      this.hp = 0;
      this.currentHp = 0;
      this.isAlive = false;
      return false;
    }

    // Chế độ PvE: Tính toán giảm sát thương theo giáp
    const reduction = Math.min(0.8, Math.max(0, this.defense / 100));
    const finalDamage = Math.max(5, Math.round(baseDamage * (1 - reduction)));

    this.hp = Math.max(0, this.hp - finalDamage);
    this.currentHp = this.hp;

    if (this.hp <= 0) {
      this.isAlive = false;
      return false;
    }

    return true;
  }

  heal(amount: number): void {
    if (!this.isAlive) return;
    this.hp = Math.min(this.maxHp, this.hp + amount);
    this.currentHp = this.hp;
  }

  addCoins(amount: number): void {
    this.coins += amount;
  }

  spendCoins(amount: number): boolean {
    if (this.coins < amount) return false;
    this.coins -= amount;
    return true;
  }

  applyStun(durationMs: number): void {
    this.isStunned = true;
    this.stunExpiresAt = Date.now() + durationMs;
  }

  applyFreeze(durationMs: number): void {
    this.isFrozen = true;
    this.freezeExpiresAt = Date.now() + durationMs;
  }

  updateStatusEffects(): void {
    const now = Date.now();
    if (this.isStunned && this.stunExpiresAt && now >= this.stunExpiresAt) {
      this.isStunned = false;
      this.stunExpiresAt = undefined;
    }
    if (this.isFrozen && this.freezeExpiresAt && now >= this.freezeExpiresAt) {
      this.isFrozen = false;
      this.freezeExpiresAt = undefined;
    }
  }

  toJSON(): PlayerState {
    return {
      id: this.id,
      name: this.name,
      avatarColor: this.avatarColor,
      x: this.x,
      y: this.y,
      direction: this.direction,
      isAlive: this.isAlive,
      score: this.score,
      bombCount: this.bombCount,
      maxBombs: this.maxBombs,
      bombRange: this.bombRange,
      speed: this.speed,
      hasShield: this.hasShield,
      hp: this.hp,
      currentHp: this.currentHp,
      maxHp: this.maxHp,
      defense: this.defense,
      cdr: this.cdr,
      luck: this.luck,
      coins: this.coins,
      isStunned: this.isStunned,
      stunExpiresAt: this.stunExpiresAt,
      isInBush: this.isInBush,
      isFrozen: this.isFrozen,
      freezeExpiresAt: this.freezeExpiresAt,
      slideVelocity: this.slideVelocity,
    };
  }
}
