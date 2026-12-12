import { drawBossArt } from './BossArt';
import {
  GAME_CONSTANTS,
  isBossHazardTile,
  type BossWarning,
  TileType,
  type BiomeType,
  type BossEntity,
  type MonsterEntity,
  type CoinDrop,
} from '@bombarena/shared';

export interface TerrainEffect {
  isInBush: boolean;
  isInQuicksand: boolean;
  isOnIce: boolean;
}

export class TilemapManager {
  private tileSize = GAME_CONSTANTS.TILE_SIZE;
  private animationTimer: number = 0;
  private staticMap?: HTMLCanvasElement;
  private mapSource?: number[][];
  private cachedBiome?: BiomeType;

  public update(deltaTime: number) {
    this.animationTimer += deltaTime;
  }

  /**
   * Xác định hiệu ứng địa hình tại vị trí toạ độ ô (x, y)
   */
  public getTerrainEffect(x: number, y: number, map: number[][]): TerrainEffect {
    const tileX = Math.round(x);
    const tileY = Math.round(y);

    if (tileY < 0 || tileY >= map.length || tileX < 0 || tileX >= (map[0]?.length || 0)) {
      return { isInBush: false, isInQuicksand: false, isOnIce: false };
    }

    const tile = map[tileY][tileX];
    return {
      isInBush: tile === TileType.BUSH,
      isInQuicksand: tile === TileType.QUICKSAND,
      isOnIce: tile === TileType.ICE_SLIDE,
    };
  }

  /**
   * Vẽ toàn bộ bản đồ theo Biome (VILLAGE, DESERT, ICE)
   */
  public drawMap(
    ctx: CanvasRenderingContext2D,
    map: number[][],
    biome: BiomeType = 'VILLAGE',
  ) {
    if (this.mapSource !== map) {
      const previous = this.mapSource;
      const matches = previous && this.cachedBiome === biome && previous.length === map.length &&
        map.every((row, y) => row.length === previous[y].length &&
          row.every((tile, x) => tile === previous[y][x]));
      if (!matches) this.cacheMap(map, biome, this.cachedBiome === biome ? previous : undefined);
      this.mapSource = map;
    } else if (this.cachedBiome !== biome) {
      this.cacheMap(map, biome);
    }

    if (this.staticMap) ctx.drawImage(this.staticMap, 0, 0);
  }

  private cacheMap(map: number[][], biome: BiomeType, previous?: number[][]) {
    const height = map.length;
    const width = map[0]?.length || 0;
    const canvas = this.staticMap ?? document.createElement('canvas');
    if (canvas.width !== width * this.tileSize || canvas.height !== height * this.tileSize) {
      canvas.width = width * this.tileSize;
      canvas.height = height * this.tileSize;
      previous = undefined;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    this.staticMap = canvas;
    this.cachedBiome = biome;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const tile = map[y][x];
        if (previous?.[y]?.[x] === tile) continue;
        const px = x * this.tileSize;
        const py = y * this.tileSize;

        // 1. Vẽ sàn nền cơ sở theo Biome
        this.drawFloorTile(ctx, px, py, x, y, biome);

        // 2. Vẽ ô địa hình đặc thù
        if (tile === TileType.HARD_WALL) {
          this.drawHardWall(ctx, px, py, biome);
        } else if (tile === TileType.SOFT_BOX) {
          this.drawSoftBox(ctx, px, py, biome);
        } else if (tile === TileType.BUSH) {
          this.drawBush(ctx, px, py);
        } else if (tile === TileType.QUICKSAND) {
          this.drawQuicksand(ctx, px, py);
        } else if (tile === TileType.ICE_SLIDE) {
          this.drawIceSlide(ctx, px, py);
        }
      }
    }
  }

  private drawFloorTile(
    ctx: CanvasRenderingContext2D,
    px: number,
    py: number,
    x: number,
    y: number,
    biome: BiomeType,
  ) {
    const isAlt = (x + y) % 2 === 0;

    switch (biome) {
      case 'DESERT': {
        // Cát sa mạc ấm áp
        ctx.fillStyle = isAlt ? '#d97706' : '#c26a05';
        ctx.fillRect(px, py, this.tileSize, this.tileSize);

        // Gợn sóng cát
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(px + 24, py + 24, 18, 0.2, 1.2);
        ctx.stroke();
        break;
      }
      case 'ICE': {
        // Băng tuyết huyền ảo
        ctx.fillStyle = isAlt ? '#0f2942' : '#0a1d30';
        ctx.fillRect(px, py, this.tileSize, this.tileSize);

        // Hoa tuyết nhỏ
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(px + (x % 3) * 12 + 6, py + (y % 3) * 12 + 6, 2, 2);
        break;
      }
      case 'VILLAGE':
      default: {
        // Đồng cỏ làng mạc xanh mướt
        ctx.fillStyle = isAlt ? '#1e3f20' : '#173319';
        ctx.fillRect(px, py, this.tileSize, this.tileSize);

        // Đốm cỏ tự nhiên
        ctx.fillStyle = '#2d5a27';
        ctx.fillRect(px + 8, py + 12, 3, 4);
        ctx.fillRect(px + 32, py + 28, 3, 5);
        break;
      }
    }

    // Viền phân tách ô nhẹ nhàng
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px, py, this.tileSize, this.tileSize);
  }

  private drawHardWall(
    ctx: CanvasRenderingContext2D,
    px: number,
    py: number,
    biome: BiomeType,
  ) {
    const s = this.tileSize;

    if (biome === 'DESERT') {
      // Đá kim tự tháp sa mạc
      ctx.fillStyle = '#78350f';
      ctx.fillRect(px + 1, py + 1, s - 2, s - 2);

      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.moveTo(px + s / 2, py + 4);
      ctx.lineTo(px + s - 4, py + s - 4);
      ctx.lineTo(px + 4, py + s - 4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.moveTo(px + s / 2, py + 10);
      ctx.lineTo(px + s - 10, py + s - 8);
      ctx.lineTo(px + 10, py + s - 8);
      ctx.closePath();
      ctx.fill();
    } else if (biome === 'ICE') {
      // Khối tảng băng xanh nguyên khối
      ctx.fillStyle = '#0369a1';
      ctx.fillRect(px + 1, py + 1, s - 2, s - 2);

      // Tinh thể pha lê lấp lánh
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(px + s / 2, py + 4);
      ctx.lineTo(px + s - 4, py + s / 2);
      ctx.lineTo(px + s / 2, py + s - 4);
      ctx.lineTo(px + 4, py + s / 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.moveTo(px + s / 2, py + 12);
      ctx.lineTo(px + s - 12, py + s / 2);
      ctx.lineTo(px + s / 2, py + s - 12);
      ctx.lineTo(px + 12, py + s / 2);
      ctx.closePath();
      ctx.fill();
    } else {
      // Làng mạc: Cột đá cổ kính
      ctx.fillStyle = '#334155';
      ctx.fillRect(px + 1, py + 1, s - 2, s - 2);

      ctx.fillStyle = '#475569';
      ctx.fillRect(px + 3, py + 3, s - 6, (s - 6) / 2);

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(px + 6, py + 6, s - 12, s - 12);

      ctx.fillStyle = '#22c55e'; // rêu xanh bám trên đá
      ctx.beginPath();
      ctx.arc(px + 12, py + 12, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawSoftBox(
    ctx: CanvasRenderingContext2D,
    px: number,
    py: number,
    biome: BiomeType,
  ) {
    const s = this.tileSize;

    if (biome === 'DESERT') {
      // Hũ gốm sa mạc / khối đất sét nung
      ctx.fillStyle = '#b45309';
      ctx.fillRect(px + 2, py + 2, s - 4, s - 4);

      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(px + 6, py + 6, s - 12, s - 12);

      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 8, py + 8, s - 16, s - 16);
    } else if (biome === 'ICE') {
      // Khối tuyết nén / Hộp băng
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(px + 2, py + 2, s - 4, s - 4);

      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(px + 5, py + 5, s - 10, s - 10);

      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + 6, py + 6);
      ctx.lineTo(px + s - 6, py + s - 6);
      ctx.moveTo(px + s - 6, py + 6);
      ctx.lineTo(px + 6, py + s - 6);
      ctx.stroke();
    } else {
      // Thùng gỗ làng mạc
      ctx.fillStyle = '#854d0e';
      ctx.fillRect(px + 2, py + 2, s - 4, s - 4);

      ctx.fillStyle = '#a16207';
      ctx.fillRect(px + 4, py + 4, s - 8, s - 8);

      ctx.strokeStyle = '#713f12';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px + 4, py + 4);
      ctx.lineTo(px + s - 4, py + s - 4);
      ctx.moveTo(px + s - 4, py + 4);
      ctx.lineTo(px + 4, py + s - 4);
      ctx.stroke();
    }
  }

  /**
   * Bụi Cây (Village): Ẩn nấp nhân vật
   */
  private drawBush(ctx: CanvasRenderingContext2D, px: number, py: number) {
    const s = this.tileSize;
    const sway = Math.sin(this.animationTimer * 3 + px) * 1.5;

    ctx.save();
    ctx.translate(sway, 0);

    // Bóng bụi cây
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.ellipse(px + s / 2, py + s - 6, s / 2 - 4, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lá cây nhiều lớp
    ctx.fillStyle = '#14532d';
    ctx.beginPath();
    ctx.arc(px + s / 2, py + s / 2 + 4, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(px + 16, py + 20, 14, 0, Math.PI * 2);
    ctx.arc(px + 32, py + 22, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(px + 24, py + 16, 11, 0, Math.PI * 2);
    ctx.fill();

    // Điểm nhấn quả dại đỏ
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(px + 18, py + 18, 2.5, 0, Math.PI * 2);
    ctx.arc(px + 28, py + 24, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Cát Lầy (Desert): Xoáy cát giảm tốc 20%
   */
  private drawQuicksand(ctx: CanvasRenderingContext2D, px: number, py: number) {
    const s = this.tileSize;
    const rot = (this.animationTimer * 1.8) % (Math.PI * 2);

    ctx.save();
    ctx.translate(px + s / 2, py + s / 2);

    // Vùng trũng cát sẫm
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.arc(0, 0, s / 2 - 2, 0, Math.PI * 2);
    ctx.fill();

    // Vòng xoáy xoay
    ctx.rotate(rot);
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 1.3);
    ctx.stroke();

    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 1.4);
    ctx.stroke();

    // Tâm xoáy hút sâu
    ctx.fillStyle = '#291002';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /**
   * Mặt Băng (Ice Slide): Trượt thêm quán tính
   */
  private drawIceSlide(ctx: CanvasRenderingContext2D, px: number, py: number) {
    const s = this.tileSize;

    // Mặt băng bóng loáng
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(px + 1, py + 1, s - 2, s - 2);

    ctx.fillStyle = '#38bdf8';
    ctx.globalAlpha = 0.6;
    ctx.fillRect(px + 3, py + 3, s - 6, s - 6);
    ctx.globalAlpha = 1.0;

    // Vệt trượt phản chiếu ánh sáng lấp lánh
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px + 6, py + 10);
    ctx.lineTo(px + s - 6, py + 18);
    ctx.moveTo(px + 12, py + 28);
    ctx.lineTo(px + s - 10, py + 36);
    ctx.stroke();
  }

  /**
   * Vẽ Quái Thường (Minions)
   */
  public drawMonsters(ctx: CanvasRenderingContext2D, monsters: MonsterEntity[],
    position: (monster: MonsterEntity) => { x: number; y: number }) {
    for (const monster of monsters) {
      const cue = monster.isAlive ? monster.attackCue : undefined;
      if (!cue) continue;
      const size = this.tileSize;
      ctx.save();
      ctx.strokeStyle = '#fbbf24';
      ctx.fillStyle = 'rgba(251, 113, 43, .28)';
      ctx.lineWidth = 2;
      const offsets = monster.type === 'KAMIKAZE' ? [[0, 0], [0, -1], [0, 1], [-1, 0], [1, 0]] : [[0, 0]];
      for (const [dx, dy] of offsets) {
        const x = (cue.x + dx) * size;
        const y = (cue.y + dy) * size;
        ctx.fillRect(x, y, size, size);
        ctx.strokeRect(x + 2, y + 2, size - 4, size - 4);
      }
      ctx.restore();
    }
    for (const m of monsters) {
      if (!m.isAlive) continue;

      const { x, y } = position(m);
      const px = x * this.tileSize;
      const py = y * this.tileSize;
      const radius = this.tileSize / 2 - 6;

      ctx.save();
      ctx.translate(px + this.tileSize / 2, py + this.tileSize / 2);

      // Thân quái vật theo chủng loại
      let bodyColor = '#ef4444';
      let icon = '👾';

      switch (m.type) {
        case 'MELEE':
          bodyColor = '#dc2626';
          icon = '👹';
          break;
        case 'RANGED':
          bodyColor = '#9333ea';
          icon = '🏹';
          break;
        case 'SPEED':
          bodyColor = '#eab308';
          icon = '⚡';
          break;
        case 'KAMIKAZE':
          bodyColor = '#f97316';
          icon = '💣';
          break;
        case 'TANK':
          bodyColor = '#475569';
          icon = '🛡️';
          break;
        case 'ELITE':
          bodyColor = '#8b5cf6';
          icon = '👑';
          break;
      }

      // Vòng tròn thân quái
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();

      // Viền quái
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Icon quái
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(icon, 0, 1);

      // Thanh máu nhỏ trên đầu quái
      const hpPct = Math.max(0, m.hp / m.maxHp);
      const barW = 28;
      const barH = 4;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(-barW / 2, -radius - 8, barW, barH);
      ctx.fillStyle = hpPct > 0.4 ? '#22c55e' : '#ef4444';
      ctx.fillRect(-barW / 2, -radius - 8, barW * hpPct, barH);

      ctx.restore();
    }
  }

  /**
   * Vẽ Boss Độc Đáo (Boss Entity)
   */
  public drawBoss(ctx: CanvasRenderingContext2D, boss: BossEntity, reducedMotion: boolean) {
    if (!boss.isAlive) return;
    const width = boss.width * this.tileSize;
    const height = boss.height * this.tileSize;
    ctx.save();
    ctx.translate(boss.x * this.tileSize, boss.y * this.tileSize);
    ctx.save();
    ctx.scale(width / 100, height / 100);
    drawBossArt(ctx, boss, reducedMotion ? 0 : this.animationTimer);
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#101624';
    ctx.lineWidth = 4;
    ctx.strokeText(boss.name, width / 2, -8);
    ctx.fillText(boss.name, width / 2, -8);
    if (boss.currentSkill) {
      ctx.fillStyle = '#ffe29b';
      ctx.strokeText(boss.currentSkill, width / 2, height + 12);
      ctx.fillText(boss.currentSkill, width / 2, height + 12);
    }
    ctx.restore();
  }

  /**
   * Vẽ Xu Rớt (Coin Drops)
   */
  public drawCoinDrops(ctx: CanvasRenderingContext2D, coins: CoinDrop[]) {
    for (const c of coins) {
      const px = c.x * this.tileSize + this.tileSize / 2;
      const py = c.y * this.tileSize + this.tileSize / 2;
      const floatY = Math.sin(this.animationTimer * 6 + c.x) * 3;

      ctx.save();
      ctx.translate(px, py + floatY);

      // Đồng xu vàng óng ánh
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#713f12';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('$', 0, 1);

      ctx.restore();
    }
  }

  /**
   * Vẽ Cảnh Báo Bom Nguyên Tử (Void Overlord)
   */
  public drawNuclearWarning(
    ctx: CanvasRenderingContext2D,
    warning: BossWarning,
  ) {
    const px = warning.x * this.tileSize + this.tileSize / 2;
    const py = warning.y * this.tileSize + this.tileSize / 2;
    const timeLeft = Math.max(0, warning.explodeAt - Date.now());
    const pulse = (Math.sin(this.animationTimer * 12) + 1) / 2;

    ctx.save();
    ctx.fillStyle = `rgba(239, 68, 68, ${0.15 + pulse * 0.2})`;
    ctx.strokeStyle = 'rgba(252, 165, 165, 0.7)';
    for (let y = Math.max(0, warning.y - warning.radius); y <= Math.min(GAME_CONSTANTS.MAP_HEIGHT - 1, warning.y + warning.radius); y++) {
      for (let x = Math.max(0, warning.x - warning.radius); x <= Math.min(GAME_CONSTANTS.MAP_WIDTH - 1, warning.x + warning.radius); x++) {
        if (!isBossHazardTile(warning, x, y)) continue;
        ctx.fillRect(x * this.tileSize, y * this.tileSize, this.tileSize, this.tileSize);
        ctx.strokeRect(x * this.tileSize + 2, y * this.tileSize + 2, this.tileSize - 4, this.tileSize - 4);
      }
    }

    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = '#f87171';
    ctx.textAlign = 'center';
    ctx.fillText(`Rời vùng đỏ · ${(timeLeft / 1000).toFixed(1)}s`, px, py);
    ctx.restore();
  }

  /**
   * Vẽ Hiệu Ứng Bão Cát (Desert Serpent Sandstorm)
   */
  public drawSandstormOverlay(ctx: CanvasRenderingContext2D, width: number, height: number) {
    ctx.save();
    ctx.fillStyle = 'rgba(217, 119, 6, 0.23)';
    ctx.fillRect(0, 0, width, height);

    // Hạt cát bay ngang màn hình
    ctx.fillStyle = 'rgba(254, 240, 138, 0.6)';
    for (let i = 0; i < 40; i++) {
      const rx = (i * 37 + this.animationTimer * 200) % width;
      const ry = (i * 29) % height;
      ctx.fillRect(rx, ry, 6, 2);
    }
    ctx.restore();
  }
}

export const tilemapManager = new TilemapManager();
