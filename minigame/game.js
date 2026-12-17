// 《长沙人生 · Changsha Atlas》微信小游戏原生入口（Three.js + 1,604 栋真实 OSM 建筑 + 原生触控/分享/存档）
import { mainCanvas, sys, pixelRatio, createOffscreenCanvas } from './libs/weapp-adapter.js';
import * as THREE from './libs/three.module.js';

// ===== 1. 玩家持久化存档（微信原生 Storage）=====
const SAVE_KEY = 'cs_atlas_mg_v1';
const FATES = [
  { id: 'rich', prob: '5% 天选之子', title: '五一拆迁户', badge: '👑 拆迁户', money: 8888, debt: 0, desc: '五一广场手握三套拆迁房，开局就是全城焦点！' },
  { id: 'mid',  prob: '15% 青年才俊', title: '岳麓山学霸', badge: '🎓 学霸',   money: 600,  debt: 0, desc: '岳麓山下毕业即拿高薪 Offer，稳扎稳打冲击首富！' },
  { id: 'poor', prob: '80% 真实打工人', title: '负债打工人', badge: '💼 打工人', money: 120,  debt: 2000, desc: '揣着 ¥120 和 ¥2,000 账单挤下五一广场地铁，逆袭开始！' }
];

const SPOTS = [
  { id: 'ifs', name: 'IFS 国金中心 · 7F KAWS', x: 8.85, z: 5.7, note: '452米湖南第一高楼，屋顶与 KAWS 合影！' },
  { id: 'wuyi', name: '黄兴铜像步行街', x: 1.18, z: 23.9, note: '五一商圈人气核心，打卡必去！' },
  { id: 'taiping', name: '太平老街牌坊', x: -16.8, z: 6.6, note: '青砖马头墙与茶颜悦色发源老街。' },
  { id: 'pozi', name: '坡子街 · 火宫殿', x: -14.5, z: 27.0, note: '千年庙会小吃圣地，臭豆腐香气十里。' },
  { id: 'dufu', name: '杜甫江阁', x: -22.3, z: 56.7, note: '湘江东岸唐风名阁，绝美落日观景点。' },
  { id: 'oil', name: '长沙油脂厂 · 1936', x: -21.5, z: 63.8, note: '巨型纯白储油罐 + 红砖工业遗址文创园。' },
  { id: 'chaozong', name: '潮宗街历史街区', x: -9.0, z: -39.4, note: '麻石老巷与独立精品咖啡馆聚集地。' },
  { id: 'baiguo', name: '白果园 · 苏家巷', x: 19.2, z: 15.1, note: 'IFS 东侧宝藏 Citywalk 红砖老巷。' }
];

const SHOPS = [
  { id: 'tea', name: '太平老街·幽兰奶茶铺', cost: 900, div: 35 },
  { id: 'tofu', name: '坡子街·臭豆腐总店', cost: 1800, div: 75 },
  { id: 'live', name: '解放西·潮流 Livehouse', cost: 3600, div: 165 }
];

const RIVALS = [
  { name: 'IFS 拆迁王哥', worth: 12800 },
  { name: '太平街奶茶姐', worth: 4600 },
  { name: '坡子街臭豆腐哥', worth: 1850 },
  { name: '解放西 DJ 阿泽', worth: 920 }
];

let S = {
  created: false,
  fateId: 'poor',
  money: 120,
  debt: 2000,
  energy: 100,
  stamps: [],
  shops: [],
  house: false,
  lighting: 'day'
};
try {
  const raw = wx.getStorageSync(SAVE_KEY);
  if (raw) S = { ...S, ...JSON.parse(raw) };
} catch {}
const save = () => { try { wx.setStorageSync(SAVE_KEY, JSON.stringify(S)); } catch {} };
const getFate = () => FATES.find(f => f.id === S.fateId) || FATES[2];
const getNetWorth = () => {
  const shopVal = S.shops.reduce((a, id) => a + (SHOPS.find(x => x.id === id)?.cost || 0), 0);
  return Math.round(S.money + shopVal + (S.house ? 600 : 0) - S.debt);
};

// ===== 2. 开启微信原生转发卡片（右上角 ··· 及游戏内分享按钮）=====
if (wx.showShareMenu) {
  wx.showShareMenu({ withShareTicket: true, menus: ['shareAppMessage', 'shareTimeline'] });
}
if (wx.onShareAppMessage) {
  wx.onShareAppMessage(() => ({
    title: `我在 3D 长沙五一广场抽中【${getFate().title}】，当前身价 ¥${getNetWorth()}！`,
    query: 'from=share'
  }));
}

// ===== 3. 初始化 Three.js 3D 长沙建筑沙盘 =====
const W = sys.windowWidth;
const H = sys.windowHeight;
const renderer = new THREE.WebGLRenderer({ canvas: mainCanvas, antialias: false, preserveDrawingBuffer: false });
renderer.setSize(W, H, false);
renderer.setPixelRatio(Math.min(pixelRatio, 1.5));
renderer.autoClear = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdbe2e8);
scene.fog = new THREE.Fog(0xdbe2e8, 95, 230);

const camera = new THREE.PerspectiveCamera(40, W / H, 2, 290);
const camTarget = new THREE.Vector3(6, 0, 10);
const desiredTarget = new THREE.Vector3(6, 0, 10);
let zoomScale = 1.05, desiredZoom = 1.05;
let camYaw = -0.32, desiredYaw = -0.32;
const baseRadius = 56, baseHeight = 38;
const camOffsetVec = new THREE.Vector3();

const hemi = new THREE.HemisphereLight(0xf8fafc, 0xb8bfb4, 1.05);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff8ec, 1.38);
sun.position.set(48, 72, 38);
scene.add(sun);

function applyLighting(mode) {
  if (mode === 'sunset') {
    scene.background.setHex(0xe8cbb0); scene.fog.color.setHex(0xe8cbb0);
    hemi.color.setHex(0xffe4c4); sun.color.setHex(0xffad6b); sun.intensity = 1.42;
  } else if (mode === 'twilight') {
    scene.background.setHex(0x283a52); scene.fog.color.setHex(0x2d425c);
    hemi.color.setHex(0x93b4d8); sun.color.setHex(0xcbdff5); sun.intensity = 0.88;
  } else {
    scene.background.setHex(0xdbe2e8); scene.fog.color.setHex(0xdbe2e8);
    hemi.color.setHex(0xf8fafc); sun.color.setHex(0xfff8ec); sun.intensity = 1.38;
  }
}
applyLighting(S.lighting);

// 基础地形：湘江 + 东岸石板底图 + 柳叶形橘子洲 + 橘子洲大桥
const water = new THREE.Mesh(new THREE.PlaneGeometry(340, 280), new THREE.MeshLambertMaterial({ color: 0x72a5bc }));
water.rotation.x = -Math.PI / 2; water.position.y = -0.4;
scene.add(water);

const eastLand = new THREE.Mesh(new THREE.BoxGeometry(110, 1.2, 160), new THREE.MeshLambertMaterial({ color: 0xe6e4de }));
eastLand.position.set(31, -0.5, 12);
scene.add(eastLand);

const eastShore = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.32, 160), new THREE.MeshLambertMaterial({ color: 0xd4d2cc }));
eastShore.position.set(-24.2, -0.48, 12);
scene.add(eastShore);

const westLand = new THREE.Mesh(new THREE.BoxGeometry(56, 1.2, 160), new THREE.MeshLambertMaterial({ color: 0xdde1d6 }));
westLand.position.set(-96, -0.5, 12);
scene.add(westLand);

const isleShape = new THREE.Shape();
isleShape.moveTo(0, -34); isleShape.quadraticCurveTo(4.2, -16, 4.0, 2);
isleShape.quadraticCurveTo(3.6, 22, 0.2, 36); isleShape.quadraticCurveTo(-3.4, 22, -3.8, 2);
isleShape.quadraticCurveTo(-4.0, -16, 0, -34);
const isleGeo = new THREE.ExtrudeGeometry(isleShape, { depth: 0.7, bevelEnabled: false });
isleGeo.rotateX(-Math.PI / 2);
const island = new THREE.Mesh(isleGeo, new THREE.MeshLambertMaterial({ color: 0x9cb58e }));
island.position.set(-57.6, -0.42, 16);
scene.add(island);

const bridge = new THREE.Mesh(new THREE.BoxGeometry(46, 0.24, 3.6), new THREE.MeshLambertMaterial({ color: 0x9aa2ab }));
bridge.position.set(-47, 0.28, 0);
scene.add(bridge);

// 精雕核心地标：1:1 真实 452m IFS + 杜甫江阁 + 油脂厂白油罐 + 太平老街牌坊
function buildHeroLandmarks() {
  // IFS 国金中心 (14.2 x 6.8 裙楼 + 32.0 高 T1 + 22.5 高 T2)
  const ifs = new THREE.Group();
  const mGlass = new THREE.MeshLambertMaterial({ color: 0x526e85 });
  const mPod = new THREE.MeshLambertMaterial({ color: 0x354354 });
  const mStone = new THREE.MeshLambertMaterial({ color: 0xe0ddd5 });
  const mGold = new THREE.MeshLambertMaterial({ color: 0xd9a84e });
  const pod = new THREE.Mesh(new THREE.BoxGeometry(14.2, 2.2, 6.8), mStone); pod.position.y = 1.2;
  const podTop = new THREE.Mesh(new THREE.BoxGeometry(14.1, 1.15, 6.65), mPod); podTop.position.y = 2.88;
  const t1a = new THREE.Mesh(new THREE.BoxGeometry(2.35, 19.6, 1.85), mGlass); t1a.position.set(1.5, 13.2, 1.2);
  const t1b = new THREE.Mesh(new THREE.BoxGeometry(2.02, 5.8, 1.60), mGlass); t1b.position.set(1.5, 25.9, 1.2);
  const t1c = new THREE.Mesh(new THREE.BoxGeometry(1.68, 3.1, 1.34), mGlass); t1c.position.set(1.5, 30.35, 1.2);
  const t1g = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 1.46), mGold); t1g.position.set(1.5, 31.98, 1.2);
  const t2a = new THREE.Mesh(new THREE.BoxGeometry(2.1, 14.6, 1.72), mGlass); t2a.position.set(5.2, 10.7, -0.8);
  const t2b = new THREE.Mesh(new THREE.BoxGeometry(1.76, 4.4, 1.44), mGlass); t2b.position.set(5.2, 20.2, -0.8);
  // 7F KAWS 双雕塑
  const k1 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshLambertMaterial({ color: 0xd8dce0 })); k1.position.set(-4.5, 3.9, 0.8);
  const k2 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshLambertMaterial({ color: 0x2552c8 })); k2.position.set(-3.9, 3.9, 0.8);
  ifs.add(pod, podTop, t1a, t1b, t1c, t1g, t2a, t2b, k1, k2);
  ifs.position.set(8.85, 0, 5.7);
  scene.add(ifs);

  // 杜甫江阁
  const df = new THREE.Group();
  const dfW = new THREE.MeshLambertMaterial({ color: 0xf2eadb });
  const dfR = new THREE.MeshLambertMaterial({ color: 0x9c5e3a });
  [0, 1, 2, 3].forEach(lv => {
    const s = 2.1 - lv * 0.34;
    const b = new THREE.Mesh(new THREE.BoxGeometry(s, 0.62, s), dfW); b.position.y = 0.78 + lv * 0.92;
    const rf = new THREE.Mesh(new THREE.ConeGeometry(s * 0.98, 0.48, 4), dfR); rf.rotation.y = Math.PI / 4; rf.position.y = 1.24 + lv * 0.92;
    df.add(b, rf);
  });
  df.position.set(-22.3, 0, 56.7);
  scene.add(df);

  // 长沙油脂厂 · 1936 储油罐
  const oil = new THREE.Group();
  const mTank = new THREE.MeshLambertMaterial({ color: 0xf4f3ef });
  const mBand = new THREE.MeshLambertMaterial({ color: 0xc46d4c });
  [[-1.1, -0.6, 0.82, 2.3], [0.4, -0.6, 0.68, 1.9], [-0.35, 0.8, 0.58, 1.5]].forEach(([tx, tz, r, h]) => {
    const tk = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 14), mTank); tk.position.set(tx, h / 2 + 0.12, tz);
    const bd = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.02, r + 0.02, 0.16, 14), mBand); bd.position.set(tx, h * 0.72, tz);
    oil.add(tk, bd);
  });
  oil.position.set(-21.5, 0, 63.8);
  scene.add(oil);
}
buildHeroLandmarks();

// 读取本地打包的 1,604 栋真实 1:1 长沙 OSM 建筑 + 798 条贝塞尔平滑道路
function loadLocalAtlasOsm() {
  try {
    const fs = wx.getFileSystemManager();
    const text = fs.readFileSync('assets/changsha_atlas_osm.json', 'utf8');
    const osm = JSON.parse(text);
    const makeTex = (bg, line, winA, winB) => {
      const c = createOffscreenCanvas(); c.width = 128; c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, 128, 256);
      for (let y = 0; y < 256; y += 12) {
        ctx.fillStyle = line; ctx.fillRect(0, y, 128, 1.5);
        for (let x = 3; x < 125; x += 12) {
          ctx.fillStyle = ((x * 3 + y * 5) % 48 === 0) ? winB : winA;
          ctx.fillRect(x, y + 3, 8, 7);
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      return tex;
    };
    const wallMats = [
      new THREE.MeshLambertMaterial({ map: makeTex('#3f5769', '#7d98ac', '#2e4353', '#96b3c7') }),
      new THREE.MeshLambertMaterial({ map: makeTex('#688399', '#a6bfd1', '#536e84', '#bed5e6') }),
      new THREE.MeshLambertMaterial({ map: makeTex('#e5e2da', '#f5f4f0', '#bfc5cb', '#d8dce0') }),
      new THREE.MeshLambertMaterial({ map: makeTex('#be8169', '#dfb5a3', '#9e6651', '#d6a08b') }),
      new THREE.MeshLambertMaterial({ map: makeTex('#c9ced4', '#e6e9ec', '#a6aeb7', '#d5dae0') })
    ];
    const roofColors = [0xc9d3dc, 0xdde4eb, 0xf0eee8, 0xce947e, 0xdce0e5];
    const mkBk = () => ({ pos: [], norm: [], uv: [] });
    const wBks = [0, 1, 2, 3, 4].map(mkBk);
    const rBks = [0, 1, 2, 3, 4].map(mkBk);
    const y0 = 0.12;

    for (const b of (osm.buildings || [])) {
      const pts = b.p;
      if (!pts || pts.length < 3) continue;
      let cx = 0, cz = 0, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const [px, pz] of pts) {
        cx += px; cz += pz;
        if (px < minX) minX = px; if (px > maxX) maxX = px;
        if (pz < minZ) minZ = pz; if (pz > maxZ) maxZ = pz;
      }
      cx /= pts.length; cz /= pts.length;
      if (cx < -24.5 && cx > -55.5) continue;
      if ((b.n && /IFS/i.test(b.n)) || (cx >= 1.4 && cx <= 16.8 && cz >= 2.0 && cz <= 9.8)) continue;
      const minDim = Math.min(maxX - minX, maxZ - minZ);
      if (minDim < 0.30) continue;
      const safeH = Math.min(b.h, Math.max(1.5, minDim * 4.2));
      const y1 = y0 + safeH;
      const s = (b.s >= 0 && b.s <= 4) ? b.s : 2;
      const wb = wBks[s], rb = rBks[s];

      let sa = 0;
      for (let i = 0; i < pts.length; i++) {
        const [x1, z1] = pts[i], [x2, z2] = pts[(i + 1) % pts.length];
        sa += (x1 * z2 - x2 * z1);
      }
      const flip = sa > 0;
      let uAcc = 0;
      for (let i = 0; i < pts.length; i++) {
        const pA = pts[i], pB = pts[(i + 1) % pts.length];
        const [ax, az] = flip ? pB : pA;
        const [bx, bz] = flip ? pA : pB;
        const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
        if (len < 0.08) continue;
        const nx = dz / len, nz = -dx / len;
        const u0 = uAcc * 0.32, u1 = (uAcc + len) * 0.32, v1 = safeH * 0.34;
        uAcc += len;
        wb.pos.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az);
        for (let k = 0; k < 6; k++) wb.norm.push(nx, 0, nz);
        wb.uv.push(u0, 0, u1, 0, u1, v1, u0, 0, u1, v1, u0, v1);
      }
      const faces = THREE.ShapeUtils.triangulateShape(pts.map(([px, pz]) => new THREE.Vector2(px, pz)), []);
      for (const [ia, ib, ic] of faces) {
        const pa = pts[ia], pb = pts[ib], pc = pts[ic];
        rb.pos.push(pa[0], y1, pa[1], pc[0], y1, pc[1], pb[0], y1, pb[1]);
        rb.norm.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
        rb.uv.push(0, 0, 0, 0, 0, 0);
      }
    }
    const commit = (bk, mat) => {
      if (!bk.pos.length) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(bk.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(bk.norm, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(bk.uv, 2));
      scene.add(new THREE.Mesh(g, mat));
    };
    wBks.forEach((bk, i) => commit(bk, wallMats[i]));
    rBks.forEach((bk, i) => commit(bk, new THREE.MeshLambertMaterial({ color: roofColors[i] })));

    // 1024x1024 贝塞尔平滑道路贴图（小游戏首包内存友好、零碎片！）
    const MAP_SIZE = 116, MAP_CX = 34, MAP_CZ = 10, RES = 1024;
    const rc = createOffscreenCanvas(); rc.width = RES; rc.height = RES;
    const ctx = rc.getContext('2d');
    const toPx = (wx, wz) => [((wx - (MAP_CX - MAP_SIZE / 2)) / MAP_SIZE) * RES, ((wz - (MAP_CZ - MAP_SIZE / 2)) / MAP_SIZE) * RES];
    const ppu = RES / MAP_SIZE;
    ctx.fillStyle = '#a4bc93';
    for (const pk of (osm.parks || [])) {
      if (pk.length < 3) continue;
      ctx.beginPath();
      pk.forEach(([wx, wz], idx) => { const [px, py] = toPx(wx, wz); if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
      ctx.closePath(); ctx.fill();
    }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const drawR = (fn, ws, col) => {
      ctx.strokeStyle = col;
      for (const r of (osm.roads || [])) {
        if (!r.p || r.p.length < 2 || !fn(r)) continue;
        ctx.lineWidth = Math.max(1.2, (r.w || 0.8) * ws * ppu);
        ctx.beginPath();
        const p0 = toPx(r.p[0][0], r.p[0][1]); ctx.moveTo(p0[0], p0[1]);
        for (let i = 1; i < r.p.length - 1; i++) {
          const c = toPx(r.p[i][0], r.p[i][1]), n = toPx(r.p[i + 1][0], r.p[i + 1][1]);
          ctx.quadraticCurveTo(c[0], c[1], (c[0] + n[0]) * 0.5, (c[1] + n[1]) * 0.5);
        }
        const pl = toPx(r.p[r.p.length - 1][0], r.p[r.p.length - 1][1]); ctx.lineTo(pl[0], pl[1]);
        ctx.stroke();
      }
    };
    const isMain = r => r.c === 'trunk' || r.c === 'primary' || r.c === 'secondary';
    drawR(() => true, 1.05, '#dcdad4');
    drawR(r => !isMain(r), 0.72, '#cfd3d7');
    drawR(isMain, 0.92, '#a3abb4');

    const rTex = new THREE.CanvasTexture(rc);
    const rPlane = new THREE.Mesh(new THREE.PlaneGeometry(MAP_SIZE, MAP_SIZE), new THREE.MeshLambertMaterial({ map: rTex, transparent: true, depthWrite: false }));
    rPlane.rotation.x = -Math.PI / 2; rPlane.position.set(MAP_CX, 0.115, MAP_CZ);
    scene.add(rPlane);
  } catch (e) {
    console.error('OSM load error:', e);
  }
}
loadLocalAtlasOsm();

// ===== 4. 正交 2D HUD 叠加层（原生微信清晰中文胶囊按钮，零 DOM 依赖）=====
const hudCanvas = createOffscreenCanvas();
hudCanvas.width = Math.round(W * pixelRatio);
hudCanvas.height = Math.round(H * pixelRatio);
const hudCtx = hudCanvas.getContext('2d');
const hudTex = new THREE.CanvasTexture(hudCanvas);
hudTex.minFilter = THREE.LinearFilter;
const hudScene = new THREE.Scene();
const hudCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
hudScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: hudTex, transparent: true, depthTest: false })));

let hudButtons = [];
function drawPill(x, y, w, h, bg, border, text, textCol, fontSize = 13) {
  hudCtx.save();
  hudCtx.scale(pixelRatio, pixelRatio);
  const r = h / 2;
  hudCtx.beginPath();
  hudCtx.moveTo(x + r, y); hudCtx.arcTo(x + w, y, x + w, y + h, r);
  hudCtx.arcTo(x + w, y + h, x, y + h, r); hudCtx.arcTo(x, y + h, x, y, r);
  hudCtx.arcTo(x, y, x + w, y, r); hudCtx.closePath();
  hudCtx.fillStyle = bg; hudCtx.fill();
  if (border) { hudCtx.lineWidth = 1.5; hudCtx.strokeStyle = border; hudCtx.stroke(); }
  hudCtx.fillStyle = textCol;
  hudCtx.font = `bold ${fontSize}px sans-serif`;
  hudCtx.textAlign = 'center'; hudCtx.textBaseline = 'middle';
  hudCtx.fillText(text, x + w / 2, y + h / 2 + 0.5);
  hudCtx.restore();
}

function redrawHud() {
  hudCtx.clearRect(0, 0, hudCanvas.width, hudCanvas.height);
  hudButtons = [];
  // 精准避开微信官方右上角胶囊按钮（兼容所有刘海屏/灵动岛 iPhone 与安卓）
  let topY = Math.max(52, (sys.safeArea ? sys.safeArea.top : 36) + 12);
  try {
    if (wx.getMenuButtonBoundingClientRect) {
      const mb = wx.getMenuButtonBoundingClientRect();
      if (mb && mb.bottom) topY = Math.max(topY, mb.bottom + 8);
    }
  } catch {}
  const fate = getFate();

  // 顶部状态胶囊
  drawPill(12, topY, W - 24, 36, 'rgba(255,255,255,0.96)', '#cbd5e1',
    `🪙 ¥${S.money}   ⚡${S.energy}   ${fate.badge}   身价 ¥${getNetWorth()}`, '#0f172a', 12);

  // 右下角视角控制（光影 / 环绕 / 复位）
  const fabY = H - 122;
  const fabs = [
    { id: 'orbit', label: '⟳ 环绕', x: W - 214, w: 64 },
    { id: 'light', label: S.lighting === 'day' ? '☀️ 白天' : S.lighting === 'sunset' ? '🌅 夕阳' : '🌙 夜景', x: W - 144, w: 66 },
    { id: 'reset', label: '🎯 复位', x: W - 72, w: 60 }
  ];
  fabs.forEach(f => {
    drawPill(f.x, fabY, f.w, 32, 'rgba(255,255,255,0.94)', '#cbd5e1', f.label, '#0f172a', 11);
    hudButtons.push({ ...f, y: fabY, h: 32 });
  });

  // 底部 5 大核心玩法按钮栏
  const navY = H - 72;
  const items = [
    { id: 'work',   label: '💼 打工' },
    { id: 'spots',  label: `📸 打卡(${S.stamps.length}/${SPOTS.length})` },
    { id: 'shop',   label: '🏪 开店' },
    { id: 'rich',   label: '🏆 首富' },
    { id: 'share',  label: '🤝 分享' }
  ];
  const gap = 6, btnW = (W - 24 - gap * (items.length - 1)) / items.length;
  items.forEach((it, i) => {
    const bx = 12 + i * (btnW + gap);
    const isPrimary = it.id === 'work';
    drawPill(bx, navY, btnW, 44, isPrimary ? '#16a34a' : 'rgba(255,255,255,0.96)', isPrimary ? null : '#cbd5e1', it.label, isPrimary ? '#ffffff' : '#0f172a', 11);
    hudButtons.push({ id: it.id, x: bx, y: navY, w: btnW, h: 44 });
  });

  hudTex.needsUpdate = true;
}
redrawHud();

// 开局抽终身出身签
function ensureFateDrawn() {
  if (S.created) return;
  const r = Math.random();
  const f = r < 0.05 ? FATES[0] : (r < 0.20 ? FATES[1] : FATES[2]);
  S.fateId = f.id; S.money = f.money; S.debt = f.debt; S.created = true;
  save(); redrawHud();
  wx.showModal({
    title: `🎲 终身出身签：${f.title}`,
    content: `${f.prob}\n现金 ¥${f.money} · 负债 ¥${f.debt}\n${f.desc}\n（单指拖动地图，双指缩放与 360° 环绕）`,
    showCancel: false,
    confirmText: '进城逛五一！'
  });
}
setTimeout(ensureFateDrawn, 400);

// 店铺自动分红（每 35 秒）
setInterval(() => {
  if (!S.shops.length) return;
  const inc = S.shops.reduce((a, id) => a + (SHOPS.find(x => x.id === id)?.div || 0), 0);
  if (inc > 0) {
    S.money += inc; save(); redrawHud();
    wx.showToast({ title: `🏪 店铺分红 +¥${inc}`, icon: 'none' });
  }
}, 35000);

function handleHudClick(id) {
  if (id === 'orbit') { desiredYaw += Math.PI / 5; return; }
  if (id === 'light') {
    const order = ['day', 'sunset', 'twilight'];
    S.lighting = order[(order.indexOf(S.lighting) + 1) % order.length];
    applyLighting(S.lighting); save(); redrawHud(); return;
  }
  if (id === 'reset') { desiredTarget.set(6, 0, 10); desiredZoom = 1.05; desiredYaw = -0.32; return; }
  if (id === 'work') {
    if (S.energy < 10) {
      S.energy = 100; save(); redrawHud();
      wx.showToast({ title: '🥤 喝了杯茶颜悦色，精力回满！', icon: 'none' });
      return;
    }
    const jobs = [
      { n: '🛵 五一广场送外卖 (+¥28)', pay: 28, e: 12 },
      { n: '🧋 太平老街摇奶茶 (+¥38)', pay: 38, e: 14 },
      { n: '🌶️ 坡子街炸臭豆腐 (+¥45)', pay: 45, e: 16 },
      { n: '🕶️ IFS 潮流买手带货 (+¥68)', pay: 68, e: 20 }
    ];
    wx.showActionSheet({
      itemList: jobs.map(j => j.n),
      success: (res) => {
        const j = jobs[res.tapIndex];
        S.money += j.pay; S.energy = Math.max(0, S.energy - j.e);
        save(); redrawHud();
        wx.showToast({ title: `赚到 +¥${j.pay}！`, icon: 'success' });
      }
    });
  } else if (id === 'spots') {
    wx.showActionSheet({
      itemList: SPOTS.map(sp => `${S.stamps.includes(sp.id) ? '✅' : '📸'} ${sp.name}`),
      success: (res) => {
        const sp = SPOTS[res.tapIndex];
        desiredTarget.set(sp.x, 0, sp.z); desiredZoom = 0.68;
        if (!S.stamps.includes(sp.id)) {
          S.stamps.push(sp.id); S.money += 20; save(); redrawHud();
          wx.showModal({ title: `📸 打卡成功：${sp.name}`, content: `${sp.note}\n奖励 +¥20（已集齐 ${S.stamps.length}/${SPOTS.length} 枚）`, showCancel: false });
        } else {
          wx.showToast({ title: `已飞往 ${sp.name}`, icon: 'none' });
        }
      }
    });
  } else if (id === 'shop') {
    wx.showActionSheet({
      itemList: SHOPS.map(sh => `${S.shops.includes(sh.id) ? '✅ 营业中' : `¥${sh.cost}`} · ${sh.name}(+¥${sh.div}/35s)`),
      success: (res) => {
        const sh = SHOPS[res.tapIndex];
        if (S.shops.includes(sh.id)) return wx.showToast({ title: '该店正在自动分红中', icon: 'none' });
        if (S.money < sh.cost) return wx.showToast({ title: `还差 ¥${sh.cost - S.money}`, icon: 'none' });
        S.money -= sh.cost; S.shops.push(sh.id); save(); redrawHud();
        wx.showToast({ title: `🎉 盘下 ${sh.name}！`, icon: 'success' });
      }
    });
  } else if (id === 'rich') {
    const board = [...RIVALS, { name: '你（当前）', worth: getNetWorth() }].sort((a, b) => b.worth - a.worth);
    const lines = board.map((r, i) => `${i + 1}. ${r.name}：¥${r.worth}`).join('\n');
    wx.showModal({ title: '🏆 实时长沙首富榜', content: lines, showCancel: false });
  } else if (id === 'share') {
    if (wx.shareAppMessage) {
      wx.shareAppMessage({ title: `我在 3D 长沙五一广场抽中【${getFate().title}】，身价 ¥${getNetWorth()}！来测测你的出身签` });
    }
  }
}

// ===== 5. 微信原生多指触控：单指拖动 + 双指缩放/360° 环绕 + HUD 点击 =====
let touchStart = null, moved = false, prevPinch = 0, prevAngle = 0;
wx.onTouchStart((e) => {
  const ts = e.touches;
  if (ts.length === 1) {
    touchStart = { x: ts[0].clientX, y: ts[0].clientY, sx: ts[0].clientX, sy: ts[0].clientY };
    moved = false; prevPinch = 0;
  } else if (ts.length >= 2) {
    prevPinch = Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY) || 1;
    prevAngle = Math.atan2(ts[1].clientY - ts[0].clientY, ts[1].clientX - ts[0].clientX);
    moved = true;
  }
});

wx.onTouchMove((e) => {
  const ts = e.touches;
  if (ts.length === 1 && touchStart) {
    const dx = ts[0].clientX - touchStart.x, dy = ts[0].clientY - touchStart.y;
    touchStart.x = ts[0].clientX; touchStart.y = ts[0].clientY;
    if (Math.hypot(ts[0].clientX - touchStart.sx, ts[0].clientY - touchStart.sy) > 8) moved = true;
    const sp = 0.09 * zoomScale, cos = Math.cos(camYaw), sin = Math.sin(camYaw);
    desiredTarget.x = Math.max(-70, Math.min(50, desiredTarget.x + (-dx * cos - dy * sin) * sp));
    desiredTarget.z = Math.max(-45, Math.min(68, desiredTarget.z + (-dy * cos + dx * sin) * sp));
  } else if (ts.length >= 2) {
    const dist = Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY) || 1;
    const ang = Math.atan2(ts[1].clientY - ts[0].clientY, ts[1].clientX - ts[0].clientX);
    if (prevPinch > 0) {
      desiredZoom = Math.max(0.45, Math.min(1.85, desiredZoom * (prevPinch / dist)));
      let da = ang - prevAngle;
      if (da > Math.PI) da -= Math.PI * 2;
      if (da < -Math.PI) da += Math.PI * 2;
      if (Math.abs(da) < 0.35) desiredYaw -= da * 0.85;
    }
    prevPinch = dist; prevAngle = ang; moved = true;
  }
});

wx.onTouchEnd((e) => {
  if (!moved && touchStart && e.touches.length === 0) {
    const tx = touchStart.sx, ty = touchStart.sy;
    const hit = hudButtons.find(b => tx >= b.x && tx <= b.x + b.w && ty >= b.y && ty <= b.y + b.h);
    if (hit) handleHudClick(hit.id);
  }
  if (e.touches.length < 2) prevPinch = 0;
  if (e.touches.length === 0) touchStart = null;
});

// ===== 6. 60fps 主渲染循环 =====
function loop() {
  requestAnimationFrame(loop);
  camTarget.lerp(desiredTarget, 0.14);
  zoomScale += (desiredZoom - zoomScale) * 0.16;
  camYaw += (desiredYaw - camYaw) * 0.14;
  camOffsetVec.set(Math.sin(camYaw) * baseRadius * zoomScale, baseHeight * zoomScale, Math.cos(camYaw) * baseRadius * zoomScale);
  camera.position.copy(camTarget).add(camOffsetVec);
  camera.lookAt(camTarget);

  renderer.clear();
  renderer.render(scene, camera);
  renderer.clearDepth();
  renderer.render(hudScene, hudCam);
}
loop();
