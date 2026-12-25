// 《长沙人生 · Changsha Life》零依赖 HTTP + RFC 6455 WebSocket 实时多人联机服务端
// 功能：静态资源托管 + 真人 3D 同屏位置同步 + 实时共享首富榜 + 共享 3D 广告牌 + 共享湘江水格 + 全城真人弹幕广播 + 好友打招呼/发红包
import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import { checkText } from './contentFilter.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const STATE_FILE = path.join(__dirname, 'world_state.json');
// GM 令牌：存服务器本地文件 server/gm_token.txt（已 gitignore，不进仓库/前端），不存在则随机生成
const GM_TOKEN_FILE = path.join(__dirname, 'gm_token.txt');
let GM_TOKEN = String(process.env.GM_TOKEN || '').trim();
if (!GM_TOKEN) {
  try { GM_TOKEN = fs.readFileSync(GM_TOKEN_FILE, 'utf8').trim(); } catch {}
  if (!GM_TOKEN) {
    GM_TOKEN = crypto.randomBytes(12).toString('hex');
    try { fs.writeFileSync(GM_TOKEN_FILE, GM_TOKEN + '\n', { mode: 0o600 }); } catch {}
  }
}
function gmTokenOk(client, token) {
  const now = Date.now();
  client._gmFails = (client._gmFails || []).filter(t => now - t < 60000);
  if (client._gmFails.length >= 5) return false; // 1分钟错5次锁定
  const a = Buffer.from(String(token || '')), b = Buffer.from(GM_TOKEN);
  const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
  if (!ok) client._gmFails.push(now);
  return ok;
}
const PORT = Number(process.env.PORT || 8765);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary',
  '.ico': 'image/x-icon'
};

// ===== 持久化全城共享状态 =====
const DEFAULT_STATE = {
  billboards: [
    { id: 'bb_wuyi', name: '五一广场十字路口屏', tag: '👑 实时长沙首富', text: '冲刺全城首富，自动霸占五一广场 3D 巨幕！', gold: true, owner: '系统' },
    { id: 'bb_ifs', name: 'IFS 东侧广场屏', tag: '🏆 实时首富专属', text: '全城实时比拼身价，登顶自动霸屏！', gold: true, owner: '系统' },
    { id: 'bb_pozi', name: '湘江风光带亲水屏', tag: '📣 游戏内包屏', text: '花 150 游戏币包屏表白，全服真人实时可见！', gold: false, owner: '系统' },
    { id: 'bb_jiefangxi', name: '湘江南岸观江屏', tag: '📣 游戏内包屏', text: '150 游戏币即可包下这块屏 · 长沙人生', gold: false, owner: '系统' }
  ],
  seaPlots: {},
  christmasBalls: [ // IFS巨型圣诞树留言球（示例种子，玩家挂球追加，world_state持久化）
    { id: 'seed_1', slot: 0, name: '长沙市民', text: '长沙圣诞快乐🎄', color: 0, seed: true, at: 0 },
    { id: 'seed_2', slot: 1, name: '五一广场', text: 'IFS楼下集合！', color: 1, seed: true, at: 0 },
    { id: 'seed_3', slot: 2, name: '长沙市民', text: '愿家人平安健康', color: 2, seed: true, at: 0 },
    { id: 'seed_4', slot: 3, name: '解放西', text: '明年一起跨年', color: 3, seed: true, at: 0 },
    { id: 'seed_5', slot: 4, name: '长沙市民', text: '挂个球许个愿', color: 4, seed: true, at: 0 },
    { id: 'seed_6', slot: 5, name: '湘江边', text: '新年暴富💰', color: 5, seed: true, at: 0 }
  ],
  christmasNextSlot: 6,
  gmNames: [], // GM账号昵称：不计入首富排名
  richLedger: {
    npc_1: { id: 'npc_1', name: 'IFS 拆迁王哥', badge: '👑 五一拆迁户', netWorth: 12800, isNpc: true },
    npc_2: { id: 'npc_2', name: '太平街奶茶姐', badge: '🎓 岳麓山学霸', netWorth: 4600, isNpc: true },
    npc_3: { id: 'npc_3', name: '坡子街臭豆腐哥', badge: '💼 负债打工人', netWorth: 1850, isNpc: true },
    npc_4: { id: 'npc_4', name: '解放西 DJ 阿泽', badge: '🎓 岳麓山学霸', netWorth: 920, isNpc: true }
  }
};

let worldState = structuredClone(DEFAULT_STATE);
try {
  if (fs.existsSync(STATE_FILE)) {
    const saved = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    if (saved && Array.isArray(saved.billboards)) worldState.billboards = saved.billboards;
    if (saved && saved.seaPlots) worldState.seaPlots = saved.seaPlots;
    if (saved && Array.isArray(saved.christmasBalls)) worldState.christmasBalls = saved.christmasBalls.filter(b => b && b.id && b.text).slice(0, 320);
    if (saved && Number.isInteger(saved.christmasNextSlot)) worldState.christmasNextSlot = saved.christmasNextSlot;
    if (saved && Array.isArray(saved.gmNames)) worldState.gmNames = saved.gmNames;
    if (saved && typeof saved.lotteryPool === 'number') worldState.lotteryPool = saved.lotteryPool;
    if (saved && saved.richLedger) worldState.richLedger = { ...DEFAULT_STATE.richLedger, ...saved.richLedger };
  }
} catch {}

let saveTimer = null;
function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try { fs.writeFileSync(STATE_FILE, JSON.stringify(worldState, null, 2)); } catch {}
  }, 800);
}

// ===== 轻量 RFC 6455 WebSocket 编解码（零外部依赖） =====
function encodeWsFrame(text) {
  const payload = Buffer.from(text, 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.from([0x81, len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81; header[1] = 126; header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81; header[1] = 127; header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function sendWs(client, obj) {
  if (!client || client.closed || client.socket.destroyed) return;
  try { client.socket.write(encodeWsFrame(JSON.stringify(obj))); } catch {}
}

// ===== 在线真人房间管理 =====
const clients = new Map(); // playerId -> { id, socket, buf, closed, player }

function getRichBoard() {
  return Object.values(worldState.richLedger)
    .filter(e => !e.isGm && !(worldState.gmNames || []).includes(e.name)) // GM不占首富名次
    .sort((a, b) => (b.netWorth || 0) - (a.netWorth || 0))
    .slice(0, 20);
}

function syncLeaderBillboard() {
  const board = getRichBoard();
  const top = board[0];
  if (!top) return;
  const bb = worldState.billboards.find(b => b.id === 'bb_wuyi');
  if (bb && bb.owner === '系统') {
    bb.tag = '👑 实时长沙首富';
    bb.text = `${top.name} · 身价¥${Math.round(top.netWorth)} 霸占五一巨幕！`;
    bb.gold = true;
  }
}

function getOnlinePlayersList() {
  const list = [];
  for (const c of clients.values()) {
    if (!c.closed && c.player) list.push(c.player);
  }
  return list.slice(0, 50); // 同屏最多同步 50 名活跃真人，确保手机 60fps 流畅
}

function broadcast(obj, exceptId = null) {
  const frame = encodeWsFrame(JSON.stringify(obj));
  for (const [id, c] of clients.entries()) {
    if (id === exceptId || c.closed || c.socket.destroyed) continue;
    try { c.socket.write(frame); } catch {}
  }
}

function sanitizeText(str, max = 36) {
  return String(str || '').replace(/[<>]/g, '').trim().slice(0, max);
}

// ===== UGC 内容安全：敏感词拦截日志 + 频率限制（radio/billboard 每连接 3 秒最多 1 条）=====
function logContentHit(client, scene, category, text) {
  const who = client.player?.name || client.id;
  console.log(`[content-filter] ${new Date().toISOString()} player=${who} scene=${scene} category=${category} text=${String(text || '').slice(0, 12)}…`);
}
function ugcRateLimited(client, scene) {
  const now = Date.now();
  client._ugcAt = client._ugcAt || {};
  if (now - (client._ugcAt[scene] || 0) < 3000) return true;
  client._ugcAt[scene] = now;
  return false;
}

// ===== 服务端记账止血：余额校验 / 扣费 / 涨幅封顶（完整账号记账待备案后）=====
const COSTS = { radio: 20, billboard: 150, seaplot: 88, redpacket: 20, lottery: 20 };
// 长沙幸运刮刮乐（纯游戏币、无真实货币/提现/真实彩票品牌）：服务端开奖记账，概率透明
// 奖池：种子¥88,888，每票¥4入池滚动，头奖概率0.005%(1/20000)中奖池全额并重置；
// 期望：基础奖约¥14 + 头奖池回流¥4/票，总返奖约90%<票价，防刷钱
const LOTTERY = { price: 20, dailyLimit: 10, poolSeed: 88888, poolPerTicket: 4,
  tiers: [ // [奖金, 概率%]
    [0, 50], [10, 25], [20, 15], [50, 7], [100, 2.5], [500, 0.495], ['jackpot', 0.005]
  ] };
if (typeof worldState.lotteryPool !== 'number') worldState.lotteryPool = LOTTERY.poolSeed;
if (!Array.isArray(worldState.christmasBalls)) worldState.christmasBalls = structuredClone(DEFAULT_STATE.christmasBalls);
if (!Number.isInteger(worldState.christmasNextSlot)) worldState.christmasNextSlot = worldState.christmasBalls.length;
const MAX_NETWORTH = 999999;
function validateNetWorth(client, claimed) {
  const now = Date.now();
  const want = Math.max(-50000, Math.min(MAX_NETWORTH, Number(claimed) || 0));
  const prev = client._worth;
  if (!prev) { client._worth = { value: Math.min(want, 60000), at: now }; return client._worth.value; }
  const allowance = 800 + ((now - prev.at) / 60000) * 600; // 每分钟最多涨 600 身价
  const accepted = Math.round(want > prev.value ? Math.min(want, prev.value + allowance) : want);
  client._worth = { value: accepted, at: now };
  return accepted;
}
function validateBalance(client, claimed) {
  const now = Date.now();
  const want = Math.max(0, Math.min(MAX_NETWORTH, Number(claimed) || 0));
  const prev = client._balance;
  if (!prev) { client._balance = { value: Math.min(want, 20000), at: now }; return client._balance.value; }
  const allowance = 500 + ((now - prev.at) / 60000) * 400;
  const accepted = Math.round(want > prev.value ? Math.min(want, prev.value + allowance) : want);
  client._balance = { value: accepted, at: now };
  return accepted;
}
function charge(client, scene, claimedBalance) {
  const cost = COSTS[scene] || 0;
  const bal = validateBalance(client, claimedBalance);
  if (bal < cost) {
    sendWs(client, { type: 'purchase_rejected', scene, reason: 'insufficient', balance: bal });
    return false;
  }
  client._balance.value = bal - cost;
  client._balance.at = Date.now();
  sendWs(client, { type: 'purchase_ok', scene, cost, balance: client._balance.value });
  return true;
}
function rateLimited(client, key, intervalMs) {
  const now = Date.now();
  client._rateAt = client._rateAt || {};
  if (now - (client._rateAt[key] || 0) < intervalMs) return true;
  client._rateAt[key] = now;
  return false;
}

// 表情动作白名单：预设短语，不走自由输入，天然无敏感词风险
const EMOTE_IDS = new Set(['heart', 'dance', 'wave', 'cheers', 'chifan', 'bademan']);

// ===== 限时全城事件：默认整点广播湘江灯光秀（CITY_EVENT_INTERVAL_MS 可调测试周期）=====
let nextCityEventAt = 0;
function broadcastCityEvent() {
  broadcast({ type: 'city_event', event: 'lightshow', at: Date.now() });
  console.log(`[city-event] ${new Date().toISOString()} lightshow broadcast to ${clients.size} clients`);
}
function scheduleCityEvents() {
  const custom = Number(process.env.CITY_EVENT_INTERVAL_MS || 0);
  if (custom > 0) {
    nextCityEventAt = Date.now() + custom;
    setInterval(() => { nextCityEventAt = Date.now() + custom; broadcastCityEvent(); }, custom);
    return;
  }
  const align = () => {
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() + 1, 0, 0, 0);
    nextCityEventAt = next.getTime();
    setTimeout(() => { broadcastCityEvent(); align(); }, nextCityEventAt - Date.now());
  };
  align();
}
scheduleCityEvents();
setInterval(() => {
  const cutoff = Date.now() - 7 * 24 * 3600 * 1000;
  let changed = false;
  for (const [id, entry] of Object.entries(worldState.richLedger)) {
    if (!entry.isNpc && !clients.has(id) && (entry.lastSeen || 0) < cutoff) {
      delete worldState.richLedger[id]; changed = true;
    }
  }
  if (changed) scheduleSave();
}, 3600 * 1000);

// ===== 小游戏奖励领取校验：按 玩家ID + 上海日期 记账，全小游戏共享当日 3 次，收益 100%/70%/40%，单次不超街区档位上限 =====
const CLAIM_STATE_FILE = path.join(__dirname, 'claim_state.json'); // 与 world_state.json 分开存，互不影响
const CLAIMS_PER_DAY = 3;
const CLAIM_DECAY = [1, 0.7, 0.4]; // 当日第 1/2/3 次领奖的收益比例
// 可领奖的小游戏 → 单次申报金额上限：9 个街区职业小游戏按解锁顺序 T1→T9（¥20→¥118），
// 3 个场景小游戏（poem/dice/paint）沿用所在街区档位。仅 T1/T9 来自需求，T2–T8 为线性插值占位值，
// 正式数值确定后只改这里；上限随 welcome 下发给客户端，客户端先自行封顶再申报。
const MINIGAME_CAPS = {
  wuyi: 20, taiping: 32, pozi: 45, ifs: 57, jiefangxi: 69,
  juzizhou: 81, chaozong: 94, xihu: 106, yuelu: 118,
  poem: 106, dice: 69, paint: 32
};
const MAX_CLAIM_PLAYERS = 50000; // 单日最多记账的玩家数，防恶意刷 ID 撑爆状态文件
const PLAYER_ID_RE = /^pid_[0-9a-f]{32}$/; // 客户端生成并存 localStorage 的匿名玩家 ID
const SHANGHAI_DAY = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' });
function shanghaiDay(now = new Date()) {
  try {
    const parts = SHANGHAI_DAY.formatToParts(now), get = (t) => parts.find(p => p.type === t)?.value;
    return `${get('year')}-${get('month')}-${get('day')}`;
  } catch { return now.toISOString().slice(0, 10); } // 无 ICU 时退回 UTC 日期
}
let claimState = { day: '', claims: Object.create(null) }; // claims[玩家ID] = 当日全小游戏共享已领次数
try {
  const saved = JSON.parse(fs.readFileSync(CLAIM_STATE_FILE, 'utf8'));
  if (saved && typeof saved.day === 'string' && saved.claims && typeof saved.claims === 'object') {
    const claims = Object.create(null);
    for (const [pid, v] of Object.entries(saved.claims)) {
      if (!PLAYER_ID_RE.test(pid)) continue;
      // 新格式 claims[pid]=次数；旧格式 claims[pid][game]=次数，迁移时求和封顶
      let n = 0;
      if (Number.isInteger(v)) n = v;
      else if (v && typeof v === 'object') for (const [g, c] of Object.entries(v)) if (typeof MINIGAME_CAPS[g] === 'number' && Number.isInteger(c) && c > 0) n += c;
      if (n > 0) claims[pid] = Math.min(CLAIMS_PER_DAY, n);
    }
    claimState = { day: saved.day, claims };
  }
} catch {}
// 每次领奖同步原子落盘：重启/被杀都不丢计数；写入失败就不发奖（只发已记账的奖励）
function saveClaimState() {
  try {
    fs.writeFileSync(CLAIM_STATE_FILE + '.tmp', JSON.stringify(claimState, null, 2));
    fs.renameSync(CLAIM_STATE_FILE + '.tmp', CLAIM_STATE_FILE);
    return true;
  } catch (e) { console.error(`[claim] state write failed: ${e.message}`); return false; }
}
// 当日记账表；跨上海日期时清空昨日计数（下次落盘生效）
function rollClaimDay() {
  const today = shanghaiDay();
  if (claimState.day !== today) claimState = { day: today, claims: Object.create(null) };
  return claimState.claims;
}
// 某玩家当日全小游戏共享已领次数
function claimCount(pid) {
  const n = rollClaimDay()[pid];
  return Number.isInteger(n) ? n : 0;
}

function handleMessage(client, raw) {
  let msg;
  try { msg = JSON.parse(raw); } catch { return; }
  if (!msg || typeof msg.type !== 'string') return;

  if (msg.type === 'join' || msg.type === 'profile') {
    if (msg.type === 'profile' && rateLimited(client, 'profile', 800)) return;
    const p = client.player || { id: client.id, x: 1, z: 18 };
    p.name = sanitizeText(msg.name || p.name || '长沙市民', 8) || '长沙市民';
    const nameCheck = checkText(p.name);
    if (!nameCheck.ok) { logContentHit(client, 'name', nameCheck.category, p.name); p.name = '长沙市民'; }
    p.gender = msg.gender === 'f' ? 'f' : 'm';
    p.badge = sanitizeText(msg.badge || p.badge || '💼 负债打工人', 12);
    const badgeCheck = checkText(p.badge);
    if (!badgeCheck.ok) { logContentHit(client, 'badge', badgeCheck.category, p.badge); p.badge = '💼 负债打工人'; }
    p.netWorth = Math.round(validateNetWorth(client, msg.netWorth));
    if (typeof msg.money === 'number') validateBalance(client, msg.money);
    if (typeof msg.playerId === 'string' && PLAYER_ID_RE.test(msg.playerId)) client.playerId = msg.playerId; // 小游戏领奖用的匿名玩家 ID
    if (typeof msg.x === 'number' && typeof msg.z === 'number') {
      p.x = Math.max(-80, Math.min(50, msg.x));
      p.z = Math.max(-45, Math.min(60, msg.z));
    }
    client.player = p;
    if (client.isGm || (worldState.gmNames || []).includes(p.name)) {
      delete worldState.richLedger[p.id]; // GM金额不计入首富排名
    } else {
      worldState.richLedger[p.id] = { id: p.id, name: p.name, badge: p.badge, netWorth: p.netWorth, isNpc: false, lastSeen: Date.now() };
    }
    syncLeaderBillboard();
    scheduleSave();

    if (msg.type === 'join') {
      sendWs(client, {
        type: 'welcome',
        yourId: client.id,
        onlineCount: clients.size,
        players: getOnlinePlayersList(),
        billboards: worldState.billboards,
        seaPlots: worldState.seaPlots,
        richBoard: getRichBoard(),
        lotteryPool: worldState.lotteryPool,
        christmasBalls: worldState.christmasBalls,
        nextCityEventAt,
        claimRules: { caps: MINIGAME_CAPS, decay: CLAIM_DECAY, limit: CLAIMS_PER_DAY }, // 客户端据此先封顶再申报
        claimUsed: claimCount(client.playerId) // 该玩家今日全小游戏共享已领次数
      });
      broadcast({ type: 'player_join', player: p, onlineCount: clients.size }, client.id);
      broadcast({ type: 'rich_update', richBoard: getRichBoard(), billboards: worldState.billboards });
    } else {
      broadcast({ type: 'player_update', player: p }, client.id);
      broadcast({ type: 'rich_update', richBoard: getRichBoard(), billboards: worldState.billboards });
    }
    return;
  }

  if (msg.type === 'move' && client.player) {
    if (rateLimited(client, 'move', 100)) return;
    client.player.x = Math.max(-80, Math.min(50, Number(msg.x || 0)));
    client.player.z = Math.max(-45, Math.min(60, Number(msg.z || 0)));
    broadcast({ type: 'player_move', id: client.id, x: client.player.x, z: client.player.z }, client.id);
    return;
  }

  if (msg.type === 'radio' && client.player) {
    if (ugcRateLimited(client, 'radio')) { sendWs(client, { type: 'purchase_rejected', scene: 'radio', reason: 'cooldown' }); return; }
    const text = sanitizeText(msg.text, 40);
    if (!text) return;
    const chk = checkText(text);
    if (!chk.ok) {
      logContentHit(client, 'radio', chk.category, text);
      sendWs(client, { type: 'content_rejected', scene: 'radio' }); // 不广播原文
      return;
    }
    if (!charge(client, 'radio', msg.money)) return;
    broadcast({ type: 'radio', fromId: client.id, fromName: client.player.name, text: `${client.player.name}：${text}` });
    return;
  }

  if (msg.type === 'billboard' && client.player) {
    if (ugcRateLimited(client, 'billboard')) { sendWs(client, { type: 'purchase_rejected', scene: 'billboard', reason: 'cooldown' }); return; }
    const bb = worldState.billboards.find(b => b.id === msg.id);
    const text = sanitizeText(msg.text, 28);
    if (!bb || !text) return;
    if (bb.id === 'bb_wuyi' || bb.id === 'bb_ifs') return; // 首富巨幕不可购买，只能登顶自动霸屏
    const chk = checkText(text);
    if (!chk.ok) {
      logContentHit(client, 'billboard', chk.category, text);
      sendWs(client, { type: 'content_rejected', scene: 'billboard' }); // 先审内容再占冷却，被拒改完可立即重试
      return;
    }
    if (rateLimited(client, 'billboard_buy', 60000)) {
      sendWs(client, { type: 'purchase_rejected', scene: 'billboard', reason: 'cooldown' });
      return;
    }
    const isTop = getRichBoard()[0]?.id === client.id;
    if (msg.free && isTop) {
      // 免费分支先用 msg.money 校验更新服务端余额再回包，不拿旧 balance 覆盖客户端刚入账的钱（如首富红包 ¥200）
      const balance = validateBalance(client, msg.money);
      sendWs(client, { type: 'purchase_ok', scene: 'billboard', cost: 0, balance });
    } else if (!charge(client, 'billboard', msg.money)) return;
    bb.tag = `📣 ${client.player.name} 包屏`;
    bb.text = text;
    bb.gold = true;
    bb.owner = client.player.name;
    scheduleSave();
    broadcast({ type: 'billboards_update', billboards: worldState.billboards });
    broadcast({ type: 'radio', fromId: client.id, fromName: client.player.name, text: `📺 ${client.player.name} 包下【${bb.name}】：“${text}”` });
    return;
  }

  if (msg.type === 'seaplot' && client.player) {
    const plotId = sanitizeText(msg.plotId, 20);
    if (!/^sea_\d+_\d+$/.test(plotId) || worldState.seaPlots[plotId]) return;
    const plotMsg = sanitizeText(msg.text, 24);
    if (plotMsg) {
      const chk = checkText(plotMsg);
      if (!chk.ok) { logContentHit(client, 'seaplot', chk.category, plotMsg); sendWs(client, { type: 'content_rejected', scene: 'seaplot' }); return; }
    }
    if (!charge(client, 'seaplot', msg.money)) return;
    worldState.seaPlots[plotId] = { owner: client.player.name, ownerId: client.id, msg: plotMsg, at: Date.now() };
    scheduleSave();
    broadcast({ type: 'seaplots_update', seaPlots: worldState.seaPlots });
    broadcast({ type: 'radio', fromId: client.id, fromName: client.player.name, text: `🌊 ${client.player.name} 抢下了湘江江面地皮 ${plotId}！` });
    return;
  }

  if (msg.type === 'emote' && client.player) {
    if (!EMOTE_IDS.has(msg.emote)) return; // 只接受白名单预设动作
    if (ugcRateLimited(client, 'emote')) return;
    broadcast({ type: 'emote', fromId: client.id, fromName: client.player.name, emote: msg.emote });
    return;
  }

  if (msg.type === 'christmas_list') { // 未进城也可先看留言球
    sendWs(client, { type: 'christmas_balls_update', christmasBalls: worldState.christmasBalls });
    return;
  }
  if (msg.type === 'christmas_hang' && client.player) {
    const text = sanitizeText(msg.text, 40);
    if (!text) { sendWs(client, { type: 'christmas_result', ok: false, reason: 'empty' }); return; }
    const chk = checkText(text); // 留言服务端敏感词拦截
    if (!chk.ok) { logContentHit(client, 'christmas', chk.category, text); sendWs(client, { type: 'christmas_result', ok: false, reason: 'content' }); return; }
    if (ugcRateLimited(client, 'christmas')) { sendWs(client, { type: 'christmas_result', ok: false, reason: 'cooldown' }); return; }
    const day = new Date().toDateString();
    const todayCount = worldState.christmasBalls.filter(b => !b.seed && b.name === client.player.name && b.day === day).length;
    if (todayCount >= 3 && !client.isGm) { sendWs(client, { type: 'christmas_result', ok: false, reason: 'daily_limit', remaining: 0 }); return; }
    if (worldState.christmasBalls.length >= 320) { sendWs(client, { type: 'christmas_result', ok: false, reason: 'full' }); return; }
    const slot = worldState.christmasNextSlot++;
    const ball = { id: `ball_${Date.now().toString(36)}_${slot}`, slot, name: client.player.name, text, color: slot % 6, day, at: Date.now() };
    worldState.christmasBalls.push(ball);
    scheduleSave();
    broadcast({ type: 'christmas_balls_update', christmasBalls: worldState.christmasBalls });
    broadcast({ type: 'radio', fromId: client.id, fromName: client.player.name, text: `🎄 ${client.player.name} 在IFS圣诞树挂了留言球：“${text}”` });
    sendWs(client, { type: 'christmas_result', ok: true, ball, remaining: Math.max(0, 3 - todayCount - 1) });
    return;
  }
  if (msg.type === 'gm_delete_christmas') {
    if (!gmTokenOk(client, msg.token)) { sendWs(client, { type: 'gm_result', action: 'christmas_delete', ok: false, reason: 'bad_token' }); return; }
    client.isGm = true;
    const idx = worldState.christmasBalls.findIndex(b => b.id === msg.id);
    if (idx < 0) { sendWs(client, { type: 'gm_result', action: 'christmas_delete', ok: false, reason: 'not_found' }); return; }
    worldState.christmasBalls.splice(idx, 1);
    scheduleSave();
    broadcast({ type: 'christmas_balls_update', christmasBalls: worldState.christmasBalls });
    sendWs(client, { type: 'gm_result', action: 'christmas_delete', ok: true });
    return;
  }

  if (msg.type === 'gm_auth') {
    const ok = gmTokenOk(client, msg.token);
    if (ok) {
      client.isGm = true;
      const gmName = client.player?.name;
      if (gmName && !(worldState.gmNames || []).includes(gmName)) (worldState.gmNames = worldState.gmNames || []).push(gmName);
      for (const [id, e] of Object.entries(worldState.richLedger)) {
        if (id === client.id || (gmName && e.name === gmName)) delete worldState.richLedger[id];
      }
      syncLeaderBillboard(); scheduleSave();
      broadcast({ type: 'rich_update', richBoard: getRichBoard(), billboards: worldState.billboards });
    }
    sendWs(client, { type: 'gm_result', action: 'auth', ok });
    return;
  }
  if (msg.type === 'gm_clear_billboard') {
    if (!gmTokenOk(client, msg.token)) { sendWs(client, { type: 'gm_result', action: 'clear_billboard', ok: false, reason: 'bad_token' }); return; }
    client.isGm = true;
    const bb = worldState.billboards.find(b => b.id === msg.id);
    const def = DEFAULT_STATE.billboards.find(b => b.id === msg.id);
    if (!bb || !def) { sendWs(client, { type: 'gm_result', action: 'clear_billboard', ok: false, reason: 'not_found' }); return; }
    Object.assign(bb, structuredClone(def)); // 清空投放，恢复默认（含气艇横幅回默认文案）
    syncLeaderBillboard(); scheduleSave();
    broadcast({ type: 'billboards_update', billboards: worldState.billboards });
    broadcast({ type: 'radio', fromId: 'gm', fromName: '系统公告', text: `📺 GM 已清空【${bb.name}】，恢复默认` });
    sendWs(client, { type: 'gm_result', action: 'clear_billboard', ok: true });
    return;
  }
  if (msg.type === 'gm_broadcast') {
    if (!gmTokenOk(client, msg.token)) { sendWs(client, { type: 'gm_result', action: 'broadcast', ok: false, reason: 'bad_token' }); return; }
    const text = sanitizeText(msg.text, 60);
    if (!text) return;
    const chk = checkText(text); // GM 广播同样过敏感词拦截
    if (!chk.ok) { logContentHit(client, 'gm_broadcast', chk.category, text); sendWs(client, { type: 'gm_result', action: 'broadcast', ok: false, reason: 'content' }); return; }
    broadcast({ type: 'radio', fromId: 'gm', fromName: '系统公告', text: `📣 系统公告：${text}` });
    sendWs(client, { type: 'gm_result', action: 'broadcast', ok: true });
    return;
  }
  if (msg.type === 'gm_billboard') {
    if (!gmTokenOk(client, msg.token)) { sendWs(client, { type: 'gm_result', action: 'billboard', ok: false, reason: 'bad_token' }); return; }
    const bb = worldState.billboards.find(b => b.id === msg.id) || worldState.billboards.find(b => b.id === 'bb_jiefangxi');
    const text = sanitizeText(msg.text, 28);
    if (!bb || !text) return;
    const chk = checkText(text);
    if (!chk.ok) { logContentHit(client, 'gm_billboard', chk.category, text); sendWs(client, { type: 'gm_result', action: 'billboard', ok: false, reason: 'content' }); return; }
    for (const o of worldState.billboards) if (o !== bb && (o.tag || '').includes('🔥')) o.tag = o.tag.replace('🔥', '📣');
    client.isGm = true;
    bb.tag = '🔥 GM包屏'; // 气艇横幅认 🔥 标签同步显示（GM 为唯一 🔥，确保横幅同步 GM 文案）
    bb.text = text; bb.gold = true; bb.owner = 'GM';
    scheduleSave();
    broadcast({ type: 'billboards_update', billboards: worldState.billboards });
    broadcast({ type: 'radio', fromId: 'gm', fromName: '系统公告', text: `📺 GM 包下【${bb.name}】+气艇横幅：“${text}”` });
    sendWs(client, { type: 'gm_result', action: 'billboard', ok: true });
    return;
  }

  if (msg.type === 'gm_clear_lottery') {
    if (!gmTokenOk(client, msg.token)) { sendWs(client, { type: 'gm_result', action: 'lottery', ok: false, reason: 'bad_token' }); return; }
    client._lotteryDay = ''; client._lotteryCount = 0;
    sendWs(client, { type: 'gm_result', action: 'lottery', ok: true });
    return;
  }
  if (msg.type === 'lottery_buy' && client.player) {
    if (rateLimited(client, 'lottery', 1200)) return;
    const day = new Date().toDateString();
    if (client._lotteryDay !== day) { client._lotteryDay = day; client._lotteryCount = 0; }
    if ((client._lotteryCount || 0) >= LOTTERY.dailyLimit) {
      sendWs(client, { type: 'lottery_result', ok: false, reason: 'daily_limit', remaining: 0, pool: worldState.lotteryPool });
      return;
    }
    if (!charge(client, 'lottery', msg.money)) return; // 服务端记账扣票价
    client._lotteryCount = (client._lotteryCount || 0) + 1;
    worldState.lotteryPool += LOTTERY.poolPerTicket;
    // 服务端加密随机开奖，客户端改不了奖
    const roll = crypto.randomInt(0, 100000) / 1000; // 0-100
    let acc = 0, prize = 0, jackpot = false;
    for (const [amt, pct] of LOTTERY.tiers) {
      acc += pct;
      if (roll < acc) { if (amt === 'jackpot') { jackpot = true; prize = worldState.lotteryPool; } else prize = amt; break; }
    }
    if (jackpot) {
      worldState.lotteryPool = LOTTERY.poolSeed;
      broadcast({ type: 'radio', fromId: 'gm', fromName: '系统公告',
        text: `🎉🎉 恭喜【${client.player.name}】刮中长沙幸运刮刮乐头奖 ¥${prize.toLocaleString()} 游戏币，一夜成富翁！奖池重置 ¥${LOTTERY.poolSeed.toLocaleString()}，下一位就是你！` });
    } else if (prize >= 500) {
      broadcast({ type: 'radio', fromId: 'gm', fromName: '系统公告',
        text: `🎟️ 恭喜【${client.player.name}】刮刮乐中奖 ¥${prize} 游戏币！头奖池已累积 ¥${worldState.lotteryPool.toLocaleString()}` });
    }
    scheduleSave();
    sendWs(client, { type: 'lottery_result', ok: true, prize, jackpot,
      remaining: LOTTERY.dailyLimit - client._lotteryCount, pool: worldState.lotteryPool });
    broadcast({ type: 'lottery_pool', pool: worldState.lotteryPool });
    return;
  }

  if (msg.type === 'claim') { // 小游戏奖励申报：金额由客户端按表现上报，服务端封顶 × 当日衰减后才是入账金额
    const game = typeof msg.game === 'string' ? msg.game : '';
    const reply = (o) => sendWs(client, { type: 'claim_result', game, ...o });
    const pid = typeof msg.playerId === 'string' ? msg.playerId : '';
    if (!client.player || !PLAYER_ID_RE.test(pid) || pid !== client.playerId) return reply({ ok: false, reason: 'bad_player' }); // 必须是本连接 join 时登记的 ID
    if (typeof MINIGAME_CAPS[game] !== 'number') return reply({ ok: false, reason: 'unknown_game' });
    const amount = msg.amount;
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0) return reply({ ok: false, reason: 'bad_amount' });
    if (amount > MINIGAME_CAPS[game]) return reply({ ok: false, reason: 'over_cap', cap: MINIGAME_CAPS[game] }); // 超顶直接拒收，不按上限截断
    const used = claimCount(pid);
    if (used >= CLAIMS_PER_DAY) return reply({ ok: false, reason: 'daily_limit', remaining: 0 });
    if (amount === 0) return reply({ ok: true, granted: 0, index: used, decay: 1, remaining: CLAIMS_PER_DAY - used }); // 零收益不占当日次数
    if (!claimState.claims[pid] && Object.keys(claimState.claims).length >= MAX_CLAIM_PLAYERS) return reply({ ok: false, reason: 'busy' });
    const granted = Math.round(amount * CLAIM_DECAY[used]);
    claimState.claims[pid] = used + 1;
    if (!saveClaimState()) { claimState.claims[pid] = used; return reply({ ok: false, reason: 'state_error' }); } // 没记上账就不发奖
    return reply({ ok: true, granted, index: used + 1, decay: CLAIM_DECAY[used], remaining: CLAIMS_PER_DAY - used - 1 });
  }

  if (msg.type === 'interact' && client.player) {
    const target = clients.get(msg.targetId);
    const kind = msg.kind === 'redpacket' ? 'redpacket' : 'wave';
    if (kind === 'redpacket') {
      if (!target || target.id === client.id) return;
      if (rateLimited(client, 'redpacket', 30000)) {
        sendWs(client, { type: 'purchase_rejected', scene: 'redpacket', reason: 'cooldown' });
        return;
      }
      const day = new Date().toDateString();
      if (client._redDay !== day) { client._redDay = day; client._redCount = 0; }
      if ((client._redCount || 0) >= 20) {
        sendWs(client, { type: 'purchase_rejected', scene: 'redpacket', reason: 'daily_limit' });
        return;
      }
      if (!charge(client, 'redpacket', msg.money)) return;
      client._redCount = (client._redCount || 0) + 1;
      sendWs(target, { type: 'redpacket_received', fromName: client.player.name, amount: 20 });
      broadcast({ type: 'radio', fromId: client.id, fromName: client.player.name, text: `🧧 ${client.player.name} 给 ${target?.player?.name || '好友'} 发了一个 ¥20 街头红包！` });
    } else {
      if (rateLimited(client, 'wave', 3000)) return;
      if (target) sendWs(target, { type: 'wave_received', fromName: client.player.name });
      broadcast({ type: 'radio', fromId: client.id, fromName: client.player.name, text: `👋 ${client.player.name} 在五一广场向 ${target?.player?.name || '市民'} 打了个招呼！` });
    }
  }
}

// ===== HTTP 静态服务 + WebSocket Upgrade =====
const STATIC_DIRS = ['/src/', '/vendor/', '/utils/', '/assets/'];
const STATIC_FILES = new Set(['/', '/index.html', '/game.css', '/favicon.ico']);
const STATIC_EXTS = new Set(['.html', '.css', '.js', '.json', '.png', '.jpg', '.jpeg', '.webp', '.svg', '.glb', '.ico']);
// 20261225a：.glb 纳入压缩（模型几何未压缩，gzip 省约 68% 流量）；优先 brotli，压缩结果按 ETag 缓存避免重复压缩
const GZIP_EXTS = new Set(['.html', '.css', '.js', '.json', '.svg', '.glb']);
const compressCache = new Map(); // key: `${etag}:${enc}` -> Buffer
function compressCached(etag, enc, data, cb) {
  const key = `${etag}:${enc}`;
  const hit = compressCache.get(key);
  if (hit) return cb(null, hit);
  const done = (err, buf) => {
    if (!err && buf) {
      if (compressCache.size >= 64) compressCache.clear();
      compressCache.set(key, buf);
    }
    cb(err, buf);
  };
  if (enc === 'br') {
    zlib.brotliCompress(data, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }, done);
  } else {
    zlib.gzip(data, { level: 6 }, done);
  }
}
const server = http.createServer((req, res) => {
  let urlPath;
  try { urlPath = decodeURIComponent((req.url || '/').split('?')[0]); } catch { res.writeHead(400); return res.end('Bad Request'); }
  if (urlPath === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ ok: true, online: clients.size }));
  }
  const ext = urlPath === '/' ? '.html' : path.extname(urlPath).toLowerCase();
  const allowed = STATIC_FILES.has(urlPath) ||
    (STATIC_DIRS.some(d => urlPath.startsWith(d)) && STATIC_EXTS.has(ext));
  if (!allowed) { res.writeHead(404); return res.end('Not Found'); }

  const filePath = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);
  if (!path.resolve(filePath).startsWith(ROOT)) {
    res.writeHead(403); return res.end('Forbidden');
  }
  fs.stat(filePath, (statErr, st) => {
    if (statErr || !st.isFile()) { res.writeHead(404); return res.end('Not Found'); }
    const etag = `"${st.size}-${Math.floor(st.mtimeMs)}"`;
    const versioned = /[?&]v=/.test(req.url || '');
    const cache = ext === '.html' ? 'no-cache'
      : versioned ? 'public, max-age=31536000, immutable'
      : (ext === '.glb' || ext === '.png' || ext === '.jpg' || ext === '.jpeg' || ext === '.webp')
        ? 'public, max-age=86400' : 'public, max-age=3600';
    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, { ETag: etag, 'Cache-Control': cache });
      return res.end();
    }
    fs.readFile(filePath, (err, data) => {
      if (err) { res.writeHead(404); return res.end('Not Found'); }
      const headers = {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': cache,
        ETag: etag
      };
      const acceptEnc = req.headers['accept-encoding'] || '';
      const enc = /\bbr\b/.test(acceptEnc) ? 'br' : /\bgzip\b/.test(acceptEnc) ? 'gzip' : null;
      if (enc && GZIP_EXTS.has(ext) && data.length > 1024) {
        compressCached(etag, enc, data, (gzErr, gz) => {
          if (gzErr) { res.writeHead(200, headers); return res.end(req.method === 'HEAD' ? undefined : data); }
          headers['Content-Encoding'] = enc;
          headers.Vary = 'Accept-Encoding';
          res.writeHead(200, headers);
          res.end(req.method === 'HEAD' ? undefined : gz);
        });
        return;
      }
      res.writeHead(200, headers);
      if (req.method === 'HEAD') return res.end();
      res.end(data);
    });
  });
});

const ipConnCount = new Map();
server.on('upgrade', (req, socket) => {
  if (!req.url || !req.url.startsWith('/ws')) { socket.destroy(); return; }
  const key = req.headers['sec-websocket-key'];
  if (!key) { socket.destroy(); return; }
  const origin = req.headers.origin;
  if (origin) {
    try { if (new URL(origin).host !== req.headers.host) { socket.destroy(); return; } }
    catch { socket.destroy(); return; }
  }
  const ip = req.socket.remoteAddress || 'unknown';
  if ((ipConnCount.get(ip) || 0) >= 8) { socket.destroy(); return; }
  ipConnCount.set(ip, (ipConnCount.get(ip) || 0) + 1);
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
  );

  const clientId = 'p_' + crypto.randomBytes(4).toString('hex');
  const client = { id: clientId, socket, buf: Buffer.alloc(0), closed: false, player: null, lastAliveAt: Date.now() };
  clients.set(clientId, client);

  const heartbeat = setInterval(() => {
    if (client.closed) return;
    if (Date.now() - client.lastAliveAt > 75000) { cleanup(); socket.destroy(); return; }
    try { socket.write(Buffer.from([0x89, 0x00])); } catch {}
  }, 30000);

  const cleanup = () => {
    if (client.closed) return;
    client.closed = true;
    clearInterval(heartbeat);
    ipConnCount.set(ip, Math.max(0, (ipConnCount.get(ip) || 1) - 1));
    clients.delete(clientId);
    broadcast({ type: 'player_leave', id: clientId, onlineCount: clients.size });
  };

  socket.on('data', (chunk) => {
    client.lastAliveAt = Date.now();
    if (chunk.length > 65536) { cleanup(); socket.destroy(); return; }
    client.buf = Buffer.concat([client.buf, chunk]);
    if (client.buf.length > 65536) { cleanup(); socket.destroy(); return; }
    while (client.buf.length >= 2) {
      const b0 = client.buf[0], b1 = client.buf[1];
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f;
      let off = 2;
      if (len === 126) {
        if (client.buf.length < 4) return;
        len = client.buf.readUInt16BE(2); off = 4;
      } else if (len === 127) {
        if (client.buf.length < 10) return;
        len = Number(client.buf.readBigUInt64BE(2)); off = 10;
      }
      if (len > 16384) { cleanup(); socket.destroy(); return; } // 单帧上限 16KB
      const need = off + (masked ? 4 : 0) + len;
      if (client.buf.length < need) return;
      let payload = client.buf.subarray(off + (masked ? 4 : 0), need);
      if (masked) {
        const mask = client.buf.subarray(off, off + 4);
        payload = Buffer.from(payload);
        for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];
      }
      client.buf = client.buf.subarray(need);

      if (opcode === 0x8) { cleanup(); socket.end(); return; }
      if (opcode === 0x9) { // Ping -> Pong
        try { socket.write(Buffer.from([0x8a, 0x00])); } catch {}
        continue;
      }
      if (opcode === 0x0a) continue; // Pong 心跳回应
      if (opcode === 0x1) {
        handleMessage(client, payload.toString('utf8'));
      }
    }
  });

  socket.on('close', cleanup);
  socket.on('error', cleanup);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Changsha Life Multiplayer Server running at http://0.0.0.0:${PORT} (WS: /ws)`);
});
