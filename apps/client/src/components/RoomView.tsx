import React, { useState } from 'react';
import type { RoomInfo, ChatMessage } from '@bombarena/shared';

interface RoomViewProps {
  room: RoomInfo;
  currentUserId: string;
  chatMessages: ChatMessage[];
  onToggleReady: () => void;
  onStartGame: () => void;
  onSendMessage: (text: string) => void;
  onLeaveRoom: () => void;
}

export const RoomView: React.FC<RoomViewProps> = ({
  room,
  currentUserId,
  chatMessages,
  onToggleReady,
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

  return (
    <div className="room-container">
      <div className="room-topbar">
        <div>
          <h2>{room.name}</h2>
          <span className="room-id">Mã phòng: {room.id}</span>
        </div>
        <button className="btn btn-danger" onClick={onLeaveRoom}>
          🚪 Rời Phòng
        </button>
      </div>

      <div className="room-main-layout">
        <div className="participants-panel">
          <h3>Người chơi trong phòng ({room.participants.length}/{room.maxPlayers})</h3>
          <div className="players-list">
            {room.participants.map((p, idx) => (
              <div key={p.id} className="player-slot">
                <div className="slot-avatar" style={{ backgroundColor: ['#3b82f6', '#ef4444', '#10b981', '#f59e0b'][idx % 4] }}>
                  {p.name.charAt(0).toUpperCase()}
                </div>
                <div className="slot-details">
                  <span className="slot-name">
                    {p.name} {p.id === currentUserId && '(Bạn)'}
                  </span>
                  <div className="slot-tags">
                    {p.isHost && <span className="badge badge-host">Chủ phòng</span>}
                    <span className={`badge ${p.isReady ? 'badge-ready' : 'badge-waiting'}`}>
                      {p.isReady ? '✓ Đã sẵn sàng' : '⏳ Đang chờ'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="room-controls">
            {!isHost ? (
              <button
                className={`btn ${me?.isReady ? 'btn-ready-active' : 'btn-primary'}`}
                onClick={onToggleReady}
              >
                {me?.isReady ? 'Hủy Sẵn Sàng' : 'Sẵn Sàng Chiến!'}
              </button>
            ) : (
              <button
                className="btn btn-start"
                disabled={!allReady}
                onClick={onStartGame}
              >
                {allReady ? '⚔️ BẮT ĐẦU TRẬN ĐẤU' : 'Chờ người chơi sẵn sàng...'}
              </button>
            )}
          </div>
        </div>

        <div className="chat-panel">
          <h3>Trò chuyện phòng</h3>
          <div className="chat-history">
            {chatMessages.length === 0 ? (
              <p className="chat-empty">Chưa có tin nhắn nào...</p>
            ) : (
              chatMessages.map((msg) => (
                <div key={msg.id} className={`chat-bubble ${msg.senderId === currentUserId ? 'my-msg' : ''}`}>
                  <span className="chat-sender">{msg.senderName}:</span>
                  <span className="chat-text">{msg.text}</span>
                </div>
              ))
            )}
          </div>
          <form className="chat-form" onSubmit={handleSend}>
            <input
              type="text"
              placeholder="Nhắn tin trong phòng..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              maxLength={100}
            />
            <button type="submit" className="btn btn-secondary">Gửi</button>
          </form>
        </div>
      </div>
    </div>
  );
};
