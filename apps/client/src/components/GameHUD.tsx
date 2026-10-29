import React from 'react';
import type { GameSnapshot, PlayerState } from '@bombarena/shared';

interface GameHUDProps {
  snapshot: GameSnapshot | null;
  currentUserId: string;
  onBackToRoom: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({ snapshot, currentUserId, onBackToRoom }) => {
  if (!snapshot) return null;

  const me: PlayerState | undefined = snapshot.players[currentUserId];
  const winner = snapshot.winnerId ? snapshot.players[snapshot.winnerId] : null;

  return (
    <div className="game-hud-overlay">
      {/* Top Bar: Player Stats & Status */}
      <div className="hud-topbar">
        <div className="hud-my-stats">
          {me && (
            <>
              <div className="stat-item">
                <span className="stat-label">Bombs</span>
                <span className="stat-val">💣 {me.bombCount}/{me.maxBombs}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Range</span>
                <span className="stat-val">🔥 {me.bombRange}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Speed</span>
                <span className="stat-val">⚡ {me.speed}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Shield</span>
                <span className="stat-val">{me.hasShield ? '🛡️ Bật' : '❌ Tắt'}</span>
              </div>
            </>
          )}
        </div>

        <div className="hud-leaderboard">
          {Object.values(snapshot.players).map((p) => (
            <div key={p.id} className={`player-pill ${!p.isAlive ? 'eliminated' : ''}`}>
              <span className="color-dot" style={{ backgroundColor: p.avatarColor }} />
              <span className="pill-name">{p.name}</span>
              <span className="pill-status">{p.isAlive ? '❤️' : '💀'}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Game Over Screen */}
      {snapshot.isGameOver && (
        <div className="game-over-modal">
          <div className="game-over-content">
            <h2>🏆 KẾT THÚC TRẬN ĐẤU</h2>
            {winner ? (
              <p className="winner-announce">
                🎉 Người chiến thắng:{' '}
                <strong style={{ color: winner.avatarColor }}>{winner.name}</strong>
              </p>
            ) : (
              <p className="winner-announce">Hòa! Không ai sống sót!</p>
            )}

            <button className="btn btn-primary" onClick={onBackToRoom}>
              🔄 Trở về phòng chờ
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
