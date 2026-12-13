import { TileType, type ExplosionCell } from './types.js';

const directions = [[0, -1], [0, 1], [-1, 0], [1, 0]] as const;

export function traceBlast(map: number[][], x: number, y: number, range: number): ExplosionCell[] {
  const cells: ExplosionCell[] = [{ x, y, isCenter: true }];
  for (const [dx, dy] of directions) {
    for (let step = 1; step <= range; step++) {
      const nx = x + dx * step;
      const ny = y + dy * step;
      const tile = map[ny]?.[nx];
      if (tile === undefined || tile === TileType.HARD_WALL) break;
      cells.push({ x: nx, y: ny, isCenter: false });
      if (tile === TileType.SOFT_BOX) break;
    }
  }
  return cells;
}
