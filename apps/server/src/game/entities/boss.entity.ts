import {
  type BossEntity,
  type BossSkill,
  type BossType,
  type CoinDrop,
} from '@bombarena/shared';
import { BotEntity } from './bot.entity';

export abstract class BaseBossEntity extends BotEntity implements BossEntity {
  abstract type: BossType;
  width: number = 2; // Kích thước Boss 2x2 ô
  height: number = 2;
  override defense: number = 20; // 20% giảm sát thương mặc định
  state: 'IDLE' | 'CHASE' | 'ATTACK' | 'SKILL' | 'STUNNED' = 'IDLE';
  currentSkill?: string | null = null;
  skills: BossSkill[] = [];
  rageMode?: boolean = false;
  lastStateChange: number = Date.now();
  ultimateUsed = false;

  constructor(id: string, name: string, x: number, y: number, maxHp: number) {
    super(id, name, '#dc2626', x, y);
    this.maxHp = maxHp;
    this.hp = maxHp;
    this.currentHp = maxHp;
    this.speed = 1.0;
  }

  /**
   * Cập nhật State Machine của Boss
   */
  updateBossStateMachine(
    now: number,
    players: { id: string; x: number; y: number; isAlive: boolean }[],
  ): { action: string; payload?: unknown } | null {
    if (!this.isAlive) return null;

    // Kích hoạt Cuồng nộ (Rage Mode) khi máu dưới 35%
    if (!this.rageMode && this.hp <= this.maxHp * 0.35) {
      this.rageMode = true;
      this.speed *= 1.3;
    }

    if (this.state === 'SKILL' && now - this.lastStateChange < 2300) return null;
    if (this.rageMode && !this.ultimateUsed) {
      this.ultimateUsed = true;
      this.state = 'SKILL';
      this.lastStateChange = now;
      const names = {
        FOREST_KING: 'Tuyệt kỹ · Rễ cây bốn hướng',
        DESERT_SERPENT: 'Tuyệt kỹ · Cát cuốn ngang',
        FROST_GOLEM: 'Tuyệt kỹ · Vòng băng',
        INFERNO_TITAN: 'Tuyệt kỹ · Khe nứt dung nham',
        VOID_OVERLORD: 'Tuyệt kỹ · Vực thẳm',
      };
      this.currentSkill = names[this.type];
      return { action: 'ULTIMATE' };
    }

    // Kiểm tra hồi chiêu và lựa chọn kỹ năng
    for (const skill of this.skills) {
      const cd = this.rageMode ? skill.cooldownMs * 0.7 : skill.cooldownMs;
      if (now - skill.lastUsedAt >= cd) {
        skill.lastUsedAt = now;
        this.state = 'SKILL';
        this.currentSkill = skill.name;
        this.lastStateChange = now;
        return this.executeSkill(skill.id, players);
      }
    }

    // Chuyển về CHASE người chơi gần nhất nếu thời gian skill đã qua
    if (this.state === 'SKILL' && now - this.lastStateChange > 1200) {
      this.state = 'CHASE';
      this.currentSkill = null;
      this.lastStateChange = now;
    }

    return null;
  }

  abstract executeSkill(
    skillId: string,
    players: { id: string; x: number; y: number; isAlive: boolean }[],
  ): { action: string; payload?: unknown } | null;

  generateBossDrops(): CoinDrop[] {
    const drops: CoinDrop[] = [];
    for (let i = 0; i < 5; i++) {
      drops.push({
        id: `boss_coin_${Date.now()}_${i}`,
        x: Math.round(this.x + (Math.random() * 2 - 1)),
        y: Math.round(this.y + (Math.random() * 2 - 1)),
        amount: 30,
      });
    }
    return drops;
  }

  toBossJSON(): BossEntity {
    return {
      id: this.id,
      type: this.type,
      name: this.name,
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
      hp: this.hp,
      maxHp: this.maxHp,
      defense: this.defense,
      speed: this.speed,
      isAlive: this.isAlive,
      state: this.state,
      currentSkill: this.currentSkill,
      skills: this.skills,
      rageMode: this.rageMode,
    };
  }
}

/**
 * 1. Boss 1: Forest King (Wave 5 - Làng Mạc)
 * - Skill 1: Triệu hồi 3 quái nhỏ bảo vệ
 * - Skill 2: Giậm đất gây choáng 1.5s trong bán kính 3 ô
 */
export class ForestKingBoss extends BaseBossEntity {
  override type: BossType = 'FOREST_KING';

  constructor(x: number, y: number) {
    super('boss_forest_king', 'Vua Rừng Rậm (Forest King)', x, y, 500);
    this.skills = [
      { id: 'SUMMON_MINIONS', name: 'Triệu Hồi Tùy Tùng 🌲', cooldownMs: 14000, lastUsedAt: Date.now() - 6000 },
      { id: 'EARTH_STOMP', name: 'Giậm Đất Chấn Động 💥', cooldownMs: 9000, lastUsedAt: Date.now() - 3000 },
    ];
  }

  executeSkill(
    skillId: string,
    players: { id: string; x: number; y: number; isAlive: boolean }[],
  ): { action: string; payload?: unknown } {
    if (skillId === 'SUMMON_MINIONS') {
      return {
        action: 'SPAWN_MINIONS',
        payload: {
          count: 3,
          type: 'MELEE',
          originX: this.x,
          originY: this.y,
        },
      };
    }
    if (skillId === 'EARTH_STOMP') {
      // Choáng người chơi trong bán kính 3 ô
      const stunnedPlayerIds = players
        .filter((p) => p.isAlive && Math.hypot(p.x - this.x, p.y - this.y) <= 3.5)
        .map((p) => p.id);

      return {
        action: 'STUN_PLAYERS',
        payload: {
          playerIds: stunnedPlayerIds,
          durationMs: 1500,
        },
      };
    }
    return { action: 'NONE' };
  }
}

/**
 * 2. Boss 2: Desert Serpent (Wave 10 - Sa Mạc)
 * - Skill 1: Bão cát cuộn trào giảm 50% tầm nhìn HUD trong 5s
 * - Skill 2: Lướt nhanh (Dash) xuyên qua các dãy thùng
 */
export class DesertSerpentBoss extends BaseBossEntity {
  override type: BossType = 'DESERT_SERPENT';

  constructor(x: number, y: number) {
    super('boss_desert_serpent', 'Đại Mãng Xà Sa Mạc (Desert Serpent)', x, y, 800);
    this.skills = [
      { id: 'SANDSTORM', name: 'Bão Cát Cuộn Trào 🌪️', cooldownMs: 16000, lastUsedAt: Date.now() - 8000 },
      { id: 'SERPENT_DASH', name: 'Cú Trườn Tử Thần 🐍', cooldownMs: 8000, lastUsedAt: Date.now() - 2000 },
    ];
  }

  executeSkill(
    skillId: string,
    players: { id: string; x: number; y: number; isAlive: boolean }[],
  ): { action: string; payload?: unknown } {
    if (skillId === 'SANDSTORM') {
      return {
        action: 'TRIGGER_SANDSTORM',
        payload: { durationMs: 5000 },
      };
    }
    if (skillId === 'SERPENT_DASH') {
      // Tìm người chơi gần nhất để dash tới
      const living = players.filter((p) => p.isAlive);
      const target = living.sort((a, b) => Math.hypot(a.x - this.x, a.y - this.y) - Math.hypot(b.x - this.x, b.y - this.y))[0];
      return {
        action: 'DASH',
        payload: {
          targetX: target ? target.x : this.x + 2,
          targetY: target ? target.y : this.y,
          speedMultiplier: 2.5,
        },
      };
    }
    return { action: 'NONE' };
  }
}

/**
 * 3. Boss 3: Frost Golem (Wave 15 - Băng Giá)
 * - Skill 1: Đóng băng toàn bộ bom xung quanh, hoãn nổ +3s
 * - Skill 2: Bắn đạn tuyết gây đóng băng người chơi
 */
export class FrostGolemBoss extends BaseBossEntity {
  override type: BossType = 'FROST_GOLEM';

  constructor(x: number, y: number) {
    super('boss_frost_golem', 'Golem Băng Giá (Frost Golem)', x, y, 1200);
    this.skills = [
      { id: 'FREEZE_BOMBS', name: 'Hàn Băng Tê Liệt ❄️', cooldownMs: 11000, lastUsedAt: Date.now() - 5000 },
      { id: 'SNOW_SHOT', name: 'Đạn Tuyết Vĩnh Cửu 🌨️', cooldownMs: 7000, lastUsedAt: Date.now() - 2000 },
    ];
  }

  executeSkill(
    skillId: string,
    players: { id: string; x: number; y: number; isAlive: boolean }[],
  ): { action: string; payload?: unknown } {
    if (skillId === 'FREEZE_BOMBS') {
      return {
        action: 'FREEZE_NEARBY_BOMBS',
        payload: { radius: 5, delayAddedMs: 3000 },
      };
    }
    if (skillId === 'SNOW_SHOT') {
      // Đóng băng 1 người chơi gần nhất
      const living = players.filter((p) => p.isAlive);
      const target = living[Math.floor(Math.random() * living.length)];
      return {
        action: 'FREEZE_PLAYER',
        payload: {
          targetPlayerId: target ? target.id : null,
          durationMs: 2000,
        },
      };
    }
    return { action: 'NONE' };
  }
}

/**
 * 4. Boss 4: Inferno Titan (Wave 18 - Hỏa Diệm)
 * - Skill 1: Phun lửa hình chữ thập 5x5
 * - Skill 2: Rải bom hẹn giờ ngẫu nhiên
 */
export class InfernoTitanBoss extends BaseBossEntity {
  override type: BossType = 'INFERNO_TITAN';

  constructor(x: number, y: number) {
    super('boss_inferno_titan', 'Khổng Lồ Hỏa Diệm (Inferno Titan)', x, y, 1600);
    this.skills = [
      { id: 'CROSS_FLAME', name: 'Hỏa Diệm Thập Tự 5x5 🔥', cooldownMs: 10000, lastUsedAt: Date.now() - 4000 },
      { id: 'BOMB_RAIN', name: 'Mưa Bom Tử Thần 💣', cooldownMs: 12000, lastUsedAt: Date.now() - 6000 },
    ];
  }

  executeSkill(skillId: string): { action: string; payload?: unknown } {
    if (skillId === 'BOMB_RAIN') return { action: 'INFERNO_BOMB_RAIN' };
    if (skillId !== 'CROSS_FLAME') return { action: 'NONE' };
    return {
      action: 'INFERNO_SPECIAL',
      payload: {
        centerX: Math.round(this.x),
        centerY: Math.round(this.y),
      },
    };
  }
}

/**
 * 5. Final Boss: Void Overlord (Wave 20 - Chúa Tể Hư Không)
 * - Skill 1: Dịch chuyển tức thời đến cạnh 1 người chơi
 * - Skill 2: Bom Nguyên Tử (vùng nổ 80% bản đồ cảnh báo 4s)
 */
export class VoidOverlordBoss extends BaseBossEntity {
  override type: BossType = 'VOID_OVERLORD';

  constructor(x: number, y: number) {
    super('boss_void_overlord', 'Chúa Tể Hư Không (Void Overlord)', x, y, 2500);
    this.skills = [
      { id: 'TELEPORT', name: 'Hư Không Dịch Chuyển 🌌', cooldownMs: 9000, lastUsedAt: Date.now() - 3000 },
      { id: 'NUCLEAR_BOMB', name: 'Đòn Hủy Diệt Nguyên Tử ☢️', cooldownMs: 18000, lastUsedAt: Date.now() - 9000 },
    ];
  }

  executeSkill(
    skillId: string,
    players: { id: string; x: number; y: number; isAlive: boolean }[],
  ): { action: string; payload?: unknown } {
    if (skillId === 'TELEPORT') {
      const living = players.filter((p) => p.isAlive);
      const target = living[Math.floor(Math.random() * living.length)];
      return {
        action: 'TELEPORT_TO_PLAYER',
        payload: {
          targetX: target ? target.x : this.x,
          targetY: target ? target.y : this.y,
        },
      };
    }
    if (skillId === 'NUCLEAR_BOMB') {
      return {
        action: 'TRIGGER_NUCLEAR_WARNING',
        payload: {
          warningMs: 4000,
          radius: 6,
        },
      };
    }
    return { action: 'NONE' };
  }
}
