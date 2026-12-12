export const WS_EVENTS = {
  // Kết nối và định danh
  CONNECTION: {
    INIT: 'connection:init',
    PING: 'connection:ping',
    PONG: 'connection:pong',
  },

  // Phòng chờ (Lobby & Room)
  ROOM: {
    LIST_REQUEST: 'room:list-request',
    LIST_RESPONSE: 'room:list-response',
    CREATE: 'room:create',
    JOIN: 'room:join',
    LEAVE: 'room:leave',
    STATE_UPDATE: 'room:state-update',
    SET_READY: 'room:set-ready',
    ADD_BOT: 'room:add-bot',
    CHAT_MESSAGE: 'room:chat-message',
    SET_DIFFICULTY: 'room:set-difficulty',
    SET_MODE: 'room:set-mode',
  },

  // Tiến trình trận đấu (Game Play)
  GAME: {
    START: 'game:start',
    RETURN_TO_ROOM: 'game:return-to-room',
    PLAYER_INPUT: 'game:player-input',
    STATE_SNAPSHOT: 'game:state-snapshot',
    BOMB_PLACED: 'game:bomb-placed',
    BOMB_EXPLODED: 'game:bomb-exploded',
    PLAYER_ELIMINATED: 'game:player-eliminated',
    GAME_OVER: 'game:over',
  },

  // Chế độ PvE & Đa bản đồ (PvE Engine)
  PVE: {
    WAVE_START: 'pve:wave-start',
    WAVE_COMPLETE: 'pve:wave-complete',
    SHOP_BUY: 'pve:shop-buy',
    SHOP_READY: 'pve:shop-ready',
    SHOP_UPDATE: 'pve:shop-update',
    BOSS_SKILL: 'pve:boss-skill',
    SANDSTORM: 'pve:sandstorm',
  },
} as const;
