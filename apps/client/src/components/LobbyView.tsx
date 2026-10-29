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
    if (!newRoomName.trim()) return;
    onCreateRoom(newRoomName.trim());
    setNewRoomName('');
    setShowModal(false);
  };

  return (
    <div className="lobby-container">
      <div className="lobby-header">
        <div className="logo-section">
          <h1>💣 BombArena Online</h1>
          <p className="subtitle">Hệ thống Multiplayer Đấu Trường Bom - Thực Tập Tốt Nghiệp</p>
        </div>
        <div className="player-input-card">
          <label>Tên nhân vật:</label>
          <input
            type="text"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            placeholder="Nhập nickname..."
            maxLength={15}
          />
        </div>
      </div>

      <div className="lobby-actions">
        <div className="action-buttons">
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            ➕ Tạo Phòng Mới
          </button>
          <button className="btn btn-secondary" onClick={onRefresh}>
            🔄 Làm Mới
          </button>
        </div>
        <span className="room-count">Đang mở: {rooms.length} phòng</span>
      </div>

      <div className="room-grid">
        {rooms.length === 0 ? (
          <div className="no-rooms">
            <p>Hiện chưa có phòng nào được tạo. Hãy là người đầu tiên tạo phòng!</p>
          </div>
        ) : (
          rooms.map((room) => (
            <div key={room.id} className="room-card">
              <div className="room-info">
                <h3>{room.name}</h3>
                <span className={`status-badge ${room.status.toLowerCase()}`}>
                  {room.status === 'WAITING' ? 'Đang đợi' : 'Đang đấu'}
                </span>
              </div>
              <div className="room-footer">
                <span>
                  👥 {room.currentPlayers}/{room.maxPlayers} người chơi
                </span>
                <button
                  className="btn btn-join"
                  disabled={room.currentPlayers >= room.maxPlayers || room.status !== 'WAITING'}
                  onClick={() => onJoinRoom(room.id)}
                >
                  {room.currentPlayers >= room.maxPlayers ? 'Đầy' : 'Vào Chơi'}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {showModal && (
        <div className="modal-backdrop">
          <div className="modal-content">
            <h3>Tạo Phòng Đấu Mới</h3>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label>Tên phòng:</label>
                <input
                  type="text"
                  autoFocus
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  placeholder="Ví dụ: Đấu trường đỉnh cao..."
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
