// 长沙人生 · Changsha Life（1:1 真实长沙 GPS 坐标 + 电影级 GLB 模型热插拔）
import { ChangshaLowPolyWorld, REAL_GPS, gpsToWorld } from './changsha3dMap.js?v=20261225a';
import { MultiplayerClient } from './multiplayer.js?v=20261225a';
import { sfx } from './sfx.js?v=20261213d';
import { generateSharePoster } from './poster.js?v=20261213d';

// 联机数据（其他玩家名字/徽章/宣言）进 innerHTML 前必须转义，防注入
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

// ===== 😊 表情动作轮盘（预设白名单，不走自由输入）=====
const EMOTES = [
  { id: 'heart', icon: '❤️', label: '比心', bubble: '❤️ 比心' },
  { id: 'dance', icon: '💃', label: '跳舞', bubble: '💃 摇起来' },
  { id: 'wave', icon: '👋', label: '挥手', bubble: '👋 嗨咯' },
  { id: 'cheers', icon: '🍻', label: '干杯', bubble: '🍻 干杯' },
  { id: 'chifan', icon: '🍚', label: '恰饭不咯', bubble: '🍚 恰饭不咯' },
  { id: 'bademan', icon: '💪', label: '霸得蛮', bubble: '💪 霸得蛮' }
];
const emoteById = (id) => EMOTES.find(e => e.id === id);

// ===== 📸 合影打卡点（坐标取现有地标 DISTRICTS，运行时解析）=====
const CHECKIN_SPOTS = [
  { id: 'ifs', name: 'IFS 国金中心', icon: '🏙️', line: '在五一广场之巅比个心' },
  { id: 'xihu', name: '杜甫江阁', icon: '🏮', line: '临江阁下，晚风正好' },
  { id: 'juzizhou', name: '橘子洲头', icon: '🎆', line: '独立寒秋，湘江北去' }
];

// ===== 🏪 中后期爽点：在五一商圈盘下店铺当老板（每 35 秒自动分红！）=====
const PLAYER_SHOPS = [
  { id: 'shop_tea', icon: '🧋', name: '太平老街 · 幽兰奶茶铺', cost: 900, dividend: 32, desc: '每 35 秒自动分红 +¥32，游客天天排长队！' },
  { id: 'shop_tofu', icon: '🌶️', name: '坡子街 · 臭豆腐总店', cost: 1800, dividend: 68, desc: '每 35 秒自动分红 +¥68，五一夜市印钞机！' },
  { id: 'shop_live', icon: '🎧', name: '解放西 · 潮流 Livehouse', cost: 3800, dividend: 155, desc: '每 35 秒自动分红 +¥155，冲刺长沙首富王牌！' }
];

// ===== 🎲 长沙街头随机奇遇事件 =====
const STREET_ENCOUNTERS = [
  {
    title: '🌧️ 五一广场突降阵雨',
    text: '天突然下起一阵太阳雨，外卖单价瞬间翻倍！你要不要披件雨衣顺手多送一单？',
    a: { label: '🛵 冲！赚它一笔（+¥65 · 精力-12）', fn: () => { S.energy = Math.max(0, S.energy - 12); addMoney(65); toast('🌧️ 暴雨爆单赚了 ¥65！'); } },
    b: { label: '☕ 躲进潮宗街咖啡馆歇会儿（心情+18）', fn: () => { S.mood = Math.min(100, (S.mood ?? 85) + 18); toast('☕ 听雨喝咖啡，心情 +18'); refresh(); } }
  },
  {
    title: '🎬 IFS 7 楼偶遇剧组拍片',
    text: '在 KAWS 雕塑前逛街，导演看你气质很“长沙”，邀请你客串 10 秒路人镜头！',
    a: { label: '😎 上镜客串（+¥95 · 心情+15）', fn: () => { S.mood = Math.min(100, (S.mood ?? 85) + 15); addMoney(95); post('在 IFS 7 楼偶遇剧组客串路人，轻松赚了 ¥95 🎬'); toast('🎬 客串大成功！+¥95'); } },
    b: { label: '📸 合影留念低调离开（经验+40）', fn: () => { addXP(40); toast('📸 拍了张幕后花絮，经验 +40'); refresh(); } }
  },
  {
    title: '🌶️ 笨萝卜偶遇拼桌阿姨',
    text: '门口大排长龙，一位热心长沙阿姨手里多一张空位号，问你要不要一起拼桌吃小炒黄牛肉？',
    a: { label: '🍚 必须拼！请阿姨喝杯茶（-¥18 · 全属性+30）', fn: () => { if (S.money >= 18) S.money -= 18; S.energy = Math.min(100, S.energy + 30); S.hunger = Math.min(100, (S.hunger ?? 90) + 30); S.mood = Math.min(100, (S.mood ?? 85) + 25); toast('🌶️ 吃得满头大汗太爽了！精力/饱腹/心情大回血'); refresh(); } },
    b: { label: '🙏 谢谢阿姨，先去搞钱（+¥35 小费）', fn: () => { addMoney(35); toast('顺手帮旁边游客指路，收获好评 +¥35'); } }
  },
  {
    title: '🛢️ 油脂厂复古市集淘宝',
    text: '在长沙油脂厂·1936 的白色油罐下逛创意市集，摊主把一卷绝版复古胶片低价出给你。',
    a: { label: '📷 转手卖给摄影博主（+¥80）', fn: () => { addMoney(80); toast('📷 慧眼识珠赚了 ¥80 差价！'); } },
    b: { label: '🎨 留着自己拍老街大片（心情+25 · 经验+35）', fn: () => { S.mood = Math.min(100, (S.mood ?? 85) + 25); addXP(35); toast('🎨 拍出一组胶片神图，心情 +25'); refresh(); } }
  }
];

function isBusyUi() {
  const mg = $('minigame'), mask = $('sheet-mask');
  return !!((mg && !mg.classList.contains('hidden')) || (mask && !mask.classList.contains('hidden')));
}
let encounterQueued = false;
function maybeTriggerEncounter() {
  if (Math.random() > 0.30) return;
  if (encounterQueued) return;
  encounterQueued = true;
  const ev = STREET_ENCOUNTERS[Math.floor(Math.random() * STREET_ENCOUNTERS.length)];
  const tryOpen = () => {
    // 小游戏/结算/弹窗期间暂停活动弹窗，回地图空闲后再恢复
    if (isBusyUi() || !$('screen-game').classList.contains('active')) { setTimeout(tryOpen, 900); return; }
    encounterQueued = false;
    sfx.pop();
    sfx.pop();
    openSheet(`
      <div class="sheet-title">✨ 街头奇遇 · ${ev.title}</div>
      <div class="speech">${ev.text}</div>
      <div class="btn-col">
        <button class="btn-big" id="enc-a">${ev.a.label}</button>
        <button class="btn-ghost" id="enc-b">${ev.b.label}</button>
      </div>`,
      body => {
        body.querySelector('#enc-a').onclick = () => { sfx.click(); closeSheet(); ev.a.fn(); };
        body.querySelector('#enc-b').onclick = () => { sfx.click(); closeSheet(); ev.b.fn(); };
      });
  };
  setTimeout(tryOpen, 1200);
}

function encodeSaveCode() {
  const bytes = new TextEncoder().encode(JSON.stringify(S));
  let bin = ''; bytes.forEach(b => { bin += String.fromCharCode(b); });
  return 'CSL1.' + btoa(bin);
}
function decodeSaveCode(code) {
  const raw = String(code || '').trim().replace(/^CSL1\./, '');
  const bin = atob(raw);
  const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
  return sanitizeSave(JSON.parse(new TextDecoder().decode(bytes)));
}
function openSaveCodeSheet() {
  sfx.pop();
  openSheet(`
    <div class="sheet-title">🛟 存档码 · 换手机也不丢进度</div>
    <div class="speech">复制下面这串存档码保存好；在新设备打开游戏后，把它粘贴回来导入即可恢复出身、资产、集章与店铺。导入会覆盖当前进度。</div>
    <textarea class="save-code" id="save-code-box" readonly>${encodeSaveCode()}</textarea>
    <div class="btn-col" style="margin-top:12px">
      <button class="btn-big" id="btn-copy-save">📋 复制我的存档码</button>
      <button class="btn-ghost" id="btn-import-save">⬇️ 粘贴存档码并导入</button>
    </div>`,
    body => {
      const box = body.querySelector('#save-code-box');
      body.querySelector('#btn-copy-save').onclick = () => {
        box.select();
        if (navigator.clipboard) navigator.clipboard.writeText(box.value).then(() => toast('📋 存档码已复制，保存到微信收藏最稳妥')).catch(() => toast('复制失败，请长按上方存档码手动复制'));
        else toast('请长按上方存档码手动复制');
      };
      body.querySelector('#btn-import-save').onclick = () => {
        box.removeAttribute('readonly'); box.value = ''; box.placeholder = '把存档码粘贴到这里，再点一次导入';
        box.focus();
        body.querySelector('#btn-import-save').textContent = '✅ 确认导入（覆盖当前进度）';
        body.querySelector('#btn-import-save').onclick = () => {
          try {
            const imported = decodeSaveCode(box.value);
            if (!imported.created) return toast('⚠️ 这串存档码里没有已创建的角色');
            S = imported; save(); closeSheet(); refresh(); syncMpProfile();
            toast(`🛟 存档已恢复，欢迎回来，${S.name}！`);
          } catch { toast('⚠️ 存档码不完整或已损坏，请重新复制粘贴'); }
        };
      };
    });
}

function openPosterSheet() {
  sfx.pop();
  const f = FATES[S.fateId || 'poor'];
  const board = getRichBoard();
  const rankIdx = board.findIndex(x => x.isMe);
  const rank = rankIdx >= 0 ? rankIdx + 1 : '20+'; // 服务端榜只下发前 20 名，未上榜不能显示第 0/1 名
  const dataUrl = generateSharePoster({
    name: S.name,
    gender: S.gender,
    fate: f,
    netWorth: calcNetWorth(),
    rank,
    stampsCount: (S.stamps || []).length,
    totalSpots: TOURIST_SPOTS.length,
    shopsCount: (S.shops || []).length,
    houseLevel: S.houseLevel || (S.ownsHouse ? 1 : 0)
  });
  openSheet(`
    <div class="sheet-title">🖼️ 我的长沙人生鉴定海报</div>
    <div style="text-align:center">
      <img src="${dataUrl}" alt="长沙人生战绩海报" style="width:100%;max-width:300px;border-radius:16px;box-shadow:0 12px 28px rgba(15,23,42,.18);margin-bottom:10px" />
      <div style="font-size:12px;color:#475569;margin-bottom:10px">📱 手机上<b>长按上方图片</b>即可保存或直接转发微信群/朋友圈</div>
    </div>
    <div class="btn-col">
      <button class="btn-big" id="btn-dl-poster">⬇️ 下载高清海报图</button>
    </div>`,
    body => {
      body.querySelector('#btn-dl-poster').onclick = () => {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = `changsha_life_${S.name || 'player'}.png`;
        a.click();
        toast('🖼️ 海报已开始下载，也可直接长按图片保存！');
      };
    });
}

let onlineCount = 1;
let serverRichBoard = null;
let nextCityEventAt = 0;
const mp = new MultiplayerClient({
  onMessage: (msg) => {
    if (typeof msg.onlineCount === 'number') {
      onlineCount = Math.max(1, msg.onlineCount);
      if ($('ui-online-intro')) $('ui-online-intro').textContent = `🟢 CHANGSHA LIFE · 实时在线 ${onlineCount} 人`;
      if ($('ui-online-pill')) $('ui-online-pill').textContent = `在线${onlineCount}`;
    }
    if (msg.type === 'welcome') {
      if (window.__gmAutoAuth) window.__gmAutoAuth(); // 刷新/重连后有令牌自动校验GM
      if (Array.isArray(msg.billboards) && msg.billboards.length) {
        S.billboards = msg.billboards;
        if (world3d) world3d.updateBillboards(S.billboards);
      }
      if (msg.seaPlots) {
        S.seaPlots = { ...S.seaPlots, ...msg.seaPlots };
        if (world3d) world3d.updateSeaPlots(S.seaPlots);
      }
      if (Array.isArray(msg.richBoard)) serverRichBoard = msg.richBoard;
      if (typeof msg.lotteryPool === 'number') window.__lotteryPool = msg.lotteryPool;
      if (Array.isArray(msg.christmasBalls)) { S.christmasBalls = msg.christmasBalls; if (world3d) world3d.updateChristmasBalls(S.christmasBalls); }
      if (typeof msg.nextCityEventAt === 'number') nextCityEventAt = msg.nextCityEventAt;
      if (Array.isArray(msg.players) && world3d) {
        msg.players.forEach(p => { if (p.id !== mp.yourId) world3d.upsertRemotePlayer(p, openRemotePlayerSheet); });
      }
      if (msg.claimRules && msg.claimRules.caps) claimCaps = msg.claimRules.caps; // 旧服务端不下发 → 保持本地发奖
      claimUsed = Number(msg.claimUsed) || 0;
      refresh();
    } else if (msg.type === 'player_join' && msg.player && msg.player.id !== mp.yourId) {
      if (world3d) world3d.upsertRemotePlayer(msg.player, openRemotePlayerSheet);
      toast(`👋 真人玩家【${msg.player.name}】空降五一广场！`);
    } else if (msg.type === 'player_update' && msg.player && msg.player.id !== mp.yourId) {
      if (world3d) world3d.upsertRemotePlayer(msg.player, openRemotePlayerSheet);
    } else if (msg.type === 'player_move' && msg.id !== mp.yourId) {
      if (world3d) world3d.moveRemotePlayer(msg.id, msg.x, msg.z);
    } else if (msg.type === 'player_leave') {
      if (world3d) world3d.removeRemotePlayer(msg.id);
    } else if (msg.type === 'rich_update') {
      if (Array.isArray(msg.richBoard)) serverRichBoard = msg.richBoard;
      if (Array.isArray(msg.billboards)) {
        S.billboards = msg.billboards;
        if (world3d) world3d.updateBillboards(S.billboards);
      }
    } else if (msg.type === 'billboards_update' && Array.isArray(msg.billboards)) {
      S.billboards = msg.billboards;
      if (world3d) world3d.updateBillboards(S.billboards);
    } else if (msg.type === 'seaplots_update' && msg.seaPlots) {
      S.seaPlots = msg.seaPlots;
      if (world3d) world3d.updateSeaPlots(S.seaPlots);
    } else if (msg.type === 'radio' && msg.text) {
      spawnDanmaku(`📢 ${msg.text}`, msg.fromId === mp.yourId);
    } else if (msg.type === 'content_rejected') {
      // 服务端先审内容后扣费，被拦截不产生费用；失败回调恢复按钮等状态，可改完重试
      const pend = takePendingPurchase(msg.scene);
      toast('🚫 内容含不合规词汇，已拦截（未扣费）');
      if (pend?.onFail) pend.onFail();
      refresh();
    } else if (msg.type === 'purchase_ok') {
      const pend = takePendingPurchase(msg.scene);
      if (typeof msg.balance === 'number') {
        // 服务端余额有涨幅封顶，大额入账（首富红包/卖房/集章）后可能滞后于本地；
        // 本地只按实际 cost 扣，绝不被旧/滞后余额覆盖吞钱（免费包屏 cost=0 即不减）。
        // 服务端仍以其校验后的余额把关下一次消费。
        const cost = Number.isFinite(+msg.cost) ? +msg.cost : 0;
        S.money = Math.max(msg.balance, S.money - cost);
      }
      if (pend?.apply) pend.apply();
      refresh();
    } else if (msg.type === 'purchase_rejected') {
      const pend = takePendingPurchase(msg.scene);
      const reasons = { insufficient: '游戏币不足，服务端已拦截本次消费', cooldown: '操作太频繁，稍等一下再试', daily_limit: '今日红包次数已达上限' };
      toast(`🚫 ${reasons[msg.reason] || '服务端已拦截本次消费'}（未扣费）`);
      if (pend?.onFail) pend.onFail();
      refresh();
    } else if (msg.type === 'emote' && msg.fromId !== mp.yourId) {
      const em = emoteById(msg.emote);
      if (em && world3d) {
        const rp = world3d.remotePlayers.get(msg.fromId);
        if (rp) world3d.showEmoteBubble(() => rp.mesh.position, em.bubble);
        else toast(`${em.bubble} · ${msg.fromName || '市民'}`);
      }
    } else if (msg.type === 'city_event' && msg.event === 'lightshow') {
      triggerCityLightShow('server');
    } else if (msg.type === 'wave_received') {
      toast(`👋 【${msg.fromName}】在五一广场向你挥手打招呼！`);
    } else if (msg.type === 'lottery_result' || msg.type === 'lottery_pool') {
      if (typeof msg.pool === 'number') window.__lotteryPool = msg.pool;
      if (msg.type === 'lottery_result' && window.__lotteryOnResult) window.__lotteryOnResult(msg);
    } else if (msg.type === 'christmas_balls_update' && Array.isArray(msg.christmasBalls)) {
      S.christmasBalls = msg.christmasBalls;
      if (world3d) world3d.updateChristmasBalls(S.christmasBalls);
      if (window.__christmasSheetOpen) openChristmasSheet(window.__christmasFocusId);
    } else if (msg.type === 'christmas_result') {
      if (window.__christmasOnResult) window.__christmasOnResult(msg);
    } else if (msg.type === 'gm_result') {
      if (window.__gmOnResult) window.__gmOnResult(msg);
    } else if (msg.type === 'redpacket_received') {
      const amt = Number(msg.amount || 20);
      S.money += amt;
      toast(`🧧 收到【${msg.fromName}】发来的 ¥${amt} 街头红包！`);
      refresh();
    } else if (msg.type === 'claim_result') {
      settleClaimResult(msg);
    }
  },
  onStatus: (ok) => {
    if (ok) return;
    const pend = pendingClaim && takePendingClaim(pendingClaim); // 结算时断线：按离线单机处理，沿用本地奖励
    if (!pend) return;
    addMoney(pend.pay); save(); pend.done(pend.pay, '');
  }
});

const pendingPurchases = {}; // scene -> { apply, onFail, timer }
function takePendingPurchase(scene) {
  const pend = pendingPurchases[scene];
  if (!pend) return null;
  delete pendingPurchases[scene];
  clearTimeout(pend.timer);
  return pend;
}
// 联机消费走服务端扣费：先发请求，purchase_ok 后才生效；离线单机直接本地扣。
// 同 scene 已有 pending 时拒绝新请求，防连点覆盖回调；被拒/超时走 onFail 恢复状态可重试。
function serverPurchase(scene, cost, sendFn, applyFn, onFailFn) {
  if (pendingPurchases[scene]) { toast('⏳ 上一笔还在确认中，稍等一下'); return false; }
  if (!mp.connected) {
    if (S.money < cost) { toast(`游戏币不足，需要 ${cost}`); if (onFailFn) onFailFn(); return false; }
    S.money -= cost;
    applyFn();
    refresh();
    return true;
  }
  const pend = { apply: applyFn, onFail: onFailFn, timer: null };
  pend.timer = setTimeout(() => {
    if (pendingPurchases[scene] === pend) {
      delete pendingPurchases[scene];
      toast('📶 网络不稳，本次消费未确认（未扣费），可以重试');
      if (onFailFn) onFailFn();
    }
  }, 6000);
  pendingPurchases[scene] = pend;
  syncMpProfile(); // 发广播/包屏等消费前先同步最新余额，避免服务端拿旧余额回包覆盖大额入账
  if (sendFn() === false) {
    takePendingPurchase(scene);
    toast('📶 连接已断开，本次消费未发出（未扣费），可以重试');
    if (onFailFn) onFailFn();
    return false;
  }
  return true;
}
function syncMpProfile() {
  if (!S.created) return;
  const f = FATES[S.fateId || 'poor'];
  const px = world3d?.playerTarget?.x ?? 1;
  const pz = world3d?.playerTarget?.z ?? 19;
  mp.joinOrSync({ name: S.name, gender: S.gender, badge: f.badge, netWorth: calcNetWorth(), money: S.money, x: px, z: pz, playerId: myPlayerId() });
}

function openRemotePlayerSheet(p) {
  openSheet(`
    <div class="sheet-title">🧑 真人市民 · ${esc(p.name)}</div>
    <div class="speech">身份：<b>${esc(p.badge || '💼 负债打工人')}</b><br>当前总身价：<b style="color:#d97706">¥${Math.round(p.netWorth || 0)}</b><br><br>这是此刻和你同时在线逛五一广场的真实玩家！</div>
    <div class="btn-col">
      <button class="btn-big" id="rp-wave">👋 打个招呼（全城飘字）</button>
      <button class="btn-ghost" id="rp-red" ${S.money < 20 ? 'disabled' : ''}>🧧 发个 ¥20 街头红包</button>
    </div>`,
    body => {
      body.querySelector('#rp-wave').onclick = () => {
        mp.sendInteract(p.id, 'wave');
        toast(`👋 已向 ${p.name} 挥手打招呼！`);
        closeSheet();
      };
      body.querySelector('#rp-red').onclick = () => {
        if (S.money < 20) return toast('游戏币不足 20');
        serverPurchase('redpacket', 20,
          () => mp.sendInteract(p.id, 'redpacket', S.money),
          () => { toast(`🧧 已给 ${p.name} 发了一个 20 游戏币街头红包！`); closeSheet(); });
      };
    });
}

function openInviteSheet() {
  openSheet(`
    <div class="sheet-title">🤝 邀请微信好友同屏逛五一</div>
    <div class="speech">当前全城实时在线：<b>${onlineCount} 人</b><br>把这个页面分享给微信好友，大家点开就能在同一个 3D 五一广场里互相看到、打招呼、抢 3D 广告牌和比拼首富榜！</div>
    <div class="btn-col">
      <button class="btn-big" id="btn-copy-invite">📋 复制邀请文案</button>
      <button class="btn-ghost" id="btn-open-poster">🖼️ 生成我的战绩海报发微信群</button>
    </div>`,
    body => {
      body.querySelector('#btn-copy-invite').onclick = () => {
        sfx.click();
        const txt = '我在 3D《长沙人生》五一广场等你，点开就能同屏一起逛街、抢首富榜！';
        if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => toast('📋 已复制邀请文案，快发给微信好友吧！')).catch(() => toast('复制失败，请长按上方文字手动复制'));
        else toast('请长按上方文字手动复制');
      };
      body.querySelector('#btn-open-poster').onclick = openPosterSheet;
    });
}

const SAVE = 'changsha_life_v5';
const $ = (id) => document.getElementById(id);

const FATES = {
  rich: {
    id: 'rich', tier: 'tier-rich', badge: '👑 五一拆迁户', title: '天选五一拆迁户', prob: '全城仅 5% 天选之子',
    emoji: '👑', money: 8888, debt: 0, rent: 0,
    desc: '祖上在五一广场留了三套门面，开局自带 ¥8,888 现金、东岸自有豪宅免房租！全城打工人都在羡慕你。'
  },
  mid: {
    id: 'mid', tier: 'tier-mid', badge: '🎓 岳麓山学霸', title: '岳麓山高材生 · 博主', prob: '全城 15% 潜力股',
    emoji: '🎓', money: 600, debt: 0, rent: 120,
    desc: '刚从岳麓山大学城毕业，无债一身轻！手握 ¥600 启动资金，很快就能在五一商圈站稳脚跟。'
  },
  poor: {
    id: 'poor', tier: 'tier-poor', badge: '💼 负债打工人', title: '坡子街负债打工人', prob: '全城 80% 真实众生相',
    emoji: '💼', money: 120, debt: 2000, rent: 260,
    desc: '兜里只剩 ¥120，还背着 ¥2,000 账单，每周六准时扣 ¥260 房租！跑外卖、摇奶茶、摆摊逆袭，看你多久买房当街长！'
  }
};

const NPC = {
  qiangge: { name: '强哥', role: '五一广场外卖单王', face: '🛵' },
  xiaoman: { name: '小满', role: '太平街茶颜悦色店长', face: '👩‍🍳' },
  azhe: { name: '阿哲', role: '黄兴步行街吉他手', face: '🎸' },
  nainai: { name: '张娭毑', role: '坡子街臭豆腐摊主', face: '👵' },
  coco: { name: 'Coco', role: 'IFS 潮流买手/博主', face: '🕶️' },
  mobai: { name: 'DJ 墨白', role: '解放西夜场调酒师', face: '🎧' }
};

const SHOP = [
  { id: 'latte', name: '幽兰拿铁', emoji: '🧋', price: 17, energy: 25, hunger: 12, mood: 15, desc: '精力+25 饱腹+12 心情+15' },
  { id: 'oolong', name: '声声乌龙', emoji: '🍵', price: 16, energy: 22, hunger: 10, mood: 12, desc: '精力+22 饱腹+10 心情+12' },
  { id: 'baba', name: '糖油粑粑', emoji: '🍡', price: 10, energy: 14, hunger: 25, mood: 8, desc: '精力+14 饱腹+25 心情+8' },
  { id: 'tofu', name: '黑色经典臭豆腐', emoji: '🧆', price: 12, energy: 16, hunger: 28, mood: 10, desc: '精力+16 饱腹+28 心情+10' },
  { id: 'crayfish', name: '超级口味虾', emoji: '🦞', price: 68, energy: 60, hunger: 65, mood: 35, desc: '精力+60 饱腹+65 心情+35' }
];

// 长沙随机全城突发事件（对标 Lagos Life 真实城市梗！）
const CITY_EVENTS = [
  { id: 'rain', text: '🌧️ 长沙突然下暴雨！五一广场外卖运费 ×1.8', boostJob: 'delivery', mult: 1.8 },
  { id: 'tea_new', text: '🧋 茶颜悦色限定新品日！太平街摇奶茶收益 ×1.8', boostJob: 'recipe_tea', mult: 1.8 },
  { id: 'fireworks', text: '🎆 橘子洲烟花狂欢夜！跟拍/旅拍收益 ×1.8，心情+10', boostJob: 'photo', mult: 1.8 },
  { id: 'food_fest', text: '🌶️ 坡子街夜市美食节！炸臭豆腐收益 ×1.8', boostJob: 'fry', mult: 1.8 },
  { id: 'fashion_week', text: '🕶️ IFS 长沙潮人街拍周！买手穿搭收益 ×1.8', boostJob: 'fashion', mult: 1.8 },
  { id: 'night_party', text: '🍸 解放西周末不眠夜！夜场调酒收益 ×1.8', boostJob: 'recipe_bar', mult: 1.8 }
];

const RADIO_FEED = [
  '📻 湘大卷王：五一广场下暴雨了，外卖单价起飞！',
  '📻 五一阿豪：谁能超过我身价，我就把大屏让出来！',
  '📻 茶颜狂魔：太平街今天排长队，求摇奶茶大佬支援！',
  '📻 橘子洲摄手：今晚江景绝美，快来租湘江广告格！',
  '📻 解放西麦霸：刚还清2000负债，今晚解放西走起！'
];

// 3D 世界中的 10 大长沙地标（100% 由真实高德经纬度 gpsToWorld 精确算出）
const mkD = (id, y, rest) => {
  const p = gpsToWorld(REAL_GPS[id].lat, REAL_GPS[id].lng);
  return { id, x: p.x, y, z: p.z, ...rest };
};
const DISTRICTS = [
  mkD('wuyi', 5.4, { name: '五一广场 · 黄兴铜像', icon: '🗽', cost: 0, jobName: '外卖骑手 / 铜像跟拍', jobType: 'delivery', payBase: 12, npc: 'qiangge', desc: '黄兴南路步行街北口' }),
  mkD('taiping', 5.2, { name: '太平老街', icon: '🧋', cost: 180, jobName: '茶颜摇奶茶师', jobType: 'recipe_tea', payBase: 17, npc: 'xiaoman', desc: '五一大道南 · 古风牌坊' }),
  mkD('pozi', 3.6, { name: '坡子街 · 火宫殿', icon: '🍢', cost: 260, jobName: '臭豆腐夜市摊主', jobType: 'fry', payBase: 22, npc: 'nainai', desc: '黄兴铜像西 · 烟火美食街' }),
  mkD('ifs', 15.5, { name: 'IFS 国金中心', icon: '🏙️', cost: 420, jobName: '潮流穿搭买手', jobType: 'fashion', payBase: 28, npc: 'coco', desc: '五一大道南 · 黄兴路东' }),
  mkD('jiefangxi', 6.4, { name: '解放西 · 零食王国', icon: '🍸', cost: 580, jobName: '解放西夜场调酒师', jobType: 'recipe_bar', payBase: 34, npc: 'mobai', desc: '解放西路不夜城' }),
  mkD('juzizhou', 4.4, { name: '橘子洲头', icon: '🎆', cost: 750, jobName: '橘子洲烟花秀主理人', jobType: 'fireworks', payBase: 38, npc: 'azhe', desc: '岛南部偏中 · 草坪广场望江亭' }),
  mkD('chaozong', 4.4, { name: '潮宗街 · 湘雅路', icon: '☕', cost: 900, jobName: '麻石老街手冲咖啡师', jobType: 'coffee', payBase: 42, npc: 'xiaoman', desc: '五一大道北 · 历史街区' }),
  mkD('caie', 4.0, { name: '蔡锷路 · 安家小区', icon: '🏠', cost: 0, isHousing: true, jobName: '买房落户（免周六房租）', jobType: 'house', payBase: 0, npc: 'qiangge', desc: 'IFS 东侧 · 东岸洋房区' }),
  mkD('xihu', 7.4, { name: '西湖路 · 杜甫江阁', icon: '🏮', cost: 1350, jobName: '江景汉服旅拍摄影师', jobType: 'photo', payBase: 56, npc: 'coco', desc: '西湖路西头 · 临湘江江边' }),
  mkD('yuelu', 4.8, { name: '岳麓山 · 爱晚亭', icon: '⛰️', cost: 1600, jobName: '岳麓山金牌文旅导游', jobType: 'guide', payBase: 66, npc: 'qiangge', desc: '湘江西岸 · 岳麓红枫' })
];

// 17 个长沙大小网红打卡景点（按 1:1 真实高德经纬度，集齐 7 枚奖 ¥300，全满 17 枚奖 ¥888！）
const mkSpot = (id, y, rest) => {
  const p = gpsToWorld(REAL_GPS[id].lat, REAL_GPS[id].lng);
  const fx = p.x;
  const fz = id === 'spot_metro' ? p.z - 2.6 : p.z;
  return { id, x: fx, y, z: fz, ...rest };
};
const TOURIST_SPOTS = [
  mkSpot('spot_metro', 3.4, { name: '五一广场地铁口', icon: '🚇', note: '“下一站，五一广场！”长沙最繁忙的 1/2 号线换乘网红出口。' }),
  mkSpot('spot_wenheyou', 6.8, { name: '超级文和友', icon: '🦞', note: '湘江边海信广场内的复古老长沙魔幻楼城，吃口味虾必打卡！' }),
  mkSpot('spot_oilfactory', 4.6, { name: '长沙油脂厂·1936', icon: '🛢️', note: '湘江边爆火的工业风文创园！巨型白色储油罐 + 红砖厂房 + 咖啡市集，免费超好拍！' }),
  mkSpot('spot_baiguoyuan', 4.2, { name: '白果园·苏家巷', icon: '🌿', note: '就在 IFS 东侧的宝藏 Citywalk 老巷，民国红砖房、手绘墙和买手店扎堆！' }),
  mkSpot('spot_fengying', 3.6, { name: '丰盈西里涂鸦巷', icon: '🎨', note: '蔡锷路旁的宝藏文艺老巷，彩虹涂鸦墙与独立咖啡馆扎堆。' }),
  mkSpot('spot_duzheng', 4.0, { name: '都正街·高正街', icon: '🏮', note: '老长沙原汁原味的青石板烟火老街，逛小店吃糖油粑粑超舒服。' }),
  mkSpot('spot_xiwenmiao', 3.4, { name: '西文庙坪老巷', icon: '🧱', note: '南门口西侧复古涂鸦老巷，藏着超多年轻人的独立咖啡和中古店。' }),
  mkSpot('spot_pier', 3.4, { name: '湘江观景栈道', icon: '⛵', note: '橘子洲大桥东头临江栈道，吹着湘江晚风看游船缓缓驶过。' }),
  mkSpot('spot_7up', 3.6, { name: '7UP·五一新干线', icon: '🎡', note: '五一广场南口潮流地下街与美学中心，潮牌买手和涂鸦墙云集！' }),
  mkSpot('spot_yuefang', 4.8, { name: '悦方 ID Mall', icon: '🛍️', note: '黄兴南路步行街中段玻璃穹顶商场，逛街吹空调必经之地。' }),
  mkSpot('spot_cs_wall', 3.2, { name: '“长沙”大字墙', icon: '📸', note: '来长沙必拍的红底白字“长沙”地标打卡墙，朋友圈九宫格 C 位！' }),
  mkSpot('spot_benluobo', 3.2, { name: '笨萝卜排队点', icon: '🍜', note: '每天排几百桌的浏阳菜顶流！酸菜炒粉皮和醋蒸鸡香迷糊了。' }),
  mkSpot('spot_hualong', 3.2, { name: '化龙池清吧巷', icon: '🍸', note: '青石板铺就的清吧老街，比起解放西多了一份微醺浪漫。' }),
  mkSpot('spot_nanmenkou', 2.8, { name: '南门口小吃夜市', icon: '🍢', note: '老长沙人私藏的夜宵天堂！紫苏桃子姜、刮凉粉、炸串吃到爽。' }),
  mkSpot('spot_church', 5.8, { name: '潮宗街教堂·咖啡', icon: '☕', note: '潮宗街教堂旁的麻石老巷与宝藏咖啡馆，长沙 Citywalk 必逛路线！' }),
  mkSpot('spot_sunset', 3.2, { name: '湘江落日长椅', icon: '🌅', note: '傍晚坐在湘江东岸长椅上看岳麓山橘子海落日，长沙最治愈时刻。' })
];

const DEFAULT_BILLBOARDS = [
  { id: 'bb_wuyi', name: '五一广场首富巨幕', tag: '🏆 长沙首富', text: '五一阿豪 · 身价¥1800：五一广场今天全场我请！', gold: true },
  { id: 'bb_ifs', name: 'IFS 转角 3D 首富屏', tag: '🏆 全城霸屏', text: '冲上首富榜第1名，你的名字将霸占全城巨幕！', gold: true },
  { id: 'bb_pozi', name: '橘子洲桥头商业屏', tag: '📣 游戏内包屏', text: '150 游戏币包屏，全服真人实时可见', gold: false },
  { id: 'bb_jiefangxi', name: '解放西霓虹大屏', tag: '🍸 玩家包屏', text: '花 150 游戏币把你的全城宣言挂上 3D 巨幕！', gold: false }
];

const GOALS = [
  { text: '点五一广场气泡找强哥接第一单', focus: 'wuyi' },
  { text: '帮强哥送第一单外卖', focus: 'wuyi' },
  { text: '攒够 ¥180，点 3D 地图上的「太平老街」解锁摇奶茶', need: 180, focus: 'taiping' },
  { text: '赚大钱还债买房，冲击「长沙首富榜」霸占全城巨幕！', focus: 'wuyi' }
];

const def = () => ({
  created: false, gender: 'm', name: '小湘',
  fateId: null, money: 120, debt: 2000, rent: 260,
  energy: 100, hunger: 90, mood: 85, xp: 0, level: 1,
  step: 0, scooter: false, ownsHouse: false, houseLevel: 0,
  unlocked: ['wuyi'],
  stamps: [],
  stampRewarded: false,
  seaPlots: {},
  affinity: { qiangge: 0, xiaoman: 0, azhe: 0, nainai: 0, coco: 0, mobai: 0 },
  billboards: JSON.parse(JSON.stringify(DEFAULT_BILLBOARDS)),
  christmasBalls: [],
  richSlogan: '白手起家逆袭长沙首富！',
  lightingPref: 'auto', // 'auto' | 'day' | 'sunset' | 'twilight'
  richRivals: [
    { name: '五一阿豪（拆迁户）', worth: 1800, slogan: '五一广场今天全场我请！' },
    { name: '太平街茶饮主理人', worth: 950, slogan: '幽兰拿铁自由的感觉真好' },
    { name: '解放西夜店合伙人', worth: 420, slogan: '今晚解放西不见不散' },
    { name: '坡子街臭豆腐王', worth: 150, slogan: '靠炸臭豆腐买下东岸洋房' }
  ],
  wasTopRich: false,
  lastRentWeek: '',
  tutorial: { step: 0, done: false, skipped: false, rewarded: false },
  bizShops: [], bizLastSettle: 0,
  houseDecor: 0, houseRentOut: false, housePriceIdx: 100, housePriceTrend: 0, houseBuyPrice: 0, houseBuyIdx: 0,
  welfareDay: '', welfareScreenDay: '', eventBuffUntil: 0, eventBuffMult: 1, fame: 0, qaDay: '',
  moments: [], unread: 0, lastTick: Date.now()
});

let S;
let world3d = null;
let activeTimer = null;
let currentEvent = CITY_EVENTS[Math.floor(Math.random() * CITY_EVENTS.length)];

const SAVE_BAK = SAVE + '_bak';
let saveRecovered = false;
function sanitizeSave(saved) {
  const out = Object.assign(def(), (saved && typeof saved === 'object') ? saved : {});
  const num = (v, d, lo, hi) => Number.isFinite(+v) ? Math.max(lo, Math.min(hi, +v)) : d;
  out.money = num(out.money, 120, -999999, 99999999);
  out.debt = num(out.debt, 2000, 0, 99999999);
  out.rent = num(out.rent, 260, 0, 99999);
  out.energy = num(out.energy, 100, 0, 100);
  out.hunger = num(out.hunger, 90, 0, 100);
  out.mood = num(out.mood, 85, 0, 100);
  out.xp = num(out.xp, 0, 0, 999999); out.level = num(out.level, 1, 1, 999);
  out.step = num(out.step, 0, 0, 99); out.unread = num(out.unread, 0, 0, 999);
  out.houseLevel = num(out.houseLevel, out.ownsHouse ? 1 : 0, 0, 2);
  out.name = String(out.name || '小湘').slice(0, 6);
  if (!FATES[out.fateId]) { out.fateId = null; out.created = false; }
  out.affinity = Object.assign(def().affinity, out.affinity || {});
  const strArr = (v) => Array.isArray(v) ? [...new Set(v.filter(x => typeof x === 'string'))] : [];
  out.unlocked = strArr(out.unlocked); if (!out.unlocked.includes('wuyi')) out.unlocked.unshift('wuyi');
  out.stamps = strArr(out.stamps); out.shops = strArr(out.shops);
  if (!Array.isArray(out.billboards) || out.billboards.length < 4) out.billboards = JSON.parse(JSON.stringify(DEFAULT_BILLBOARDS));
  if (!out.seaPlots || typeof out.seaPlots !== 'object') out.seaPlots = {};
  if (!Array.isArray(out.richRivals) || !out.richRivals.length) out.richRivals = def().richRivals;
  const tut = (out.tutorial && typeof out.tutorial === 'object') ? out.tutorial : {};
  out.tutorial = { step: num(tut.step, 0, 0, 5), done: !!tut.done, skipped: !!tut.skipped, rewarded: !!tut.rewarded };
  out.bizShops = (Array.isArray(out.bizShops) ? out.bizShops : []).slice(0, 12)
    .filter(sh => sh && typeof sh === 'object')
    .map(sh => ({ type: String(sh.type || 'stall'), loc: String(sh.loc || 'wuyi'), level: num(sh.level, 1, 1, 20), price: String(sh.price || 'normal'), stock: num(sh.stock, 0, 0, 99999) }));
  out.bizLastSettle = num(out.bizLastSettle, 0, 0, 9999999999999);
  out.houseDecor = num(out.houseDecor, 0, 0, 3);
  out.houseRentOut = !!out.houseRentOut;
  out.housePriceIdx = num(out.housePriceIdx, 100, 70, 165);
  out.housePriceTrend = num(out.housePriceTrend, 0, -5, 5);
  out.houseBuyPrice = num(out.houseBuyPrice, 0, 0, 999999); // 0=老存档无成交价，估值回退原基数
  out.houseBuyIdx = num(out.houseBuyIdx, 0, 0, 165);
  out.welfareDay = String(out.welfareDay || ''); out.welfareScreenDay = String(out.welfareScreenDay || '');
  out.eventBuffUntil = num(out.eventBuffUntil, 0, 0, 9999999999999);
  out.eventBuffMult = num(out.eventBuffMult, 1, 1, 3);
  out.fame = num(out.fame, 0, 0, 999999);
  out.qaDay = String(out.qaDay || '');
  out.moments = (Array.isArray(out.moments) ? out.moments : []).slice(0, 30)
    .map(m => ({ text: String(m?.text || '').slice(0, 200), time: String(m?.time || ''),
      img: (typeof m?.img === 'string' && m.img.length < 300 && !m.img.startsWith('data:')) ? m.img : undefined }));
  return out;
}
function loadSave() {
  for (const key of [SAVE, SAVE_BAK]) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (key === SAVE_BAK) saveRecovered = true;
        return sanitizeSave(parsed);
      }
    } catch { /* 主存档损坏时自动落到备份槽 */ }
  }
  return def();
}
S = loadSave();

const save = () => {
  S.lastTick = Date.now(); S._v = 2; S._savedAt = S.lastTick;
  if (Array.isArray(S.moments) && S.moments.length > 30) S.moments = S.moments.slice(0, 30);
  try {
    const prev = localStorage.getItem(SAVE);
    if (prev) localStorage.setItem(SAVE_BAK, prev); // 上一版进备份槽，主档写坏也能回滚
    localStorage.setItem(SAVE, JSON.stringify(S));
  } catch {
    try { // 配额不足：瘦身后重试一次，保住核心进度
      const slim = { ...S, moments: (S.moments || []).slice(0, 8).map(m => ({ text: m.text, time: m.time })) };
      localStorage.setItem(SAVE, JSON.stringify(slim));
    } catch {}
  }
};
let saveTimer = null;
const saveSoon = () => { clearTimeout(saveTimer); saveTimer = setTimeout(save, 450); };
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
window.addEventListener('pagehide', save);
const clearActiveTimer = () => { if (activeTimer) { clearInterval(activeTimer); activeTimer = null; } };

const offline = Math.floor((Date.now() - (S.lastTick || Date.now())) / 30000);
if (offline > 0) S.energy = Math.min(100, S.energy + offline);

function realTimeInfo() {
  const now = new Date();
  const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  let h = now.getHours(), m = now.getMinutes(), dow = now.getDay();
  try {
    const parts = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', hour: 'numeric', minute: 'numeric', hour12: false, weekday: 'short' }).formatToParts(now);
    const get = (t) => parts.find(p => p.type === t)?.value;
    h = Number(get('hour')) % 24; m = Number(get('minute'));
    dow = Math.max(0, days.indexOf(get('weekday')));
  } catch {}
  const isNightBonus = h >= 18 || h < 3;
  const isSaturday = dow === 6;
  const weekKey = `${now.getFullYear()}-W${Math.floor((now - new Date(now.getFullYear(), 0, 1)) / 604800000)}`;
  return { str: `${days[dow]} ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`, isNightBonus, isSaturday, weekKey };
}

function checkSaturdayRent() {
  if (!S.created || S.rent <= 0 || S.ownsHouse) return;
  const rt = realTimeInfo();
  if (rt.isSaturday && S.lastRentWeek !== rt.weekKey) {
    S.lastRentWeek = rt.weekKey;
    if (S.money >= S.rent) { S.money -= S.rent; toast(`🏠 周六扣房租 -¥${S.rent}`); }
    else { S.debt += S.rent; toast(`⚠️ 周六交不起 ¥${S.rent} 房租，已计入负债！`); }
    save();
  }
}

function show(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === screenId));
  const inGame = screenId === 'screen-game';
  if ($('map-fab-row')) $('map-fab-row').classList.toggle('hidden', !inGame);
  if ($('swipe-hint')) $('swipe-hint').classList.toggle('hidden', !inGame);
  if ($('pins-overlay')) $('pins-overlay').classList.toggle('hidden', !inGame);
}
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  $('toasts').appendChild(t);
  setTimeout(() => t.remove(), 2900);
}
function bump(sel) { const el = document.querySelector(sel); if (!el) return; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
function coinFly(n) {
  const phone = $('phone').getBoundingClientRect(), target = $('ui-money').getBoundingClientRect();
  for (let i = 0; i < Math.min(8, 3 + Math.floor(n / 10)); i++) {
    const c = document.createElement('div'); c.className = 'coin'; c.textContent = '🪙';
    c.style.left = (phone.width / 2 - 10 + (Math.random() - .5) * 110) + 'px';
    c.style.top = (phone.height / 2 + (Math.random() - .5) * 70) + 'px';
    $('fx').appendChild(c);
    setTimeout(() => { c.style.left = (target.left - phone.left) + 'px'; c.style.top = (target.top - phone.top) + 'px'; c.style.opacity = '.3'; }, 40 + i * 55);
    setTimeout(() => c.remove(), 900 + i * 55);
  }
  setTimeout(() => bump('.stat.money'), 680);
}
function addMoney(n) { S.money += n; coinFly(n); if (n > 0) sfx.coin(); refresh(); }
function addXP(n) { S.xp += n; while (S.xp >= S.level * 100) { S.xp -= S.level * 100; S.level++; toast(`⭐ 升级啦！Lv${S.level}`); } }
function post(text, img) { S.moments.unshift({ text, img, time: realTimeInfo().str }); S.unread++; }
function applyPayBonus(pay, jobType) {
  let mult = 1;
  if (realTimeInfo().isNightBonus) mult *= 1.3;
  if (S.mood >= 80) mult *= 1.15;
  if (currentEvent && currentEvent.boostJob === jobType) mult *= currentEvent.mult;
  mult *= bizBuffMult();
  return Math.round(pay * mult);
}

function drainNeeds(energyCost) {
  S.energy = Math.max(0, S.energy - energyCost);
  S.hunger = Math.max(0, (S.hunger ?? 90) - 6);
  S.mood = Math.max(0, (S.mood ?? 85) - 4);
}

function spawnDanmaku(text, isMine = false) {
  if (!isMine && (isBusyUi() || (typeof tutActive !== 'undefined' && tutActive))) return; // 引导/小游戏/结算期间不飘弹幕抢注意力
  const layer = $('radio-danmaku');
  if (!layer) return;
  const el = document.createElement('div');
  el.className = `danmaku-item ${isMine ? 'mine' : ''}`;
  el.style.top = (6 + Math.floor(Math.random() * 3) * 28) + 'px';
  el.textContent = text;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 11500);
}

// ===== 初始化 3D 低多边形明亮长沙世界 =====
let bootPct = 6, bootDone = false, qualityToastShown = false;
function bootProgress(pct, label) {
  if (bootDone) return;
  bootPct = Math.max(bootPct, Math.min(100, pct));
  const fill = $('boot-fill'), stage = $('boot-stage');
  if (fill) fill.style.width = bootPct + '%';
  if (stage && label) stage.textContent = label;
  if (bootPct >= 100) {
    bootDone = true;
    setTimeout(() => {
      const ov = $('boot-overlay');
      if (ov) { ov.classList.add('done'); setTimeout(() => ov.remove(), 750); }
      if (saveRecovered) toast('🛟 主存档异常，已从备份恢复你的长沙人生');
    }, 380);
  }
}
setTimeout(() => bootProgress(100, '长沙城已就位'), 8000); // 兜底：任何环节卡住都不挡玩家进城

function ensure3DWorld() {
  if (world3d) { world3d.resize(); return; }
  try {
  world3d = new ChangshaLowPolyWorld($('three-stage'), {
    onProgress: bootProgress,
    onQuality: (tier) => {
      if (tier > 0 && !qualityToastShown) { qualityToastShown = true; toast('📱 已为你的手机开启流畅模式，画面细节保留'); }
    },
    onContextLost: () => toast('⚠️ 3D 画面中断，正在恢复…'),
    onObjectClick: (meta) => {
      if (meta.type === 'billboard') {
        const bb = S.billboards.find(b => b.id === meta.id);
        if (bb) openBillboardSheet(bb);
      } else if (meta.type === 'changya') {
        openChangyaSheet();
      } else if (meta.type === 'christmas-tree') {
        openChristmasSheet();
      } else if (meta.type === 'christmas-ball') {
        const ball = (S.christmasBalls || [])[meta.instanceId];
        openChristmasSheet(ball?.id);
      } else if (meta.type === 'seaplot') {
        openSeaPlotSheet(meta.id);
      }
    }
  });
  window.__world = world3d;
  applyLiveWeather();
  world3d.updateBillboards(S.billboards);
  world3d.updateChristmasBalls(S.christmasBalls || []);
  world3d.updateSeaPlots(S.seaPlots);
  world3d.setPlayerHouseVisible(S.ownsHouse);
  buildPinsOverlay();
  } catch (e) {
    bootProgress(100, '长沙城已就位');
    toast('⚠️ 3D 城市加载失败，请刷新页面重试');
  }
}

// 气泡标记防挡：点气泡时若该位置实际命中广告牌/气艇，优先开广告面板不串任务
function pinGuardBillboard(e, btn) {
  // 主线/高亮气泡整块优先（点文字标签就是点它）；普通气泡盖住广告牌时仍让广告牌
  if (btn && (btn.classList.contains('tut-highlight') || btn.classList.contains('main'))) return false;
  if (!world3d?.pickClickMeta) return false;
  const meta = world3d.pickClickMeta(e.clientX, e.clientY);
  if (meta?.type === 'christmas-tree') { openChristmasSheet(); return true; }
  if (meta?.type === 'christmas-ball') { openChristmasSheet((S.christmasBalls || [])[meta.instanceId]?.id); return true; }
  if (meta?.type !== 'billboard') return false;
  const bb = S.billboards.find(b => b.id === meta.id);
  if (bb) { openBillboardSheet(bb); return true; }
  return false;
}
// “飞过去”保底：镜头居中+适当缩小，目标气泡进可点安全区；仍进不来就直接打开对应面板
function pinInSafeArea(pinId) {
  const el = document.querySelector(`.pin3d[data-pin-id="${pinId}"]`);
  const phone = $('phone')?.getBoundingClientRect();
  if (!el || !phone) return false;
  const r = el.getBoundingClientRect();
  if (!r.width || el.style.visibility === 'hidden') return false;
  const topSafe = phone.top + Math.min(220, phone.height * 0.30);
  const botSafe = phone.bottom - Math.min(220, phone.height * 0.30);
  return r.left >= phone.left + 8 && r.right <= phone.right - 8 && r.top >= topSafe && r.bottom <= botSafe;
}
function flyToPin(pinId, x, z, openFallback) {
  if (!world3d) { if (openFallback) openFallback(); return; }
  world3d.focusPoint(x, z);
  world3d.desiredZoom = Math.max(world3d.desiredZoom || 0.96, 0.86); // 先缩小视野保证目标入画
  setTimeout(() => {
    if (pinInSafeArea(pinId)) return;
    world3d.focusPoint(x, z);
    world3d.desiredZoom = 1.12; // 再缩小居中
    setTimeout(() => {
      if (!pinInSafeArea(pinId) && openFallback && !isBusyUi()) openFallback();
    }, 650);
  }, 700);
}
function buildPinsOverlay() {
  if (!world3d) return;
  const wrap = $('pins-overlay');
  // 只清街区/打卡/小游戏/NPC气泡；圣诞留言标签与真人玩家标签同在overlay，必须保留
  wrap.querySelectorAll('.pin3d:not(.remote-player)').forEach(el => el.remove());
  const anchors = [];

  DISTRICTS.forEach(d => {
    const open = d.isHousing || S.unlocked.includes(d.id);
    const isMain = (d.id === 'wuyi' && S.step <= 1);
    const btn = document.createElement('button');
    btn.className = `pin3d pin-district ${open ? '' : 'locked'} ${isMain ? 'main' : ''}`;
    btn.dataset.pinId = d.id;
    const label = d.isHousing
      ? (S.ownsHouse ? `🏠 ${S.name}的家` : '🏠 买房 ¥600')
      : (open ? d.name.split(' · ')[0] : `🔒 ${d.name.split(' · ')[0]} ¥${d.cost}`);
    btn.innerHTML = `<div class="pin3d-dot">${open ? d.icon : '🔒'}</div><div class="pin3d-label">${label}</div>`;
    btn.onclick = (e) => {
      e.stopPropagation();
      if (world3d && world3d.wasDragging) return;
      if (pinGuardBillboard(e, btn)) return;
      $('swipe-hint').style.opacity = '0';
      world3d.movePlayerTo(d.x, d.z + 2.5);
      mp.sendMove(d.x, d.z + 2.5);
      if (d.isHousing) return openHouseSheet();
      if (!open) return tryUnlockDistrict(d);
      if (d.id === 'wuyi') return openWuyiHub();
      launchDistrictJob(d);
    };
    wrap.appendChild(btn);
    let ax = d.x, ay = d.y, az = d.z;
    if (d.id === 'ifs') { ax = 8.85; ay = 17; az = 5.7; }              // 对齐IFS双塔模型中心，非GPS点
    if (d.id === 'yuelu') { ax = -76; ay = 4.6; az = 39; }             // 爱晚亭视觉落位（GPS在地图外）
    if (d.isHousing) {                                                  // 对齐实际建起的房子/大平层
      const lv = S.houseLevel || (S.ownsHouse ? 1 : 0);
      if (lv >= 2) { ax = d.x + 5.5; ay = 13.8; az = d.z + 20; }
      else if (lv >= 1) { ax = d.x; ay = 4.8; az = d.z + 20; }
    }
    anchors.push({ id: d.id, x: ax, y: ay, z: az, el: btn });
  });

  // 长雅中学（地图最北边，2026-12-18新增）：标记贴校门上方
  {
    const btn = document.createElement('button');
    btn.className = 'pin3d pin-district';
    btn.dataset.pinId = 'changya';
    btn.innerHTML = `<div class="pin3d-dot">🏫</div><div class="pin3d-label">长雅中学</div>`;
    btn.onclick = (e) => {
      e.stopPropagation();
      if (world3d && world3d.wasDragging) return;
      if (pinGuardBillboard(e, btn)) return;
      world3d.movePlayerTo(8, -50.5);
      mp.sendMove(8, -50.5);
      openChangyaSheet();
    };
    wrap.appendChild(btn);
    anchors.push({ id: 'changya', x: 8, y: 3.6, z: -52.1, el: btn });
  }

  // 追加 7 大游客打卡景点 3D 气泡（粉色未打卡 / 金色已盖章）
  TOURIST_SPOTS.forEach(sp => {
    const stamped = S.stamps.includes(sp.id);
    const btn = document.createElement('button');
    btn.className = `pin3d pin-tourist ${stamped ? 'stamped' : ''}`;
    btn.dataset.pinId = sp.id;
    btn.innerHTML = `<div class="pin3d-dot">${stamped ? '✅' : sp.icon}</div><div class="pin3d-label">${stamped ? '已打卡·' : '📸 '}${sp.name}</div>`;
    btn.onclick = (e) => {
      e.stopPropagation();
      if (world3d && world3d.wasDragging) return;
      if (pinGuardBillboard(e, btn)) return;
      $('swipe-hint').style.opacity = '0';
      world3d.movePlayerTo(sp.x, sp.z + 2.2);
      mp.sendMove(sp.x, sp.z + 2.2);
      openTouristSpotSheet(sp);
    };
    wrap.appendChild(btn);
    anchors.push({ id: sp.id, x: sp.x, y: sp.y, z: sp.z, el: btn });
  });

  // 🎭 场景小游戏点：对诗 / 摇骰子 / 画画（点气泡直接开玩）
  SCENE_GAMES.forEach(sg => {
    const d = DISTRICTS.find(x => x.id === sg.district);
    if (!d || !S.unlocked.includes(d.id)) return; // 未解锁街区的专属小游戏不露气泡，避免与主线抢注意力
    const btn = document.createElement('button');
    btn.className = 'pin3d scene-game';
    btn.dataset.pinId = 'scene_' + sg.id;
    btn.innerHTML = `<div class="pin3d-dot">${sg.icon}</div><div class="pin3d-label">🎮 ${sg.name.split(' · ')[1] || sg.name}</div>`;
    btn.onclick = (e) => {
      e.stopPropagation();
      if (world3d && world3d.wasDragging) return;
      if (pinGuardBillboard(e, btn)) return;
      $('swipe-hint').style.opacity = '0';
      world3d.movePlayerTo(d.x, d.z + 2.5);
      mp.sendMove(d.x, d.z + 2.5);
      sg.start();
    };
    wrap.appendChild(btn);
    anchors.push({ id: 'scene_' + sg.id, x: d.x + 3.2, y: d.y + 1.6, z: d.z, el: btn });
  });

  // 💬 问答 NPC：老长沙本地人
  const wuyiD = DISTRICTS.find(x => x.id === 'wuyi');
  if (wuyiD) {
    const btn = document.createElement('button');
    btn.className = 'pin3d npc-qa';
    btn.dataset.pinId = 'npc_laocsha';
    btn.innerHTML = `<div class="pin3d-dot">🧓</div><div class="pin3d-label">💬 问老长沙</div>`;
    btn.onclick = (e) => {
      e.stopPropagation();
      if (world3d && world3d.wasDragging) return;
      if (pinGuardBillboard(e, btn)) return;
      $('swipe-hint').style.opacity = '0';
      world3d.movePlayerTo(wuyiD.x - 3, wuyiD.z + 2.5);
      mp.sendMove(wuyiD.x - 3, wuyiD.z + 2.5);
      openNpcQaSheet();
    };
    wrap.appendChild(btn);
    anchors.push({ id: 'npc_laocsha', x: wuyiD.x - 3.4, y: wuyiD.y + 0.6, z: wuyiD.z + 1.5, el: btn });
  }

  world3d.setPinAnchors(anchors);
  world3d.updateDistrictVisuals(S.unlocked);
}

// 🏫 长雅中学（地图最北边）：介绍 + 每日问答打卡
function openChangyaSheet() {
  const today = new Date().toDateString();
  const done = S.changyaStamp === today;
  openSheet(`
    <div class="sheet-title">🏫 长雅中学</div>
    <div class="speech">长沙市长雅中学，2013年由百年雅礼与开福区合作创办的公办初级中学，真实校园在开福区北辰三角洲、浏阳河与湘江交汇处。游戏里把它安放在地图最北边：红褐砖教学楼、弧形连廊、校门黑底金字竖牌，都是照真实校园外形程序化重绘的。校训「公勤诚朴」，为学生终身发展奠基。</div>
    ${done ? `<div class="btn-col">
      <button class="btn-big" disabled>✅ 今日已打卡，明天再来</button>
      <button class="btn-ghost" id="cy-close">逛逛校园</button>
    </div>` : `
    <div class="speech" style="margin-top:10px">📝 <b>打卡问答：最厉害的数学老师是谁？</b><br>答对打卡成功，心情+10（每日一次）。</div>
    <input id="cy-answer" class="name-input" maxlength="12" placeholder="输入老师的名字" style="margin:12px 0" />
    <div class="btn-col">
      <button class="btn-big" id="cy-stamp">✏️ 提交答案打卡</button>
      <button class="btn-ghost" id="cy-close">逛逛校园</button>
    </div>`}`, body => {
    const b = body.querySelector('#cy-stamp');
    const input = body.querySelector('#cy-answer');
    const submit = () => {
      const ans = (input?.value || '').replace(/[\s　]/g, '');
      if (ans === '向老师' || ans === '向丽桦' || ans === '向丽桦老师') {
        S.changyaStamp = today;
        S.mood = Math.min(100, (S.mood ?? 85) + 10);
        save(); refresh(); openChangyaSheet();
        toast('🎉 答对啦！向老师最厉害！长雅中学打卡成功，心情+10');
      } else {
        toast('🤔 不对哦，再想想——最厉害的数学老师是谁？');
        if (input) { input.focus(); input.select(); }
      }
    };
    if (b && !done) b.onclick = submit;
    if (input) input.onkeydown = e => { if (e.key === 'Enter') submit(); };
    body.querySelector('#cy-close').onclick = closeSheet;
  });
}

// 📸 长沙游客打卡明信片 & 集章护照（集齐 7 枚奖 ¥300！）
function openTouristSpotSheet(sp) {
  const stamped = S.stamps.includes(sp.id);
  openSheet(`
    <div class="sheet-title">${sp.icon} ${sp.name} · 网红打卡点</div>
    <div class="speech">${sp.note}<br><br>📖 <b>五一商圈 Citywalk 集章进度：${S.stamps.length} / ${TOURIST_SPOTS.length} 枚</b><br>${S.allStampRewarded ? `🌟 已集齐全部 ${TOURIST_SPOTS.length} 枚印章！获封【星城活地图】` : (S.stampRewarded ? `🎯 已领 7 枚奖 ¥300！集齐全部 ${TOURIST_SPOTS.length} 枚再领 ¥888 终极大奖！` : `集齐 7 枚奖 ¥300，集齐全部 ${TOURIST_SPOTS.length} 枚奖 ¥888！`)}</div>
    <div class="btn-col">
      ${stamped
        ? `<button class="btn-big" id="sp-revisit">😌 吹风赏景（免费恢复 15 心情）</button>`
        : `<button class="btn-big" id="sp-stamp">📸 打卡盖章（+¥15 · 心情+20 · 发朋友圈）</button>`}
      <button class="btn-ghost" id="sp-passport">📖 查看全部 ${TOURIST_SPOTS.length} 个景点集章护照</button>
    </div>`,
    body => {
      const btnStamp = body.querySelector('#sp-stamp');
      if (btnStamp) btnStamp.onclick = () => {
        sfx.stamp();
        S.stamps.push(sp.id);
        S.mood = Math.min(100, (S.mood ?? 85) + 20);
        addXP(25);
        post(`打卡长沙必去景点【${sp.name}】！${sp.note} ${sp.icon}`, './assets/iso_huangxing.jpg');
        let reward = 15;
        if (S.stamps.length >= 7 && !S.stampRewarded) {
          S.stampRewarded = true;
          reward += 300;
          toast('🎉 集齐 7 枚长沙景点印章！获封【长沙文旅推荐官】+¥300！');
          post('成功集齐 7 枚长沙景点印章，领取 ¥300 文旅推荐官大奖！🏆', './assets/iso_ifs.jpg');
        } else if (S.stamps.length >= TOURIST_SPOTS.length && !S.allStampRewarded) {
          S.allStampRewarded = true;
          reward += 888;
          toast(`🏆 集齐全部 ${TOURIST_SPOTS.length} 枚五一商圈印章！获封【星城活地图】+¥888！`);
          post(`逛遍潮宗街、油脂厂到南门口全部 ${TOURIST_SPOTS.length} 个长沙免费 Citywalk 打卡点，拿下 ¥888【星城活地图】终极大奖！🏆`, './assets/iso_ifs.jpg');
        } else {
          toast(`📸 盖章成功（${S.stamps.length}/${TOURIST_SPOTS.length}）！+¥15，心情 +20`);
        }
        closeSheet();
        addMoney(reward);
        if (reward > 15) syncMpProfile(); // 集章大奖入账后立刻同步，防随后广播/包屏被旧余额吞
        tutEvent('stamp');
        maybeTriggerEncounter();
      };
      const btnRev = body.querySelector('#sp-revisit');
      if (btnRev) btnRev.onclick = () => {
        S.mood = Math.min(100, (S.mood ?? 85) + 15);
        toast(`😌 在${sp.name}逛了一圈，心情 +15`);
        closeSheet(); refresh(); tutEvent('stamp');
      };
      body.querySelector('#sp-passport').onclick = openPassportSheet;
    });
}

function openPassportSheet() {
  openSheet(`
    <div class="sheet-title">📖 五一商圈 Citywalk 集章护照（${S.stamps.length}/${TOURIST_SPOTS.length}）</div>
    <div class="speech">沿着真实五一广场周边逛遍这 ${TOURIST_SPOTS.length} 处免费老街、工业遗址与夜市，集齐 7 枚奖 <b>¥300</b>，全集齐奖 <b>¥888</b>！</div>
    ${TOURIST_SPOTS.map(sp => {
      const ok = S.stamps.includes(sp.id);
      return `<div class="item-row"><div class="item-emoji">${ok ? '✅' : sp.icon}</div><div class="item-info"><div class="item-name">${sp.name}</div><div class="item-desc">${ok ? '已盖章打卡' : sp.note.slice(0, 22) + '...'}</div></div><button class="item-btn" data-sp="${sp.id}">飞过去</button></div>`;
    }).join('')}`,
    body => body.querySelectorAll('.item-btn').forEach(b => b.onclick = () => {
      const sp = TOURIST_SPOTS.find(x => x.id === b.dataset.sp);
      closeSheet();
      if (sp) flyToPin(sp.id, sp.x, sp.z, () => openTouristSpotSheet(sp));
    }));
}

// ===== 刷新界面 =====
function calcNetWorth() {
  const districtAsset = S.unlocked.reduce((sum, id) => {
    const d = DISTRICTS.find(x => x.id === id);
    return sum + (d ? d.cost : 0);
  }, 0);
  const lv = S.houseLevel || (S.ownsHouse ? 1 : 0);
  const houseAsset = houseValuation();
  const shopAsset = (S.shops || []).reduce((sum, sid) => sum + (PLAYER_SHOPS.find(x => x.id === sid)?.cost || 0), 0);
  const seaAsset = Object.keys(S.seaPlots || {}).length * 88;
  const scooterAsset = S.scooter ? 300 : 0;
  return S.money + districtAsset + houseAsset + shopAsset + bizAssetValue() + seaAsset + scooterAsset - S.debt;
}

function getRichBoard() {
  if (Array.isArray(serverRichBoard) && serverRichBoard.length) {
    return serverRichBoard.map(c => ({
      name: c.id === mp.yourId ? `${c.name}（你）` : c.name,
      rawName: c.name,
      worth: Math.round(c.netWorth || 0),
      slogan: c.badge || '五一广场活跃市民',
      isMe: c.id === mp.yourId
    }));
  }
  const myWorth = calcNetWorth();
  return [
    ...S.richRivals,
    { name: `${S.name}（你）`, rawName: S.name, worth: myWorth, slogan: S.richSlogan || '白手起家逆袭长沙首富！', isMe: true }
  ].sort((a, b) => b.worth - a.worth);
}

function syncTopRichBillboards() {
  const top = getRichBoard()[0];
  if (!top) return;
  const displayName = top.isMe ? top.rawName : top.name.split('（')[0];
  S.billboards[0].tag = '🏆 实时长沙首富';
  S.billboards[0].text = `${displayName} · 身价¥${top.worth}：${top.slogan}`;
  S.billboards[1].tag = '🏆 IFS 首富巨幕';
  S.billboards[1].text = `榜一 ${displayName}（¥${top.worth}）霸屏全城！`;
  if (top.isMe && !S.wasTopRich) {
    S.wasTopRich = true;
    toast('🏆 恭喜登顶【长沙首富】！你的名字已自动霸占全城 3D 巨幕！');
    post(`正式登顶【实时长沙首富】（身价 ¥${top.worth}）！全城 3D 巨幅广告屏已经刷满我的名字 🏆`, './assets/iso_ifs.jpg');
  }
}

// ===== 真实时段 + 长沙真实天气（Open-Meteo 免费接口，无需密钥；失败按时段兜底不报错）=====
let liveWeather = { kind: 'clear', label: '', temp: null };
function beijingNow() {
  try {
    const parts = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', hour: 'numeric', minute: 'numeric', hour12: false, month: 'numeric', day: 'numeric' }).formatToParts(new Date());
    const get = (t) => Number(parts.find(p => p.type === t)?.value || 0);
    return { h: get('hour') % 24, m: get('minute'), month: get('month'), day: get('day') };
  } catch {
    const n = new Date();
    return { h: n.getHours(), m: n.getMinutes(), month: n.getMonth() + 1, day: n.getDate() };
  }
}
// 长沙（北纬28.2°、东经112.98°）日出日落近似：太阳赤纬 + 时角，太阳正午约北京时间12:28
function changshaSunTimes(month, day) {
  const doy = Math.floor((Date.UTC(2024, month - 1, day) - Date.UTC(2024, 0, 0)) / 86400000);
  const decl = -23.44 * Math.cos((360 / 365) * (doy + 10) * Math.PI / 180) * Math.PI / 180;
  const lat = 28.2 * Math.PI / 180;
  const cosH = Math.max(-1, Math.min(1, -Math.tan(lat) * Math.tan(decl)));
  const halfDay = Math.acos(cosH) * 180 / Math.PI / 15; // 小时
  const noon = 12.47;
  return { sunrise: noon - halfDay, sunset: noon + halfDay };
}
function resolveLightingMode() {
  const q = new URLSearchParams(location.search).get('light');
  if (q === 'dawn' || q === 'day' || q === 'sunset' || q === 'twilight') return q;
  if (S.lightingPref && S.lightingPref !== 'auto') return S.lightingPref;
  const bj = beijingNow();
  const t = bj.h + bj.m / 60;
  const { sunrise, sunset } = changshaSunTimes(bj.month, bj.day);
  if (t >= sunrise - 0.35 && t < sunrise + 1.25) return 'dawn';
  if (t >= sunset - 1.15 && t < sunset + 0.85) return 'sunset';
  if (t >= sunset + 0.85 || t < sunrise - 0.35) return 'twilight';
  return 'day';
}
function weatherKindFromCode(code, cloudCover) {
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { kind: 'snow', label: '❄️ 长沙飘雪' };
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code)) return { kind: 'rain', label: '🌧️ 长沙有雨' };
  if ([45, 48].includes(code)) return { kind: 'fog', label: '🌫️ 湘江起雾' };
  if (code === 3 || (cloudCover ?? 0) >= 65) return { kind: 'cloud', label: '☁️ 长沙多云' };
  if (code === 1 || code === 2 || (cloudCover ?? 0) >= 30) return { kind: 'cloud', label: '⛅ 长沙晴间多云' };
  return { kind: 'clear', label: '☀️ 长沙晴空' };
}
function applyLiveWeather() {
  const el = $('ui-weather');
  if (el) el.textContent = liveWeather.label ? `${liveWeather.label}${liveWeather.temp != null ? ' ' + Math.round(liveWeather.temp) + '℃' : ''}` : '';
  if (world3d) world3d.setWeather(liveWeather.kind);
}
function fetchChangshaWeather() {
  const qw = new URLSearchParams(location.search).get('weather');
  if (['clear', 'cloud', 'fog', 'rain', 'snow'].includes(qw)) {
    liveWeather = { kind: qw, label: { clear: '☀️ 长沙晴空', cloud: '☁️ 长沙多云', fog: '🌫️ 湘江起雾', rain: '🌧️ 长沙有雨', snow: '❄️ 长沙飘雪' }[qw], temp: null };
    applyLiveWeather();
    return;
  }
  fetch('https://api.open-meteo.com/v1/forecast?latitude=28.1956&longitude=112.9765&current=weather_code,cloud_cover,precipitation,temperature_2m&timezone=Asia%2FShanghai')
    .then(r => r.ok ? r.json() : null)
    .then(d => {
      const cur = d && d.current;
      if (!cur) return; // 获取失败：保持按时段光影兜底，不报错不打扰
      const w = weatherKindFromCode(cur.weather_code, cur.cloud_cover);
      liveWeather = { kind: w.kind, label: w.label, temp: cur.temperature_2m };
      applyLiveWeather();
    })
    .catch(() => {});
}

function updateLightingLabel() {
  const map = { auto: '🕐 时段:自动', dawn: '🌅 清晨', day: '☀️ 白天', sunset: '🌇 晚霞', twilight: '✨ 蓝调亮灯' };
  const btn = $('btn-lighting');
  if (btn) btn.textContent = map[S.lightingPref || 'auto'];
}

function nextRentText() {
  if (!S.rent || S.ownsHouse) return '🏠 免租';
  const now = new Date(); const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let add = (6 - d.getDay() + 7) % 7; if (add === 0) add = 7;
  d.setDate(d.getDate() + add);
  return `周六 ${d.getMonth() + 1}月${d.getDate()}日扣租 ¥${S.rent}`;
}
function milestonesHtml() {
  const houseLv = S.houseLevel || (S.ownsHouse ? 1 : 0);
  const shopCount = (S.bizShops || []).length + (S.shops || []).length;
  const row = (icon, name, desc, pct) => `<div class="item-row"><div class="item-emoji">${icon}</div><div class="item-info"><div class="item-name">${name}</div><div class="item-desc">${desc}</div><div class="ms-bar"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></div></div></div>`;
  return `<div class="sheet-title" style="font-size:15px;margin-top:12px">🎯 冲首富里程碑</div>` +
    row('🧾', S.debt > 0 ? `还清负债 ¥${S.debt}` : '负债已还清', S.debt > 0 ? `现金 ¥${S.money}，每次可还 ¥${Math.min(100, S.debt)}` : '无债一身轻', S.debt > 0 ? Math.min(100, S.money / S.debt * 100) : 100) +
    row('🏠', houseLv ? '已买房免租' : '买房 ¥600 起', houseLv ? `每周省房租 ¥${FATES[S.fateId || 'poor']?.rent || 260}` : `还差 ¥${Math.max(0, 600 - S.money)} · 买后每周省 ¥${S.rent || 260} · 下次交租：${nextRentText()}`, houseLv ? 100 : S.money / 600 * 100) +
    row('🏪', shopCount ? `已开店 ${shopCount} 家` : '开店 ¥200 起', shopCount ? '挂机自动赚钱中' : `摆摊 ¥200 起，还差 ¥${Math.max(0, 200 - S.money)}`, shopCount ? 100 : S.money / 200 * 100);
}
function refresh() {
  syncTopRichBillboards();
  const rt = realTimeInfo();
  const f = FATES[S.fateId || 'poor'];
  const worth = calcNetWorth();
  $('ui-money').textContent = S.money;
  $('ui-energy').textContent = S.energy;
  if ($('ui-hunger')) $('ui-hunger').textContent = S.hunger ?? 90;
  if ($('ui-mood')) $('ui-mood').textContent = S.mood ?? 85;
  $('ui-debt').textContent = S.debt > 0 ? `债${S.debt}` : '无债';
  $('btn-debt').classList.toggle('clear', S.debt === 0);
  $('ui-fate-badge').textContent = f.badge;
  $('ui-networth').textContent = `身价 ¥${worth}`;
  $('ui-clock').textContent = rt.isNightBonus ? `${rt.str} 🔥×1.3` : rt.str;
  if ($('event-text') && currentEvent) $('event-text').textContent = `${currentEvent.text}（仅对应职业，约75秒轮换）`;
  const hLv = S.houseLevel || (S.ownsHouse ? 1 : 0);
  $('rent-countdown').textContent = (S.rent > 0 && hLv === 0) ? nextRentText() : (hLv >= 2 ? '🏢 大平层自动收租中' : '🏠 洋房免租');
  $('pill-home-txt').textContent = hLv >= 2 ? '大平层' : (hLv === 1 ? '已安家' : '买房');
  updateLightingLabel();

  const g = GOALS[Math.min(S.step, GOALS.length - 1)];
  if (g.need) {
    $('goal-progress').classList.remove('hidden');
    $('goal-progress-fill').style.width = Math.min(100, S.money / g.need * 100) + '%';
    $('goal-text').textContent = S.money >= g.need
      ? `钱够了！点太平老街解锁摇奶茶（¥${g.need}）`
      : `攒 ¥${g.need} 解锁太平街（还差 ¥${g.need - S.money}）· 点这里看赚钱入口`;
  } else if (S.step >= 3) {
    $('goal-progress').classList.add('hidden');
    const houseLv2 = S.houseLevel || (S.ownsHouse ? 1 : 0);
    $('goal-text').textContent = `冲首富：${S.debt > 0 ? `还债 ¥${S.debt}` : '已无债'} · ${houseLv2 ? '已买房' : `买房还差 ¥${Math.max(0, 600 - S.money)}`} · 开店 ¥200 起`;
  } else {
    $('goal-progress').classList.add('hidden');
    $('goal-text').textContent = g.text;
  }

  const stepsEl = $('goal-steps');
  if (stepsEl) {
    const labels = ['接单', '送外卖', '解锁太平街', '冲首富'];
    stepsEl.innerHTML = labels.map((lb, i) =>
      `<span class="gstep ${i < S.step ? 'done' : i === Math.min(S.step, 3) ? 'now' : ''}">${i < S.step ? '✓' : i + 1} ${lb}</span>`).join('<i class="gstep-line"></i>');
  }

  $('moments-dot').classList.toggle('hidden', S.unread === 0);
  if (world3d) {
    world3d.setLightingMode(resolveLightingMode());
    world3d.updateBillboards(S.billboards);
    world3d.updateSeaPlots(S.seaPlots);
    world3d.setPlayerHouseVisible(S.houseLevel || (S.ownsHouse ? 1 : 0));
    buildPinsOverlay();
  }
  saveSoon();
}

function nextStep() { S.step++; $('goalbar').classList.remove('flash'); void $('goalbar').offsetWidth; $('goalbar').classList.add('flash'); refresh(); }

// ===== 弹窗与核心特色系统 =====
function openSheet(html, bind) {
  $('sheet-body').innerHTML = `<button class="sheet-close" id="sheet-close" aria-label="关闭面板">✕</button>` + html;
  $('sheet-mask').classList.remove('hidden');
  const cb = $('sheet-close'); if (cb) cb.onclick = closeSheet;
  if (bind) bind($('sheet-body'));
}
function closeSheet() { window.__christmasSheetOpen = false; $('sheet-mask').classList.add('hidden'); tutSheetClosed(); }
$('sheet-mask').addEventListener('click', e => { if (e.target.id === 'sheet-mask') closeSheet(); });

function dialog(npcId, line, buttons) {
  const n = NPC[npcId] || NPC.qiangge;
  openSheet(`
    <div class="npc-head"><div class="npc-avatar">${n.face}</div>
      <div><div class="npc-name">${n.name}</div><div class="npc-role">${n.role} · 好感 ${S.affinity[npcId] || 0}</div></div></div>
    <div class="speech">${line}</div>
    <div class="btn-col">${buttons.map((b, i) => `<button class="${i === 0 ? 'btn-big' : 'btn-ghost'}" data-i="${i}">${b.text}</button>`).join('')}</div>`,
    body => body.querySelectorAll('button[data-i]').forEach(btn => {
      btn.onclick = () => { const b = buttons[+btn.dataset.i]; closeSheet(); b.fn && b.fn(); };
    }));
}

function openWuyiHub() {
  if (S.step === 0) {
    return dialog('qiangge', '刚进城吧？不管抽到啥出身签，在五一广场肯干就能赚！<br>先帮我送一单外卖到黄兴铜像，晚上 18 点后还有<b>不夜城 ×1.3 加成</b>！', [
      { text: '要得！马上送第一单', fn: () => { S.affinity.qiangge += 10; nextStep(); startDelivery(true); } },
      { text: '先逛逛 3D 地图' }
    ]);
  }
  if (S.step === 1) return startDelivery(true);
  const btns = [
    { text: '🛵 五一广场外卖跑单', fn: () => startDelivery(false, 12, '五一广场外卖骑手') },
    { text: '🏪 在五一广场开店经营（摆摊/奶茶/直播）', fn: openBizSheet },
    { text: '🧋 长沙美食补给 / 吹空调免费回体力', fn: openShop }
  ];
  if (!S.scooter) btns.splice(1, 0, { text: `🗣️ 找老板娘砍价买二手小电驴（原价 ¥300）`, fn: () => startHaggle('二手小电驴', 300, (finalPrice) => {
    if (S.money < finalPrice) return toast(`砍到了 ¥${finalPrice}，但你钱还差一点！`);
    S.money -= finalPrice; S.scooter = true; addXP(60);
    toast(`🛵 成交价 ¥${finalPrice} 拿下小电驴！`);
    post(`在五一广场跟老板娘砍价，¥${finalPrice} 拿下二手小电驴！🛵`, './assets/iso_huangxing.jpg');
    refresh();
  }) });
  dialog('qiangge', '欢迎回到五一广场核心区！今天准备干哪一票？', btns);
}

// 🗣️ 黄兴步行街老板娘砍价小游戏（对标 Balogun Market Haggle Cup）
function startHaggle(itemName, basePrice, onBuy) {
  let price = basePrice, patience = 100, round = 0;
  const mg = $('minigame');
  const render = (bossLine) => {
    mg.innerHTML = `
      <div class="mg-title">🗣️ 长沙老板娘砍价</div>
      <div class="mg-sub">商品：<b>${itemName}</b>（第 ${round}/3 轮砍价）</div>
      <div style="font-size:56px;margin:6px 0">👩‍💼</div>
      <div class="speech" style="width:100%;margin-bottom:10px">${bossLine}</div>
      <div style="width:100%;font-size:12px;color:#475569;display:flex;justify-content:space-between"><span>老板娘耐心值</span><b>${patience}%</b></div>
      <div class="haggle-bar"><i style="width:${patience}%"></i></div>
      <div class="haggle-price">当前价 ¥${price}</div>
      <div class="btn-col" style="width:100%;margin-top:auto">
        ${round < 3 && patience > 0 ? `
          <button class="btn-ghost" id="h-sweet">😊 嘴甜夸老板娘漂亮（稳砍 8~12%）</button>
          <button class="btn-ghost" id="h-hard">😈 假装转身走狠砍 20%（高风险）</button>
        ` : ''}
        <button class="btn-big" id="h-buy" ${S.money < price ? 'disabled' : ''}>成交！¥${price} 拿下（余额 ¥${S.money}）</button>
        <button class="btn-ghost" id="h-exit">算了，先不买了</button>
      </div>`;
    if ($('h-sweet')) $('h-sweet').onclick = () => {
      round++;
      const cut = Math.round(price * (0.08 + Math.random() * 0.05));
      price = Math.max(Math.round(basePrice * 0.65), price - cut);
      patience = Math.max(0, patience - 22);
      render(`“哎呀满哥/妹陀嘴巴真甜！给你少 ¥${cut}，¥${price} 拿走吧！”`);
    };
    if ($('h-hard')) $('h-hard').onclick = () => {
      round++;
      if (Math.random() < 0.58) {
        const cut = Math.round(price * 0.18);
        price = Math.max(Math.round(basePrice * 0.62), price - cut);
        patience = Math.max(0, patience - 45);
        render(`“诶诶莫走莫走！算我怕了你，亏本少 ¥${cut}，¥${price} 最低了！”`);
      } else {
        price = Math.round(price * 1.08);
        patience = 0;
        render(`“哪有你这么砍价的咯！不卖便宜了，涨到 ¥${price}！”`);
      }
    };
    $('h-buy').onclick = () => { mg.classList.add('hidden'); onBuy(price); };
    $('h-exit').onclick = () => { mg.classList.add('hidden'); };
  };
  mg.classList.remove('hidden');
  render(`“正宗长沙好货 ${itemName}，一口价 ¥${basePrice}，诚心要可以小刀一下咯~”`);
}

// 📻 街头广播电台发全城弹幕
function openRadioSheet() {
  openSheet(`
    <div class="sheet-title">📻 长沙街头广播电台</div>
    <div class="speech">对标 Lagos Life 街头电台：花 <b>¥20</b> 发一条金黄高亮全城广播弹幕，飘过五一广场所有人的屏幕！</div>
    <input id="radio-in" class="name-input" maxlength="24" placeholder="输入你想喊给全长沙听的话（24字内）" style="margin-bottom:12px" />
    <div class="btn-col">
      <button class="btn-big" id="btn-send-radio" ${S.money < 20 ? 'disabled' : ''}>📣 花 ¥20 发送全城弹幕</button>
    </div>`,
    body => {
      body.querySelector('#btn-send-radio').onclick = () => {
        const txt = (body.querySelector('#radio-in').value || '').trim();
        if (!txt) return toast('先写一句广播内容吧！');
        serverPurchase('radio', 20,
          () => mp.sendRadio(txt, S.money),
          () => {
            S.mood = Math.min(100, (S.mood ?? 85) + 12);
            if (!mp.connected) spawnDanmaku(`📢 ${S.name}：${txt}`, true);
            toast('📻 全城弹幕已发出！心情 +12');
            closeSheet(); syncMpProfile(); tutEvent('emote');
          });
      };
    });
}

// ===== 😊 表情动作轮盘 =====
function openEmoteSheet() {
  sfx.pop();
  openSheet(`
    <div class="sheet-title">😊 表情动作</div>
    <div class="speech">点一个动作，你的头顶会冒气泡，同屏的真人玩家都看得到。</div>
    <div class="emote-grid">
      ${EMOTES.map(e => `<button class="emote-btn" data-emote="${e.id}"><span>${e.icon}</span>${e.label}</button>`).join('')}
    </div>`,
    body => body.querySelectorAll('.emote-btn').forEach(btn => {
      btn.onclick = () => {
        const em = emoteById(btn.dataset.emote);
        if (!em) return;
        sfx.click();
        closeSheet();
        if (world3d) world3d.showEmoteBubble(() => world3d.playerSim?.position || world3d.playerTarget, em.bubble);
        mp.sendEmote(em.id);
        tutEvent('emote');
      };
    }));
}

// ===== 📸 合影打卡 =====
function generateCheckinCard(spot) {
  const c = document.createElement('canvas'); c.width = 750; c.height = 1000;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 1000);
  grad.addColorStop(0, '#1c1626'); grad.addColorStop(0.55, '#57231f'); grad.addColorStop(1, '#8a3b2e');
  g.fillStyle = grad; g.fillRect(0, 0, 750, 1000);
  g.strokeStyle = '#ffc978'; g.lineWidth = 6; g.strokeRect(28, 28, 694, 944);
  g.textAlign = 'center';
  g.fillStyle = '#ffc978'; g.font = '800 30px "PingFang SC", "Microsoft YaHei", sans-serif';
  g.fillText('CHANGSHA LIFE · 长沙人生', 375, 110);
  g.font = '150px "PingFang SC", sans-serif';
  g.fillText(spot.icon, 375, 330);
  g.fillStyle = '#fff3da'; g.font = '900 72px "Songti SC", "STSong", "PingFang SC", serif';
  g.fillText(spot.name, 375, 470);
  g.fillStyle = 'rgba(255,240,220,.85)'; g.font = '400 34px "PingFang SC", "Microsoft YaHei", sans-serif';
  g.fillText(spot.line, 375, 545);
  const now = new Date();
  const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  g.fillStyle = '#ffffff'; g.font = '800 40px "PingFang SC", "Microsoft YaHei", sans-serif';
  g.fillText(`${S.name} 到此一游`, 375, 680);
  g.fillStyle = 'rgba(255,240,220,.75)'; g.font = '400 30px "PingFang SC", "Microsoft YaHei", sans-serif';
  g.fillText(`${dateStr} · 全城在线 ${onlineCount} 人同框`, 375, 745);
  g.fillStyle = '#ffc978'; g.font = '800 28px "PingFang SC", "Microsoft YaHei", sans-serif';
  g.fillText('五一广场 · 湘江边 · 霸得蛮', 375, 905);
  return c.toDataURL('image/png');
}

function openCheckinSheet() {
  sfx.pop();
  const px = world3d?.playerTarget?.x ?? 1, pz = world3d?.playerTarget?.z ?? 19;
  const rows = CHECKIN_SPOTS.map(sp => {
    const d = DISTRICTS.find(x => x.id === sp.id);
    const dist = d ? Math.hypot(d.x - px, d.z - pz) : 999;
    const near = dist < 14;
    return `<div class="item-row"><div class="item-emoji">${sp.icon}</div>
      <div class="item-info"><div class="item-name">${sp.name}</div>
      <div class="item-desc">${near ? '✅ 你就在附近，可以合影啦' : '🚶 点「飞过去」到打卡点附近再合影'}</div></div>
      <button class="item-btn" data-checkin="${sp.id}">${near ? '📸 合影' : '飞过去'}</button></div>`;
  }).join('');
  openSheet(`
    <div class="sheet-title">📸 地标合影打卡</div>
    <div class="speech">到 IFS、杜甫江阁、橘子洲任意一处，生成一张带你的名字和日期的合影卡，可下载保存。</div>
    ${rows}`,
    body => body.querySelectorAll('[data-checkin]').forEach(btn => {
      btn.onclick = () => {
        const sp = CHECKIN_SPOTS.find(x => x.id === btn.dataset.checkin);
        const d = DISTRICTS.find(x => x.id === sp.id);
        const dist = d ? Math.hypot(d.x - px, d.z - pz) : 999;
        if (dist >= 14 && d && world3d) {
          closeSheet();
          world3d.movePlayerTo(d.x, d.z + 2.5);
          mp.sendMove(d.x, d.z + 2.5);
          flyToPin(d.id, d.x, d.z, openCheckinSheet);
          toast(`🚶 正在前往${sp.name}，到了再点合影`);
          return;
        }
        const dataUrl = generateCheckinCard(sp);
        sfx.stamp();
        S.mood = Math.min(100, (S.mood ?? 85) + 10);
        openSheet(`
          <div class="sheet-title">📸 ${sp.name} · 合影卡</div>
          <img class="checkin-card-img" src="${dataUrl}" alt="${sp.name}合影卡" />
          <div style="font-size:12px;color:#475569;text-align:center;margin-bottom:10px">心情 +10 · 手机上长按图片也可保存</div>
          <div class="btn-col"><button class="btn-big" id="btn-dl-checkin">⬇️ 下载合影卡</button></div>`,
          b2 => {
            b2.querySelector('#btn-dl-checkin').onclick = () => {
              const a = document.createElement('a');
              a.href = dataUrl;
              a.download = `changsha_checkin_${sp.id}_${S.name || 'player'}.png`;
              a.click();
              toast('📸 合影卡已开始下载');
            };
          });
        refresh();
      };
    }));
}

// ===== 🎆 限时全城事件：湘江灯光秀 + 五一小吃摊聚集 =====
let lastCityEventAt = 0;
function triggerCityLightShow(source, force) {
  const now = Date.now();
  if (!force && now - lastCityEventAt < 60 * 1000) return; // 服务端与本地兜底去重
  lastCityEventAt = now;
  if (world3d) world3d.triggerLightShow(14);
  spawnDanmaku('🎆 湘江灯光秀开始啦！五一广场小吃摊开张，快来聚集！', false);
  const banner = $('event-banner'), txt = $('event-text');
  if (banner && txt) {
    const prev = txt.textContent;
    banner.classList.add('city-event-banner');
    txt.textContent = '🎆 湘江灯光秀进行中 · 🍢 五一广场长沙小吃摊开张，快来聚集！';
    setTimeout(() => { banner.classList.remove('city-event-banner'); txt.textContent = prev; }, 14000);
  }
  if (S.created) {
    S.mood = Math.min(100, (S.mood ?? 85) + 15);
    toast('🎆 湘江灯光秀！心情 +15，五一广场小吃摊等你');
    refresh();
  }
}
// 单机/断线兜底：本地整点也触发（与服务端广播 60 秒内去重）
function scheduleLocalCityEvent() {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() + 1, 0, 5, 0);
  setTimeout(() => { triggerCityLightShow('local'); scheduleLocalCityEvent(); }, next.getTime() - Date.now());
}

function buyScooter() {
  if (S.money < 300) return toast(`还差 ¥${300 - S.money} 才能买小电驴`);
  S.money -= 300; S.scooter = true; S.affinity.qiangge += 15; addXP(60);
  toast('🛵 购入二手小电驴！送外卖快一倍');
  post('入手小电驴，五一广场跑单效率起飞 🛵', './assets/iso_huangxing.jpg');
  refresh();
}

function tryUnlockDistrict(d) {
  if (S.money >= d.cost) {
    dialog(d.npc, `花费 <b>¥${d.cost}</b> 解锁「<b>${d.name}</b>」，开启专属职业：<b>${d.jobName}</b>。点「解锁并开工」直接开工，不用再点一次！`, [
      { text: `解锁并开工（¥${d.cost}）`, fn: () => {
        S.money -= d.cost; if (!S.unlocked.includes(d.id)) S.unlocked.push(d.id);
        if (d.id === 'taiping' && S.step === 2) S.step = 3;
        addXP(60); toast(`🎉 已解锁「${d.name}」，直接开工！`);
        post(`在 3D 长沙地图解锁了「${d.name}」，开启新职业：${d.jobName}`, './assets/iso_huangxing.jpg');
        refresh(); tutEvent('unlock');
        setTimeout(() => launchDistrictJob(d), 350); // 解锁后直接开工
      } },
      { text: '先留着钱' }
    ]);
    return;
  }
  const gap = d.cost - S.money;
  const quizDone = S.qaDay === new Date().toDateString();
  const metroDone = S.stamps.includes('spot_metro');
  dialog(d.npc, `🔒 解锁「<b>${d.name}</b>」需要 <b>¥${d.cost}</b>，你有 ¥${S.money}，<b>还差 ¥${gap}</b>。<br>下面都是能马上赚钱的入口，收益写清楚了：`, [
    { text: '🛵 再跑一单外卖（基础 ¥12，夜里更高）', fn: () => startDelivery(false, 12, '五一广场外卖骑手') },
    ...(quizDone ? [] : [{ text: '🧓 问老长沙每日答题（答对 +¥30）', fn: openNpcQaSheet }]),
    ...(metroDone ? [] : [{ text: '🚇 五一广场地铁口打卡（+¥15）', fn: () => { const sp = TOURIST_SPOTS.find(x => x.id === 'spot_metro'); if (sp) flyToPin(sp.id, sp.x, sp.z, () => openTouristSpotSheet(sp)); } }]),
    { text: '先逛逛' }
  ]);
}

// 🌊 湘江江面漂浮广告格子（对标 Lagos Life Sea Plots）
function openSeaPlotSheet(plotId) {
  const targetId = plotId || 'sea_0_0';
  const cur = S.seaPlots[targetId];
  openSheet(`
    <div class="sheet-title">🌊 湘江江面广告格子（${targetId}）</div>
    <div class="speech">${cur ? `当前格主：<b>${esc(cur.owner)}</b><br>展示内容：${esc(cur.msg)}` : '这块湘江江面格子目前空置！<br>对标 Lagos Life 水面广告位：仅需 <b>¥88</b>，就能把你的名字漂浮在湘江江面上！'}</div>
    <input id="sea-msg" class="name-input" maxlength="16" placeholder="输入想展示在湘江上的短语（16字内）" style="margin-bottom:12px" />
    <div class="btn-col">
      <button class="btn-big" id="btn-rent-sea" ${S.money < 88 ? 'disabled' : ''}>¥88 租下这块湘江格子</button>
    </div>`,
    body => {
      body.querySelector('#btn-rent-sea').onclick = () => {
        const msg = (body.querySelector('#sea-msg').value || `${S.name}到此一游`).trim();
        serverPurchase('seaplot', 88,
          () => mp.sendSeaPlot(targetId, msg, S.money),
          () => {
            S.seaPlots[targetId] = { owner: S.name, msg };
            toast('🌊 租用成功！你的名字已漂浮在湘江江面上');
            post(`在湘江江面租下了一块漂浮广告格：“${msg}” 🌊`, './assets/iso_huangxing.jpg');
            closeSheet();
            if (world3d) world3d.focusPoint(-20, -14);
            syncMpProfile();
          });
      };
    });
}

// 🏠 东岸蔡锷路买房落户 + 🏪 五一商圈开店躺赚分红
function openHouseSheet() {
  const hLv = S.houseLevel || (S.ownsHouse ? 1 : 0);
  const ownedShops = S.shops || [];
  openSheet(`
    <div class="sheet-title">🏠 安家落户 & 🏪 开店当老板</div>
    <div class="speech">
      ${hLv >= 2
        ? `🎉 你已拥有 <b>湘江江景大平层豪宅</b>！每 45 秒自动收租 <b>+¥45</b>，且永久免周六房租！`
        : hLv === 1
          ? `✅ 你已在东岸建起 <b>金顶小洋房</b>（永久免周六房租）！<br>升级 <b>湘江江景大平层（¥2,500）</b> 后开启自动收租！`
          : `攒够 <b>¥600</b> 买下金顶小洋房（支持砍价！），从此永久免周六房租！`}
    </div>
    <div class="btn-col" style="margin-bottom:14px">
      ${hLv === 0 ? `<button class="btn-big" id="btn-haggle-house">🗣️ 砍价买东岸金顶洋房（原价 ¥600）</button>` : ''}
      ${hLv === 1 ? `<button class="btn-big" id="btn-buy-tower" ${S.money < 2500 ? 'disabled' : ''}>🏢 ¥2,500 升级湘江江景大平层（自动收租）</button>` : ''}
      <button class="btn-ghost" id="btn-look-homes">👀 镜头飞到东岸小区看看</button>
      <button class="btn-ghost" id="btn-open-biz">🏪 开店经营（摆摊/奶茶/网约车/直播）</button>
    </div>
    ${hLv > 0 ? `
    <div class="sheet-title" style="font-size:15px;margin-top:6px">🏠 我的房子 · 装修收租与房价</div>
    <div class="speech">长沙房价指数 <b>${Math.round(S.housePriceIdx || 100)}</b> ${(S.housePriceTrend || 0) > 0.15 ? '📈 上涨中' : (S.housePriceTrend || 0) < -0.15 ? '📉 回调中' : '➡️ 平稳'} · 房屋估值 <b style="color:#d97706">¥${houseValuation()}</b><br>
    当前装修：<b>${DECOR_TIERS[S.houseDecor || 0].name}</b>${S.houseRentOut ? ` · 出租中，收租约 <b>¥${houseRentPerMin()}/分钟</b>` : ' · 未出租（装修越好租金越高）'}</div>
    <div class="btn-col" style="margin-bottom:14px">
      ${(S.houseDecor || 0) < 3 ? `<button class="btn-big" id="btn-decor" ${S.money < DECOR_TIERS[(S.houseDecor || 0) + 1].cost ? 'disabled' : ''}>🛋️ 升级到${DECOR_TIERS[(S.houseDecor || 0) + 1].name}（¥${DECOR_TIERS[(S.houseDecor || 0) + 1].cost}）</button>` : ''}
      <button class="btn-ghost" id="btn-rent-toggle">${S.houseRentOut ? '🔑 收回房子自己住（停止收租）' : '🔑 把房子出租收租'}</button>
      <button class="btn-ghost" id="btn-sell-house">💰 按估值 ¥${houseValuation()} 出售房子</button>
    </div>` : ''}
    <div class="sheet-title" style="font-size:15px;margin-top:6px">🏪 盘下五一商圈实体店（挂机自动分红）</div>
    ${PLAYER_SHOPS.map(sh => {
      const has = ownedShops.includes(sh.id);
      return `<div class="item-row"><div class="item-emoji">${sh.icon}</div><div class="item-info"><div class="item-name">${sh.name}</div><div class="item-desc">${sh.desc}</div></div><button class="item-btn" data-shop="${sh.id}" ${has || S.money < sh.cost ? 'disabled' : ''}>${has ? '营业中' : `¥${sh.cost}`}</button></div>`;
    }).join('')}`,
    body => {
      const h1 = body.querySelector('#btn-haggle-house');
      if (h1) h1.onclick = () => {
        closeSheet();
        startHaggle('东岸金顶小洋房', 600, (finalPrice) => {
          if (S.money < finalPrice) return toast(`砍到 ¥${finalPrice} 了，但余额不够哦！`);
          S.money -= finalPrice; S.ownsHouse = true; S.houseLevel = 1; S.rent = 0;
          S.houseBuyPrice = finalPrice; S.houseBuyIdx = S.housePriceIdx || 100; // 记实际成交价，卖房以此为基数防砍价套利
          addXP(100); sfx.coin();
          toast(`🎉 ¥${finalPrice} 买房落户长沙！东岸已建起金顶洋房`);
          post(`砍价 ¥${finalPrice} 在蔡锷路买下人生第一套房，从此免周六房租 🏠`, './assets/iso_ifs.jpg');
          if (world3d) world3d.focusPoint(37, 16);
          refresh(); syncMpProfile();
        });
      };
      const h2 = body.querySelector('#btn-buy-tower');
      if (h2) h2.onclick = () => {
        // 升级前房屋净估值（不含装修）+ 升级费 = 新成本基数，买入指数重置为当前指数
        S.houseBuyPrice = (houseValuation() - (DECOR_TIERS[S.houseDecor || 0]?.value || 0)) + 2500;
        S.houseBuyIdx = S.housePriceIdx || 100;
        S.money -= 2500; S.houseLevel = 2; S.ownsHouse = true; S.rent = 0; addXP(200); sfx.coin();
        toast('🏢 湘江江景大平层落成！开启自动躺赚收租');
        post('拿下湘江江景大平层豪宅！3D 东岸拔地而起，开始躺着收租冲首富 🏢✨', './assets/iso_ifs.jpg');
        closeSheet();
        if (world3d) world3d.focusPoint(41, 16);
        refresh(); syncMpProfile();
      };
      body.querySelector('#btn-look-homes').onclick = () => { closeSheet(); if (world3d) world3d.focusPoint(38, 14); };
      body.querySelector('#btn-open-biz').onclick = openBizSheet;
      const decorBtn = body.querySelector('#btn-decor');
      if (decorBtn) decorBtn.onclick = () => {
        const next = DECOR_TIERS[(S.houseDecor || 0) + 1];
        if (!next || S.money < next.cost) return;
        S.money -= next.cost; S.houseDecor = (S.houseDecor || 0) + 1; addXP(70); sfx.coin();
        toast(`🛋️ 装修完成：${next.name}！估值 ¥${houseValuation()}，租金更高了`);
        post(`把长沙的家升级成${next.name}，房子估值 ¥${houseValuation()} 🏠✨`);
        refresh(); openHouseSheet();
      };
      const rentBtn = body.querySelector('#btn-rent-toggle');
      if (rentBtn) rentBtn.onclick = () => {
        S.houseRentOut = !S.houseRentOut;
        toast(S.houseRentOut ? `🔑 已出租！收租约 ¥${houseRentPerMin()}/分钟，挂机自动到账` : '🔑 已收回自己住');
        refresh(); openHouseSheet();
      };
      const sellBtn = body.querySelector('#btn-sell-house');
      if (sellBtn) sellBtn.onclick = () => {
        const val = houseValuation();
        dialog('qiangge', `现在长沙房价指数 <b>${Math.round(S.housePriceIdx || 100)}</b>，你的房子估值 <b>¥${val}</b>。卖掉后要重新租房（周六扣租），确定出售吗？`, [
          { text: `出售拿 ¥${val}`, fn: () => {
            S.money += val; S.houseLevel = 0; S.ownsHouse = false; S.houseDecor = 0; S.houseRentOut = false; S.houseBuyPrice = 0; S.houseBuyIdx = 0;
            S.rent = (FATES[S.fateId || 'poor']?.rent) || 260;
            toast(`💰 房子已出售，入账 ¥${val}`);
            post(`在房价指数 ${Math.round(S.housePriceIdx || 100)} 时卖掉长沙的房子，入账 ¥${val} 💰`);
            refresh(); syncMpProfile();
          } },
          { text: '先留着收租', fn: openHouseSheet }
        ]);
      };
      body.querySelectorAll('[data-shop]').forEach(btn => btn.onclick = () => {
        const sh = PLAYER_SHOPS.find(x => x.id === btn.dataset.shop);
        if (!sh || S.money < sh.cost) return;
        S.money -= sh.cost;
        if (!S.shops) S.shops = [];
        S.shops.push(sh.id);
        addXP(120); sfx.coin();
        toast(`🎉 恭喜当老板！盘下【${sh.name}】，开启自动分红！`);
        post(`在五一商圈盘下【${sh.name}】当老板啦！每 35 秒自动分红 +¥${sh.dividend} 🏪`, './assets/iso_ifs.jpg');
        refresh(); syncMpProfile(); openHouseSheet();
      });
    });
}

window.__openBillboard = (id) => { const bb = S.billboards.find(b => b.id === id); if (bb) openBillboardSheet(bb); };
function openBillboardSheet(bb) {
  tutEvent('rich-open');
  let isGm = typeof gmAuthed !== 'undefined' && gmAuthed && !!gmToken();
  const hasGmToken = !!gmToken();
  openSheet(`
    <div class="sheet-title">📢 ${esc(bb.name)}</div>
    <div class="speech"><b>当前 3D 巨幕播放：</b><br>${esc(bb.text)}</div>
    <input id="bb-input" class="name-input" maxlength="24" placeholder="输入你想投到 3D 巨幕的话（24字内）" style="margin-bottom:12px" />
    <div class="btn-col">
      <button class="btn-big" id="bb-buy" ${!isGm && !hasGmToken && S.money < 150 ? 'disabled' : ''}>${isGm ? '🛠️ GM 免费投放这块巨幕' : hasGmToken ? '🛠️ GM 免费投放这块巨幕（校验中）' : '150 游戏币包下这块 3D 巨幕'}</button>
      <button class="btn-ghost" id="bb-biz">💼 游戏内品牌合作（演示入口）</button>
    </div>`,
    body => {
      const buyBtn = body.querySelector('#bb-buy');
      const markGmBtn = () => { isGm = true; buyBtn.disabled = false; buyBtn.textContent = '🛠️ GM 免费投放这块巨幕'; };
      if (!isGm && hasGmToken && window.__gmAutoAuth) window.__gmAutoAuth(ok => { if (ok) markGmBtn(); else { buyBtn.textContent = '150 游戏币包下这块 3D 巨幕'; } });
      buyBtn.onclick = () => {
        const val = (body.querySelector('#bb-input').value || '').trim();
        if (!val) return toast('先写一句你想上大屏的话吧！');
        if (!isGm && hasGmToken && window.__gmAutoAuth) { // 有令牌未校验：先自动校验再投，不直接拦
          toast('🛠️ GM 校验中…');
          window.__gmAutoAuth(ok => { if (ok) { markGmBtn(); buyBtn.onclick(); } else toast('🚫 GM 令牌已失效，请连点身份牌5次重新激活'); });
          return;
        }
        if (isGm) {
          if (!gmSend({ type: 'gm_billboard', id: bb.id, text: val })) return toast('⚠️ 未连接服务器，GM 投放需联网校验');
          bb.text = val; bb.tag = '🔥 GM包屏';
          toast('🛠️ GM 已免费投放，巨幕+气艇横幅同步更新');
          closeSheet(); return;
        }
        if (bb.id === 'bb_wuyi' || bb.id === 'bb_ifs') return toast('👑 这块是首富专属巨幕，登顶首富榜自动霸屏，不能购买');
        serverPurchase('billboard', 150,
          () => mp.sendBillboard(bb.id, val, S.money),
          () => {
            bb.text = `${S.name}：${val}`; bb.tag = '🔥 玩家包屏';
            toast('📢 上屏成功！看看地图上的 3D 巨幕已经变了');
            post(`包下了「${bb.name}」3D 巨幕：“${val}”！`, './assets/iso_ifs.jpg');
            closeSheet(); syncMpProfile();
          });
      };
      body.querySelector('#bb-biz').onclick = () => toast('💼 游戏内品牌合作演示：包屏只花游戏币，不涉及真实收费');
    });
}

function openRichBoardSheet() {
  tutEvent('rich-open');
  const board = getRichBoard();
  const rankIdx = board.findIndex(x => x.isMe); // 服务端只下发前 20 名，-1 = 20 名开外未上榜
  const rank = rankIdx >= 0 ? rankIdx + 1 : 0;
  const rankLabel = rank > 0 ? `排名第 <b>${rank}</b> 名` : '排名 <b>20+</b> 名（未上榜）';
  const myWorth = calcNetWorth();
  const isTop = rank === 1;
  openSheet(`
    <div class="sheet-title">🏆 实时长沙首富榜</div>
    <div class="speech">当前总身价：<b style="color:#d97706">¥${myWorth}</b>（${rankLabel}）<br>总身价 = 现金 + 房产 + 街区资产 + 湘江格 - 负债。<br><b>冲上第 1 名，五一广场和 IFS 巨幅 3D 大屏将实时刷满你的名字和宣言！</b></div>
    ${board.map((c, i) => `<div class="item-row"><div class="item-emoji">${i === 0 ? '🏆' : i === 1 ? '🥈' : i === 2 ? '🥉' : '💼'}</div><div class="item-info"><div class="item-name">${esc(c.name)}</div><div class="item-desc">${esc(c.slogan)}</div></div><b style="color:${c.worth >= 0 ? '#16a34a' : '#dc2626'}">¥${c.worth}</b></div>`).join('')}
    ${milestonesHtml()}
    <input id="rich-slogan-in" class="name-input" maxlength="18" value="${esc(S.richSlogan || '')}" placeholder="设置你的首富霸屏宣言（18字内）" style="margin:10px 0 8px" />
    <button class="btn-big" id="btn-save-slogan">${isTop ? '📢 立即更新全城 3D 首富巨幕' : '💾 预设我的首富霸屏宣言'}</button>
    ${richWelfareHtml(isTop, rank, Math.max(0, (board[0]?.worth || 0) - myWorth))}`,
    body => {
      body.querySelector('#btn-save-slogan').onclick = () => {
        S.richSlogan = (body.querySelector('#rich-slogan-in').value || '白手起家逆袭长沙首富！').trim();
        toast(isTop ? '📢 全城首富巨幕已实时更新为你的宣言！' : '💾 已保存！登顶首富后将自动刷满全城大屏');
        refresh(); openRichBoardSheet();
      };
      bindRichWelfare(body);
    });
}

function openFinanceSheet() {
  const f = FATES[S.fateId || 'poor'];
  openSheet(`
    <div class="sheet-title">🧾 资产 · 负债与周六房租</div>
    <div class="speech">身份：<b>${f.title}</b><br>余额：<b style="color:#d97706">¥${S.money}</b><br>负债：<b style="color:${S.debt ? '#dc2626' : '#16a34a'}">${S.debt ? '¥' + S.debt : '已还清 🎉'}</b><br>周六房租：<b>${S.rent && !S.ownsHouse ? '¥' + S.rent + '/周' : '免租（自有房）'}</b></div>
    ${milestonesHtml()}
    <div class="btn-col">
      ${S.debt > 0 ? `<button class="btn-big" id="btn-repay" ${S.money < Math.min(100, S.debt) ? 'disabled' : ''}>还债 ¥${Math.min(100, S.debt)}</button>` : ''}
      <button class="btn-ghost" id="btn-shop2">🧋 美食补给 / 吹空调回体力</button>
    </div>`,
    body => {
      const r = body.querySelector('#btn-repay');
      if (r) r.onclick = () => { const p = Math.min(100, S.debt); S.money -= p; S.debt -= p; addXP(25); toast(S.debt ? `✅ 已还 ¥${p}` : '🎉 全部负债已还清！'); refresh(); openFinanceSheet(); };
      body.querySelector('#btn-shop2').onclick = openShop;
    });
}

function openShop() {
  openSheet(`<div class="sheet-title">🧋 长沙美食补给站</div>` +
    SHOP.map((it, i) => `<div class="item-row"><div class="item-emoji">${it.emoji}</div><div class="item-info"><div class="item-name">${it.name}</div><div class="item-desc">${it.desc}</div></div><button class="item-btn" data-i="${i}" ${S.money < it.price || S.energy >= 100 ? 'disabled' : ''}>¥${it.price}</button></div>`).join('') +
    `<button class="btn-ghost" id="btn-rest" style="margin-top:8px">❄️ 地铁口吹空调歇一会（免费回 30 体力）</button>`,
    body => {
      body.querySelectorAll('.item-btn').forEach(b => b.onclick = () => {
        const it = SHOP[+b.dataset.i];
        S.money -= it.price;
        S.energy = Math.min(100, S.energy + it.energy);
        S.hunger = Math.min(100, (S.hunger ?? 90) + (it.hunger || 15));
        S.mood = Math.min(100, (S.mood ?? 85) + (it.mood || 10));
        toast(`${it.emoji} 享用${it.name}，精力/饱腹/心情全恢复！`);
        refresh(); openShop();
      });
      body.querySelector('#btn-rest').onclick = () => {
        S.energy = Math.min(100, S.energy + 30);
        S.mood = Math.min(100, (S.mood ?? 85) + 15);
        toast('❄️ 吹空调歇了会儿，精力 +30 心情 +15'); closeSheet(); refresh();
      };
    });
}

function checkEnergy(cost) {
  if (S.energy >= cost) return true;
  dialog('qiangge', '体力不够啦！喝杯茶颜，或在地铁口免费吹空调歇一会。', [
    { text: '吹空调歇一会（免费回 30 体力）', fn: () => { S.energy = Math.min(100, S.energy + 30); toast('❄️ 体力 +30'); refresh(); } },
    { text: '去买吃的', fn: openShop }
  ]);
  return false;
}

// ===== 5 套专属职业小游戏 =====
// 每个街区只启动自己专属的游戏，不串图
function launchDistrictJob(d) {
  startClaimGame(d.id); // 奖励按街区 ID 申报
  if (d.jobType === 'delivery') startDelivery(false, d.payBase, d.jobName);
  else if (d.jobType === 'photo') startPhoto(d.payBase / 15, d.jobName);
  else if (d.jobType === 'recipe_tea') startRecipeJob(d.jobName, d.payBase, 'tea');
  else if (d.jobType === 'recipe_bar') startRecipeJob(d.jobName, d.payBase, 'bar');
  else if (d.jobType === 'fashion') startFashionJob(d.jobName, d.payBase);
  else if (d.jobType === 'fireworks') startFireworksGame(d.jobName, d.payBase);
  else if (d.jobType === 'coffee') startCoffeeGame(d.jobName, d.payBase);
  else if (d.jobType === 'guide') startGuideGame(d.jobName, d.payBase);
  else startFryJob(d.jobName, d.payBase);
}

function startDelivery(isTutorial, customBase = null, customTitle = '送外卖') {
  const cost = 10; if (!checkEnergy(cost)) return;
  startClaimGame('wuyi'); // 新手首单 / 五一广场跑单都算五一广场（T1）
  clearActiveTimer();
  const mg = $('minigame'), time = isTutorial ? 12 : 8;
  const dest = isTutorial ? '黄兴铜像' : '顾客手里';
  mg.innerHTML = `<div class="mg-title">🛵 ${customTitle}</div>
    <div class="mg-sub">把外卖送到<b>${dest}</b>：连点、长按按钮，或按空格/方向键加速。<br>先准备 3 秒，点按钮立即开始计时。</div>
    <div class="mg-timer" id="mg-timer">准备 3 秒…</div>
    <div class="mg-distance" id="mg-distance">距终点 800 米</div>
    <div class="road"><div class="rider" id="rider" style="left:4%">${S.scooter ? '🛵' : '🚲'}</div><div class="flag">🏁</div></div>
    <button class="tap-zone" id="tap">点 / 长按加速</button>`;
  mg.classList.remove('hidden');
  let progress = 0, left = time, started = false, done = false, holding = false, holdTimer = null;
  const prepEndsAt = Date.now() + 3000; let deadline = 0; // 用时间戳计时，掉帧不拖慢倒计时
  const step = S.scooter ? 9 : 6;
  const draw = () => {
    const rider = $('rider'); if (rider) rider.style.left = (4 + progress * 0.78) + '%';
    const dist = $('mg-distance'); if (dist) dist.textContent = progress >= 100 ? '已到终点！' : `距终点 ${Math.round((100 - progress) * 8)} 米 · 已跑 ${Math.round(progress)}%`;
  };
  const begin = () => { if (!started && !done) { started = true; deadline = Date.now() + time * 1000; const el = $('mg-timer'); if (el) el.textContent = `剩余 ${left.toFixed(1)} 秒`; } };
  activeTimer = setInterval(() => {
    if (done) return;
    if (!started) {
      const prepLeft = (prepEndsAt - Date.now()) / 1000;
      const el = $('mg-timer');
      if (prepLeft <= 0) begin();
      else if (el) el.textContent = `准备 ${Math.ceil(prepLeft)} 秒…点按钮立即开始`;
      return;
    }
    left = Math.max(0, (deadline - Date.now()) / 1000);
    const el = $('mg-timer'); if (el) el.textContent = `剩余 ${left.toFixed(1)} 秒`;
    if (left <= 0) finish();
  }, 100);
  const advance = () => {
    if (done) return;
    begin();
    progress = Math.min(100, progress + step);
    draw();
    if (progress >= 100) finish();
  };
  const tapBtn = $('tap');
  tapBtn.onpointerdown = (e) => {
    e.preventDefault(); advance();
    holding = true;
    clearInterval(holdTimer);
    holdTimer = setInterval(() => { if (holding) advance(); }, 170); // 长按持续加速
  };
  const stopHold = () => { holding = false; clearInterval(holdTimer); };
  tapBtn.onpointerup = stopHold; tapBtn.onpointerleave = stopHold; tapBtn.onpointercancel = stopHold;
  const onKey = (e) => {
    if (done) { document.removeEventListener('keydown', onKey); return; }
    if (['Space', 'Enter', 'ArrowRight', 'ArrowUp'].includes(e.code)) { e.preventDefault(); if (!e.repeat || e.code === 'Space') advance(); }
  };
  document.addEventListener('keydown', onKey);
  draw();
  function finish() {
    if (done) return;
    done = true; clearActiveTimer(); stopHold(); document.removeEventListener('keydown', onKey);
    const success = progress >= 100;
    const remainM = Math.round((100 - progress) * 8);
    const stars = !success ? 1 : (left / time > 0.35 ? 3 : 2);
    const base = customBase || (isTutorial ? 16 : (S.scooter ? 15 : 10));
    const pay = applyPayBonus(!success ? Math.max(4, Math.round(base * 0.4)) : base + (stars - 2) * 4 + 4, 'delivery');
    drainNeeds(cost); addXP(20 + stars * 5);
    showResult(stars, pay,
      success ? `外卖准时送到${dest}！五星好评` : `没送到，还差 ${remainM} 米`,
      () => { if (isTutorial && success && S.step === 1) nextStep(); else if (isTutorial && !success) toast('🛵 没关系，点五一广场气泡找强哥再送一单'); },
      () => startDelivery(isTutorial, customBase, customTitle),
      success ? {} : { okLabel: '收下辛苦费', retryLabel: '重试这一单', detail: `差 ${remainM} 米到终点。重试是新的一单（再耗 10 精力），辛苦费已经到账。`, noTutWork: true });
  }
}
function startPhoto(payMult = 1, customTitle = '黄兴铜像跟拍') {
  const cost = 8; if (!checkEnergy(cost)) return;
  clearActiveTimer();
  const mg = $('minigame');
  mg.innerHTML = `<div class="mg-title">📷 ${customTitle}</div><div class="mg-sub">黑条走到<b style="color:#16a34a">绿色区域</b>时按快门，共 3 张</div><div class="cam-frame"><div class="tourist" id="tourist">🧍</div><div class="flash-white" id="flashw"></div></div><div class="pose-meter"><div class="pose-good"></div><div class="pose-needle" id="needle"></div></div><div class="shots" id="shots">⬜⬜⬜</div><button class="tap-zone" id="tap" style="width:140px;height:140px;font-size:20px">📸 拍</button>`;
  mg.classList.remove('hidden');
  let pos = 0, dir = 1, shot = 0, hits = 0, done = false; const res = [], poses = ['🧍', '🙋', '🤳', '💃', '🕺'];
  activeTimer = setInterval(() => { pos += dir * (1.7 + S.level * 0.12); if (pos >= 97 || pos <= 0) dir *= -1; if ($('needle')) $('needle').style.left = pos + '%'; }, 16);
  $('tap').onpointerdown = (e) => {
    e.preventDefault(); if (done) return;
    const ok = pos >= 40 && pos <= 60; if (ok) hits++; res.push(ok); shot++;
    $('flashw').classList.remove('go'); void $('flashw').offsetWidth; $('flashw').classList.add('go');
    $('tourist').textContent = poses[Math.floor(Math.random() * poses.length)];
    $('shots').textContent = [0, 1, 2].map(i => i < res.length ? (res[i] ? '✅' : '❌') : '⬜').join('');
    if (shot >= 3) { done = true; clearActiveTimer(); setTimeout(() => { drainNeeds(cost); addXP(15 + hits * 8); showResult(Math.max(1, hits), applyPayBonus(Math.round([4, 10, 15, 22][hits] * payMult), 'photo'), hits === 3 ? '出片神图！' : '拍得不错', null, () => startPhoto(payMult, customTitle)); }, 400); }
  };
}

function startRecipeJob(title, payBase, theme) {
  const cost = 9; if (!checkEnergy(cost)) return;
  clearActiveTimer();
  const pool = theme === 'bar'
    ? [{ k: 'ice', e: '🧊', n: '冰块' }, { k: 'gin', e: '🍸', n: '基酒' }, { k: 'lime', e: '🍋', n: '青柠' }, { k: 'soda', e: '🫧', n: '气泡水' }]
    : [{ k: 'tea', e: '🍵', n: '茶底' }, { k: 'milk', e: '🥛', n: '鲜奶' }, { k: 'cream', e: '🍦', n: '奶油顶' }, { k: 'nut', e: '🌰', n: '碧根果' }];
  const order = Array.from({ length: 4 }, () => pool[Math.floor(Math.random() * pool.length)]);
  let idx = 0, mistakes = 0, left = 10.0, done = false;
  const mg = $('minigame');
  mg.innerHTML = `<div class="mg-title">${theme === 'bar' ? '🍸' : '🧋'} ${title}</div><div class="mg-sub">按从左到右顺序点配料，完成顾客订单！</div><div class="mg-timer" id="mg-timer">剩余 10.0 秒</div><div class="recipe-order" id="recipe-order"></div><div class="recipe-grid">${pool.map(p => `<button class="recipe-btn" data-k="${p.k}"><span>${p.e}</span>${p.n}</button>`).join('')}</div>`;
  mg.classList.remove('hidden');
  const draw = () => { $('recipe-order').innerHTML = order.map((o, i) => `<div class="recipe-step ${i < idx ? 'done' : i === idx ? 'now' : ''}">${o.e}<small>${o.n}</small></div>`).join(''); };
  draw();
  activeTimer = setInterval(() => { left -= 0.1; if ($('mg-timer')) $('mg-timer').textContent = `剩余 ${Math.max(0, left).toFixed(1)} 秒`; if (left <= 0 && !done) finish(); }, 100);
  mg.querySelectorAll('.recipe-btn').forEach(btn => btn.onpointerdown = (e) => { e.preventDefault(); if (done) return; if (btn.dataset.k === order[idx].k) { idx++; draw(); if (idx >= order.length) finish(); } else { mistakes++; toast('点错配料啦！'); } });
  function finish() { done = true; clearActiveTimer(); const ok = idx >= order.length; const stars = !ok ? 1 : (mistakes === 0 && left > 4 ? 3 : 2); drainNeeds(cost); addXP(18 + stars * 6); showResult(stars, applyPayBonus(!ok ? Math.max(4, Math.round(payBase * 0.4)) : Math.round(payBase * (stars === 3 ? 1.35 : 1)), theme === 'bar' ? 'recipe_bar' : 'recipe_tea'), ok ? '出品丝滑！顾客好评' : '超时啦', null, () => startRecipeJob(title, payBase, theme)); }
}

function startFryJob(title, payBase) {
  const cost = 9; if (!checkEnergy(cost)) return;
  clearActiveTimer();
  const mg = $('minigame');
  mg.innerHTML = `<div class="mg-title">🍢 ${title}</div><div class="mg-sub">油温走到<b style="color:#16a34a">金黄酥脆区</b>时点出锅，共 3 份</div><div style="font-size:66px;margin:20px 0" id="fry-pot">🥘</div><div class="pose-meter"><div class="pose-good" style="left:42%;width:22%"></div><div class="pose-needle" id="needle"></div></div><div class="shots" id="shots">⬜⬜⬜</div><button class="tap-zone" id="tap" style="width:146px;height:146px;font-size:20px">🔥 出锅</button>`;
  mg.classList.remove('hidden');
  let pos = 0, dir = 1, round = 0, hits = 0, done = false; const res = [];
  activeTimer = setInterval(() => { pos += dir * 2.1; if (pos >= 97 || pos <= 0) dir *= -1; if ($('needle')) $('needle').style.left = pos + '%'; }, 16);
  $('tap').onpointerdown = (e) => {
    e.preventDefault(); if (done) return;
    const ok = pos >= 42 && pos <= 64; if (ok) hits++; res.push(ok); round++;
    $('fry-pot').textContent = ok ? '🧆✨' : '💨';
    $('shots').textContent = [0, 1, 2].map(i => i < res.length ? (res[i] ? '✅' : '❌') : '⬜').join('');
    if (round >= 3) { done = true; clearActiveTimer(); setTimeout(() => { drainNeeds(cost); addXP(18 + hits * 6); showResult(Math.max(1, hits), applyPayBonus(Math.max(5, Math.round(payBase * ([0.35, 0.75, 1.05, 1.4][hits]))), 'fry'), hits === 3 ? '外焦里嫩！抢光了' : '香味扑鼻', null, () => startFryJob(title, payBase)); }, 400); }
  };
}

function startFashionJob(title, payBase) {
  const cost = 9; if (!checkEnergy(cost)) return;
  clearActiveTimer();
  const cases = [
    { ask: '“今晚去解放西蹦迪，帮我挑件最炸场的！”', ans: 'sunglass', opts: [{ k: 'sunglass', e: '🕶️', n: '赛博墨镜' }, { k: 'apron', e: '🩴', n: '居家拖鞋' }, { k: 'book', e: '📚', n: '高数习题' }, { k: 'umbrella', e: '☂️', n: '折叠雨伞' }] },
    { ask: '“我要去 IFS 7 楼跟 KAWS 合影发小红书！”', ans: 'hoodie', opts: [{ k: 'hoodie', e: '🧥', n: '国潮卫衣' }, { k: 'helmet', e: '⛑️', n: '工地头盔' }, { k: 'mop', e: '🧹', n: '扫把' }, { k: 'pot', e: '🥘', n: '炒锅' }] },
    { ask: '“傍晚去橘子洲头拍温柔落日大片，搭什么好？”', ans: 'dress', opts: [{ k: 'dress', e: '👗', n: '法式连衣裙' }, { k: 'armor', e: '🥾', n: '登山重靴' }, { k: 'wrench', e: '🔧', n: '扳手' }, { k: 'mask', e: '🥽', n: '泳镜' }] }
  ];
  let round = 0, hits = 0, done = false; const mg = $('minigame');
  const renderRound = () => {
    if (done || round >= cases.length) return;
    const roundAtRender = round;
    const c = cases[round], sh = [...c.opts].sort(() => Math.random() - .5);
    mg.innerHTML = `<div class="mg-title">🕶️ ${title}</div><div class="mg-sub">第 ${round + 1}/3 位顾客 · 挑选最对味潮品</div><div class="fashion-card"><div>顾客需求</div><div class="fashion-vibe">${c.ask}</div></div><div class="recipe-grid">${sh.map(o => `<button class="recipe-btn" data-k="${o.k}"><span>${o.e}</span>${o.n}</button>`).join('')}</div>`;
    mg.querySelectorAll('.recipe-btn').forEach(btn => btn.onpointerdown = (e) => {
      e.preventDefault();
      if (done || round !== roundAtRender) return; // 多点触控同轮只结算一次，结算后不再重入
      if (btn.dataset.k === c.ans) { hits++; toast('✨ 搭配绝了！'); } else toast('😅 风格不太搭');
      if (++round >= 3) { done = true; drainNeeds(cost); addXP(20 + hits * 7); showResult(Math.max(1, hits), applyPayBonus(Math.max(6, Math.round(payBase * ([0.35, 0.75, 1.05, 1.4][hits]))), 'fashion'), hits === 3 ? 'IFS 王牌买手！' : '拿到提成', null, () => startFashionJob(title, payBase)); } else renderRound();
    });
  };
  mg.classList.remove('hidden'); renderRound();
}

// ===== 小游戏奖励入账：在线时服务端核定（每人每小游戏每日 3 次，收益 100%/70%/40%，单次不超该档上限）=====
const PLAYER_ID_KEY = 'changsha_player_id_v1';
// 匿名玩家 ID：客户端生成并存 localStorage（不进存档码），随 join 和领奖请求上报，服务端按它记当日领奖次数
function myPlayerId() {
  let id = '';
  try { id = localStorage.getItem(PLAYER_ID_KEY) || ''; } catch {}
  if (!/^pid_[0-9a-f]{32}$/.test(id)) {
    const bytes = new Uint8Array(16);
    if (globalThis.crypto && crypto.getRandomValues) crypto.getRandomValues(bytes);
    else for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
    id = 'pid_' + Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
    try { localStorage.setItem(PLAYER_ID_KEY, id); } catch {}
  }
  return id;
}
let claimCaps = {}; // 服务端 welcome 下发的各小游戏单次上限；没有的游戏（或旧服务端）沿用本地发奖
let claimUsed = 0; // 今日全小游戏共享已领次数，只用于开局提示
let claimGameId = null; // 当前进行的小游戏 ID，结算时据此申报
let pendingClaim = null; // 等待服务端 claim_result 的那一局
function claimCap(game) { return !!game && Object.prototype.hasOwnProperty.call(claimCaps, game) ? claimCaps[game] : null; }
// 开局登记小游戏；今日奖励已领满时提醒一句（仍可玩，经验和人气照常）
function startClaimGame(game) {
  claimGameId = game;
  if (mp.connected && claimUsed >= 3) toast('🎮 今日小游戏奖励已领满 3 次（全小游戏共享），再玩只涨经验和人气，明天再来领奖励');
}
// 奖励结算：离线或服务端未纳管的玩法沿用本地逻辑；在线时向服务端申报，只入账服务端核定的金额
function settleReward(game, pay, done) {
  const cap = claimCap(game);
  const local = () => { addMoney(pay); save(); done(pay, ''); };
  if (!mp.connected || cap === null) return local();
  const pend = pendingClaim = { game, done, pay, timers: [] };
  const later = (ms, fn) => { const t = setTimeout(fn, ms); pend.timers.push(t); };
  // 请求金额先按上限封顶：加成后的本地收益可能超顶，直接申报会被服务端拒收
  if (!mp.sendClaim(game, Math.max(0, Math.min(pay, cap)), myPlayerId())) { takePendingClaim(pend); return local(); } // 没发出去 = 已断线，按离线处理
  later(350, () => { $('minigame').innerHTML = '<div class="mg-title">⏳ 奖励结算中…</div>'; }); // 响应慢时给个过渡，免得像卡死
  later(6000, () => {
    if (takePendingClaim(pend)) { save(); done(0, '📶 网络不稳，奖励未确认（未入账），请检查网络后再玩'); }
  });
}
// 取走等待中的领奖请求并清掉它的定时器；已被回包/断线/超时处理过则返回 null，防重复结算
function takePendingClaim(pend) {
  if (pendingClaim !== pend) return null;
  pendingClaim = null;
  pend.timers.forEach(clearTimeout);
  return pend;
}
function settleClaimResult(msg) {
  const pend = pendingClaim && takePendingClaim(pendingClaim);
  if (!pend) return;
  const granted = msg.ok && typeof msg.granted === 'number' ? Math.max(0, msg.granted) : 0;
  if (granted > 0) { addMoney(granted); claimUsed = 3 - (Number(msg.remaining) || 0); } else save();
  const notes = {
    daily_limit: '🎁 今日小游戏奖励已领满 3 次（全小游戏共享），明天再来（经验和人气照常）',
    over_cap: '🚫 申报金额超过单次上限，未入账',
    unknown_game: '🚫 服务端未识别该小游戏，未入账',
    bad_amount: '🚫 奖励金额无效，未入账',
    bad_player: '🚫 玩家身份校验失败，未入账',
    state_error: '🚫 服务端记账失败，未入账',
    busy: '🚫 服务端繁忙，未入账'
  };
  const decayed = msg.decay < 1 ? `（收益 ${Math.round(msg.decay * 100)}%）` : '';
  pend.done(granted, granted > 0 ? `今日第 ${msg.index}/3 次领取${decayed} · 还可领 ${msg.remaining} 次` : (notes[msg.reason] || '🚫 服务端未通过本次奖励申报（未入账）'));
}

function showResult(stars, pay, msg, after, retry, opts = {}) {
  const game = claimGameId; claimGameId = null;
  settleReward(game, pay, (granted, note) => renderResult(stars, granted, msg, after, retry, opts, note));
}
function renderResult(stars, pay, msg, after, retry, opts = {}, note = '') {
  const mg = $('minigame');
  let closed = false;
  const okLabel = opts.okLabel || '收下';
  const retryLabel = opts.retryLabel || '收下并再来一次';
  mg.innerHTML = `<div class="mg-title">${msg}</div>
    ${opts.detail ? `<div class="mg-sub">${opts.detail}</div>` : ''}
    <div class="result-stars">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
    <div class="result-money">+ ¥${pay}</div>
    ${note ? `<div class="mg-sub">${note}</div>` : ''}
    <div class="btn-col" style="width:100%;margin-top:auto">
      ${retry && (stars < 3 || opts.retryLabel) ? `<button class="btn-big" id="mg-retry" disabled>${retryLabel}</button>` : ''}
      <button class="${retry && opts.retryLabel ? 'btn-ghost' : 'btn-big'}" id="mg-ok" disabled>${okLabel}</button>
    </div>`;
  setTimeout(() => { if ($('mg-ok')) $('mg-ok').disabled = false; if ($('mg-retry')) $('mg-retry').disabled = false; }, 450);
  $('mg-ok').onclick = () => { if (closed) return; closed = true; mg.classList.add('hidden'); after && after(); refresh(); maybeTriggerEncounter(); if (!opts.noTutWork) tutEvent('work'); };
  if ($('mg-retry')) $('mg-retry').onclick = () => { if (closed) return; closed = true; mg.classList.add('hidden'); refresh(); if (!opts.noTutWork) tutEvent('work'); setTimeout(retry, 280); };
}



// ===== 🏪 第一批：多职业 + 开店经营（选址 / 进货 / 定价 / 挂机收入）=====
const BIZ_TYPES = [
  { id: 'stall', icon: '🍢', name: '夜市摆摊', cost: 200, base: 26, stockCost: 2, stockUse: 6, desc: '臭豆腐+糖油粑粑小摊，成本低回本快' },
  { id: 'tea', icon: '🧋', name: '奶茶店', cost: 800, base: 56, stockCost: 3, stockUse: 8, desc: '幽兰拿铁排长队，年轻人最爱' },
  { id: 'snack', icon: '🍜', name: '小吃店', cost: 600, base: 46, stockCost: 2, stockUse: 8, desc: '米粉+小炒，老长沙烟火气' },
  { id: 'car', icon: '🚕', name: '网约车', cost: 1000, base: 62, stockCost: 4, stockUse: 5, desc: '买辆车跑单，油电就是库存' },
  { id: 'live', icon: '📱', name: '直播间', cost: 500, base: 42, stockCost: 3, stockUse: 7, desc: '直播带货卖长沙特产，样品是库存' }
];
const BIZ_LOCS = [
  { id: 'wuyi', name: '五一广场', foot: 1.6, rent: 18, desc: '人流顶流，租金也最贵' },
  { id: 'jiefangxi', name: '解放西', foot: 1.35, rent: 12, desc: '夜经济火爆，越夜越赚钱' },
  { id: 'taiping', name: '太平老街', foot: 1.3, rent: 11, desc: '游客打卡必经之路' },
  { id: 'pozi', name: '坡子街', foot: 1.25, rent: 10, desc: '美食街老字号扎堆' },
  { id: 'caie', name: '蔡锷路社区', foot: 0.8, rent: 4, desc: '社区店，租金便宜客流稳' }
];
const BIZ_PRICES = [
  { id: 'low', name: '低价走量', sales: 1.5, margin: 0.75 },
  { id: 'normal', name: '正常定价', sales: 1, margin: 1 },
  { id: 'high', name: '高价精品', sales: 0.62, margin: 1.45 }
];
const bizType = (id) => BIZ_TYPES.find(t => t.id === id) || BIZ_TYPES[0];
const bizLoc = (id) => BIZ_LOCS.find(l => l.id === id) || BIZ_LOCS[0];
const bizPrice = (id) => BIZ_PRICES.find(p => p.id === id) || BIZ_PRICES[1];
function bizList() { if (!Array.isArray(S.bizShops)) S.bizShops = []; return S.bizShops; }
function bizLevelFactor(sh) { return 1 + 0.6 * ((sh.level || 1) - 1); }
function bizBuffMult() { return (S.eventBuffUntil && Date.now() < S.eventBuffUntil) ? (S.eventBuffMult || 1) : 1; }
function bizMinuteProfit(sh) {
  const t = bizType(sh.type), l = bizLoc(sh.loc), p = bizPrice(sh.price);
  const revenue = t.base * l.foot * p.margin * bizLevelFactor(sh) * bizBuffMult();
  return Math.round(revenue - l.rent);
}
function bizAssetValue() {
  return bizList().reduce((sum, sh) => sum + Math.round(bizType(sh.type).cost * bizLevelFactor(sh)), 0);
}
function bizSettle(minutes, isOffline) {
  const list = bizList();
  S.bizLastSettle = Date.now();
  if (!list.length || minutes <= 0) return 0;
  let total = 0, stockOut = [];
  list.forEach(sh => {
    const t = bizType(sh.type), l = bizLoc(sh.loc), p = bizPrice(sh.price);
    const usePerMin = t.stockUse * l.foot * p.sales * bizLevelFactor(sh);
    const need = usePerMin * minutes;
    const have = sh.stock || 0;
    const ratio = need > 0 ? Math.min(1, have / need) : 1;
    sh.stock = Math.max(0, Math.round(have - Math.min(have, need)));
    const revenue = t.base * l.foot * p.margin * bizLevelFactor(sh) * bizBuffMult() * minutes * ratio;
    const profit = Math.round(revenue - l.rent * minutes);
    total += profit;
    if (ratio < 1) stockOut.push(`${t.icon}${t.name}`);
  });
  if (total !== 0) S.money += total;
  if (S.created && (isOffline ? Math.abs(total) >= 10 : total >= 25)) {
    toast(isOffline
      ? `🏪 你不在时店铺挂机经营 ${minutes} 分钟，净赚 ¥${total}${stockOut.length ? `（${stockOut.join('、')}断货了，记得进货）` : ''}`
      : `🏪 店铺挂机收入 +¥${total}${stockOut.length ? `（${stockOut.join('、')}库存不足）` : ''}`);
  } else if (S.created && stockOut.length && !isOffline) {
    toast(`⚠️ ${stockOut.join('、')}库存卖光了，点「🏪 经营」进货才能继续赚钱`);
  }
  return total;
}
function bizOfflineSettle() {
  if (!S.created || !bizList().length) { S.bizLastSettle = Date.now(); return; }
  const mins = Math.min(180, Math.floor((Date.now() - (S.bizLastSettle || Date.now())) / 60000));
  if (mins >= 2) { bizSettle(mins, true); refresh(); }
  else S.bizLastSettle = Date.now();
}
function openBizSheet() {
  const list = bizList();
  const buff = bizBuffMult();
  openSheet(`
    <div class="sheet-title">🏪 开店经营 · 当老板挂机赚钱</div>
    <div class="speech">选址看人流和租金，进货保库存，定价决定走量还是利润。店铺每分钟自动结算，离线也赚钱（最多算 3 小时）。${buff > 1 ? `<br>🔥 <b>全城活动加成中：经营收入 ×${buff}</b>` : ''}</div>
    ${list.length ? list.map((sh, i) => {
      const t = bizType(sh.type), l = bizLoc(sh.loc), p = bizPrice(sh.price);
      const upCost = Math.round(t.cost * 0.8 * (sh.level || 1));
      return `<div class="item-row" style="align-items:flex-start">
        <div class="item-emoji">${t.icon}</div>
        <div class="item-info">
          <div class="item-name">${t.name} · Lv${sh.level || 1}（${l.name}）</div>
          <div class="item-desc">库存 ${sh.stock || 0} · ${p.name} · 约 ¥${bizMinuteProfit(sh)}/分钟（已扣租金）</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px">
            <button class="item-btn" data-biz-stock="${i}">进货+40（¥${t.stockCost * 40}）</button>
            <button class="item-btn" data-biz-price="${i}">调价：${p.name}</button>
            <button class="item-btn" data-biz-up="${i}" ${S.money < upCost ? 'disabled' : ''}>升级 ¥${upCost}</button>
            <button class="item-btn" data-biz-sell="${i}">转让</button>
          </div>
        </div></div>`;
    }).join('') : '<div class="empty">还没有自己的店，从下面选一个开起来吧</div>'}
    <div class="sheet-title" style="font-size:15px;margin-top:12px">➕ 开一家新店（先选业态，再选址）</div>
    ${BIZ_TYPES.map(t => `<div class="item-row"><div class="item-emoji">${t.icon}</div><div class="item-info"><div class="item-name">${t.name}</div><div class="item-desc">${t.desc} · 基础约 ¥${t.base}/分钟</div></div><button class="item-btn" data-biz-new="${t.id}" ${S.money < t.cost ? 'disabled' : ''}>¥${t.cost}</button></div>`).join('')}`,
    body => {
      body.querySelectorAll('[data-biz-new]').forEach(b => b.onclick = () => openBizLocate(b.dataset.bizNew));
      body.querySelectorAll('[data-biz-stock]').forEach(b => b.onclick = () => {
        const sh = list[+b.dataset.bizStock], t = bizType(sh.type), cost = t.stockCost * 40;
        if (S.money < cost) return toast(`进货需要 ¥${cost}，余额不够`);
        S.money -= cost; sh.stock = (sh.stock || 0) + 40; sfx.coin();
        toast(`📦 ${t.name}进货 40 份，库存 ${sh.stock}`); refresh(); openBizSheet();
      });
      body.querySelectorAll('[data-biz-price]').forEach(b => b.onclick = () => {
        const sh = list[+b.dataset.bizPrice];
        const idx = BIZ_PRICES.findIndex(p => p.id === sh.price);
        sh.price = BIZ_PRICES[(idx + 1) % BIZ_PRICES.length].id;
        toast(`🏷️ 已调为「${bizPrice(sh.price).name}」，约 ¥${bizMinuteProfit(sh)}/分钟`);
        refresh(); openBizSheet();
      });
      body.querySelectorAll('[data-biz-up]').forEach(b => b.onclick = () => {
        const sh = list[+b.dataset.bizUp], t = bizType(sh.type);
        const cost = Math.round(t.cost * 0.8 * (sh.level || 1));
        if (S.money < cost) return;
        S.money -= cost; sh.level = (sh.level || 1) + 1; addXP(60); sfx.coin();
        toast(`⬆️ ${t.name}升级到 Lv${sh.level}，收入大涨！`);
        post(`把${bizLoc(sh.loc).name}的${t.name}升级到 Lv${sh.level}，生意越做越大 🏪`);
        refresh(); openBizSheet();
      });
      body.querySelectorAll('[data-biz-sell]').forEach(b => b.onclick = () => {
        const sh = list[+b.dataset.bizSell], t = bizType(sh.type);
        const back = Math.round(t.cost * bizLevelFactor(sh) * 0.5);
        dialog('qiangge', `把「${bizLoc(sh.loc).name} · ${t.name}」转让出去，能拿回 <b>¥${back}</b>。确定转让吗？`, [
          { text: `转让拿 ¥${back}`, fn: () => { list.splice(list.indexOf(sh), 1); S.money += back; toast(`🏪 已转让，回收 ¥${back}`); refresh(); openBizSheet(); } },
          { text: '先留着经营', fn: openBizSheet }
        ]);
      });
    });
}
function openBizLocate(typeId) {
  const t = bizType(typeId);
  openSheet(`
    <div class="sheet-title">${t.icon} 给「${t.name}」选址</div>
    <div class="speech">开店费 <b>¥${t.cost}</b>（含首批库存 60 份）。人流越旺卖得越快，租金也越高，选个适合你的。</div>
    ${BIZ_LOCS.map(l => {
      const est = Math.round(t.base * l.foot - l.rent);
      return `<div class="item-row"><div class="item-emoji">📍</div><div class="item-info"><div class="item-name">${l.name}</div><div class="item-desc">${l.desc} · 租金 ¥${l.rent}/分钟 · 预估净赚约 ¥${est}/分钟</div></div><button class="item-btn" data-biz-loc="${l.id}" ${S.money < t.cost ? 'disabled' : ''}>开在这里</button></div>`;
    }).join('')}
    <button class="btn-ghost" id="biz-back" style="margin-top:8px">← 返回经营</button>`,
    body => {
      body.querySelector('#biz-back').onclick = openBizSheet;
      body.querySelectorAll('[data-biz-loc]').forEach(b => b.onclick = () => {
        if (S.money < t.cost) return;
        S.money -= t.cost;
        bizList().push({ type: t.id, loc: b.dataset.bizLoc, level: 1, price: 'normal', stock: 60 });
        S.bizLastSettle = Date.now();
        addXP(80); sfx.coin();
        toast(`🎉 ${bizLoc(b.dataset.bizLoc).name}的${t.name}开业啦！记得补库存`);
        post(`在${bizLoc(b.dataset.bizLoc).name}开了一家${t.name}，正式当老板挂机赚钱 ${t.icon}`);
        refresh(); syncMpProfile(); openBizSheet();
      });
    });
}

// ===== 🏠 第二批：买房装修 / 收租 / 房价涨跌 =====
const DECOR_TIERS = [
  { name: '毛坯', cost: 0, rent: 0, value: 0 },
  { name: '简装', cost: 300, rent: 8, value: 250 },
  { name: '精装', cost: 800, rent: 20, value: 700 },
  { name: '豪华装修', cost: 2000, rent: 45, value: 1800 }
];
function houseLevelNow() { return S.houseLevel || (S.ownsHouse ? 1 : 0); }
function houseValuation() {
  const lv = houseLevelNow();
  if (!lv) return 0;
  const decorValue = DECOR_TIERS[S.houseDecor || 0]?.value || 0;
  // 以实际成交价为基数、按买入后房价指数涨跌估值：砍价买入立刻卖出只能拿回成交价，
  // 无风险套利消除；指数上涨与装修仍增值。老存档无成交价时回退原基数（600/3100 × 指数）。
  if (S.houseBuyPrice > 0 && S.houseBuyIdx > 0) {
    return Math.round(S.houseBuyPrice * (S.housePriceIdx || 100) / S.houseBuyIdx) + decorValue;
  }
  const base = lv >= 2 ? 3100 : 600;
  return Math.round(base * (S.housePriceIdx || 100) / 100) + decorValue;
}
function houseRentPerMin() {
  if (!houseLevelNow() || !S.houseRentOut) return 0;
  const decorRent = DECOR_TIERS[S.houseDecor || 0]?.rent || 0;
  const base = houseLevelNow() >= 2 ? 12 : 4;
  return Math.round((base + decorRent) * (S.housePriceIdx || 100) / 100);
}
function housePriceTick() {
  const delta = (Math.random() - 0.48) * 1.6;
  S.housePriceIdx = Math.max(70, Math.min(165, (S.housePriceIdx || 100) + delta));
  S.housePriceTrend = delta;
  if (S.created && houseLevelNow() && Math.abs(delta) > 1.15) {
    toast(delta > 0
      ? `📈 长沙楼市升温！你的房子估值涨到 ¥${houseValuation()}`
      : `📉 长沙房价回调，你的房子估值 ¥${houseValuation()}，出租收租更稳`);
  }
}

// ===== 🎲 第三批：长沙本地随机事件 =====
function setEventBuff(mult, minutes, label) {
  S.eventBuffMult = mult;
  S.eventBuffUntil = Date.now() + minutes * 60000;
  const until = new Date(S.eventBuffUntil);
  toast(`🔥 收益加成（不是立即现金）：${label}，${minutes} 分钟内打工+经营收入 ×${mult}，到 ${until.getHours()}:${String(until.getMinutes()).padStart(2, '0')} 结束`);
}
const LOCAL_EVENTS = [
  { title: '🎆 橘子洲烟花夜', text: '今晚橘子洲放烟花，湘江边人山人海，游客消费欲爆棚！', a: { label: '📸 去江边摆摊（立即 +¥70；另享 5 分钟收入 ×1.5）', fn: () => { addMoney(70); setEventBuff(1.5, 5, '烟花夜人流'); } }, b: { label: '🎇 陪家人看烟花（心情+25）', fn: () => { S.mood = Math.min(100, (S.mood ?? 85) + 25); toast('🎇 烟花照亮湘江，心情 +25'); refresh(); } } },
  { title: '🧋 茶颜悦色新品爆单', text: '茶颜出了限定新品，太平老街排队排到街口，奶茶店忙疯了！', a: { label: '🧋 去帮忙摇奶茶（立即 +¥60；另享 5 分钟收入 ×1.4）', fn: () => { addMoney(60); setEventBuff(1.4, 5, '奶茶爆单'); } }, b: { label: '😋 自己排队喝一杯（-¥16 心情+20）', fn: () => { if (S.money >= 16) S.money -= 16; S.mood = Math.min(100, (S.mood ?? 85) + 20); toast('🧋 幽兰拿铁真香，心情 +20'); refresh(); } } },
  { title: '🌧️ 长沙暴雨黄色预警', text: '暴雨说来就来，地铁口挤满避雨的人，外卖和网约车单价飙升！', a: { label: '🛵 冒雨接单（+¥80 精力-10）', fn: () => { S.energy = Math.max(0, S.energy - 10); addMoney(80); } }, b: { label: '☔ 帮路人撑伞指路（心情+15 经验+30）', fn: () => { S.mood = Math.min(100, (S.mood ?? 85) + 15); addXP(30); toast('☔ 好人好事，心情 +15'); refresh(); } } },
  { title: '📱 网红探店五一广场', text: '百万粉丝博主来五一广场直播探店，整条街的店都被带火了！', a: { label: '🏪 蹭热度搞促销（无立即现金；6 分钟收入 ×1.6）', fn: () => setEventBuff(1.6, 6, '网红探店带货') }, b: { label: '👋 挤进直播间露个脸（经验+50）', fn: () => { addXP(50); post('在五一广场偶遇网红直播探店，成功露脸 📱'); toast('📱 露脸成功，经验 +50'); refresh(); } } },
  { title: '🚇 五一广场站限流', text: '周末客流太大地铁站限流，地面交通和步行街反而更热闹。', a: { label: '🚕 开网约车接驳乘客（+¥55）', fn: () => addMoney(55) }, b: { label: '🚶 Citywalk 逛老街（心情+18）', fn: () => { S.mood = Math.min(100, (S.mood ?? 85) + 18); toast('🚶 逛了白果园老巷，心情 +18'); refresh(); } } },
  { title: '🌶️ 坡子街美食节', text: '坡子街办美食节，臭豆腐、口味虾、糖油粑粑摊位前全是人！', a: { label: '🍢 摆摊卖小吃（立即 +¥75；另享 5 分钟收入 ×1.4）', fn: () => { addMoney(75); setEventBuff(1.4, 5, '美食节客流'); } }, b: { label: '🍜 从街头吃到街尾（-¥25 全恢复）', fn: () => { if (S.money >= 25) S.money -= 25; S.energy = Math.min(100, S.energy + 25); S.hunger = Math.min(100, (S.hunger ?? 90) + 30); S.mood = Math.min(100, (S.mood ?? 85) + 20); toast('🍜 吃爽了，全属性恢复'); refresh(); } } },
  { title: '🏠 东岸小区传拆迁风声', text: '蔡锷路一带传出旧改消息，附近房价悄悄动了动。', a: { label: '📈 关注房价走势', fn: () => { S.housePriceIdx = Math.min(165, (S.housePriceIdx || 100) + 4); toast(`📈 房价指数涨到 ${Math.round(S.housePriceIdx)}${houseLevelNow() ? `，你的房子估值 ¥${houseValuation()}` : '，早买房早受益'}`); refresh(); } }, b: { label: '🧘 不听风就是雨', fn: () => { addXP(20); toast('🧘 稳住心态，经验 +20'); refresh(); } } },
  { title: '🎓 岳麓山红枫季', text: '爱晚亭红枫正艳，大学生和游客把岳麓山挤爆，文旅生意火热。', a: { label: '⛰️ 去当临时导游（+¥65）', fn: () => addMoney(65) }, b: { label: '🍁 爬山看枫叶（心情+22 精力-8）', fn: () => { S.energy = Math.max(0, S.energy - 8); S.mood = Math.min(100, (S.mood ?? 85) + 22); toast('🍁 层林尽染，心情 +22'); refresh(); } } }
];
let localEventTimer = null;
function maybeLocalEvent() {
  if (!S.created || tutActive || isBusyUi()) return;
  if (!$('screen-game').classList.contains('active')) return;
  if (!$('sheet-mask').classList.contains('hidden')) return;
  if (!$('minigame').classList.contains('hidden')) return;
  if (Math.random() > 0.5) return;
  const ev = LOCAL_EVENTS[Math.floor(Math.random() * LOCAL_EVENTS.length)];
  sfx.pop();
  openSheet(`
    <div class="sheet-title">📍 长沙本地事件 · ${ev.title}</div>
    <div class="speech">${ev.text}</div>
    <div class="btn-col">
      <button class="btn-big" id="lev-a">${ev.a.label}</button>
      <button class="btn-ghost" id="lev-b">${ev.b.label}</button>
    </div>`,
    body => {
      body.querySelector('#lev-a').onclick = () => { sfx.click(); closeSheet(); ev.a.fn(); };
      body.querySelector('#lev-b').onclick = () => { sfx.click(); closeSheet(); ev.b.fn(); };
    });
}

// ===== 👑 第三批：首富福利（红包 / 包屏 / 灯光秀）=====
function welfareDayKey() { return new Date().toDateString(); }
function richWelfareHtml(isTop, rank, gap) {
  if (!isTop) {
    return `<div class="speech" style="margin-top:12px">👑 <b>首富福利</b>：登顶第 1 名解锁每日红包、免费包屏和专属灯光秀。${gap > 0 ? `还差 <b>¥${gap}</b> 追上榜一，加油！` : ''}</div>`;
  }
  const today = welfareDayKey();
  return `
    <div class="sheet-title" style="font-size:15px;margin-top:12px">👑 首富专属福利</div>
    <div class="btn-col">
      <button class="btn-big" id="wf-red" ${S.welfareDay === today ? 'disabled' : ''}>🧧 ${S.welfareDay === today ? '今日首富红包已领' : '领取今日首富红包 ¥200'}</button>
      <button class="btn-ghost" id="wf-screen" ${S.welfareScreenDay === today || pendingPurchases.billboard ? 'disabled' : ''}>📢 ${S.welfareScreenDay === today ? '今日免费包屏已用' : pendingPurchases.billboard ? '📢 包屏确认中…' : '免费包下解放西 3D 巨幕（今日）'}</button>
      <button class="btn-ghost" id="wf-light">🎆 为全城点亮湘江灯光秀</button>
      <button class="btn-ghost" id="wf-rain" ${S.money < 100 ? 'disabled' : ''}>🧧 发 ¥100 全城红包雨（涨人气）</button>
    </div>`;
}
function bindRichWelfare(body) {
  const today = welfareDayKey();
  const red = body.querySelector('#wf-red');
  if (red) red.onclick = () => {
    if (S.welfareDay === today) return;
    red.disabled = true;
    S.welfareDay = today; addMoney(200);
    syncMpProfile(); // 红包入账后立即同步余额，紧接着免费包屏不会被服务端旧余额吞掉 ¥200
    post('登顶长沙首富，领到今日首富红包 ¥200 👑🧧');
    toast('🧧 首富红包 ¥200 到账！'); refresh(); openRichBoardSheet();
  };
  const scr = body.querySelector('#wf-screen');
  if (scr) scr.onclick = () => {
    if (S.welfareScreenDay === today || pendingPurchases.billboard) return;
    const bb = S.billboards.find(b => b.id === 'bb_jiefangxi') || S.billboards[3];
    scr.disabled = true; // pending 期间禁用，防连点覆盖 pendingPurchases
    scr.textContent = '📢 包屏确认中…';
    const started = serverPurchase('billboard', 0,
      () => mp.sendBillboard(bb.id, S.richSlogan || '白手起家逆袭长沙首富！', S.money, true),
      () => {
        S.welfareScreenDay = today; // 成功回调里才扣今日次数，失败不白扣
        if (bb) { bb.text = `${S.name}：${S.richSlogan || '白手起家逆袭长沙首富！'}`; bb.tag = '👑 首富包屏'; }
        toast('📢 解放西巨幕已免费刷上你的宣言！');
        post('以长沙首富身份免费包下解放西 3D 巨幕 📢👑');
        refresh(); openRichBoardSheet();
      },
      () => { // 被拒/超时/断线：不扣次数，恢复按钮可重试（弹窗关掉重开过则恢复当前按钮）
        const btn = scr.isConnected ? scr : document.querySelector('#wf-screen');
        if (btn && S.welfareScreenDay !== today) {
          btn.disabled = false;
          btn.textContent = '📢 免费包下解放西 3D 巨幕（今日）';
        }
      });
    if (!started && scr.isConnected && S.welfareScreenDay !== today && !pendingPurchases.billboard) {
      scr.disabled = false;
      scr.textContent = '📢 免费包下解放西 3D 巨幕（今日）';
    }
  };
  const light = body.querySelector('#wf-light');
  if (light) light.onclick = () => {
    closeSheet();
    triggerCityLightShow('rich', true);
    spawnDanmaku(`🎆 首富 ${S.name} 为全城点亮湘江灯光秀！`, true);
    post('以长沙首富身份为全城点亮湘江灯光秀 🎆👑');
  };
  const rain = body.querySelector('#wf-rain');
  if (rain) rain.onclick = () => {
    if (S.money < 100) return;
    S.money -= 100;
    S.mood = Math.min(100, (S.mood ?? 85) + 20);
    addXP(80);
    spawnDanmaku(`🧧 首富 ${S.name} 发全城红包雨啦！`, true);
    setTimeout(() => spawnDanmaku('🧧🧧🧧 红包雨下不停，谢谢首富！', false), 900);
    post('登顶首富后发了 ¥100 全城红包雨，与全长沙同乐 🧧');
    toast('🧧 红包雨已发，全城欢呼！心情 +20');
    refresh(); openRichBoardSheet();
  };
}

// 经营 + 房价 + 收租 每分钟结算；本地事件定时触发
setInterval(() => {
  if (!S.created) return;
  housePriceTick();
  let changed = false;
  if (bizList().length) { bizSettle(1, false); changed = true; }
  const rent = houseRentPerMin();
  if (rent > 0) { S.money += rent; changed = true; }
  if (changed) refresh(); else saveSoon();
}, 60000);
localEventTimer = setInterval(maybeLocalEvent, 100000);



// ===== 🗺️ 地图专属游戏：每个街区一个独一无二的玩法，只在本街区出现 =====
// 🎆 橘子洲头 · 放烟花（光圈缩到金圈时点燃）
function startFireworksGame(title, payBase) {
  if (!checkEnergy(9)) return;
  clearActiveTimer();
  const mg = $('minigame');
  let round = 0, hits = 0, scale = 1, dir = -1, locked = false; const shotResults = [];
  mg.innerHTML = `
    <div class="mg-title">🎆 ${title}</div>
    <div class="mg-sub">光圈缩进<b style="color:#d97706">金色圈</b>时点「点燃」，共 3 发</div>
    <div class="fw-stage"><div class="fw-target"></div><div class="fw-ring" id="fw-ring"></div><div class="fw-burst" id="fw-burst"></div></div>
    <div class="shots" id="fw-shots">⬜⬜⬜</div>
    <button class="tap-zone" id="fw-btn" style="width:146px;height:146px;font-size:20px">🎆 点燃</button>`;
  mg.classList.remove('hidden');
  const ring = $('fw-ring');
  activeTimer = setInterval(() => {
    if (locked) return;
    scale += dir * 0.022;
    if (scale <= 0.32) { scale = 0.32; dir = 1; }
    if (scale >= 1.25) { scale = 1.25; dir = -1; }
    ring.style.transform = `translate(-50%,-50%) scale(${scale})`;
  }, 16);
  $('fw-btn').onpointerdown = (e) => {
    e.preventDefault();
    if (locked) return;
    locked = true;
    const hit = scale >= 0.52 && scale <= 0.78;
    if (hit) hits++;
    shotResults.push(hit); // 计分灯按每发实际结果记录，不用累计 hits 推导（先中后失不会错位）
    $('fw-burst').textContent = hit ? '🎇✨' : '💨';
    $('fw-burst').classList.remove('go'); void $('fw-burst').offsetWidth; $('fw-burst').classList.add('go');
    round++;
    $('fw-shots').textContent = [0, 1, 2].map(i => i < shotResults.length ? (shotResults[i] ? '✅' : '❌') : '⬜').join('');
    sfx.pop();
    setTimeout(() => {
      if (round >= 3) {
        clearActiveTimer();
        drainNeeds(9); addXP(18 + hits * 8);
        if (hits >= 2) addFame(hits * 5, '橘子洲烟花秀');
        showResult(Math.max(1, hits), applyPayBonus(Math.round(payBase * [0.4, 0.8, 1.15, 1.5][hits]), 'fireworks'),
          hits === 3 ? '满天烟花！全长沙都抬头看' : '湘江夜空被你点亮', null, () => startFireworksGame(title, payBase));
      } else { locked = false; scale = 1.2; dir = -1; }
    }, 650);
  };
}
// ☕ 潮宗街 · 手冲咖啡（按住注水，水位停在绿区松手）
function startCoffeeGame(title, payBase) {
  if (!checkEnergy(8)) return;
  clearActiveTimer();
  const mg = $('minigame');
  let cup = 0, hits = 0, level = 0, pouring = false, locked = false;
  mg.innerHTML = `
    <div class="mg-title">☕ ${title}</div>
    <div class="mg-sub">按住按钮注水，水位到<b style="color:#16a34a">绿色区</b>松手，共 3 杯</div>
    <div class="coffee-cup"><div class="coffee-good"></div><div class="coffee-fill" id="coffee-fill"></div><div class="coffee-emoji">☕</div></div>
    <div class="shots" id="coffee-shots">⬜⬜⬜</div>
    <button class="tap-zone" id="coffee-btn" style="width:146px;height:146px;font-size:19px">按住注水</button>`;
  mg.classList.remove('hidden');
  const fill = $('coffee-fill');
  activeTimer = setInterval(() => {
    if (pouring && !locked) {
      level = Math.min(100, level + 1.6);
      fill.style.height = level + '%';
      if (level >= 100) finishCup(false);
    }
  }, 16);
  const btn = $('coffee-btn');
  btn.onpointerdown = (e) => { e.preventDefault(); if (!locked) pouring = true; };
  const release = () => { if (pouring && !locked) finishCup(level >= 62 && level <= 86); pouring = false; };
  btn.onpointerup = release;
  btn.onpointerleave = release;
  btn.onpointercancel = () => { pouring = false; }; // 系统手势/来电打断时复位，防注水卡死溢满
  function finishCup(hit) {
    locked = true; pouring = false;
    if (hit) hits++;
    cup++;
    $('coffee-shots').textContent = [0, 1, 2].map(i => i < cup ? '☕' : '⬜').join('') + ` 成功 ${hits}`;
    toast(hit ? '☕ 水位完美，客人夸你手稳！' : level > 86 ? '💦 注太满溢出来了' : '🫗 水太少，味道淡了');
    setTimeout(() => {
      if (cup >= 3) {
        clearActiveTimer();
        drainNeeds(8); addXP(15 + hits * 8);
        showResult(Math.max(1, hits), applyPayBonus(Math.round(payBase * [0.4, 0.8, 1.15, 1.5][hits]), 'coffee'),
          hits === 3 ? '潮宗街手冲大师！' : '麻石老街的咖啡香', null, () => startCoffeeGame(title, payBase));
      } else { level = 0; fill.style.height = '0%'; locked = false; }
    }, 700);
  }
}
// ⛰️ 岳麓山 · 金牌导游（记住景点顺序，带团复述路线）
function startGuideGame(title, payBase) {
  if (!checkEnergy(9)) return;
  clearActiveTimer();
  const mg = $('minigame');
  const spots = [
    { id: 'gate', icon: '🚪', name: '岳麓山南门' },
    { id: 'academy', icon: '📚', name: '岳麓书院' },
    { id: 'pavilion', icon: '🍁', name: '爱晚亭' },
    { id: 'peak', icon: '🌄', name: '云麓宫顶' }
  ];
  const seq = [...spots].sort(() => Math.random() - 0.5);
  let idx = 0, mistakes = 0, showing = true, done = false;
  mg.innerHTML = `
    <div class="mg-title">⛰️ ${title}</div>
    <div class="mg-sub" id="guide-sub">记住导游路线顺序：${seq.map(s => s.icon + s.name).join(' → ')}</div>
    <div class="recipe-grid" style="margin-top:16px">
      ${spots.map(s => `<button class="recipe-btn guide-btn" data-id="${s.id}" disabled><span>${s.icon}</span>${s.name}</button>`).join('')}
    </div>
    <div class="shots" id="guide-progress" style="margin-top:16px">👀 先看路线…</div>`;
  mg.classList.remove('hidden');
  setTimeout(() => {
    showing = false;
    $('guide-sub').innerHTML = '按刚才的顺序，依次点出带团路线！';
    $('guide-progress').textContent = '第 1 / 4 站';
    mg.querySelectorAll('.guide-btn').forEach(b => {
      b.disabled = false;
      b.onpointerdown = (e) => {
        e.preventDefault();
        if (showing || done || idx >= seq.length) return; // 多点触控/结算后重入不抛错、不重复结算
        if (b.dataset.id === seq[idx].id) {
          idx++; sfx.click();
          b.style.background = '#dcfce7'; b.style.borderColor = '#16a34a';
          $('guide-progress').textContent = idx >= 4 ? '🎉 路线带完！' : `第 ${idx + 1} / 4 站`;
          if (idx >= 4) finish();
        } else {
          mistakes++;
          toast('😅 走错站啦，游客有点懵');
          b.style.background = '#fee2e2';
          setTimeout(() => { b.style.background = ''; }, 450);
        }
      };
    });
  }, 3200);
  function finish() {
    if (done) return; done = true;
    drainNeeds(9); addXP(18 + Math.max(0, 3 - mistakes) * 7);
    if (mistakes === 0) addFame(12, '岳麓山金牌导游');
    const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
    showResult(stars, applyPayBonus(Math.round(payBase * [0, 0.7, 1.1, 1.5][stars]), 'guide'),
      mistakes === 0 ? '路线零失误，游客全五星！' : '带团完成，岳麓山风光无敌', null, () => startGuideGame(title, payBase));
  }
}

// ===== 🎭 场景小游戏：每个场景不一样（对诗 / 摇骰子 / 画画临摹）=====
function addFame(n, why) {
  S.fame = (S.fame || 0) + n;
  if (n > 0) toast(`🔥 人气 +${n}${why ? `（${why}）` : ''}，当前人气 ${S.fame}`);
}
// 🏮 杜甫江阁 · 博主对诗接句
const POEM_QUIZ = [
  { q: '独立寒秋，湘江北去', a: '橘子洲头', opts: ['橘子洲头', '岳麓山下', '五一广场', '太平老街'], from: '《沁园春·长沙》' },
  { q: '停车坐爱枫林晚', a: '霜叶红于二月花', opts: ['霜叶红于二月花', '桃花流水鳜鱼肥', '春风又绿江南岸', '明月松间照'], from: '杜牧《山行》· 爱晚亭得名于此' },
  { q: '无边落木萧萧下', a: '不尽长江滚滚来', opts: ['不尽长江滚滚来', '黄河之水天上来', '飞流直下三千尺', '孤帆远影碧空尽'], from: '杜甫《登高》' },
  { q: '昔闻洞庭水', a: '今上岳阳楼', opts: ['今上岳阳楼', '今登黄鹤楼', '今游橘子洲', '今宿湘江边'], from: '杜甫《登岳阳楼》' },
  { q: '江碧鸟逾白', a: '山青花欲燃', opts: ['山青花欲燃', '山高月小', '花重锦官城', '鸟鸣山更幽'], from: '杜甫《绝句》' },
  { q: '万山红遍，层林尽染', a: '漫江碧透，百舸争流', opts: ['漫江碧透，百舸争流', '鹰击长空，鱼翔浅底', '怅寥廓，问苍茫大地', '恰同学少年，风华正茂'], from: '《沁园春·长沙》' },
  { q: '星垂平野阔', a: '月涌大江流', opts: ['月涌大江流', '江清月近人', '明月出天山', '海上生明月'], from: '杜甫《旅夜书怀》' },
  { q: '朱雀桥边野草花', a: '乌衣巷口夕阳斜', opts: ['乌衣巷口夕阳斜', '王谢堂前燕子飞', '旧时王谢堂前燕', '飞入寻常百姓家'], from: '刘禹锡《乌衣巷》' }
];
function startPoemGame() {
  if (!checkEnergy(6)) return;
  startClaimGame('poem');
  clearActiveTimer();
  const mg = $('minigame');
  const rounds = [...POEM_QUIZ].sort(() => Math.random() - 0.5).slice(0, 3);
  let idx = 0, correct = 0, left = 30, done = false;
  const render = () => {
    const item = rounds[idx];
    const opts = [...item.opts].sort(() => Math.random() - 0.5);
    mg.innerHTML = `
      <div class="mg-title">🏮 杜甫江阁 · 对诗接句</div>
      <div class="mg-sub">第 ${idx + 1}/3 句 · 选出正确的下一句（剩余 <b id="poem-timer">${left}</b> 秒）</div>
      <div class="poem-card"><div class="poem-line">「${item.q}，＿＿＿＿」</div><div class="poem-from">${item.from}</div></div>
      <div class="btn-col" style="width:100%">
        ${opts.map(o => `<button class="btn-ghost poem-opt" data-o="${o}">${o}</button>`).join('')}
      </div>`;
    mg.querySelectorAll('.poem-opt').forEach(b => b.onclick = () => {
      if (done) return;
      if (b.dataset.o === item.a) { correct++; sfx.stamp(); toast('✅ 对上了！文采飞扬'); }
      else toast(`❌ 正确答案是「${item.a}」`);
      idx++;
      if (idx >= rounds.length) finish(); else render();
    });
  };
  const finish = () => {
    if (done) return; done = true; clearActiveTimer();
    drainNeeds(6); addXP(15 + correct * 10);
    if (correct >= 2) addFame(correct * 6, '对诗出彩');
    const stars = Math.max(1, correct);
    showResult(stars, applyPayBonus([8, 18, 30, 45][correct], 'photo'),
      correct === 3 ? '对答如流！江阁博主甘拜下风' : correct >= 2 ? '诗才不错，游客纷纷点赞' : '多读唐诗，下次再战',
      null, startPoemGame);
  };
  mg.classList.remove('hidden');
  render();
  activeTimer = setInterval(() => {
    left--;
    const el = $('poem-timer'); if (el) el.textContent = Math.max(0, left);
    if (left <= 0) finish();
  }, 1000);
}
// 🍸 解放西酒吧 · 摇骰子比大小（三局两胜）
function startDiceGame() {
  if (!checkEnergy(6)) return;
  startClaimGame('dice');
  clearActiveTimer();
  const mg = $('minigame');
  const faces = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  let round = 0, myWins = 0, bossWins = 0, rolling = false;
  const render = (msg, myDice, bossDice) => {
    mg.innerHTML = `
      <div class="mg-title">🍸 解放西酒吧 · 摇骰子</div>
      <div class="mg-sub">和酒吧老板比大小，三局两胜 · 第 ${Math.min(round + 1, 3)}/3 局（你 ${myWins} : ${bossWins} 老板）</div>
      <div class="dice-row">
        <div class="dice-side"><div class="dice-name">😎 你</div><div class="dice-faces" id="dice-mine">${myDice || '🎲 🎲'}</div></div>
        <div class="dice-vs">VS</div>
        <div class="dice-side"><div class="dice-name">🍸 老板</div><div class="dice-faces" id="dice-boss">${bossDice || '🎲 🎲'}</div></div>
      </div>
      <div class="speech" style="width:100%;text-align:center">${msg}</div>
      <button class="tap-zone" id="dice-roll" style="width:150px;height:150px;font-size:21px;margin-top:14px">🎲 摇骰子</button>`;
    $('dice-roll').onclick = roll;
  };
  const roll = () => {
    if (rolling) return; rolling = true; sfx.click();
    let ticks = 0;
    const iv = setInterval(() => {
      const r = () => faces[Math.floor(Math.random() * 6)];
      if ($('dice-mine')) $('dice-mine').textContent = `${r()} ${r()}`;
      if ($('dice-boss')) $('dice-boss').textContent = `${r()} ${r()}`;
      if (++ticks >= 9) {
        clearInterval(iv);
        const my = [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)];
        const boss = [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)];
        const mySum = my[0] + my[1], bossSum = boss[0] + boss[1];
        round++;
        let msg;
        if (mySum > bossSum) { myWins++; msg = `你 ${mySum} 点赢老板 ${bossSum} 点！老板请你喝一杯 🍹`; }
        else if (mySum < bossSum) { bossWins++; msg = `老板 ${bossSum} 点赢你 ${mySum} 点，再来！`; }
        else msg = `都是 ${mySum} 点，平局！重新摇这一局`;
        if (mySum === bossSum) round--;
        rolling = false;
        if (myWins >= 2 || bossWins >= 2 || round >= 3) return finish(my, boss, msg);
        render(msg, `${faces[my[0] - 1]} ${faces[my[1] - 1]}`, `${faces[boss[0] - 1]} ${faces[boss[1] - 1]}`);
      }
    }, 70);
  };
  const finish = (my, boss, lastMsg) => {
    drainNeeds(6); addXP(12 + myWins * 8);
    if (myWins >= 2) addFame(10, '酒吧骰子王');
    const stars = myWins >= 2 ? 3 : (myWins === 1 ? 2 : 1);
    showResult(stars, applyPayBonus(myWins >= 2 ? 42 : myWins === 1 ? 20 : 8, 'recipe_bar'),
      myWins >= 2 ? '🎲 骰子王！老板免单还给小费' : '酒吧之夜，玩得开心最重要',
      null, startDiceGame);
  };
  mg.classList.remove('hidden');
  render('老板晃着骰盅笑道：“满哥，赢了我今晚免单！”', null, null);
}
// 🎨 太平街画室 · 临摹指定画评分
const PAINT_TARGETS = [
  { id: 'juzizhou', name: '橘子洲', icon: '🍊', hint: '沿虚线画出橘子洲的轮廓和雕塑' },
  { id: 'yuelu', name: '岳麓山', icon: '⛰️', hint: '沿虚线画出岳麓山的山形和爱晚亭' },
  { id: 'ifs', name: 'IFS 双子塔', icon: '🏙️', hint: '沿虚线画出 IFS 两座高塔' }
];
function paintTargetPoints(id, w, h) {
  const pts = [];
  const line = (x1, y1, x2, y2, n = 26) => { for (let i = 0; i <= n; i++) pts.push([x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n]); };
  if (id === 'juzizhou') {
    for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2; pts.push([w * 0.5 + Math.cos(a) * w * 0.36, h * 0.68 + Math.sin(a) * h * 0.13]); }
    line(w * 0.38, h * 0.62, w * 0.44, h * 0.34); line(w * 0.44, h * 0.34, w * 0.56, h * 0.34); line(w * 0.56, h * 0.34, w * 0.62, h * 0.62);
    for (let i = 0; i <= 30; i++) { const a = i / 30 * Math.PI * 2; pts.push([w * 0.5 + Math.cos(a) * w * 0.07, h * 0.27 + Math.sin(a) * h * 0.07]); }
  } else if (id === 'yuelu') {
    line(w * 0.08, h * 0.78, w * 0.34, h * 0.34); line(w * 0.34, h * 0.34, w * 0.52, h * 0.58);
    line(w * 0.52, h * 0.58, w * 0.72, h * 0.28); line(w * 0.72, h * 0.28, w * 0.94, h * 0.78);
    line(w * 0.08, h * 0.78, w * 0.94, h * 0.78);
    line(w * 0.62, h * 0.66, w * 0.70, h * 0.54); line(w * 0.70, h * 0.54, w * 0.78, h * 0.66); line(w * 0.64, h * 0.66, w * 0.64, h * 0.78); line(w * 0.76, h * 0.66, w * 0.76, h * 0.78);
  } else {
    const rect = (x, y, rw, rh) => { line(x, y, x + rw, y); line(x + rw, y, x + rw, y + rh); line(x + rw, y + rh, x, y + rh); line(x, y + rh, x, y); };
    rect(w * 0.22, h * 0.22, w * 0.2, h * 0.58);
    rect(w * 0.56, h * 0.12, w * 0.22, h * 0.68);
    line(w * 0.12, h * 0.8, w * 0.9, h * 0.8);
  }
  return pts;
}
// 临摹评分：覆盖率(recall) × 精确率(precision) 的 F1，再乘偏离惩罚。
// 笔迹先按 18px 网格去重，涂满整张/反复描边都刷不高精确率；正常沿虚线临摹仍可高分。
function paintScore(guide, strokes) {
  const cells = new Map();
  for (const p of strokes) {
    const k = Math.floor(p[0] / 18) + ',' + Math.floor(p[1] / 18);
    if (!cells.has(k)) cells.set(k, p);
  }
  const pts = [...cells.values()];
  if (!pts.length || !guide.length) return 0;
  let covered = 0;
  for (const [gx, gy] of guide) {
    if (pts.some(([x, y]) => Math.hypot(x - gx, y - gy) < 34)) covered++;
  }
  const recall = covered / guide.length;
  let within = 0, stray = 0;
  for (const [x, y] of pts) {
    let d = Infinity;
    for (const [gx, gy] of guide) d = Math.min(d, Math.hypot(x - gx, y - gy));
    if (d <= 30) within++;
    if (d > 52) stray++;
  }
  const precision = within / pts.length;
  const strayRatio = stray / pts.length;
  const f1 = (precision + recall) > 0 ? 2 * precision * recall / (precision + recall) : 0;
  return Math.max(0, Math.min(100, Math.round(100 * f1 * (1 - 0.4 * strayRatio))));
}
function startPaintGame() {
  if (!checkEnergy(6)) return;
  startClaimGame('paint');
  clearActiveTimer();
  const mg = $('minigame');
  const target = PAINT_TARGETS[Math.floor(Math.random() * PAINT_TARGETS.length)];
  mg.innerHTML = `
    <div class="mg-title">🎨 太平街画室 · 临摹《${target.name}》</div>
    <div class="mg-sub">${target.hint}，画完点「完成评分」</div>
    <canvas id="paint-canvas" width="640" height="560"></canvas>
    <div style="display:flex;gap:10px;width:100%;margin-top:14px">
      <button class="btn-ghost" id="paint-clear" style="flex:1">🧽 重画</button>
      <button class="btn-big" id="paint-done" style="flex:2">✅ 完成评分</button>
    </div>`;
  mg.classList.remove('hidden');
  const canvas = $('paint-canvas'), ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const guide = paintTargetPoints(target.id, W, H);
  const strokes = [];
  const drawGuide = () => {
    ctx.fillStyle = '#fffdf5'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,138,60,.9)';
    guide.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); });
    ctx.font = '44px sans-serif'; ctx.fillText(target.icon, W - 70, 58);
  };
  drawGuide();
  let drawing = false;
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H];
  };
  canvas.addEventListener('pointerdown', e => { drawing = true; canvas.setPointerCapture(e.pointerId); const p = pos(e); strokes.push(p); });
  canvas.addEventListener('pointermove', e => {
    if (!drawing) return;
    const p = pos(e), prev = strokes[strokes.length - 1] || p;
    strokes.push(p);
    ctx.strokeStyle = '#1e3a5f'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
  });
  const stop = () => { drawing = false; };
  canvas.addEventListener('pointerup', stop);
  canvas.addEventListener('pointercancel', stop);
  let paintDone = false;
  $('paint-clear').onclick = () => { if (!paintDone) { strokes.length = 0; drawGuide(); } };
  $('paint-done').onclick = () => {
    if (paintDone) return;
    if (strokes.length < 12) return toast('🎨 先沿虚线画几笔再评分哦');
    paintDone = true;
    const score = paintScore(guide, strokes);
    drainNeeds(6); addXP(10 + Math.round(score / 4));
    if (score >= 60) addFame(Math.round(score / 8), '画作被游客围观');
    const stars = score >= 75 ? 3 : score >= 48 ? 2 : 1;
    showResult(stars, applyPayBonus(Math.round(10 + score * 0.45), 'photo'),
      `🖼️ 《${target.name}》临摹评分 ${score} 分${score >= 75 ? '，画室老板要收藏！' : score >= 48 ? '，很有长沙味！' : '，继续练笔'}`,
      null, startPaintGame);
  };
}
const SCENE_GAMES = [
  { id: 'poem', icon: '🏮', name: '杜甫江阁 · 对诗接句', desc: '和江阁博主对诗，答对赚钱涨人气', start: startPoemGame, district: 'xihu' },
  { id: 'dice', icon: '🎲', name: '解放西酒吧 · 摇骰子', desc: '和老板比大小，三局两胜免单', start: startDiceGame, district: 'jiefangxi' },
  { id: 'paint', icon: '🎨', name: '太平街画室 · 临摹画画', desc: '临摹橘子洲/岳麓山/IFS，评分领奖', start: startPaintGame, district: 'taiping' }
];


// ===== 💬 问答 NPC：老长沙本地人（预设问答树，无自由输入，天然过敏感词）=====
// 店名/地名仅作本地生活介绍，非官方合作或代言
const NPC_QA = [
  { id: 'food', icon: '🍜', name: '长沙有什么好吃的？', items: [
    { q: '第一次来长沙，先喝什么？', a: '先来一杯茶颜悦色的幽兰拿铁，太平老街、五一广场到处有店，排队时先在小程序点单。喝完去坡子街吃臭豆腐，外焦里嫩配辣椒萝卜。', target: { type: 'district', id: 'taiping', label: '飞到太平老街' } },
    { q: '想吃正宗湘菜去哪？', a: '笨萝卜浏阳菜馆性价比高，酸菜炒粉皮、醋蒸鸡必点，就是排队久，建议错峰。想吃小龙虾去超级文和友，海信广场里复古老长沙街景，拍照吃饭两不误。', target: { type: 'spot', id: 'spot_benluobo', label: '飞到笨萝卜排队点' } },
    { q: '夜宵去哪条街？', a: '南门口小吃夜市是本地人私藏：刮凉粉、紫苏桃子姜、炸串。坡子街火宫殿一带游客多但热闹，解放西越夜越嗨。', target: { type: 'spot', id: 'spot_nanmenkou', label: '飞到南门口夜市' } },
    { q: '米粉哪家强？', a: '长沙人早上嗦粉：公交新村粉店的雪里蕻牛肉粉、李易面馆的麻辣鸭子面都是老口子推荐。记得加个煎蛋，配一杯豆浆。', target: { type: 'district', id: 'pozi', label: '飞到坡子街嗦粉' } }
  ] },
  { id: 'play', icon: '🎡', name: '长沙有什么好玩的？', items: [
    { q: '必打卡地标是哪？', a: '橘子洲头看青年毛泽东雕塑，傍晚去最美，湘江晚风配落日。五一广场 IFS 7 楼有 KAWS 雕塑，黄兴铜像就在步行街北口。', target: { type: 'district', id: 'juzizhou', label: '飞到橘子洲头' } },
    { q: '想逛老街去哪？', a: '太平老街看古风牌坊和贾谊故居，潮宗街麻石路适合喝咖啡，白果园、丰盈西里是 Citywalk 宝藏小巷，涂鸦墙很出片。', target: { type: 'spot', id: 'spot_baiguoyuan', label: '飞到白果园老巷' } },
    { q: '岳麓山怎么玩？', a: '从南门进，先逛岳麓书院，再去爱晚亭看红枫，最后登云麓宫俯瞰湘江。山脚湖南大学小吃街别错过。', target: { type: 'district', id: 'yuelu', label: '飞到岳麓山' } },
    { q: '晚上去哪看江景？', a: '杜甫江阁临江而立，夜里亮灯绝美；湘江观景栈道吹晚风看游船，橘子洲大桥夜景也是一绝。', target: { type: 'district', id: 'xihu', label: '飞到杜甫江阁' } }
  ] },
  { id: 'guide', icon: '🧭', name: '本地攻略', items: [
    { q: '在长沙怎么出行最方便？', a: '地铁 1、2 号线在五一广场换乘，去哪都方便。橘子洲建议坐小火车，步行全程太远。夏天出门带伞，长沙天气说变就变。', target: { type: 'spot', id: 'spot_metro', label: '飞到五一广场地铁口' } },
    { q: '什么时候来长沙最好？', a: '春秋最舒服；夏天是火炉但夜生活最旺，冬天湿冷。节假日五一广场人山人海，热门店提前取号，错峰吃饭。', target: { type: 'district', id: 'wuyi', label: '飞到五一广场' } },
    { q: '长沙话怎么打招呼？', a: '“恰饭不咯”是吃了吗，“霸得蛮”是吃得苦、耐得烦，“要得”是好的。跟老板娘砍价先夸一句，价格好商量。', target: { type: 'district', id: 'jiefangxi', label: '飞到解放西练口语' } }
  ] },
  { id: 'money', icon: '💰', name: '游戏赚钱技巧', items: [
    { q: '新手怎么快速赚钱？', a: '先跟新手任务送外卖，再去景点打卡盖章（集齐 7 枚奖 300 游戏币）。攒够 200 就在五一广场摆摊开店，挂机自动赚钱。', target: { type: 'district', id: 'wuyi', label: '飞到五一广场接单' } },
    { q: '开店怎么选址定价？', a: '五一广场人流最大但租金贵，蔡锷路社区租金便宜客流稳。库存别断货，低价走量适合摆摊，高价精品适合奶茶店，记得升级店铺。', target: { type: 'biz', label: '打开开店经营' } },
    { q: '每个街区的游戏一样吗？', a: '不一样！五一送外卖、太平街摇奶茶、坡子街炸臭豆腐、IFS 做穿搭买手、解放西调酒、橘子洲放烟花、潮宗街冲咖啡、杜甫江阁旅拍、岳麓山当导游。解锁新街区就有新玩法。', target: { type: 'district', id: 'taiping', label: '飞到太平老街看看' } },
    { q: '怎么冲长沙首富？', a: '打工+开店+买房收租三条腿走路，房价涨时卖房、跌时出租。登顶首富榜有每日红包、免费包屏和专属灯光秀。', target: { type: 'rich', label: '看看首富榜' } }
  ] }
];
const DAILY_QUIZ = [
  { q: '橘子洲头青年毛泽东雕塑高多少米？', opts: ['32 米', '18 米', '50 米'], a: '32 米' },
  { q: '爱晚亭的名字出自哪句诗？', opts: ['停车坐爱枫林晚', '霜叶红于二月花前一句', '两个都是'], a: '两个都是' },
  { q: '长沙地铁 1、2 号线在哪里换乘？', opts: ['五一广场站', '橘子洲站', '岳麓山站'], a: '五一广场站' },
  { q: '“恰饭不咯”是什么意思？', opts: ['吃饭了吗', '好吃吗', '多少钱'], a: '吃饭了吗' },
  { q: '岳麓书院位于哪座山脚下？', opts: ['岳麓山', '韶山', '衡山'], a: '岳麓山' },
  { q: '长沙的母亲河是？', opts: ['湘江', '长江', '资江'], a: '湘江' },
  { q: 'IFS 国金中心楼顶的雕塑出自哪位艺术家之手？', opts: ['KAWS', '草间弥生', '村上隆'], a: 'KAWS' }
];
function npcTargetAction(target) {
  if (!target) return '';
  return `<button class="btn-big" id="npc-go">📍 ${target.label}</button>`;
}
function bindNpcTarget(body, target) {
  const btn = body.querySelector('#npc-go');
  if (!btn || !target) return;
  btn.onclick = () => {
    closeSheet();
    if (target.type === 'biz') return openBizSheet();
    if (target.type === 'rich') return openRichBoardSheet();
    if (target.type === 'spot') {
      const sp = TOURIST_SPOTS.find(x => x.id === target.id);
      if (sp) flyToPin(sp.id, sp.x, sp.z, () => openTouristSpotSheet(sp));
      return;
    }
    const d = DISTRICTS.find(x => x.id === target.id);
    if (d) flyToPin(d.id, d.x, d.z, () => { if (!S.unlocked.includes(d.id) && !d.isHousing) tryUnlockDistrict(d); else if (d.id === 'wuyi') openWuyiHub(); else if (d.isHousing) openHouseSheet(); else launchDistrictJob(d); });
  };
}
function openNpcQaSheet() {
  const today = new Date().toDateString();
  const quizDone = S.qaDay === today;
  openSheet(`
    <div class="npc-head"><div class="npc-avatar">🧓</div>
      <div><div class="npc-name">老长沙 · 本地通</div><div class="npc-role">在五一广场住了大半辈子，问我准没错</div></div></div>
    <div class="speech">满哥/妹陀，恰饭不咯？想吃好的、玩好的，还是想在长沙搞钱？点下面问我，我给你指路，还能直接飞过去。</div>
    <div class="btn-col">
      ${NPC_QA.map(c => `<button class="btn-ghost" data-qa-cat="${c.id}">${c.icon} ${c.name}</button>`).join('')}
      <button class="btn-big" id="npc-quiz" ${quizDone ? 'disabled' : ''}>🎁 ${quizDone ? '今日答题奖励已领，明天再来' : '每日答题：答对奖 30 游戏币 + 人气'}</button>
    </div>
    <div style="margin-top:10px;font-size:11px;color:#94a3b8">店名地名仅作本地生活介绍，非官方合作。</div>`,
    body => {
      body.querySelectorAll('[data-qa-cat]').forEach(b => b.onclick = () => openNpcQaCategory(b.dataset.qaCat));
      const quizBtn = body.querySelector('#npc-quiz');
      if (quizBtn && !quizDone) quizBtn.onclick = openDailyQuiz;
    });
}
function openNpcQaCategory(catId) {
  const cat = NPC_QA.find(c => c.id === catId) || NPC_QA[0];
  openSheet(`
    <div class="sheet-title">${cat.icon} ${cat.name}</div>
    <div class="btn-col">
      ${cat.items.map((it, i) => `<button class="btn-ghost" data-qa-item="${i}">💬 ${it.q}</button>`).join('')}
      <button class="btn-ghost" id="npc-back">← 返回问老长沙</button>
    </div>`,
    body => {
      body.querySelector('#npc-back').onclick = openNpcQaSheet;
      body.querySelectorAll('[data-qa-item]').forEach(b => b.onclick = () => openNpcQaAnswer(cat, cat.items[+b.dataset.qaItem]));
    });
}
function openNpcQaAnswer(cat, item) {
  openSheet(`
    <div class="npc-head"><div class="npc-avatar">🧓</div>
      <div><div class="npc-name">老长沙</div><div class="npc-role">${cat.icon} ${cat.name}</div></div></div>
    <div class="speech"><b>问：${item.q}</b><br><br>${item.a}</div>
    <div class="btn-col">
      ${npcTargetAction(item.target)}
      <button class="btn-ghost" id="npc-more">💬 再问一个</button>
    </div>`,
    body => {
      bindNpcTarget(body, item.target);
      body.querySelector('#npc-more').onclick = () => openNpcQaCategory(cat.id);
    });
}
function openDailyQuiz() {
  const dayIdx = Math.floor(Date.now() / 86400000) % DAILY_QUIZ.length;
  const quiz = DAILY_QUIZ[dayIdx];
  const opts = [...quiz.opts].sort(() => Math.random() - 0.5);
  openSheet(`
    <div class="sheet-title">🎁 每日答题 · 长沙小知识</div>
    <div class="speech"><b>${quiz.q}</b><br>答对奖 30 游戏币 + 8 人气，每天一次。</div>
    <div class="btn-col">
      ${opts.map(o => `<button class="btn-ghost" data-quiz="${o}">${o}</button>`).join('')}
    </div>`,
    body => body.querySelectorAll('[data-quiz]').forEach(b => b.onclick = () => {
      S.qaDay = new Date().toDateString();
      if (b.dataset.quiz === quiz.a) {
        addFame(8, '每日答题');
        addMoney(30);
        toast('🎉 答对啦！30 游戏币 + 8 人气到账');
      } else {
        toast(`😅 答错啦，正确答案是「${quiz.a}」，明天再来`);
      }
      save(); refresh(); openNpcQaSheet();
    }));
}

// ===== 🎓 新手引导任务链：一步步熟悉游戏（可跳过 / 可重玩，进度存档）=====
const TUT_STEPS = [
  { id: 'work', icon: '🛵', title: '先找强哥送第一单', text: '只看一个目标：点地图上高亮的「五一广场」气泡找强哥，接单后连点/长按把外卖送到黄兴铜像。地图可拖动缩放，先赚钱再逛城。', chip: '🎓 1/6 点五一广场找强哥送第一单' },
  { id: 'stamp', icon: '🚇', title: '去五一广场地铁口打卡', text: '第一单送完，再去地铁口：点高亮的「五一广场地铁口」气泡（点不到就点边缘指示飞过去），再点「📸 打卡盖章」赚钱涨心情。', chip: '🎓 2/6 点地铁口气泡打卡盖章' },
  { id: 'unlock', icon: '🧋', title: '攒钱解锁太平老街', text: '攒够 ¥180 点「太平老街」解锁摇奶茶。钱不够时点目标条，会列出赚钱入口和收益；解锁后直接开工。', chip: '🎓 3/6 攒 ¥180 解锁太平老街' },
  { id: 'emote', icon: '😊', title: '和全城玩家互动', text: '点顶部「😊 互动」发个表情，你的头顶会冒气泡，同屏真人玩家都看得到；也可以点「📻 广播」发全城弹幕。', chip: '🎓 4/6 选一个表情发出去' },
  { id: 'rich', icon: '🏆', title: '看看首富榜和大屏', text: '点顶部「🏆 首富榜」看看谁最有钱。冲到第 1 名，你的名字和宣言会霸占五一广场、IFS 的 3D 巨幕广告牌！', chip: '🎓 5/6 看完首富榜，点这里下一步 →' },
  { id: 'reward', icon: '🎁', title: '新手任务完成！', text: '你已经会赚钱、打卡、解锁、互动了。接下来还债、买房、开店，冲击长沙首富！', chip: '' }
];
let tutActive = false, tutRichOpened = false, tutTimer = null, tutDragStart = null, tutRaf = null, tutEdgeTarget = null;

function tutState() {
  if (!S.tutorial || typeof S.tutorial !== 'object') S.tutorial = { step: 0, done: false, skipped: false, rewarded: false };
  return S.tutorial;
}
function tutEnsureDom() {
  if ($('tutorial-card')) return;
  const card = document.createElement('div');
  card.id = 'tutorial-card'; card.className = 'hidden';
  card.innerHTML = `
    <div class="tut-head"><span class="tut-kicker">🎓 新手任务</span><span class="tut-count" id="tut-count"></span></div>
    <div class="tut-bar"><i id="tut-bar-fill"></i></div>
    <div class="tut-title" id="tut-title"></div>
    <div class="tut-text" id="tut-text"></div>
    <button class="btn-big tut-claim hidden" id="tut-claim"></button>
    <div class="tut-actions">
      <button class="tut-link" id="tut-skip-step">跳过这步</button>
      <button class="tut-link" id="tut-skip-all">关闭引导</button>
    </div>`;
  $('phone').appendChild(card);
  const chip = document.createElement('button');
  chip.id = 'tutorial-chip'; chip.className = 'hidden';
  $('phone').appendChild(chip);
  const arrow = document.createElement('div');
  arrow.id = 'tut-arrow'; arrow.className = 'hidden';
  arrow.innerHTML = '<span>▼</span>';
  $('phone').appendChild(arrow);
  const ring = document.createElement('div');
  ring.id = 'tut-ring'; ring.className = 'hidden';
  $('phone').appendChild(ring);
  const edge = document.createElement('button');
  edge.id = 'tut-edge'; edge.className = 'hidden';
  edge.innerHTML = '<span id="tut-edge-arrow">➤</span><span id="tut-edge-text">目标在这边 · 点我飞过去</span>';
  $('phone').appendChild(edge);
  edge.onclick = () => {
    if (!tutEdgeTarget) return;
    const target = tutEdgeTarget;
    flyToPin(target.id, target.x, target.z, () => {
      if (target.id === 'wuyi') openWuyiHub();
      else if (target.id === 'taiping') tryUnlockDistrict(DISTRICTS.find(x => x.id === 'taiping'));
      else { const sp = TOURIST_SPOTS.find(x => x.id === target.id); if (sp) openTouristSpotSheet(sp); }
    });
  };
  $('tut-skip-step').onclick = () => tutAdvance(true);
  $('tut-skip-all').onclick = () => {
    tutState().skipped = true; tutActive = false; save(); tutRender();
    toast('🎓 已关闭新手引导，点右下角 🎓 或「出身」里可随时重玩');
  };
  $('tut-claim').onclick = tutClaim;
  chip.onclick = () => {
    const cur = TUT_STEPS[tutState().step];
    if (cur && cur.id === 'rich' && tutRichOpened) closeSheet();
  };
  document.addEventListener('pointerdown', e => {
    if (e.target.closest && e.target.closest('#world-viewport') && !e.target.closest('button')) {
      tutDragStart = { x: e.clientX, y: e.clientY };
    }
  }, true);
  document.addEventListener('pointermove', e => {
    if (tutDragStart && Math.hypot(e.clientX - tutDragStart.x, e.clientY - tutDragStart.y) > 56) {
      tutDragStart = null; tutEvent('drag');
    }
  }, true);
  const clearDrag = () => { tutDragStart = null; };
  document.addEventListener('pointerup', clearDrag, true);
  document.addEventListener('pointercancel', clearDrag, true);
}
function tutStampSpot() {
  const metro = TOURIST_SPOTS.find(sp => sp.id === 'spot_metro');
  if (metro && !S.stamps.includes(metro.id)) return metro;
  return TOURIST_SPOTS.find(sp => !S.stamps.includes(sp.id)) || metro || TOURIST_SPOTS[0];
}
function tutTargetPinInfo() {
  const cur = TUT_STEPS[tutState().step];
  if (!cur || isBusyUi()) return null; // 小游戏/结算/弹窗期间暂停箭头
  if (cur.id === 'stamp' && !document.querySelector('#sp-stamp, #sp-revisit')) {
    const sp = tutStampSpot();
    return sp ? { id: sp.id, x: sp.x, z: sp.z, label: sp.name } : null;
  }
  if (cur.id === 'work') {
    const d = DISTRICTS.find(x => x.id === 'wuyi');
    return d ? { id: d.id, x: d.x, z: d.z, label: '五一广场 · 强哥' } : null;
  }
  if (cur.id === 'unlock') {
    const d = DISTRICTS.find(x => x.id === 'taiping');
    return d ? { id: d.id, x: d.x, z: d.z, label: '太平老街' } : null;
  }
  return null;
}
function tutPlaceMarkers() {
  const arrow = $('tut-arrow'), ring = $('tut-ring'), edge = $('tut-edge');
  if (!arrow || !ring || !edge) return;
  const hideAll = () => { arrow.classList.add('hidden'); ring.classList.add('hidden'); edge.classList.add('hidden'); tutEdgeTarget = null; };
  if (!tutActive || isBusyUi()) return hideAll();
  const cur = TUT_STEPS[tutState().step];
  if (!cur) return hideAll();
  const phone = $('phone').getBoundingClientRect();
  const placeArrowRing = (cx, topY, ringCx, ringCy, ringW, ringH) => {
    edge.classList.add('hidden'); tutEdgeTarget = null;
    arrow.classList.remove('hidden');
    arrow.style.left = cx + 'px'; arrow.style.top = topY + 'px';
    ring.classList.remove('hidden');
    ring.style.left = (ringCx - ringW / 2) + 'px'; ring.style.top = (ringCy - ringH / 2) + 'px';
    ring.style.width = ringW + 'px'; ring.style.height = ringH + 'px';
  };
  const pinInfo = tutTargetPinInfo();
  if (pinInfo) {
    const el = document.querySelector(`.pin3d[data-pin-id="${pinInfo.id}"]`);
    const r = el ? el.getBoundingClientRect() : null;
    const onScreen = r && el.style.visibility !== 'hidden' && r.width > 0 &&
      r.right > phone.left + 16 && r.left < phone.right - 16 &&
      r.top > phone.top + 196 && r.bottom < phone.bottom - 196;
    if (onScreen) {
      const cx = r.left - phone.left + r.width / 2;
      placeArrowRing(cx, r.top - phone.top - 4, cx, r.top - phone.top + 15, 52, 52);
      return;
    }
    // 目标不在屏幕内：边缘方向指示，点一下相机飞过去
    arrow.classList.add('hidden'); ring.classList.add('hidden');
    const anchor = (world3d && world3d.pinAnchors) ? world3d.pinAnchors.find(p => p.id === pinInfo.id) : null;
    let dx = 1, dy = 0;
    if (anchor && Number.isFinite(anchor.sx)) {
      dx = anchor.sx - phone.width / 2; dy = anchor.sy - phone.height / 2;
      if (anchor.behind) { dx = -dx; dy = -dy; }
    }
    const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
    const ex = Math.max(86, Math.min(phone.width - 86, phone.width / 2 + dx * (phone.width / 2 - 86)));
    const ey = Math.max(236, Math.min(phone.height - 236, phone.height / 2 + dy * (phone.height / 2 - 236)));
    edge.classList.remove('hidden');
    edge.style.left = ex + 'px'; edge.style.top = ey + 'px';
    const ea = $('tut-edge-arrow');
    if (ea) ea.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
    const et = $('tut-edge-text');
    if (et) et.textContent = `${pinInfo.label}在这边 · 点我飞过去`;
    tutEdgeTarget = pinInfo;
    return;
  }
  const target = tutTarget();
  if (!target) return hideAll();
  const r = target.getBoundingClientRect();
  if (!r.width) return hideAll();
  const cx = r.left - phone.left + r.width / 2;
  const cy = r.top - phone.top + r.height / 2;
  placeArrowRing(cx, r.top - phone.top - 4, cx, cy, r.width + 16, r.height + 16);
}
function tutLoop() {
  if (!tutActive) { tutRaf = null; tutPlaceMarkers(); return; }
  tutPlaceMarkers();
  tutRaf = requestAnimationFrame(tutLoop);
}
function tutVisiblePin(sel) {
  const phone = $('phone').getBoundingClientRect();
  for (const el of document.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.right > phone.left + 8 && r.left < phone.right - 8 && r.bottom > phone.top + 90 && r.top < phone.bottom - 90) return el;
  }
  return null;
}
function tutTarget() {
  const cur = TUT_STEPS[tutState().step];
  if (!cur) return null;
  const sheetOpen = !$('sheet-mask').classList.contains('hidden');
  if (isBusyUi() && !sheetOpen) return null;
  switch (cur.id) {
    case 'stamp': return document.querySelector('#sp-stamp, #sp-revisit') || document.querySelector(`.pin3d[data-pin-id="${tutStampSpot().id}"]`);
    case 'work': return document.querySelector('#sheet-body button[data-i="0"]') || document.querySelector('.pin3d[data-pin-id="wuyi"]');
    case 'unlock': return document.querySelector('#sheet-body button[data-i="0"]') || document.querySelector('.pin3d[data-pin-id="taiping"]') || $('goalbar');
    case 'emote': return document.querySelector('#sheet-body .emote-btn, #btn-send-radio') || $('pill-emote');
    case 'rich': return sheetOpen ? null : $('pill-rich');
    case 'reward': return $('tut-claim');
    default: return null;
  }
}
function tutSync() {
  // 📱 UI 瘦身：引导进行中给 body 打标记，CSS 据此隐藏新手目标大卡（二选一不叠加）
  document.body.classList.toggle('ui-tutorial-active', !!tutActive);
  tutEnsureDom();
  const card = $('tutorial-card'), chip = $('tutorial-chip'), hand = $('guide-hand');
  document.querySelectorAll('.tut-highlight').forEach(el => el.classList.remove('tut-highlight'));
  if (!tutActive) { card.classList.add('hidden'); chip.classList.add('hidden'); hand.classList.add('hidden'); return; }
  const cur = TUT_STEPS[tutState().step];
  if (!cur) { card.classList.add('hidden'); chip.classList.add('hidden'); hand.classList.add('hidden'); return; }
  const sheetOpen = !$('sheet-mask').classList.contains('hidden');
  const mgOpen = !$('minigame').classList.contains('hidden');
  const covered = sheetOpen || mgOpen;
  card.classList.toggle('hidden', covered);
  chip.classList.add('hidden'); // 单主线：弹窗/小游戏期间不叠加提示条，回地图再显示任务卡
  hand.classList.add('hidden');
  hand.classList.remove('tut-hand-drag');
  if (!covered) {
    const target = tutTarget();
    if (target) target.classList.add('tut-highlight');
  }
  tutPlaceMarkers();
}
function tutRender() {
  tutEnsureDom();
  const t = tutState(), cur = TUT_STEPS[t.step];
  if (tutActive && cur) {
    $('tut-count').textContent = `第 ${t.step + 1} / ${TUT_STEPS.length} 步`;
    $('tut-bar-fill').style.width = ((t.step + 1) / TUT_STEPS.length * 100) + '%';
    $('tut-title').textContent = `${cur.icon} ${cur.title}`;
    $('tut-text').textContent = (cur.id === 'reward' && t.rewarded)
      ? '你已经领过新手礼包啦，这次是复习一遍。接下来攒钱解锁太平老街、还债买房，冲击长沙首富！'
      : cur.text;
    const claim = $('tut-claim');
    claim.classList.toggle('hidden', cur.id !== 'reward');
    claim.textContent = t.rewarded ? '知道了，开始冲首富 →' : '🎁 领取新手礼包 ¥88 · 体力心情回满';
    $('tut-skip-step').classList.toggle('hidden', cur.id === 'reward');
  }
  tutSync();
}
function tutEnterStep() {
  const cur = TUT_STEPS[tutState().step];
  if (!cur || !world3d) return;
  try {
    if (cur.id === 'unlock' && S.unlocked.includes('taiping')) { setTimeout(() => tutAdvance(false), 300); return; }
    const info = tutTargetPinInfo();
    if (info) flyToPin(info.id, info.x, info.z, null); // 只居中缩小，不自动开面板打断
  } catch (e) { /* 镜头定位失败不挡引导 */ }
}
function tutAdvance(skippedStep) {
  const t = tutState();
  if (!tutActive || t.step >= TUT_STEPS.length - 1) return;
  t.step++; tutRichOpened = false; save();
  if (!skippedStep && sfx.pop) sfx.pop();
  tutRender(); tutEnterStep();
  const cur = TUT_STEPS[t.step];
  if (cur) toast(skippedStep ? `🎓 已跳过，下一步：${cur.title}` : `✅ 完成！下一步：${cur.title}`);
}
function tutEvent(name) {
  if (!tutActive) return;
  const cur = TUT_STEPS[tutState().step];
  if (!cur) return;
  if (name === 'rich-open') { if (cur.id === 'rich') { tutRichOpened = true; tutSync(); } return; }
  const map = { stamp: 'stamp', work: 'work', unlock: 'unlock', emote: 'emote' };
  if (map[name] === cur.id) setTimeout(() => tutAdvance(false), name === 'work' ? 650 : 380);
}
function tutSheetClosed() {
  if (!tutActive) return;
  const cur = TUT_STEPS[tutState().step];
  if (cur && cur.id === 'rich' && tutRichOpened) setTimeout(() => tutAdvance(false), 250);
  else tutSync();
}
function tutClaim() {
  const t = tutState();
  t.done = true; t.skipped = false; tutActive = false;
  if (!t.rewarded) {
    t.rewarded = true;
    S.energy = Math.min(100, S.energy + 30);
    S.mood = Math.min(100, (S.mood ?? 85) + 20);
    addXP(50);
    post('完成新手任务，领到 ¥88 新手礼包，正式开启长沙人生！🎓');
    addMoney(88);
    toast('🎉 新手礼包到账 ¥88！体力 +30、心情 +20');
  } else {
    toast('🎓 引导完成，冲长沙首富去吧！');
  }
  save(); refresh(); tutRender();
}
function startTutorial(restart) {
  tutEnsureDom();
  const t = tutState();
  if (restart) { t.step = 0; t.done = false; t.skipped = false; }
  if (t.step >= TUT_STEPS.length) t.step = 0;
  tutActive = true; tutRichOpened = false; save();
  if (!tutTimer) tutTimer = setInterval(tutSync, 450);
  if (!tutRaf) tutRaf = requestAnimationFrame(tutLoop);
  tutRender(); tutEnterStep();
}
function maybeStartTutorial() {
  const t = tutState();
  if (!t.done && !t.skipped) startTutorial(false);
}

// ===== 出身卡渲染与复制 =====
function renderFateCardHtml(f) {
  return `<div class="fate-kicker">CHANGSHA LIFE · 终身出身鉴定书</div><div class="fate-emoji">${f.emoji}</div><div class="fate-title">${esc(S.name)} · ${f.title}</div><div class="fate-prob">${f.prob}</div><div class="fate-stats"><div class="fate-stat">初始现金<b>¥${f.money}</b></div><div class="fate-stat">初始负债<b style="color:${f.debt ? '#dc2626' : '#16a34a'}">${f.debt ? '¥' + f.debt : '无债'}</b></div><div class="fate-stat">周六房租<b>${f.rent ? '¥' + f.rent + '/周' : '免租'}</b></div><div class="fate-stat">改命机会<b>终身一次</b></div></div><div class="fate-desc">${f.desc}</div>`;
}
function copyFateShare() {
  const f = FATES[S.fateId || 'poor'];
  const txt = `我在《长沙人生》抽中【${f.title}】（${f.prob}）！现金¥${f.money}、负债¥${f.debt}，重开也改不了命，快来五一广场测测你的出身签！`;
  if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => toast('📋 已复制出身文案，快去晒朋友圈！')).catch(() => toast(txt));
  else toast('📋 截屏这张鉴定书就能发朋友圈！');
}

// ===== 按钮绑定 =====
$('btn-finance').onclick = openFinanceSheet;
$('btn-debt').onclick = openFinanceSheet;
$('pill-rich').onclick = openRichBoardSheet;
if ($('btn-biz')) $('btn-biz').onclick = () => { sfx.click(); openBizSheet(); };
if ($('btn-guide')) $('btn-guide').onclick = () => { closeSheet(); startTutorial(true); toast('🎓 新手引导开始，跟着底部卡片一步步来'); };
$('pill-radio').onclick = openRadioSheet;
$('pill-sea').onclick = () => { if (world3d) world3d.focusPoint(-46, -15); openSeaPlotSheet('sea_0_0'); };
$('pill-home').onclick = openHouseSheet;
if ($('pill-invite')) $('pill-invite').onclick = openInviteSheet;
if ($('pill-emote')) $('pill-emote').onclick = openEmoteSheet;
if ($('pill-checkin')) $('pill-checkin').onclick = openCheckinSheet;
if ($('btn-sfx')) {
  $('btn-sfx').textContent = sfx.isMuted() ? '🔇' : '🔊';
  $('btn-sfx').onclick = () => {
    const m = sfx.toggleMute();
    $('btn-sfx').textContent = m ? '🔇' : '🔊';
    toast(m ? '🔇 音效已静音' : '🔊 音效已开启');
  };
}
$('btn-juzizhou').onclick = () => { sfx.click(); const d = DISTRICTS.find(x => x.id === 'juzizhou'); if (d && world3d) world3d.focusPoint(d.x, d.z); };
$('btn-recenter').onclick = () => { sfx.click(); if (world3d) { world3d.focusPoint(2, 12); world3d.desiredYaw = -0.32; world3d.desiredZoom = 0.96; } };
$('btn-zoom-in').onclick = () => { if (world3d) world3d.zoomBy(-0.22); };
$('btn-zoom-out').onclick = () => { if (world3d) world3d.zoomBy(0.22); };
$('btn-orbit-left').onclick = () => { if (world3d) world3d.orbitBy(-Math.PI / 6); };
$('btn-orbit-right').onclick = () => { if (world3d) world3d.orbitBy(Math.PI / 6); };
$('btn-lighting').onclick = () => {
  const order = ['auto', 'dawn', 'day', 'sunset', 'twilight'];
  const cur = order.indexOf(S.lightingPref || 'auto');
  S.lightingPref = order[(cur + 1) % order.length];
  refresh();
};
$('goalbar').onclick = () => {
  const g = GOALS[Math.min(S.step, GOALS.length - 1)];
  const d = DISTRICTS.find(x => x.id === (g.focus || 'wuyi'));
  if (!d) return;
  if (S.step === 2 && d.id === 'taiping' && !S.unlocked.includes('taiping')) return tryUnlockDistrict(d);
  if (S.step >= 3) return openRichBoardSheet();
  flyToPin(d.id, d.x, d.z, () => { if (d.id === 'wuyi') openWuyiHub(); });
};

document.querySelectorAll('.bottomnav button').forEach(b => b.onclick = () => {
  const n = b.dataset.nav;
  if (n === 'center') { if (world3d) world3d.focusPoint(8, 6); return; }
  if (n === 'jobs') {
    openSheet(`<div class="sheet-title">💼 全长沙职业与开店经营</div>
      <div class="btn-col" style="margin-bottom:10px">
        <button class="btn-big" id="jobs-biz">🏪 开店经营：摆摊 / 奶茶店 / 小吃店 / 网约车 / 直播（挂机赚钱）</button>
      </div>
      <div class="item-row"><div class="item-emoji">🧓</div><div class="item-info"><div class="item-name">问老长沙 · 本地通 NPC</div><div class="item-desc">美食/好玩/攻略/赚钱技巧，还能每日答题领奖</div></div><button class="item-btn" id="jobs-npc">去问问</button></div>
      <div class="sheet-title" style="font-size:15px;margin-top:10px">🎭 场景小游戏（地图上紫色气泡也能点）</div>
      ${SCENE_GAMES.map(sg => `<div class="item-row"><div class="item-emoji">${sg.icon}</div><div class="item-info"><div class="item-name">${sg.name}</div><div class="item-desc">${sg.desc}</div></div><button class="item-btn" data-scene="${sg.id}">开玩</button></div>`).join('')}
` +
      DISTRICTS.filter(d => !d.isHousing).map(d => {
        const open = S.unlocked.includes(d.id);
        return `<div class="item-row"><div class="item-emoji">${d.icon}</div><div class="item-info"><div class="item-name">${d.jobName}</div><div class="item-desc">${d.name} · 基础 ¥${d.payBase}</div></div><button class="item-btn" data-id="${d.id}">${open ? '飞过去' : `¥${d.cost}`}</button></div>`;
      }).join(''),
      body => {
        const npcBtn = body.querySelector('#jobs-npc');
        if (npcBtn) npcBtn.onclick = openNpcQaSheet;
        const bizBtn = body.querySelector('#jobs-biz');
        if (bizBtn) bizBtn.onclick = openBizSheet;
        body.querySelectorAll('[data-scene]').forEach(b => b.onclick = () => {
          const sg = SCENE_GAMES.find(x => x.id === b.dataset.scene);
          closeSheet(); if (sg) sg.start();
        });
        body.querySelectorAll('.item-btn[data-id]').forEach(btn => btn.onclick = () => {
        const d = DISTRICTS.find(x => x.id === btn.dataset.id);
        closeSheet();
        if (d && !S.unlocked.includes(d.id)) { flyToPin(d.id, d.x, d.z); tryUnlockDistrict(d); }
        else if (d) flyToPin(d.id, d.x, d.z, () => { if (d.id === 'wuyi') openWuyiHub(); else launchDistrictJob(d); });
        if (d && d.id === 'wuyi') tutEvent('job-pick');
        });
      });
  }
  if (n === 'rich') openRichBoardSheet();
  if (n === 'identity') {
    const f = FATES[S.fateId || 'poor'];
    openSheet(`<div class="fate-card ${f.tier}">${renderFateCardHtml(f)}</div><div class="btn-col" style="margin-top:12px"><button class="btn-big" id="s-poster">🖼️ 生成高清战绩海报发微信</button><button class="btn-ghost" id="s-fin">🧾 资产与还债</button><button class="btn-ghost" id="s-savecode">🛟 存档码（换设备恢复）</button><button class="btn-ghost" id="s-guide">🎓 重玩新手引导</button></div>`,
      body => { body.querySelector('#s-poster').onclick = openPosterSheet; body.querySelector('#s-fin').onclick = openFinanceSheet; body.querySelector('#s-savecode').onclick = openSaveCodeSheet; const gb2 = body.querySelector('#s-guide'); if (gb2) gb2.onclick = () => { closeSheet(); startTutorial(true); }; });
  }
  if (n === 'moments') {
    S.unread = 0; refresh();
    openSheet(`<div class="sheet-title">📱 长沙朋友圈</div>` + (S.moments.length ? S.moments.map(m => `<div class="moment"><b>${esc(S.name)}</b>：${esc(m.text)}${m.img && /^data:image\//.test(m.img) ? `<img src="${m.img}">` : ''}<small>${esc(m.time)} · 长沙</small></div>`).join('') : '<div class="empty">包大屏、买房、租湘江格子或解锁街区时会自动发圈</div>'));
  }
});

$('btn-intro').onclick = () => {
  sfx.metro();
  if (S.created && S.fateId) { show('screen-game'); checkSaturdayRent(); ensure3DWorld(); refresh(); syncMpProfile(); bizOfflineSettle(); setTimeout(maybeStartTutorial, 700); }
  else show('screen-create');
};
document.querySelectorAll('.gender-card').forEach(c => c.onclick = () => { document.querySelectorAll('.gender-card').forEach(x => x.classList.remove('selected')); c.classList.add('selected'); S.gender = c.dataset.gender; });
$('btn-draw-fate').onclick = () => {
  S.name = ($('input-name').value || '小湘').trim().slice(0, 6);
  const btn = $('btn-draw-fate'), box = $('create-step-1');
  btn.disabled = true;
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const faces = ['👑 五一拆迁户？', '🎓 岳麓山学霸？', '💼 负债打工人？'];
  let tick = 0;
  if (!reduced) box.classList.add('shuffling');
  const shuffle = setInterval(() => {
    btn.textContent = '🎲 ' + faces[tick++ % faces.length];
    sfx.click();
  }, reduced ? 400 : 115);
  setTimeout(() => {
    clearInterval(shuffle);
    box.classList.remove('shuffling');
    const r = Math.random(), key = r < 0.05 ? 'rich' : (r < 0.20 ? 'mid' : 'poor'), f = FATES[key];
    S.fateId = key; S.money = f.money; S.debt = f.debt; S.rent = f.rent; S.ownsHouse = key === 'rich'; S.created = true;
    post(`进城抽中终身出身签【${f.title}】（${f.prob}）！`, './assets/iso_huangxing.jpg');
    save();
    $('fate-card').className = `fate-card ${f.tier} reveal`; $('fate-card').innerHTML = renderFateCardHtml(f);
    $('create-step-1').classList.add('hidden'); $('create-step-2').classList.remove('hidden');
    sfx.fate(); sfx.stamp();
    if (key === 'rich') coinFly(30);
  }, reduced ? 500 : 1380);
};
$('btn-copy-fate').onclick = openPosterSheet;
$('btn-enter-world').onclick = () => {
  sfx.metro(); show('screen-game'); checkSaturdayRent(); ensure3DWorld(); refresh(); syncMpProfile();
  toast(`欢迎来到 3D 长沙，${S.name}！跟着底部新手任务一步步来，先找强哥送第一单`);
  bizOfflineSettle(); setTimeout(maybeStartTutorial, 700);
  const gb = $('goalbar');
  if (gb) { gb.classList.remove('flash'); void gb.offsetWidth; gb.classList.add('flash'); }
};

setInterval(() => {
  if (S.energy < 100) { S.energy++; $('ui-energy').textContent = S.energy; }
  const rt = realTimeInfo();
  $('ui-clock').textContent = rt.isNightBonus ? `${rt.str} 🔥×1.3` : rt.str;
  save();
}, 30000);

// 长沙街头广播定时飘字
setInterval(() => {
  if (!S.created) return;
  spawnDanmaku(RADIO_FEED[Math.floor(Math.random() * RADIO_FEED.length)], false);
}, 14000);

// 长沙全城突发事件每 75 秒轮换
setInterval(() => {
  currentEvent = CITY_EVENTS[Math.floor(Math.random() * CITY_EVENTS.length)];
  if ($('event-text')) $('event-text').textContent = `${currentEvent.text}（仅对应职业，约75秒轮换）`;
  if (S.created && !isBusyUi()) toast(`📢 全城突发：${currentEvent.text}（仅对应职业收益）`);
}, 75000);

// 五一商圈名下店铺自动分红（每 35 秒结算一次！）
setInterval(() => {
  if (!S.created || !S.shops || !S.shops.length) return;
  const totalDiv = S.shops.reduce((sum, sid) => sum + (PLAYER_SHOPS.find(x => x.id === sid)?.dividend || 0), 0);
  if (totalDiv > 0) {
    S.money += totalDiv;
    sfx.coin();
    toast(`🏪 名下 ${S.shops.length} 家五一商圈店铺自动分红 +¥${totalDiv}！`);
    refresh();
  }
}, 35000);

// 湘江江景大平层自动收租（每 45 秒 +¥45）
setInterval(() => {
  if (S.created && (S.houseLevel || 0) >= 2) {
    S.money += 45;
    toast('🏢 湘江江景大平层自动收租 +¥45！');
    refresh();
  }
}, 45000);

if (S.created && S.fateId) $('btn-intro').textContent = '回到 3D 长沙 →';
// 先让进城加载界面完成首帧绘制，再构建 3D 长沙城作为活背景（低端机不白屏卡死）
show('screen-intro');
refresh();
fetchChangshaWeather();
setInterval(fetchChangshaWeather, 30 * 60 * 1000);
setInterval(() => { if (world3d && (!S.lightingPref || S.lightingPref === 'auto')) world3d.setLightingMode(resolveLightingMode()); }, 5 * 60 * 1000);
bootProgress(18, '正在唤醒长沙城…');
requestAnimationFrame(() => setTimeout(() => { ensure3DWorld(); refresh(); }, 30));
mp.connect();
scheduleLocalCityEvent();
if (S.created) syncMpProfile();
setInterval(() => { if (S.created) syncMpProfile(); }, 15000);
const inviter = new URLSearchParams(location.search).get('from');
if (inviter) setTimeout(() => toast(`👋 好友【${inviter.slice(0, 8)}】正在 3D 五一广场等你！`), 800);



// ===== IFS巨型圣诞树留言球（服务端存留言+敏感词+每日限挂+GM删除）=====
function escHtml(t) { return String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function openChristmasSheet(focusId) {
  window.__christmasSheetOpen = true;
  window.__christmasFocusId = focusId || null;
  const balls = S.christmasBalls || [];
  const focus = balls.find(b => b.id === focusId);
  const isGm = typeof gmAuthed !== 'undefined' && gmAuthed && !!gmToken();
  const recent = [...balls].reverse().slice(0, 30);
  openSheet(`
    <div class="sheet-title">🎄 IFS 巨型圣诞树</div>
    <div class="speech">比国金双塔还高的圣诞树！点树上的彩色大球看留言，挂一颗你的球，全长沙实时可见。已挂 <b>${balls.length}</b> 颗，每人每日限挂 3 颗。</div>
    ${focus ? `<div style="background:#14532d;color:#fff7e8;border:2px solid #d4af37;border-radius:14px;padding:14px;text-align:center;margin:10px 0">
      <div style="font-size:19px;font-weight:700">「${escHtml(focus.text)}」</div>
      <div style="opacity:.8;font-size:13px;margin-top:4px">—— ${escHtml(focus.name)}${focus.at ? ' · ' + new Date(focus.at).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}</div>
      ${isGm ? `<button class="btn-ghost" id="xm-del-focus" style="margin-top:8px">🛠️ GM 删除这颗留言球</button>` : ''}
    </div>` : ''}
    <div style="display:flex;gap:8px;margin:10px 0">
      <input id="xm-text" maxlength="40" placeholder="写句圣诞留言（40字内）" style="flex:1;padding:11px;border-radius:10px;border:1px solid #ddd">
      <button class="btn-big" id="xm-hang" style="flex:0 0 auto;padding:11px 16px">🎄 挂球</button>
    </div>
    <div style="max-height:32vh;overflow:auto;display:flex;flex-direction:column;gap:6px">
      ${recent.map(b => `<div style="display:flex;gap:8px;align-items:center;background:#f8fafc;border-radius:10px;padding:8px 10px">
        <span>🔴</span><span style="flex:1"><b>${escHtml(b.name)}</b>：${escHtml(b.text)}</span>
        ${isGm ? `<button class="btn-ghost xm-del" data-id="${escHtml(b.id)}" style="padding:4px 10px">删</button>` : ''}
      </div>`).join('') || '<div style="text-align:center;opacity:.7">还没有留言，来挂第一颗</div>'}
    </div>`,
    body => {
      const hangBtn = body.querySelector('#xm-hang');
      hangBtn.onclick = () => {
        const text = body.querySelector('#xm-text').value.trim();
        if (!text) return toast('先写句留言再挂球');
        if (!S.created) return toast('先进入长沙创建角色，再来挂球');
        if (!mp.connected) return toast('⚠️ 未连接服务器，挂球需联网');
        hangBtn.disabled = true; hangBtn.textContent = '挂球中…';
        window.__christmasOnResult = (msg) => {
          hangBtn.disabled = false; hangBtn.textContent = '🎄 挂球';
          if (msg.ok) { toast(`🎄 留言球挂好了！今日还可挂 ${msg.remaining} 颗`); openChristmasSheet(msg.ball?.id); }
          else toast(msg.reason === 'content' ? '🚫 留言含不合规词汇，已拦截' : msg.reason === 'daily_limit' ? '🎄 今日已挂满 3 颗，明天再来' : msg.reason === 'full' ? '🎄 树上挂满了' : '挂球太频繁，稍等一下');
        };
        if (!mp.send({ type: 'christmas_hang', text })) { hangBtn.disabled = false; hangBtn.textContent = '🎄 挂球'; toast('⚠️ 未连接服务器'); }
      };
      const del = (id) => { if (id && !gmSend({ type: 'gm_delete_christmas', id })) toast('⚠️ 未连接服务器'); };
      const df = body.querySelector('#xm-del-focus');
      if (df) df.onclick = () => del(focus.id);
      body.querySelectorAll('.xm-del').forEach(btn => btn.onclick = () => del(btn.dataset.id));
    });
}

// ===== GM 权限面板（隐藏入口：连点身份牌5次 或 URL ?gm=1；令牌服务端校验，前端不存明文比对）=====
const GM_TOKEN_KEY = 'changsha_gm_token';
let gmAuthed = false;
function gmToken() { try { return localStorage.getItem(GM_TOKEN_KEY) || ''; } catch { return ''; } }
function gmSend(obj) { return mp.send({ ...obj, token: gmToken() }); }
let gmAuthCallbacks = [];
let gmAuthIntent = 'silent'; // panel=连点入口要开面板；silent=刷新自动校验不开面板（默认silent，入口显式设panel）
window.__gmAutoAuth = (cb) => {
  if (gmAuthed && gmToken()) { if (cb) cb(true); return; }
  if (!gmToken()) { if (cb) cb(false); return; }
  if (cb) gmAuthCallbacks.push(cb);
  if (!mp.connected) return; // 等 welcome 时再发
  if (gmAuthIntent !== 'panel') gmAuthIntent = 'silent';
  gmSend({ type: 'gm_auth' });
};
window.__gmOnResult = (msg) => {
  if (msg.action === 'auth') {
    gmAuthed = !!msg.ok;
    const cbs = gmAuthCallbacks; gmAuthCallbacks = [];
    const intent = gmAuthIntent; gmAuthIntent = 'silent';
    if (msg.ok) { if (intent === 'panel') { toast('🛠️ GM 已激活'); openGmPanel(); } }
    else { try { localStorage.removeItem(GM_TOKEN_KEY); } catch {} if (intent === 'panel') toast('🚫 GM 令牌错误'); }
    cbs.forEach(cb => { try { cb(!!msg.ok); } catch {} });
  } else if (msg.ok) toast(msg.action === 'broadcast' ? '📣 全城广播已发送' : msg.action === 'lottery' ? '🎟️ 彩票每日限购已清除' : msg.action === 'clear_billboard' ? '🧹 广告牌已清空恢复默认' : msg.action === 'christmas_delete' ? '🎄 留言球已删除' : '📺 免费包屏+气艇横幅已生效');
  else toast(msg.reason === 'content' ? '🚫 内容含不合规词汇，已拦截' : '🚫 GM 令牌错误/被锁定，稍后再试');
};
function gmActivate(token) {
  try { localStorage.setItem(GM_TOKEN_KEY, token.trim()); } catch {}
  if (!mp.connected) { toast('⚠️ 未连接服务器，GM 广播/包屏需联网校验'); gmAuthed = false; openGmPanel(); return; }
  gmAuthIntent = 'panel'; gmSend({ type: 'gm_auth' });
}
function openGmPanel() {
  const localNote = gmAuthed ? '已通过服务端校验' : '未联网校验（本地功能可用，广播/包屏需校验）';
  openSheet(`
    <div class="sheet-title">🛠️ GM 面板</div>
    <div class="speech">${localNote} · 当前金钱 ¥${Math.round(S.money)} · 已解锁 ${S.unlocked.length}/${DISTRICTS.length} 街区</div>
    <div class="btn-col">
      <div style="display:flex;gap:8px"><input id="gm-money" type="number" value="10000" style="flex:1;padding:10px;border-radius:10px;border:1px solid #ddd">
      <button class="btn-big" id="gm-add-money" style="flex:1">💰 加钱</button></div>
      <button class="btn-ghost" id="gm-unlock">🗺️ 解锁全部街区</button>
      <button class="btn-ghost" id="gm-cooldown">⏰ 清每日冷却（福利/包屏/答题）</button>
      <button class="btn-ghost" id="gm-equip">🚀 装备拉满（电驴+江景房+满状态）</button>
      <input id="gm-bcast-text" maxlength="60" placeholder="全城广播内容" style="padding:10px;border-radius:10px;border:1px solid #ddd">
      <button class="btn-big" id="gm-bcast">📣 全城广播</button>
      <select id="gm-bb-target" style="padding:10px;border-radius:10px;border:1px solid #ddd">
        <option value="bb_wuyi">五一广场十字路口巨幕</option>
        <option value="bb_ifs">IFS 转角 3D 巨幕</option>
        <option value="bb_jiefangxi">解放西屏</option>
        <option value="bb_pozi">坡子街屏</option>
      </select>
      <input id="gm-bb-text" maxlength="28" placeholder="包屏文案（气艇横幅同步）" style="padding:10px;border-radius:10px;border:1px solid #ddd">
      <button class="btn-big" id="gm-bb">📺 GM 免费投放+气艇横幅同步</button>
      <button class="btn-ghost" id="gm-bb-clear">🧹 清空所选广告牌（恢复默认）</button>
      <button class="btn-ghost" id="gm-clear-lottery">🎟️ 清彩票每日限购</button>
      <button class="btn-ghost" id="gm-logout">退出 GM（清除本机令牌）</button>
    </div>`, body => {
    body.querySelector('#gm-add-money').onclick = () => {
      const n = Math.max(-9999999, Math.min(9999999, Number(body.querySelector('#gm-money').value) || 0));
      S.money += n; save(); refresh(); toast(`💰 GM 加钱 ¥${n}，余额 ¥${Math.round(S.money)}`); openGmPanel();
    };
    body.querySelector('#gm-unlock').onclick = () => {
      S.unlocked = DISTRICTS.map(d => d.id); save(); refresh(); toast('🗺️ 全部街区已解锁'); openGmPanel();
    };
    body.querySelector('#gm-cooldown').onclick = () => {
      S.welfareDay = ''; S.welfareScreenDay = ''; S.qaDay = ''; save(); refresh(); toast('⏰ 每日冷却已清除'); openGmPanel();
    };
    body.querySelector('#gm-equip').onclick = () => {
      S.scooter = true; S.ownsHouse = true; S.houseLevel = 2; S.houseDecor = 3; S.rent = 0;
      S.energy = 100; S.hunger = 100; S.mood = 100; save(); refresh(); toast('🚀 装备拉满'); openGmPanel();
    };
    body.querySelector('#gm-bcast').onclick = () => {
      const text = body.querySelector('#gm-bcast-text').value.trim();
      if (!text) return toast('先填广播内容');
      if (!gmSend({ type: 'gm_broadcast', text })) toast('⚠️ 未连接服务器');
    };
    body.querySelector('#gm-bb').onclick = () => {
      const text = body.querySelector('#gm-bb-text').value.trim();
      if (!text) return toast('先填包屏文案');
      if (!gmSend({ type: 'gm_billboard', id: body.querySelector('#gm-bb-target').value, text })) toast('⚠️ 未连接服务器');
    };
    body.querySelector('#gm-bb-clear').onclick = () => {
      const id = body.querySelector('#gm-bb-target').value;
      if (!gmSend({ type: 'gm_clear_billboard', id })) toast('⚠️ 未连接服务器');
    };
    body.querySelector('#gm-clear-lottery').onclick = () => {
      if (!gmSend({ type: 'gm_clear_lottery' })) toast('⚠️ 未连接服务器');
    };
    body.querySelector('#gm-logout').onclick = () => {
      try { localStorage.removeItem(GM_TOKEN_KEY); } catch {} gmAuthed = false; closeSheet(); toast('已退出 GM');
    };
  });
}
function gmEntry() {
  if (gmToken()) { if (mp.connected) { gmAuthIntent = 'panel'; gmSend({ type: 'gm_auth' }); } else openGmPanel(); return; }
  openSheet(`
    <div class="sheet-title">🛠️ GM 激活</div>
    <div class="btn-col">
      <input id="gm-token-input" placeholder="输入 GM 令牌" style="padding:12px;border-radius:10px;border:1px solid #ddd">
      <button class="btn-big" id="gm-token-go">激活</button>
    </div>`, body => {
    body.querySelector('#gm-token-go').onclick = () => {
      const t = body.querySelector('#gm-token-input').value.trim();
      if (t) gmActivate(t);
    };
  });
}
(() => {
  let taps = 0, tapAt = 0;
  const badge = $('ui-fate-badge');
  if (badge) badge.addEventListener('click', () => {
    const now = Date.now();
    taps = now - tapAt < 3000 ? taps + 1 : 1; tapAt = now;
    if (taps >= 5) { taps = 0; gmEntry(); }
  });
  if (new URLSearchParams(location.search).get('gm') === '1') setTimeout(gmEntry, 1200);
})();

// ===== 长沙幸运刮刮乐（纯游戏币休闲入口，全城通用，不占街区专属小游戏）=====
// 合规：无真实货币、无提现、无真实彩票品牌；概率透明，服务端开奖记账
const LOTTERY_ODDS = [
  ['头奖（奖池全额）', '0.005%'], ['¥500', '0.495%'], ['¥100', '2.5%'],
  ['¥50', '7%'], ['¥20', '15%'], ['¥10', '25%'], ['谢谢参与', '50%']
];
let lotteryRemaining = null;
function openLotterySheet() {
  const pool = window.__lotteryPool ?? 88888;
  openSheet(`
    <div class="sheet-title">🎟️ 长沙幸运刮刮乐</div>
    <div class="speech">💰 头奖池 <b style="color:#c0392b;font-size:20px">¥${Math.round(pool).toLocaleString()}</b> 游戏币<br>
    每票 ¥20 游戏币 · 每日限购 10 张${lotteryRemaining !== null ? ` · 今日还可买 ${lotteryRemaining} 张` : ''}<br>
    每个人都有成为富翁的可能，中头奖全城广播！</div>
    <div id="lottery-card" style="position:relative;height:150px;border-radius:16px;background:linear-gradient(135deg,#fff7e8,#ffe3ec);border:2px dashed #c0392b;display:flex;align-items:center;justify-content:center;overflow:hidden;margin:10px 0">
      <div id="lottery-prize" style="font-size:30px;font-weight:900;color:#c0392b;text-align:center">买一张试试手气</div>
      <canvas id="lottery-scratch" width="640" height="300" style="position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:none"></canvas>
    </div>
    <div class="btn-col">
      <button class="btn-big" id="lottery-buy">🎟️ 买一张 ¥20</button>
      <button class="btn-ghost" id="lottery-reveal" style="display:none">直接揭晓</button>
    </div>
    <div style="margin-top:12px;font-size:13px;line-height:1.9">
      <b>中奖概率（透明公示）</b><br>
      ${LOTTERY_ODDS.map(([a, b]) => `${a}：${b}`).join(' · ')}<br>
      奖池种子 ¥88,888，每售一票 ¥4 入池滚动，越久没人中越大；中头奖后重置。<br>
      <span style="color:#94a3b8">纯游戏币娱乐，无真实货币、无现金提现。</span>
    </div>`, body => {
    let pendingPrize = null, settled = true;
    const buyBtn = body.querySelector('#lottery-buy');
    const revealBtn = body.querySelector('#lottery-reveal');
    const prizeEl = body.querySelector('#lottery-prize');
    const canvas = body.querySelector('#lottery-scratch');
    const settle = () => {
      if (settled || pendingPrize === null) return;
      settled = true;
      canvas.style.display = 'none'; revealBtn.style.display = 'none';
      if (pendingPrize > 0) { addMoney(pendingPrize); toast(`🎉 刮中 ¥${pendingPrize.toLocaleString()} 游戏币！`); }
      else toast('🍀 谢谢参与，明天再来');
      buyBtn.disabled = false; buyBtn.textContent = '🎟️ 再买一张 ¥20';
      refresh();
    };
    window.__lotteryOnResult = (msg) => {
      if (typeof msg.remaining === 'number') lotteryRemaining = msg.remaining;
      if (!msg.ok) {
        buyBtn.disabled = false;
        toast(msg.reason === 'daily_limit' ? '🎟️ 今日已买满 10 张，明天再来' : '🚫 购买失败');
        return;
      }
      pendingPrize = msg.prize; settled = false;
      prizeEl.innerHTML = msg.jackpot
        ? `👑 头奖 ¥${msg.prize.toLocaleString()}！<br><span style="font-size:16px">一夜成富翁</span>`
        : msg.prize > 0 ? `🎉 中奖 ¥${msg.prize}` : '🍀 谢谢参与';
      canvas.style.display = 'block'; revealBtn.style.display = '';
      const ctx = canvas.getContext('2d');
      ctx.globalCompositeOperation = 'source-over';
      const grad = ctx.createLinearGradient(0, 0, 640, 300);
      grad.addColorStop(0, '#c0c6ce'); grad.addColorStop(0.5, '#e8ecf1'); grad.addColorStop(1, '#aab3bd');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, 640, 300);
      ctx.fillStyle = '#5b6470'; ctx.font = '900 44px "PingFang SC", sans-serif';
      ctx.textAlign = 'center'; ctx.fillText('刮 开 有 惊 喜', 320, 162);
      let scratching = false, erased = 0;
      const scratchAt = (e) => {
        const r = canvas.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width * 640, y = (e.clientY - r.top) / r.height * 300;
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath(); ctx.arc(x, y, 42, 0, Math.PI * 2); ctx.fill();
        erased++;
        if (erased > 26) settle();
      };
      canvas.onpointerdown = (e) => { scratching = true; scratchAt(e); };
      canvas.onpointermove = (e) => { if (scratching) scratchAt(e); };
      canvas.onpointerup = () => { scratching = false; };
    };
    buyBtn.onclick = () => {
      if (!mp.connected) return toast('⚠️ 刮刮乐需联网，服务端开奖');
      if (S.money < 20) return toast('游戏币不足，需要 ¥20');
      buyBtn.disabled = true; buyBtn.textContent = '开奖中…';
      prizeEl.textContent = '🎟️ 正在出票…';
      if (!mp.send({ type: 'lottery_buy', money: S.money })) { buyBtn.disabled = false; toast('⚠️ 未连接服务器'); }
    };
    revealBtn.onclick = settle;
  });
}
if ($('pill-lottery')) $('pill-lottery').onclick = openLotterySheet;
