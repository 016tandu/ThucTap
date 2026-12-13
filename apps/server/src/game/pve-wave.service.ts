import { Injectable } from '@nestjs/common';
import {
  type BiomeType,
  type BossType,
  type MonsterType,
  type PvEPhase,
  type ShopItem,
  type WaveConfig,
} from '@bombarena/shared';
import { Monster } from './entities/monsters.entity';
import {
  BaseBossEntity,
  ForestKingBoss,
  DesertSerpentBoss,
  FrostGolemBoss,
  InfernoTitanBoss,
  VoidOverlordBoss,
} from './entities/boss.entity';
import { PlayerEntity } from './entities/player.entity';

export const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'heal_50',
    name: 'Hồi Máu Cấp Tốc ❤️',
    description: 'Hồi phục ngay 50 Điểm Máu (HP)',
    cost: 30,
    icon: '🧪',
    effect: { type: 'HEAL', value: 50 },
  },
  {
    id: 'max_hp_20',
    name: 'Tăng Máu Tối Đa 💖',
    description: 'Tăng vĩnh viễn +20 Max HP',
    cost: 50,
    icon: '❤️‍🔥',
    effect: { type: 'MAX_HP', value: 20 },
  },
  {
    id: 'armor_alloy',
    name: 'Giáp Hợp Kim 🛡️',
    description: 'Tăng +5% Kháng Sát Thương (Defense)',
    cost: 40,
    icon: '🛡️',
    effect: { type: 'DEFENSE', value: 5 },
  },
  {
    id: 'speed_boots',
    name: 'Giày Băng Đồng 👟',
    description: 'Tăng +1 Tốc Độ Di Chuyển',
    cost: 35,
    icon: '⚡',
    effect: { type: 'SPEED', value: 1 },
  },
  {
    id: 'fast_fuse',
    name: 'Kíp Nổ Nhanh 💣',
    description: 'Giảm -10% Thời Gian Đếm Ngược Nổ Bom',
    cost: 45,
    icon: '⏱️',
    effect: { type: 'BOMB_SPEED', value: 10 },
  },
  {
    id: 'cdr_tonic',
    name: 'Thuốc Bổ Trợ ⏳',
    description: 'Tăng +10% Giảm Thời Gian Hồi Chiêu (CDR)',
    cost: 50,
    icon: '🔮',
    effect: { type: 'CDR', value: 10 },
  },
];

@Injectable()
export class PvEWaveService {
  /**
   * Cấu hình chi tiết 20 Waves & 5 Bosses
   */
  getWaveConfig(wave: number): WaveConfig {
    let biome: BiomeType = 'VILLAGE';
    if (wave >= 6 && wave <= 10) biome = 'DESERT';
    else if (wave >= 11 && wave <= 15) biome = 'ICE';
    else if (wave >= 16 && wave <= 18) biome = 'DESERT';
    else if (wave >= 19) biome = 'ICE';

    let boss: BossType | undefined = undefined;
    let monstersToSpawn: { type: MonsterType; count: number }[] = [];

    switch (wave) {
      case 1:
        monstersToSpawn = [{ type: 'MELEE', count: 2 }];
        break;
      case 2:
        monstersToSpawn = [{ type: 'MELEE', count: 6 }];
        break;
      case 3:
        monstersToSpawn = [{ type: 'MELEE', count: 8 }];
        break;
      case 4:
        monstersToSpawn = [{ type: 'MELEE', count: 10 }];
        break;
      case 5:
        // Boss 1 - Forest King
        boss = 'FOREST_KING';
        monstersToSpawn = [{ type: 'MELEE', count: 3 }];
        break;
      case 6:
        monstersToSpawn = [{ type: 'RANGED', count: 5 }, { type: 'SPEED', count: 3 }];
        break;
      case 7:
        monstersToSpawn = [{ type: 'RANGED', count: 6 }, { type: 'SPEED', count: 4 }];
        break;
      case 8:
        monstersToSpawn = [{ type: 'RANGED', count: 8 }, { type: 'SPEED', count: 5 }];
        break;
      case 9:
        monstersToSpawn = [{ type: 'RANGED', count: 9 }, { type: 'SPEED', count: 6 }];
        break;
      case 10:
        // Boss 2 - Desert Serpent
        boss = 'DESERT_SERPENT';
        monstersToSpawn = [{ type: 'SPEED', count: 4 }];
        break;
      case 11:
        monstersToSpawn = [{ type: 'TANK', count: 4 }, { type: 'KAMIKAZE', count: 4 }];
        break;
      case 12:
        monstersToSpawn = [{ type: 'TANK', count: 6 }, { type: 'KAMIKAZE', count: 5 }];
        break;
      case 13:
        monstersToSpawn = [{ type: 'TANK', count: 7 }, { type: 'KAMIKAZE', count: 6 }];
        break;
      case 14:
        monstersToSpawn = [{ type: 'TANK', count: 8 }, { type: 'KAMIKAZE', count: 8 }];
        break;
      case 15:
        // Boss 3 - Frost Golem
        boss = 'FROST_GOLEM';
        monstersToSpawn = [{ type: 'TANK', count: 3 }];
        break;
      case 16:
        monstersToSpawn = [{ type: 'ELITE', count: 4 }, { type: 'KAMIKAZE', count: 4 }];
        break;
      case 17:
        monstersToSpawn = [{ type: 'ELITE', count: 6 }, { type: 'RANGED', count: 6 }];
        break;
      case 18:
        // Boss 4 - Inferno Titan
        boss = 'INFERNO_TITAN';
        monstersToSpawn = [{ type: 'KAMIKAZE', count: 6 }];
        break;
      case 19:
        monstersToSpawn = [{ type: 'ELITE', count: 8 }, { type: 'TANK', count: 6 }];
        break;
      case 20:
      default:
        // Final Boss - Void Overlord
        boss = 'VOID_OVERLORD';
        monstersToSpawn = [{ type: 'ELITE', count: 4 }];
        break;
    }

    const totalMonsters = monstersToSpawn.reduce((sum, item) => sum + item.count, 0);

    return {
      waveNumber: wave,
      biome,
      totalMonsters,
      monstersToSpawn,
      boss,
      spawnIntervalMs: 1000,
    };
  }

  /**
   * Khởi tạo quái vật cho 1 Wave
   */
  spawnMonstersForWave(
    waveConfig: WaveConfig,
    emptyPositions: { x: number; y: number }[],
  ): Monster[] {
    const monsters: Monster[] = [];
    let posIdx = 0;

    for (const group of waveConfig.monstersToSpawn) {
      for (let i = 0; i < group.count; i++) {
        if (posIdx >= emptyPositions.length) return monsters;
        const pos = emptyPositions[posIdx++];
        monsters.push(
          new Monster(
            `monster_${waveConfig.waveNumber}_${group.type}_${i}_${Math.random().toString(36).substr(2, 4)}`,
            group.type,
            pos.x,
            pos.y,
          ),
        );
      }
    }

    return monsters;
  }

  /**
   * Khởi tạo Boss thực thể nếu có trong Wave
   */
  spawnBossForWave(bossType: BossType, spawnX: number, spawnY: number): BaseBossEntity | null {
    switch (bossType) {
      case 'FOREST_KING':
        return new ForestKingBoss(spawnX, spawnY);
      case 'DESERT_SERPENT':
        return new DesertSerpentBoss(spawnX, spawnY);
      case 'FROST_GOLEM':
        return new FrostGolemBoss(spawnX, spawnY);
      case 'INFERNO_TITAN':
        return new InfernoTitanBoss(spawnX, spawnY);
      case 'VOID_OVERLORD':
        return new VoidOverlordBoss(spawnX, spawnY);
      default:
        return null;
    }
  }

  /**
   * Mua vật phẩm tại Cửa Hàng Inter-Wave
   */
  processShopPurchase(
    player: PlayerEntity,
    itemId: string,
  ): { success: boolean; message: string; updatedStats?: Partial<PlayerEntity> } {
    const item = SHOP_ITEMS.find((it) => it.id === itemId);
    if (!item) {
      return { success: false, message: 'Vật phẩm không tồn tại trong danh mục Cửa hàng!' };
    }
    if (item.effect.type === 'HEAL' && player.hp >= player.maxHp) {
      return { success: false, message: 'Máu đã đầy. Xu của bạn được giữ lại.' };
    }

    if (!player.spendCoins(item.cost)) {
      return {
        success: false,
        message: `Không đủ Xu! Cần ${item.cost} Xu (Hiện có ${player.coins} Xu).`,
      };
    }

    // Áp dụng hiệu ứng
    switch (item.effect.type) {
      case 'HEAL':
        player.heal(item.effect.value);
        break;
      case 'MAX_HP':
        player.maxHp += item.effect.value;
        player.heal(item.effect.value);
        break;
      case 'DEFENSE':
        player.defense = Math.min(80, player.defense + item.effect.value);
        break;
      case 'SPEED':
        player.speed = Math.min(8, player.speed + item.effect.value);
        break;
      case 'BOMB_SPEED':
        // Giảm thời gian nổ qua CDR
        player.cdr = Math.min(60, player.cdr + item.effect.value);
        break;
      case 'CDR':
        player.cdr = Math.min(60, player.cdr + item.effect.value);
        break;
    }

    return {
      success: true,
      message: `Mua thành công ${item.name}!`,
      updatedStats: {
        hp: player.hp,
        maxHp: player.maxHp,
        defense: player.defense,
        speed: player.speed,
        cdr: player.cdr,
        coins: player.coins,
      },
    };
  }
}
