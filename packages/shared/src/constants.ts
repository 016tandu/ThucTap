export const GAME_CONSTANTS = {
  // Map dimensions (Standard Bomberman grid)
  MAP_WIDTH: 15,
  MAP_HEIGHT: 13,
  TILE_SIZE: 48, // pixels on screen

  // Server tick configuration
  TICK_RATE_HZ: 20, // 20 updates per second
  TICK_INTERVAL_MS: 50, // 1000 / 20

  // Gameplay values
  BOMB_TIMER_MS: 2500, // 2.5 seconds to explode
  EXPLOSION_DURATION_MS: 500, // 0.5s visual duration
  DEFAULT_SPEED: 4, // units per tick
  MATCH_DURATION_SEC: 180, // 3 minutes per match
  FIRST_WAVE_REWARD: 30,
} as const;

export function playerStepMs(speed: number, slowed = false): number {
  const tick = GAME_CONSTANTS.TICK_INTERVAL_MS;
  return tick * Math.max(2, Math.round((slowed ? 950 : 750) / Math.max(1, speed) / tick));
}
