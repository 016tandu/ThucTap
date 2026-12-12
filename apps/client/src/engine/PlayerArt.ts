const colors = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b'];

const sprites = new Map<string, HTMLCanvasElement>();

export function playerSprite(color: string, local: boolean): HTMLCanvasElement {
  const key = `${color}-${local}`;
  const cached = sprites.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 48;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(24, 24);
  ctx.beginPath();
  switch (colors.indexOf(color)) {
    case 1:
      ctx.moveTo(-16, -15);
      ctx.lineTo(-8, -11);
      ctx.lineTo(8, -11);
      ctx.lineTo(16, -15);
      ctx.lineTo(13, 8);
      ctx.lineTo(0, 16);
      ctx.lineTo(-13, 8);
      ctx.closePath();
      break;
    case 2:
      ctx.moveTo(0, -18);
      ctx.lineTo(17, -2);
      ctx.lineTo(12, 12);
      ctx.lineTo(0, 17);
      ctx.lineTo(-12, 12);
      ctx.lineTo(-17, -2);
      ctx.closePath();
      break;
    case 3:
      ctx.roundRect(-16, -15, 32, 30, 5);
      break;
    default:
      ctx.ellipse(0, 0, 15, 17, 0, 0, 2 * Math.PI);
  }
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = local ? '#fde68a' : '#dbeafe';
  ctx.lineWidth = local ? 2.5 : 1.5;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,.6)';
  if (color === colors[1]) {
    ctx.fillRect(-11, 6, 4, 3);
    ctx.fillRect(7, 6, 4, 3);
  } else if (color === colors[2]) {
    ctx.fillRect(-1, -14, 2, 10);
  } else if (color === colors[3]) {
    ctx.fillRect(-12, 6, 24, 3);
    ctx.fillRect(-19, -5, 3, 10);
    ctx.fillRect(16, -5, 3, 10);
  } else {
    ctx.fillRect(-3, -15, 6, 5);
  }
  sprites.set(key, canvas);
  return canvas;
}
