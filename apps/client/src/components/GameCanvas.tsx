import React, { useRef, useEffect } from 'react';
import {
  GAME_CONSTANTS,
  TileType,
  PowerUpType,
  type GameSnapshot,
} from '@bombarena/shared';

interface GameCanvasProps {
  snapshot: GameSnapshot | null;
  currentUserId: string;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({ snapshot, currentUserId }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !snapshot) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const tileSize = GAME_CONSTANTS.TILE_SIZE;
    const width = GAME_CONSTANTS.MAP_WIDTH * tileSize;
    const height = GAME_CONSTANTS.MAP_HEIGHT * tileSize;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // 1. Draw Map Tiles
    for (let y = 0; y < GAME_CONSTANTS.MAP_HEIGHT; y++) {
      for (let x = 0; x < GAME_CONSTANTS.MAP_WIDTH; x++) {
        const tile = snapshot.map[y]?.[x];
        const px = x * tileSize;
        const py = y * tileSize;

        // Base floor
        ctx.fillStyle = (x + y) % 2 === 0 ? '#1e293b' : '#0f172a';
        ctx.fillRect(px, py, tileSize, tileSize);

        if (tile === TileType.HARD_WALL) {
          // Hard Wall Pillar
          ctx.fillStyle = '#475569';
          ctx.fillRect(px + 2, py + 2, tileSize - 4, tileSize - 4);
          ctx.fillStyle = '#64748b';
          ctx.fillRect(px + 4, py + 4, tileSize - 8, tileSize - 8);
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 2, py + 2, tileSize - 4, tileSize - 4);
        } else if (tile === TileType.SOFT_BOX) {
          // Soft Wood Crate
          ctx.fillStyle = '#b45309';
          ctx.fillRect(px + 3, py + 3, tileSize - 6, tileSize - 6);
          ctx.fillStyle = '#d97706';
          ctx.fillRect(px + 5, py + 5, tileSize - 10, tileSize - 10);
          // Crate cross
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(px + 5, py + 5);
          ctx.lineTo(px + tileSize - 5, py + tileSize - 5);
          ctx.moveTo(px + tileSize - 5, py + 5);
          ctx.lineTo(px + 5, py + tileSize - 5);
          ctx.stroke();
        }
      }
    }

    // 2. Draw Power-up Items
    for (const item of snapshot.powerUps) {
      const px = item.x * tileSize + tileSize / 2;
      const py = item.y * tileSize + tileSize / 2;

      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, tileSize * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = '#065f46';
      ctx.fill();
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      let label = '?';
      if (item.type === PowerUpType.BOMB_UP) label = '💣';
      if (item.type === PowerUpType.FIRE_UP) label = '🔥';
      if (item.type === PowerUpType.SPEED_UP) label = '⚡';
      if (item.type === PowerUpType.SHIELD) label = '🛡️';

      ctx.fillText(label, px, py);
      ctx.restore();
    }

    // 3. Draw Bombs
    const now = Date.now();
    for (const bomb of snapshot.bombs) {
      const px = bomb.x * tileSize + tileSize / 2;
      const py = bomb.y * tileSize + tileSize / 2;
      const remainingMs = Math.max(0, bomb.explodeAt - now);
      const pulseRatio = 1 + 0.15 * Math.sin(remainingMs / 100);

      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, tileSize * 0.38 * pulseRatio, 0, Math.PI * 2);
      ctx.fillStyle = '#111827';
      ctx.fill();
      ctx.strokeStyle = remainingMs < 800 ? '#ef4444' : '#f59e0b';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Fuse fire
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(px + 8, py - 12, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 4. Draw Explosions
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
      gradient.addColorStop(0.3, '#facc15');
      gradient.addColorStop(0.7, '#ea580c');
      gradient.addColorStop(1, 'rgba(239, 68, 68, 0)');

      ctx.fillStyle = gradient;
      ctx.fillRect(px, py, tileSize, tileSize);
    }

    // 5. Draw Players
    for (const player of Object.values(snapshot.players)) {
      if (!player.isAlive) continue;

      const px = player.x * tileSize + tileSize / 2;
      const py = player.y * tileSize + tileSize / 2;

      ctx.save();

      // Shield aura
      if (player.hasShield) {
        ctx.beginPath();
        ctx.arc(px, py, tileSize * 0.45, 0, Math.PI * 2);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Player body
      ctx.beginPath();
      ctx.arc(px, py, tileSize * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = player.avatarColor || '#3b82f6';
      ctx.fill();
      ctx.strokeStyle = player.id === currentUserId ? '#fbbf24' : '#ffffff';
      ctx.lineWidth = player.id === currentUserId ? 3 : 1.5;
      ctx.stroke();

      // Visor / eyes
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px - 6, py - 4, 12, 5);

      // Player Name Tag
      ctx.font = 'bold 11px system-ui';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 4;
      ctx.fillText(player.name + (player.id === currentUserId ? ' (Bạn)' : ''), px, py - tileSize * 0.45);

      ctx.restore();
    }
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
