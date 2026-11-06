import {
  GAME_CONSTANTS,
  TileType,
  type Direction,
  type PlayerInputPayload,
  type BombState,
} from '@bombarena/shared';

export interface GameStateForAI {
  map: number[][];
  bombs: BombState[];
  players: { id: string; x: number; y: number; isAlive: boolean }[];
  currentTick: number;
}

export class AiBotService {
  /**
   * 1. Tính toán ma trận Danger Map (các ô nằm trong tầm nổ chữ thập của tất cả bom đang đếm ngược)
   */
  public static getDangerMap(map: number[][], bombs: BombState[]): boolean[][] {
    const height = map.length;
    const width = map[0]?.length || 0;
    const danger: boolean[][] = Array.from({ length: height }, () => Array(width).fill(false));

    const directions = [
      { dx: 0, dy: -1 }, // UP
      { dx: 0, dy: 1 },  // DOWN
      { dx: -1, dy: 0 }, // LEFT
      { dx: 1, dy: 0 },  // RIGHT
    ];

    for (const bomb of bombs) {
      const bx = Math.round(bomb.x);
      const by = Math.round(bomb.y);

      if (by >= 0 && by < height && bx >= 0 && bx < width) {
        danger[by][bx] = true;
      }

      for (const dir of directions) {
        for (let r = 1; r <= bomb.range; r++) {
          const cx = bx + dir.dx * r;
          const cy = by + dir.dy * r;

          if (cx < 0 || cx >= width || cy < 0 || cy >= height) break;

          const tile = map[cy][cx];
          if (tile === TileType.HARD_WALL) break;

          danger[cy][cx] = true;

          // Vụ nổ dừng lại khi gặp thùng gỗ
          if (tile === TileType.SOFT_BOX) break;
        }
      }
    }

    return danger;
  }

  /**
   * 2. Quy tắc Né bom (Ưu tiên 1): BFS tìm đường đến ô an toàn gần nhất (danger === false)
   */
  public static findEscapeDirection(
    botX: number,
    botY: number,
    map: number[][],
    bombs: BombState[],
    dangerMap: boolean[][],
  ): Direction {
    const width = map[0]?.length || GAME_CONSTANTS.MAP_WIDTH;
    const height = map.length || GAME_CONSTANTS.MAP_HEIGHT;
    const startX = Math.round(botX);
    const startY = Math.round(botY);

    // Nếu ô hiện tại đã an toàn, không cần né
    if (!dangerMap[startY]?.[startX]) {
      return 'NONE';
    }

    const queue: { x: number; y: number; firstDir: Direction }[] = [];
    const visited = Array.from({ length: height }, () => Array(width).fill(false));
    visited[startY][startX] = true;

    const moves: { dx: number; dy: number; dir: Direction }[] = [
      { dx: 0, dy: -1, dir: 'UP' },
      { dx: 0, dy: 1, dir: 'DOWN' },
      { dx: -1, dy: 0, dir: 'LEFT' },
      { dx: 1, dy: 0, dir: 'RIGHT' },
    ];

    // Thêm các ô lân cận hợp lệ vào queue
    for (const move of moves) {
      const nx = startX + move.dx;
      const ny = startY + move.dy;

      if (this.canStep(nx, ny, map, bombs, startX, startY)) {
        visited[ny][nx] = true;
        // Nếu ô lân cận an toàn ngay lập tức, đi luôn!
        if (!dangerMap[ny][nx]) {
          return move.dir;
        }
        queue.push({ x: nx, y: ny, firstDir: move.dir });
      }
    }

    // BFS tìm ô an toàn sâu hơn
    while (queue.length > 0) {
      const current = queue.shift()!;

      if (!dangerMap[current.y][current.x]) {
        return current.firstDir;
      }

      for (const move of moves) {
        const nx = current.x + move.dx;
        const ny = current.y + move.dy;

        if (this.canStep(nx, ny, map, bombs, startX, startY) && !visited[ny][nx]) {
          visited[ny][nx] = true;
          if (!dangerMap[ny][nx]) {
            return current.firstDir;
          }
          queue.push({ x: nx, y: ny, firstDir: current.firstDir });
        }
      }
    }

    // Nếu không tìm được ô an toàn hoàn toàn, ưu tiên di chuyển sang ô có thể đi để thoát góc kẹt
    for (const move of moves) {
      const nx = startX + move.dx;
      const ny = startY + move.dy;
      if (this.canStep(nx, ny, map, bombs, startX, startY)) {
        return move.dir;
      }
    }

    return 'NONE';
  }

  /**
   * 3. Quy tắc Đặt bom an toàn (Ưu tiên 2): Kiểm tra xem có đường lui an toàn sau khi đặt bom không
   */
  public static canSafelyEscapeAfterBomb(
    botX: number,
    botY: number,
    bombRange: number,
    map: number[][],
    existingBombs: BombState[],
  ): boolean {
    const startX = Math.round(botX);
    const startY = Math.round(botY);
    const width = map[0]?.length || GAME_CONSTANTS.MAP_WIDTH;
    const height = map.length || GAME_CONSTANTS.MAP_HEIGHT;

    // Giả lập đặt quả bom mới tại vị trí Bot
    const simulatedBomb: BombState = {
      id: 'sim_bomb',
      ownerId: 'sim_bot',
      x: startX,
      y: startY,
      range: bombRange,
      plantedAt: Date.now(),
      explodeAt: Date.now() + 2500,
    };

    const simulatedBombs = [...existingBombs, simulatedBomb];
    const simDangerMap = this.getDangerMap(map, simulatedBombs);

    // BFS từ ô đặt bom xem có ít nhất 1 ô thoát ra ngoài vùng nguy hiểm không
    const queue: { x: number; y: number }[] = [];
    const visited = Array.from({ length: height }, () => Array(width).fill(false));
    visited[startY][startX] = true;

    const moves = [
      { dx: 0, dy: -1 },
      { dx: 0, dy: 1 },
      { dx: -1, dy: 0 },
      { dx: 1, dy: 0 },
    ];

    // Thử bước ra các ô xung quanh quả bom mới
    for (const move of moves) {
      const nx = startX + move.dx;
      const ny = startY + move.dy;

      // Không thể đi xuyên tường, thùng hoặc bom khác
      if (this.canStep(nx, ny, map, simulatedBombs, startX, startY)) {
        visited[ny][nx] = true;
        if (!simDangerMap[ny][nx]) {
          return true; // Có ô an toàn ngay cạnh!
        }
        queue.push({ x: nx, y: ny });
      }
    }

    // Duyệt BFS các bước tiếp theo
    while (queue.length > 0) {
      const current = queue.shift()!;
      if (!simDangerMap[current.y][current.x]) {
        return true;
      }

      for (const move of moves) {
        const nx = current.x + move.dx;
        const ny = current.y + move.dy;

        // Lưu ý: Quả bom mới tại (startX, startY) chặn đường quay lại
        if (nx === startX && ny === startY) continue;

        if (this.canStep(nx, ny, map, simulatedBombs, -1, -1) && !visited[ny][nx]) {
          visited[ny][nx] = true;
          if (!simDangerMap[ny][nx]) {
            return true;
          }
          queue.push({ x: nx, y: ny });
        }
      }
    }

    // Không có đường lui -> Tự sát -> CẤM ĐẶT BOM!
    return false;
  }

  /**
   * 4. Quy tắc Tấn công (Ưu tiên 3): Tìm đường tiếp cận thùng gỗ / người chơi / quái vật
   */
  public static findAttackAction(
    botX: number,
    botY: number,
    botBombCount: number,
    botMaxBombs: number,
    botBombRange: number,
    map: number[][],
    bombs: BombState[],
    dangerMap: boolean[][],
    enemies: { x: number; y: number }[],
  ): { direction: Direction; placeBomb: boolean } {
    const startX = Math.round(botX);
    const startY = Math.round(botY);
    const width = map[0]?.length || GAME_CONSTANTS.MAP_WIDTH;
    const height = map.length || GAME_CONSTANTS.MAP_HEIGHT;

    const moves: { dx: number; dy: number; dir: Direction }[] = [
      { dx: 0, dy: -1, dir: 'UP' },
      { dx: 0, dy: 1, dir: 'DOWN' },
      { dx: -1, dy: 0, dir: 'LEFT' },
      { dx: 1, dy: 0, dir: 'RIGHT' },
    ];

    // A. Kiểm tra xem có đứng cạnh thùng gỗ hoặc đối thủ không
    const isAdjacentToTarget = moves.some((m) => {
      const tx = startX + m.dx;
      const ty = startY + m.dy;
      if (tx < 0 || tx >= width || ty < 0 || ty >= height) return false;

      // Cạnh thùng gỗ
      if (map[ty][tx] === TileType.SOFT_BOX) return true;

      // Cạnh đối thủ
      return enemies.some((e) => Math.round(e.x) === tx && Math.round(e.y) === ty);
    });

    // Nếu đứng cạnh mục tiêu và còn bom: Kiểm tra an toàn trước khi đặt
    if (isAdjacentToTarget && botBombCount < botMaxBombs) {
      const canEscape = this.canSafelyEscapeAfterBomb(botX, botY, botBombRange, map, bombs);
      if (canEscape) {
        return { direction: 'NONE', placeBomb: true };
      }
    }

    // B. BFS tìm đường tiếp cận mục tiêu gần nhất qua các ô AN TOÀN
    const queue: { x: number; y: number; firstDir: Direction }[] = [];
    const visited = Array.from({ length: height }, () => Array(width).fill(false));
    visited[startY][startX] = true;

    for (const move of moves) {
      const nx = startX + move.dx;
      const ny = startY + move.dy;

      if (this.canStep(nx, ny, map, bombs, startX, startY) && !dangerMap[ny][nx]) {
        visited[ny][nx] = true;

        // Nếu ô lân cận đứng cạnh thùng gỗ hoặc đối thủ
        if (this.isTileNextToTarget(nx, ny, map, enemies)) {
          return { direction: move.dir, placeBomb: false };
        }
        queue.push({ x: nx, y: ny, firstDir: move.dir });
      }
    }

    while (queue.length > 0) {
      const current = queue.shift()!;

      if (this.isTileNextToTarget(current.x, current.y, map, enemies)) {
        return { direction: current.firstDir, placeBomb: false };
      }

      for (const move of moves) {
        const nx = current.x + move.dx;
        const ny = current.y + move.dy;

        if (
          this.canStep(nx, ny, map, bombs, startX, startY) &&
          !dangerMap[ny][nx] &&
          !visited[ny][nx]
        ) {
          visited[ny][nx] = true;
          queue.push({ x: nx, y: ny, firstDir: current.firstDir });
        }
      }
    }

    // C. Nếu không có mục tiêu nào khả dụng, đi dạo ngẫu nhiên vào ô an toàn
    const safeMoves = moves.filter((m) => {
      const nx = startX + m.dx;
      const ny = startY + m.dy;
      return this.canStep(nx, ny, map, bombs, startX, startY) && !dangerMap[ny][nx];
    });

    if (safeMoves.length > 0) {
      const picked = safeMoves[Math.floor(Math.random() * safeMoves.length)];
      return { direction: picked.dir, placeBomb: false };
    }

    return { direction: 'NONE', placeBomb: false };
  }

  /**
   * Tổng hợp quyết định thông minh của Bot (Ưu tiên 1 -> Ưu tiên 2 -> Ưu tiên 3)
   */
  public static makeDecision(
    botX: number,
    botY: number,
    botBombCount: number,
    botMaxBombs: number,
    botBombRange: number,
    map: number[][],
    bombs: BombState[],
    enemies: { x: number; y: number }[],
    currentTick: number,
  ): PlayerInputPayload {
    const dangerMap = this.getDangerMap(map, bombs);
    const startX = Math.round(botX);
    const startY = Math.round(botY);
    const inDanger = dangerMap[startY]?.[startX] ?? false;

    // ƯU TIÊN 1: NÉ BOM SINH TỒN
    if (inDanger) {
      const escapeDir = this.findEscapeDirection(botX, botY, map, bombs, dangerMap);
      return {
        direction: escapeDir,
        placeBomb: false, // CẤM ĐẶT BOM KHI ĐANG NÉ
        seq: currentTick,
      };
    }

    // ƯU TIÊN 2 & 3: TẤN CÔNG & ĐẶT BOM AN TOÀN
    const attackAction = this.findAttackAction(
      botX,
      botY,
      botBombCount,
      botMaxBombs,
      botBombRange,
      map,
      bombs,
      dangerMap,
      enemies,
    );

    return {
      direction: attackAction.direction,
      placeBomb: attackAction.placeBomb,
      seq: currentTick,
    };
  }

  private static canStep(
    x: number,
    y: number,
    map: number[][],
    bombs: BombState[],
    currentX: number,
    currentY: number,
  ): boolean {
    const width = map[0]?.length || GAME_CONSTANTS.MAP_WIDTH;
    const height = map.length || GAME_CONSTANTS.MAP_HEIGHT;

    if (x < 0 || x >= width || y < 0 || y >= height) return false;

    const tile = map[y][x];
    if (tile === TileType.HARD_WALL || tile === TileType.SOFT_BOX) return false;

    // Không thể đi vào ô có bom (ngoại trừ ô bot đang đứng hiện tại)
    const hasBomb = bombs.some((b) => Math.round(b.x) === x && Math.round(b.y) === y);
    if (hasBomb && !(x === currentX && y === currentY)) {
      return false;
    }

    return true;
  }

  private static isTileNextToTarget(
    x: number,
    y: number,
    map: number[][],
    enemies: { x: number; y: number }[],
  ): boolean {
    const width = map[0]?.length || GAME_CONSTANTS.MAP_WIDTH;
    const height = map.length || GAME_CONSTANTS.MAP_HEIGHT;

    const deltas = [
      { dx: 0, dy: -1 },
      { dx: 0, dy: 1 },
      { dx: -1, dy: 0 },
      { dx: 1, dy: 0 },
    ];

    for (const d of deltas) {
      const tx = x + d.dx;
      const ty = y + d.dy;
      if (tx >= 0 && tx < width && ty >= 0 && ty < height) {
        if (map[ty][tx] === TileType.SOFT_BOX) return true;
        if (enemies.some((e) => Math.round(e.x) === tx && Math.round(e.y) === ty)) return true;
      }
    }
    return false;
  }
}
