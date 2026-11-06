import React, { useState } from 'react';
import { BotDifficulty, type RoomInfo, type ChatMessage } from '@bombarena/shared';

interface RoomViewProps {
  room: RoomInfo;
  currentUserId: string;
  chatMessages: ChatMessage[];
  onToggleReady: () => void;
  onAddBot: () => void;
  onStartGame: () => void;
  onSendMessage: (text: string) => void;
  onLeaveRoom: () => void;
  /** Host changes bot difficulty */
  onSetDifficulty: (difficulty: BotDifficulty) => void;
  /** Host changes game mode */
  onSetMode?: (mode: 'PVP' | 'PVE') => void;
}

export const RoomView: React.FC<RoomViewProps> = ({
  room,
  currentUserId,
  chatMessages,
  onToggleReady,
  onAddBot,
  onSetDifficulty,
  onSetMode,
  onStartGame,
  onSendMessage,
  onLeaveRoom,
}) => {
  const [chatInput, setChatInput] = useState('');
  
  // Xác định danh tính người chơi hiện tại (nếu socketId chưa map kịp, fallback theo host)
  const me = room.participants.find((p) => p.id === currentUserId) || room.participants[0];
  const isHost = me ? me.isHost : false;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    onSendMessage(chatInput.trim());
    setChatInput('');
  };

  const allReady = room.participants.length > 0 && room.participants.every((p) => p.isReady);
  const canAddBot = isHost && room.participants.length < room.maxPlayers;
  const handleDifficultyChange = (value: string) => {
    const difficulty = Object.values(BotDifficulty).find((item) => item === value);
    if (difficulty) onSetDifficulty(difficulty);
  };

  return (
    <div className="room-container">
      {/* Header Bar */}
      <div className="room-topbar">
        <div className="room-title-area">
          <span className="room-badge">PHÒNG ĐẤU</span>
          <h2>{room.name}</h2>
          <span className="room-id-tag">Mã phòng: {room.id}</span>
        </div>
        <button className="btn btn-danger" onClick={onLeaveRoom}>
          🚪 Rời Phòng
        </button>
      </div>

      <div className="room-main-layout">
        {/* Participants Panel */}
        <div className="participants-panel">
          <div className="panel-header">
            <h3>Danh sách chiến binh ({room.participants.length}/{room.maxPlayers})</h3>
            {isHost && (
              <>
                {onSetMode && (
                  <select
                    value={room.gameMode ?? 'PVP'}
                    onChange={(e) => onSetMode(e.target.value as 'PVP' | 'PVE')}
                    className="difficulty-select mode-select"
                    title="Chọn chế độ chơi"
                  >
                    <option value="PVP">⚔️ PvP Battle</option>
                    <option value="PVE">🛡️ PvE Co-Op (20 Waves)</option>
                  </select>
                )}
                {(!room.gameMode || room.gameMode === 'PVP') && (
                  <select
                    value={room.botDifficulty ?? BotDifficulty.EASY}
                    onChange={(event) => handleDifficultyChange(event.currentTarget.value)}
                    className="difficulty-select"
                  >
                    <option value={BotDifficulty.EASY}>Easy</option>
                    <option value={BotDifficulty.MEDIUM}>Medium</option>
                    <option value={BotDifficulty.HARD}>Hard</option>
                  </select>
                )}
                {canAddBot && (
                  <button className="btn btn-bot" onClick={onAddBot} title="Thêm bot máy để thử nghiệm ngay">
                    🤖 Thêm Bot AI
                  </button>
                )}
              </>
            )}
          </div>

          <div className="players-list">
            {room.participants.map((p, idx) => {
              const isBot = p.id.startsWith('bot_');
              const isCurrent = p.id === currentUserId || (!currentUserId && idx === 0);
              const colors = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b'];
              const color = colors[idx % colors.length];

              return (
                <div key={p.id} className="player-slot" style={{ borderLeftColor: color }}>
                  <div className="slot-avatar" style={{ backgroundColor: color }}>
                    {isBot ? '🤖' : p.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="slot-details">
                    <div className="slot-name-row">
                      <span className="slot-name">
                        {p.name} {isCurrent && '(Bạn)'}
                      </span>
                      {p.isHost && <span className="badge badge-host">👑 Chủ phòng</span>}
                      {isBot && <span className="badge badge-bot">AI Bot</span>}
                    </div>
                    <div className="slot-status">
                      <span className={`badge ${p.isReady ? 'badge-ready' : 'badge-waiting'}`}>
                        {p.isReady ? '✓ Đã sẵn sàng chiến' : '⏳ Đang chờ sẵn sàng'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Empty slots placeholders */}
            {Array.from({ length: Math.max(0, room.maxPlayers - room.participants.length) }).map((_, i) => (
              <div key={`empty_${i}`} className="player-slot slot-empty">
                <div className="slot-avatar-empty">?</div>
                <span className="empty-text">Đang đợi người chơi tham gia...</span>
              </div>
            ))}
          </div>

          {/* Action Button: Linh hoạt và trực quan */}
          <div className="room-controls">
            {allReady ? (
              <button
                className="btn btn-lg btn-start pulse-button"
                onClick={onStartGame}
              >
                ⚔️ TẤT CẢ ĐÃ SẴN SÀNG - BẮT ĐẦU CHIẾN NGAY! 🚀
              </button>
            ) : !me?.isReady ? (
              <button
                className="btn btn-lg btn-primary"
                onClick={onToggleReady}
              >
                ⚡ BÁO SẴN SÀNG CHIẾN
              </button>
            ) : (
              <div className="waiting-host-notice">
                <button className="btn btn-lg btn-ready-active" onClick={onToggleReady}>
                  ✓ BẠN ĐÃ SẴN SÀNG (Bấm để hủy)
                </button>
                <p className="notice-sub">⏳ Đang đợi những người chơi còn lại bấm Sẵn sàng...</p>
              </div>
            )}
          </div>

          {/* Controls Instruction Card */}
          <div className="controls-guide">
            <span className="guide-title">🎮 Hướng dẫn phím bấm:</span>
            <div className="guide-keys">
              <span><strong>W, A, S, D</strong> hoặc <strong>Phím Mũi Tên</strong>: Di chuyển</span>
              <span><strong>Phím Cách (Space)</strong>: Đặt bom phá thùng & tiêu diệt đối thủ</span>
            </div>
          </div>
        </div>

        {/* Chat Panel */}
        <div className="chat-panel">
          <div className="panel-header">
            <h3>💬 Trò chuyện</h3>
          </div>
          <div className="chat-history">
            {chatMessages.length === 0 ? (
              <div className="chat-empty">
                <span>Chưa có tin nhắn. Hãy chào mọi người! 👋</span>
              </div>
            ) : (
              chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`chat-bubble ${msg.senderId === currentUserId ? 'my-msg' : ''}`}
                >
                  <span className="chat-sender">{msg.senderName}:</span>
                  <span className="chat-text">{msg.text}</span>
                </div>
              ))
            )}
          </div>
          <form className="chat-form" onSubmit={handleSend}>
            <input
              type="text"
              placeholder="Nhập tin nhắn..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              maxLength={100}
            />
            <button type="submit" className="btn btn-secondary">
              Gửi
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
