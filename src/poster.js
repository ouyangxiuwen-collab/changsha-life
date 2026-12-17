// 《长沙人生 · Changsha Life》Canvas 一键生成微信长按保存战绩/出身鉴定海报（零诱导分享，100% 微信合规）
export function generateSharePoster({ name, gender, fate, netWorth, rank, stampsCount, totalSpots, shopsCount, houseLevel }) {
  const W = 720, H = 1040;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');

  // 1. 高级建筑沙盘底色渐变（与 Changsha Atlas 视觉完全统一）
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#dbe5ee');
  bg.addColorStop(0.45, '#f2f4f7');
  bg.addColorStop(1, '#e8e5de');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 顶部装饰性长沙天际线剪影（IFS 双塔 + 建筑群）
  ctx.fillStyle = 'rgba(71, 95, 115, 0.10)';
  const skyline = [[40,120,60],[110,160,55],[175,90,70],[255,140,65],[335,290,56],[400,210,50],[460,130,65],[535,175,60],[605,115,75]];
  skyline.forEach(([x, h, w]) => ctx.fillRect(x, 310 - h, w, h));

  // 2. 主白色悬浮卡片
  const roundRect = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  roundRect(44, 68, W - 88, H - 136, 36);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  // 顶部绿白胶囊标识
  roundRect(200, 108, 320, 44, 22);
  ctx.fillStyle = '#dcfce7';
  ctx.fill();
  ctx.fillStyle = '#15803d';
  ctx.font = '800 20px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CHANGSHA ATLAS · 长沙人生', W / 2, 137);

  // 标题
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 44px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('长沙市民身份鉴定书', W / 2, 212);

  // 出身签大卡片
  const tierColors = {
    'tier-rich': ['#fefce8', '#eab308', '#a16207'],
    'tier-mid':  ['#faf5ff', '#9333ea', '#6b21a8'],
    'tier-poor': ['#fff1f2', '#e11d48', '#be123c']
  };
  const [cardBg, cardBorder, cardAccent] = tierColors[fate.tier] || tierColors['tier-poor'];
  roundRect(84, 248, W - 168, 250, 26);
  ctx.fillStyle = cardBg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = cardBorder;
  ctx.stroke();

  ctx.font = '72px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
  ctx.fillText(fate.emoji || '🏙️', W / 2, 336);
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 38px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(`${name} · ${fate.title}`, W / 2, 400);
  ctx.fillStyle = cardAccent;
  ctx.font = '800 22px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(`${fate.prob} · 每账号终身唯一`, W / 2, 452);

  // 4 宫格核心战绩数据
  const houseLabel = houseLevel >= 2 ? '湘江大平层' : (houseLevel === 1 ? '东岸金顶洋房' : '暂未购房');
  const stats = [
    { k: '当前总身价', v: `¥${Math.round(netWorth)}`, c: netWorth >= 0 ? '#16a34a' : '#dc2626' },
    { k: '全城首富排名', v: `第 ${rank} 名`, c: '#d97706' },
    { k: '五一 Citywalk 集章', v: `${stampsCount} / ${totalSpots} 枚`, c: '#0284c7' },
    { k: '名下产业 / 房产', v: `${shopsCount} 家店 · ${houseLabel}`, c: '#334155' }
  ];
  stats.forEach((st, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const bx = 84 + col * 284, by = 528 + row * 126;
    roundRect(bx, by, 268, 108, 20);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#e2e8f0';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748b';
    ctx.font = '700 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(st.k, bx + 22, by + 38);
    ctx.fillStyle = st.c;
    ctx.font = '900 26px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(st.v, bx + 22, by + 82);
  });

  // 底部引语与落款
  ctx.textAlign = 'center';
  ctx.fillStyle = '#475569';
  ctx.font = '700 22px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('1:1 真实 3D 长沙五一广场 · 潮宗街 · 油脂厂 · 太平老街', W / 2, 836);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 18px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('长按保存图片，分享给微信好友一起逛五一广场', W / 2, 882);

  return c.toDataURL('image/png');
}
