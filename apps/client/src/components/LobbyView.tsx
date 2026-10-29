import React, { useState } from 'react';
import type { RoomInfo } from '@bombarena/shared';

interface LobbyViewProps {
  playerName: string;
  setPlayerName: (name: string) => void;
  rooms: RoomInfo[];
  onCreateRoom: (roomName: string) => void;
  onJoinRoom: (roomId: string) => void;
  onRefresh: () => void;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  playerName,
  setPlayerName,
  rooms,
  onCreateRoom,
  onJoinRoom,
  onRefresh,
}) => {
  const [newRoomName, setNewRoomName] = useState('');
  const [showModal, setShowModal] = useState(false);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = newRoomName.trim() || `Phòng của ${playerName}`;
    onCreateRoom(finalName);
    setNewRoomName('');
    setShowModal(false);
  };

  const handleQuickCreate = () => {
    const quickName = `Phòng Chiến ${Math.floor(Math.random() * 900 + 100)}`;
    onCreateRoom(quickName);
  };

  return (
    <div className="lobby-container">
      {/* Hero Banner */}
      <div className="hero-banner">
        <div className="hero-content">
          <h2>ĐẤU TRƯỜNG ĐẶT BOM MULTIPLAYER</h2>
          <p>Trải nghiệm chiến đấu thời gian thực 60 FPS - Đồng bộ Server-Authoritative 20Hz</p>
        </div>
        <div className="player-input-card">
          <span className="input-label">Nickname của bạn:</span>
          <div className="input-wrapper">
            <span className="input-icon">👤</span>
            <input
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Nhập tên nhân vật..."
              maxLength={15}
            />
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="lobby-actions">
        <div className="action-buttons">
          <button className="btn btn-primary" onClick={handleQuickCreate}>
            ⚡ Tạo Nhanh & Vào Chơi
          </button>
          <button className="btn btn-secondary" onClick={() => setShowModal(true)}>
            ➕ Đặt Tên Phòng
          </button>
          <button className="btn btn-ghost" onClick={onRefresh} title="Cập nhật danh sách">
            🔄 Làm Mới
          </button>
        </div>
        <div className="room-count-badge">
          <span className="pulse-dot" />
          <span>{rooms.length} phòng đang hoạt động</span>
        </div>
      </div>

      {/* Room Grid */}
      <div className="room-grid">
        {rooms.length === 0 ? (
          <div className="no-rooms-card">
            <div className="no-rooms-icon">🕹️</div>
            <h3>Chưa có phòng nào đang chờ</h3>
            <p>Bấm nút <strong>"Tạo Nhanh & Vào Chơi"</strong> ở trên để mở phòng mới và bắt đầu trải nghiệm ngay!</p>
            <button className="btn btn-primary" onClick={handleQuickCreate}>
              🚀 Mở Phòng Đấu Mới
            </button>
          </div>
        ) : (
          rooms.map((room) => (
            <div key={room.id} className="room-card">
              <div className="room-card-header">
                <div>
                  <h3 className="room-title">{room.name}</h3>
                  <span className="room-sub">ID: {room.id}</span>
                </div>
                <span className={`status-badge ${room.status.toLowerCase()}`}>
                  {room.status === 'WAITING' ? '🟢 Đang Đợi' : '🔴 Đang Đấu'}
                </span>
              </div>

              <div className="room-card-body">
                <div className="slot-indicator">
                  👥 Số lượng: <strong>{room.currentPlayers}/{room.maxPlayers}</strong> người
                </div>
                <div className="slot-bars">
                  {Array.from({ length: room.maxPlayers }).map((_, idx) => (
                    <div
                      key={idx}
                      className={`slot-bar ${idx < room.currentPlayers ? 'filled' : ''}`}
                    />
                  ))}
                </div>
              </div>

              <div className="room-card-footer">
                <button
                  className="btn btn-join"
                  disabled={room.currentPlayers >= room.maxPlayers || room.status !== 'WAITING'}
                  onClick={() => onJoinRoom(room.id)}
                >
                  {room.currentPlayers >= room.maxPlayers ? 'Phòng Đã Đầy' : 'Tham Gia Ngay ⚔️'}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Room Modal */}
      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Tạo Phòng Đấu Tùy Chỉnh</h3>
              <button className="close-btn" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label>Tên phòng:</label>
                <input
                  type="text"
                  autoFocus
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  placeholder="Ví dụ: Đấu trường sinh tử..."
                  maxLength={25}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Hủy
                </button>
                <button type="submit" className="btn btn-primary">
                  Tạo & Vào Phòng
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
