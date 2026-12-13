import React from 'react';
import type { GameSnapshot, PlayerState, ShopItem } from '@bombarena/shared';

const CLIENT_SHOP_ITEMS: ShopItem[] = [
  {
    id: 'heal_50',
    name: 'Hồi Máu Cấp Tốc ❤️',
    description: 'Hồi phục ngay 50 Điểm Máu (HP)',
    cost: 30,
    icon: '🧪',
    effect: { type: 'HEAL', value: 50 },
  },
  {
    id: 'max_hp_20',
    name: 'Tăng Máu Tối Đa 💖',
    description: 'Tăng vĩnh viễn +20 Max HP',
    cost: 50,
    icon: '❤️‍🔥',
    effect: { type: 'MAX_HP', value: 20 },
  },
  {
    id: 'armor_alloy',
    name: 'Giáp Hợp Kim 🛡️',
    description: 'Tăng +5% Kháng Sát Thương (Defense)',
    cost: 40,
    icon: '🛡️',
    effect: { type: 'DEFENSE', value: 5 },
  },
  {
    id: 'speed_boots',
    name: 'Giày Băng Đồng 👟',
    description: 'Tăng +1 Tốc Độ Di Chuyển',
    cost: 35,
    icon: '⚡',
    effect: { type: 'SPEED', value: 1 },
  },
  {
    id: 'fast_fuse',
    name: 'Kíp Nổ Nhanh 💣',
    description: 'Giảm -10% Thời Gian Đếm Ngược Nổ Bom',
    cost: 45,
    icon: '⏱️',
    effect: { type: 'BOMB_SPEED', value: 10 },
  },
  {
    id: 'cdr_tonic',
    name: 'Thuốc Bổ Trợ ⏳',
    description: 'Tăng +10% Giảm Thời Gian Hồi Chiêu (CDR)',
    cost: 50,
    icon: '🔮',
    effect: { type: 'CDR', value: 10 },
  },
];

interface ShopModalProps {
  ready: boolean;
  readyCount: number;
  teamSize: number;
  onReady: (ready: boolean) => void;
  reward?: GameSnapshot['waveReward'];
  player: PlayerState | undefined;
  onBuyItem: (itemId: string) => void;
  isConnected: boolean;
  result: string | null;
}

export const ShopModal: React.FC<ShopModalProps> = ({ ready, readyCount, teamSize, onReady, reward, player, onBuyItem, isConnected, result }) => {
  const coins = player?.coins ?? 0;

  return (
    <div className="shop-modal-backdrop">
      <div className="shop-modal-card">
        {/* Header */}
        <div className="shop-modal-header">
          <div className="shop-title-group">
            <span className="shop-icon">🛒</span>
            <div>
              <h3>Cửa hàng chiến binh</h3>
              <p className="shop-subtitle">
                {reward && player?.isAlive
                  ? `Thưởng qua đợt +${reward.base} xu${reward.salvagePerPlayer ? ` · Thu hồi +${reward.salvagePerPlayer} xu` : ''}`
                  : 'Nâng cấp hoặc hồi phục trước đợt tiếp theo'}
              </p>
            </div>
          </div>
          <div className="shop-header-badges">
            <div className="shop-coin-badge">
              <span className="coin-icon">💰</span>
              <span className="coin-amount">{coins} Xu</span>
            </div>
          </div>
        </div>

        {/* Player Stats preview */}
        {player && (
          <div className="shop-player-stats-bar">
            <span>❤️ Máu: {player.hp ?? player.currentHp ?? 100}/{player.maxHp || 100}</span>
            <span>🛡️ Giáp: {player.defense || 0}%</span>
            <span>⚡ Tốc độ: {player.speed}</span>
            <span>⏳ CDR: {player.cdr || 0}%</span>
          </div>
        )}

        {result && <p className="shop-subtitle" role="status">{result}</p>}
        {reward?.regroup && !player?.isAlive && (
          <p className="shop-subtitle">Đã hạ thủ lĩnh. Bạn sẽ trở lại khi đội vào đợt mới.</p>
        )}

        {/* Item Grid */}
        <div className="shop-items-grid">
          {CLIENT_SHOP_ITEMS.map((item) => {
            const canAfford = coins >= item.cost;
            const fullHp = item.effect.type === 'HEAL' && player && player.hp >= player.maxHp;
            const canBuy = isConnected && !!player?.isAlive && canAfford && !fullHp;
            const label = !isConnected ? 'Mất kết nối' : !player?.isAlive ? 'Đã bị hạ' :
              fullHp ? 'Đầy máu' : canAfford ? 'Mua' : 'Thiếu xu';

            return (
              <div key={item.id} className={`shop-item-card ${canAfford ? 'affordable' : 'unaffordable'}`}>
                <div className="shop-item-icon-box">{item.icon}</div>
                <div className="shop-item-info">
                  <h4>{item.name}</h4>
                  <p>{item.description}</p>
                </div>
                <div className="shop-item-action">
                  <span className="shop-item-price">💰 {item.cost} Xu</span>
                  <button
                    className={`btn btn-shop-buy ${canBuy ? 'btn-buy-active' : 'btn-buy-disabled'}`}
                    disabled={!canBuy}
                    onClick={() => onBuyItem(item.id)}
                  >
                    {label}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <div className="shop-continue">
          <span>{teamSize > 1 ? `${readyCount}/${teamSize} người còn sống đã sẵn sàng` : 'Chọn nâng cấp trước khi vào đợt mới.'}</span>
          <button className="btn btn-primary" disabled={!isConnected || !player?.isAlive}
            onClick={() => onReady(!ready)}>{ready ? 'Hủy sẵn sàng' : 'Tiếp tục'}</button>
        </div>
      </div>
    </div>
  );
};
