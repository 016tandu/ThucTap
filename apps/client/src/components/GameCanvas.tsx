import { drawBossDefeat } from '../engine/BossArt';
import { playerSprite } from '../engine/PlayerArt';
import React, { useRef, useEffect } from 'react';
import {
  GAME_CONSTANTS,
  playerStepMs,
  traceBlast,
  PowerUpType,
  TileType,
  type GameSnapshot,
} from '@bombarena/shared';
import { tilemapManager } from '../engine/TilemapManager';

interface GameCanvasProps {
  snapshot: GameSnapshot | null;
  currentUserId: string;
}

type StepAnimation = { x: number; y: number; started: number; duration: number };

export const GameCanvas: React.FC<GameCanvasProps> = ({ snapshot, currentUserId }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const snapshotRef = useRef<GameSnapshot | null>(null);
  const playerIdRef = useRef(currentUserId);

  useEffect(() => {
    snapshotRef.current = snapshot;
    playerIdRef.current = currentUserId;
  }, [snapshot, currentUserId]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    let frame: number;
    let lastFrame = 0;
    let latest: GameSnapshot | null = null;
    const playerSteps = new Map<string, StepAnimation>();
    const monsterSteps = new Map<string, StepAnimation>();
    let defeatedBoss: { boss: NonNullable<GameSnapshot['boss']>; started: number } | null = null;
    const blastEffects = new Map<number, number>();
    const warningTiles = new Map<number, number>();
    const tileSize = GAME_CONSTANTS.TILE_SIZE;
    const flame = document.createElement('canvas');
    flame.width = flame.height = tileSize;
    const flameCtx = flame.getContext('2d');
    if (!flameCtx) return;
    const half = tileSize / 2;
    const fire = flameCtx.createRadialGradient(half, half, 2, half, half, half);
    fire.addColorStop(0, '#ffffff');
    fire.addColorStop(.25, '#fde047');
    fire.addColorStop(.65, '#ea580c');
    fire.addColorStop(1, 'rgba(239, 68, 68, 0)');
    flameCtx.fillStyle = fire;
    flameCtx.fillRect(0, 0, tileSize, tileSize);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const draw = (frameTime: number) => {
      frame = requestAnimationFrame(draw);
      const snapshot = snapshotRef.current;
      if (!snapshot) return;
      if (snapshot === latest && snapshot.isGameOver && !defeatedBoss && blastEffects.size === 0) return;

      const deltaTime = lastFrame === 0 ? 0 : Math.min(0.05, (frameTime - lastFrame) / 1000);
      lastFrame = frameTime;
      tilemapManager.update(deltaTime);

      if (latest !== snapshot) {
        const sameRound = latest !== null && snapshot.tick > latest.tick &&
          latest.wave === snapshot.wave && latest.biome === snapshot.biome;
        if (!sameRound) {
          playerSteps.clear();
          monsterSteps.clear();
        }
        if (sameRound && latest) {
          for (const id of playerSteps.keys()) {
            if (!snapshot.players[id]?.isAlive) playerSteps.delete(id);
          }
          for (const player of Object.values(snapshot.players)) {
            const old = latest.players[player.id];
            const distance = old ? Math.abs(player.x - old.x) + Math.abs(player.y - old.y) : 0;
            if (distance > 0 && distance <= 2 && old?.isAlive && player.isAlive) {
              const previousStep = playerSteps.get(player.id);
              const progress = previousStep ? Math.min(1, (frameTime - previousStep.started) / previousStep.duration) : 1;
              playerSteps.set(player.id, {
                x: previousStep ? previousStep.x + (old.x - previousStep.x) * progress : old.x,
                y: previousStep ? previousStep.y + (old.y - previousStep.y) * progress : old.y,
                started: frameTime,
                duration: playerStepMs(player.speed, snapshot.map[player.y]?.[player.x] === TileType.QUICKSAND),
              });
            } else if (distance > 2) {
              playerSteps.delete(player.id);
            }
          }
          const previousMonsters = new Map(latest.monsters?.map(monster => [monster.id, monster]));
          for (const monster of snapshot.monsters ?? []) {
            const old = previousMonsters.get(monster.id);
            if (!monster.isAlive || !old?.isAlive) {
              monsterSteps.delete(monster.id);
              continue;
            }
            if (monster.x === old.x && monster.y === old.y) continue;
            monsterSteps.set(monster.id, { x: old.x, y: old.y, started: frameTime, duration: 230 });
          }
        }
        if (!sameRound) defeatedBoss = null;
        if (sameRound && latest?.boss?.isAlive && snapshot.boss && !snapshot.boss.isAlive) {
          defeatedBoss = { boss: snapshot.boss, started: frameTime };
        }
        if (!sameRound) {
          blastEffects.clear();
        }
        latest = snapshot;

        warningTiles.clear();
        for (const bomb of snapshot.bombs) {
          for (const cell of traceBlast(snapshot.map, bomb.x, bomb.y, bomb.range)) {
            const key = cell.y * GAME_CONSTANTS.MAP_WIDTH + cell.x;
            warningTiles.set(key, Math.min(warningTiles.get(key) ?? Infinity, bomb.explodeAt));
          }
        }

        for (const cell of snapshot.explosions) {
          blastEffects.set(cell.y * GAME_CONSTANTS.MAP_WIDTH + cell.x,
            frameTime + GAME_CONSTANTS.EXPLOSION_DURATION_MS);
        }
      }

      const width = GAME_CONSTANTS.MAP_WIDTH * tileSize;
      const height = GAME_CONSTANTS.MAP_HEIGHT * tileSize;

      ctx.clearRect(0, 0, width, height);
      ctx.save();

      // 1. Draw Map Tiles by Biome (Village, Desert, Ice)
      tilemapManager.drawMap(ctx, snapshot.map, snapshot.biome || 'VILLAGE');

      const now = Date.now();
      ctx.lineWidth = 1.5;
      for (const [key, deadline] of warningTiles) {
        const remaining = deadline - now;
        if (remaining > (snapshot.gameMode === 'PVE' ? 1150 : 620)) continue;
        const x = key % GAME_CONSTANTS.MAP_WIDTH * tileSize;
        const y = Math.floor(key / GAME_CONSTANTS.MAP_WIDTH) * tileSize;
        ctx.fillStyle = remaining <= 420 ? 'rgba(239, 68, 68, .25)' : 'rgba(249, 115, 22, .16)';
        ctx.strokeStyle = remaining <= 420 ? '#fed7aa' : 'rgba(251, 146, 60, .65)';
        ctx.fillRect(x + 2, y + 2, tileSize - 4, tileSize - 4);
        ctx.strokeRect(x + 5, y + 5, tileSize - 10, tileSize - 10);
      }

      // 2. Draw Coin Drops (PvE)
      if (snapshot.coinsDropped && snapshot.coinsDropped.length > 0) {
        tilemapManager.drawCoinDrops(ctx, snapshot.coinsDropped);
      }

      // 3. Draw Power-up Items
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

        const fuseDuration = Math.max(1, bomb.explodeAt - bomb.plantedAt);
        const fuseRemaining = Math.min(1, remainingMs / fuseDuration);
        const fuseStart = -Math.PI / 2;
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#172019';
        ctx.beginPath();
        ctx.arc(0, 0, tileSize * 0.43, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = bomb.isFrozen ? '#8ceaff' : remainingMs < 700 ? '#ff796d' : '#ffe287';
        ctx.beginPath();
        ctx.arc(0, 0, tileSize * 0.43, fuseStart, fuseStart + Math.PI * 2 * fuseRemaining);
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
      if (blastEffects.size) {
        ctx.save();
        for (const [tile, expiresAt] of blastEffects) {
          const remaining = expiresAt - frameTime;
          if (remaining <= 0) {
            blastEffects.delete(tile);
            continue;
          }
          ctx.globalAlpha = Math.min(1, remaining / GAME_CONSTANTS.EXPLOSION_DURATION_MS * 1.4);
          ctx.drawImage(flame, (tile % GAME_CONSTANTS.MAP_WIDTH) * tileSize,
            Math.floor(tile / GAME_CONSTANTS.MAP_WIDTH) * tileSize);
        }
        ctx.restore();
      }

      // 6. Draw Minions / Monsters
      if (snapshot.monsters && snapshot.monsters.length > 0) {
        tilemapManager.drawMonsters(ctx, snapshot.monsters, monster => {
          const step = monsterSteps.get(monster.id);
          if (!step) return monster;
          const progress = Math.min(1, (frameTime - step.started) / step.duration);
          return {
            x: step.x + (monster.x - step.x) * progress,
            y: step.y + (monster.y - step.y) * progress,
          };
        });
      }

      // 7. Draw Boss
      if (snapshot.boss) {
        tilemapManager.drawBoss(ctx, snapshot.boss, reducedMotion.matches);
      }

      if (defeatedBoss) {
        const elapsed = (frameTime - defeatedBoss.started) / 950;
        if (elapsed >= 1) defeatedBoss = null;
        else drawBossDefeat(ctx, defeatedBoss.boss, tileSize, reducedMotion.matches ? .38 : elapsed);
      }

      // 8. Draw Players
      for (const player of Object.values(snapshot.players)) {
        if (!player.isAlive) continue;

        const isMe = player.id === playerIdRef.current;
        const step = playerSteps.get(player.id);
        const progress = step ? Math.min(1, (frameTime - step.started) / step.duration) : 1;
        const x = step ? step.x + (player.x - step.x) * progress : player.x;
        const y = step ? step.y + (player.y - step.y) * progress : player.y;
        const px = (x + 0.5) * tileSize;
        const py = (y + 0.5) * tileSize;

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
        ctx.drawImage(playerSprite(player.avatarColor || '#3b82f6', isMe), -24, -24);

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
    };

    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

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
