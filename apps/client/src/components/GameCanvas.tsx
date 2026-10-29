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
  const shakeRef = useRef<number>(0);
  const prevExplosionsCount = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !snapshot) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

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

    // 1. Draw Map Tiles
    for (let y = 0; y < GAME_CONSTANTS.MAP_HEIGHT; y++) {
      for (let x = 0; x < GAME_CONSTANTS.MAP_WIDTH; x++) {
        const tile = snapshot.map[y]?.[x];
        const px = x * tileSize;
        const py = y * tileSize;

        // Base arena floor tile with checkerboard pattern
        ctx.fillStyle = (x + y) % 2 === 0 ? '#131b2e' : '#0e1526';
        ctx.fillRect(px, py, tileSize, tileSize);

        // Thin neon grid line
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        ctx.strokeRect(px, py, tileSize, tileSize);

        if (tile === TileType.HARD_WALL) {
          // Hard Stone Pillar with metallic bevel
          ctx.fillStyle = '#334155';
          ctx.fillRect(px + 1, py + 1, tileSize - 2, tileSize - 2);

          // Top highlight
          ctx.fillStyle = '#475569';
          ctx.fillRect(px + 3, py + 3, tileSize - 6, (tileSize - 6) / 2);

          // Core plate
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(px + 6, py + 6, tileSize - 12, tileSize - 12);

          // Accent rivet
          ctx.fillStyle = '#64748b';
          ctx.beginPath();
          ctx.arc(px + tileSize / 2, py + tileSize / 2, 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (tile === TileType.SOFT_BOX) {
          // Soft Wood Crate with drop shadow
          ctx.fillStyle = '#92400e';
          ctx.fillRect(px + 2, py + 2, tileSize - 4, tileSize - 4);

          // Wood planks
          ctx.fillStyle = '#b45309';
          ctx.fillRect(px + 4, py + 4, tileSize - 8, tileSize - 8);

          // Crate cross braces
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(px + 4, py + 4);
          ctx.lineTo(px + tileSize - 4, py + tileSize - 4);
          ctx.moveTo(px + tileSize - 4, py + 4);
          ctx.lineTo(px + 4, py + tileSize - 4);
          ctx.stroke();

          // Border highlight
          ctx.strokeStyle = '#d97706';
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 3, py + 3, tileSize - 6, tileSize - 6);
        }
      }
    }

    // 2. Draw Power-up Items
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

    // 3. Draw Bombs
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
      ctx.fillStyle = '#0f172a';
      ctx.fill();

      // Warning color rim
      ctx.strokeStyle = remainingMs < 700 ? '#ef4444' : '#f59e0b';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Bomb cap
      ctx.fillStyle = '#475569';
      ctx.fillRect(-4, -tileSize * 0.35 * pulseRatio, 8, 4);

      // Sparking fuse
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
      gradient.addColorStop(0.25, '#fde047');
      gradient.addColorStop(0.65, '#ea580c');
      gradient.addColorStop(1, 'rgba(239, 68, 68, 0)');

      ctx.fillStyle = gradient;
      ctx.fillRect(px, py, tileSize, tileSize);

      // Fiery core sparks
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px + tileSize / 2 - 2, py + tileSize / 2 - 2, 4, 4);
    }

    // 5. Draw Players
    for (const player of Object.values(snapshot.players)) {
      if (!player.isAlive) continue;

      const px = player.x * tileSize + tileSize / 2;
      const py = player.y * tileSize + tileSize / 2;
      const isMe = player.id === currentUserId;

      ctx.save();
      ctx.translate(px, py);

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(0, tileSize * 0.28, tileSize * 0.3, tileSize * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();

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

      // Name Tag & Target Indicator
      ctx.font = 'bold 11px system-ui';
      ctx.textAlign = 'center';
      ctx.fillStyle = isMe ? '#fde047' : '#ffffff';
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 4;
      ctx.fillText(
        (player.id.startsWith('bot_') ? '🤖 ' : '') + player.name + (isMe ? ' (Bạn)' : ''),
        0,
        -tileSize * 0.42,
      );

      ctx.restore();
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
