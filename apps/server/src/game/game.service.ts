import { Injectable } from '@nestjs/common';
import {
  GAME_CONSTANTS,
  TileType,
  PowerUpType,
  type PlayerState,
  type BombState,
  type ExplosionCell,
  type PowerUpItem,
  type GameSnapshot,
  type RoomInfo,
  type PlayerInputPayload,
  BotDifficulty,
} from '@bombarena/shared';

interface InternalRoom {
  id: string;
  name: string;
  maxPlayers: number;
  status: 'WAITING' | 'PLAYING' | 'ENDED';
  players: Map<string, PlayerState>;
  readyMap: Map<string, boolean>;
  hostId: string;
  botDifficulty: BotDifficulty;
  map: number[][];
  bombs: BombState[];
  explosions: ExplosionCell[];
  powerUps: PowerUpItem[];
  tick: number;
  timeRemainingSec: number;
  gameLoopInterval?: NodeJS.Timeout;
  winnerId: string | null;
}

@Injectable()
export class GameService {
  private rooms: Map<string, InternalRoom> = new Map();

  createRoom(roomId: string, roomName: string, hostId: string, hostName: string): RoomInfo {
    const room: InternalRoom = {
      id: roomId,
      name: roomName,
      maxPlayers: 4,
      status: 'WAITING',
      players: new Map(),
      readyMap: new Map(),
      hostId,
      botDifficulty: BotDifficulty.EASY,
      map: this.generateMap(),
      bombs: [],
      explosions: [],
      powerUps: [],
      tick: 0,
      timeRemainingSec: GAME_CONSTANTS.MATCH_DURATION_SEC,
      winnerId: null,
    };

    this.rooms.set(roomId, room);
    this.addPlayerToRoom(roomId, hostId, hostName);
    return this.getRoomInfo(roomId)!;
  }

  getRoomList(): RoomInfo[] {
    return Array.from(this.rooms.values()).map((r) => this.getRoomInfo(r.id)!);
  }

  getRoom(roomId: string): InternalRoom | undefined {
    return this.rooms.get(roomId);
  }

  getRoomInfo(roomId: string): RoomInfo | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    const participants = Array.from(room.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      isReady: room.readyMap.get(p.id) || false,
      isHost: p.id === room.hostId,
    }));

    return {
      id: room.id,
      name: room.name,
      hasPassword: false,
      maxPlayers: room.maxPlayers,
      currentPlayers: room.players.size,
      status: room.status,
      participants,
      botDifficulty: room.botDifficulty,
    };
  }

  setBotDifficulty(roomId: string, difficulty: BotDifficulty): boolean {
    const room = this.rooms.get(roomId);
    if (!room || room.status !== 'WAITING') return false;
    room.botDifficulty = difficulty;
    return true;
  }

  addPlayerToRoom(roomId: string, playerId: string, playerName: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room || room.players.size >= room.maxPlayers || room.status !== 'WAITING') {
      return false;
    }

    const spawnPositions = [
      { x: 1, y: 1, color: '#3b82f6' }, // Blue (Top-Left)
      { x: GAME_CONSTANTS.MAP_WIDTH - 2, y: GAME_CONSTANTS.MAP_HEIGHT - 2, color: '#ef4444' }, // Red (Bottom-Right)
      { x: GAME_CONSTANTS.MAP_WIDTH - 2, y: 1, color: '#10b981' }, // Green (Top-Right)
      { x: 1, y: GAME_CONSTANTS.MAP_HEIGHT - 2, color: '#f59e0b' }, // Yellow (Bottom-Left)
    ];

    const spawn = spawnPositions[room.players.size % spawnPositions.length];

    const newPlayer: PlayerState = {
      id: playerId,
      name: playerName || `Player ${room.players.size + 1}`,
      avatarColor: spawn.color,
      x: spawn.x,
      y: spawn.y,
      direction: 'NONE',
      isAlive: true,
      score: 0,
      bombCount: 0,
      maxBombs: 1,
      bombRange: 1,
      speed: GAME_CONSTANTS.DEFAULT_SPEED,
      hasShield: false,
    };

    room.players.set(playerId, newPlayer);
    room.readyMap.set(playerId, playerId === room.hostId); // Host is automatically ready
    return true;
  }

  addBot(roomId: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room || room.players.size >= room.maxPlayers || room.status !== 'WAITING') {
      return false;
    }

    const botId = `bot_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const botNames = ['CyberBot 🤖', 'MechaBomber 👾', 'AI Destroyer 💀', 'TurboBot 🚀'];
    const botName = botNames[room.players.size % botNames.length];
    
    const success = this.addPlayerToRoom(roomId, botId, botName);
    if (success) {
      room.readyMap.set(botId, true);
    }
    return success;
  }

  removePlayer(playerId: string): { roomId: string | null; wasHost: boolean } {
    for (const [roomId, room] of this.rooms.entries()) {
      if (room.players.has(playerId)) {
        const wasHost = room.hostId === playerId;
        room.players.delete(playerId);
        room.readyMap.delete(playerId);

        if (room.players.size === 0) {
          if (room.gameLoopInterval) clearInterval(room.gameLoopInterval);
          this.rooms.delete(roomId);
          return { roomId: null, wasHost };
        }

        if (wasHost) {
          const nextHost = room.players.keys().next().value;
          if (nextHost) room.hostId = nextHost;
        }

        return { roomId, wasHost };
      }
    }
    return { roomId: null, wasHost: false };
  }

  toggleReady(roomId: string, playerId: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;
    const current = room.readyMap.get(playerId) || false;
    room.readyMap.set(playerId, !current);
    return !current;
  }

  canStartGame(roomId: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room || room.players.size < 1) return false;
    for (const ready of room.readyMap.values()) {
      if (!ready) return false;
    }
    return true;
  }

  startGame(roomId: string, onTick: (snapshot: GameSnapshot) => void): boolean {
    const room = this.rooms.get(roomId);
    if (!room || room.status !== 'WAITING') return false;

    room.status = 'PLAYING';
    room.map = this.generateMap();
    room.bombs = [];
    room.explosions = [];
    room.powerUps = [];
    room.tick = 0;
    room.timeRemainingSec = GAME_CONSTANTS.MATCH_DURATION_SEC;
    room.winnerId = null;

    // Reset player states & spawn locations
    const spawnPositions = [
      { x: 1, y: 1 },
      { x: GAME_CONSTANTS.MAP_WIDTH - 2, y: GAME_CONSTANTS.MAP_HEIGHT - 2 },
      { x: GAME_CONSTANTS.MAP_WIDTH - 2, y: 1 },
      { x: 1, y: GAME_CONSTANTS.MAP_HEIGHT - 2 },
    ];

    let idx = 0;
    for (const player of room.players.values()) {
      const pos = spawnPositions[idx++ % spawnPositions.length];
      player.x = pos.x;
      player.y = pos.y;
      player.isAlive = true;
      player.bombCount = 0;
      player.maxBombs = 1;
      player.bombRange = 1;
      player.hasShield = false;
    }

    // Emit initial snapshot immediately
    onTick(this.createSnapshot(room));

    room.gameLoopInterval = setInterval(() => {
      this.updateRoomGameLoop(room);
      onTick(this.createSnapshot(room));

      if (room.status === 'ENDED') {
        if (room.gameLoopInterval) clearInterval(room.gameLoopInterval);
      }
    }, GAME_CONSTANTS.TICK_INTERVAL_MS);

    return true;
  }

  handlePlayerInput(roomId: string, playerId: string, input: PlayerInputPayload): void {
    const room = this.rooms.get(roomId);
    if (!room || room.status !== 'PLAYING') return;

    const player = room.players.get(playerId);
    if (!player || !player.isAlive) return;

    // Update direction and move
    player.direction = input.direction;
    let targetX = player.x;
    let targetY = player.y;

    if (input.direction === 'UP') targetY -= 1;
    if (input.direction === 'DOWN') targetY += 1;
    if (input.direction === 'LEFT') targetX -= 1;
    if (input.direction === 'RIGHT') targetX += 1;

    // Collision check with walls, soft boxes, and bombs
    if (this.canWalkOn(room, targetX, targetY)) {
      player.x = targetX;
      player.y = targetY;

      // Check power-up pickup
      this.checkPowerUpPickup(room, player);
    }

    // Place Bomb
    if (input.placeBomb && player.bombCount < player.maxBombs) {
      const tileX = Math.round(player.x);
      const tileY = Math.round(player.y);

      const hasBombAlready = room.bombs.some((b) => b.x === tileX && b.y === tileY);
      if (!hasBombAlready) {
        player.bombCount += 1;
        const now = Date.now();
        room.bombs.push({
          id: `bomb_${roomId}_${player.id}_${Date.now()}`,
          ownerId: player.id,
          x: tileX,
          y: tileY,
          range: player.bombRange,
          plantedAt: now,
          explodeAt: now + GAME_CONSTANTS.BOMB_TIMER_MS,
        });
      }
    }
  }

  private updateRoomGameLoop(room: InternalRoom): void {
    room.tick += 1;
    const now = Date.now();

    // 1. Clear expired explosions
    room.explosions = [];

    // 2. Explode bombs
    const remainingBombs: BombState[] = [];
    for (const bomb of room.bombs) {
      if (now >= bomb.explodeAt) {
        this.triggerExplosion(room, bomb);
        const owner = room.players.get(bomb.ownerId);
        if (owner && owner.bombCount > 0) owner.bombCount -= 1;
      } else {
        remainingBombs.push(bomb);
      }
    }
    room.bombs = remainingBombs;

    // 3. Check win condition
    const alivePlayers = Array.from(room.players.values()).filter((p) => p.isAlive);
    if (room.players.size > 1 && alivePlayers.length <= 1) {
      room.status = 'ENDED';
      room.winnerId = alivePlayers.length === 1 ? alivePlayers[0].id : null;
    } else if (room.players.size === 1 && alivePlayers.length === 0) {
      room.status = 'ENDED';
      room.winnerId = null;
    }

    // 4. Update AI Bots
    const botActionInterval = {
      [BotDifficulty.EASY]: 8,
      [BotDifficulty.MEDIUM]: 4,
      [BotDifficulty.HARD]: 2,
    }[room.botDifficulty];
    if (room.tick % botActionInterval === 0) {
      for (const [pId, player] of room.players.entries()) {
        if (pId.startsWith('bot_') && player.isAlive) {
          this.updateBotAction(room, player);
        }
      }
    }
  }

  private updateBotAction(room: InternalRoom, bot: PlayerState): void {
    const directions: ('UP' | 'DOWN' | 'LEFT' | 'RIGHT')[] = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
    const validDirs = directions.filter((dir) => {
      let tx = bot.x;
      let ty = bot.y;
      if (dir === 'UP') ty -= 1;
      if (dir === 'DOWN') ty += 1;
      if (dir === 'LEFT') tx -= 1;
      if (dir === 'RIGHT') tx += 1;
      return this.canWalkOn(room, tx, ty);
    });

    if (validDirs.length > 0) {
      const chosenDir = validDirs[Math.floor(Math.random() * validDirs.length)];
      const shouldBomb = Math.random() < 0.12 && bot.bombCount < bot.maxBombs;
      this.handlePlayerInput(room.id, bot.id, {
        direction: chosenDir,
        placeBomb: shouldBomb,
        seq: room.tick,
      });
    }
  }

  private triggerExplosion(room: InternalRoom, bomb: BombState): void {
    const cells: ExplosionCell[] = [{ x: bomb.x, y: bomb.y, isCenter: true }];

    const directions = [
      { dx: 0, dy: -1 }, // UP
      { dx: 0, dy: 1 },  // DOWN
      { dx: -1, dy: 0 }, // LEFT
      { dx: 1, dy: 0 },  // RIGHT
    ];

    for (const dir of directions) {
      for (let r = 1; r <= bomb.range; r++) {
        const cx = bomb.x + dir.dx * r;
        const cy = bomb.y + dir.dy * r;

        if (cx < 0 || cx >= GAME_CONSTANTS.MAP_WIDTH || cy < 0 || cy >= GAME_CONSTANTS.MAP_HEIGHT) {
          break;
        }

        const tile = room.map[cy][cx];
        if (tile === TileType.HARD_WALL) {
          break; // Blocked by hard wall
        }

        cells.push({ x: cx, y: cy, isCenter: false });

        if (tile === TileType.SOFT_BOX) {
          // Destroy soft box & chance to spawn power-up
          room.map[cy][cx] = TileType.EMPTY;
          this.maybeSpawnPowerUp(room, cx, cy);
          break; // Explosion stops at the destroyed box
        }
      }
    }

    room.explosions.push(...cells);

    // Check damage to players
    for (const cell of cells) {
      for (const player of room.players.values()) {
        if (player.isAlive && Math.round(player.x) === cell.x && Math.round(player.y) === cell.y) {
          if (player.hasShield) {
            player.hasShield = false;
          } else {
            player.isAlive = false;
          }
        }
      }
    }
  }

  private maybeSpawnPowerUp(room: InternalRoom, x: number, y: number): void {
    if (Math.random() > 0.4) {
      const types = [PowerUpType.BOMB_UP, PowerUpType.FIRE_UP, PowerUpType.SPEED_UP];
      const selected = types[Math.floor(Math.random() * types.length)];
      room.powerUps.push({
        id: `pw_${Date.now()}_${Math.random()}`,
        x,
        y,
        type: selected,
      });
    }
  }

  private checkPowerUpPickup(room: InternalRoom, player: PlayerState): void {
    const px = Math.round(player.x);
    const py = Math.round(player.y);

    room.powerUps = room.powerUps.filter((item) => {
      if (item.x === px && item.y === py) {
        if (item.type === PowerUpType.BOMB_UP && player.maxBombs < 5) player.maxBombs += 1;
        if (item.type === PowerUpType.FIRE_UP && player.bombRange < 6) player.bombRange += 1;
        if (item.type === PowerUpType.SPEED_UP) player.speed += 1;
        if (item.type === PowerUpType.SHIELD) player.hasShield = true;
        player.score += 50;
        return false;
      }
      return true;
    });
  }

  private canWalkOn(room: InternalRoom, x: number, y: number): boolean {
    if (x < 0 || x >= GAME_CONSTANTS.MAP_WIDTH || y < 0 || y >= GAME_CONSTANTS.MAP_HEIGHT) {
      return false;
    }
    const tile = room.map[y][x];
    if (tile !== TileType.EMPTY) return false;

    // Cannot walk through active bombs
    return !room.bombs.some((b) => b.x === x && b.y === y);
  }

  private generateMap(): number[][] {
    const width = GAME_CONSTANTS.MAP_WIDTH;
    const height = GAME_CONSTANTS.MAP_HEIGHT;
    const map: number[][] = [];

    for (let y = 0; y < height; y++) {
      const row: number[] = [];
      for (let x = 0; x < width; x++) {
        // Border wall
        if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
          row.push(TileType.HARD_WALL);
        }
        // Fixed pillars
        else if (x % 2 === 0 && y % 2 === 0) {
          row.push(TileType.HARD_WALL);
        }
        // Safe spawn corners
        else if (
          (x <= 2 && y <= 2) ||
          (x >= width - 3 && y <= 2) ||
          (x <= 2 && y >= height - 3) ||
          (x >= width - 3 && y >= height - 3)
        ) {
          row.push(TileType.EMPTY);
        }
        // Random destructible soft boxes
        else {
          row.push(Math.random() < 0.65 ? TileType.SOFT_BOX : TileType.EMPTY);
        }
      }
      map.push(row);
    }
    return map;
  }

  private createSnapshot(room: InternalRoom): GameSnapshot {
    const playersObj: Record<string, PlayerState> = {};
    for (const [id, player] of room.players.entries()) {
      playersObj[id] = { ...player };
    }

    return {
      tick: room.tick,
      timestamp: Date.now(),
      map: room.map,
      players: playersObj,
      bombs: [...room.bombs],
      explosions: [...room.explosions],
      powerUps: [...room.powerUps],
      timeRemainingSec: room.timeRemainingSec,
      isGameOver: room.status === 'ENDED',
      winnerId: room.winnerId,
    };
  }
}
