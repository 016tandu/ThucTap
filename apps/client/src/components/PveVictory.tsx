import type { PlayerState } from '@bombarena/shared';

type PveVictoryProps = {
  players: PlayerState[];
  wave: number;
};

export function PveVictory({ players, wave }: PveVictoryProps) {
  const team = players.map((player) => player.name).join(' · ');

  const download = () => {
    const card = document.createElement('canvas');
    card.width = 1200;
    card.height = 680;
    const ctx = card.getContext('2d');
    if (!ctx) return;

    const background = ctx.createLinearGradient(0, 0, 1200, 680);
    background.addColorStop(0, '#101b2d');
    background.addColorStop(1, '#152d27');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 1200, 680);
    ctx.strokeStyle = '#edc775';
    ctx.lineWidth = 3;
    ctx.strokeRect(40, 40, 1120, 600);
    ctx.translate(600, 0);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#edc775';
    ctx.beginPath();
    ctx.moveTo(0, 129);
    ctx.lineTo(62, 160);
    ctx.lineTo(48, 224);
    ctx.lineTo(0, 253);
    ctx.lineTo(-48, 224);
    ctx.lineTo(-62, 160);
    ctx.closePath();
    ctx.stroke();
    ctx.font = '700 40px sans-serif';
    ctx.fillText(String(wave), 0, 208);
    ctx.font = '700 24px sans-serif';
    ctx.fillText('BOMBARENA ONLINE', 0, 103);
    ctx.fillStyle = '#fff5d8';
    ctx.font = '700 49px sans-serif';
    ctx.fillText('Hộ Vệ Đấu Trường', 0, 340);
    ctx.font = '600 29px sans-serif';
    ctx.fillText(team, 0, 420, 1030);
    ctx.fillStyle = '#bfddcc';
    ctx.font = '24px sans-serif';
    ctx.fillText(`Hoàn thành ${wave} đợt PvE · Hạ 5 thủ lĩnh`, 0, 487);
    ctx.fillText(new Date().toLocaleDateString('vi-VN'), 0, 547);
    const link = document.createElement('a');
    link.download = 'BombArena-Ho-Ve-Dau-Truong.png';
    link.href = card.toDataURL('image/png');
    link.click();
  };

  return (
    <section className="pve-victory-notice">
      <div className="pve-medal" aria-label={`Hoàn thành đợt ${wave}`}>{wave}</div>
      <h3>Hộ Vệ Đấu Trường</h3>
      <p>Đội đã vượt {wave} đợt và hạ cả 5 thủ lĩnh.</p>
      <p className="pve-team">{team}</p>
      <button type="button" className="btn btn-secondary" onClick={download}>
        Lưu thẻ chiến thắng
      </button>
    </section>
  );
}
