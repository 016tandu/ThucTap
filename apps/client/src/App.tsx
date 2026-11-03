import { useState, useEffect, useCallback, useRef } from 'react';
import { socket } from './services/socket';
import { WS_EVENTS, type BotDifficulty, type RoomInfo, type GameSnapshot, type ChatMessage, type Direction } from '@bombarena/shared';
import { LobbyView } from './components/LobbyView';
import { RoomView } from './components/RoomView';
import { GameCanvas } from './components/GameCanvas';
import { GameHUD } from './components/GameHUD';
import { sounds } from './utils/sound';
import './App.css';

type ScreenState = 'LOBBY' | 'ROOM' | 'GAME';

export function App() {
  const [screen, setScreen] = useState<ScreenState>('LOBBY');
  const [isConnected, setIsConnected] = useState<boolean>(socket.connected);
  const [playerName, setPlayerName] = useState(() => {
    return localStorage.getItem('bombarena_player_name') || `Player_${Math.floor(Math.random() * 900 + 100)}`;
  });
  const [rooms, setRooms] = useState<RoomInfo[]>([]);
  const [currentRoom, setCurrentRoom] = useState<RoomInfo | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [gameSnapshot, setGameSnapshot] = useState<GameSnapshot | null>(null);
  const [socketId, setSocketId] = useState<string>(socket.id || '');
  const [isMuted, setIsMuted] = useState<boolean>(sounds.getMuted());

  const inputSeqRef = useRef(0);
  const prevExplosionCountRef = useRef(0);
  const prevScoreRef = useRef(0);

  // Lưu tên vào localStorage khi thay đổi
  useEffect(() => {
    localStorage.setItem('bombarena_player_name', playerName);
  }, [playerName]);

  // Thiết lập Socket Listeners và xử lý Race Condition khi socket đã kết nối sẵn
  useEffect(() => {
    if (socket.connected) {
      setIsConnected(true);
      setSocketId(socket.id || '');
      socket.emit(WS_EVENTS.ROOM.LIST_REQUEST);
    }

    const onConnect = () => {
      setIsConnected(true);
      setSocketId(socket.id || '');
      socket.emit(WS_EVENTS.ROOM.LIST_REQUEST);
    };

    const onDisconnect = () => {
      setIsConnected(false);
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
      if (snapshot.explosions.length > 0 && prevExplosionCountRef.current === 0) {
        sounds.playExplosion();
      }
      prevExplosionCountRef.current = snapshot.explosions.length;

      // Âm thanh nhặt đồ khi điểm số tăng
      const me = snapshot.players[socket.id || socketId];
      if (me) {
        if (me.score > prevScoreRef.current) {
          sounds.playPowerUp();
        }
        if (!me.isAlive && prevScoreRef.current > 0) {
          sounds.playDeath();
        }
        prevScoreRef.current = me.score;
      }

      setGameSnapshot(snapshot);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on(WS_EVENTS.ROOM.LIST_RESPONSE, onRoomList);
    socket.on(WS_EVENTS.ROOM.JOIN, onRoomJoin);
    socket.on(WS_EVENTS.ROOM.STATE_UPDATE, onRoomStateUpdate);
    socket.on(WS_EVENTS.ROOM.CHAT_MESSAGE, onChatMessage);
    socket.on(WS_EVENTS.GAME.START, onGameStart);
    socket.on(WS_EVENTS.GAME.STATE_SNAPSHOT, onGameSnapshot);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off(WS_EVENTS.ROOM.LIST_RESPONSE, onRoomList);
      socket.off(WS_EVENTS.ROOM.JOIN, onRoomJoin);
      socket.off(WS_EVENTS.ROOM.STATE_UPDATE, onRoomStateUpdate);
      socket.off(WS_EVENTS.ROOM.CHAT_MESSAGE, onChatMessage);
      socket.off(WS_EVENTS.GAME.START, onGameStart);
      socket.off(WS_EVENTS.GAME.STATE_SNAPSHOT, onGameSnapshot);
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
    socket.emit(WS_EVENTS.ROOM.CREATE, { roomName, playerName });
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
    setCurrentRoom(null);
    setScreen('LOBBY');
    socket.emit(WS_EVENTS.ROOM.LIST_REQUEST);
  };

  const handleToggleMute = () => {
    const muted = sounds.toggleMute();
    setIsMuted(muted);
  };

  // Keyboard controls during GAME screen
  const sendInput = useCallback(
    (direction: Direction, placeBomb: boolean) => {
      if (screen !== 'GAME' || !currentRoom) return;
      if (placeBomb) {
        sounds.playBombPlant();
      }
      socket.emit(WS_EVENTS.GAME.PLAYER_INPUT, {
        roomId: currentRoom.id,
        input: {
          direction,
          placeBomb,
          seq: ++inputSeqRef.current,
        },
      });
    },
    [screen, currentRoom],
  );

  useEffect(() => {
    if (screen !== 'GAME') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      let dir: Direction = 'NONE';
      let bomb = false;

      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') dir = 'UP';
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') dir = 'DOWN';
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') dir = 'LEFT';
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') dir = 'RIGHT';

      if (e.key === ' ' || e.code === 'Space') bomb = true;

      if (dir !== 'NONE' || bomb) {
        sendInput(dir, bomb);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [screen, sendInput]);

  return (
    <div className="app-root">
      {/* Top Universal Navbar */}
      <header className="global-header">
        <div className="brand-badge">
          <span className="bomb-icon">💣</span>
          <span className="brand-text">BOMB<b>ARENA</b></span>
          <span className="version-pill">v1.0 (Live)</span>
        </div>

        <div className="header-meta">
          <div className={`status-pill ${isConnected ? 'online' : 'offline'}`}>
            <span className="dot" />
            <span>{isConnected ? 'Server Online (Port 4000)' : 'Mất kết nối máy chủ'}</span>
          </div>

          <button className="sound-toggle-btn" onClick={handleToggleMute} title="Bật/Tắt âm thanh">
            {isMuted ? '🔇 Tắt tiếng' : '🔊 Âm thanh'}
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
            onBackToRoom={() => setScreen('ROOM')}
          />
          <GameCanvas snapshot={gameSnapshot} currentUserId={socket.id || socketId} />
        </div>
      )}
    </div>
  );
}

export default App;
