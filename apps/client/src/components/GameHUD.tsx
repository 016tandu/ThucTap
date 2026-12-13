import React from 'react';
import type { GameSnapshot, PlayerState } from '@bombarena/shared';
import { PveVictory } from './PveVictory';

interface GameHUDProps {
  snapshot: GameSnapshot | null;
  currentUserId: string;
  onBackToRoom: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({ snapshot, currentUserId, onBackToRoom }) => {
  if (!snapshot) return null;

  const me: PlayerState | undefined = snapshot.players[currentUserId];
  const winner = snapshot.winnerId ? snapshot.players[snapshot.winnerId] : null;
  const isPvE = snapshot.gameMode === 'PVE';
  const boss = snapshot.boss;
  const minutes = Math.floor(snapshot.timeRemainingSec / 60);
  const seconds = String(snapshot.timeRemainingSec % 60).padStart(2, '0');
  const entrance = Math.max(0, Math.ceil(((snapshot.entranceEndsAt ?? 0) - snapshot.timestamp) / 1000));
  const enemies = snapshot.monsters?.filter(monster => monster.isAlive).length ?? 0;

  return (
    <div className="game-hud-overlay">
      {/* 1. Boss HP Bar (PvE Mode) */}
      {isPvE && boss && boss.isAlive && (
        <div className="boss-hp-container">
          <div className="boss-info-header">
            <span className="boss-badge">BOSS BẬC CAO</span>
            <span className="boss-title">{boss.name}</span>
            <span className="boss-hp-numbers">
              {boss.hp} / {boss.maxHp} HP ({Math.round((boss.hp / boss.maxHp) * 100)}%)
            </span>
          </div>
          <div className="boss-hp-track">
            <div
              className={`boss-hp-fill ${boss.rageMode ? 'boss-hp-rage' : ''}`}
              style={{ width: `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%` }}
            />
          </div>
          {boss.currentSkill && (
            <div className="boss-skill-alert">
              ⚠️ Đang kích hoạt chiêu: <strong>{boss.currentSkill}</strong>
            </div>
          )}
        </div>
      )}

      {/* 2. Top Bar: Player Stats & PvE Wave Tracker */}
      <div className="hud-topbar">
        {!isPvE && (
          <div className="stat-item">
            <span className="stat-label">Thời gian</span>
            <span className="stat-val match-clock">{minutes}:{seconds}</span>
          </div>
        )}
        {/* PvE Wave & Biome Banner */}
        {isPvE && (
          <div className="hud-pve-banner">
            <div className="wave-badge">
              Đợt <span className="wave-num">{snapshot.wave || 1}</span>/20
            </div>
            {snapshot.pvePhase === 'WAVE_ACTIVE' && (
              <div className="wave-badge wave-objective">
                {entrance > 0 ? `Chuẩn bị · ${entrance}s` : `Còn ${enemies + (boss?.isAlive ? 1 : 0)} địch`}
              </div>
            )}
            <div className="biome-badge">
                🌍 Địa hình{' '}
              <strong>
                {snapshot.biome === 'VILLAGE'
                  ? '🏡 Làng Mạc'
                  : snapshot.biome === 'DESERT'
                    ? '🏜️ Sa Mạc'
                    : '❄️ Băng Giá'}
              </strong>
            </div>
            {snapshot.pvePhase === 'SHOP_PHASE' && (
              <div className="shop-phase-badge">Cửa hàng giữa đợt</div>
            )}
          </div>
        )}

        <div className="hud-my-stats">
          {me && (
            <>
              {/* PvE RPG Stats */}
              {isPvE && (
                <>
                  <div className="stat-item stat-hp">
                    <span className="stat-label">HP</span>
                    <span className="stat-val">
                      ❤️ {me.hp ?? me.currentHp ?? 100}/{me.maxHp || 100}
                    </span>
                  </div>
                  <div className="stat-item stat-coins">
                    <span className="stat-label">Xu</span>
                    <span className="stat-val">💰 {me.coins || 0}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Giáp</span>
                    <span className="stat-val">🛡️ {me.defense || 0}%</span>
                  </div>
                </>
              )}

              <div className="stat-item">
                <span className="stat-label">Bom còn</span>
                <span className="stat-val">
                  💣 {Math.max(0, me.maxBombs - me.bombCount)}/{me.maxBombs}
                </span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Tầm nổ</span>
                <span className="stat-val">🔥 {me.bombRange}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Tốc độ</span>
                <span className="stat-val">⚡ {me.speed}</span>
              </div>
              {!isPvE && (
                <div className="stat-item">
                  <span className="stat-label">Khiên</span>
                  <span className="stat-val">{me.hasShield ? '🛡️ Bật' : '❌ Tắt'}</span>
                </div>
              )}
            </>
          )}
        </div>

        <div className="hud-leaderboard">
          {Object.values(snapshot.players).map((p) => (
            <div key={p.id} className={`player-pill ${!p.isAlive ? 'eliminated' : ''}`}>
              <span className="color-dot" style={{ backgroundColor: p.avatarColor }} />
              <span className="pill-name">{p.name}</span>
              <span className="pill-status">{p.isAlive ? '❤️' : '💀'}</span>
              {isPvE && <span className="pill-gold">({p.coins || 0}🪙)</span>}
            </div>
          ))}
        </div>
      </div>

      {/* Game Over Screen */}
      {snapshot.isGameOver && (
        <div className={`game-over-modal${isPvE && winner ? ' game-over-pve-win' : ''}`}>
          <div className="game-over-content">
            <h2>🏆 KẾT THÚC TRẬN ĐẤU</h2>
            {isPvE ? (
              winner ? (
                <PveVictory players={Object.values(snapshot.players)} wave={snapshot.wave ?? 20} />
              ) : (
                <div className="pve-defeat-notice">
                  <h3 className="defeat-text">💀 TẤT CẢ CHIẾN BINH ĐÃ HY SINH!</h3>
                  <p>Dừng bước tại Wave {snapshot.wave || 1}. Hãy nâng cấp chiến thuật và thử lại!</p>
                </div>
              )
            ) : winner ? (
              <p className="winner-announce">
                🎉 Người chiến thắng:{' '}
                <strong style={{ color: winner.avatarColor }}>{winner.name}</strong>
              </p>
            ) : (
              <p className="winner-announce">{snapshot.timeRemainingSec === 0 ? 'Hòa do hết giờ' : 'Hòa. Không còn người sống sót.'}</p>
            )}

            <button className="btn btn-primary" onClick={onBackToRoom}>
              Về phòng để chơi lại
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
