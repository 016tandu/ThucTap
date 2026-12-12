import {
  type Direction,
  type MonsterEntity,
  type MonsterType,
  type CoinDrop,
} from '@bombarena/shared';

export class Monster implements MonsterEntity {
  id: string;
  type: MonsterType;
  name: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  isAlive: boolean;
  damage: number;
  attackCooldown: number;
  lastAttackAt: number;
  nextMoveAt = 0;
  attackCue?: MonsterEntity['attackCue'];
  direction: Direction;

  constructor(id: string, type: MonsterType, x: number, y: number) {
    this.id = id;
    this.type = type;
    this.x = x;
    this.y = y;
    this.isAlive = true;
    this.direction = 'DOWN';
    this.lastAttackAt = 0;

    switch (type) {
      case 'MELEE':
        this.name = 'Yêu Tinh Rừng (Melee)';
        this.maxHp = 60;
        this.damage = 15;
        this.speed = 1.0;
        this.attackCooldown = 1000;
        break;
      case 'RANGED':
        this.name = 'Xạ Thủ Cát (Ranged)';
        this.maxHp = 45;
        this.damage = 12;
        this.speed = 0.9;
        this.attackCooldown = 1500;
        break;
      case 'SPEED':
        this.name = 'Báo Cát (Speed)';
        this.maxHp = 40;
        this.damage = 10;
        this.speed = 1.6;
        this.attackCooldown = 800;
        break;
      case 'KAMIKAZE':
        this.name = 'Quái Bom Tự Sát (Kamikaze)';
        this.maxHp = 35;
        this.damage = 45;
        this.speed = 1.4;
        this.attackCooldown = 500;
        break;
      case 'TANK':
        this.name = 'Người Đá Băng (Tank)';
        this.maxHp = 140;
        this.damage = 25;
        this.speed = 0.7;
        this.attackCooldown = 1200;
        break;
      case 'ELITE':
        this.name = 'Chiến Binh Tinh Anh (Elite)';
        this.maxHp = 180;
        this.damage = 30;
        this.speed = 1.2;
        this.attackCooldown = 900;
        break;
    }
    this.hp = this.maxHp;
  }

  takeDamage(amount: number): boolean {
    this.hp = Math.max(0, this.hp - amount);
    if (this.hp <= 0) {
      this.isAlive = false;
      return false;
    }
    return true;
  }

  /**
   * Tính toán rớt Xu / Quà khi bị tiêu diệt
   */
  generateDrops(luckPercent: number): CoinDrop[] {
    const drops: CoinDrop[] = [];
    const baseCoins = {
      MELEE: 5,
      RANGED: 8,
      SPEED: 10,
      KAMIKAZE: 12,
      TANK: 20,
      ELITE: 35,
    }[this.type];

    // Tỉ lệ rớt thêm dựa theo luck
    const bonus = Math.random() < luckPercent / 100 ? 10 : 0;
    drops.push({
      id: `coin_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      x: Math.round(this.x),
      y: Math.round(this.y),
      amount: baseCoins + bonus,
    });

    return drops;
  }

  toJSON(): MonsterEntity {
    return {
      id: this.id,
      type: this.type,
      name: this.name,
      x: this.x,
      y: this.y,
      hp: this.hp,
      maxHp: this.maxHp,
      speed: this.speed,
      isAlive: this.isAlive,
      damage: this.damage,
      attackCooldown: this.attackCooldown,
      lastAttackAt: this.lastAttackAt,
      direction: this.direction,
      attackCue: this.attackCue,
    };
  }
}
