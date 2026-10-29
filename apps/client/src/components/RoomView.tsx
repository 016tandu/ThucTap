import React, { useState } from 'react';
import type { RoomInfo, ChatMessage } from '@bombarena/shared';

interface RoomViewProps {
  room: RoomInfo;
  currentUserId: string;
  chatMessages: ChatMessage[];
  onToggleReady: () => void;
  onAddBot: () => void;
  onStartGame: () => void;
  onSendMessage: (text: string) => void;
  onLeaveRoom: () => void;
}

export const RoomView: React.FC<RoomViewProps> = ({
  room,
  currentUserId,
  chatMessages,
  onToggleReady,
  onAddBot,
  onStartGame,
  onSendMessage,
  onLeaveRoom,
}) => {
  const [chatInput, setChatInput] = useState('');
  const me = room.participants.find((p) => p.id === currentUserId);
  const isHost = me?.isHost || false;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    onSendMessage(chatInput.trim());
    setChatInput('');
  };

  const allReady = room.participants.length > 0 && room.participants.every((p) => p.isReady);
  const canAddBot = isHost && room.participants.length < room.maxPlayers;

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
            {canAddBot && (
              <button className="btn btn-bot" onClick={onAddBot} title="Thêm bot máy để thử nghiệm ngay">
                🤖 Thêm Bot AI
              </button>
            )}
          </div>

          <div className="players-list">
            {room.participants.map((p, idx) => {
              const isBot = p.id.startsWith('bot_');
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
                        {p.name} {p.id === currentUserId && '(Bạn)'}
                      </span>
                      {p.isHost && <span className="badge badge-host">👑 Chủ phòng</span>}
                      {isBot && <span className="badge badge-bot">AI Bot</span>}
                    </div>
                    <div className="slot-status">
                      <span className={`badge ${p.isReady ? 'badge-ready' : 'badge-waiting'}`}>
                        {p.isReady ? '✓ Sẵn sàng chiến' : '⏳ Đang chuẩn bị'}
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

          {/* Action Button */}
          <div className="room-controls">
            {!isHost ? (
              <button
                className={`btn btn-lg ${me?.isReady ? 'btn-ready-active' : 'btn-primary'}`}
                onClick={onToggleReady}
              >
                {me?.isReady ? '✓ HỦY SẴN SÀNG' : '⚡ BÁO SẴN SÀNG'}
              </button>
            ) : (
              <button
                className="btn btn-lg btn-start"
                disabled={!allReady}
                onClick={onStartGame}
              >
                {allReady ? '⚔️ BẮT ĐẦU TRẬN CHIẾN (START)' : 'Chờ tất cả người chơi sẵn sàng...'}
              </button>
            )}
          </div>

          {/* Controls Instruction Card */}
          <div className="controls-guide">
            <span className="guide-title">🎮 Hướng dẫn phím bấm:</span>
            <div className="guide-keys">
              <span><strong>W, A, S, D</strong> hoặc <strong>Phím Mũi Tên</strong>: Di chuyển</span>
              <span><strong>Phím Cách (Space)</strong>: Đặt bom</span>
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
