import type { BossEntity, BossType } from '@bombarena/shared';

const palettes = {
  FOREST_KING: ['#132f25', '#50b575', '#dfff9c'],
  DESERT_SERPENT: ['#482617', '#d68a34', '#fff0a0'],
  FROST_GOLEM: ['#172a54', '#6eb8f8', '#e4fcff'],
  INFERNO_TITAN: ['#351822', '#ef5635', '#ffe28f'],
  VOID_OVERLORD: ['#210e39', '#a77bff', '#f1d9ff'],
} as const satisfies Record<BossType, readonly string[]>;

function polygon(ctx: CanvasRenderingContext2D, color: string, points: number[]) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.closePath();
  ctx.fill();
}

function ellipse(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) {
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

export function drawBossArt(ctx: CanvasRenderingContext2D, boss: BossEntity, time: number) {
  const [shadow, body, light] = palettes[boss.type];
  const cast = Boolean(boss.currentSkill);
  const sway = Math.sin(time * (cast ? 9 : 3));
  ellipse(ctx, '#080e16aa', 50, 83, 43, 13);

  ctx.save();
  if (cast || boss.rageMode) {
    ctx.strokeStyle = light;
    ctx.lineWidth = cast ? 2.6 : 1.25;
    ctx.globalAlpha = cast ? .70 + sway * .18 : .48;
    ctx.beginPath();
    ctx.ellipse(50, 60, 48 + sway * 3, 36 + sway * 2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  switch (boss.type) {
    case 'FOREST_KING':
      polygon(ctx, shadow, [9,48, 25,40, 33,23, 68,23, 77,40, 92,48, 78,78, 60,91, 41,91, 20,78]);
      polygon(ctx, body, [32,28, 24,12, 13,7, 18,29, 31,43, 26,67, 44,82, 57,82, 74,67, 69,41, 82,28, 87,7, 75,12, 66,27, 52,20, 47,9, 42,21]);
      polygon(ctx, light, [48,52, 54,52, 58,58, 51,76, 44,58]);
      polygon(ctx, '#59712d', [10,43, 27,48, 29,66, 13,60]);
      polygon(ctx, '#59712d', [90,43, 73,48, 71,66, 87,60]);
      break;
    case 'DESERT_SERPENT':
      ctx.lineCap = 'round';
      for (const [thickness, color] of [[23, shadow], [13, body]] as const) {
        ctx.strokeStyle = color;
        ctx.lineWidth = thickness;
        ctx.beginPath();
        ctx.moveTo(15, 82);
        ctx.bezierCurveTo(14, 47, 88, 101, 86, 67);
        ctx.bezierCurveTo(84, 42, 43, 70, 49, 27 + sway * 3);
        ctx.stroke();
      }
      polygon(ctx, body, [21,26, 37,11, 63,11, 81,26, 72,51, 60,61, 41,61, 29,51]);
      polygon(ctx, shadow, [34,26, 50,18, 67,26, 61,44, 50,54, 39,44]);
      polygon(ctx, light, [42,48, 47,49, 43,59, 57,58, 54,49, 60,47, 50,65]);
      break;
    case 'FROST_GOLEM':
      polygon(ctx, shadow, [6,45, 22,28, 74,28, 95,45, 94,81, 76,86, 65,71, 66,92, 34,92, 35,71, 23,86, 7,81]);
      polygon(ctx, body, [25,49, 31,24, 47,14, 65,20, 75,48, 65,70, 35,70]);
      polygon(ctx, light, [33,31, 46,8, 56,28, 49,50, 65,56, 51,77, 43,58]);
      polygon(ctx, body, [10,51, 26,43, 30,65, 19,77, 8,72]);
      polygon(ctx, body, [90,51, 74,43, 70,65, 81,77, 92,72]);
      break;
    case 'INFERNO_TITAN':
      polygon(ctx, shadow, [4,17, 35,36, 65,36, 96,17, 86,68, 69,62, 65,89, 35,89, 30,63, 13,68]);
      polygon(ctx, body, [11,27, 31,47, 28,58, 17,59, 22,70, 31,71, 42,87, 60,87, 71,71, 78,70, 83,59, 73,59, 69,46, 89,27, 70,41, 63,33, 70,12, 58,21, 49,12, 40,21, 31,12, 36,33, 31,40]);
      polygon(ctx, light, [45,56, 52,47, 50,61, 60,59, 48,78, 41,67]);
      break;
    case 'VOID_OVERLORD':
      ctx.save();
      ctx.translate(50, 52);
      ctx.rotate(time * .65);
      ctx.strokeStyle = body;
      ctx.lineWidth = 3;
      ctx.strokeRect(-34, -34, 68, 68);
      ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = shadow;
      ctx.strokeRect(-35, -35, 70, 70);
      ctx.restore();
      polygon(ctx, shadow, [23,53, 31,24, 50,7, 69,24, 78,53, 68,80, 50,92, 31,80]);
      polygon(ctx, body, [31,55, 43,33, 50,20, 59,33, 69,55, 50,83]);
      ellipse(ctx, '#130723', 50, 45, 19, 11);
      ellipse(ctx, light, 50, 45, 8, 3.7);
      break;
  }
  if (boss.type !== 'VOID_OVERLORD') {
    ellipse(ctx, '#101322', 40, 43, 6, 4);
    ellipse(ctx, '#101322', 60, 43, 6, 4);
    ellipse(ctx, light, 40, 42, 3, 2);
    ellipse(ctx, light, 60, 42, 3, 2);
  }
  if (cast) {
    for (let i = 0; i < 7; i++) {
      const angle = i * Math.PI * 2 / 7 + time * 2;
      const travel = (time * 36 + i * 13) % 72;
      const x = 50 + Math.cos(angle) * 48;
      const y = 56 + Math.sin(angle) * 31;
      switch (boss.type) {
        case 'FOREST_KING':
          polygon(ctx, light, [x, y - 10, x + 5, y - 2, x + 2, y + 5, x - 5, y + 2]);
          break;
        case 'DESERT_SERPENT':
          ellipse(ctx, light, 11 + travel, 32 + i * 7, 6, 1.4);
          break;
        case 'FROST_GOLEM':
          polygon(ctx, light, [x, y - 11, x + 4, y + 1, x, y + 6, x - 4, y + 1]);
          break;
        case 'INFERNO_TITAN': {
          const emberX = 14 + i * 12;
          const emberY = 81 - travel;
          polygon(ctx, i % 2 ? light : body, [emberX, emberY - 8, emberX + 4, emberY + 4, emberX - 4, emberY + 4]);
          break;
        }
        case 'VOID_OVERLORD':
          ellipse(ctx, light, x, y, 2.8, 2.8);
          break;
      }
    }
  }
  ctx.restore();
}

export function drawBossDefeat(ctx: CanvasRenderingContext2D, boss: BossEntity, size: number, progress: number) {
  const [, body, light] = palettes[boss.type];
  ctx.save();
  ctx.translate((boss.x + boss.width / 2) * size, (boss.y + boss.height / 2) * size);
  ctx.globalAlpha = 1 - progress;
  ctx.strokeStyle = light;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 16 + progress * size * 2.5, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    const distance = 12 + progress * size * (1.45 + (i % 3) * .42);
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance;
    polygon(ctx, i % 2 ? light : body, [x - 4, y, x, y - 7, x + 5, y, x, y + 5]);
  }
  ctx.restore();
}
