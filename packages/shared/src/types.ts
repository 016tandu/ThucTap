export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'NONE';

export enum TileType {
  EMPTY = 0,
  HARD_WALL = 1,
  SOFT_BOX = 2,
}

export enum PowerUpType {
  BOMB_UP = 'BOMB_UP',
  FIRE_UP = 'FIRE_UP',
  SPEED_UP = 'SPEED_UP',
  SHIELD = 'SHIELD',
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
}

export interface BombState {
  id: string;
  ownerId: string;
  x: number; // Tile coordinate
  y: number;
  range: number;
  plantedAt: number; // timestamp
  explodeAt: number;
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

export interface GameSnapshot {
  tick: number;
  timestamp: number;
  map: number[][]; // 2D array of TileType
  players: Record<string, PlayerState>;
  bombs: BombState[];
  explosions: ExplosionCell[];
  powerUps: PowerUpItem[];
  timeRemainingSec: number;
  isGameOver: boolean;
  winnerId: string | null;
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
  /** Difficulty for AI bots in this room */
  botDifficulty?: BotDifficulty;
}

export interface ChatMessage {
  id: string;
  senderName: string;
  senderId: string;
  text: string;
  timestamp: number;
}
