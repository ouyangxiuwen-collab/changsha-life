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
const COSTS = { radio: 20, billboard: 150, seaplot: 88, redpacket: 20 };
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
    if (typeof msg.x === 'number' && typeof msg.z === 'number') {
      p.x = Math.max(-80, Math.min(50, msg.x));
      p.z = Math.max(-45, Math.min(60, msg.z));
    }
    client.player = p;
    worldState.richLedger[p.id] = { id: p.id, name: p.name, badge: p.badge, netWorth: p.netWorth, isNpc: false, lastSeen: Date.now() };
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
        nextCityEventAt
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
const GZIP_EXTS = new Set(['.html', '.css', '.js', '.json', '.svg']);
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
      const acceptGzip = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
      if (acceptGzip && GZIP_EXTS.has(ext) && data.length > 1024) {
        zlib.gzip(data, { level: 6 }, (gzErr, gz) => {
          if (gzErr) { res.writeHead(200, headers); return res.end(req.method === 'HEAD' ? undefined : data); }
          headers['Content-Encoding'] = 'gzip';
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
