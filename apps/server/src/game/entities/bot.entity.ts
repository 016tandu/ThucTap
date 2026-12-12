import {
  type Direction,
  type PlayerInputPayload,
  type BombState,
} from '@bombarena/shared';
import { PlayerEntity } from './player.entity';
import { AiBotService } from '../ai-bot.service';

export class BotEntity extends PlayerEntity {
  isBot: boolean = true;
  lastDecisionTime: number = 0;

  constructor(id: string, name: string, avatarColor: string, x: number, y: number) {
    super(id, name, avatarColor, x, y);
  }

  /**
   * Quyết định thông minh sử dụng Danger Map & BFS né bom / tấn công an toàn
   */
  makeSmartDecision(
    map: number[][],
    bombs: BombState[],
    enemies: { x: number; y: number }[],
    currentTick: number,
  ): PlayerInputPayload {
    return AiBotService.makeDecision(
      this.x,
      this.y,
      this.bombCount,
      this.maxBombs,
      this.bombRange,
      map,
      bombs,
      enemies,
      currentTick,
      Date.now(),
      this.speed,
    );
  }

  makeDecision(
    canWalkCheck: (x: number, y: number) => boolean,
    currentTick: number,
    map?: number[][],
    bombs?: BombState[],
    enemies?: { x: number; y: number }[],
  ): PlayerInputPayload | null {
    if (map && bombs) {
      return this.makeSmartDecision(map, bombs, enemies || [], currentTick);
    }

    const directions: Direction[] = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
    const validDirs = directions.filter((dir) => {
      let tx = this.x;
      let ty = this.y;
      if (dir === 'UP') ty -= 1;
      if (dir === 'DOWN') ty += 1;
      if (dir === 'LEFT') tx -= 1;
      if (dir === 'RIGHT') tx += 1;
      return canWalkCheck(tx, ty);
    });

    if (validDirs.length === 0) return null;

    const chosenDir = validDirs[Math.floor(Math.random() * validDirs.length)];
    return {
      direction: chosenDir,
      placeBomb: false,
      seq: currentTick,
    };
  }
}
