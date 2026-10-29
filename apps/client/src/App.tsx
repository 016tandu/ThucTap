import { useState, useEffect, useCallback, useRef } from 'react';
import { socket } from './services/socket';
import { WS_EVENTS, type RoomInfo, type GameSnapshot, type ChatMessage, type Direction } from '@bombarena/shared';
import { LobbyView } from './components/LobbyView';
import { RoomView } from './components/RoomView';
import { GameCanvas } from './components/GameCanvas';
import { GameHUD } from './components/GameHUD';
import './App.css';

type ScreenState = 'LOBBY' | 'ROOM' | 'GAME';

export function App() {
  const [screen, setScreen] = useState<ScreenState>('LOBBY');
  const [playerName, setPlayerName] = useState(() => {
    return localStorage.getItem('bombarena_player_name') || `Player_${Math.floor(Math.random() * 900 + 100)}`;
  });
  const [rooms, setRooms] = useState<RoomInfo[]>([]);
  const [currentRoom, setCurrentRoom] = useState<RoomInfo | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [gameSnapshot, setGameSnapshot] = useState<GameSnapshot | null>(null);
  const [socketId, setSocketId] = useState<string>('');

  const inputSeqRef = useRef(0);

  // Lưu tên vào localStorage khi thay đổi
  useEffect(() => {
    localStorage.setItem('bombarena_player_name', playerName);
  }, [playerName]);

  // Thiết lập Socket Listeners
  useEffect(() => {
    socket.on('connect', () => {
      setSocketId(socket.id || '');
      socket.emit(WS_EVENTS.ROOM.LIST_REQUEST);
    });

    socket.on(WS_EVENTS.ROOM.LIST_RESPONSE, (list: RoomInfo[]) => {
      setRooms(list);
    });

    socket.on(WS_EVENTS.ROOM.JOIN, (data: { success: boolean; room?: RoomInfo; message?: string }) => {
      if (data.success && data.room) {
        setCurrentRoom(data.room);
        setScreen('ROOM');
        setChatMessages([]);
      } else {
        alert(data.message || 'Không thể tham gia phòng');
      }
    });

    socket.on(WS_EVENTS.ROOM.STATE_UPDATE, (room: RoomInfo | null) => {
      if (!room) {
        setCurrentRoom(null);
        setScreen('LOBBY');
      } else {
        setCurrentRoom(room);
        if (room.status === 'WAITING' && screen === 'GAME') {
          setScreen('ROOM');
        }
      }
    });

    socket.on(WS_EVENTS.ROOM.CHAT_MESSAGE, (msg: ChatMessage) => {
      setChatMessages((prev) => [...prev, msg]);
    });

    socket.on(WS_EVENTS.GAME.START, () => {
      setScreen('GAME');
    });

    socket.on(WS_EVENTS.GAME.STATE_SNAPSHOT, (snapshot: GameSnapshot) => {
      setGameSnapshot(snapshot);
    });

    return () => {
      socket.off('connect');
      socket.off(WS_EVENTS.ROOM.LIST_RESPONSE);
      socket.off(WS_EVENTS.ROOM.JOIN);
      socket.off(WS_EVENTS.ROOM.STATE_UPDATE);
      socket.off(WS_EVENTS.ROOM.CHAT_MESSAGE);
      socket.off(WS_EVENTS.GAME.START);
      socket.off(WS_EVENTS.GAME.STATE_SNAPSHOT);
    };
  }, [screen]);

  // Thao tác Phòng
  const handleCreateRoom = (roomName: string) => {
    socket.emit(WS_EVENTS.ROOM.CREATE, { roomName, playerName });
  };

  const handleJoinRoom = (roomId: string) => {
    socket.emit(WS_EVENTS.ROOM.JOIN, { roomId, playerName });
  };

  const handleRefreshRooms = () => {
    socket.emit(WS_EVENTS.ROOM.LIST_REQUEST);
  };

  const handleToggleReady = () => {
    if (currentRoom) {
      socket.emit(WS_EVENTS.ROOM.SET_READY, { roomId: currentRoom.id });
    }
  };

  const handleStartGame = () => {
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
    setCurrentRoom(null);
    setScreen('LOBBY');
    socket.emit(WS_EVENTS.ROOM.LIST_REQUEST);
  };

  // Keyboard controls during GAME screen
  const sendInput = useCallback(
    (direction: Direction, placeBomb: boolean) => {
      if (screen !== 'GAME' || !currentRoom) return;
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
          currentUserId={socketId}
          chatMessages={chatMessages}
          onToggleReady={handleToggleReady}
          onStartGame={handleStartGame}
          onSendMessage={handleSendMessage}
          onLeaveRoom={handleLeaveRoom}
        />
      )}

      {screen === 'GAME' && (
        <div className="game-screen-wrapper">
          <GameHUD
            snapshot={gameSnapshot}
            currentUserId={socketId}
            onBackToRoom={() => setScreen('ROOM')}
          />
          <GameCanvas snapshot={gameSnapshot} currentUserId={socketId} />
        </div>
      )}
    </div>
  );
}

export default App;
