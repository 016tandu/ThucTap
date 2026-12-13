import { useState, useEffect, useCallback, useRef } from 'react';
import { socket } from './services/socket';
import {
  WS_EVENTS,
  type BotDifficulty,
  type GameMode,
  type RoomInfo,
  type GameSnapshot,
  type ChatMessage,
  type Direction,
} from '@bombarena/shared';
import { LobbyView } from './components/LobbyView';
import { RoomView } from './components/RoomView';
import { GameCanvas } from './components/GameCanvas';
import { GameHUD } from './components/GameHUD';
import { ShopModal } from './components/ShopModal';
import { inputHandler } from './engine/InputHandler';
import { sounds } from './utils/sound';
import './App.css';

type ScreenState = 'LOBBY' | 'ROOM' | 'GAME';

export function App() {
  const [screen, setScreen] = useState<ScreenState>('LOBBY');
  const [isConnected, setIsConnected] = useState<boolean>(() => socket.connected);
  const [playerName, setPlayerName] = useState(() => {
    return localStorage.getItem('bombarena_player_name') || `Player_${Math.floor(Math.random() * 900 + 100)}`;
  });
  const [rooms, setRooms] = useState<RoomInfo[]>([]);
  const [currentRoom, setCurrentRoom] = useState<RoomInfo | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [gameSnapshot, setGameSnapshot] = useState<GameSnapshot | null>(null);
  const [socketId, setSocketId] = useState<string>(() => socket.id || '');
  const [shopResult, setShopResult] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(sounds.getMuted());

  const inputSeqRef = useRef(0);
  const prevScoreRef = useRef(0);
  const wasAliveRef = useRef(true);

  // Lưu tên vào localStorage khi thay đổi
  useEffect(() => {
    localStorage.setItem('bombarena_player_name', playerName);
  }, [playerName]);

  // Thiết lập Socket Listeners
  useEffect(() => {
    if (socket.connected) {
      socket.emit(WS_EVENTS.ROOM.LIST_REQUEST);
    }

    const onConnect = () => {
      setIsConnected(true);
      setSocketId(socket.id || '');
      if (!socket.recovered) {
        setCurrentRoom(null);
        setGameSnapshot(null);
        setChatMessages([]);
        setScreen('LOBBY');
      }
      socket.emit(WS_EVENTS.ROOM.LIST_REQUEST);
    };

    const onDisconnect = () => {
      setIsConnected(false);
      if (!socket.active) {
        setCurrentRoom(null);
        setGameSnapshot(null);
        setChatMessages([]);
        setScreen('LOBBY');
      }
    };

    const onRoomList = (list: RoomInfo[]) => {
      setRooms(list);
    };

    const onRoomJoin = (data: { success: boolean; room?: RoomInfo; message?: string }) => {
      if (data.success && data.room) {
        setCurrentRoom(data.room);
        setScreen('ROOM');
        setChatMessages([]);
        sounds.playClick();
      } else {
        alert(data.message || 'Không thể tham gia phòng');
      }
    };

    const onRoomStateUpdate = (room: RoomInfo | null) => {
      if (!room) {
        setCurrentRoom(null);
        setScreen('LOBBY');
      } else {
        setCurrentRoom(room);
        if (room.status === 'WAITING' && screen === 'GAME') {
          setGameSnapshot(null);
          setScreen('ROOM');
        }
      }
    };

    const onChatMessage = (msg: ChatMessage) => {
      setChatMessages((prev) => [...prev, msg]);
      sounds.playClick();
    };

    const onGameStart = () => {
      setScreen('GAME');
      sounds.playPowerUp();
    };

    const onGameSnapshot = (snapshot: GameSnapshot) => {
      // Âm thanh nổ bom khi phát hiện vụ nổ mới
      if (snapshot.tick === 0) {
        prevScoreRef.current = 0;
        wasAliveRef.current = true;
      }
      if (snapshot.explosions.length > 0) {
        sounds.playExplosion();
      }

      // Âm thanh nhặt đồ khi điểm số tăng
      const me = snapshot.players[socket.id || socketId];
      if (me) {
        if (me.score > prevScoreRef.current) {
          sounds.playPowerUp();
        }
        if (!me.isAlive && wasAliveRef.current) sounds.playDeath();
        wasAliveRef.current = me.isAlive;
        prevScoreRef.current = me.score;
      }

      if (snapshot.pvePhase !== 'SHOP_PHASE') setShopResult(null);
      setGameSnapshot(snapshot);
    };

    const onShopUpdate = (res: { success: boolean; message: string }) => {
      setShopResult(res.message);
      if (res.success) {
        sounds.playShopSuccess();
      } else {
        sounds.playShopFail();
      }
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on(WS_EVENTS.ROOM.LIST_RESPONSE, onRoomList);
    socket.on(WS_EVENTS.ROOM.JOIN, onRoomJoin);
    socket.on(WS_EVENTS.ROOM.STATE_UPDATE, onRoomStateUpdate);
    socket.on(WS_EVENTS.ROOM.CHAT_MESSAGE, onChatMessage);
    socket.on(WS_EVENTS.GAME.START, onGameStart);
    socket.on(WS_EVENTS.GAME.STATE_SNAPSHOT, onGameSnapshot);
    socket.on(WS_EVENTS.PVE.SHOP_UPDATE, onShopUpdate);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off(WS_EVENTS.ROOM.LIST_RESPONSE, onRoomList);
      socket.off(WS_EVENTS.ROOM.JOIN, onRoomJoin);
      socket.off(WS_EVENTS.ROOM.STATE_UPDATE, onRoomStateUpdate);
      socket.off(WS_EVENTS.ROOM.CHAT_MESSAGE, onChatMessage);
      socket.off(WS_EVENTS.GAME.START, onGameStart);
      socket.off(WS_EVENTS.GAME.STATE_SNAPSHOT, onGameSnapshot);
      socket.off(WS_EVENTS.PVE.SHOP_UPDATE, onShopUpdate);
    };
  }, [screen, socketId]);

  // Thao tác Phòng
  const handleCreateRoom = (roomName: string) => {
    sounds.playClick();
    if (!socket.connected) {
      alert('Chưa kết nối tới máy chủ! Đang tự động kết nối lại...');
      socket.connect();
      return;
    }
    socket.emit(WS_EVENTS.ROOM.CREATE, { roomName, playerName, gameMode: 'PVP' });
  };

  const handleJoinRoom = (roomId: string) => {
    sounds.playClick();
    if (!socket.connected) {
      socket.connect();
    }
    socket.emit(WS_EVENTS.ROOM.JOIN, { roomId, playerName });
  };

  const handleRefreshRooms = () => {
    sounds.playClick();
    socket.emit(WS_EVENTS.ROOM.LIST_REQUEST);
  };

  const handleToggleReady = () => {
    sounds.playClick();
    if (currentRoom) {
      socket.emit(WS_EVENTS.ROOM.SET_READY, { roomId: currentRoom.id });
    }
  };

  const handleAddBot = () => {
    sounds.playClick();
    if (currentRoom) {
      socket.emit(WS_EVENTS.ROOM.ADD_BOT, { roomId: currentRoom.id });
    }
  };

  const handleSetDifficulty = (difficulty: BotDifficulty) => {
    if (currentRoom) {
      socket.emit(WS_EVENTS.ROOM.SET_DIFFICULTY, { roomId: currentRoom.id, difficulty });
    }
  };

  const handleSetMode = (mode: GameMode) => {
    if (currentRoom) {
      socket.emit(WS_EVENTS.ROOM.SET_MODE, { roomId: currentRoom.id, mode });
    }
  };

  const handleBuyShopItem = (itemId: string) => {
    if (currentRoom && socket.connected) {
      socket.emit(WS_EVENTS.PVE.SHOP_BUY, { roomId: currentRoom.id, itemId });
    }
  };

  const handleStartGame = () => {
    sounds.playClick();
    if (currentRoom) {
      socket.emit(WS_EVENTS.GAME.START, { roomId: currentRoom.id });
    }
  };

  const handleSendMessage = (text: string) => {
    if (currentRoom) {
      socket.emit(WS_EVENTS.ROOM.CHAT_MESSAGE, {
        roomId: currentRoom.id,
        text,
        senderName: playerName,
      });
    }
  };

  const handleLeaveRoom = () => {
    sounds.playClick();
    if (currentRoom) socket.emit(WS_EVENTS.ROOM.LEAVE, { roomId: currentRoom.id });
    setCurrentRoom(null);
    setGameSnapshot(null);
    setChatMessages([]);
    setScreen('LOBBY');
  };

  const handleToggleMute = () => {
    const muted = sounds.toggleMute();
    setIsMuted(muted);
  };

  const shopOpen = gameSnapshot?.gameMode === 'PVE' && gameSnapshot.pvePhase === 'SHOP_PHASE';

  // Keyboard controls during GAME screen
  const sendInput = useCallback(
    (direction: Direction, placeBomb: boolean) => {
      if (screen !== 'GAME' || !currentRoom || !socket.connected) return;
      const plant = placeBomb && !shopOpen;
      if (plant) {
        sounds.playBombPlant();
      }
      socket.emit(WS_EVENTS.GAME.PLAYER_INPUT, {
        roomId: currentRoom.id,
        input: {
          direction,
          placeBomb: plant,
          seq: ++inputSeqRef.current,
        },
      });
    },
    [screen, currentRoom, shopOpen],
  );

  useEffect(() => {
    if (screen !== 'GAME' || !isConnected) return;

    inputHandler.start((direction, placeBomb) => {
      sendInput(direction, placeBomb);
    });

    return () => {
      inputHandler.stop();
    };
  }, [screen, sendInput, isConnected]);

  return (
    <div className="app-root">
      {/* Top Universal App Navigation Bar */}
      <header className="global-header">
        <div className="brand-badge">
          <span className="bomb-icon" aria-hidden="true">💣</span>
          <h1 className="brand-text">BombArena Online</h1>
        </div>

        <div className="header-meta">
          <div className={`status-pill ${isConnected ? 'online' : 'offline'}`} role="status">
            <span className="dot" aria-hidden="true" />
            {isConnected ? 'Đã kết nối' : socket.active ? 'Đang kết nối lại' : 'Mất kết nối'}
          </div>

          <button
            className="sound-toggle-btn"
            onClick={handleToggleMute}
            aria-label={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            title={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          >
            {isMuted ? '🔇' : '🔊'}
          </button>
        </div>
      </header>

      {/* Screen Routing */}
      {screen === 'LOBBY' && (
        <LobbyView
          playerName={playerName}
          setPlayerName={setPlayerName}
          rooms={rooms}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onRefresh={handleRefreshRooms}
        />
      )}

      {screen === 'ROOM' && currentRoom && (
        <RoomView
          room={currentRoom}
          currentUserId={socket.id || socketId}
          chatMessages={chatMessages}
          onToggleReady={handleToggleReady}
          onAddBot={handleAddBot}
          onSetDifficulty={handleSetDifficulty}
          onSetMode={handleSetMode}
          onStartGame={handleStartGame}
          onSendMessage={handleSendMessage}
          onLeaveRoom={handleLeaveRoom}
        />
      )}

      {screen === 'GAME' && (
        <div className="game-screen-wrapper">
          <GameHUD
            snapshot={gameSnapshot}
            currentUserId={socket.id || socketId}
            onBackToRoom={() => {
              if (currentRoom) socket.emit(WS_EVENTS.GAME.RETURN_TO_ROOM, { roomId: currentRoom.id });
            }}
          />
          <GameCanvas snapshot={gameSnapshot} currentUserId={socket.id || socketId} />
          {gameSnapshot?.gameMode === 'PVE' && gameSnapshot.wave === 1 && (
            <p className="pve-start-hint">WASD hoặc phím mũi tên để di chuyển · Space đặt bom · Rời ô viền cam trước khi nổ</p>
          )}

          {/* Inter-Wave Shop Modal */}
          {shopOpen && gameSnapshot && !gameSnapshot.isGameOver && (
            <ShopModal
              ready={gameSnapshot.shopReadyIds?.includes(socket.id || socketId) ?? false}
              readyCount={gameSnapshot.shopReadyIds?.length ?? 0}
              teamSize={Object.values(gameSnapshot.players).filter(player => player.isAlive).length}
              onReady={(ready) => currentRoom && socket.emit(WS_EVENTS.PVE.SHOP_READY, {
                roomId: currentRoom.id, wave: gameSnapshot.wave ?? 1, ready,
              })}
              reward={gameSnapshot.waveReward}
              player={gameSnapshot.players[socket.id || socketId]}
              onBuyItem={handleBuyShopItem}
              isConnected={isConnected}
              result={shopResult}
            />
          )}
        </div>
      )}
    </div>
  );
}

export default App;
