import React, { useRef, useEffect } from 'react';
import {
  GAME_CONSTANTS,
  PowerUpType,
  type GameSnapshot,
} from '@bombarena/shared';
import { tilemapManager } from '../engine/TilemapManager';

interface GameCanvasProps {
  snapshot: GameSnapshot | null;
  currentUserId: string;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({ snapshot, currentUserId }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shakeRef = useRef<number>(0);
  const prevExplosionsCount = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !snapshot) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const currentTime = performance.now();
    const deltaTime = lastTimeRef.current === 0 ? 0.016 : (currentTime - lastTimeRef.current) / 1000;
    lastTimeRef.current = currentTime;
    tilemapManager.update(deltaTime);

    // Trigger camera shake on new explosions
    if (snapshot.explosions.length > 0 && prevExplosionsCount.current === 0) {
      shakeRef.current = 6;
    }
    prevExplosionsCount.current = snapshot.explosions.length;

    const tileSize = GAME_CONSTANTS.TILE_SIZE;
    const width = GAME_CONSTANTS.MAP_WIDTH * tileSize;
    const height = GAME_CONSTANTS.MAP_HEIGHT * tileSize;

    // Apply camera shake if any
    let shakeX = 0;
    let shakeY = 0;
    if (shakeRef.current > 0) {
      shakeX = (Math.random() - 0.5) * shakeRef.current;
      shakeY = (Math.random() - 0.5) * shakeRef.current;
      shakeRef.current = Math.max(0, shakeRef.current - 0.5);
    }

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // Clear canvas
    ctx.clearRect(-10, -10, width + 20, height + 20);

    // 1. Draw Map Tiles by Biome (Village, Desert, Ice)
    tilemapManager.drawMap(ctx, snapshot.map, snapshot.biome || 'VILLAGE');

    // 2. Draw Coin Drops (PvE)
    if (snapshot.coinsDropped && snapshot.coinsDropped.length > 0) {
      tilemapManager.drawCoinDrops(ctx, snapshot.coinsDropped);
    }

    // 3. Draw Power-up Items
    const now = Date.now();
    for (const item of snapshot.powerUps) {
      const px = item.x * tileSize + tileSize / 2;
      const py = item.y * tileSize + tileSize / 2;
      const hoverY = Math.sin(now / 150 + item.x) * 3;

      ctx.save();
      ctx.translate(px, py + hoverY);

      // Glowing outer halo
      const haloGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, tileSize * 0.42);
      haloGrad.addColorStop(0, 'rgba(52, 211, 153, 0.4)');
      haloGrad.addColorStop(1, 'rgba(52, 211, 153, 0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(0, 0, tileSize * 0.42, 0, Math.PI * 2);
      ctx.fill();

      // Core orb
      ctx.beginPath();
      ctx.arc(0, 0, tileSize * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = '#065f46';
      ctx.fill();
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Icon
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      let label = '⭐';
      if (item.type === PowerUpType.BOMB_UP) label = '💣';
      if (item.type === PowerUpType.FIRE_UP) label = '🔥';
      if (item.type === PowerUpType.SPEED_UP) label = '⚡';
      if (item.type === PowerUpType.SHIELD) label = '🛡️';

      ctx.fillText(label, 0, 1);
      ctx.restore();
    }

    // 4. Draw Bombs
    for (const bomb of snapshot.bombs) {
      const px = bomb.x * tileSize + tileSize / 2;
      const py = bomb.y * tileSize + tileSize / 2;
      const remainingMs = Math.max(0, bomb.explodeAt - now);

      // Heartbeat pulse rate speeds up near detonation
      const speedFactor = remainingMs < 700 ? 50 : 120;
      const pulseRatio = 1 + 0.12 * Math.sin(remainingMs / speedFactor);

      ctx.save();
      ctx.translate(px, py);

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(0, tileSize * 0.28, tileSize * 0.32, tileSize * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Bomb sphere
      ctx.beginPath();
      ctx.arc(0, 0, tileSize * 0.32 * pulseRatio, 0, Math.PI * 2);
      ctx.fillStyle = bomb.isFrozen ? '#0284c7' : '#0f172a';
      ctx.fill();

      // Warning color rim or frost glow
      ctx.strokeStyle = bomb.isFrozen
        ? '#38bdf8'
        : remainingMs < 700
          ? '#ef4444'
          : '#f59e0b';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Bomb cap
      ctx.fillStyle = '#475569';
      ctx.fillRect(-4, -tileSize * 0.35 * pulseRatio, 8, 4);

      // Sparking fuse
      if (!bomb.isFrozen) {
        const sparkX = 4 + (Math.random() - 0.5) * 4;
        const sparkY = -tileSize * 0.42 * pulseRatio + (Math.random() - 0.5) * 4;
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(sparkX, sparkY, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(sparkX, sparkY, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    // 5. Draw Explosions
    for (const cell of snapshot.explosions) {
      const px = cell.x * tileSize;
      const py = cell.y * tileSize;

      const gradient = ctx.createRadialGradient(
        px + tileSize / 2,
        py + tileSize / 2,
        2,
        px + tileSize / 2,
        py + tileSize / 2,
        tileSize / 2,
      );
      gradient.addColorStop(0, '#ffffff');
      gradient.addColorStop(0.25, '#fde047');
      gradient.addColorStop(0.65, '#ea580c');
      gradient.addColorStop(1, 'rgba(239, 68, 68, 0)');

      ctx.fillStyle = gradient;
      ctx.fillRect(px, py, tileSize, tileSize);

      // Fiery core sparks
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px + tileSize / 2 - 2, py + tileSize / 2 - 2, 4, 4);
    }

    // 6. Draw Minions / Monsters
    if (snapshot.monsters && snapshot.monsters.length > 0) {
      tilemapManager.drawMonsters(ctx, snapshot.monsters);
    }

    // 7. Draw Boss
    if (snapshot.boss) {
      tilemapManager.drawBoss(ctx, snapshot.boss);
    }

    // 8. Draw Players
    for (const player of Object.values(snapshot.players)) {
      if (!player.isAlive) continue;

      const px = player.x * tileSize + tileSize / 2;
      const py = player.y * tileSize + tileSize / 2;
      const isMe = player.id === currentUserId;

      const terrain = tilemapManager.getTerrainEffect(player.x, player.y, snapshot.map);

      ctx.save();
      ctx.translate(px, py);

      // Hiệu ứng Bụi Cây (Village): Mờ nhân vật đi khi ẩn nấp
      if (terrain.isInBush) {
        ctx.globalAlpha = 0.35;
      }

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(0, tileSize * 0.28, tileSize * 0.3, tileSize * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hiệu ứng Cát Lầy (Desert): vệt kéo cát dưới chân
      if (terrain.isInQuicksand) {
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.ellipse(0, tileSize * 0.22, tileSize * 0.25, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Hiệu ứng Băng Giá (Ice): tia sáng trượt lấp lánh
      if (terrain.isOnIce) {
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-tileSize * 0.2, tileSize * 0.25);
        ctx.lineTo(tileSize * 0.2, tileSize * 0.25);
        ctx.stroke();
      }

      // Protective shield bubble
      if (player.hasShield) {
        ctx.beginPath();
        ctx.arc(0, 0, tileSize * 0.46, 0, Math.PI * 2);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 8;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // Player Body
      ctx.beginPath();
      ctx.arc(0, 0, tileSize * 0.34, 0, Math.PI * 2);
      ctx.fillStyle = player.avatarColor || '#3b82f6';
      ctx.fill();
      ctx.strokeStyle = isMe ? '#fbbf24' : '#ffffff';
      ctx.lineWidth = isMe ? 3 : 1.5;
      ctx.stroke();

      // Visor / Face direction
      let vx = 0;
      let vy = 0;
      if (player.direction === 'UP') vy = -5;
      if (player.direction === 'DOWN') vy = 5;
      if (player.direction === 'LEFT') vx = -5;
      if (player.direction === 'RIGHT') vx = 5;

      // Visor background
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(vx - 7, vy - 5, 14, 7, [3]);
      ctx.fill();

      // Visor glowing eyes
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(vx - 5, vy - 3, 3, 3);
      ctx.fillRect(vx + 2, vy - 3, 3, 3);

      // Hiệu ứng Đóng Băng (Frozen status)
      if (player.isFrozen) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.fillRect(-tileSize * 0.35, -tileSize * 0.35, tileSize * 0.7, tileSize * 0.7);
        ctx.strokeStyle = '#e0f2fe';
        ctx.strokeRect(-tileSize * 0.35, -tileSize * 0.35, tileSize * 0.7, tileSize * 0.7);
      }

      // Hiệu ứng Choáng (Stunned status)
      if (player.isStunned) {
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('💫', 0, -tileSize * 0.55);
      }

      // Thanh máu Mini trên đầu người chơi (trong chế độ PvE)
      if (snapshot.gameMode === 'PVE' || (player.maxHp && player.maxHp > 0)) {
        const hpPercent = Math.max(0, (player.hp ?? player.currentHp ?? 100) / (player.maxHp || 100));
        const barW = 32;
        const barH = 4;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.fillRect(-barW / 2, -tileSize * 0.48, barW, barH);
        ctx.fillStyle = hpPercent > 0.4 ? '#22c55e' : '#ef4444';
        ctx.fillRect(-barW / 2, -tileSize * 0.48, barW * hpPercent, barH);
      }

      // Name Tag & Target Indicator
      ctx.font = 'bold 11px system-ui';
      ctx.textAlign = 'center';
      ctx.fillStyle = isMe ? '#fde047' : '#ffffff';
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 4;
      ctx.fillText(
        (player.id.startsWith('bot_') ? '🤖 ' : '') +
          player.name +
          (isMe ? ' (Bạn)' : '') +
          (terrain.isInBush ? ' 🍃' : ''),
        0,
        -tileSize * 0.55 - (snapshot.gameMode === 'PVE' ? 6 : 0),
      );

      ctx.restore();
    }

    // 9. Nuclear Bomb Warning Circle (Void Overlord)
    if (snapshot.nuclearWarning) {
      tilemapManager.drawNuclearWarning(ctx, snapshot.nuclearWarning);
    }

    // 10. Sandstorm Weather Overlay (Desert Serpent)
    if (snapshot.sandstormActive) {
      tilemapManager.drawSandstormOverlay(ctx, width, height);
    }

    ctx.restore();
  }, [snapshot, currentUserId]);

  const canvasWidth = GAME_CONSTANTS.MAP_WIDTH * GAME_CONSTANTS.TILE_SIZE;
  const canvasHeight = GAME_CONSTANTS.MAP_HEIGHT * GAME_CONSTANTS.TILE_SIZE;

  return (
    <div className="canvas-wrapper">
      <canvas
        ref={canvasRef}
        width={canvasWidth}
        height={canvasHeight}
        className="game-canvas"
      />
    </div>
  );
};
