export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'NONE';

export type GameMode = 'PVP' | 'PVE';

export interface BossWarning {
  x: number;
  y: number;
  radius: number;
  explodeAt: number;
  pattern?: 'cross' | 'row' | 'ring' | 'diagonal';
}

export function isBossHazardTile(warning: BossWarning, x: number, y: number): boolean {
  const dx = Math.abs(x - warning.x);
  const dy = Math.abs(y - warning.y);
  if (Math.max(dx, dy) > warning.radius) return false;
  if (warning.pattern === 'cross') return dx === 0 || dy === 0;
  if (warning.pattern === 'row') return dy === 0;
  if (warning.pattern === 'ring') return Math.max(dx, dy) === warning.radius;
  if (warning.pattern === 'diagonal') return dx === dy;
  return Math.hypot(dx, dy) <= warning.radius;
}

export type BiomeType = 'VILLAGE' | 'DESERT' | 'ICE';

export type PvEPhase = 'WAVE_ACTIVE' | 'WAVE_COMPLETED' | 'SHOP_PHASE' | 'WAVE_PREPARE';

export enum TileType {
  EMPTY = 0,
  HARD_WALL = 1,
  SOFT_BOX = 2,
  BUSH = 3,       // Làng Mạc (Village): Cho phép nhân vật ẩn nấp / mờ đi
  QUICKSAND = 4,  // Sa Mạc (Desert): Giảm 20% tốc độ di chuyển
  ICE_SLIDE = 5,  // Băng Giá (Ice): Quán tính trượt thêm khi thả phím
}

export enum PowerUpType {
  BOMB_UP = 'BOMB_UP',
  FIRE_UP = 'FIRE_UP',
  SPEED_UP = 'SPEED_UP',
  SHIELD = 'SHIELD',
}

export interface PlayerStats {
  hp: number;
  maxHp: number;
  defense: number; // Tỉ lệ giảm sát thương (%)
  cdr: number;     // Giảm hồi chiêu (%)
  luck: number;    // Tỉ lệ rớt xu / rương (%)
  coins: number;   // Tiền vàng tích lũy
}

export interface PlayerInputPayload {
  direction: Direction;
  placeBomb: boolean;
  seq: number; // Sequence number for client reconciliation
}

export interface PlayerState {
  id: string;
  name: string;
  avatarColor: string;
  x: number; // Grid or world coordinate
  y: number;
  direction: Direction;
  isAlive: boolean;
  score: number;
  bombCount: number;
  maxBombs: number;
  bombRange: number;
  speed: number;
  hasShield: boolean;

  // Extended Stats (PvE & RPG stats)
  hp: number;
  currentHp: number;
  maxHp: number;
  defense: number;
  cdr: number;
  luck: number;
  coins: number;

  // Status effects
  isStunned?: boolean;
  stunExpiresAt?: number;
  isInBush?: boolean;
  isFrozen?: boolean;
  freezeExpiresAt?: number;
  slideVelocity?: { dx: number; dy: number };
}

export interface BombState {
  id: string;
  ownerId: string;
  x: number; // Tile coordinate
  y: number;
  range: number;
  plantedAt: number; // timestamp
  explodeAt: number;
  isFrozen?: boolean; // Frozen bomb by Frost Golem
}

export interface ExplosionCell {
  x: number;
  y: number;
  isCenter: boolean;
}

export interface PowerUpItem {
  id: string;
  x: number;
  y: number;
  type: PowerUpType;
}

export interface CoinDrop {
  id: string;
  x: number;
  y: number;
  amount: number;
}

export type MonsterType = 'MELEE' | 'RANGED' | 'SPEED' | 'KAMIKAZE' | 'TANK' | 'ELITE';

export interface MonsterEntity {
  attackCue?: { x: number; y: number; resolvesAt: number };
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
  direction: Direction;
}

export type BossType =
  | 'FOREST_KING'
  | 'DESERT_SERPENT'
  | 'FROST_GOLEM'
  | 'INFERNO_TITAN'
  | 'VOID_OVERLORD';

export interface BossSkill {
  id: string;
  name: string;
  cooldownMs: number;
  lastUsedAt: number;
}

export interface BossEntity {
  id: string;
  type: BossType;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  defense: number;
  speed: number;
  isAlive: boolean;
  state: 'IDLE' | 'CHASE' | 'ATTACK' | 'SKILL' | 'STUNNED';
  currentSkill?: string | null;
  skills: BossSkill[];
  rageMode?: boolean;
}

export interface WaveConfig {
  waveNumber: number;
  biome: BiomeType;
  totalMonsters: number;
  monstersToSpawn: { type: MonsterType; count: number }[];
  boss?: BossType;
  spawnIntervalMs: number;
}

export interface ShopItem {
  id: string;
  name: string;
  description: string;
  cost: number;
  icon: string;
  effect: {
    type: 'HEAL' | 'MAX_HP' | 'DEFENSE' | 'SPEED' | 'BOMB_SPEED' | 'CDR';
    value: number;
  };
}

export interface GameSnapshot {
  tick: number;
  timestamp: number;
  gameMode?: GameMode;
  biome?: BiomeType;
  map: number[][]; // 2D array of TileType
  players: Record<string, PlayerState>;
  bombs: BombState[];
  explosions: ExplosionCell[];
  powerUps: PowerUpItem[];
  timeRemainingSec: number;
  isGameOver: boolean;
  winnerId: string | null;

  // PvE fields
  wave?: number;
  pvePhase?: PvEPhase;
  shopReadyIds?: string[];
  waveReward?: { base: number; salvagePerPlayer: number; regroup: boolean };
  boss?: BossEntity | null;
  monsters?: MonsterEntity[];
  coinsDropped?: CoinDrop[];
  sandstormActive?: boolean;
  nuclearWarning?: BossWarning | null;
  entranceEndsAt?: number;
}

export interface RoomParticipant {
  id: string;
  name: string;
  isReady: boolean;
  isHost: boolean;
}

export enum BotDifficulty {
  EASY = 'EASY',
  MEDIUM = 'MEDIUM',
  HARD = 'HARD',
}

export interface RoomInfo {
  id: string;
  name: string;
  hasPassword: boolean;
  maxPlayers: number;
  currentPlayers: number;
  status: 'WAITING' | 'PLAYING' | 'ENDED';
  participants: RoomParticipant[];
  botDifficulty?: BotDifficulty;
  gameMode?: GameMode;
  biome?: BiomeType;
}

export interface ChatMessage {
  id: string;
  senderName: string;
  senderId: string;
  text: string;
  timestamp: number;
}
