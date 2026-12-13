import { Injectable } from '@nestjs/common';
import {
  GAME_CONSTANTS,
  playerStepMs,
  traceBlast,
  isBossHazardTile,
  type BossWarning,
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
  type GameMode,
  type BiomeType,
  type PvEPhase,
  type CoinDrop,
  type Direction,
} from '@bombarena/shared';
import { PlayerEntity } from './entities/player.entity';
import { BotEntity } from './entities/bot.entity';
import { Monster } from './entities/monsters.entity';
import { BaseBossEntity } from './entities/boss.entity';
import { AiBotService } from './ai-bot.service';
import { PvEWaveService, SHOP_ITEMS } from './pve-wave.service';

interface InternalRoom {
  id: string;
  name: string;
  maxPlayers: number;
  status: 'WAITING' | 'PLAYING' | 'ENDED';
  gameMode: GameMode;
  biome: BiomeType;
  players: Map<string, PlayerEntity>;
  readyMap: Map<string, boolean>;
  hostId: string;
  botDifficulty: BotDifficulty;
  map: number[][];
  bombs: BombState[];
  explosions: ExplosionCell[];
  powerUps: PowerUpItem[];
  tick: number;
  timeRemainingSec: number;
  matchEndsAt?: number;
  startedWithOpponents?: boolean;
  gameLoopInterval?: NodeJS.Timeout;
  winnerId: string | null;

  // PvE Fields
  wave: number;
  pvePhase: PvEPhase;
  shopReady: Set<string>;
  waveReward?: GameSnapshot['waveReward'];
  monsters: Monster[];
  boss: BaseBossEntity | null;
  coinsDropped: CoinDrop[];
  sandstormActive: boolean;
  sandstormExpiresAt?: number;
  nuclearWarning: BossWarning | null;
  entranceEndsAt?: number;
}

@Injectable()
export class GameService {
  private rooms: Map<string, InternalRoom> = new Map();

  constructor(private readonly pveWaveService: PvEWaveService) {}

  createRoom(
    roomId: string,
    roomName: string,
    hostId: string,
    hostName: string,
    gameMode: GameMode = 'PVP',
  ): RoomInfo {
    const room: InternalRoom = {
      id: roomId,
      name: roomName,
      maxPlayers: 4,
      status: 'WAITING',
      gameMode,
      biome: 'VILLAGE',
      players: new Map(),
      readyMap: new Map(),
      hostId,
      botDifficulty: BotDifficulty.EASY,
      map: this.generateMap('VILLAGE'),
      bombs: [],
      explosions: [],
      powerUps: [],
      tick: 0,
      timeRemainingSec: GAME_CONSTANTS.MATCH_DURATION_SEC,
      winnerId: null,

      wave: 1,
      pvePhase: 'WAVE_ACTIVE',
      shopReady: new Set(),
      monsters: [],
      boss: null,
      coinsDropped: [],
      sandstormActive: false,
      nuclearWarning: null,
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
      gameMode: room.gameMode,
      biome: room.biome,
    };
  }

  setBotDifficulty(roomId: string, difficulty: BotDifficulty): boolean {
    const room = this.rooms.get(roomId);
    if (!room || room.status !== 'WAITING') return false;
    room.botDifficulty = difficulty;
    return true;
  }

  setRoomMode(roomId: string, mode: GameMode): boolean {
    const room = this.rooms.get(roomId);
    if (!room || room.status !== 'WAITING') return false;
    room.gameMode = mode;
    return true;
  }

  addPlayerToRoom(roomId: string, playerId: string, playerName: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room || room.players.has(playerId) || room.players.size >= room.maxPlayers || room.status !== 'WAITING') {
      return false;
    }

    const spawnPositions = [
      { x: 1, y: 1, color: '#3b82f6' }, // Blue (Top-Left)
      { x: GAME_CONSTANTS.MAP_WIDTH - 2, y: GAME_CONSTANTS.MAP_HEIGHT - 2, color: '#ef4444' }, // Red (Bottom-Right)
      { x: GAME_CONSTANTS.MAP_WIDTH - 2, y: 1, color: '#10b981' }, // Green (Top-Right)
      { x: 1, y: GAME_CONSTANTS.MAP_HEIGHT - 2, color: '#f59e0b' }, // Yellow (Bottom-Left)
    ];

    const spawn = spawnPositions[room.players.size % spawnPositions.length];
    const newPlayer = new PlayerEntity(
      playerId,
      playerName || `Player ${room.players.size + 1}`,
      spawn.color,
      spawn.x,
      spawn.y,
    );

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

    const spawnPositions = [
      { x: 1, y: 1, color: '#3b82f6' },
      { x: GAME_CONSTANTS.MAP_WIDTH - 2, y: GAME_CONSTANTS.MAP_HEIGHT - 2, color: '#ef4444' },
      { x: GAME_CONSTANTS.MAP_WIDTH - 2, y: 1, color: '#10b981' },
      { x: 1, y: GAME_CONSTANTS.MAP_HEIGHT - 2, color: '#f59e0b' },
    ];
    const spawn = spawnPositions[room.players.size % spawnPositions.length];

    const bot = new BotEntity(botId, botName, spawn.color, spawn.x, spawn.y);
    room.players.set(botId, bot);
    room.readyMap.set(botId, true);
    return true;
  }

  getPlayerRoom(playerId: string): InternalRoom | undefined {
    return Array.from(this.rooms.values()).find((room) => room.players.has(playerId));
  }

  getCurrentSnapshot(roomId: string): GameSnapshot | null {
    const room = this.rooms.get(roomId);
    return room && room.status !== 'WAITING' ? this.createSnapshot(room) : null;
  }

  removePlayer(playerId: string, onlyRoomId?: string): { roomId: string | null; wasHost: boolean } {
    for (const [roomId, room] of this.rooms.entries()) {
      if (onlyRoomId && roomId !== onlyRoomId) continue;
      if (room.players.has(playerId)) {
        const wasHost = room.hostId === playerId;
        room.players.delete(playerId);
        room.readyMap.delete(playerId);
        room.shopReady.delete(playerId);

        const nextHost = [...room.players.values()].find((player) => !(player instanceof BotEntity));
        if (!nextHost) {
          if (room.gameLoopInterval) clearInterval(room.gameLoopInterval);
          this.rooms.delete(roomId);
          return { roomId: null, wasHost };
        }

        if (wasHost) room.hostId = nextHost.id;

        return { roomId, wasHost };
      }
    }
    return { roomId: null, wasHost: false };
  }

  toggleReady(roomId: string, playerId: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room || room.status !== 'WAITING' || !room.players.has(playerId)) return false;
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

  returnToWaiting(roomId: string, playerId: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room || room.status !== 'ENDED' || !room.players.has(playerId)) return false;

    room.status = 'WAITING';
    for (const [id, player] of room.players) {
      room.readyMap.set(id, player instanceof BotEntity);
    }
    return true;
  }

  startGame(roomId: string, onTick: (snapshot: GameSnapshot) => void): boolean {
    const room = this.rooms.get(roomId);
    if (!room || room.status !== 'WAITING') return false;

    room.status = 'PLAYING';
    room.startedWithOpponents = room.players.size > 1;
    room.biome = 'VILLAGE';
    room.map = this.generateMap(room.biome, room.gameMode === 'PVP');
    room.bombs = [];
    room.explosions = [];
    room.powerUps = [];
    room.tick = 0;
    room.timeRemainingSec = GAME_CONSTANTS.MATCH_DURATION_SEC;
    room.winnerId = null;
    room.matchEndsAt = Date.now() + GAME_CONSTANTS.MATCH_DURATION_SEC * 1000;

    // PvE initialization
    room.wave = 1;
    room.pvePhase = 'WAVE_ACTIVE';
    room.shopReady.clear();
    room.waveReward = undefined;
    room.monsters = [];
    room.boss = null;
    room.coinsDropped = [];
    room.sandstormActive = false;
    room.sandstormExpiresAt = undefined;
    room.nuclearWarning = null;

    // Reset player states & spawn locations
    const spawnPositions = this.getSpawnPositions();

    let idx = 0;
    for (const [id, player] of room.players) {
      const pos = spawnPositions[idx++ % spawnPositions.length];
      const Entity = player instanceof BotEntity ? BotEntity : PlayerEntity;
      room.players.set(id, new Entity(id, player.name, player.avatarColor, pos.x, pos.y));
    }

    // In PvE mode, spawn Wave 1 monsters
    if (room.gameMode === 'PVE') {
      for (const player of room.players.values()) {
        player.maxBombs = 2;
        player.bombRange = 3;
      }
      this.initWave(room, 1);
    }

    // Emit initial snapshot immediately
    onTick(this.createSnapshot(room));

    room.gameLoopInterval = setInterval(() => {
      this.updateRoomGameLoop(room);
      onTick(this.createSnapshot(room));

      if (room.status === 'ENDED') {
        clearInterval(room.gameLoopInterval);
        room.gameLoopInterval = undefined;
      }
    }, GAME_CONSTANTS.TICK_INTERVAL_MS);

    return true;
  }

  handlePlayerInput(roomId: string, playerId: string, input: PlayerInputPayload): void {
    const room = this.rooms.get(roomId);
    if (!room || room.status !== 'PLAYING') return;

    const player = room.players.get(playerId);
    if (!player || !player.isAlive) return;
    if (room.gameMode === 'PVE' && room.pvePhase === 'SHOP_PHASE') return;

    // Disable action if stunned or frozen
    if (player.isStunned || player.isFrozen) {
      player.direction = input.direction;
      return;
    }

    const now = Date.now();
    const prevDirection = player.direction;
    player.direction = input.direction;

    // Place Bomb
    const canPlant = room.gameMode === 'PVP' || room.pvePhase === 'WAVE_ACTIVE';
    if (canPlant && input.placeBomb && player.bombCount < player.maxBombs) {
      const tileX = Math.round(player.x);
      const tileY = Math.round(player.y);

      const hasBombAlready = room.bombs.some((b) => b.x === tileX && b.y === tileY);
      if (!hasBombAlready) {
        player.bombCount += 1;
        // Cooldown reduction affects bomb timer
        const timerMs = Math.max(1200, GAME_CONSTANTS.BOMB_TIMER_MS * (1 - (player.cdr || 0) / 100));

        room.bombs.push({
          id: `bomb_${roomId}_${player.id}_${Date.now()}`,
          ownerId: player.id,
          x: tileX,
          y: tileY,
          range: player.bombRange,
          plantedAt: now,
          explodeAt: now + timerMs,
        });
      }
    }

    if (input.direction === 'NONE') {
      return;
    }

    // Thời gian bước đi dựa theo tốc độ: speed 4 = 180ms, speed 5 = 150ms, speed 6 = 125ms
    if (prevDirection === 'NONE' && now - player.lastMoveTime >= GAME_CONSTANTS.TICK_INTERVAL_MS) {
      this.attemptPlayerMove(room, player, input.direction);
      player.lastMoveTime = now;
    }
  }

  private attemptPlayerMove(room: InternalRoom, player: PlayerEntity, direction: Direction): boolean {
    if (player.isStunned || player.isFrozen || direction === 'NONE') return false;

    let targetX = player.x;
    let targetY = player.y;

    if (direction === 'UP') targetY -= 1;
    if (direction === 'DOWN') targetY += 1;
    if (direction === 'LEFT') targetX -= 1;
    if (direction === 'RIGHT') targetX += 1;

    // Collision check with walls, soft boxes, and bombs
    if (this.canWalkOn(room, targetX, targetY)) {
      player.x = targetX;
      player.y = targetY;

      // 2. Ice Slide Tile: slides additional step if moving on ice
      const destTile = room.map[Math.round(player.y)]?.[Math.round(player.x)];
      if (destTile === TileType.ICE_SLIDE) {
        let slideX = player.x;
        let slideY = player.y;
        if (direction === 'UP') slideY -= 1;
        if (direction === 'DOWN') slideY += 1;
        if (direction === 'LEFT') slideX -= 1;
        if (direction === 'RIGHT') slideX += 1;

        if (this.canWalkOn(room, slideX, slideY)) {
          player.x = slideX;
          player.y = slideY;
        }
      }

      // Check Bush stealth
      player.isInBush = room.map[player.y]?.[player.x] === TileType.BUSH;

      // Check power-up pickup & coin pickup
      this.checkPowerUpPickup(room, player);
      this.checkCoinPickup(room, player);
      return true;
    }

    return false;
  }

  buyShopItem(
    roomId: string,
    playerId: string,
    itemId: string,
  ): { success: boolean; message: string; updatedStats?: Partial<PlayerState> } {
    const room = this.rooms.get(roomId);
    if (!room) return { success: false, message: 'Phòng không tồn tại!' };
    if (room.status !== 'PLAYING' || room.pvePhase !== 'SHOP_PHASE') {
      return { success: false, message: 'Cửa hàng chỉ mở trong đợt chuyển giao Inter-Wave!' };
    }

    const player = room.players.get(playerId);
    if (!player?.isAlive) return { success: false, message: 'Người chơi đã bị hạ hoặc không có trong phòng.' };

    return this.pveWaveService.processShopPurchase(player, itemId);
  }

  setShopReady(roomId: string, playerId: string, wave: number, ready: boolean): boolean {
    const room = this.rooms.get(roomId);
    if (!room || room.status !== 'PLAYING' || room.pvePhase !== 'SHOP_PHASE' ||
      room.wave !== wave || !room.players.get(playerId)?.isAlive || typeof ready !== 'boolean') return false;
    if (ready) room.shopReady.add(playerId);
    else room.shopReady.delete(playerId);
    return true;
  }

  private updateRoomGameLoop(room: InternalRoom): void {
    room.tick += 1;
    const now = Date.now();

    if (room.gameMode === 'PVP' && room.matchEndsAt !== undefined) {
      room.timeRemainingSec = Math.max(0, Math.ceil((room.matchEndsAt - now) / 1000));
      if (room.timeRemainingSec === 0) {
        room.status = 'ENDED';
        room.winnerId = null;
        return;
      }
    }

    // 0. Update player status effects & continuous movement
    for (const player of room.players.values()) {
      player.updateStatusEffects();

      // Duy trì di chuyển mượt mà khi người chơi đè giữ phím
      if (player.isAlive && player.direction !== 'NONE' && !player.isStunned && !player.isFrozen) {
        const step = playerStepMs(player.speed, room.map[player.y]?.[player.x] === TileType.QUICKSAND);
        const since = now - player.lastMoveTime;
        if (since >= step - GAME_CONSTANTS.TICK_INTERVAL_MS / 2) {
          this.attemptPlayerMove(room, player, player.direction);
          player.lastMoveTime = since >= step * 1.5 ? now : player.lastMoveTime + step;
        }
      }
    }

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

    // 3. Update PvP vs PvE Loop
    if (room.gameMode === 'PVP') {
      this.updatePvPWinCondition(room);
      if (room.status === 'PLAYING') this.updatePvPBots(room);
    } else {
      this.updatePvELoop(room, now);
    }
  }

  private updatePvPWinCondition(room: InternalRoom): void {
    const alivePlayers = Array.from(room.players.values()).filter((p) => p.isAlive);
    if (room.startedWithOpponents && alivePlayers.length <= 1) {
      room.status = 'ENDED';
      room.winnerId = alivePlayers.length === 1 ? alivePlayers[0].id : null;
    } else if (room.players.size === 1 && alivePlayers.length === 0) {
      room.status = 'ENDED';
      room.winnerId = null;
    }
  }

  private updatePvPBots(room: InternalRoom): void {
    const botActionInterval = {
      [BotDifficulty.EASY]: 8,
      [BotDifficulty.MEDIUM]: 4,
      [BotDifficulty.HARD]: 2,
    }[room.botDifficulty];

    if (room.tick % botActionInterval === 0) {
      for (const [pId, player] of room.players.entries()) {
        if (pId.startsWith('bot_') && player.isAlive && player instanceof BotEntity) {
          const opponents = [...room.players.values()].filter(p => p.id !== pId && p.isAlive);
          const enemies = opponents.filter(p => !p.isInBush || Math.abs(p.x - player.x) + Math.abs(p.y - player.y) <= 2);
          const decision = player.makeSmartDecision(
            room.map,
            room.bombs,
            enemies,
            room.tick,
          );
          if (decision) {
            this.handlePlayerInput(room.id, player.id, decision);
          }
        }
      }
    }
  }

  /**
   * Cập nhật Tiến trình PvE: Quái vật, Boss, Inter-Wave Shop & Đếm ngược
   */
  private updatePvELoop(room: InternalRoom, now: number): void {
    // Kiểm tra tất cả người chơi tử vong -> Thất bại
    const alivePlayers = Array.from(room.players.values()).filter((p) => p.isAlive);
    if (alivePlayers.length === 0) {
      room.status = 'ENDED';
      room.winnerId = null;
      return;
    }

    // Xử lý Bão cát (Desert Serpent)
    if (room.sandstormActive && room.sandstormExpiresAt && now >= room.sandstormExpiresAt) {
      room.sandstormActive = false;
      room.sandstormExpiresAt = undefined;
    }

    // Xử lý Bom Nguyên Tử đếm ngược (Void Overlord)
    if (room.nuclearWarning && now >= room.nuclearWarning.explodeAt) {
      this.triggerNuclearExplosion(room, room.nuclearWarning);
      room.nuclearWarning = null;
    }

    // Giai đoạn 1: WAVE_ACTIVE
    if (room.pvePhase === 'WAVE_ACTIVE') {
      // 1. Quái thường di chuyển & tấn công
      const ready = now >= (room.entranceEndsAt ?? 0);
      if (ready && room.tick % 4 === 0) {
        this.updateMonstersAI(room, alivePlayers, now);
      }

      // 2. Boss State Machine & Kỹ năng
      if (ready && room.boss && room.boss.isAlive) {
        this.updateBossAI(room, alivePlayers, now);
      }

      // 3. Kiểm tra quét sạch Wave
      const monstersLeft = room.monsters.filter((m) => m.isAlive).length;
      const bossAlive = room.boss ? room.boss.isAlive : false;

      if (monstersLeft === 0 && !bossAlive) {
        if (room.wave >= 20) {
          // Hoàn thành Wave 20 -> CHIẾN THẮNG TRÒ CHƠI!
          room.status = 'ENDED';
          room.winnerId = alivePlayers[0]?.id || null;
          return;
        }

        // Chuyển sang WAVE_COMPLETED -> SHOP_PHASE
        const regroup = Boolean(room.boss);
        const base = room.wave === 1 ? GAME_CONSTANTS.FIRST_WAVE_REWARD :
          regroup ? 50 : Math.min(35, 18 + room.wave);
        const salvagePerPlayer = Math.floor(room.coinsDropped.reduce((sum, coin) => sum + coin.amount, 0) /
          (2 * alivePlayers.length));
        room.waveReward = { base, salvagePerPlayer, regroup };
        for (const player of alivePlayers) player.addCoins(base + salvagePerPlayer);
        room.coinsDropped = [];
        room.pvePhase = 'SHOP_PHASE';
        room.shopReady.clear();
        room.bombs = [];
        room.nuclearWarning = null;
        room.sandstormActive = false;
        for (const player of alivePlayers) {
          player.bombCount = 0;
          player.direction = 'NONE';
        }
      }
    }

    else if (room.pvePhase === 'SHOP_PHASE' && alivePlayers.every(p => room.shopReady.has(p.id))) {
      if (room.waveReward?.regroup) {
        for (const player of room.players.values()) {
          if (!player.isAlive && !(player instanceof BotEntity)) {
            player.isAlive = true;
            player.hp = player.currentHp = Math.ceil(player.maxHp * .45);
          }
        }
      }
      room.shopReady.clear();
      room.waveReward = undefined;
      this.initWave(room, room.wave + 1);
      room.pvePhase = 'WAVE_ACTIVE';
    }
  }

  private getSpawnPositions(): { x: number; y: number }[] {
    return [
      { x: 1, y: 1 },
      { x: GAME_CONSTANTS.MAP_WIDTH - 2, y: GAME_CONSTANTS.MAP_HEIGHT - 2 },
      { x: GAME_CONSTANTS.MAP_WIDTH - 2, y: 1 },
      { x: 1, y: GAME_CONSTANTS.MAP_HEIGHT - 2 },
    ];
  }

  private initWave(room: InternalRoom, waveNumber: number): void {
    room.wave = waveNumber;
    const config = this.pveWaveService.getWaveConfig(waveNumber);
    room.biome = config.biome;

    // Sinh bản đồ mới theo Biome tương ứng
    room.map = this.generateMap(config.biome);
    room.entranceEndsAt = Date.now() + (waveNumber <= 3 ? 4000 : 3000);
    {
      const { MAP_WIDTH: width, MAP_HEIGHT: height } = GAME_CONSTANTS;
      for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
          const nearCorner = Math.min(x, width - 1 - x) <= 3 && Math.min(y, height - 1 - y) <= 3;
          const lane = x === 1 || y === 1 || x === width - 2 || y === height - 2 ||
            x === Math.floor(width / 2) || y === Math.floor(height / 2) - 1;
          if ((nearCorner || lane) && room.map[y][x] !== TileType.HARD_WALL) room.map[y][x] = TileType.EMPTY;
        }
      }
    }
    room.bombs = [];
    room.explosions = [];
    room.powerUps = [];
    room.coinsDropped = [];
    const spawns = this.getSpawnPositions();
    let index = 0;
    for (const player of room.players.values()) {
      player.bombCount = 0;
      player.direction = 'NONE';
      player.lastMoveTime = 0;
      player.slideVelocity = undefined;
      player.isInBush = false;
      player.isFrozen = player.isStunned = false;
      player.freezeExpiresAt = player.stunExpiresAt = undefined;
      if (player.isAlive) {
        const spawn = spawns[index++ % spawns.length];
        player.x = spawn.x;
        player.y = spawn.y;
        if (waveNumber > 1) player.heal(18);
      }
    }


    // Spawn only where players and monsters can reach one another without breaking boxes.
    const reachable = new Set(spawns.map(({ x, y }) => y * GAME_CONSTANTS.MAP_WIDTH + x));
    const route = [...spawns];
    for (let index = 0; index < route.length; index++) {
      const { x, y } = route[index];
      for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
        const key = ny * GAME_CONSTANTS.MAP_WIDTH + nx;
        if (reachable.has(key) || !this.canWalkOn(room, nx, ny)) continue;
        reachable.add(key);
        route.push({ x: nx, y: ny });
      }
    }
    const emptyPositions: { x: number; y: number }[] = [];
    for (let y = 2; y < GAME_CONSTANTS.MAP_HEIGHT - 2; y++) {
      for (let x = 2; x < GAME_CONSTANTS.MAP_WIDTH - 2; x++) {
        const safe = spawns.every((spawn) => Math.abs(x - spawn.x) + Math.abs(y - spawn.y) >= 7);
        const bossArea = config.boss && x >= 7 && x <= 8 && y >= 6 && y <= 7;
        if (safe && !bossArea && room.map[y][x] === TileType.EMPTY && reachable.has(y * GAME_CONSTANTS.MAP_WIDTH + x)) {
          emptyPositions.push({ x, y });
        }
      }
    }

    // Sinh quái vật
    emptyPositions.sort((a, b) => Math.abs(a.x - 7) + Math.abs(a.y - 6) - Math.abs(b.x - 7) - Math.abs(b.y - 6));
    const partySize = Math.max(1, index);
    const enemyLimit = Math.min(waveNumber <= 4 ? waveNumber + 1 : 6 + Math.floor(waveNumber / 5), config.totalMonsters);
    const roomEnemyLimit = Math.min(config.totalMonsters, enemyLimit + (waveNumber === 1 ? 0 : partySize - 1));
    room.monsters = this.pveWaveService.spawnMonstersForWave(config, emptyPositions).slice(0, roomEnemyLimit);
    for (const monster of room.monsters) {
      const hp = waveNumber <= 4 ? 50 : Math.max(50, Math.round(monster.maxHp * (partySize === 1 ? 0.58 : 0.75)));
      monster.maxHp = monster.hp = hp;
      monster.damage = Math.max(4, Math.round(monster.damage * (waveNumber === 1 ? .27 : waveNumber <= 5 ? .46 : .62)));
    }

    // Sinh Boss nếu có
    if (config.boss) {
      room.boss = this.pveWaveService.spawnBossForWave(
        config.boss,
        Math.floor(GAME_CONSTANTS.MAP_WIDTH / 2),
        Math.floor(GAME_CONSTANTS.MAP_HEIGHT / 2),
      );
      if (room.boss) {
        room.boss.maxHp = Math.round(room.boss.maxHp * Math.min(0.82, 0.38 + partySize * 0.11));
        room.boss.hp = room.boss.currentHp = room.boss.maxHp;
        for (let y = room.boss.y; y < room.boss.y + room.boss.height; y++) {
          for (let x = room.boss.x; x < room.boss.x + room.boss.width; x++) {
            room.map[y][x] = TileType.EMPTY;
          }
        }
      }
    } else {
      room.boss = null;
    }
    room.sandstormActive = false;
    room.sandstormExpiresAt = undefined;
    room.nuclearWarning = null;
  }

  private updateMonstersAI(
    room: InternalRoom,
    alivePlayers: PlayerEntity[],
    now: number,
  ): void {
    if (!room.monsters.some((monster) => monster.isAlive)) return;
    const living = alivePlayers.filter((player) => player.isAlive);
    const visible = living.filter((player) => !player.isInBush);
    const targets = visible.length ? visible : living;
    const routes = new Map<number, { target: PlayerEntity; distance: number }>();
    const queue: { x: number; y: number }[] = [];
    const width = GAME_CONSTANTS.MAP_WIDTH;
    const steps = [[1, 0], [-1, 0], [0, 1], [0, -1]];

    for (const target of targets) {
      const x = Math.round(target.x);
      const y = Math.round(target.y);
      routes.set(y * width + x, { target, distance: 0 });
      queue.push({ x, y });
    }
    for (let cursor = 0; cursor < queue.length; cursor++) {
      const { x, y } = queue[cursor];
      const route = routes.get(y * width + x)!;
      for (const [dx, dy] of steps) {
        const nextX = x + dx;
        const nextY = y + dy;
        const key = nextY * width + nextX;
        if (routes.has(key) || !this.canWalkOn(room, nextX, nextY)) continue;
        routes.set(key, { target: route.target, distance: route.distance + 1 });
        queue.push({ x: nextX, y: nextY });
      }
    }

    const threats = AiBotService.blastDeadlines(room.map, room.bombs);
    const occupied = new Set(room.monsters.filter(m => m.isAlive).map(m => m.y * width + m.x));
    for (const monster of room.monsters) {
      if (!monster.isAlive) continue;
      if (monster.attackCue) {
        if (now >= monster.attackCue.resolvesAt) {
          const cue = monster.attackCue;
          monster.attackCue = undefined;
          monster.nextMoveAt = now + (monster.type === 'MELEE' ? 850 : 400);
          const blastRadius = monster.type === 'KAMIKAZE' ? 1 : 0;
          for (const target of living) {
            if (Math.abs(target.x - cue.x) + Math.abs(target.y - cue.y) <= blastRadius) {
              target.takeDamage(monster.damage, false);
            }
          }
          room.explosions.push({ x: cue.x, y: cue.y, isCenter: true });
          if (monster.type === 'KAMIKAZE') {
            monster.isAlive = false;
            occupied.delete(monster.y * width + monster.x);
          }
        }
        continue;
      }
      const route = routes.get(monster.y * width + monster.x);
      if (!route?.target.isAlive) continue;
      const target = route.target;
      const dx = target.x - monster.x;
      const dy = target.y - monster.y;
      const distance = Math.abs(dx) + Math.abs(dy);
      const canShoot = monster.type === 'RANGED' && distance <= 5 && (dx === 0 || dy === 0) &&
        Array.from({ length: Math.max(0, distance - 1) }, (_, i) => i + 1)
          .every(i => this.canWalkOn(room, monster.x + Math.sign(dx) * i, monster.y + Math.sign(dy) * i));
      const beginnerStrike = room.wave <= 3 && monster.type === 'MELEE' && distance <= 1;
      if (canShoot || beginnerStrike || (monster.type === 'KAMIKAZE' && distance <= 1)) {
        if (now >= monster.nextMoveAt && now - monster.lastAttackAt >= monster.attackCooldown) {
          monster.lastAttackAt = now;
          monster.attackCue = monster.type === 'KAMIKAZE'
            ? { x: monster.x, y: monster.y, resolvesAt: now + 950 }
            : { x: target.x, y: target.y, resolvesAt: now + (beginnerStrike ? 750 : 650) };
        }
      } else if (distance <= 1) {
        if (now - monster.lastAttackAt >= monster.attackCooldown) {
          monster.lastAttackAt = now;
          target.takeDamage(monster.damage, false);
        }
      } else if (now >= monster.nextMoveAt) {
        const reactsToBombs = monster.type === 'SPEED' || monster.type === 'ELITE';
        const threatened = reactsToBombs && threats[monster.y][monster.x] <= now + 950;
        const choices = steps.flatMap(([sx, sy]) => {
          const x = monster.x + sx;
          const y = monster.y + sy;
          const key = y * width + x;
          const next = routes.get(key);
          if (!next || occupied.has(key) || !this.canWalkOn(room, x, y)) return [];
          if (reactsToBombs && threats[y][x] <= now + 800) return [];
          const detour = room.wave <= 3 ? -1 : 1;
          if (!threatened && next.distance > route.distance + detour) return [];
          return [{ x, y, distance: next.distance }];
        }).sort((a, b) => a.distance - b.distance);
        const next = choices[0];
        if (!next) continue;
        occupied.delete(monster.y * width + monster.x);
        monster.direction = next.x > monster.x ? 'RIGHT' : next.x < monster.x ? 'LEFT' :
          next.y > monster.y ? 'DOWN' : 'UP';
        monster.x = next.x;
        monster.y = next.y;
        occupied.add(monster.y * width + monster.x);
        monster.nextMoveAt = now + Math.max(360, (room.wave <= 4 ? 760 : 630) / monster.speed);
      }
    }
  }

  private updateBossAI(
    room: InternalRoom,
    alivePlayers: PlayerEntity[],
    now: number,
  ): void {
    const boss = room.boss;
    if (!boss || !boss.isAlive) return;

    // Boss di chuyển tuần tự
    if (room.tick % (boss.rageMode ? 8 : 11) === 0 && !room.nuclearWarning) {
      const target = alivePlayers.reduce<PlayerEntity | undefined>((nearest, candidate) => {
        const distance = (player: PlayerEntity) => Math.abs(player.x - boss.x) + Math.abs(player.y - boss.y);
        return !nearest || distance(candidate) < distance(nearest) ? candidate : nearest;
      }, undefined);
      if (target) {
        const next = this.findBossStep(room, boss, target, alivePlayers);
        if (next) ({ x: boss.x, y: boss.y } = next);
      }
    }

    // Thực thi State Machine & Kỹ năng
    const skillResult = boss.updateBossStateMachine(now, alivePlayers);
    if (!skillResult) return;

    const { action, payload } = skillResult;
    const p = payload as Record<string, unknown> | undefined;

    switch (action) {
      case 'ULTIMATE': {
        if (room.nuclearWarning) break;
        const patterns = {
          FOREST_KING: 'cross', DESERT_SERPENT: 'row',
          FROST_GOLEM: 'ring', INFERNO_TITAN: 'diagonal', VOID_OVERLORD: undefined,
        } as const;
        const origin = boss.type === 'DESERT_SERPENT' ? alivePlayers[0] ?? boss : boss;
        room.nuclearWarning = {
          x: Math.round(origin.x), y: Math.round(origin.y),
          radius: boss.type === 'DESERT_SERPENT' ? 4 : 3,
          pattern: patterns[boss.type], explodeAt: now + 2400,
        };
        break;
      }
      case 'SPAWN_MINIONS': {
        const count = Math.max(0, Math.min((p?.count as number) || 3,
          5 - room.monsters.filter((monster) => monster.isAlive).length));
        const occupied = [...alivePlayers, ...room.monsters.filter((monster) => monster.isAlive)];
        const positions = room.map.flatMap((row, y) => row.flatMap((_, x) => {
          const distance = Math.abs(x - boss.x) + Math.abs(y - boss.y);
          return distance > 0 && distance <= 3 && this.canWalkOn(room, x, y) &&
            !occupied.some((entity) => Math.abs(entity.x - x) + Math.abs(entity.y - y) <= 1)
            ? [{ x, y, distance }] : [];
        })).sort((a, b) => a.distance - b.distance);
        positions.slice(0, count).forEach(({ x, y }, index) => {
          room.monsters.push(new Monster(`boss_minion_${now}_${index}`, 'MELEE', x, y));
        });
        break;
      }
      case 'STUN_PLAYERS': {
        const pIds = (p?.playerIds as string[]) || [];
        const dur = (p?.durationMs as number) || 1500;
        for (const pid of pIds) {
          const target = room.players.get(pid);
          if (target) target.applyStun(Math.min(600, dur));
        }
        break;
      }
      case 'TRIGGER_SANDSTORM': {
        room.sandstormActive = true;
        room.sandstormExpiresAt = now + ((p?.durationMs as number) || 5000);
        break;
      }
      case 'DASH': {
        this.repositionBoss(room, boss, alivePlayers, Number(p?.targetX), Number(p?.targetY));
        break;
      }
      case 'FREEZE_NEARBY_BOMBS': {
        const rad = (p?.radius as number) || 5;
        const delay = (p?.delayAddedMs as number) || 3000;
        for (const bomb of room.bombs) {
          if (!bomb.isFrozen && Math.hypot(bomb.x - boss.x, bomb.y - boss.y) <= rad) {
            bomb.isFrozen = true;
            bomb.explodeAt += Math.min(1100, delay);
          }
        }
        break;
      }
      case 'FREEZE_PLAYER': {
        const pid = p?.targetPlayerId as string | undefined;
        if (pid) {
          const target = room.players.get(pid);
          if (target) target.applyFreeze(Math.min(750, (p?.durationMs as number) || 750));
        }
        break;
      }
      case 'INFERNO_SPECIAL': {
        // Phun lửa 5x5
        const cx = Math.round(boss.x);
        const cy = Math.round(boss.y);
        for (let i = -2; i <= 2; i++) {
          room.explosions.push({ x: cx + i, y: cy, isCenter: false });
          room.explosions.push({ x: cx, y: cy + i, isCenter: false });
        }
        // Gây sát thương người chơi đứng trong vùng lửa
        for (const player of alivePlayers) {
          const dx = Math.abs(player.x - cx);
          const dy = Math.abs(player.y - cy);
          if ((dx === 0 && dy <= 2) || (dy === 0 && dx <= 2)) {
            player.takeDamage(24, false);
          }
        }
        break;
      }
      case 'INFERNO_BOMB_RAIN': {
        const targets = alivePlayers.flatMap(({ x, y }) =>
          [[x + 1, y], [x, y + 1]].map(([tx, ty]) => ({ x: Math.round(tx), y: Math.round(ty) })),
        );
        for (const { x, y } of targets) {
          if (!this.canWalkOn(room, x, y)) continue;
          room.bombs.push({
            id: `${boss.id}-${now}-${x}-${y}`,
            ownerId: boss.id,
            x,
            y,
            range: 2,
            plantedAt: now,
            explodeAt: now + GAME_CONSTANTS.BOMB_TIMER_MS,
          });
        }
        break;
      }
      case 'TELEPORT_TO_PLAYER': {
        this.repositionBoss(room, boss, alivePlayers, Number(p?.targetX), Number(p?.targetY));
        break;
      }
      case 'TRIGGER_NUCLEAR_WARNING': {
        room.nuclearWarning = {
          x: Math.round(boss.x),
          y: Math.round(boss.y),
          radius: Math.min(4, (p?.radius as number) || 4),
          explodeAt: now + ((p?.warningMs as number) || 4000),
        };
        break;
      }
    }
  }

  private findBossStep(room: InternalRoom, boss: BaseBossEntity, target: PlayerEntity, players: PlayerEntity[]) {
    const width = GAME_CONSTANTS.MAP_WIDTH;
    const distance = (x: number, y: number) => Math.abs(target.x - x) + Math.abs(target.y - y);
    const queue: { x: number; y: number; first?: { x: number; y: number } }[] = [{ x: boss.x, y: boss.y }];
    const visited = new Set([boss.y * width + boss.x]);
    for (let i = 0; i < queue.length; i++) {
      const { x, y, first } = queue[i];
      if (distance(x, y) <= 2) return first;
      for (const [sx, sy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + sx;
        const ny = y + sy;
        const key = ny * width + nx;
        if (visited.has(key) || !this.canWalkOn(room, nx, ny) ||
          players.some(p => p.x === nx && p.y === ny)) continue;
        visited.add(key);
        queue.push({ x: nx, y: ny, first: first ?? { x: nx, y: ny } });
      }
    }
  }

  private repositionBoss(room: InternalRoom, boss: BaseBossEntity, players: PlayerEntity[], x: number, y: number): void {
    const landing = [[x + 2, y], [x - 2, y], [x, y + 2], [x, y - 2]]
      .find(([tx, ty]) => Number.isInteger(tx) && Number.isInteger(ty) && this.canWalkOn(room, tx, ty) &&
        players.every(player => Math.abs(player.x - tx) + Math.abs(player.y - ty) >= 2));
    if (landing) [boss.x, boss.y] = landing;
  }

  private triggerNuclearExplosion(
    room: InternalRoom,
    warning: BossWarning,
  ): void {
    for (let dy = -warning.radius; dy <= warning.radius; dy++) {
      for (let dx = -warning.radius; dx <= warning.radius; dx++) {
        if (isBossHazardTile(warning, warning.x + dx, warning.y + dy)) {
          const nx = warning.x + dx;
          const ny = warning.y + dy;
          if (nx >= 0 && nx < GAME_CONSTANTS.MAP_WIDTH && ny >= 0 && ny < GAME_CONSTANTS.MAP_HEIGHT) {
            room.explosions.push({ x: nx, y: ny, isCenter: dx === 0 && dy === 0 });
          }
        }
      }
    }

    // Sát thương cực lớn cho toàn bộ người chơi trong phạm vi
    for (const player of room.players.values()) {
      if (player.isAlive && isBossHazardTile(warning, player.x, player.y)) {
        player.takeDamage(32, false);
      }
    }
  }

  private triggerExplosion(room: InternalRoom, bomb: BombState): void {
    const cells = traceBlast(room.map, bomb.x, bomb.y, bomb.range);
    for (const cell of cells) {
      if (!cell.isCenter && room.map[cell.y][cell.x] === TileType.SOFT_BOX) {
        room.map[cell.y][cell.x] = TileType.EMPTY;
        this.maybeSpawnPowerUp(room, cell.x, cell.y);
      }
    }
    room.explosions.push(...cells);

    // 1. Sát thương lên người chơi
    for (const cell of cells) {
      for (const player of room.players.values()) {
        if (player.isAlive && Math.round(player.x) === cell.x && Math.round(player.y) === cell.y) {
          const selfDamage = room.wave === 1 ? 12 : 25;
          const damage = room.gameMode === 'PVP' ? 50 :
            bomb.ownerId === room.boss?.id ? 26 : bomb.ownerId === player.id ? selfDamage : 12;
          player.takeDamage(damage, room.gameMode === 'PVP');
        }
      }

      // 2. Sát thương lên quái thường (PvE)
      for (const m of room.monsters) {
        if (m.isAlive && Math.round(m.x) === cell.x && Math.round(m.y) === cell.y) {
          const survived = m.takeDamage(50);
          if (!survived) {
            // Rớt Xu khi quái chết
            const bombOwner = room.players.get(bomb.ownerId);
            const luck = bombOwner ? bombOwner.luck : 10;
            room.coinsDropped.push(...m.generateDrops(luck));
          }
        }
      }

      // 3. Sát thương lên Boss (PvE)
      if (room.boss && room.boss.isAlive && bomb.ownerId !== room.boss.id) {
        if (
          cell.x >= Math.floor(room.boss.x) &&
          cell.x < Math.floor(room.boss.x) + room.boss.width &&
          cell.y >= Math.floor(room.boss.y) &&
          cell.y < Math.floor(room.boss.y) + room.boss.height
        ) {
          const survived = room.boss.takeDamage(40, false);
          if (!survived) {
            room.coinsDropped.push(...room.boss.generateBossDrops());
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

  private checkPowerUpPickup(room: InternalRoom, player: PlayerEntity): void {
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

  private checkCoinPickup(room: InternalRoom, player: PlayerEntity): void {
    const px = Math.round(player.x);
    const py = Math.round(player.y);

    room.coinsDropped = room.coinsDropped.filter((coin) => {
      if (coin.x === px && coin.y === py) {
        player.addCoins(coin.amount);
        player.score += coin.amount * 2;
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
    // Không thể đi xuyên qua tường cứng và thùng gỗ
    if (tile === TileType.HARD_WALL || tile === TileType.SOFT_BOX) return false;

    // Không thể đi xuyên qua bom
    return !room.bombs.some((b) => b.x === x && b.y === y);
  }

  /**
   * Sinh bản đồ dựa theo Biome (Village, Desert, Ice)
   */
  private generateMap(biome: BiomeType = 'VILLAGE', symmetric = false): number[][] {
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
        // Địa hình đặc thù theo Biome
        else {
          const rand = Math.random();
          if (rand < 0.12) {
            if (biome === 'VILLAGE') row.push(TileType.BUSH); // Bụi cây
            else if (biome === 'DESERT') row.push(TileType.QUICKSAND); // Cát lầy
            else row.push(TileType.ICE_SLIDE); // Mặt băng trượt
          } else if (rand < 0.65) {
            row.push(TileType.SOFT_BOX);
          } else {
            row.push(TileType.EMPTY);
          }
        }
      }
      map.push(row);
    }
    if (symmetric) {
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const sourceX = Math.min(x, width - 1 - x);
          const sourceY = Math.min(y, height - 1 - y);
          map[y][x] = map[sourceY][sourceX];
        }
      }
    }

    return map;
  }

  private createSnapshot(room: InternalRoom): GameSnapshot {
    const playersObj: Record<string, PlayerState> = {};
    for (const [id, player] of room.players.entries()) {
      playersObj[id] = player.toJSON();
    }

    return {
      tick: room.tick,
      timestamp: Date.now(),
      gameMode: room.gameMode,
      biome: room.biome,
      map: room.map,
      players: playersObj,
      bombs: [...room.bombs],
      explosions: [...room.explosions],
      powerUps: [...room.powerUps],
      timeRemainingSec: room.timeRemainingSec,
      isGameOver: room.status === 'ENDED',
      winnerId: room.winnerId,

      wave: room.wave,
      pvePhase: room.pvePhase,
      shopReadyIds: room.pvePhase === 'SHOP_PHASE' ? [...room.shopReady] : undefined,
      waveReward: room.waveReward,
      boss: room.boss ? room.boss.toBossJSON() : null,
      monsters: room.monsters.map((m) => m.toJSON()),
      coinsDropped: [...room.coinsDropped],
      sandstormActive: room.sandstormActive,
      nuclearWarning: room.nuclearWarning,
      entranceEndsAt: room.entranceEndsAt,
    };
  }
}
