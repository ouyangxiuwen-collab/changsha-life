// 长沙人生 · 1:1 真实长沙 GPS 经纬度 3D 地图 + 电影级 GLB 模型热插拔引擎
import * as THREE from 'three';
import { mergeGeometries } from '../utils/BufferGeometryUtils.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js?v=20261225a';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js?v=20261225a';

// 原点：黄兴中路五一大道南侧（OSM 烘焙坐标与此原点一致，勿改；五一大道中心线在 z≈-6.5，路口约在原点北175米）
export const GPS_ORIGIN = { lat: 28.1956, lng: 112.9765 };

// 100% 纯 1:1 线性米制投影（1 单位 = 25 米，纵横完全等比，彻底消除任何压扁或街区变形！）
export function gpsToWorld(lat, lng) {
  const x = (lng - GPS_ORIGIN.lng) * 3918;
  const z = -(lat - GPS_ORIGIN.lat) * 4433; // 北为 -Z，南为 +Z
  return { x: Number(x.toFixed(2)), z: Number(z.toFixed(2)) };
}

// 真实长沙核心地标 + 7 大网红游客打卡景点经纬度（GCJ-02）
export const REAL_GPS = {
  wuyi_center: { lat: 28.1956, lng: 112.9765 }, // 五一广场十字路口（地铁网红口）
  ifs:         { lat: 28.1937, lng: 112.9792 }, // IFS 国金中心（五一大道南、黄兴路东）
  taiping:     { lat: 28.19632, lng: 112.97191 }, // 太平老街牌坊（街心 x=-18.0、五一大道南口 z=-3.2；2026-12-20 纠偏，旧值偏东29米且在街中段）
  jiefangxi:   { lat: 28.1917, lng: 112.9752 }, // 解放西 · 超级零食王国
  wuyi:        { lat: 28.192791, lng: 112.976538 }, // 黄兴铜像（步行街北口中轴 x≈0.15、z≈12.45；2026-12-19 西移约26米纠偏）
  pozi:        { lat: 28.18982, lng: 112.9728 }, // 坡子街 · 火宫殿牌楼（坡子街南侧临街 z=25.6；2026-12-20 纠偏，旧值偏南35米不在街边）
  xihu:        { lat: 28.18676, lng: 112.96877 }, // 西湖路 · 杜甫江阁（吸附 OSM 杜甫江阁建筑中心 (-30.3, 39.2)，东岸岸线弯曲后临江落位）
  chaozong:    { lat: 28.2045, lng: 112.9742 }, // 潮宗街 · 湘雅路南（五一大道北）
  caie:        { lat: 28.1930, lng: 112.9835 }, // 蔡锷路 · 安家小区（IFS 以东）
  juzizhou:    { lat: 28.1758, lng: 112.9614 }, // 橘子洲雕塑（岛南部偏中、北退洲尖；南边草坪→广场→望江亭→洲头平台）
  yuelu:       { lat: 28.1868, lng: 112.9365 }, // 岳麓山 · 爱晚亭（湘江西岸）
  // 五一广场周边地道免费 Citywalk 街区与网红打卡点
  spot_metro:     { lat: 28.1963, lng: 112.9765 }, // 五一广场地铁网红出入口
  spot_wenheyou:  { lat: 28.19152, lng: 112.96992 }, // 超级文和友（吸附 OSM 长沙海信广场建筑中心 (-25.8, 18.1)）
  spot_oilfactory:{ lat: 28.1789, lng: 112.96928 }, // 长沙油脂厂·1936（湘江中路东侧临江落位 x=-28.3，巨型白色油罐文创园）
  spot_baiguoyuan:{ lat: 28.1922, lng: 112.9814 }, // 白果园 · 苏家巷（IFS东侧Citywalk）
  spot_fengying:  { lat: 28.1904, lng: 112.9818 }, // 丰盈西里文艺涂鸦巷
  spot_duzheng:   { lat: 28.1864, lng: 112.9812 }, // 都正街 · 高正街烟火老巷
  spot_xiwenmiao: { lat: 28.1846, lng: 112.9736 }, // 西文庙坪复古涂鸦老巷
  spot_pier:      { lat: 28.1982, lng: 112.96897 }, // 湘江风光带观景栈道（贴弯曲岸线 x=-29.5）
  spot_7up:       { lat: 28.19662, lng: 112.97354 }, // 五一新干线 / 7UP 潮玩街（吸附 OSM 五一新干线建筑中心 (-11.6, -4.5)，原坐标偏东南约 313 米）
  spot_yuefang:   { lat: 28.1872, lng: 112.9776 }, // 悦方 ID Mall 中心广场
  spot_cs_wall:   { lat: 28.1912, lng: 112.9788 }, // “长沙”网红大字打卡墙
  spot_benluobo:  { lat: 28.1932, lng: 112.9742 }, // 笨萝卜浏阳菜排队点
  spot_hualong:   { lat: 28.1886, lng: 112.9796 }, // 化龙池清吧小巷
  spot_nanmenkou: { lat: 28.1838, lng: 112.9756 }, // 南门口小吃夜市
  spot_church:    { lat: 28.20481, lng: 112.97265 }, // 潮宗街教堂 · 麻石老巷独立咖啡馆（吸附 OSM 潮宗街教堂建筑中心 (-15.1, -40.8)）
  spot_sunset:    { lat: 28.1915, lng: 112.96920 }  // 湘江风光带落日网红长椅（贴弯曲岸线 x=-28.6）
};

// 湘江东岸真实岸线（由 OSM 湘江中路西缘 + 风光带宽度拟合）：北部收窄、南部向西弯出，
// 杜甫江阁/海信广场/油脂厂等临江建筑都落在岸线东侧的陆地上，不再悬在直边水面上。
const SHORE_TABLE = [
  [-70, -22.5], [-55, -23.8], [-45, -24.8], [-35, -26.2], [-25, -28.6], [-15, -30.6],
  [-5, -31.6], [5, -31.8], [15, -30.6], [25, -30.0], [35, -31.4], [45, -31.6],
  [55, -32.4], [65, -33.2], [75, -34.2], [90, -36.0]
];
export function shoreX(z) {
  if (z <= SHORE_TABLE[0][0]) return SHORE_TABLE[0][1];
  for (let i = 1; i < SHORE_TABLE.length; i++) {
    const [z1, x1] = SHORE_TABLE[i];
    if (z <= z1) {
      const [z0, x0] = SHORE_TABLE[i - 1];
      const t = (z - z0) / (z1 - z0);
      return x0 + (x1 - x0) * (t * t * (3 - 2 * t)); // smoothstep 平滑弯曲
    }
  }
  return SHORE_TABLE[SHORE_TABLE.length - 1][1];
}

const westEdgeX = z => -68 + Math.sin(z * 0.045) * 1.6 + Math.sin(z * 0.013 + 1.2) * 1.1;

// 橘子洲中心线（按 OSM 岛上路网/建筑拟合：北段 x≈-54、南段渐西至 x≈-60；旧版岛心 x=-44.7 偏东约14单位/350米贴东岸）
export function isleCenterX(z) { return -54.8 - 0.048 * Math.max(-20, z); }

// 落位校验几何工具：点在多边形内 / 点到多边形距离（OSM 建筑轮廓，世界坐标）
export function pointInPolygon(x, z, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i], [xj, zj] = pts[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
export function distanceToPolygon(x, z, pts) {
  if (pointInPolygon(x, z, pts)) return 0;
  let best = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
    const dx = bx - ax, dz = bz - az;
    const len2 = dx * dx + dz * dz || 1e-9;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2));
    const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    if (d < best) best = d;
  }
  return best;
}

export class ChangshaLowPolyWorld {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.clock = new THREE.Clock();
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.gltfLoader = new GLTFLoader();

    // 默认镜头对准五一广场—IFS—湘江东岸：开场就能看到弯曲岸线、临江楼群与江面
    this.camTarget = new THREE.Vector3(-3, 0, 13);
    this.desiredTarget = new THREE.Vector3(-3, 0, 13);
    this.camOffset = new THREE.Vector3(0, 48, 42);
    this.zoomScale = 1.0;

    this.cars = [];
    this.boats = [];
    this.clouds = [];
    this.billboardMeshes = {};
    this.ledMats = [];        // IFS 巨幕 + 步行街屏带材质（呼吸发光/灯光秀统一调制）
    this.giantScreen = null;  // IFS 楼体巨型 LED 幕墙（bb_wuyi）
    this.ledBandScreens = []; // 黄兴步行街连续屏带（bb_ifs）
    this.airship = null;      // 空飘气艇横幅广告（拖当前包屏文案，点击开包屏面板）
    this.airshipBannerMats = [];
    this._airshipAngle = 0.6;
    this.emoteBubbles = [];   // 表情动作头顶气泡
    this._lightShowUntil = 0;
    this._lightShowWasOn = false;
    this.seaPlotMeshes = [];
    this.clickTargets = []; // 广告牌/巨幕/屏带可点网格（含边框背板，点边也命中）
    this._placementRegistry = []; // 广告牌/路灯/招牌等落位注册表，OSM 加载后统一校验不进建筑轮廓
    this._buildingFootprints = null;
    this._christmasOccluders = []; // 圣诞标签遮挡楼体包围盒
    this._pinOccluders = [];       // 全部标记遮挡楼体包围盒（节流判定）
    this._pinOccAt = 0;
    this.placementAudit = null;
    this.pinAnchors = [];
    this.districtMeshes = {};
    this.playerHouse = null;
    this.playerTower = null;
    this.playerSim = null;
    this.playerTarget = new THREE.Vector3(0.15, 0.15, 19);
    this.citizens = [];
    this.remotePlayers = new Map(); // playerId -> { mesh, target: Vector3, el, data, _vis }

    this.initRenderer();
    this.buildTerrainAndWater();
    this.buildRoadsAndBridge();
    this.buildChangshaLandmarks();
    this.buildTouristAttractions();
    this.buildResidentialHomes();
    this.buildGiantBillboards();
    this.buildLedScreens();
    this.buildAirship();
    this.buildChristmasTree(); // IFS楼下巨型圣诞树（留言球服务端同步）
    this.buildChangyaSchool(); // 地图最北边长雅中学
    this.buildNeonSigns();
    this.buildRiverReflections();
    this.buildBridgeLights();
    this.buildSeaPlots();
    this.buildTreesCarsBoatsClouds();
    this.buildCoreDistrictDetail();
    this.buildPlayerAndCitizens();
    // 城市几何/贴图构建与 GLB 解析较重，延后到首帧之后，页面先打开、城市随后浮现
    setTimeout(() => this.loadOsmCityLayer(), 30);
    // 20261225a：GLB 不再等 500ms，首帧后立刻并行拉（核心地标排前，远景橘子洲/大桥排后占连接队列尾）
    setTimeout(() => this.loadCustomGlbModels(), 0);
    this.bindDragAndClick();
    this.progress(52, '五一广场街区就位，正在铺设真实建筑…');
    this.animate();
  }

  // ---- 落位校验：道具不得落在建筑轮廓内（借鉴微缩城市生成的选景避让思路，自行实现）----
  registerPlacement(entry) { this._placementRegistry.push(entry); }
  placementClear(x, z, clearance = 0.15) {
    if (!this._buildingFootprints) return true;
    for (const fp of this._buildingFootprints) {
      if (x < fp.minX - clearance || x > fp.maxX + clearance || z < fp.minZ - clearance || z > fp.maxZ + clearance) continue;
      if (distanceToPolygon(x, z, fp.pts) <= clearance) return false;
    }
    return true;
  }
  findClearPlacement(x, z, clearance = 0.15, maxR = 3.0) {
    if (this.placementClear(x, z, clearance)) return { x, z, moved: false };
    for (let r = 0.25; r <= maxR; r += 0.25) {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2 + r;
        const nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r;
        if (this.placementClear(nx, nz, clearance)) return { x: nx, z: nz, moved: true };
      }
    }
    return null;
  }
  auditPlacements() {
    const stats = { checked: 0, moved: 0, unresolved: 0, details: [] };
    for (const e of this._placementRegistry) {
      const cur = e.getPos();
      stats.checked++;
      const found = this.findClearPlacement(cur.x, cur.z, e.clearance ?? 0.15, e.maxR ?? 3.0);
      if (!found) { stats.unresolved++; stats.details.push(`${e.label} 未找到空位`); continue; }
      if (found.moved) {
        e.setPos(found.x, found.z);
        stats.moved++;
        stats.details.push(`${e.label} (${cur.x.toFixed(1)},${cur.z.toFixed(1)})→(${found.x.toFixed(1)},${found.z.toFixed(1)})`);
      }
    }
    this.placementAudit = stats;
    console.info('[placement-audit]', JSON.stringify(stats));
    return stats;
  }

  progress(pct, label) {
    if (this.callbacks.onProgress) { try { this.callbacks.onProgress(pct, label); } catch {} }
  }

  initRenderer() {
    this.isMobile = /Mobi|Android|iPhone|iPad|MicroMessenger/i.test(navigator.userAgent) ||
      ((navigator.maxTouchPoints || 0) > 0 && Math.min(window.innerWidth, window.innerHeight) < 900);
    this.zoomScale = 1.0;
    this.desiredZoom = 0.96;
    this.camYaw = -0.32;
    this.desiredYaw = -0.32;
    this.baseCamRadius = 56;
    this.baseCamHeight = 38;
    this.wasDragging = false;
    this._projVec = new THREE.Vector3();
    this._camOffsetVec = new THREE.Vector3();
    // 相机物理：速度 + 弹簧（惯性滑行 / 轻微过冲回弹，帧率无关）
    this._targetVel = new THREE.Vector3();
    this._yawVel = 0;
    this._zoomVel = 0;
    this._dragging = false;
    this._districtPulse = {};   // id -> {x: 位移, v: 速度, base: 基础缩放}
    this._ripples = [];
    this.sunDir = new THREE.Vector3(48, 72, 38).normalize();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xb9c9d6);
    { const skyGeo = new THREE.SphereGeometry(300, 32, 16);
      this.skyUniforms = {
        top: { value: new THREE.Color(0x5d87ad) },
        mid: { value: new THREE.Color(0xaec3d2) },
        bot: { value: new THREE.Color(0xd3d8d6) },
        sunDir: { value: this.sunDir },
        sunCol: { value: new THREE.Color(0xfff0d0) }
      };
      const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: this.skyUniforms,
        vertexShader: 'varying vec3 vP; void main(){ vP=position-cameraPosition; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
        fragmentShader: [
          'varying vec3 vP; uniform vec3 top; uniform vec3 mid; uniform vec3 bot; uniform vec3 sunDir; uniform vec3 sunCol;',
          'void main(){ vec3 d=normalize(vP); float h=d.y;',
          ' vec3 c=h>0.10?mix(mid,top,pow(smoothstep(0.10,0.72,h),0.8)):mix(bot,mid,smoothstep(-0.025,0.10,h));',
          ' float s=max(dot(d,normalize(sunDir)),0.0);',
          ' c+=sunCol*(pow(s,850.0)*2.1+pow(s,35.0)*0.23+pow(s,5.0)*0.07);',
          ' gl_FragColor=vec4(c,1.0);',
          '#include <tonemapping_fragment>',
          '#include <colorspace_fragment>',
          '}'
        ].join('\n') });
      const sky = new THREE.Mesh(skyGeo, skyMat);
      sky.renderOrder = -10;
      this.scene.add(sky); }
    // 远景大气雾（近景保持通透，远处自然融入地平线，像真实航拍的空气透视）
    this.scene.fog = new THREE.Fog(0xc3d0da, 135, 350);

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(w > h ? 33 : 41, w / h, 3, 360);
    this.camera.position.copy(this.camTarget).add(this.camOffset);
    this.camera.lookAt(this.camTarget);

    { const probe = document.createElement('canvas').getContext('webgl2');
      const dbg = probe && probe.getExtension('WEBGL_debug_renderer_info');
      const rn = dbg ? String(probe.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
      this._softwareGL = /swiftshader|llvmpipe|software/i.test(rn);
      this._webgl2 = !!probe; }
    // 20261222a 手机流畅优先：多数手机先以流畅档进城（进城不卡），帧率富余再自动升回精细档
    // 20261224a：优化版真机仍卡，手机一律流畅档进城，帧率持续富余才升精细档
    this._quality = this.isMobile ? 1 : 0; // 0 精细基线 / 1 流畅 / 2 省电，运行时按帧率自动升降
    this._qualityChangedAt = performance.now();
    this._fpsFrames = 0; this._fpsTime = 0; this._lastFrameAt = 0;
    // 有后处理离屏通道时默认帧缓冲的抗锯齿纯属浪费填充率，关掉
    this.renderer = new THREE.WebGLRenderer({ antialias: !this._softwareGL && !this._webgl2, powerPreference: 'high-performance', stencil: false });
    if (this._softwareGL) this.renderer.setPixelRatio(0.85); else this._applyPixelRatio(w, h);
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = !this._softwareGL;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false; // 阴影隔帧刷新（animate 内按档位触发），静态城景不每帧重绘投影
    this.renderer.shadowMap.needsUpdate = true;
    this._shadowFrame = 0; this._shadowForce = true;
    this.container.appendChild(this.renderer.domElement);
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      if (this.callbacks.onContextLost) { try { this.callbacks.onContextLost(); } catch {} }
    }, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', () => this.resize(), false);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.clock.getDelta(); });

    // 环境反射：手机/桌面统一开启（玻璃幕墙背光面靠天空反射才不会发黑）；软件渲染跳过保流畅
    if (!this._softwareGL) {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    }

    this.hemi = new THREE.HemisphereLight(0xdcebf7, 0x7e8884, 0.72);
    this.scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xfff6ea, 3.0);
    this.sun.castShadow = true;
    // 2048×2048 阴影贴图（流畅档 1024），阴影相机跟随镜头焦点并做纹素对齐，旋转不闪烁
    const shadowSize = this.isMobile ? (this._quality >= 1 ? 640 : 1024) : (this._quality >= 1 ? 1024 : 2048);
    this.sun.shadow.mapSize.set(shadowSize, shadowSize);
    this.sun.shadow.camera.near = 30;
    this.sun.shadow.camera.far = 230;
    this._shadowD = 52;
    const d = this._shadowD;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.bias = -0.00015;
    this.sun.shadow.normalBias = 0.028;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    this.cityGlow = new THREE.PointLight(0xffe2b8, 0, 75);
    this.cityGlow.visible = false; // 20261225a：默认白天强度 0 先关灯，setLightingMode 按时段开关
    this.cityGlow.position.set(4, 12, 14);
    this.scene.add(this.cityGlow);

    this.setupPostChain(w, h);
    this.updateSunShadow(true);

    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 120));
  }

  // 20261225a：手机纹理各向异性封顶 4（立面/路面原 16、招牌原 8，斜视角带宽浪费大）
  _aniso(cap) {
    const max = this.renderer?.capabilities.getMaxAnisotropy() || 1;
    return Math.min(this.isMobile ? Math.min(cap, 4) : cap, max);
  }

  _applyPixelRatio(w, h) {
    // 20261222a：手机填充率是卡顿主因，DPR 与总像素预算按档收紧（桌面不变）
    const q = this._quality || 0;
    if (this.isMobile) {
      const dprCap = q === 2 ? 0.9 : q === 1 ? 1.15 : 1.35;
      const cap = q === 2 ? 420000 : q === 1 ? 700000 : 1050000;
      const scale = Math.sqrt(cap / Math.max(1, w * h));
      this.renderer.setPixelRatio(Math.max(0.75, Math.min(window.devicePixelRatio || 1, dprCap, scale)));
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, q === 2 ? 1.15 : q === 1 ? 1.4 : 2);
    const cap = 4200000 * (q === 2 ? 0.40 : q === 1 ? 0.60 : 1);
    const scale = Math.sqrt(cap / Math.max(1, w * h));
    this.renderer.setPixelRatio(Math.max(1, Math.min(dpr, scale)));
  }

  // 运行时自适应画质：只动像素预算/阴影分辨率/颗粒，不动材质与调色，精细化画面基线不回调
  applyQuality(tier) {
    tier = Math.max(0, Math.min(2, tier));
    if (tier === this._quality || this._softwareGL) return;
    this._quality = tier;
    this._qualityChangedAt = performance.now();
    const shadowSize = this.isMobile ? (tier >= 2 ? 512 : tier >= 1 ? 640 : 1024)
      : (tier >= 2 ? 768 : tier >= 1 ? 1024 : 2048);
    if (this.sun && this.sun.shadow.mapSize.x !== shadowSize) {
      this.sun.shadow.mapSize.set(shadowSize, shadowSize);
      if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    }
    if (this.sun) this.sun.castShadow = tier < 2; // 省电档关阴影投影
    this._shadowForce = true;
    if (this.post) {
      this.post.uniforms.grainAmt.value = tier >= 2 ? 0 : 0.0035;
      this._rebuildPostRT(); // 降档必须真降 MSAA/RT 格式，否则填充率纹丝不动
    }
    this.resize();
    if (this.callbacks.onQuality) { try { this.callbacks.onQuality(tier); } catch {} }
  }

  _watchFps(now) {
    if (this._softwareGL || document.hidden) { this._lastFrameAt = now; return; }
    if (this._lastFrameAt) { this._fpsTime += now - this._lastFrameAt; this._fpsFrames++; }
    this._lastFrameAt = now;
    if (this._fpsFrames < 45 && this._fpsTime < 1200) return; // 约每 1 秒评估一次，卡了马上降
    const fps = this._fpsFrames * 1000 / Math.max(1, this._fpsTime);
    this._fpsFrames = 0; this._fpsTime = 0;
    if (now - this._qualityChangedAt < 2500) return; // 加载期抖动不触发降档
    const dropAt = this.isMobile ? 50 : 32;
    if (fps < 26 && this._quality < 2) this.applyQuality(2); // 极卡直接省电档，不逐级熬
    else if (fps < dropAt && this._quality < 2) this.applyQuality(this._quality + 1);
    else if (fps > 58 && this._quality > 0 && now - this._qualityChangedAt > 15000) this.applyQuality(this._quality - 1);
  }

  // 后处理 RT 参数随档位：手机一律 8bit（HalfFloat 解析带宽翻倍），流畅/省电档关 MSAA
  _postRTParams() {
    const q = this._quality || 0;
    return {
      type: this.isMobile ? THREE.UnsignedByteType : THREE.HalfFloatType,
      samples: this.isMobile ? (q >= 1 ? 0 : 2) : 4
    };
  }
  _makePostRT(w, h) {
    const pr = this.renderer.getPixelRatio();
    const depthTexture = new THREE.DepthTexture(Math.floor(w * pr), Math.floor(h * pr));
    const { type, samples } = this._postRTParams();
    return new THREE.WebGLRenderTarget(Math.floor(w * pr), Math.floor(h * pr), {
      type, samples, depthTexture, depthBuffer: true, stencilBuffer: false
    });
  }
  _rebuildPostRT() {
    if (!this.post) return;
    const { type, samples } = this._postRTParams();
    if (this.post.rt.texture.type === type && this.post.rt.samples === samples) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const old = this.post.rt;
    this.post.rt = this._makePostRT(w, h);
    this.post.uniforms.tDiffuse.value = this.post.rt.texture;
    this.post.uniforms.tDepth.value = this.post.rt.depthTexture;
    old.depthTexture?.dispose(); old.dispose();
  }

  // 多通道渲染：4× MSAA 离屏渲染（含深度）→ 自定义合成 Shader
  // 合成包含：空气透视雾、远景景深柔化、ACES 电影调色、暗角、细腻胶片颗粒
  setupPostChain(w, h) {
    this.post = null;
    if (this._softwareGL) {
      this.renderer.setPixelRatio(0.85);
      this.renderer.setSize(w, h);
    }
    if (!this.renderer.capabilities.isWebGL2 || this._softwareGL) {
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.05;
      return;
    }
    this.renderer.toneMapping = THREE.NoToneMapping; // 调色统一在合成通道做，避免双重映射
    const pr = this.renderer.getPixelRatio();
    const rt = this._makePostRT(w, h);
    const depthTexture = rt.depthTexture;
    const uniforms = {
      tDiffuse: { value: rt.texture },
      tDepth: { value: depthTexture },
      cameraNear: { value: this.camera.near },
      cameraFar: { value: this.camera.far },
      resolution: { value: new THREE.Vector2(w * pr, h * pr) },
      time: { value: 0 },
      exposure: { value: 1.08 },
      saturation: { value: 1.00 },
      vignetteAmt: { value: 0.055 },
      grainAmt: { value: 0.0035 },
      hazeColor: { value: new THREE.Color(0xc3d0da) },
      hazeStrength: { value: 0.30 }
    };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }',
      fragmentShader: [
        'uniform sampler2D tDiffuse; uniform sampler2D tDepth;',
        'uniform float cameraNear; uniform float cameraFar; uniform vec2 resolution;',
        'uniform float time; uniform float exposure; uniform float saturation;',
        'uniform float vignetteAmt; uniform float grainAmt;',
        'uniform vec3 hazeColor; uniform float hazeStrength;',
        'varying vec2 vUv;',
        'float readDist(vec2 uv){ float d=texture2D(tDepth,uv).x;',
        ' float viewZ=(cameraNear*cameraFar)/((cameraFar-cameraNear)*d-cameraFar); return -viewZ; }',
        'float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }',
        'void main(){',
        ' float dist=readDist(vUv);',
        // 航拍大景深：保留道路和立面细节，远景仅做空气透视。
        ' vec3 col=texture2D(tDiffuse,vUv).rgb;',
        // 空气透视：距离越远越融入天光（真实航拍的层次感）
        ' float hf=(1.0-exp(-max(dist-70.0,0.0)*0.0032))*hazeStrength;',
        ' hf*=1.0-0.70*smoothstep(275.0,cameraFar,dist);',
        ' col=mix(col,hazeColor,clamp(hf,0.0,0.72));',
        // ACES 电影调色 + 饱和/对比微调
        ' col*=exposure;',
        ' col=clamp((col*(2.51*col+0.03))/(col*(2.43*col+0.59)+0.14),0.0,1.0);',
        ' float lum=dot(col,vec3(0.2126,0.7152,0.0722));',
        ' col=mix(vec3(lum),col,saturation);',
        ' col=mix(col,col*col*(3.0-2.0*col),0.06);',
        ' col+=vec3(0.002,0.003,0.004)*(1.0-lum);', // 暗部轻微偏蓝（天空填充光）
        // 暗角 + 细腻颗粒（相机痕迹，幅度克制防闪烁）
        ' float vig=1.0-smoothstep(0.45,1.25,length((vUv-0.5)*vec2(1.25,1.0))*1.6);',
        ' col*=mix(1.0-vignetteAmt,1.0,vig);',
        ' float g=hash(vUv*resolution+fract(time)*371.0)-0.5;',
        ' col+=g*grainAmt*(1.0-lum*0.65);',
        // 线性 → sRGB 输出
        ' col=max(col,0.0);',
        ' col=mix(12.92*col,1.055*pow(col,vec3(1.0/2.4))-0.055,step(0.0031308,col));',
        ' gl_FragColor=vec4(col,1.0); }'
      ].join('\n')
    });
    const postScene = new THREE.Scene();
    postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
    this.post = { rt, uniforms, scene: postScene, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
  }

  // 阴影相机跟随焦点 + 纹素对齐（texel snapping）：旋转/平移时阴影边缘不游动闪烁
  updateSunShadow(force = false) {
    const d = Math.max(30, Math.min(66, 52 * this.zoomScale));
    if (force || Math.abs(d - this._shadowD) > 3) {
      this._shadowD = d;
      const sc = this.sun.shadow.camera;
      sc.left = -d; sc.right = d; sc.top = d; sc.bottom = -d;
      sc.updateProjectionMatrix();
    }
    const texel = (2 * this._shadowD) / (this.sun.shadow.mapSize.x || 2048);
    const eye = this._camOffsetVec.copy(this.camTarget).addScaledVector(this.sunDir, 120);
    const T = this._shadowTmp || (this._shadowTmp = {
      m: new THREE.Matrix4(), up: new THREE.Vector3(0, 1, 0),
      x: new THREE.Vector3(), y: new THREE.Vector3(), snapped: new THREE.Vector3()
    });
    const e = T.m.lookAt(eye, this.camTarget, T.up).elements;
    const xAxis = T.x.set(e[0], e[1], e[2]);
    const yAxis = T.y.set(e[4], e[5], e[6]);
    const px = this.camTarget.dot(xAxis), py = this.camTarget.dot(yAxis);
    const snapped = T.snapped.copy(this.camTarget)
      .addScaledVector(xAxis, Math.round(px / texel) * texel - px)
      .addScaledVector(yAxis, Math.round(py / texel) * texel - py);
    this.sun.position.copy(snapped).addScaledVector(this.sunDir, 120);
    this.sun.target.position.copy(snapped);
    this.sun.target.updateMatrixWorld();
  }


  // 电影级 .glb 模型热插拔（仅列已存在文件，缺失地标用程序化模型，避免404）：坡子街/解放西/爱晚亭为程序化地标
  loadCustomGlbModels() {
    // 20261225a：核心区地标先发请求，远景橘子洲排最后；大桥在 slots 全部发出后再发
    const slots = [
      { id: 'ifs', file: 'ifs.glb', targetHeight: 452 / 12.5 }, // 竖向统一12.5m/单位：IFS T1 452m=36.16u
      { id: 'wuyi', file: 'huangxing.glb', targetHeight: 2.8 },
      { id: 'taiping', file: 'taiping.glb', targetHeight: 3.0 },
      { id: 'xihu', file: 'dufu.glb', targetHeight: 4.8 },
      { id: 'spot_oilfactory', file: 'oilfactory.glb', targetHeight: 3.2 },
      { id: 'juzizhou', file: 'juzizhou.glb', targetHeight: 4.2, rotationY: Math.PI / 4 } // 坐北朝东南：模型面朝 +Z，绕 Y 转 45° 朝东南
    ];
    let glbSettled = 0;
    const glbDone = () => {
      glbSettled++;
      const pct = 86 + Math.round(14 * glbSettled / slots.length);
      this.progress(pct, glbSettled >= slots.length ? '长沙城已就位' : '正在安放地标建筑…');
    };
    // 20261225a：文件清单固定存在，去掉 HEAD 预检与 320ms 错峰，失败走 loader 错误回调同样计数
    slots.forEach(({ id, file, targetHeight, rotationY }) => {
      const url = `./assets/models/${file}?v=20261214d`;
      this.gltfLoader.load(url, (gltf) => {
          const model = gltf.scene;
          // 【地标形态纠错样板 20261219，未部署】黄兴铜像去帽、杜甫江阁删虚构宝顶尖塔：
          // GLB 节点有命名（HatBrim/HatTop、Spire_*），在包围盒/缩放计算前整节点移除，
          // 这样 targetHeight 按去帽/去尖后的真实轮廓重新缩放，不留悬空残件。
          if (id === 'wuyi') ['HatBrim', 'HatTop'].forEach(n => model.getObjectByName(n)?.removeFromParent());
          if (id === 'xihu') ['Spire_Base', 'Spire_Orb', 'Spire_Tip'].forEach(n => model.getObjectByName(n)?.removeFromParent());
          // juzizhou.glb 已按真实比例 高32×长83×宽41 建模（缓坡山体肩部+大头像+两侧后飘头发），不再拉伸变形
          const box = new THREE.Box3().setFromObject(model);
          const size = new THREE.Vector3();
          box.getSize(size);
          const scale = targetHeight / Math.max(0.1, size.y);
          model.scale.setScalar(scale);
          // 自动居中 X/Z 并对齐底部贴地，任何 Blender / 混元3D 导出的模型都能即插即用
          const newBox = new THREE.Box3().setFromObject(model);
          const center = new THREE.Vector3();
          newBox.getCenter(center);
          model.position.x -= center.x;
          model.position.z -= center.z;
          model.position.y -= newBox.min.y - 0.21;
          // 【样板】太平牌坊收窄（宽 3.61→约2.24 单位）、杜甫江阁南北拉长（z×1.18、x×0.94）
          if (id === 'taiping') model.scale.x *= 0.62;
          if (id === 'xihu') { model.scale.z *= 1.18; model.scale.x *= 0.94; }
          if (id === 'wuyi') model.traverse(c => { // 黄兴铜像广场底盘缩小，避免压步行街口
            if (c.name === 'Plaza' || c.name === 'PlazaStep') { c.scale.x *= 0.45; c.scale.z *= 0.45; } // 2026-12-20 广场圆盘直径约48米收至约28米，不再压解放西路与步行街口
          });
          model.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true;
            if (id === 'ifs') {
              // 保留 GLB 原始材质色（旧版统一刷成 >1 暖白，裙楼过曝、双塔与雾天融成一片看不见）
              const ms = Array.isArray(c.material) ? c.material : [c.material];
              ms.forEach(m => { if (!m || !m.color) return;
                if (m.name === 'IFS_Glass') m.color.setRGB(0.62, 0.78, 0.92); // 深蓝幕墙，与天空拉开对比
                else if (m.name === 'IFS_Limestone') m.color.multiplyScalar(0.92);
                m.envMapIntensity = 1.15;
              });
            }
            if (id === 'xihu') {
              const ms2 = Array.isArray(c.material) ? c.material : [c.material];
              ms2.forEach(m => { if (m && m.emissive) { m.emissive.setHex(0xff9a3d); m.emissiveIntensity = (this._lightMode === 'sunset' || this._lightMode === 'twilight') ? 0.85 : 0; (this.dufuGlowMats = this.dufuGlowMats || []).push(m); } });
            }
            const mats = Array.isArray(c.material) ? c.material : [c.material];
            mats.forEach(m => { if (m && 'envMapIntensity' in m) m.envMapIntensity = 1.0;
              if (m && m.map) m.map.anisotropy = Math.min(this.isMobile ? 2 : 8, this.renderer.capabilities.getMaxAnisotropy()); });
          } });
          const oldGroup = this.districtMeshes[id];
          if (oldGroup) {
            const pos = oldGroup.position.clone();
            this.scene.remove(oldGroup);
            const wrap = new THREE.Group();
            wrap.position.copy(pos);
            if (rotationY) wrap.rotation.y = rotationY;
            wrap.add(model);
            this.scene.add(wrap);
            this.districtMeshes[id] = wrap;
            if (id === 'ifs') { // 双塔/裙楼包围盒：镜头转到楼后时标签隐藏
              wrap.updateMatrixWorld(true);
              wrap.traverse(c => {
                if (!c.isMesh) return;
                const bb = new THREE.Box3().setFromObject(c);
                if (bb.max.y - bb.min.y > 2.5 && isFinite(bb.min.x)) {
                  const ob = { minX: bb.min.x, maxX: bb.max.x, minY: bb.min.y, maxY: bb.max.y, minZ: bb.min.z, maxZ: bb.max.z };
                  this._christmasOccluders.push(ob); this._pinOccluders.push(ob);
                }
              });
            }
            r3Landmark(this,id,model);
            this.landmarkSampleFix(id, model, wrap); // 【样板】匾额/油罐群/连廊补件
          }
          glbDone();
        }, undefined, () => glbDone());
    });
    this.loadBridgeGlb();
  }

  // 【地标形态纠错样板 20261219，未部署】GLB 加载后的补件：太平匾字、油罐群扩容+锈迹、杜甫江阁南北连廊。
  // 全部程序化贴图、合批几何，不改地图 JSON/GPS/玩法；wrap 局部坐标 = 世界坐标减地标落位。
  landmarkSampleFix(id, model, wrap) {
    const rustTex = () => { // 锈迹斑驳罐壁：灰白底+竖向锈痕+横向焊缝+斑块
      if (this._rustTex) return this._rustTex;
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const x = c.getContext('2d');
      x.fillStyle = '#e3ded2'; x.fillRect(0, 0, 256, 256);
      let seed = 1936; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (let i = 0; i < 55; i++) { // 竖向锈痕
        const sx = rnd() * 256, sy = rnd() * 160, len = 30 + rnd() * 110, w = 2 + rnd() * 9;
        const g = x.createLinearGradient(0, sy, 0, sy + len);
        g.addColorStop(0, `rgba(150,84,44,${0.18 + rnd() * 0.26})`); g.addColorStop(1, 'rgba(150,84,44,0)');
        x.fillStyle = g; x.fillRect(sx, sy, w, len);
      }
      for (let i = 0; i < 70; i++) { // 锈斑
        x.fillStyle = `rgba(${128 + rnd() * 52 | 0},${74 + rnd() * 28 | 0},42,${0.10 + rnd() * 0.22})`;
        x.beginPath(); x.ellipse(rnd() * 256, rnd() * 256, 3 + rnd() * 17, 2 + rnd() * 9, rnd() * 3, 0, 7); x.fill();
      }
      x.fillStyle = 'rgba(92,74,58,0.5)';
      [42, 106, 170, 228].forEach(y => x.fillRect(0, y, 256, 2)); // 焊缝
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = this._aniso(8);
      return this._rustTex = tex;
    };
    if (id === 'taiping') { // 匾字：覆盖 GLB 空白 Plaque_Face，正反两面
      const c = document.createElement('canvas'); c.width = 640; c.height = 192;
      const x = c.getContext('2d');
      x.fillStyle = '#232a33'; x.fillRect(0, 0, 640, 192);
      x.strokeStyle = '#c9a24d'; x.lineWidth = 8; x.strokeRect(12, 12, 616, 168);
      x.fillStyle = '#f2d488'; x.font = '900 118px KaiTi, "PingFang SC", serif';
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('太 平 街', 320, 102);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = this._aniso(8);
      const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
      const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.415), mat);
      plaque.position.set(0, 2.33, 0.155); wrap.add(plaque);
      const back = plaque.clone(); back.position.z = -0.155; back.rotation.y = Math.PI; wrap.add(back);
    }
    if (id === 'spot_oilfactory') { // 原 3 罐刷锈 + 南侧空地补 7 罐（共 10 座），合批 4 个 draw
      model.traverse(o => {
        if (!o.isMesh) return;
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        ms.forEach(m => { if (m && m.name === 'Oil_WhiteTank') { m.map = rustTex(); m.color.setHex(0xd8cec0); m.roughness = 0.82; m.needsUpdate = true; } });
      });
      const bodies = [], tops = [], bands = [], bases = [];
      const tanks = [ // [x, z, r, h] wrap 局部，南为 +z，落在原厂区南侧空地
        [-1.6, 3.6, 0.72, 2.2], [0.3, 4.3, 0.88, 2.5], [2.0, 3.7, 0.66, 1.9],
        [-0.9, 6.6, 0.80, 2.3], [1.1, 6.9, 0.70, 2.0],
        [-2.0, 8.6, 0.68, 1.9], [0.2, 9.3, 0.82, 2.4]
      ];
      tanks.forEach(([tx, tz, r, h]) => {
        bodies.push(new THREE.CylinderGeometry(r, r, h, 20).translate(tx, h / 2 + 0.16, tz));
        tops.push(new THREE.ConeGeometry(r * 1.01, 0.34, 20).translate(tx, h + 0.33, tz));
        bands.push(new THREE.CylinderGeometry(r + 0.02, r + 0.02, 0.18, 20).translate(tx, h * 0.72 + 0.16, tz));
        bases.push(new THREE.CylinderGeometry(r + 0.14, r + 0.18, 0.18, 20).translate(tx, 0.09, tz));
      });
      const pad = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.14, 8.6),
        new THREE.MeshStandardMaterial({ color: 0xa9a294, roughness: 0.95 }));
      pad.position.set(-0.1, 0.07, 6.2); pad.receiveShadow = true; wrap.add(pad);
      const addBatch = (geos, mat) => {
        const m = new THREE.Mesh(mergeGeometries(geos), mat);
        m.castShadow = true; m.receiveShadow = true; wrap.add(m);
      };
      addBatch(bodies, new THREE.MeshStandardMaterial({ map: rustTex(), color: 0xd8cec0, roughness: 0.82, metalness: 0.08 }));
      addBatch(tops, new THREE.MeshStandardMaterial({ color: 0xb3a48e, roughness: 0.85 }));
      addBatch(bands, new THREE.MeshStandardMaterial({ color: 0x9c6a48, roughness: 0.8 }));
      addBatch(bases, new THREE.MeshStandardMaterial({ color: 0x8f8a80, roughness: 0.95 }));
      const pipe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 7.6),
        new THREE.MeshStandardMaterial({ color: 0x6b5a4a, roughness: 0.7, metalness: 0.3 }));
      pipe.position.set(-0.35, 2.05, 5.6); pipe.castShadow = true; wrap.add(pipe); // 罐顶连通管廊
    }
    if (id === 'xihu') { // 南北连廊：两翼低阁+柱廊，与主体拉长后的平面衔接
      const wall = new THREE.MeshStandardMaterial({ color: 0xf2eadb, roughness: 0.8 });
      const red = new THREE.MeshStandardMaterial({ color: 0x8f271d, roughness: 0.65 });
      const roofM = new THREE.MeshStandardMaterial({ color: 0x5a4234, flatShading: true, roughness: 0.72 });
      const stone = new THREE.MeshStandardMaterial({ color: 0xd6d2c9, roughness: 0.9 });
      const winM = new THREE.MeshStandardMaterial({ color: 0x4a3a30, roughness: 0.6 });
      const buckets = new Map(); // 按材质合批，两翼共 5 个 draw
      const put = (mat, geo) => { if (!buckets.has(mat)) buckets.set(mat, []); buckets.get(mat).push(geo); };
      [-1, 1].forEach(sgn => {
        const cz = sgn * 2.62;
        put(stone, new THREE.BoxGeometry(2.0, 0.3, 1.35).translate(0, 0.25, cz));
        put(wall, new THREE.BoxGeometry(1.55, 0.85, 0.95).translate(0, 0.82, cz));
        put(winM, new THREE.BoxGeometry(1.58, 0.34, 0.98).translate(0, 0.92, cz)); // 窗带
        put(red, new THREE.BoxGeometry(1.72, 0.09, 1.12).translate(0, 0.48, cz)); // 栏杆带
        const roofGeo = new THREE.ConeGeometry(1.45, 0.55, 4);
        roofGeo.rotateY(Math.PI / 4); roofGeo.scale(1.05, 1, 0.72); roofGeo.translate(0, 1.52, cz);
        put(roofM, roofGeo);
        [[-0.85, -0.55], [0.85, -0.55], [-0.85, 0.55], [0.85, 0.55], [0, -0.55], [0, 0.55]].forEach(([px, pz]) =>
          put(red, new THREE.CylinderGeometry(0.055, 0.055, 0.95, 6).translate(px, 0.82, cz + pz)));
        put(roofM, new THREE.BoxGeometry(1.1, 0.1, 0.75).translate(0, 1.22, cz - sgn * 0.95)); // 连廊顶盖接主体
      });
      buckets.forEach((geos, mat) => {
        const m = new THREE.Mesh(mergeGeometries(geos), mat);
        m.castShadow = true; m.receiveShadow = true; wrap.add(m);
      });
    }
  }

  // 加载 100% 纯 1:1 线性 OpenStreetMap 1,604 栋建筑 + 屋顶机房退台 + 798 条平滑道路 + 17 处公园（Sydney Atlas 级）
  loadOsmCityLayer() {
    this.progress(62, '正在铺设 1,604 栋真实建筑与路网…');
    fetch('./assets/changsha_atlas_osm.json?v=20261213b')
      .then(r => r.ok ? r.json() : null)
      .then(osm => new Promise(resolve => setTimeout(() => resolve(osm), 0)))
      .then(async osm => {
        if (!osm || !osm.buildings) return;

        // 1. 生成 Sydney Atlas 5 套精细建筑立面贴图（深青钢蓝塔 / 冷银蓝玻璃塔 / 象牙米白商办 / 暖陶红砖老街 / 浅灰住宅）
        const maxAniso = this._aniso(16);
        // 程序化立面：楼层板带 + 窗格反射差异（亮/中/暗/暖光）+ 竖向龙骨 + 空调机位 + 雨水污渍 + 颗粒
        const makeAtlasTex = (st) => {
          const c = document.createElement('canvas'); c.width = 512; c.height = 512;
          const ctx = c.getContext('2d');
          let seed = st.seed;
          const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
          const grad = ctx.createLinearGradient(0, 0, 0, 512);
          grad.addColorStop(0, st.bg); grad.addColorStop(1, st.bgDark);
          ctx.fillStyle = grad; ctx.fillRect(0, 0, 512, 512);
          for (let y = 0; y < 512; y += 32) {
            ctx.globalAlpha = 0.85; ctx.fillStyle = st.slab; ctx.fillRect(0, y, 512, 3);
            ctx.globalAlpha = 0.16; ctx.fillStyle = '#10161c'; ctx.fillRect(0, y + 29, 512, 1);
            ctx.globalAlpha = 1;
            for (let x = 0; x < 512; x += 32) {
              const r = rnd();
              const px = st.winPadX ?? 5, py = st.winPadY ?? 7;
              const ww = 32 - px * 2, wh = 32 - py - 7;
              ctx.fillStyle = r < 0.045 ? st.winBright : r < 0.64 ? st.winMid : st.winDark;
              ctx.fillRect(x + px, y + py, ww, wh);
              ctx.fillStyle = 'rgba(255,255,255,0.20)'; ctx.fillRect(x + px, y + py, ww, 3);
              ctx.fillStyle = 'rgba(10,16,22,0.18)'; ctx.fillRect(x + px, y + py + wh - 3, ww, 3);
              ctx.fillStyle = 'rgba(10,16,22,0.22)'; ctx.fillRect(x + 15, y + py, 2, wh);
              // 窗下积尘和沿窗角的雨痕；避开玻璃幕墙。
              // 窗洞内侧压暗、外窗台接光；不起第二张法线贴图。
              ctx.fillStyle = 'rgba(13,22,28,0.38)';
              ctx.fillRect(x + px, y + py, ww, 2);
              ctx.fillRect(x + px, y + py + 2, 2, wh - 2);
              ctx.fillStyle = 'rgba(248,240,217,0.48)';
              ctx.fillRect(x + px - 1, y + py + wh, ww + 2, 1);
              if (st.ac && r > 0.78) {
                ctx.fillStyle = 'rgba(245,232,204,0.10)';
                ctx.fillRect(x, y + 3, 32, 27);
                ctx.fillStyle = 'rgba(62,47,31,0.15)';
                ctx.fillRect(x + px, y + 26, 1 + r, 6);
              }
              if (st.ac && r < 0.46) {
                ctx.fillStyle = 'rgba(49,44,36,0.15)';
                ctx.fillRect(x + px - 1, y + 25, ww + 2, 2);
                ctx.fillStyle = 'rgba(61,51,39,0.11)';
                ctx.fillRect(x + (r < 0.23 ? px : px + ww - 2), y + 27, 2, 2 + r * 6);
              }
              if (st.balcony) { // 住宅阳台栏板
                ctx.fillStyle = 'rgba(70,72,70,0.35)'; ctx.fillRect(x + 2, y + 25, 28, 3);
                ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x + 2, y + 25, 28, 1);
              }
              if (st.ac && rnd() < 0.18) { // 住宅空调外机
                ctx.fillStyle = 'rgba(226,230,233,0.8)'; ctx.fillRect(x + 8, y + 26, 12, 4);
                ctx.fillStyle = 'rgba(90,100,108,0.5)'; ctx.fillRect(x + 8, y + 28, 12, 1);
              }
            }
            if (st.brick) { // 老街砖墙横缝
              ctx.fillStyle = 'rgba(60,36,26,0.20)';
              for (let by = y + 8; by < y + 32; by += 8) ctx.fillRect(0, by, 512, 1);
            }
          }
          ctx.globalAlpha = 0.20; ctx.fillStyle = st.mullion;
          for (let x = 0; x < 512; x += 64) ctx.fillRect(x, 0, 2, 512);
          ctx.globalAlpha = 1;
          for (let i = 0; i < (st.ac ? 52 : 12); i++) { // 雨水污渍水痕（克制，防立面显脏）
            const sx = rnd() * 512, sy = rnd() * 380, len = 50 + rnd() * 200;
            const g2 = ctx.createLinearGradient(0, sy, 0, sy + len);
            g2.addColorStop(0, 'rgba(38,44,50,0.10)'); g2.addColorStop(1, 'rgba(38,44,50,0)');
            ctx.fillStyle = g2; ctx.fillRect(sx, sy, 2 + rnd() * 4, len);
          }
          for (let i = 0; i < 600; i++) {
            ctx.fillStyle = rnd() > 0.5 ? 'rgba(0,0,0,0.012)' : 'rgba(255,255,255,0.010)';
            ctx.fillRect(rnd() * 512, rnd() * 512, 1.6, 1.6);
          }
          const tex = new THREE.CanvasTexture(c);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
          tex.anisotropy = maxAniso; // 斜视角防立面纹理闪烁/摩尔纹
          tex.generateMipmaps = true;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          return tex;
        };
        // 建筑分档立面：0 大体量玻璃幕墙 / 1 银蓝商办 / 2 象牙办公 / 3 老街暖砖小窗 / 4 住宅阳台
        const facadeStyles = [
          { seed: 12345, bg: '#35627e', bgDark: '#2a5068', slab: '#5f8aa3', winDark: '#122a3a', winMid: '#2a5a76', winBright: '#bfe0f2', mullion: '#2c4a5e', winPadX: 2, winPadY: 3 },
          { seed: 23456, bg: '#68869c', bgDark: '#57748a', slab: '#93aec0', winDark: '#2b4252', winMid: '#4d6f86', winBright: '#b9d6e6', mullion: '#678195', winPadX: 4, winPadY: 5 },
          { seed: 34567, bg: '#ddd3bd', bgDark: '#c9bb9f', slab: '#e6dfd0', winDark: '#4e5a5e', winMid: '#7d8a8c', winBright: '#c2ced0', mullion: '#c0b9a8', ac: true, winPadX: 6, winPadY: 7 },
          { seed: 45678, bg: '#a56a42', bgDark: '#8a5636', slab: '#c49a76', winDark: '#3d2a20', winMid: '#5f4634', winBright: '#c8a37e', mullion: '#96684c', ac: true, brick: true, winPadX: 9, winPadY: 9 },
          { seed: 56789, bg: '#c0b198', bgDark: '#a89a80', slab: '#d2cabd', winDark: '#454f55', winMid: '#707c83', winBright: '#b4c2c8', mullion: '#a89f92', ac: true, balcony: true, winPadX: 6, winPadY: 6 }
        ];
        const wallPhys = [
          { roughness: 0.34, metalness: 0.10, envMapIntensity: 0.9 },
          { roughness: 0.38, metalness: 0.08, envMapIntensity: 0.8 },
          { roughness: 0.68, metalness: 0.04, envMapIntensity: 0.45 },
          { roughness: 0.85, metalness: 0.0, envMapIntensity: 0.30 },
          { roughness: 0.72, metalness: 0.05, envMapIntensity: 0.45 }
        ];
        const emissiveTex = (() => {
          // 夜景亮窗与立面窗格同网格对齐（32px 单元 / 窗口 x+5,y+7,22×18），整层成片亮灯才规整可信
          const c = document.createElement('canvas'); c.width = 512; c.height = 512;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, 512, 512);
          let seed = 24680;
          const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
          for (let y = 0; y < 512; y += 32) {
            const floorLit = 0.12 + rnd() * 0.43; // 每层亮灯率不同：办公层成片亮、住宅层零星亮
            for (let x = 0; x < 512; x += 32) {
              if (rnd() > floorLit) continue;
              const warm = rnd();
              ctx.fillStyle = warm < 0.72 ? '#ffc978' : warm < 0.9 ? '#ffe3b0' : '#cfe6f7';
              ctx.globalAlpha = 0.62 + rnd() * 0.38;
              ctx.fillRect(x + 5, y + 7, 22, 18);
              ctx.globalAlpha = 0.32 + warm * 0.36; // 窗芯高光，远看是一颗颗规整的灯
              ctx.fillStyle = '#fff3d6';
              ctx.fillRect(x + 9, y + 10, 14, 11);
            }
          }
          ctx.globalAlpha = 1;
          const tex = new THREE.CanvasTexture(c);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
          tex.anisotropy = maxAniso;
          return tex;
        })();
        const wallMats = facadeStyles.map((st, i) => {
          const tex = makeAtlasTex(st);
          return new THREE.MeshStandardMaterial({ map: tex, bumpMap: this.isMobile ? null : tex, bumpScale: st.ac ? 0.022 : 0.006, vertexColors: true,
            emissive: 0xffffff, emissiveMap: emissiveTex, emissiveIntensity: 0, ...wallPhys[i] });
        });
        this._wallMats = wallMats;
        this.applyWindowGlow();
        // 屋顶程序化材质：砂石颗粒 + 分格缝 + 积水污渍（配合世界坐标 UV 与逐栋色差）
        const roofTex = (() => {
          const c = document.createElement('canvas'); c.width = c.height = 256;
          const ctx = c.getContext('2d');
          let seed = 98765;
          const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
          ctx.fillStyle = '#b8b8b2'; ctx.fillRect(0, 0, 256, 256);
          for (let i = 0; i < 4500; i++) {
            const g = 150 + Math.floor(rnd() * 100);
            ctx.fillStyle = `rgba(${g},${g},${g - 4},0.16)`;
            ctx.fillRect(rnd() * 256, rnd() * 256, 1.7, 1.7);
          }
          for (let i = 0; i < 14; i++) {
            ctx.fillStyle = 'rgba(70,76,80,0.05)';
            ctx.beginPath();
            ctx.ellipse(rnd() * 256, rnd() * 256, 14 + rnd() * 46, 8 + rnd() * 26, rnd() * 3, 0, 7);
            ctx.fill();
          }
          ctx.strokeStyle = 'rgba(60,66,72,0.35)'; ctx.lineWidth = 1.4;
          for (let i = 0; i <= 256; i += 64) {
            ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
          }
          const tex = new THREE.CanvasTexture(c);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
          tex.anisotropy = maxAniso;
          return tex;
        })();
        const roofMats = [0x46545e, 0x74848e, 0x8a8a7e, 0x6b4a38, 0x8d867c].map(col =>
          new THREE.MeshStandardMaterial({ color: col, map: roofTex, vertexColors: true, roughness: 0.92, metalness: 0.02, envMapIntensity: 0.35 }));


        const makeBucket = (withCol = false) => ({ pos: [], norm: [], uv: [], col: withCol ? [] : null });
        const wallBuckets = [0, 1, 2, 3, 4].map(() => makeBucket(true));
        const roofBuckets = [0, 1, 2, 3, 4].map(() => makeBucket(true));
        const mechBucket = makeBucket(true); // 屋顶机房/女儿墙/天台退台细节层
        const pitchedBucket = makeBucket(true); // 老街坡屋顶（合批一层）
        // 落位校验用全部建筑轮廓（含被地标模型替代的 IFS 等，道具仍不得进其占地）
        this._buildingFootprints = osm.buildings.filter(b => b.p && b.p.length >= 3).map(b => {
          let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
          for (const [px, pz] of b.p) { minX = Math.min(minX, px); maxX = Math.max(maxX, px); minZ = Math.min(minZ, pz); maxZ = Math.max(maxZ, pz); }
          return { pts: b.p, minX, maxX, minZ, maxZ };
        });
        const tierCounts = { glass: 0, office: 0, old: 0, residential: 0 };

        const exclusions = [
          { ...gpsToWorld(REAL_GPS.wuyi.lat, REAL_GPS.wuyi.lng), r: 1.8 },
          { ...gpsToWorld(REAL_GPS.xihu.lat, REAL_GPS.xihu.lng), r: 3.0 },
          { ...gpsToWorld(REAL_GPS.spot_oilfactory.lat, REAL_GPS.spot_oilfactory.lng), r: 3.6 },
        ];
        const y0 = 0.12;
        // 局部 +Z 指向街侧。沿用机电合批和它的阴影通道，限制额外顶点数。
        let trimBudget = this.isMobile ? 330 : 810;
        let ventBudget = this.isMobile ? 90 : 240;
        const wallBox = (x, y, z, tx, tz, w, h, d, color) => {
          const first = mechBucket.pos.length;
          pushBox(mechBucket, 0, y, 0, w, h, d, color);
          for (const data of [mechBucket.pos, mechBucket.norm]) {
            const point = data === mechBucket.pos;
            for (let j = first; j < data.length; j += 3) {
              const u = data[j], v = data[j + 2];
              data[j] = (point ? x : 0) + u * tx - v * tz;
              data[j + 2] = (point ? z : 0) + u * tz + v * tx;
            }
          }
        };
        const aoPolys = []; // 建筑轮廓（地面接触遮蔽烘焙用）

        // 2. 构造全部 1,604 栋纯 1:1 线性建筑 + 自动屋顶机电退台细节
        const pushBox = (bk, cx, cy, cz, w, h, d, col = [1, 1, 1]) => {
          const x0 = cx - w / 2, x1 = cx + w / 2, yA = cy, yB = cy + h, z0 = cz - d / 2, z1 = cz + d / 2;
          const faces = [
            [[x0,yA,z1],[x1,yA,z1],[x1,yB,z1],[x0,yB,z1],[0,0,1]],
            [[x1,yA,z0],[x0,yA,z0],[x0,yB,z0],[x1,yB,z0],[0,0,-1]],
            [[x1,yA,z1],[x1,yA,z0],[x1,yB,z0],[x1,yB,z1],[1,0,0]],
            [[x0,yA,z0],[x0,yA,z1],[x0,yB,z1],[x0,yB,z0],[-1,0,0]],
            [[x0,yB,z1],[x1,yB,z1],[x1,yB,z0],[x0,yB,z0],[0,1,0]]
          ];
          faces.forEach(([a, b, c, dPt, n], fi) => {
            bk.pos.push(...a, ...b, ...c, ...a, ...c, ...dPt);
            const shade = fi === 4 ? 1.06 : 0.94;
            for (let k = 0; k < 6; k++) {
              bk.norm.push(...n); bk.uv.push(0, 0);
              if (bk.col) bk.col.push(col[0] * shade, col[1] * shade, col[2] * shade);
            }
          });
        };

        // 老街坡屋顶：按包围盒内缩的四坡/双坡棱柱并入合批层（仅轮廓接近矩形时，避免悬出）
        const pushTri = (bk, a, b, c, col) => {
          const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
          const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
          let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
          const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
          if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; const t = b; b = c; c = t; }
          bk.pos.push(...a, ...b, ...c);
          for (let k = 0; k < 3; k++) { bk.norm.push(nx, ny, nz); bk.uv.push(0, 0); bk.col.push(...col); }
        };
        const pushPitchedRoof = (cx, cz, bw, bd, yBase, tint) => {
          const w = bw * 0.92, d = bd * 0.92;
          const ridgeH = Math.min(0.44, 0.16 + Math.min(w, d) * 0.17);
          const col = [0.085 * tint[0], 0.062 * tint[1], 0.050 * tint[2]];
          const col2 = [0.125 * tint[0], 0.092 * tint[1], 0.072 * tint[2]];
          const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, yr = yBase + ridgeH;
          if (w >= d) {
            const rx0 = cx - w * 0.30, rx1 = cx + w * 0.30;
            pushTri(pitchedBucket, [x0, yBase, z1], [x1, yBase, z1], [rx1, yr, cz], col);
            pushTri(pitchedBucket, [x0, yBase, z1], [rx1, yr, cz], [rx0, yr, cz], col);
            pushTri(pitchedBucket, [x1, yBase, z0], [x0, yBase, z0], [rx0, yr, cz], col2);
            pushTri(pitchedBucket, [x1, yBase, z0], [rx0, yr, cz], [rx1, yr, cz], col2);
            pushTri(pitchedBucket, [x0, yBase, z0], [x0, yBase, z1], [rx0, yr, cz], col2);
            pushTri(pitchedBucket, [x1, yBase, z1], [x1, yBase, z0], [rx1, yr, cz], col);
          } else {
            const rz0 = cz - d * 0.30, rz1 = cz + d * 0.30;
            pushTri(pitchedBucket, [x1, yBase, z1], [x1, yBase, z0], [cx, yr, rz0], col);
            pushTri(pitchedBucket, [x1, yBase, z1], [cx, yr, rz0], [cx, yr, rz1], col);
            pushTri(pitchedBucket, [x0, yBase, z0], [x0, yBase, z1], [cx, yr, rz1], col2);
            pushTri(pitchedBucket, [x0, yBase, z0], [cx, yr, rz1], [cx, yr, rz0], col2);
            pushTri(pitchedBucket, [x0, yBase, z1], [x1, yBase, z1], [cx, yr, rz1], col);
            pushTri(pitchedBucket, [x1, yBase, z0], [x0, yBase, z0], [cx, yr, rz0], col2);
          }
        };

        for (let bi = 0; bi < osm.buildings.length; bi++) {
          if (bi % 250 === 249) await new Promise(r => setTimeout(r, 0));
          const b = osm.buildings[bi];
          const pts = b.p;
          if (!pts || pts.length < 3) continue;
          let cx = 0, cz = 0;
          for (const [px, pz] of pts) { cx += px; cz += pz; }
          cx /= pts.length; cz /= pts.length;
          if (cx >= shoreX(cz)) aoPolys.push(pts);
          if (cx < shoreX(cz) + 0.2 && cx > -55.5) continue; // 江面/橘子洲不建楼，临江楼群随弯曲岸线完整保留
          if ((b.n && /IFS/i.test(b.n)) || (cx >= 1.4 && cx <= 16.8 && cz >= 2.0 && cz <= 9.8)) continue;
          if (exclusions.some(ex => Math.hypot(cx - ex.x, cz - ex.z) < ex.r)) continue;

          let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
          for (const [px, pz] of pts) {
            if (px < minX) minX = px; if (px > maxX) maxX = px;
            if (pz < minZ) minZ = pz; if (pz > maxZ) maxZ = pz;
          }
          const bw = maxX - minX, bd = maxZ - minZ;
          const minDim = Math.min(bw, bd);
          if (minDim < 0.30) continue;

          let signedArea = 0;
          for (let i = 0; i < pts.length; i++) {
            const [x1, z1] = pts[i], [x2, z2] = pts[(i + 1) % pts.length];
            signedArea += (x1 * z2 - x2 * z1);
          }
          const flip = signedArea > 0; // +Y 向上，墙三角形 AB × up 的外侧为 (-dz,0,dx)
          const polyArea = Math.abs(signedArea) / 2;
          const hash1 = Math.abs(Math.sin(cx * 127.1 + cz * 311.7) * 43758.5453) % 1;
          const hash2 = Math.abs(Math.sin(cx * 269.5 + cz * 183.3) * 28001.8384) % 1;

          // 建筑分档（借鉴微缩城市按类型/体量分档样式的思路，自行按长沙街区划分）：
          // glass 大体量玻璃幕墙 / office 普通办公商办 / old 老街小体量坡屋顶 / residential 住宅
          const bName = b.n || '';
          const inOldStreet =
            (cx > -19.5 && cx < -12.5 && cz > -3 && cz < 17) ||   // 太平街
            (cx > -19 && cx < -8 && cz > 20 && cz < 35) ||          // 坡子街
            (cx > -13 && cx < -5 && cz > -46 && cz < -33) ||        // 潮宗街
            (cx > -3.5 && cx < 6 && cz > 11 && cz < 44 && b.h <= 2.6 && polyArea < 5); // 黄兴步行街小商铺
          const largeVolume = polyArea > 7 || bw * bd > 12;
          // 天际线样板（2026-12-19）：竖向统一 12.5m/单位（水平25m/单位的2倍夸张，全城同一把尺）。
          // OSM 的 b.h 本就约按此尺烘焙；旧版分档封顶+safeH砍高把真塔楼压平、把裙楼抬高，现全部拆除。
          const VERTICAL_M_PER_UNIT = 12.5;
          const TOWER_WHITELIST = [ // 已核实米制高度（质心±半径匹配，防同名误伤）
            { x: -24.7, z: 21.4, r: 1.6, meters: 278, label: '华远华中心T1/君悦' },
            { x: -26.8, z: 16.8, r: 1.2, meters: 224, label: '华远华中心R1' },
            { x: -24.3, z: 15.2, r: 1.4, meters: 197, label: '华远华中心R4' },
            { x: -26.1, z: 18.8, r: 1.2, meters: 192, label: '华远华中心R3' },
            { x: -26.0, z: 10.0, r: 1.2, meters: 198, label: '华远华中心A座' },
            { x: -27.2, z: 11.8, r: 1.2, meters: 185, label: '华远华中心B座' },
          ];
          const towerHit = TOWER_WHITELIST.find(t => Math.hypot(cx - t.x, cz - t.z) < t.r);
          const isPodium = /百货|商场|海信广场|购物中心|mall/i.test(bName) || (largeVolume && b.h < 5.0);
          const slenderTower = b.h >= 6.5 || (b.h >= 5.1 && polyArea <= 7 && minDim <= 2.2 && /大厦|酒店|银行|中心|广场|^[TR]\d/.test(bName));
          let tier;
          if (inOldStreet && b.h <= 4.5 && polyArea < 9) tier = 'old';
          else if (!isPodium && (towerHit || slenderTower)) tier = 'glass'; // glass只认真塔楼，大体量裙楼不再抬成玻璃塔
          else if (b.h >= 3.2 || largeVolume || /商场|百货|医院|学校|办公|政府|公司/.test(bName)) tier = 'office';
          else if (inOldStreet) tier = 'old';
          else tier = 'residential';
          tierCounts[tier]++;
          const s = tier === 'glass' ? (hash1 < 0.55 ? 0 : 1)
            : tier === 'office' ? (hash1 < 0.5 ? 2 : 1)
            : tier === 'old' ? 3
            : (hash1 < 0.65 ? 4 : 2);
          const wb = wallBuckets[s], rb = roofBuckets[s];

          // 高度只认统一竖向尺：白名单用真实米数，其余用OSM原高；不再封顶、不再按短边砍高。
          // 唯一例外老街小体量保留2.25u上限（街巷尺度例外，非天际线建筑）。
          let targetH = towerHit ? towerHit.meters / VERTICAL_M_PER_UNIT : b.h;
          if (tier === 'old') targetH = Math.max(1.05, Math.min(2.25, b.h * 0.62));
          const safeH = targetH;
          const y1 = y0 + safeH;
          if (y1 > 2.8) { // 楼体包围盒登记：标记/标签遮挡判定
            const ix = Math.min(0.10, bw * 0.06), iz = Math.min(0.10, bd * 0.06);
            const box = { minX: minX + ix, maxX: maxX - ix, minY: 0, maxY: y1, minZ: minZ + iz, maxZ: maxZ - iz };
            this._pinOccluders.push(box);
            if (y1 > 3.5 && Math.hypot(cx - 15.5, cz - 19.5) < 34) this._christmasOccluders.push(box);
          }

          // 逐栋色差：真实航拍里每栋楼的明度/冷暖都不同，打破整齐划一的渲染感
          const tintV = (0.90 + hash1 * 0.14) * (towerHit ? 1.22 : 1); // 华远塔群提亮（20261219d），避免天际线集群偏暗偏密
          const warm = (hash2 - 0.5) * 0.05;
          const tint = [tintV + warm, tintV, tintV - warm];
          const baseH = Math.min(0.62, safeH * 0.32); // 底层裙房/门面段

          let uAcc = 0, trimmed = false;
          for (let i = 0; i < pts.length; i++) {
            const pA = pts[i], pB = pts[(i + 1) % pts.length];
            const [ax, az] = flip ? pB : pA;
            const [bx, bz] = flip ? pA : pB;
            const dx = bx - ax, dz = bz - az;
            const len = Math.hypot(dx, dz);
            if (len < 0.08) continue;
            const nx = -dz / len, nz = dx / len;
            const u0 = uAcc * 0.13, u1 = (uAcc + len) * 0.13;
            uAcc += len;

            // 两段式墙面：底部环境遮蔽渐变（贴地最暗）+ 顶部受光，模拟真实楼间遮挡
            const segs = [
              [y0, y0 + baseH, [0.68, 0.65, 0.63], [0.96, 0.96, 0.97]],
              [y0 + baseH, y1, [0.96, 0.96, 0.97], [1.02, 1.02, 1.01]]
            ];
            for (const [sy0, sy1, cBot, cTop] of segs) {
              if (sy1 - sy0 < 0.02) continue;
              const v0 = (sy0 - y0) * 0.15, v1 = (sy1 - y0) * 0.15;
              wb.pos.push(ax, sy0, az, bx, sy0, bz, bx, sy1, bz, ax, sy0, az, bx, sy1, bz, ax, sy1, az);
              for (let k = 0; k < 6; k++) wb.norm.push(nx, 0, nz);
              wb.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
              const cb = [cBot[0] * tint[0], cBot[1] * tint[1], cBot[2] * tint[2]];
              const ct = [cTop[0] * tint[0], cTop[1] * tint[1], cTop[2] * tint[2]];
              wb.col.push(...cb, ...cb, ...ct, ...cb, ...ct, ...ct);
            }

            // 对齐窗格周期，每栋只选一面完整住宅墙，避免短边和转角悬挑。
            if (tier === 'residential' && len > 1.04 && !trimmed && trimBudget >= 2 &&
                Math.abs(cx) < 32 && Math.abs(cz) < 46) {
              const bay = (Math.floor((u0 + u1) * 8) + 0.5) / 16;
              const f = (bay - u0) / (u1 - u0);
              const x = ax + dx * f, z = az + dz * f;
              trimmed = true;
              for (let y = y0 + 2.18 / 2.4; y + 0.2 < y1 && trimBudget >= 2; y += 1 / 2.4) {
                const balcony = s === 4 && hash2 < 0.72;
                const d = balcony ? 0.14 : 0.08;
                wallBox(x + nx*d*0.45, y, z + nz*d*0.45, dx/len, dz/len,
                  balcony ? 0.39 : 0.17, balcony ? 0.035 : 0.10, d, [0.62,0.61,0.55]);
                wallBox(x + nx*d*0.95, y + 0.026, z + nz*d*0.95, dx/len, dz/len,
                  balcony ? 0.39 : 0.10, balcony ? 0.085 : 0.055, 0.016, [0.18,0.22,0.23]);
                trimBudget -= 2;
              }
            }

            // 女儿墙：沿真实轮廓升起的屋顶边缘（航拍里最显精细度的细节）
            if (tier !== 'old' && safeH >= 2.0) {
              const py = y1 + 0.10;
              mechBucket.pos.push(ax, y1, az, bx, y1, bz, bx, py, bz, ax, y1, az, bx, py, bz, ax, py, az);
              for (let k = 0; k < 6; k++) mechBucket.norm.push(nx, 0, nz);
              mechBucket.uv.push(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
              const pc = [0.72 * tint[0], 0.72 * tint[1], 0.72 * tint[2]];
              for (let k = 0; k < 6; k++) mechBucket.col.push(...pc);
            }
          }

          // 屋顶：世界坐标 UV + 逐栋色差（部分沥青深灰/暖灰，多数浅灰）
          const roofCol = tier === 'glass' ? [0.42, 0.52, 0.60]
            : tier === 'old' ? [0.52, 0.40, 0.34]
            : tier === 'residential' ? (hash2 < 0.3 ? [0.66, 0.60, 0.54] : [0.88 + hash1 * 0.12, 0.86 + hash1 * 0.12, 0.82 + hash1 * 0.11])
            : hash2 < 0.13 ? [0.46, 0.48, 0.50]
            : hash2 < 0.28 ? [0.70, 0.64, 0.58]
            : [0.94 + hash1 * 0.14, 0.94 + hash1 * 0.14, 0.93 + hash1 * 0.13];
          const contour = pts.map(([px, pz]) => new THREE.Vector2(px, pz));
          const faces = THREE.ShapeUtils.triangulateShape(contour, []);
          for (const [ia, ib, ic] of faces) {
            const pa = pts[ia], pb = pts[ib], pc = pts[ic];
            rb.pos.push(pa[0], y1, pa[1], pc[0], y1, pc[1], pb[0], y1, pb[1]);
            rb.norm.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
            rb.uv.push(pa[0] * 0.24, pa[1] * 0.24, pc[0] * 0.24, pc[1] * 0.24, pb[0] * 0.24, pb[1] * 0.24);
            rb.col.push(...roofCol, ...roofCol, ...roofCol);
          }

          // 老街坡屋顶 + 屋檐（轮廓接近矩形才加，防悬出穿模）
          if (tier === 'old' && minDim >= 0.45 && polyArea / Math.max(0.01, bw * bd) > 0.62) {
            pushBox(mechBucket, cx, y1 - 0.04, cz, bw * 0.88, 0.07, bd * 0.88, [0.07 * tint[0], 0.052 * tint[1], 0.042 * tint[2]]);
            pushPitchedRoof(cx, cz, bw, bd, y1 + 0.02, tint);
          }

          // 屋顶细节：机房退台（偏置+二层）+ 空调外机组，位置由逐栋哈希决定（老街不加机房）
          if (tier !== 'old' && safeH >= 2.8 && minDim >= 0.85) {
            const mw = Math.min(bw * 0.34, 1.05), md = Math.min(bd * 0.34, 1.05);
            const mh = safeH >= 7.0 ? 0.46 : 0.26;
            const ox = (hash1 - 0.5) * Math.max(0, bw - mw) * 0.45;
            const oz = (hash2 - 0.5) * Math.max(0, bd - md) * 0.45;
            const mechCol = [0.62 + hash2 * 0.16, 0.63 + hash2 * 0.16, 0.64 + hash2 * 0.15];
            pushBox(mechBucket, cx + ox, y1, cz + oz, mw, mh, md, mechCol);
            if (safeH < 7 && mw > 0.45 && ventBudget >= 3) {
              for (let j = -1; j <= 1; j++) {
                pushBox(mechBucket, cx + ox + j * mw * 0.21, y1 + mh, cz + oz,
                  mw * 0.13, 0.026, md * 0.68, [0.14,0.17,0.18]);
              }
              ventBudget -= 3;
            }
            if (safeH >= 7.0) {
              pushBox(mechBucket, cx + ox * 0.6, y1 + mh, cz + oz * 0.6, mw * 0.55, 0.34, md * 0.55,
                [mechCol[0] * 0.94, mechCol[1] * 0.94, mechCol[2] * 0.94]);
            }
            // 2026-12-18 合并电脑版屋顶细节：高层/大体量楼加深色检修面（并入合批 mechBucket，不新增绘制对象）
            if (safeH >= 6.0 && minDim >= 1.3) {
              pushBox(mechBucket,
                cx - ox * 0.8 - mw * 0.18, y1 + 0.02, cz - oz * 0.8 - md * 0.18,
                Math.min(mw * 0.46, 0.58), 0.07, Math.min(md * 0.35, 0.42),
                [0.32, 0.38, 0.40]);
            }
            const acN = minDim > 2.2 ? 3 : minDim > 1.4 ? 2 : 1;
            for (let k = 0; k < acN; k++) {
              const hA = Math.abs(Math.sin(cx * (91 + k * 37) + cz * (57 + k * 71)) * 12543.2) % 1;
              const hB = Math.abs(Math.cos(cx * (43 + k * 53) + cz * (97 + k * 29)) * 24634.6) % 1;
              pushBox(mechBucket,
                cx + (hA - 0.5) * Math.max(0.2, bw * 0.48), y1,
                cz + (hB - 0.5) * Math.max(0.2, bd * 0.48),
                0.28, 0.15, 0.28, [0.70, 0.71, 0.72]);
            }
          }
        }

        // 20261224a 空地填充：OSM 缺失的非地标建筑以轻量盒体补齐（用户反馈空地太多不符合实际）。
        // 盒体直接并入现有 wall/roof 合批桶：零新增 draw call，每栋仅 12 三角面，不逐栋 Mesh。
        // 落位避让：真实建筑轮廓、道路中心线+路宽、公园、江面岸线、老街区、IFS/圣诞树/铜像等。
        {
          let fSeed = 20261224;
          const frnd = () => { fSeed = (fSeed * 16807) % 2147483647; return fSeed / 2147483647; };
          const CELL = 4;
          const fpGrid = new Map(), roadGrid = new Map();
          const gkey = (x, z) => Math.floor(x / CELL) + ':' + Math.floor(z / CELL);
          const gridPush = (grid, minX, minZ, maxX, maxZ, item) => {
            for (let gx = Math.floor(minX / CELL); gx <= Math.floor(maxX / CELL); gx++)
              for (let gz = Math.floor(minZ / CELL); gz <= Math.floor(maxZ / CELL); gz++) {
                const k = gx + ':' + gz;
                if (!grid.has(k)) grid.set(k, []);
                grid.get(k).push(item);
              }
          };
          for (const fp of this._buildingFootprints) gridPush(fpGrid, fp.minX - 0.4, fp.minZ - 0.4, fp.maxX + 0.4, fp.maxZ + 0.4, fp);
          for (const r of (osm.roads || [])) {
            const pts = r.p || [];
            for (let i = 0; i + 1 < pts.length; i++) {
              const seg = { ax: pts[i][0], az: pts[i][1], bx: pts[i + 1][0], bz: pts[i + 1][1], hw: (r.w || 0.5) / 2 };
              gridPush(roadGrid, Math.min(seg.ax, seg.bx) - 2.2, Math.min(seg.az, seg.bz) - 2.2,
                Math.max(seg.ax, seg.bx) + 2.2, Math.max(seg.az, seg.bz) + 2.2, seg);
            }
          }
          const distSeg = (x, z, s) => {
            const dx = s.bx - s.ax, dz = s.bz - s.az, l2 = dx * dx + dz * dz || 1e-9;
            const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / l2));
            return Math.hypot(x - (s.ax + dx * t), z - (s.az + dz * t));
          };
          const placedFill = [];
          const keepOut = [
            { x: 15.5, z: 19.5, r: 6.4 },   // 圣诞树广场
            { x: 0.15, z: 12.45, r: 2.6 },  // 黄兴铜像广场
            { x: 8, z: -59, r: 13 },        // 长雅中学
            ...exclusions.map(e => ({ x: e.x, z: e.z, r: e.r + 1.2 })),
          ];
          const inOldZone = (x, z) =>
            (x > -21 && x < -11 && z > -5 && z < 19) ||   // 太平街
            (x > -21 && x < -6 && z > 19 && z < 37) ||    // 坡子街/火宫殿
            (x > -15 && x < -3 && z > -48 && z < -31) ||  // 潮宗街
            (x > -5 && x < 8 && z > 9 && z < 46);         // 黄兴步行街
          const pushFillBox = (cx, cz, w, d, h, ang, style) => {
            const wb = wallBuckets[style], rb = roofBuckets[style];
            const cos = Math.cos(ang), sin = Math.sin(ang);
            const corner = (lx, lz) => [cx + lx * cos - lz * sin, cz + lx * sin + lz * cos];
            const tintV = 0.88 + frnd() * 0.16, warm = (frnd() - 0.5) * 0.05;
            const tint = [tintV + warm, tintV, tintV - warm];
            const yA = y0, yB = y0 + h, baseH = Math.min(0.62, h * 0.32);
            const sides = [
              [[-w/2, d/2], [w/2, d/2]], [[w/2, -d/2], [-w/2, -d/2]],
              [[w/2, d/2], [w/2, -d/2]], [[-w/2, -d/2], [-w/2, d/2]],
            ];
            let uAcc = frnd() * 4;
            for (const [[lax, laz], [lbx, lbz]] of sides) {
              const [ax, az] = corner(lax, laz), [bx, bz] = corner(lbx, lbz);
              const len = Math.hypot(bx - ax, bz - az);
              const nx = -(bz - az) / len, nz = (bx - ax) / len;
              const u0 = uAcc * 0.13, u1 = (uAcc + len) * 0.13; uAcc += len;
              const segs = [
                [yA, yA + baseH, [0.68, 0.65, 0.63], [0.96, 0.96, 0.97]],
                [yA + baseH, yB, [0.96, 0.96, 0.97], [1.02, 1.02, 1.01]],
              ];
              for (const [sy0, sy1, cBot, cTop] of segs) {
                if (sy1 - sy0 < 0.02) continue;
                const v0 = (sy0 - yA) * 0.15, v1 = (sy1 - yA) * 0.15;
                wb.pos.push(ax, sy0, az, bx, sy0, bz, bx, sy1, bz, ax, sy0, az, bx, sy1, bz, ax, sy1, az);
                for (let k = 0; k < 6; k++) wb.norm.push(nx, 0, nz);
                wb.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
                const cb = [cBot[0] * tint[0], cBot[1] * tint[1], cBot[2] * tint[2]];
                const ct = [cTop[0] * tint[0], cTop[1] * tint[1], cTop[2] * tint[2]];
                wb.col.push(...cb, ...cb, ...ct, ...cb, ...ct, ...ct);
              }
            }
            const c00 = corner(-w/2, -d/2), c10 = corner(w/2, -d/2), c11 = corner(w/2, d/2), c01 = corner(-w/2, d/2);
            const roofCol = frnd() < 0.25 ? [0.52, 0.52, 0.54] : [0.86 + frnd() * 0.12, 0.84 + frnd() * 0.12, 0.80 + frnd() * 0.11];
            rb.pos.push(c00[0], yB, c00[1], c11[0], yB, c11[1], c10[0], yB, c10[1],
                        c00[0], yB, c00[1], c01[0], yB, c01[1], c11[0], yB, c11[1]);
            for (let k = 0; k < 6; k++) rb.norm.push(0, 1, 0);
            rb.uv.push(c00[0] * 0.24, c00[1] * 0.24, c11[0] * 0.24, c11[1] * 0.24, c10[0] * 0.24, c10[1] * 0.24,
                       c00[0] * 0.24, c00[1] * 0.24, c01[0] * 0.24, c01[1] * 0.24, c11[0] * 0.24, c11[1] * 0.24);
            for (let k = 0; k < 6; k++) rb.col.push(...roofCol);
            if (h > 2.8) this._pinOccluders.push({ minX: cx - w/2, maxX: cx + w/2, minY: 0, maxY: yB, minZ: cz - d/2, maxZ: cz + d/2 });
          };
          const tryFill = (cx, cz, w, d) => {
            const rad = Math.hypot(w, d) / 2;
            if (cx - rad < shoreX(cz) + 1.6) return false;                    // 不压江/风光带
            if (cx >= 0.4 && cx <= 17.8 && cz >= 1.0 && cz <= 10.8) return false; // IFS 地标占地
            if (inOldZone(cx, cz)) return false;
            for (const ko of keepOut) if (Math.hypot(cx - ko.x, cz - ko.z) < ko.r + rad * 0.5) return false;
            for (const pts of (osm.parks || [])) {
              if (pts && pts.length >= 3 && pointInPolygon(cx, cz, pts)) return false;
            }
            const nearFp = fpGrid.get(gkey(cx, cz)) || [];
            for (const fp of nearFp) {
              if (cx + rad + 1 < fp.minX || cx - rad - 1 > fp.maxX ||
                  cz + rad + 1 < fp.minZ || cz - rad - 1 > fp.maxZ) continue;
              if (distanceToPolygon(cx, cz, fp.pts) < rad * 0.78 + 0.22) return false; // 按真实轮廓避让
            }
            const nearRoad = roadGrid.get(gkey(cx, cz)) || [];
            for (const s of nearRoad) if (distSeg(cx, cz, s) < s.hw + rad * 0.42 + 0.12) return false;
            for (const p of placedFill) if (Math.hypot(cx - p[0], cz - p[1]) < (rad + p[2]) * 0.84) return false;
            return true;
          };
          let fillCount = 0;
          const fillPass = (x0, x1, z0, z1, step, wMin, wMax, prob) => {
            for (let gx = x0; gx <= x1; gx += step) {
              for (let gz = z0; gz <= z1; gz += step) {
                const cx = gx + (frnd() - 0.5) * step * 0.55;
                const cz = gz + (frnd() - 0.5) * step * 0.55;
                const coreDist = Math.hypot(cx - 2, cz - 12);
                const p = prob * (coreDist < 22 ? 1 : coreDist < 38 ? 0.78 : 0.52);
                if (frnd() > p) continue;
                const w = wMin + frnd() * (wMax - wMin);
                const d = wMin + frnd() * (wMax - wMin);
                if (!tryFill(cx, cz, w, d)) continue;
                const hBase = coreDist < 18 ? 3.2 + frnd() * 5.6
                  : coreDist < 32 ? 2.2 + frnd() * 3.8
                  : 1.4 + frnd() * 2.4;
                const h = Math.min(hBase, 9.5);
                const ang = (frnd() < 0.82 ? 0 : Math.PI / 2) + (frnd() - 0.5) * 0.10;
                const style = h > 5.2 ? (frnd() < 0.6 ? 1 : 2) : (frnd() < 0.62 ? 4 : 2);
                pushFillBox(cx, cz, w, d, h, ang, style);
                placedFill.push([cx, cz, Math.hypot(w, d) / 2]);
                fillCount++;
              }
            }
          };
          fillPass(-30, 52, -54, 78, 2.1, 1.3, 2.6, 0.95);    // 主填充：核心及南/东/北空街区
          fillPass(-28, 44, -48, 68, 1.35, 0.85, 1.6, 0.62);  // 细填充：补街区内缝隙
          fillPass(-26, 40, -42, 62, 1.05, 0.65, 1.25, 0.48); // 三填充：小体量补满街区内部
          this._fillStats = { count: fillCount, tris: fillCount * 18 };
          console.info('[fill-buildings]', JSON.stringify(this._fillStats));
        }

        const commitBucket = (bk, mat, cast = false) => {
          if (!bk.pos.length) return;
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.Float32BufferAttribute(bk.pos, 3));
          g.setAttribute('normal', new THREE.Float32BufferAttribute(bk.norm, 3));
          g.setAttribute('uv', new THREE.Float32BufferAttribute(bk.uv, 2));
          if (bk.col) g.setAttribute('color', new THREE.Float32BufferAttribute(bk.col, 3));
          const m = new THREE.Mesh(g, mat);
          m.castShadow = cast;
          m.receiveShadow = true;
          this.scene.add(m);
        };

        wallBuckets.forEach((bk, i) => commitBucket(bk, wallMats[i], true));
        roofBuckets.forEach((bk, i) => commitBucket(bk, roofMats[i], false));
        commitBucket(mechBucket, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.03, envMapIntensity: 0.35 }), true);
        commitBucket(pitchedBucket, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9, metalness: 0.0, envMapIntensity: 0.3 }), true);
        this._tierCounts = tierCounts;
        console.info('[building-tiers]', JSON.stringify(tierCounts));
        // 建筑就位后：临街店招按真实临街边生成 + 全部道具落位校验
        this.buildStreetStorefronts(osm);
        this.buildStreetDetail();
        this.auditPlacements();
        if (this.isMobile) { // 20261224a 手机阴影瘦身：小件道具投影肉眼难辨，却占阴影通道大半draw call
          let trimmed = 0;
          this.scene.traverse(o => {
            if (!o.isMesh || !o.castShadow || !o.geometry) return;
            const g = o.geometry;
            const tris = ((g.index ? g.index.count : g.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1);
            if (!g.boundingSphere) g.computeBoundingSphere();
            const radius = (g.boundingSphere?.radius || 0) * Math.max(o.scale.x, o.scale.y, o.scale.z);
            if (tris < 500 && radius < 3) { o.castShadow = false; trimmed++; }
          });
          this._shadowTrimmed = trimmed;
          console.info('[shadow-trim]', trimmed);
        }

        // 3. 将 17 处公园与 798 条真实弯曲道路用 2048×2048 圆角矢量抗锯齿绘制到地面贴图（彻底消灭弯道碎片与路口锯齿！）
        const MAP_SIZE = 196; // 覆盖 x: [-102 .. +94]（含橘子洲/河西路网）, z: [-90 .. +106]
        const MAP_CX = -4, MAP_CZ = 8;
        const TEX_RES = 2048;
        const rc = document.createElement('canvas');
        rc.width = TEX_RES; rc.height = TEX_RES;
        const ctx = rc.getContext('2d');
        ctx.clearRect(0, 0, TEX_RES, TEX_RES);
        const toPx = (wx, wz) => [
          ((wx - (MAP_CX - MAP_SIZE / 2)) / MAP_SIZE) * TEX_RES,
          ((wz - (MAP_CZ - MAP_SIZE / 2)) / MAP_SIZE) * TEX_RES
        ];
        const pxPerUnit = TEX_RES / MAP_SIZE;

        // 与 buildTerrainAndWater 的两岸逐点同采样；路网平面 y=.115，陆顶 .10，水面 -.40。
        // 河西底色先于公园/道路烘焙，不再用 x=-68 的矩形覆盖道路或伸入西汊。
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(...toPx(-124, -75));
        for (let z = -75; z <= 95; z += 5) ctx.lineTo(...toPx(westEdgeX(z), z));
        ctx.lineTo(...toPx(-124, 95)); ctx.closePath();
        ctx.fillStyle = '#5d7050'; ctx.fill();
        ctx.moveTo(...toPx(96, 88));
        for (let z = 88; z >= -68; z -= 4) ctx.lineTo(...toPx(shoreX(z), z));
        ctx.lineTo(...toPx(96, -68)); ctx.closePath();
        ctx.clip();

        // 3a. 17 处真实城市公园绿地（基底绿 + 植被斑驳颗粒，像航拍里的树冠肌理）
        for (const pts of (osm.parks || [])) {
          if (!pts || pts.length < 3) continue;
          ctx.beginPath();
          pts.forEach(([wx, wz], idx) => {
            const [px, py] = toPx(wx, wz);
            if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          });
          ctx.closePath();
          ctx.fillStyle = '#4f703e';
          ctx.fill();
          ctx.save();
          ctx.clip();
          let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9;
          pts.forEach(([wx, wz]) => { const [px, py] = toPx(wx, wz);
            mnx = Math.min(mnx, px); mxx = Math.max(mxx, px); mny = Math.min(mny, py); mxy = Math.max(mxy, py); });
          const dots = Math.min(900, Math.floor((mxx - mnx) * (mxy - mny) / 90));
          for (let i = 0; i < dots; i++) {
            const gx = mnx + Math.random() * (mxx - mnx), gy = mny + Math.random() * (mxy - mny);
            ctx.fillStyle = Math.random() > 0.45 ? 'rgba(30,54,28,0.42)' : 'rgba(110,148,84,0.38)';
            ctx.beginPath(); ctx.arc(gx, gy, 2.2 + Math.random() * 4.2, 0, 7); ctx.fill();
          }
          ctx.restore();
        }

        // 3b. 二次贝塞尔曲线平滑路网（真实航拍配色：深沥青主干道 / 浅灰支路 / 米色人行道）
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const traceSmoothRoad = (pts) => {
          const p0 = toPx(pts[0][0], pts[0][1]);
          ctx.moveTo(p0[0], p0[1]);
          if (pts.length === 2) {
            const p1 = toPx(pts[1][0], pts[1][1]);
            ctx.lineTo(p1[0], p1[1]);
            return;
          }
          for (let i = 1; i < pts.length - 1; i++) {
            const c = toPx(pts[i][0], pts[i][1]);
            const n = toPx(pts[i + 1][0], pts[i + 1][1]);
            ctx.quadraticCurveTo(c[0], c[1], (c[0] + n[0]) * 0.5, (c[1] + n[1]) * 0.5);
          }
          const last = toPx(pts[pts.length - 1][0], pts[pts.length - 1][1]);
          ctx.lineTo(last[0], last[1]);
        };

        // 20261220b atlas 无路名。下标仅供定位，核对首尾节点后才合并，绝不修改 osm。
        const roads = osm.roads || [];
        const matches = (i, start, end) => {
          const p = roads[i]?.p;
          return p?.length >= 2 && String(p[0]) === start && String(p[p.length - 1]) === end;
        };
        const edits = new Map();
        // 1u = 25m。指定的是含边线的铺装全宽，抵消首层主路 1.10 / 小路 .68 的倍率。
        const oldMeters = { taiping: 15, chaozong: 10, pozi: 20, huangxing: 24 };
        const isMain = (r) => r.c === 'trunk' || r.c === 'primary' || r.c === 'secondary';
        const outerScale = r => isMain(r) ? 1.10 : 0.68;
        const paved = (i, metres, p) => edits.set(i, { ...roads[i], p, w: metres / 25 / outerScale(roads[i]) });

        // 太平街原南口与 9 共点，但解放西绘制时 z 被压向 10.65；只把末点接到变换后的节点。
        const jiefangZ = z => 10.65 + (z - 10.65) * 0.35;
        if (matches(261, '-17.63,-6.76', '-18.35,8.76')) {
          const p = roads[261].p.slice(), [x, z] = p.pop();
          paved(261, oldMeters.taiping, [...p, [x, jiefangZ(z)]]);
          // 南侧双幅及转角支路仍以旧口为界；裁掉越过新路口的桩头，避免与北侧步行段并行叠画。
          if (matches(335, '-18.77,8.76', '-17.94,24.28') && matches(498, '-17.63,24.28', '-18.46,8.76')) {
            for (const i of [335, 498]) {
              const r = roads[i], q = r.p.filter(pt => pt[1] > jiefangZ(z));
              const node = i === 335 ? r.p[1] : r.p[r.p.length - 2];
              const end = [node[0], jiefangZ(node[1])];
              edits.set(i, { ...r, p: i === 335 ? [end, ...q] : [...q, end] });
            }
            for (const i of [666, 667]) {
              const r = roads[i];
              if (r?.c === 'secondary_link' && r.p.every(([u, v]) => u >= -19.59 && u <= -17.94 && v >= z && v <= 9.92)) {
                edits.set(i, { ...r, p: r.p.map(([u, v]) => [u, jiefangZ(v)]) });
              }
            }
          }
        }
        // 潮宗街西口已有住宅级连接段 541，末点是 320 的路口；同宽连续铺装，保留中间路口。
        if (matches(141, '-2.99,-39.69', '-18.35,-42.1') && matches(541, '-18.35,-42.1', '-20.62,-42.4')) {
          for (const i of [141, 541]) paved(i, oldMeters.chaozong, roads[i].p);
        }
        // 坡子街双幅 19/232 至黄兴街口 42/236，按同一 x 插值取中线，避免两次描边叠宽。
        if (matches(19, '-28.46,24.17', '-2.27,24.49') && matches(232, '-2.17,24.17', '-28.56,23.64') &&
            matches(42, '-2.27,24.49', '2.27,24.59') && matches(236, '2.27,24.28', '-2.17,24.17')) {
          const south = roads[19].p.concat(roads[42].p.slice(1));
          const north = roads[236].p.concat(roads[232].p.slice(1)).reverse();
          const mid = south.map(([x, z]) => {
            const j = north.findIndex(q => q[0] >= x);
            const [a, b] = north[j - 1], [c, d] = north[j];
            return [x, (z + b + (d - b) * (x - a) / (c - a)) / 2];
          });
          paved(19, oldMeters.pozi, mid);
          for (const i of [232, 42, 236]) edits.set(i, null);
        }
        // 湘江中路：保留西幅连续链；东幅 203→525→688→189→526 仅 526 南尾不重叠。
        const chain = ids => ids.reduce((p, i) => {
          const q = roads[i]?.p;
          if (!p || !q?.length || (p.length && String(p[p.length - 1]) !== String(q[0]))) return null;
          return p.concat(q.slice(p.length ? 1 : 0));
        }, []);
        const west = chain([14, 687, 10, 734, 733]);
        const east = chain([526, 189, 688, 525, 203]);
        if (west && east && matches(10, '-29.28,-2.01', '-30.73,62.3') && matches(526, '-39.89,129.85', '-27.74,39.38')) {
          const lastZ = west[west.length - 1][1];
          edits.set(10, { ...roads[10], p: west.concat(roads[526].p.filter(q => q[1] > lastZ).reverse()) });
          for (const i of [14, 687, 734, 733, 203, 525, 688, 189, 526]) edits.set(i, null);
        }
        // 蔡锷路：只对原走廊内的纵向分段拉直。共享路口及首尾为硬锚，不再逐段横移。
        const nodes = new Set(), junctions = new Set();
        for (const road of roads) for (const key of new Set((road.p || []).map(String))) {
          if (nodes.has(key)) junctions.add(key);
          nodes.add(key);
        }
        const normRoads = roads.map((r, i) => {
          if (edits.has(i)) return edits.get(i);
          if (!r.p || r.p.length < 2) return r;
          const xs = r.p.map(q => q[0]), zs = r.p.map(q => q[1]);
          const mx = xs.reduce((a, b) => a + b, 0) / xs.length, mz = zs.reduce((a, b) => a + b, 0) / zs.length;
          const dx = Math.max(...xs) - Math.min(...xs), dz = Math.max(...zs) - Math.min(...zs);
          if (r.c === 'secondary' && dz > dx * 2 && mx > -1.6 && mx < 0.9 && mz > -28 && mz < 11) {
            return { ...r, w: r.w * 0.48, p: r.p.map(([x, z]) => [-0.3 + (x + 0.3) * 0.4, z]) }; // 黄兴中路
          }
          if (r.c === 'secondary' && dx > dz * 2 && mz > 7.6 && mz < 13.6 && mx > -32 && mx < 26) {
            return { ...r, w: r.w * 0.5, p: r.p.map(([x, z]) => [x, jiefangZ(z)]) }; // 解放西
          }
          if ((r.c === 'residential' || r.c === 'tertiary') && dz > dx * 1.6 && mx > 26.6 && mx < 29.4) {
            const p = r.p.filter((q, j) => !j || j === r.p.length - 1 || junctions.has(String(q)));
            return { ...r, p, w: r.w * 0.75, anchored: true };
          }
          return r;
        }).filter(Boolean);
        // 地面分区（道路之下）：核心商圈石板广场 / 老街暖石板 / 临江绿带，先分区再画路，消除整片同色地表
        const zonePoly = (pts, fill) => {
          ctx.beginPath();
          pts.forEach(([wx, wz], i) => { const [px, py] = toPx(wx, wz); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
          ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
        };
        zonePoly([[-20, -13], [20, -13], [20, 16], [-20, 16]], 'rgba(196,188,170,0.26)');   // 五一核心商圈广场石板
        zonePoly([[-20, 16], [8, 16], [8, 48], [-20, 48]], 'rgba(188,172,148,0.24)');        // 黄兴南/坡子老街暖石板
        zonePoly([[-20, -13], [-12, -13], [-12, 16], [-20, 16]], 'rgba(178,158,130,0.30)');  // 太平街老街石板
        { // 湘江风光带绿带（沿弯曲岸线内侧，与 3D 缎带同界，岸线地表分界读得清）
          ctx.beginPath();
          for (let z = -66; z <= 88; z += 3) { const [px, py] = toPx(shoreX(z) + 0.1, z); if (z === -66) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
          for (let z = 88; z >= -66; z -= 3) { const [px, py] = toPx(shoreX(z) + 2.1, z); ctx.lineTo(px, py); }
          ctx.closePath(); ctx.fillStyle = 'rgba(74,104,66,0.85)'; ctx.fill();
        }
        const strokeRoads = (filterFn, widthScale, color, dash = null) => {
          ctx.strokeStyle = color;
          ctx.setLineDash(dash || []);
          for (const r of normRoads) {
            if (!r.p || r.p.length < 2 || !filterFn(r)) continue;
            let totalLen = 0;
            for (let i = 1; i < r.p.length; i++) totalLen += Math.hypot(r.p[i][0] - r.p[i - 1][0], r.p[i][1] - r.p[i - 1][1]);
            if (totalLen < 1.0 && !isMain(r)) continue;
            ctx.lineWidth = Math.max(dash ? 0.65 : 1.5, (r.w || 0.9) * (typeof widthScale === 'function' ? widthScale(r) : widthScale) * pxPerUnit);
            ctx.beginPath();
            if (r.anchored) { // 贝塞尔控制点不一定过路口；直段共用 round join 和同一套边线。
              r.p.forEach(([x, z], j) => j ? ctx.lineTo(...toPx(x, z)) : ctx.moveTo(...toPx(x, z)));
            } else traceSmoothRoad(r.p);
            ctx.stroke();
          }
          ctx.setLineDash([]);
        };

        const isPrimary = (r) => r.c === 'trunk' || r.c === 'primary';
        // 小块重复图案仅参与一次 Canvas 烘焙，不新增 GPU 贴图。
        let roadSeed = 1931;
        const randRoad = () => (roadSeed = roadSeed * 16807 % 2147483647) / 2147483647;
        const surface = (base, paving = false) => {
          const tile = document.createElement('canvas'); tile.width = tile.height = 64;
          const g = tile.getContext('2d');
          g.fillStyle = base; g.fillRect(0, 0, 64, 64);
          if (paving) {
            g.fillStyle = 'rgba(55,53,48,.42)';
            for (let y = 0; y < 64; y += 4) {
              g.fillRect(0, y, 64, 0.7);
              for (let x = y % 8; x < 64; x += 8) g.fillRect(x, y, 0.7, 4);
            }
          }
          for (let j = 0; j < 2400; j++) {
            g.fillStyle = randRoad() < 0.55 ? 'rgba(10,14,18,.11)' : 'rgba(207,197,174,.08)';
            g.fillRect(randRoad()*64, randRoad()*64, 1, 1);
          }
          return ctx.createPattern(tile, 'repeat');
        };
        strokeRoads(() => true, outerScale, surface('#ada89c', true));
        strokeRoads(isMain, 1.01, '#c2bbaa');
        strokeRoads(isMain, 0.98, '#393c3e');
        strokeRoads(r => !isMain(r), 0.55, surface('#777775'));
        strokeRoads(isMain, 0.94, surface('#54585b'));
        // 沿原贝塞尔中心线烘焙重铺段和轮迹；宽度、间距按地图比例换算。
        ctx.lineCap = 'butt';
        const units = (...ds) => ds.map(d => d * pxPerUnit);
        strokeRoads(isMain, 0.89, 'rgba(32,31,30,0.16)', units(1.4, 5, 0.55, 9));
        strokeRoads(isPrimary, 0.72, 'rgba(218,210,196,0.12)');
        strokeRoads(isPrimary, 0.46, 'rgba(37,39,41,0.18)');
        // 只在足够长的直路段内部加补丁和井盖，避开端点及中心线。
        for (const r of normRoads) {
          if (!isMain(r) || !r.p) continue;
          for (let j = 1; j < r.p.length; j++) {
            const [x,z] = r.p[j-1], dx = r.p[j][0]-x, dz = r.p[j][1]-z;
            if (Math.hypot(dx,dz) < 3.6 || randRoad() < 0.42) continue;
            const f = 0.32 + randRoad()*0.36;
            ctx.save(); ctx.translate(...toPx(x+dx*f,z+dz*f)); ctx.rotate(Math.atan2(dz,dx));
            ctx.translate(0, (randRoad() < 0.5 ? -1 : 1) * r.w * pxPerUnit * 0.24);
            ctx.fillStyle = 'rgba(26,30,33,.26)'; ctx.fillRect(-4,-1.7,8,3.4);
            ctx.fillStyle = '#383c3d'; ctx.strokeStyle = '#85847c'; ctx.lineWidth = 0.48;
            ctx.beginPath(); ctx.arc(0,0,1.22,0,Math.PI*2); ctx.fill(); ctx.stroke();
            ctx.lineWidth=.21; ctx.strokeStyle='#999c91'; ctx.beginPath();
            for(let i=-1;i<=1;i++) {ctx.moveTo(-.69,i*.48); ctx.lineTo(.69,i*.48);}
            ctx.stroke(); ctx.restore();
          }
        }
        strokeRoads(r => isMain(r) && !isPrimary(r), 0.045, 'rgba(238,234,214,0.52)', units(0.65, 0.94));
        strokeRoads(isPrimary, 0.036, 'rgba(238,192,106,0.45)', units(2.4, 2.7));
        ctx.lineCap = 'round';

        // 3b2. 建筑基底：轮廓内填基底色压住画到楼下的道路（路穿楼基底是地表穿模主因），基底略暖于地面
        for (const pts of aoPolys) {
          ctx.beginPath();
          pts.forEach(([wx, wz], idx) => { const [px, py] = toPx(wx, wz); if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
          ctx.closePath(); ctx.fillStyle = '#98938a'; ctx.fill();
        }
        // 3b3. 黄兴南路步行街南段补路面：OSM 无步行街面，旧版南段是裸地面。按建筑间隙实测街心 x≈0.15→-0.1、
        // 宽约 0.96 单位（24m）铺石板面 + 中轴嵌线 + 横缝，z 10.8（解放西口）至 45.5。
        {
          const hxAxis = [[0.18, 10.8], [0.15, 20], [0.05, 30], [-0.08, 40], [-0.12, 45.5]];
          const hxHalf = oldMeters.huangxing / 25 / 2;
          ctx.beginPath();
          hxAxis.forEach(([x, z], i) => { const [px, py] = toPx(x - hxHalf, z); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
          [...hxAxis].reverse().forEach(([x, z]) => { const [px, py] = toPx(x + hxHalf, z); ctx.lineTo(px, py); });
          ctx.closePath(); ctx.fillStyle = surface('#b3aa99', true); ctx.fill();
          ctx.strokeStyle = 'rgba(122,110,92,0.8)'; ctx.lineWidth = Math.max(1, 0.05 * pxPerUnit);
          for (const off of [-hxHalf, 0, hxHalf]) {
            ctx.beginPath();
            hxAxis.forEach(([x, z], i) => { const [px, py] = toPx(x + off, z); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
            ctx.stroke();
          }
          ctx.strokeStyle = 'rgba(122,110,92,0.45)'; ctx.lineWidth = Math.max(0.7, 0.03 * pxPerUnit);
          for (let z = 13; z <= 44; z += 2.2) {
            const cx = 0.18 - (z - 10.8) * 0.0086;
            const [ax, ay] = toPx(cx - hxHalf, z), [bx, by] = toPx(cx + hxHalf, z);
            ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
          }
          // 黄兴铜像广场圆盘铺装（与 3D 圆台同心 x0.15,z12.45）
          const [pcx, pcy] = toPx(0.15, 12.45);
          ctx.beginPath(); ctx.arc(pcx, pcy, 1.55 * pxPerUnit, 0, 7);
          ctx.fillStyle = 'rgba(204,196,178,0.9)'; ctx.fill();
          ctx.strokeStyle = 'rgba(140,128,106,0.9)'; ctx.lineWidth = Math.max(1, 0.06 * pxPerUnit); ctx.stroke();
        }
        // 3c. 建筑落地接触遮蔽：沿每栋轮廓烘焙柔和暗晕（环境遮蔽感，建筑不再像贴纸浮在地面）
        ctx.lineJoin = 'round';
        for (const [lw, alpha] of [[7, 0.13], [2.6, 0.17]]) {
          ctx.strokeStyle = `rgba(26,30,34,${alpha})`;
          ctx.lineWidth = lw;
          for (const pts of aoPolys) {
            ctx.beginPath();
            pts.forEach(([wx, wz], idx) => {
              const [px, py] = toPx(wx, wz);
              if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            });
            ctx.closePath();
            ctx.stroke();
          }
        }

        ctx.restore(); // 结束两岸裁剪，江心洲使用自身地表和环岛路
        const roadTex = new THREE.CanvasTexture(rc);
        roadTex.colorSpace = THREE.SRGBColorSpace;
        roadTex.generateMipmaps = true;
        roadTex.minFilter = THREE.LinearMipmapLinearFilter;
        roadTex.magFilter = THREE.LinearFilter;
        roadTex.anisotropy = maxAniso;
        const roadPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(MAP_SIZE, MAP_SIZE),
          this.roadMat = new THREE.MeshStandardMaterial({ map: roadTex, transparent: true, depthWrite: false, roughness: 0.96, metalness: 0, envMapIntensity: 0.3, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
        );
        this.applyRoadFinish();
        roadPlane.rotation.x = -Math.PI / 2;
        roadPlane.position.set(MAP_CX, 0.115, MAP_CZ);
        roadPlane.receiveShadow = true;
        roadPlane.renderOrder = 1;
        this.scene.add(roadPlane);

        // 公园/江岸/广场行道树（实例化，一次绘制数百棵）
        this.buildInstancedTrees(osm.parks || []);
        this.progress(86, '建筑路网铺设完成，正在安放地标…');
      })
      .catch(() => this.progress(86, '正在安放地标建筑…'));
  }

  // OSM 异步到达时也要匹配已经生效的天气。
  applyRoadFinish() {
    if (!this.roadMat) return;
    const wet = this._weather === 'rain';
    this.roadMat.color.setHex(wet ? 0xc6cbd0 : 0xffffff);
    this.roadMat.roughness = wet ? 0.46 : 0.94;
    this.roadMat.envMapIntensity = wet ? 0.84 : 0.30;
  }

  applyWindowGlow() {
    if (!this._wallMats) return;
    const v = this._lightMode === 'twilight' ? 1.08
      : this._lightMode === 'sunset' ? 0.70
      : this._lightMode === 'dawn' ? 0.30 : 0;
    this._wallMats.forEach((m, i) => {
      m.userData.dayEnv ??= m.envMapIntensity;
      m.envMapIntensity = m.userData.dayEnv * (1 - 0.60 * v);
      m.emissiveIntensity = v * [0.85, 0.95, 0.76, 0.52, 0.72][i];
    });
  }

  // 真实天气（Open-Meteo 当前天气码映射）：clear/cloud/fog/rain/snow，失败时保持 clear 按时段兜底
  setWeather(kind) {
    this._weather = kind || 'clear';
    this.buildWeatherFx();
    if (this._lightMode) this.setLightingMode(this._lightMode);
  }

  buildWeatherFx() {
    if (this._rainFx) { this._rainFx.visible = this._weather === 'rain'; }
    if (this._snowFx) { this._snowFx.visible = this._weather === 'snow'; }
    if (this._rainFx || this._snowFx) return;
    // 雨丝：短线段高速下落（程序化，无贴图）
    const RN = 850, rPos = new Float32Array(RN * 6), rSeed = [];
    for (let i = 0; i < RN; i++) {
      const x = (Math.random() - 0.5) * 110, y = Math.random() * 42, z = (Math.random() - 0.5) * 110;
      rSeed.push([x, y, z]);
      rPos.set([x, y, z, x + 0.12, y - 0.85, z], i * 6);
    }
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
    this._rainFx = new THREE.LineSegments(rGeo, new THREE.LineBasicMaterial({ color: 0xcfe2f2, transparent: true, opacity: 0.42 }));
    this._rainFx.frustumCulled = false;
    this._rainSeed = rSeed;
    this._rainFx.visible = this._weather === 'rain';
    this.scene.add(this._rainFx);
    // 雪花：柔和白点缓慢飘落
    const SN = 650, sPos = new Float32Array(SN * 3), sSeed = [];
    for (let i = 0; i < SN; i++) {
      const x = (Math.random() - 0.5) * 110, y = Math.random() * 42, z = (Math.random() - 0.5) * 110;
      sSeed.push([x, y, z, Math.random() * 6.28]);
      sPos.set([x, y, z], i * 3);
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    this._snowFx = new THREE.Points(sGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.32, transparent: true, opacity: 0.9, depthWrite: false }));
    this._snowFx.frustumCulled = false;
    this._snowSeed = sSeed;
    this._snowFx.visible = this._weather === 'snow';
    this.scene.add(this._snowFx);
  }

  updateWeatherFx(dt, t) {
    const fxRatio = !this.isMobile ? 1 : (this._quality >= 2 ? 0.35 : this._quality >= 1 ? 0.55 : 1);
    if (this._weather === 'rain' && this._rainFx) {
      const rainN = Math.floor(this._rainSeed.length * fxRatio);
      this._rainFx.geometry.setDrawRange(0, rainN * 2);
      const a = this._rainFx.geometry.attributes.position.array;
      const cx = this.camTarget.x, cz = this.camTarget.z;
      for (let i = 0; i < rainN; i++) {
        const s = this._rainSeed[i];
        s[1] -= dt * 34; s[0] += dt * 4.5;
        if (s[1] < 0) { s[1] = 40 + Math.random() * 4; s[0] = (Math.random() - 0.5) * 110; s[2] = (Math.random() - 0.5) * 110; }
        a.set([cx + s[0], s[1], cz + s[2], cx + s[0] + 0.12, s[1] - 0.85, cz + s[2]], i * 6);
      }
      this._rainFx.geometry.attributes.position.needsUpdate = true;
    }
    if (this._weather === 'snow' && this._snowFx) {
      const snowN = Math.floor(this._snowSeed.length * fxRatio);
      this._snowFx.geometry.setDrawRange(0, snowN);
      const a = this._snowFx.geometry.attributes.position.array;
      const cx = this.camTarget.x, cz = this.camTarget.z;
      for (let i = 0; i < snowN; i++) {
        const s = this._snowSeed[i];
        s[1] -= dt * 2.1;
        if (s[1] < 0) { s[1] = 40; s[0] = (Math.random() - 0.5) * 110; s[2] = (Math.random() - 0.5) * 110; }
        a.set([cx + s[0] + Math.sin(t * 0.9 + s[3]) * 0.8, s[1], cz + s[2]], i * 3);
      }
      this._snowFx.geometry.attributes.position.needsUpdate = true;
    }
  }

  // 时段光影：清晨粉金 / 白天清透 / 黄昏橙红晚霞（对标橘子洲晚霞摄影）/ 蓝调夜景霓虹
  setLightingMode(mode) {
    this._lightMode = mode;
    this.applyWindowGlow();
    const U = this.post ? this.post.uniforms : null;
    const setSky = (top, mid, bot, sunCol) => {
      if (!this.skyUniforms) return;
      this.skyUniforms.top.value.setHex(top);
      this.skyUniforms.mid.value.setHex(mid);
      this.skyUniforms.bot.value.setHex(bot);
      this.skyUniforms.sunCol.value.setHex(sunCol);
    };
    let neon = 0, reflect = 0, dufuGold = 0, shoreLamp = 0;
    if (mode === 'dawn') {
      this.scene.background.setHex(0xe8c9b8);
      this.scene.fog.color.setHex(0xe3c4b2); this.scene.fog.near = 115; this.scene.fog.far = 320;
      setSky(0x7d9cbd, 0xe9bfa4, 0xf7d9ae, 0xffc98a);
      this.hemi.color.setHex(0xf6e3d2); this.hemi.groundColor.setHex(0x6f6a60); this.hemi.intensity = 0.66;
      this.sun.color.setHex(0xffc184); this.sun.intensity = 2.7;
      this.sunDir.set(62, 17, 12).normalize(); // 清晨太阳自东边低角度升起
      this.cityGlow.intensity = 2;
      if (this.waterMat) this.waterMat.color.setHex(0xb8ad9a);
      neon = 0.25; reflect = 0.35; dufuGold = 0.35; shoreLamp = 0.35;
      if (U) { U.exposure.value = 1.01; U.hazeColor.value.setHex(0xe3c4b2); U.hazeStrength.value = 0.30; U.saturation.value = 0.99; }
    } else if (mode === 'sunset') {
      // 橘子洲晚霞：天顶灰紫蓝 → 低空霞色，保留江水本色
      this.scene.background.setHex(0xe08a5e);
      this.scene.fog.color.setHex(0xd98d68); this.scene.fog.near = 105; this.scene.fog.far = 310;
      setSky(0x596d90, 0xd89579, 0xf1bb89, 0xffd27a);
      this.hemi.color.setHex(0xf2c49b); this.hemi.groundColor.setHex(0x5f564e); this.hemi.intensity = 0.74;
      this.sun.color.setHex(0xffae70); this.sun.intensity = 2.85;
      this.sunDir.set(-66, 13, 18).normalize(); // 夕阳沉入岳麓山方向，幕墙吃满金光
      this.cityGlow.intensity = 5;
      if (this.waterMat) this.waterMat.color.setHex(0xb7977e);
      neon = 0.75; reflect = 0.85; dufuGold = 1.0; shoreLamp = 0.8;
      if (U) { U.exposure.value = 0.98; U.hazeColor.value.setHex(0xd98d68); U.hazeStrength.value = 0.28; U.saturation.value = 1.02; }
    } else if (mode === 'twilight') {
      // 蓝调夜景：深蓝天幕压暗环境，亮窗/霓虹/桥灯/江阁金光成为主角，灯光倒影铺江面
      this.scene.background.setHex(0x16233a);
      this.scene.fog.color.setHex(0x1d2c44); this.scene.fog.near = 95; this.scene.fog.far = 300;
      setSky(0x101e36, 0x274268, 0x4a4a5e, 0x000000);
      this.hemi.color.setHex(0x8fa8c8); this.hemi.groundColor.setHex(0x363e48); this.hemi.intensity = 0.58;
      this.sun.color.setHex(0xb9cdea); this.sun.intensity = 0.72;
      this.sunDir.set(26, 54, 26).normalize();
      this.cityGlow.intensity = 9;
      if (this.waterMat) this.waterMat.color.setHex(0x284157);
      neon = 1.0; reflect = 1.0; dufuGold = 1.0; shoreLamp = 1.0;
      if (U) { U.exposure.value = 1.04; U.hazeColor.value.setHex(0x1d2c44); U.hazeStrength.value = 0.32; U.saturation.value = 1.03; }
    } else {
      this.scene.background.setHex(0x9fc6e4);
      this.scene.fog.color.setHex(0x94aabb); this.scene.fog.near = 82; this.scene.fog.far = 348;
      setSky(0x537fa8, 0xa3bfd3, 0xd8deda, 0xfff0d0);
      this.hemi.color.setHex(0xdcebf7); this.hemi.groundColor.setHex(0x73786f); this.hemi.intensity = 0.59;
      this.sun.color.setHex(0xfff1e0); this.sun.intensity = 3.36;
      this.sunDir.set(56, 58, 32).normalize();
      this.cityGlow.intensity = 0;
      if (this.waterMat) this.waterMat.color.setHex(0x809c98);
      neon = 0.16; reflect = 0.10;
      if (U) { U.exposure.value = 1.02; U.hazeColor.value.setHex(0x94aabb); U.hazeStrength.value = 0.19; U.saturation.value = 1.04; }
    }
    // 20261225a：白天 cityGlow 强度为 0 时直接关灯，少一个点光源参与全部 Standard 着色（切时段才重编译，程序有缓存）
    this.cityGlow.visible = this.cityGlow.intensity > 0;
    // 天气修正：阴/多云压太阳抬环境光，雨雪雾收雾距降饱和，雨天地面湿润反光
    const wx = this._weather || 'clear';
    const wet = wx === 'rain' ? 1 : 0;
    if (wx === 'cloud') {
      this.sun.intensity *= 0.55; this.hemi.intensity *= 1.18;
      if (U) U.saturation.value *= 0.88;
    } else if (wx === 'fog') {
      this.sun.intensity *= 0.45; this.hemi.intensity *= 1.1;
      this.scene.fog.near = 16; this.scene.fog.far = 105;
      this.scene.fog.color.lerp(new THREE.Color(0xb8c2c8), 0.55);
      if (U) { U.saturation.value *= 0.8; U.hazeStrength.value = 0.72; }
    } else if (wx === 'rain') {
      this.sun.intensity *= 0.42; this.hemi.intensity *= 1.05;
      this.scene.fog.near = Math.min(this.scene.fog.near, 42); this.scene.fog.far = Math.min(this.scene.fog.far, 165);
      if (U) U.saturation.value *= 0.86;
      neon = Math.max(neon, 0.55); reflect = Math.max(reflect, 0.5); shoreLamp = Math.max(shoreLamp, 0.6);
    } else if (wx === 'snow') {
      this.sun.intensity *= 0.6; this.hemi.intensity *= 1.25;
      this.scene.fog.near = Math.min(this.scene.fog.near, 48); this.scene.fog.far = Math.min(this.scene.fog.far, 180);
      if (U) U.saturation.value *= 0.9;
    }
    // 天际、深度雾和江面使用同一时段的散射色，避免雨雾天出现色带。
    const sky = this.skyUniforms;
    sky.bot.value.copy(this.scene.fog.color);
    if (wx !== 'clear') {
      const cloud = wx === 'fog' ? 0.86 : wx === 'cloud' ? 0.38 : 0.65;
      sky.mid.value.lerp(sky.bot.value, cloud);
      sky.top.value.lerp(sky.bot.value, cloud * 0.8);
      sky.sunCol.value.multiplyScalar(1 - cloud);
    }
    if (U) U.hazeColor.value.copy(sky.bot.value);
    else this.renderer.toneMappingExposure = mode === 'twilight' ? 1.08 : mode === 'day' ? 1.02 : 1.0;
    if (this.waterMat) this.waterMat.roughness = wet ? 0.36 : 0.24;
    if (this.groundMat) { this.groundMat.roughness = wet ? 0.56 : 0.96; this.groundMat.envMapIntensity = wet ? 0.72 : 0.35; }
    this.applyRoadFinish();
    if (this.neonMats) this.neonMats.forEach(m => { m.opacity = neon; });
    if (this.reflectMats) this.reflectMats.forEach(m => { m.opacity = reflect * m.userData.base; });
    if (this.dufuGlowMats) this.dufuGlowMats.forEach(m => { m.emissiveIntensity = dufuGold * 0.45; });
    r3Lighting(this);
    if (this._transportLights) this._transportLights.color.setScalar(mode === 'twilight' ? 0.48 : 0.81);
    if (this.shoreLampMat) this.shoreLampMat.opacity = shoreLamp * 0.85;
    if (this.bridgeLampMat) this.bridgeLampMat.opacity = Math.max(neon, shoreLamp);
    if (this.skyUniforms) this.skyUniforms.sunDir.value.copy(this.sunDir);
    this._shadowForce = true;
    this.updateSunShadow(true);
  }

  resize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.fov = w > h ? 33 : 41;
    this.camera.updateProjectionMatrix();
    this._applyPixelRatio(w, h);
    this.renderer.setSize(w, h);
    if (this.post) {
      const pr = this.renderer.getPixelRatio();
      this.post.rt.setSize(Math.floor(w * pr), Math.floor(h * pr));
      this.post.uniforms.resolution.value.set(w * pr, h * pr);
    }
  }

  makeWindowTexture(bgHex, winHex, cols = 6, rows = 12, label = '') {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgHex; ctx.fillRect(0, 0, 256, 512);
    const padX = 14, padY = 16, cw = (256 - padX * 2) / cols, ch = (512 - padY * 2) / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        ctx.fillStyle = (r + col) % 5 === 0 ? '#fef3c7' : winHex;
        ctx.fillRect(padX + col * cw + 3, padY + r * ch + 4, cw - 6, ch - 8);
      }
    }
    if (label) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)'; ctx.fillRect(26, 36, 204, 62);
      ctx.fillStyle = '#ffffff'; ctx.font = '900 42px "PingFang SC", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, 128, 68);
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  makeFlatText(text, w, h, bg, fg, size) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    if (bg !== 'transparent') { ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); }
    ctx.fillStyle = fg; ctx.font = `900 ${size}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, w / 2, h / 2);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // 1. 1:1 真实地理方位地形（Sydney Atlas 建筑沙盘配色：雾蓝湘江 + 米白城市基底 + 淡橄榄绿洲岛山体）
  buildTerrainAndWater() {
    // 同一张流动贴图：跨边界补画风纹，避免平铺接缝和规则白弧。
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#778b85'; g.fillRect(0, 0, 512, 512);
    let seed = 46821;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 3200; i++) {
      const x = rand() * 512, y = rand() * 512, len = 3 + rand() * 22;
      const thick = 0.45 + rand() * 1.25, angle = -0.14 + 0.24 * rand();
      g.fillStyle = rand() < 0.48 ? 'rgba(218,231,220,0.14)' : 'rgba(24,54,57,0.23)';
      const ripple = (u, v) => {
        g.beginPath(); g.ellipse(u, v, len, thick, angle, 0, Math.PI * 2); g.fill();
      };
      const dx = x < len ? 512 : x > 512 - len ? -512 : 0;
      const dy = y < 6 ? 512 : y > 506 ? -512 : 0;
      ripple(x, y);
      if (dx) ripple(x + dx, y);
      if (dy) ripple(x, y + dy);
      if (dx && dy) ripple(x + dx, y + dy);
    }
    this.waterTex = new THREE.CanvasTexture(c);
    this.waterTex.colorSpace = THREE.SRGBColorSpace;
    this.waterTex.wrapS = this.waterTex.wrapT = THREE.RepeatWrapping;
    this.waterTex.repeat.set(10, 8);
    this.waterTex.anisotropy = this._aniso(4);
    this.waterMat = new THREE.MeshStandardMaterial({ map: this.waterTex, color: 0x809c98, roughness: 0.24, metalness: 0, envMapIntensity: 0.32 });
    // r160：复用 map_fragment 的线性采样和天光 uniform，不渲染第二台相机。
    this.waterMat.onBeforeCompile = shader => {
      shader.uniforms.riverSky = this.skyUniforms.mid;
      shader.fragmentShader = 'uniform vec3 riverSky;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
        float edge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
        float wave = smoothstep(0.16, 0.43, sampledDiffuseColor.g);
        float sheen = (0.04 + 0.62 * edge * edge * edge) * (0.6 + wave);
        outgoingLight = mix(outgoingLight, riverSky, min(sheen, 0.72));
        #include <opaque_fragment>`);
    };
    const water = new THREE.Mesh(new THREE.PlaneGeometry(340, 280), this.waterMat);
    water.rotation.x = -Math.PI / 2; water.position.y = -0.4; water.receiveShadow = true;
    this.scene.add(water);

    const waveMat = new THREE.MeshBasicMaterial({ color: 0xc1d3cd, transparent: true, opacity: 0.045, depthWrite: false });
    for (let z = -45; z <= 55; z += 8) {
      const wv = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.28), waveMat);
      wv.rotation.x = -Math.PI / 2; wv.position.set(-30 - (z % 3) * 1.5, -0.34, z);
      this.scene.add(wv);
    }

    const labelTex = this.makeFlatText('XIANGJIANG · 湘 江', 512, 96, 'transparent', 'rgba(255,255,255,0.68)', 40);
    const riverLabel = new THREE.Mesh(new THREE.PlaneGeometry(20, 3.6), new THREE.MeshBasicMaterial({ map: labelTex, transparent: true }));
    riverLabel.rotation.x = -Math.PI / 2; riverLabel.rotation.z = Math.PI / 2;
    riverLabel.position.set(-39, -0.32, -22);
    this.scene.add(riverLabel);

    // 东岸：西缘沿真实弯曲岸线挤出的陆地（深灰沥青/石板底色，压暗地面衬托建筑与树冠）
    // 2026-12-18 合并电脑版地面：灰暖铺装（底色由冷灰 #7c8380 向电脑版 #99958b 靠拢取 #86837b，保留本地压暗衬托建筑）+ 细颗粒/低对比石面斑块，弱化规则网格
    const groundTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 512;
      const g = c.getContext('2d'); g.fillStyle = '#88867d'; g.fillRect(0,0,512,512);
      let gSeed = 73129;
      const gRand = () => { gSeed = (gSeed * 16807) % 2147483647; return gSeed / 2147483647; };
      for (let i = 0; i < 90; i++) { g.fillStyle = Math.random()>0.5?'rgba(52,50,44,0.10)':'rgba(190,182,164,0.08)';
        g.beginPath(); g.ellipse(Math.random()*512, Math.random()*512, 24+Math.random()*90, 14+Math.random()*50, Math.random()*3, 0, 7); g.fill(); }
      for (let i = 0; i < 5200; i++) {
        g.fillStyle = gRand() > 0.5 ? 'rgba(246,239,223,0.08)' : 'rgba(42,39,34,0.10)';
        g.fillRect(gRand() * 512, gRand() * 512, 1 + gRand() * 2, 1 + gRand() * 2);
      }
      for (let i = 0; i < 260; i++) {
        const px = gRand() * 512, py = gRand() * 512, pw = 12 + gRand() * 34, ph = 5 + gRand() * 18;
        g.fillStyle = gRand() > 0.5 ? 'rgba(227,220,205,0.035)' : 'rgba(50,47,41,0.035)';
        g.fillRect(px, py, pw, ph);
        if (i % 2 === 0) {
          g.strokeStyle = 'rgba(44,42,37,0.075)'; g.lineWidth = 1;
          g.beginPath(); g.moveTo(px, py + ph); g.lineTo(px + pw * 0.72, py + ph); g.stroke();
        }
      }
      g.strokeStyle = 'rgba(48,46,40,0.055)'; g.lineWidth = 1.2;
      for (let i = 0; i <= 512; i += 64) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke();
        g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke();
      }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.12, 0.12);
      t.anisotropy = this._aniso(8); return t; })();
    const landShape = new THREE.Shape();
    landShape.moveTo(shoreX(-68), 68);
    for (let z = -64; z <= 88; z += 4) landShape.lineTo(shoreX(z), -z);
    landShape.lineTo(96, -88); landShape.lineTo(96, 68); landShape.closePath();
    const landGeo = new THREE.ExtrudeGeometry(landShape, { depth: 1.2, bevelEnabled: false });
    landGeo.rotateX(-Math.PI / 2);
    this.groundMat = new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.96, envMapIntensity: 0.35 });
    const eastLand = new THREE.Mesh(landGeo, this.groundMat);
    eastLand.position.y = -1.1; eastLand.receiveShadow = true;
    this.scene.add(eastLand);

    // 堤岸护坡 + 湘江风光带步道：沿岸线弯曲的双层缎带，夜里步道灯带沿岸亮起
    const ribbon = (inner, outer, yIn, yOut, mat) => {
      const pos = [], idx = [];
      let n = 0;
      for (let z = -66; z <= 88; z += 3) {
        const sx = shoreX(z);
        pos.push(sx + inner, yIn, z, sx + outer, yOut, z);
        if (n > 0) { const a = (n - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
        n++;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true;
      this.scene.add(m);
      return m;
    };
    ribbon(-1.5, 0.1, -0.44, 0.12, new THREE.MeshStandardMaterial({ color: 0x96948a, roughness: 0.9, side: THREE.DoubleSide }));
    ribbon(0.1, 1.9, 0.135, 0.135, new THREE.MeshStandardMaterial({ color: 0x4d5f4a, roughness: 0.95, side: THREE.DoubleSide }));
    this.shoreLampMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
    ribbon(-0.12, 0.06, 0.16, 0.16, this.shoreLampMat);
    ribbon(-1.72, -1.5, -0.37, -0.4, new THREE.MeshBasicMaterial({ color: 0xd8e2d8, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })); // 水线泡沫边

    // 西岸：河西岳麓山陆地
    const westShape = new THREE.Shape(); // 西岸东缘弯曲（旧版直边盒体），与橘子洲西缘留西汊水道
    westShape.moveTo(westEdgeX(-75), 75);
    for (let z = -70; z <= 95; z += 5) westShape.lineTo(westEdgeX(z), -z);
    westShape.lineTo(-124, -95); westShape.lineTo(-124, 75); westShape.closePath();
    const westGeo = new THREE.ExtrudeGeometry(westShape, { depth: 1.2, bevelEnabled: false });
    westGeo.rotateX(-Math.PI / 2);
    const westLand = new THREE.Mesh(westGeo, new THREE.MeshStandardMaterial({ color: 0x5d7050, roughness: 0.96 }));
    westLand.position.y = -1.1; westLand.receiveShadow = true;
    this.scene.add(westLand);

    // 岳麓山主峰与红枫林（淡雅建筑模型橄榄绿山体）
    const yl = { x: -76, z: 39 }; // 爱晚亭视觉落位河西山麓（真实GPS x=-156在地图外，旧版山体亭子全看不见）
    const hillMat1 = new THREE.MeshStandardMaterial({ color: 0x3f6b4a, flatShading: true, roughness: 0.9 });
    const hillMat2 = new THREE.MeshStandardMaterial({ color: 0x2f5a44, flatShading: true, roughness: 0.9 });
    const hillMat3 = new THREE.MeshStandardMaterial({ color: 0x5a7f63, flatShading: true, roughness: 0.92 });
    // 岳麓山远景轮廓：西岸南北山脊多峰错落，雾压后仍可辨
    [[-92, 7.5, -18, 17, 15], [-96, 9.5, 8, 20, 19], [-90, 8.5, 34, 17, 17], [-94, 7, 60, 18, 14], [-88, 5.5, 82, 14, 11], [-84, 4.2, 20, 11, 8.5]].forEach(([x, y, z, r, h], i) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), [hillMat1, hillMat2, hillMat3][i % 3]);
      cone.position.set(x, y, z); cone.scale.z = 1.35; cone.castShadow = true; cone.receiveShadow = true;
      this.scene.add(cone);
    });
    [[yl.x - 8, 5.2, yl.z - 8, 10, 10.5], [yl.x - 12, 7.2, yl.z + 4, 13, 14.5], [yl.x - 6, 4.5, yl.z + 14, 9, 9]].forEach(([x, y, z, r, h], i) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), i % 2 ? hillMat2 : hillMat1);
      cone.position.set(x, y, z); cone.castShadow = true; cone.receiveShadow = true;
      this.scene.add(cone);
    });

    // 【样板】爱晚亭：绿琉璃瓦重檐（非红顶）+ 朱红八柱（四角+四边中柱）+ 匾额，位置/尺度不变
    const pav = new THREE.Group();
    const pavFloor = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.4, 3.4), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
    pavFloor.position.y = 0.25; pav.add(pavFloor);
    const colMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.6 });
    const colGeos = [[-1.15, -1.15], [0, -1.15], [1.15, -1.15], [-1.15, 0], [1.15, 0], [-1.15, 1.15], [0, 1.15], [1.15, 1.15]]
      .map(([px, pz]) => new THREE.CylinderGeometry(0.11, 0.13, 2.0, 8).translate(px, 1.4, pz));
    const cols = new THREE.Mesh(mergeGeometries(colGeos), colMat); cols.castShadow = true; pav.add(cols);
    const beamGeos = [[0, -1.15, 2.55, 0.14], [0, 1.15, 2.55, 0.14], [-1.15, 0, 0.14, 2.55], [1.15, 0, 0.14, 2.55]]
      .map(([px, pz, w, d]) => new THREE.BoxGeometry(w, 0.18, d).translate(px, 2.32, pz));
    pav.add(new THREE.Mesh(mergeGeometries(beamGeos),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.7 })));
    const tileC = document.createElement('canvas'); tileC.width = tileC.height = 256; // 绿琉璃瓦垄程序化贴图
    const tx2 = tileC.getContext('2d');
    tx2.fillStyle = '#2a7a52'; tx2.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 256; i += 16) {
      tx2.fillStyle = 'rgba(10,46,30,0.38)'; tx2.fillRect(i, 0, 4, 256);
      tx2.fillStyle = 'rgba(190,255,220,0.18)'; tx2.fillRect(i + 6, 0, 3, 256);
    }
    for (let i = 0; i < 500; i++) { tx2.fillStyle = `rgba(8,40,26,${Math.random() * 0.16})`; tx2.fillRect(Math.random() * 256, Math.random() * 256, 3, 3); }
    const tileTex = new THREE.CanvasTexture(tileC);
    tileTex.colorSpace = THREE.SRGBColorSpace; tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping; tileTex.repeat.set(3, 1);
    const roof1 = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.1, 4),
      new THREE.MeshStandardMaterial({ map: tileTex, color: 0xbfe6d2, flatShading: true, roughness: 0.38, metalness: 0.06 }));
    roof1.rotation.y = Math.PI / 4; roof1.position.y = 2.75; roof1.castShadow = true;
    const roof2 = new THREE.Mesh(new THREE.ConeGeometry(1.8, 0.9, 4),
      new THREE.MeshStandardMaterial({ map: tileTex, color: 0x9fd4ba, flatShading: true, roughness: 0.38, metalness: 0.06 }));
    roof2.rotation.y = Math.PI / 4; roof2.position.y = 3.55; roof2.castShadow = true;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x1f6b4a, roughness: 0.35 }));
    finial.position.y = 4.08;
    pav.add(roof1, roof2, finial);
    const awC = document.createElement('canvas'); awC.width = 512; awC.height = 144;
    const awx = awC.getContext('2d');
    awx.fillStyle = '#3a2415'; awx.fillRect(0, 0, 512, 144);
    awx.strokeStyle = '#c9a24d'; awx.lineWidth = 6; awx.strokeRect(9, 9, 494, 126);
    awx.fillStyle = '#f2d488'; awx.font = '900 88px KaiTi, "PingFang SC", serif';
    awx.textAlign = 'center'; awx.textBaseline = 'middle'; awx.fillText('爱 晚 亭', 256, 78);
    const awTex = new THREE.CanvasTexture(awC); awTex.colorSpace = THREE.SRGBColorSpace;
    const awMat = new THREE.MeshBasicMaterial({ map: awTex, side: THREE.DoubleSide });
    const awSign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.42), awMat);
    awSign.position.set(0, 2.05, 1.24); pav.add(awSign);
    const awSignE = awSign.clone(); awSignE.rotation.y = Math.PI / 2; awSignE.position.set(1.24, 2.05, 0); pav.add(awSignE);
    pav.position.set(yl.x, 0.1, yl.z);
    this.scene.add(pav);
    this.districtMeshes.yuelu = pav;

    const mapleColors = [0xdc2626, 0xea580c, 0xf59e0b, 0xb91c1c];
    [[yl.x + 4, yl.z - 4], [yl.x + 5, yl.z + 5], [yl.x - 2, yl.z + 6], [yl.x + 2, yl.z - 7], [yl.x - 4, yl.z - 3]].forEach(([mx, mz], i) => {
      this.spawnTree(mx, mz, mapleColors[i % mapleColors.length]);
    });

    // 橘子洲岛（南北长条柳叶形江心岛；雕塑在岛南部偏中，南侧依次草坪→广场→望江亭→洲头平台）
    const jzz = gpsToWorld(REAL_GPS.juzizhou.lat, REAL_GPS.juzizhou.lng);
    const mkIsleShape = (k) => {
      const sh = new THREE.Shape();
      sh.moveTo(0, -34 * k);
      sh.quadraticCurveTo(4.2 * k, -16 * k, 4.0 * k, 2 * k);
      sh.quadraticCurveTo(3.6 * k, 22 * k, 0.2 * k, 36 * k);
      sh.quadraticCurveTo(-3.4 * k, 22 * k, -3.8 * k, 2 * k);
      sh.quadraticCurveTo(-4.0 * k, -16 * k, 0, -34 * k);
      return sh;
    };
    const ISLE_CZ = 44; // 岛南北 z≈-25..109（北尖对 OSM 路网北端 z≈-29、南尖洲头平台）
    const bendIsle = (geo) => { // 顶点按中心线弯曲：南段渐西，对齐 OSM 岛上路网/建筑
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const wz = pos.getZ(i) * 1.914 + ISLE_CZ;
        pos.setX(i, pos.getX(i) + isleCenterX(wz) / 1.35);
      }
      geo.computeVertexNormals();
      return geo;
    };
    const isleGeo = new THREE.ExtrudeGeometry(mkIsleShape(1), { depth: 0.72, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.25, bevelSegments: 2 });
    isleGeo.rotateX(-Math.PI / 2);
    const island = new THREE.Mesh(bendIsle(isleGeo), new THREE.MeshStandardMaterial({ color: 0x4e7046, roughness: 0.92 }));
    island.scale.set(1.35, 1, 1.914); // 岛宽≈11.3（约280米）、南北≈134
    island.position.set(0, -0.42, ISLE_CZ); island.receiveShadow = true;
    this.scene.add(island);
    // 洲顶 -.42+.72+.12=.42。草坪沿环岛路内缘整片铺至 .435，低于路顶 .45 和步道 .515，
    // 不再用宽矩形跨过环岛路、伸出洲尖；复用相同的弯曲与缩放，保留水道。
    const lawnGeo = new THREE.ShapeGeometry(mkIsleShape(0.80));
    lawnGeo.rotateX(-Math.PI / 2);
    const lawn = new THREE.Mesh(bendIsle(lawnGeo), new THREE.MeshStandardMaterial({ color: 0x55804a, roughness: 0.95 }));
    lawn.scale.copy(island.scale);
    lawn.position.set(0, 0.435, ISLE_CZ); lawn.receiveShadow = true;
    this.scene.add(lawn);
    for (let z = -18; z <= 86; z += 8) {
      const path = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.09, 7.9),
        new THREE.MeshStandardMaterial({ color: 0xb8b2a2, roughness: 0.95 }));
      path.position.set(isleCenterX(z + 4), 0.47, z + 4);
      path.rotation.y = Math.atan2(isleCenterX(z + 8) - isleCenterX(z), 8);
      path.receiveShadow = true;
      this.scene.add(path);
    }

    // 环岛路（沿岛缘一圈灰色路带）
    const ringShape = mkIsleShape(0.95);
    ringShape.holes.push(mkIsleShape(0.80));
    const ringGeo = new THREE.ExtrudeGeometry(ringShape, { depth: 0.05, bevelEnabled: false });
    ringGeo.rotateX(-Math.PI / 2);
    const ringRoad = new THREE.Mesh(bendIsle(ringGeo), new THREE.MeshStandardMaterial({ color: 0x8a8d88, roughness: 0.95 }));
    ringRoad.scale.set(1.35, 1, 1.914);
    ringRoad.position.set(0, 0.40, ISLE_CZ); ringRoad.receiveShadow = true;
    this.scene.add(ringRoad);

    // 雕塑南侧序列（对航拍图）：横向草坪 → 方形广场 → 望江亭 → 洲头半圆阶梯平台（红线勾边）
    const south = new THREE.Group();
    const flat = (w, d, color, x, z, y = 0.48) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d),
        new THREE.MeshStandardMaterial({ color, roughness: 0.94 }));
      m.position.set(isleCenterX(z) + x, y, z); m.receiveShadow = true; south.add(m); return m;
    };
    flat(7.0, 3.6, 0x58a447, 0, 94.6);                       // 草坪
    const lawnDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.14, 24),
      new THREE.MeshStandardMaterial({ color: 0x3f7d34, roughness: 0.95 }));
    lawnDisc.position.set(isleCenterX(94.6), 0.50, 94.6); south.add(lawnDisc);
    flat(5.2, 5.6, 0xcfccc2, 0, 99.8);                       // 广场
    flat(1.7, 5.6, 0x3c6338, -3.3, 99.8);                   // 广场两侧绿化
    flat(1.7, 5.6, 0x3c6338, 3.3, 99.8);
    for (let i = -2; i <= 2; i++) flat(5.2, 0.09, 0xa9a69b, 0, 99.8 + i * 1.12, 0.55); // 广场铺装缝
    // 望江亭（橙黄歇山顶）
    const pav2 = new THREE.Group();
    const pavBase = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.2, 2.8),
      new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.9 }));
    pavBase.position.y = 0.55; pav2.add(pavBase);
    const pavCol = new THREE.MeshStandardMaterial({ color: 0x8c4a34, roughness: 0.8 });
    [[-1.5, -1.0], [1.5, -1.0], [-1.5, 1.0], [1.5, 1.0], [0, -1.0], [0, 1.0]].forEach(([px, pz]) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.05, 6), pavCol);
      c.position.set(px, 1.15, pz); c.castShadow = true; pav2.add(c);
    });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xd9822b, flatShading: true, roughness: 0.75 });
    const roofA = new THREE.Mesh(new THREE.ConeGeometry(2.75, 1.0, 4), roofMat);
    roofA.rotation.y = Math.PI / 4; roofA.scale.set(1.18, 1, 0.78); roofA.position.y = 2.05; roofA.castShadow = true;
    const roofB = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.75, 4), roofMat);
    roofB.rotation.y = Math.PI / 4; roofB.scale.set(1.18, 1, 0.78); roofB.position.y = 2.75; roofB.castShadow = true;
    pav2.add(roofA, roofB);
    pav2.position.set(isleCenterX(104.8), 0, 104.8);
    south.add(pav2);
    // 洲头平台（半圆阶梯 + 红线勾边，对航拍图洲尖）
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.3, 0.22, 40),
      new THREE.MeshStandardMaterial({ color: 0xcac4b6, roughness: 0.92 }));
    plat.scale.z = 0.68; plat.position.set(isleCenterX(109.2), 0.47, 109.2); plat.receiveShadow = true; south.add(plat);
    [[3.6, 3.85, 0xb33a2e], [2.75, 2.9, 0xa39c8c], [1.9, 2.02, 0xa39c8c]].forEach(([ri, ro, col]) => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(ri, ro, 44),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.9, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.scale.y = 0.68;
      ring.position.set(isleCenterX(109.2), 0.60, 109.2); south.add(ring);
    });
    for (let i = 0; i < 7; i++) { // 平台放射铺装线
      const a = (i / 6 - 0.5) * Math.PI * 0.92;
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 4.4),
        new THREE.MeshStandardMaterial({ color: 0xb33a2e, roughness: 0.9 }));
      line.position.set(isleCenterX(109.2) + Math.sin(a) * 2.2, 0.60, 109.2 + Math.cos(a) * 1.5);
      line.rotation.y = a; south.add(line);
    }
    this.scene.add(south);

    // 雕塑占位剪影（GLB 加载前：缓坡山体 + 大头像，非方盒）
    const jzzGroup = new THREE.Group();
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xcabfa9, flatShading: true, roughness: 0.9 });
    const hill = new THREE.Mesh(new THREE.ConeGeometry(1, 1.8, 24), stoneMat);
    hill.scale.set(5.4, 1, 2.7); hill.position.y = 0.9; hill.castShadow = true;
    const headPh = new THREE.Mesh(new THREE.SphereGeometry(1.02, 18, 14), stoneMat);
    headPh.scale.set(1, 1.28, 1.05); headPh.position.set(0, 2.85, 0.15); headPh.castShadow = true;
    const hairPh = new THREE.Mesh(new THREE.SphereGeometry(1.25, 18, 14), stoneMat);
    hairPh.scale.set(1.55, 1.15, 1.25); hairPh.position.set(0, 3.05, -0.55); hairPh.castShadow = true;
    jzzGroup.add(hill, hairPh, headPh);
    jzzGroup.position.set(jzz.x, 0.2, jzz.z);
    jzzGroup.rotation.y = Math.PI / 4; // 坐北朝东南（GLB 加载前占位同向）
    this.scene.add(jzzGroup);
    this.districtMeshes.juzizhou = jzzGroup;
  }

  // 2. 橘子洲大桥（湘江一桥，1972年通车）：Blender 双曲拱模型 juzizhou-bridge.glb
  // 真实：主桥17孔（8x76m+9x50m）、桥宽20m、东西走向横跨橘子洲；
  // 游戏内沿五一大道轴线落位（中心 x=-43、z=-7.6 微斜、长46单位≈1150m、桥面顶 y=0.92 高架过洲），
  // GLB 加载前用同尺度占位桥，加载后替换。
  buildRoadsAndBridge() {
    const g = new THREE.Group();
    const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x9aa2ab, roughness: 0.85 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xebeae6, roughness: 0.6 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(46, 0.3, 0.92), bridgeMat); // 桥宽真实20m量级（旧3.8单位=95m）
    deck.position.set(0, -0.15, 0); deck.receiveShadow = true; deck.castShadow = true;
    g.add(deck);
    [-0.42, 0.42].forEach(z => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(46, 0.45, 0.08), railMat);
      rail.position.set(0, 0.3, z);
      g.add(rail);
    });
    for (let x = -21; x <= 21; x += 3.5) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.6, 0.78),
        new THREE.MeshStandardMaterial({ color: 0xd4d6d9 }));
      pier.position.set(x, -1.6, 0);
      g.add(pier);
    }
    g.position.set(-43, 0.92, -7.6); g.rotation.y = -0.048; // 对齐五一大道轴线（东端z≈-6.5、西端桥面z≈-8.7）
    this.scene.add(g);
    this.bridgePlaceholder = g;
    // 两端引桥斜坡：沥青路面纹理（车道虚线+边线）+ 两侧护栏，与桥面同宽衔接
    const rampC = document.createElement('canvas'); rampC.width = 512; rampC.height = 256;
    const rctx = rampC.getContext('2d');
    rctx.fillStyle = '#4a4f55'; rctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 2600; i++) { rctx.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.10)'; rctx.fillRect(Math.random() * 512, Math.random() * 256, 2, 2); }
    rctx.fillStyle = '#e8e6df'; rctx.fillRect(0, 10, 512, 6); rctx.fillRect(0, 240, 512, 6); // 边线
    rctx.fillStyle = '#f2c94c'; rctx.fillRect(0, 124, 512, 8); // 中央双黄线（合一）
    rctx.fillStyle = '#e8e6df';
    [64, 186].forEach(y => { for (let x = 8; x < 512; x += 64) rctx.fillRect(x, y, 34, 6); }); // 车道虚线
    const rampTex = new THREE.CanvasTexture(rampC); rampTex.colorSpace = THREE.SRGBColorSpace;
    rampTex.anisotropy = this._aniso(8);
    const rampTopMat = new THREE.MeshStandardMaterial({ map: rampTex, roughness: 0.92 });
    const rampSideMat = new THREE.MeshStandardMaterial({ color: 0x8b9299, roughness: 0.85 });
    [[-70, -8.9, 0.104], [-16, -6.3, -0.104]].forEach(([rx, rz, pitch]) => {
      const rampGroup = new THREE.Group();
      const rampMesh = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.28, 0.92),
        [rampSideMat, rampSideMat, rampTopMat, rampSideMat, rampSideMat, rampSideMat]);
      rampMesh.castShadow = true; rampMesh.receiveShadow = true;
      rampGroup.add(rampMesh);
      [-0.42, 0.42].forEach(z => { // 护栏与桥面同高同色，衔接不断档
        const rail = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.45, 0.08), railMat);
        rail.position.set(0, 0.36, z); rail.castShadow = true;
        rampGroup.add(rail);
        for (let x = -4; x <= 4; x += 1.6) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.5, 0.09), railMat);
          post.position.set(x, 0.2, z); rampGroup.add(post);
        }
      });
      rampGroup.position.set(rx, 0.52, rz);
      rampGroup.rotation.z = pitch; rampGroup.rotation.y = -0.048;
      this.scene.add(rampGroup);
    });
  }

  loadBridgeGlb() {
    const url = './assets/models/juzizhou-bridge.glb?v=20261216a';
    // 20261225a：去 HEAD 预检，失败走错误回调保留占位桥
    this.gltfLoader.load(url, (gltf) => {
        const model = gltf.scene;
        model.position.set(-43, 0.92, -7.6); model.rotation.y = -0.048; model.scale.z = 0.24; // GLB桥宽3.8单位→0.91单位≈23m含栏杆
        model.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true;
          const mats = Array.isArray(c.material) ? c.material : [c.material];
          mats.forEach(m => { if (m && 'envMapIntensity' in m) { m.envMapIntensity = 1.0; m.needsUpdate = true; } });
        } });
        this.scene.add(model);
        if (this.bridgePlaceholder) { this.scene.remove(this.bridgePlaceholder); this.bridgePlaceholder = null; }
        this.bridgeModel = model;
    }, undefined, () => {});
  }

  makePad(x, z, w, d) {
    // 建筑底座顶面 y = 0.20（高于商圈石板 0.16、低于所有道路 0.23+，绝不与道路共面闪烁）
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.16, d),
      new THREE.MeshStandardMaterial({ color: 0xe2e8e2, roughness: 0.85 })
    );
    pad.position.set(x, 0.12, z); pad.receiveShadow = true;
    this.scene.add(pad);
    return pad;
  }

  // 3. 按 1:1 真实长沙经纬度精雕核心地标（与 1,604 栋真实 OSM 建筑自然融合）
  buildChangshaLandmarks() {
    const fillerTexB = this.makeWindowTexture('#d8d6cf', '#94a0ab', 3, 5, '');

    // (1) 黄兴铜像广场（1:1 真实街区尺度：精致花岗岩圆台 + 暖红基座 + 纤细青铜像，绝不比旁边楼高）
    const pWuyi = gpsToWorld(REAL_GPS.wuyi.lat, REAL_GPS.wuyi.lng);
    const hxGroup = new THREE.Group();
    const plazaRing = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.14, 24), new THREE.MeshStandardMaterial({ color: 0xd8d5ce, roughness: 0.85 }));
    plazaRing.position.y = 0.18;
    const redBase = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.96, 0.3, 4), new THREE.MeshStandardMaterial({ color: 0xa6423a, flatShading: true, roughness: 0.68 }));
    redBase.rotation.y = Math.PI / 4; redBase.position.y = 0.38;
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.75, 0.65), new THREE.MeshStandardMaterial({ color: 0x343f4b, roughness: 0.45 }));
    ped.position.y = 0.88;
    const bronze = new THREE.MeshStandardMaterial({ color: 0xc2934e, metalness: 0.55, roughness: 0.32 });
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.52, 8), bronze); legL.position.set(-0.1, 1.5, 0);
    const legR = legL.clone(); legR.position.x = 0.1;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.58, 0.25), bronze); torso.position.y = 2.0;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), bronze); head.position.y = 2.44;
    hxGroup.add(plazaRing, redBase, ped, legL, legR, torso, head);
    hxGroup.position.set(pWuyi.x, 0, pWuyi.z);
    this.scene.add(hxGroup);
    this.districtMeshes.wuyi = hxGroup;

    // (2) IFS 国金中心（对齐 OSM 裙楼轮廓 x1.6..16.6/z2.3..9.7 包围盒中心 (9.1, 6.1)，ifs.glb 热替换）
    const ifsGroup = new THREE.Group();
    ifsGroup.position.set(9.1, 0, 6.1); // 2026-12-20 对齐 OSM 裙楼包围盒中心(9.1,6.0)，旧值偏西北约12米、裙楼西界压黄兴路
    this.scene.add(ifsGroup);
    this.districtMeshes.ifs = ifsGroup;

    // (3) 太平老街（保留街区内 100% 真实 OSM 老建筑，仅在街口立一座真实尺度的纤细朱红牌坊）
    const pTp = gpsToWorld(REAL_GPS.taiping.lat, REAL_GPS.taiping.lng);
    const tpGroup = new THREE.Group();
    const colMat = new THREE.MeshStandardMaterial({ color: 0x943c35, roughness: 0.65 });
    const slateRoofMat = new THREE.MeshStandardMaterial({ color: 0x566473, flatShading: true, roughness: 0.72 });
    [-0.75, -0.28, 0.28, 0.75].forEach(cx => { // 【样板】兜底牌坊同步收窄
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.55, 6), colMat); c.position.set(cx, 0.88, 0); tpGroup.add(c);
    });
    const archBeam = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.24, 0.28), colMat); archBeam.position.set(0, 1.66, 0);
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.16, 0.42), slateRoofMat); archTop.position.set(0, 1.86, 0);
    tpGroup.add(archBeam, archTop);
    const tpC = document.createElement('canvas'); tpC.width = 640; tpC.height = 192;
    const tpx = tpC.getContext('2d');
    tpx.fillStyle = '#232a33'; tpx.fillRect(0, 0, 640, 192);
    tpx.strokeStyle = '#c9a24d'; tpx.lineWidth = 8; tpx.strokeRect(12, 12, 616, 168);
    tpx.fillStyle = '#f2d488'; tpx.font = '900 118px KaiTi, "PingFang SC", serif';
    tpx.textAlign = 'center'; tpx.textBaseline = 'middle'; tpx.fillText('太 平 街', 320, 102);
    const tpTex = new THREE.CanvasTexture(tpC); tpTex.colorSpace = THREE.SRGBColorSpace;
    const tpSign = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.375),
      new THREE.MeshBasicMaterial({ map: tpTex, side: THREE.DoubleSide }));
    tpSign.position.set(0, 1.32, 0.16); tpGroup.add(tpSign);
    tpGroup.position.set(pTp.x, 0, pTp.z);
    this.scene.add(tpGroup);
    this.districtMeshes.taiping = tpGroup;

    // (4) 坡子街 · 火宫殿（保留真实 OSM 街区建筑，仅在街口立真实尺度牌楼）
    const pPz = gpsToWorld(REAL_GPS.pozi.lat, REAL_GPS.pozi.lng);
    const pzGroup = new THREE.Group();
    [-1.1, 1.1].forEach(px => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.6, 6), colMat); p.position.set(px, 0.9, 0); pzGroup.add(p); });
    const pzBeam = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.26, 0.28), colMat); pzBeam.position.set(0, 1.72, 0);
    const pzRoof = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 0.42), new THREE.MeshStandardMaterial({ color: 0xb86a52 })); pzRoof.position.set(0, 1.92, 0);
    pzGroup.add(pzBeam, pzRoof);
    // 火宫殿式牌楼细节：朱红匾额 + 两串红灯笼（程序化替代缺失GLB）
    const pzSignC = document.createElement('canvas'); pzSignC.width = 512; pzSignC.height = 128;
    const pzCtx = pzSignC.getContext('2d');
    pzCtx.fillStyle = '#5c1a12'; pzCtx.fillRect(0, 0, 512, 128);
    pzCtx.strokeStyle = '#e8b64c'; pzCtx.lineWidth = 6; pzCtx.strokeRect(10, 10, 492, 108);
    pzCtx.fillStyle = '#ffd98a'; pzCtx.font = '900 72px "PingFang SC", "Microsoft YaHei", sans-serif';
    pzCtx.textAlign = 'center'; pzCtx.textBaseline = 'middle'; pzCtx.fillText('坡 子 街', 256, 68);
    const pzSignTex = new THREE.CanvasTexture(pzSignC); pzSignTex.colorSpace = THREE.SRGBColorSpace;
    const pzSign = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.48),
      new THREE.MeshBasicMaterial({ map: pzSignTex, side: THREE.DoubleSide }));
    pzSign.position.set(0, 1.38, 0.16); pzGroup.add(pzSign);
    const lanternMat = new THREE.MeshBasicMaterial({ color: 0xe23b2e });
    [-0.85, 0.85].forEach(lx => [1.15, 0.82, 0.49].forEach(ly => {
      const lan = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), lanternMat);
      lan.scale.y = 0.85; lan.position.set(lx, ly, 0.22); pzGroup.add(lan);
    }));
    this.ledMats.push(lanternMat);
    pzGroup.position.set(pPz.x, 0, pPz.z);
    this.scene.add(pzGroup);
    this.districtMeshes.pozi = pzGroup;

    // (5) 解放西 & (6) 潮宗街（100% 直接展示真实 OSM 建筑群，不再用假盒子替换！）
    const pJfx = gpsToWorld(REAL_GPS.jiefangxi.lat, REAL_GPS.jiefangxi.lng);
    const jfxAnchor = new THREE.Group();
    // 解放西霓虹牌坊（程序化替代缺失GLB）：双柱+横梁+发光字，夜里呼吸
    const jfxPillarMat = new THREE.MeshStandardMaterial({ color: 0x2b2440, roughness: 0.5, metalness: 0.3 });
    [-1.5, 1.5].forEach(px => {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.6, 0.22), jfxPillarMat);
      pil.position.set(px, 1.3, 0); pil.castShadow = true; jfxAnchor.add(pil);
    });
    const jfxBeam = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.62, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x1d1830, roughness: 0.45 }));
    jfxBeam.position.set(0, 2.55, 0); jfxAnchor.add(jfxBeam);
    const jfxC = document.createElement('canvas'); jfxC.width = 768; jfxC.height = 160;
    const jfxCtx = jfxC.getContext('2d');
    jfxCtx.fillStyle = '#14102a'; jfxCtx.fillRect(0, 0, 768, 160);
    jfxCtx.strokeStyle = '#ff4fd8'; jfxCtx.lineWidth = 5; jfxCtx.strokeRect(8, 8, 752, 144);
    jfxCtx.fillStyle = '#7df9ff'; jfxCtx.font = '900 92px "PingFang SC", "Microsoft YaHei", sans-serif';
    jfxCtx.textAlign = 'center'; jfxCtx.textBaseline = 'middle';
    jfxCtx.shadowColor = '#ff4fd8'; jfxCtx.shadowBlur = 22;
    jfxCtx.fillText('解 放 西', 384, 86);
    const jfxTex = new THREE.CanvasTexture(jfxC); jfxTex.colorSpace = THREE.SRGBColorSpace;
    const jfxSignMat = new THREE.MeshBasicMaterial({ map: jfxTex, side: THREE.DoubleSide });
    const jfxSign = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 0.58), jfxSignMat);
    jfxSign.position.set(0, 2.55, 0.11); jfxAnchor.add(jfxSign);
    this.ledMats.push(jfxSignMat);
    jfxAnchor.position.set(pJfx.x, 0, pJfx.z);
    this.scene.add(jfxAnchor); this.districtMeshes.jiefangxi = jfxAnchor;

    const pCz = gpsToWorld(REAL_GPS.chaozong.lat, REAL_GPS.chaozong.lng);
    const czAnchor = new THREE.Group(); czAnchor.position.set(pCz.x, 0, pCz.z);
    this.scene.add(czAnchor); this.districtMeshes.chaozong = czAnchor;

    // (7) 杜甫江阁（1:1 真实尺度湘江畔纤巧暖金四层阁楼，高 4.6 单位，如江岸明珠）
    const pDf = gpsToWorld(REAL_GPS.xihu.lat, REAL_GPS.xihu.lng);
    const dfGroup = new THREE.Group();
    const dfWall = new THREE.MeshStandardMaterial({ color: 0xf2eadb, roughness: 0.78, emissive: 0xffa63d, emissiveIntensity: 0 });
    const dfGold = new THREE.MeshStandardMaterial({ color: 0xc99646, metalness: 0.35, roughness: 0.42 });
    const dfRoof = new THREE.MeshStandardMaterial({ color: 0x9c5e3a, flatShading: true, roughness: 0.62, emissive: 0xd97c26, emissiveIntensity: 0 });
    this.dufuGlowMats = [dfWall, dfRoof];
    const dfBase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.38, 2.8), new THREE.MeshStandardMaterial({ color: 0xd6d2c9 }));
    dfBase.position.y = 0.3; dfGroup.add(dfBase);
    [0, 1, 2, 3].forEach(lv => {
      const s = 2.1 - lv * 0.34;
      const body = new THREE.Mesh(new THREE.BoxGeometry(s, 0.62, s), dfWall); body.position.y = 0.78 + lv * 0.92;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(s + 0.3, 0.09, s + 0.3), dfGold); rail.position.y = 0.5 + lv * 0.92;
      const rf = new THREE.Mesh(new THREE.ConeGeometry(s * 0.98, 0.46, 4), dfRoof); rf.rotation.y = Math.PI / 4; rf.position.y = 1.24 + lv * 0.92;
      dfGroup.add(body, rail, rf);
    });
    // 【样板】兜底模型同步删虚构宝顶尖塔、南北拉长平面
    dfGroup.scale.z = 1.25;
    dfGroup.position.set(pDf.x, 0, pDf.z);
    this.scene.add(dfGroup);
    this.districtMeshes.xihu = dfGroup;
  }

  // 3.5 仅保留有真实天际线辨识度的 1:1 比例地标（海信广场/文和友直接由真实 OSM 建筑群承载！）
  buildTouristAttractions() {
    // 超级文和友（样板修正）：真实位置在海信广场裙楼内（OSM轮廓中心-25.8,18.1），
    // 不是独立建筑。旧版只有打卡点、海信是普通大盒子；现于东/南立面加复古市井层叠店招、
    // 阳台晾衣与霓虹大字，远看可辨识，夜里发光。贴图全程序化，不用原图。
    {
      const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
      const x = c.getContext('2d');
      x.fillStyle = '#6e5648'; x.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < 5200; i++) { x.fillStyle = `rgba(${40+Math.random()*70|0},${30+Math.random()*45|0},25,0.18)`; x.fillRect(Math.random()*1024, Math.random()*512, 3, 2); }
      // 老社区阳台格栅 + 晾衣
      for (let r = 0; r < 4; r++) for (let col = 0; col < 10; col++) {
        const bx = 24 + col * 98, by = 118 + r * 92;
        x.fillStyle = r % 2 ? '#4c443e' : '#584a40'; x.fillRect(bx, by, 82, 72);
        x.fillStyle = '#2e3436'; x.fillRect(bx + 8, by + 8, 30, 42); x.fillRect(bx + 46, by + 8, 28, 42);
        x.strokeStyle = 'rgba(220,210,190,0.55)'; x.lineWidth = 2; x.strokeRect(bx + 4, by + 52, 74, 16);
        if ((r * 10 + col) % 3 === 0) { x.fillStyle = ['#d8d2c4','#b85c4e','#7d94a6','#c9b458'][(r+col)%4]; x.fillRect(bx + 14, by + 54, 18, 22); x.fillRect(bx + 40, by + 54, 14, 17); }
      }
      // 层叠手绘老店招
      const signs = [['口味虾','#a52a22','#ffd98a'],['臭豆腐','#274156','#f3e5c0'],['糖油粑粑','#7a4a21','#ffe9b0'],['录像厅','#26324f','#9fd8e8'],['理发店','#315c4d','#f0ead2'],['照相馆','#5c3550','#f2d7e6'],['菜市场','#3d5a2a','#eef0c8'],['柠檬茶','#8a6d1f','#fff3c4']];
      signs.forEach(([t,bg,fg],i)=>{
        const sx = 28 + (i % 4) * 248, sy = i < 4 ? 66 : 452;
        x.fillStyle = bg; x.fillRect(sx, sy, 218, 44);
        x.strokeStyle = fg; x.lineWidth = 3; x.strokeRect(sx + 4, sy + 4, 210, 36);
        x.fillStyle = fg; x.font = '900 30px "PingFang SC","Microsoft YaHei",sans-serif';
        x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, sx + 109, sy + 24);
      });
      // 顶部霓虹大字
      x.fillStyle = '#1d1410'; x.fillRect(0, 0, 1024, 58);
      x.font = '900 44px "PingFang SC","Microsoft YaHei",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.shadowColor = '#ff5a3c'; x.shadowBlur = 18; x.fillStyle = '#ffd166';
      x.fillText('超 级 文 和 友 · 长 沙', 512, 32);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = this._aniso(8);
      const mat = new THREE.MeshBasicMaterial({ map: tex });
      this.ledMats.push(mat);
      const east = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 3.0), mat);
      east.rotation.y = Math.PI / 2; east.position.set(-20.82, 1.72, 17.7); this.scene.add(east);
      const south = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 3.0), mat);
      south.position.set(-25.0, 1.72, 22.46); this.scene.add(south);
      this.districtMeshes.spot_wenheyou = east;
    }
    // ① 长沙油脂厂 · 1936（真实尺度哑光纯白工业储油罐群 + 钢连廊 + 红砖厂房）
    const poil = gpsToWorld(REAL_GPS.spot_oilfactory.lat, REAL_GPS.spot_oilfactory.lng);
    const oil = new THREE.Group();
    const tankMat = new THREE.MeshStandardMaterial({ color: 0xcfc2b2, roughness: 0.82, metalness: 0.08 }); // 【样板】锈迹罐壁（GLB 路径用锈迹贴图）
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xa85a36, roughness: 0.8 });
    [[-1.1, -0.6, 0.82, 2.3], [0.4, -0.6, 0.68, 1.9], [-0.35, 0.8, 0.58, 1.5],
     [-1.6, 3.6, 0.72, 2.2], [0.3, 4.3, 0.88, 2.5], [2.0, 3.7, 0.66, 1.9], [-0.9, 6.6, 0.8, 2.3],
     [1.1, 6.9, 0.7, 2.0], [-2.0, 8.6, 0.68, 1.9], [0.2, 9.3, 0.82, 2.4]].forEach(([tx, tz, r, h]) => {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 18), tankMat);
      tank.position.set(tx, h / 2 + 0.12, tz);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.02, r + 0.02, 0.16, 18), bandMat);
      band.position.set(tx, h * 0.72, tz);
      oil.add(tank, band);
    });
    const catwalk = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.09, 0.28), new THREE.MeshStandardMaterial({ color: 0x5c6875, metalness: 0.4 }));
    catwalk.position.set(-0.35, 2.0, -0.6);
    const brick = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 2.2), new THREE.MeshStandardMaterial({ color: 0xb86a52, roughness: 0.82 }));
    brick.position.set(1.5, 0.82, 0.15);
    oil.add(catwalk, brick);
    oil.position.set(poil.x, 0, poil.z);
    this.scene.add(oil);
    this.districtMeshes.spot_oilfactory = oil;

    // ② 湘江风光带亲水观景木平台
    const pp = gpsToWorld(REAL_GPS.spot_pier.lat, REAL_GPS.spot_pier.lng);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 2.2), new THREE.MeshStandardMaterial({ color: 0xbaa080, roughness: 0.85 }));
    deck.position.set(shoreX(pp.z) + 1.1, 0.18, pp.z);
    this.scene.add(deck);
  }

  // 4. 东岸蔡锷路（真实 OSM 居民楼已自然覆盖，不再堆放绿顶塑料小房；仅在玩家买房后建起专属豪宅）
  buildResidentialHomes() {}

  setPlayerHouseVisible(houseLevel) {
    const pCaie = gpsToWorld(REAL_GPS.caie.lat, REAL_GPS.caie.lng);
    const lv = typeof houseLevel === 'boolean' ? (houseLevel ? 1 : 0) : (houseLevel || 0);
    if (lv >= 1 && !this.playerHouse) {
      const g = new THREE.Group();
      const b = new THREE.Mesh(new THREE.BoxGeometry(3.3, 2.6, 3.3), new THREE.MeshStandardMaterial({ map: this.makeWindowTexture('#fffbeb', '#60a5fa', 3, 2, '') }));
      b.position.y = 1.4; b.castShadow = true;
      const rf = new THREE.Mesh(new THREE.ConeGeometry(2.9, 1.6, 4), new THREE.MeshStandardMaterial({ color: 0xf59e0b, flatShading: true }));
      rf.rotation.y = Math.PI / 4; rf.position.y = 3.45; rf.castShadow = true;
      g.add(b, rf); g.position.set(pCaie.x, 0, pCaie.z + 20);
      this.scene.add(g); this.playerHouse = g;
    }
    if (lv >= 2 && !this.playerTower) {
      const t = new THREE.Group();
      const tower = new THREE.Mesh(new THREE.BoxGeometry(4.4, 12.2, 4.4), new THREE.MeshStandardMaterial({ map: this.makeWindowTexture('#0284c7', '#bae6fd', 4, 12, 'VIP'), roughness: 0.2, metalness: 0.35 }));
      tower.position.y = 6.2; tower.castShadow = true;
      const crown = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.85, 4.8), new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.5, roughness: 0.3 }));
      crown.position.y = 12.6;
      t.add(tower, crown); t.position.set(pCaie.x + 5.5, 0, pCaie.z + 20);
      this.scene.add(t); this.playerTower = t;
    }
  }

  makeBillboardTexture(tag, text, gold = false, hi = false) {
    // hi=true：IFS 巨幕/屏带专用高清版，深底亮字大字号，远距离也读得清
    const W = hi ? 1024 : 512, H = hi ? 512 : 256, k = hi ? 2 : 1;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, W, H);
    if (hi) {
      grad.addColorStop(0, gold ? '#171208' : '#0a1626');
      grad.addColorStop(0.55, gold ? '#2b1f0a' : '#10263f');
      grad.addColorStop(1, gold ? '#171208' : '#0a1626');
    } else {
      grad.addColorStop(0, gold ? '#3a3428' : '#2e4459');
      grad.addColorStop(1, gold ? '#54462c' : '#40607c');
    }
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = gold ? '#f5c451' : '#38bdf8'; ctx.lineWidth = (hi ? 7 : 4);
    ctx.strokeRect(10 * k, 10 * k, W - 20 * k, H - 20 * k);
    ctx.fillStyle = gold ? '#ffd970' : '#7dd3fc';
    ctx.font = `900 ${(hi ? 52 : 24)}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    if (hi) { ctx.shadowColor = gold ? '#f59e0b' : '#0ea5e9'; ctx.shadowBlur = 18; }
    ctx.fillText(tag, 28 * k, (hi ? 92 : 54) * (hi ? 1 : 1));
    ctx.shadowBlur = hi ? 22 : 0;
    ctx.fillStyle = '#ffffff';
    const per = hi ? 12 : 13;
    ctx.font = `900 ${(hi ? 72 : 32)}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    const lines = [text.slice(0, per), text.slice(per, per * 2), text.slice(per * 2, per * 3)].filter(Boolean);
    const y0 = hi ? (lines.length > 2 ? 205 : 245) : 126;
    lines.forEach((ln, i) => ctx.fillText(ln, 28 * k, y0 + i * (hi ? 96 : 52)));
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this._aniso(8);
    return tex;
  }

  // IFS 楼体巨型 LED 幕墙（bb_wuyi 首富巨幕）+ 黄兴步行街连续屏带（bb_ifs）
  buildLedScreens() {
    // IFS 双塔在裙楼东侧（世界 x≈9.2~15.1、高32），巨幕改贴裙楼南立面西段低位，
    // 旧版 14×8.2 巨幕悬在 y=16.5 塔前正前方，把双塔整段遮住只剩悬空黑牌
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.5, roughness: 0.4 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(9.8, 5.6, 0.22), frameMat);
    frame.position.set(6.85, 4.4, 9.58);
    this.scene.add(frame);
    // 支撑柱落到裙楼屋面/地面，巨幕不悬空
    [[2.85], [10.85]].forEach(([sx]) => {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.4, 0.28), frameMat);
      strut.position.set(sx, 2.2, 9.45); strut.castShadow = true; this.scene.add(strut);
    });
    const giantMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const giant = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 5.2), giantMat);
    giant.position.set(6.85, 4.4, 9.72);
    giant.userData.clickMeta = { type: 'billboard', id: 'bb_wuyi' };
    frame.userData.clickMeta = { type: 'billboard', id: 'bb_wuyi' };
    this.clickTargets.push(giant, frame);
    this.scene.add(giant);
    this.giantScreen = giant;
    this.ledMats.push(giantMat);

    // 步行街屏带：3 块街边 LED 立牌（2026-12-18 广告改版砍半，带立柱落地，不悬空不穿楼；旧版 10 块悬空斜插、后改 6 块仍抢戏）
    const bandFrame = new THREE.MeshStandardMaterial({ color: 0x2b333c, metalness: 0.5, roughness: 0.4 });
    [[-0.32, 16.2, Math.PI / 2], [0.62, 27.5, -Math.PI / 2], [-0.32, 37.0, Math.PI / 2]].forEach(([x, z, ry]) => {
      const grp = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.15, 8), bandFrame);
      pole.position.y = 0.58; pole.castShadow = true;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.12, 0.1), bandFrame);
      frame.position.y = 1.72; frame.castShadow = true;
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.98), mat);
      m.position.set(0, 1.72, 0.06);
      m.userData.clickMeta = { type: 'billboard', id: 'bb_ifs' };
      frame.userData.clickMeta = { type: 'billboard', id: 'bb_ifs' };
      this.clickTargets.push(m, frame);
      grp.add(pole, frame, m);
      grp.position.set(x, 0.1, z); grp.rotation.y = ry;
      this.scene.add(grp);
      this.registerPlacement({ label: '步行街屏带', clearance: 0.65, maxR: 3.5,
        getPos: () => grp.position, setPos: (nx, nz) => { grp.position.x = nx; grp.position.z = nz; } });
      this.ledBandScreens.push(m);
      this.ledMats.push(mat);
    });
  }

  buildGiantBillboards() {
    // 升级为纤薄现代城市 LED 媒体立柱（银灰阳极铝纤框 + 广场/江岸精准落位，绝不遮挡 IFS 与街道！）
    // 落位经 OSM 建筑轮廓核查（距最近建筑>1.6 单位）：旧版 bb_wuyi 在平和堂楼内、bb_jiefangxi 在海信广场楼内
    // 2026-12-18 广告改版：立柱牌 4→2，只留可包屏的两块；bb_wuyi 由 IFS 巨幕、bb_ifs 由步行街屏带承载，不再重复立牌
    const configs = [
      { id: 'bb_pozi', x: -27.0, z: -4.8, rot: 0.35, gold: false },
      { id: 'bb_jiefangxi', x: -31.0, z: 23.5, rot: 0.35, gold: false } // 20261219d 西移，不再挡文和友南立面
    ];
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.45, roughness: 0.35 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.55, roughness: 0.3 });
    configs.forEach(cfg => {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.25, 12), trimMat);
      base.position.y = 0.22;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.55, 10), metalMat);
      pole.position.y = 1.0;
      const back = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.5, 0.14), metalMat);
      back.position.y = 2.5; back.castShadow = true;
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.62, 1.34), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      screen.position.set(0, 2.5, 0.085); screen.userData.clickMeta = { type: 'billboard', id: cfg.id };
      g.add(base, pole, back, screen);
      g.traverse(o => { if (o.isMesh) { o.userData.clickMeta = { type: 'billboard', id: cfg.id }; this.clickTargets.push(o); } });
      g.position.set(cfg.x, 0.1, cfg.z); g.rotation.y = cfg.rot;
      this.scene.add(g); this.billboardMeshes[cfg.id] = { screen, gold: cfg.gold };
      this.registerPlacement({ label: `广告牌${cfg.id}`, clearance: 0.85, maxR: 4.0,
        getPos: () => g.position, setPos: (nx, nz) => { g.position.x = nx; g.position.z = nz; } });
    });
  }

  // 空飘气艇横幅广告：沿湘江—五一上空缓慢绕圈，拖当前包屏文案（无包屏显示默认文案），点击开包屏面板
  makeBannerTexture(text) {
    const W = 1536, H = 256;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff7e8'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 14; ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.fillStyle = '#c0392b'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    let size = 118;
    ctx.font = `900 ${size}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    while (ctx.measureText(text).width < W - 420 && size < 190) {
      size += 10; ctx.font = `900 ${size}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    }
    while (ctx.measureText(text).width > W - 140 && size > 44) {
      size -= 8; ctx.font = `900 ${size}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    }
    ctx.fillText(text, W / 2, H / 2 + 4);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this._aniso(8);
    return tex;
  }

  buildAirship() {
    const g = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 0.55, metalness: 0.05 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xc0392b, roughness: 0.6 });
    // 艇身：沿 +Z 为前进方向的椭球 + 红色腰线
    const hull = new THREE.Mesh(new THREE.SphereGeometry(1.35, 24, 18), hullMat);
    hull.scale.set(1, 1, 2.9); hull.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.SphereGeometry(1.37, 24, 18), redMat);
    stripe.scale.set(1, 0.42, 2.9);
    // 艇身侧字：透明底红字 + 弧面贴合艇身（圆柱面片段），不再是平面白底贴片
    const sideC = document.createElement('canvas'); sideC.width = 1024; sideC.height = 256;
    const sctx = sideC.getContext('2d');
    sctx.clearRect(0, 0, 1024, 256);
    sctx.fillStyle = '#c0392b'; sctx.font = '900 168px "PingFang SC", "Microsoft YaHei", sans-serif';
    sctx.textAlign = 'center'; sctx.textBaseline = 'middle';
    sctx.fillText('长 沙 人 生', 512, 134);
    const sideTex = new THREE.CanvasTexture(sideC); sideTex.colorSpace = THREE.SRGBColorSpace;
    sideTex.anisotropy = this._aniso(8);
    [-1, 1].forEach(s => {
      // 弧面：与艇身同椭球面片（略放大防z-fight），字贴合艇身弯曲
      const phiC = s > 0 ? Math.PI : 0; // +X / -X 两侧中心
      const arcGeo = new THREE.SphereGeometry(1.375, 28, 14, phiC - 0.85, 1.7, Math.PI / 2 - 0.34, 0.68);
      const tex = sideTex.clone();
      tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
      if (s > 0) tex.repeat.x = -1; // +X 侧球面片 u 向反向，翻正字序防镜像
      tex.needsUpdate = true;
      const m = new THREE.Mesh(arcGeo,
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
      m.scale.set(1, 1, 2.9);
      m.position.set(0, 0.42, 0);
      g.add(m);
    });
    // 尾翼（十字）+ 吊舱 + 夜航灯带
    const finV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.7, 1.1), redMat);
    finV.position.set(0, 0.55, -3.55);
    const finH = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 1.1), redMat);
    finH.position.set(0, 0, -3.55);
    const gondola = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.5, metalness: 0.3 }));
    gondola.position.set(0, -1.55, 0.4); gondola.castShadow = true;
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xffe9a8 });
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 2.24), lampMat);
    lamp.position.set(0, -1.32, 0.4);
    this.ledMats.push(lampMat);
    g.add(hull, stripe, finV, finH, gondola, lamp);
    // 横幅：拖在艇后，竖直沿航向，双面各一张不镜像；MeshBasic 夜里自发光感 + ledMats 呼吸调制
    const bannerTex = this.makeBannerTexture('长沙人生 · 免费畅玩');
    this._bannerText = '长沙人生 · 免费畅玩';
    [-1, 1].forEach(s => {
      const mat = new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.FrontSide });
      const b = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 1.55), mat);
      b.position.set(s * 0.03, -0.55, -10.2);
      b.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
      b.userData.clickMeta = { type: 'billboard', id: 'bb_jiefangxi' };
      g.add(b);
      this.airshipBannerMats.push(mat);
      this.ledMats.push(mat);
    });
    // 牵引绳：艇尾到横幅前端上下两根细线
    const ropeMat = new THREE.LineBasicMaterial({ color: 0x6b7280, transparent: true, opacity: 0.75 });
    [[0, 0.2, -3.9, 0, 0.22, -5.45], [0, -1.2, -3.4, 0, -1.32, -5.45]].forEach(([x1, y1, z1, x2, y2, z2]) => {
      const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x1, y1, z1), new THREE.Vector3(x2, y2, z2)]);
      g.add(new THREE.Line(geo, ropeMat));
    });
    g.traverse(o => { if (o.isMesh && !o.userData.clickMeta) o.userData.clickMeta = { type: 'billboard', id: 'bb_jiefangxi' }; });
    this.airship = g;
    this.scene.add(g);
    this._updateAirship(0, 0);
  }

  _updateAirship(dt, t) {
    if (!this.airship) return;
    this._airshipAngle += dt * 0.042; // 一圈约 150 秒，慢速巡航不晕
    const a = this._airshipAngle;
    const cx = -16, cz = 14, rx = 36, rz = 28;
    const x = cx + Math.cos(a) * rx, z = cz + Math.sin(a) * rz;
    const dx = -Math.sin(a) * rx, dz = Math.cos(a) * rz;
    this.airship.position.set(x, 26 + Math.sin(t * 0.35) * 0.7, z);
    this.airship.rotation.set(Math.sin(t * 0.3) * 0.02, Math.atan2(dx, dz), Math.sin(t * 0.23) * 0.03);
  }

  // ---- 巨型圣诞树（IFS国金楼下，2026-12-18定址；高38超双塔32，留言球走服务端）----
  buildChristmasTree() {
    const site = 'ifs';
    const S = { x: 15.5, z: 19.5, label: 'IFS 国金楼下' }; // IFS南边空地，不挡双塔与巨幕（2026-12-18用户定址）
    const H = 38.0; // 比 IFS 双塔(32)更高一截，星尖超塔顶（用户要求再大一点）
    const g = new THREE.Group();
    g.position.set(S.x, 0, S.z);
    let seed = 20261225;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

    // 底座平台 + 雪地圈 + 树干
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.45, 0.42, 36),
      new THREE.MeshStandardMaterial({ color: 0x8c2f2a, roughness: 0.7 }));
    base.position.y = 0.32; base.receiveShadow = true; g.add(base);
    const snowDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.95, 3.1, 0.14, 36),
      new THREE.MeshStandardMaterial({ color: 0xeef3f6, roughness: 0.95 }));
    snowDisc.position.y = 0.18; snowDisc.receiveShadow = true; g.add(snowDisc);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.55, 3.4, 12),
      new THREE.MeshStandardMaterial({ color: 0x5a3d28, roughness: 0.95 }));
    trunk.position.y = 2.0; trunk.castShadow = true; g.add(trunk);

    // 分层树冠：9 层锥体交叠，深绿渐变，层缘加一圈积雪环
    const tiers = 10, canopyBot = 3.0, canopyTop = 35.2;
    const tierAt = (t) => { // t:0 底 → 1 顶，返回该高度树冠半径
      return 5.3 * Math.pow(1 - t, 0.82) + 0.28;
    };
    this._christmasGlowMats = [];
    for (let i = 0; i < tiers; i++) {
      const t0 = i / tiers, t1 = (i + 1) / tiers;
      const y0 = canopyBot + (canopyTop - canopyBot) * t0;
      const y1 = canopyBot + (canopyTop - canopyBot) * t1;
      const r = tierAt(t0) * 1.06;
      const col = new THREE.Color().setHSL(0.36 + rnd() * 0.03, 0.55, 0.10 + t0 * 0.05);
      const mat = new THREE.MeshStandardMaterial({ color: col, flatShading: true, roughness: 0.92,
        emissive: 0x0d3d1e, emissiveIntensity: 0.35 });
      this._christmasGlowMats.push(mat);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, (y1 - y0) * 1.85, 26, 1), mat);
      cone.position.y = y0 + (y1 - y0) * 0.92;
      cone.rotation.y = rnd() * Math.PI;
      cone.castShadow = true; cone.receiveShadow = true;
      cone.userData.clickMeta = { type: 'christmas-tree', site };
      this.clickTargets.push(cone);
      g.add(cone);
      const snowRing = new THREE.Mesh(new THREE.TorusGeometry(r * 0.97, 0.055, 6, 36),
        new THREE.MeshStandardMaterial({ color: 0xdfe9ee, roughness: 0.95 }));
      snowRing.rotation.x = Math.PI / 2;
      snowRing.position.y = y0 + 0.12;
      g.add(snowRing);
    }

    // 树顶星星（星尖恰为 H=32.0，与 IFS 双塔齐平）
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 === 0 ? 1.45 : 0.62;
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
      if (i === 0) starShape.moveTo(px, py); else starShape.lineTo(px, py);
    }
    starShape.closePath();
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffd94d });
    const star = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape, { depth: 0.28, bevelEnabled: false }), starMat);
    star.position.set(0, H - 1.45, -0.14);
    star.userData.clickMeta = { type: 'christmas-tree', site };
    this.clickTargets.push(star);
    g.add(star);
    const star2 = star.clone(); star2.rotation.y = Math.PI / 2; g.add(star2);
    this._christmasStarMat = starMat;

    // 缠绕彩灯：螺旋灯串（InstancedMesh 一次绘制，夜里自发光感）
    const bulbCols = [0xffd970, 0xff5a4e, 0x4ec9ff, 0xff8fd0, 0x7dff9a, 0xffb84d];
    const lightCount = this.isMobile ? 384 : 640;
    const lightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const lights = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, this.isMobile ? 6 : 8, this.isMobile ? 4 : 6), lightMat, lightCount);
    const m4 = new THREE.Matrix4(), col = new THREE.Color();
    for (let i = 0; i < lightCount; i++) {
      const t = i / lightCount;
      const y = canopyBot + 0.5 + (canopyTop - canopyBot - 0.4) * t;
      const a = t * Math.PI * 2 * 9 + 0.6;
      const r = tierAt(t) * 1.02 + 0.10;
      m4.makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r);
      lights.setMatrixAt(i, m4);
      lights.setColorAt(i, col.setHex(bulbCols[i % bulbCols.length]));
    }
    lights.instanceMatrix.needsUpdate = true;
    if (lights.instanceColor) lights.instanceColor.needsUpdate = true;
    g.add(lights);
    this._christmasLightMat = lightMat;

    // 装饰圣诞球：120 颗合批实例化，贴树冠表面随机分布
    const ballCols = [0xe23b2e, 0xf2b83b, 0x2e7fe2, 0xff7fb8, 0x9b5de5, 0xf4f1e6];
    const ballCount = this.isMobile ? 110 : 170;
    const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, this.isMobile ? 10 : 14, this.isMobile ? 7 : 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff }), ballCount);
    for (let i = 0; i < ballCount; i++) {
      const t = Math.pow(rnd(), 0.8);
      const y = canopyBot + 1.0 + (canopyTop - canopyBot - 1.6) * t;
      const a = rnd() * Math.PI * 2;
      const r = tierAt(t) * 1.03 + 0.16;
      const s = 0.8 + rnd() * 0.55;
      m4.makeScale(s, s, s).setPosition(Math.cos(a) * r, y, Math.sin(a) * r);
      balls.setMatrixAt(i, m4);
      balls.setColorAt(i, col.setHex(ballCols[i % ballCols.length]));
    }
    balls.instanceMatrix.needsUpdate = true;
    if (balls.instanceColor) balls.instanceColor.needsUpdate = true;
    g.add(balls);

    // 留言球：服务端留言动态实例化（容量320），点球看留言；位置由slot确定性分布
    // 球体明显大于装饰球(0.23→0.60)并带呼吸光晕，挂上去一眼看得到；名字标签走HTML浮层
    this._christmasBallCols = ballCols;
    this._christmasTierAt = tierAt;
    this._christmasCanopy = { bot: canopyBot, top: canopyTop };
    const msgBalls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.60, this.isMobile ? 12 : 20, this.isMobile ? 9 : 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff }), 320);
    msgBalls.count = 0;
    msgBalls.userData.clickMeta = { type: 'christmas-ball', site };
    this.clickTargets.push(msgBalls);
    g.add(msgBalls);
    this._christmasMsgBalls = msgBalls;
    // 光晕层：同位置放大透明球，叠加发光呼吸（不参与点击拾取，不挡广告牌/树）
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.30,
      blending: THREE.AdditiveBlending, depthWrite: false });
    const halos = new THREE.InstancedMesh(new THREE.SphereGeometry(0.92, this.isMobile ? 10 : 16, this.isMobile ? 7 : 12), haloMat, 320);
    halos.count = 0;
    halos.renderOrder = 4;
    g.add(halos);
    this._christmasHalos = halos;
    this._christmasHaloMat = haloMat;
    this._christmasBallsData = [];
    this._christmasBallPos = [];      // 每颗球的树内局部坐标 {x,y,z,s}
    this._christmasBallAnim = new Map(); // id -> 挂球升起动画开始时刻(ms)
    this._christmasKnownIds = null;   // 首批下发不播动画，之后新增才升起闪烁
    this._christmasLabels = [];       // 名字标签DOM池
    this._christmasLabelSel = [];     // 当前显示的标签 {el, idx}
    this._christmasLabelAt = 0;
    if (this._pendingChristmasBalls) this.updateChristmasBalls(this._pendingChristmasBalls);

    // 底座礼物盒：18 个合批实例化 + 围栏立柱合批 + 两圈围栏环
    const giftCount = 24;
    const gifts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.5, 0.62),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), giftCount);
    const giftCols = [0xc0392b, 0x2471a3, 0x1e8449, 0xb7950b, 0x7d3c98, 0xd35400];
    const q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), v4 = new THREE.Vector3(), s4 = new THREE.Vector3();
    for (let i = 0; i < giftCount; i++) {
      const a = (i / giftCount) * Math.PI * 2 + rnd() * 0.3;
      const r = 2.35 + rnd() * 0.5;
      const s = 0.8 + rnd() * 0.9;
      e4.set(0, rnd() * Math.PI, 0); q4.setFromEuler(e4);
      v4.set(Math.cos(a) * r, 0.25 + 0.25 * s, Math.sin(a) * r); s4.set(s, s, s);
      m4.compose(v4, q4, s4);
      gifts.setMatrixAt(i, m4);
      gifts.setColorAt(i, col.setHex(giftCols[i % giftCols.length]));
    }
    gifts.instanceMatrix.needsUpdate = true;
    if (gifts.instanceColor) gifts.instanceColor.needsUpdate = true;
    gifts.castShadow = true;
    g.add(gifts);
    const postCount = 30;
    const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.85, 6),
      new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.6, roughness: 0.35 }), postCount);
    for (let i = 0; i < postCount; i++) {
      const a = (i / postCount) * Math.PI * 2;
      m4.makeTranslation(Math.cos(a) * 3.85, 0.55, Math.sin(a) * 3.85);
      posts.setMatrixAt(i, m4);
    }
    posts.instanceMatrix.needsUpdate = true;
    g.add(posts);
    [0.92, 0.45].forEach(y => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.035, 6, 64),
        new THREE.MeshStandardMaterial({ color: 0xb03a2e, roughness: 0.6 }));
      ring.rotation.x = Math.PI / 2; ring.position.y = y; g.add(ring);
    });

    // 树身暖光：夜里照亮周边地面/楼面（单点光源）
    const glow = new THREE.PointLight(0xffc98a, 0, 55, 1.6);
    glow.position.set(0, 17, 0);
    g.add(glow);
    this._christmasGlow = glow;

    this.scene.add(g);
    this._christmasTree = { site, label: S.label, x: S.x, z: S.z, height: H, group: g };
    // 定址IFS裙楼前广场，不参加落位自动移位审计（树冠悬挑属巨型树形态）

  }

  // ---- 长雅中学（地图最北边，2026-12-18新增）----
  // 外形参考真实校园照片：红褐砖教学楼/弧形连廊/校门砖柱黑底金字竖牌/弧形雨棚+红灯笼。
  // 只借形，贴图程序化重绘，不用摄影原图。
  buildChangyaSchool() {
    const g = new THREE.Group();
    g.position.set(8, 0, -59);
    const click = (m) => { m.userData.clickMeta = { type: 'changya' }; this.clickTargets.push(m); return m; };
    const brickTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const x = c.getContext('2d');
      x.fillStyle = '#8a4a38'; x.fillRect(0, 0, 256, 256);
      let seed = 2013; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (let row = 0; row < 16; row++) for (let col = 0; col < 8; col++) {
        const off = row % 2 ? 16 : 0;
        x.fillStyle = `rgb(${128 + rnd() * 36 | 0},${66 + rnd() * 18 | 0},${48 + rnd() * 14 | 0})`;
        x.fillRect(col * 32 + off - 16 + 1, row * 16 + 1, 30, 14);
      }
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 2);
      t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.9 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xe8e0d0, roughness: 0.85 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.7 });
    const box = (w, h, d, mat, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
      g.add(m); return m;
    };
    const pad = box(20, 0.22, 14, new THREE.MeshStandardMaterial({ color: 0xb9b3a4, roughness: 0.95 }), 0, 0.11, 0);
    pad.castShadow = false; click(pad);
    box(20, 0.26, 1.1, new THREE.MeshStandardMaterial({ color: 0x5d8a4c, roughness: 0.95 }), 0, 0.13, -6.4).castShadow = false;
    const m4 = new THREE.Matrix4();
    const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.85, 0.09), darkMat, 90);
    let pi = 0;
    for (let x = -9.8; x <= 9.8 && pi < 88; x += 0.85) {
      if (Math.abs(x) > 2.0) { m4.makeTranslation(x, 0.55, 6.9); posts.setMatrixAt(pi++, m4); }
      m4.makeTranslation(x, 0.55, -6.9); posts.setMatrixAt(pi++, m4);
    }
    posts.count = pi; g.add(posts);
    box(7.6, 0.07, 0.07, darkMat, -5.9, 0.92, 6.9); box(7.6, 0.07, 0.07, darkMat, 5.9, 0.92, 6.9);
    box(19.8, 0.07, 0.07, darkMat, 0, 0.92, -6.9);
    // 主教学楼5层红褐砖 + 弧形连廊
    click(box(13.5, 4.4, 3.0, brickMat, -1.5, 2.42, -4.6));
    box(13.9, 0.28, 3.4, trimMat, -1.5, 4.76, -4.6);
    box(13.9, 0.5, 3.4, new THREE.MeshStandardMaterial({ color: 0x6e3b2c, roughness: 0.9 }), -1.5, 0.47, -4.6);
    const curve = new THREE.Mesh(
      new THREE.CylinderGeometry(2.35, 2.35, 4.4, 20, 1, true, Math.PI * 0.08, Math.PI * 0.84),
      new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.9, side: THREE.DoubleSide }));
    curve.scale.set(1.55, 1, 0.62); curve.position.set(-1.5, 2.42, -3.05);
    curve.castShadow = true; g.add(click(curve));
    for (let f = 0; f < 4; f++) {
      const rail = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.045, 6, 28, Math.PI * 0.84), trimMat);
      rail.scale.set(1.55, 0.62, 1); rail.rotation.x = Math.PI / 2; rail.rotation.z = Math.PI * 0.08;
      rail.position.set(-1.5, 1.35 + f * 1.02, -3.05); g.add(rail);
    }
    click(box(3.0, 3.6, 6.5, brickMat, -8.2, 2.02, -1.6));
    box(3.4, 0.24, 6.9, trimMat, -8.2, 3.94, -1.6);
    click(box(3.4, 4.0, 5.2, brickMat, 7.9, 2.22, -3.4));
    box(3.8, 0.24, 5.6, trimMat, 7.9, 4.34, -3.4);
    click(box(3.6, 1.9, 3.0, new THREE.MeshStandardMaterial({ color: 0xd8cfc0, roughness: 0.85 }), 7.9, 1.17, 0.6));
    const gymRoof = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 5.7, 18, 1, false, 0, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x7a4a3a, roughness: 0.8, side: THREE.DoubleSide }));
    gymRoof.rotation.z = Math.PI / 2; gymRoof.rotation.y = Math.PI / 2;
    gymRoof.scale.set(0.68, 1, 0.45); gymRoof.position.set(7.9, 2.12, 0.6);
    gymRoof.castShadow = true; g.add(gymRoof);
    const wins = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.44, 0.5),
      new THREE.MeshBasicMaterial({ color: 0x9fc0d4 }), 130);
    let wi = 0;
    for (let f = 0; f < 5; f++) for (let i = 0; i < 14 && wi < 130; i++) {
      m4.makeTranslation(-7.6 + i * 0.94, 0.95 + f * 0.86, -3.08); wins.setMatrixAt(wi++, m4);
    }
    for (let f = 0; f < 4; f++) for (let i = 0; i < 6 && wi < 128; i++) {
      m4.makeRotationY(Math.PI / 2).setPosition(-6.68, 0.95 + f * 0.86, -4.2 + i * 1.02); wins.setMatrixAt(wi++, m4);
      m4.makeRotationY(-Math.PI / 2).setPosition(6.18, 0.95 + f * 0.86, -5.4 + i * 0.82); wins.setMatrixAt(wi++, m4);
    }
    wins.count = wi; g.add(wins);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.86),
      new THREE.MeshBasicMaterial({ map: this.makeFlatText('长 雅 中 学', 512, 96, '#5c2e20', '#ffd98a', 62) }));
    sign.position.set(-1.5, 4.25, -1.28); g.add(sign);
    // 操场跑道
    const trackTex = (() => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 320;
      const x = c.getContext('2d');
      x.fillStyle = '#b5503c'; x.fillRect(0, 0, 512, 320);
      x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 3;
      for (let i = 0; i < 4; i++) { x.beginPath(); x.roundRect(18 + i * 22, 18 + i * 22, 476 - i * 44, 284 - i * 44, 90); x.stroke(); }
      x.fillStyle = '#4e9a4e'; x.beginPath(); x.roundRect(106, 106, 300, 108, 40); x.fill();
      x.strokeStyle = '#fff'; x.strokeRect(126, 122, 260, 76);
      x.beginPath(); x.moveTo(256, 122); x.lineTo(256, 198); x.stroke();
      x.beginPath(); x.arc(256, 160, 26, 0, 7); x.stroke();
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    const track = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 5.2),
      new THREE.MeshStandardMaterial({ map: trackTex, roughness: 0.95 }));
    track.rotation.x = -Math.PI / 2; track.position.set(1.4, 0.24, 3.7);
    track.receiveShadow = true; g.add(click(track));
    const court = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.2),
      new THREE.MeshStandardMaterial({ color: 0x3a6ea8, roughness: 0.9 }));
    court.rotation.x = -Math.PI / 2; court.position.set(-6.8, 0.24, 4.6);
    court.receiveShadow = true; g.add(click(court));
    // 国旗台
    box(1.7, 0.32, 1.1, trimMat, -4.3, 0.38, 4.9);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 3.6, 8),
      new THREE.MeshStandardMaterial({ color: 0xc0c6cc, metalness: 0.7, roughness: 0.3 }));
    pole.position.set(-4.3, 2.3, 4.9); g.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.7),
      new THREE.MeshBasicMaterial({ color: 0xd92323, side: THREE.DoubleSide }));
    flag.position.set(-3.75, 3.72, 4.9); g.add(flag);
    this._changyaFlag = flag;
    // 校门：砖柱+黑底金字竖牌+弧形雨棚+红灯笼+伸缩门
    box(0.85, 2.5, 0.85, brickMat, -1.9, 1.47, 6.9);
    box(0.85, 2.5, 0.85, brickMat, 1.9, 1.47, 6.9);
    const vTex = (() => {
      const c = document.createElement('canvas'); c.width = 128; c.height = 512;
      const x = c.getContext('2d');
      x.fillStyle = '#14161a'; x.fillRect(0, 0, 128, 512);
      x.strokeStyle = '#c9a24d'; x.lineWidth = 5; x.strokeRect(7, 7, 114, 498);
      x.fillStyle = '#e8c877'; x.font = '900 76px "PingFang SC","Microsoft YaHei",sans-serif';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      '长雅中学'.split('').forEach((ch, i) => x.fillText(ch, 64, 78 + i * 118));
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    const vSign = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 2.3), new THREE.MeshBasicMaterial({ map: vTex }));
    vSign.position.set(1.9, 1.5, 7.34); g.add(click(vSign));
    const slatMat = new THREE.MeshStandardMaterial({ color: 0x9a6a48, roughness: 0.8 });
    for (let i = 0; i < 5; i++) { // 弧形格栅雨棚：5片斜板拼弧
      const a = (i - 2) * 0.30;
      const slat = box(4.7, 0.07, 0.42, slatMat, 0, 2.86 - Math.abs(i - 2) * 0.13, 6.9 + Math.sin(a) * 1.15);
      slat.rotation.x = -a;
    }
    const lanternMat = new THREE.MeshBasicMaterial({ color: 0xe23b2e });
    [-1.5, 1.5].forEach(lx => {
      const lan = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), lanternMat);
      lan.scale.y = 0.85; lan.position.set(lx, 2.28, 7.25); g.add(lan);
    });
    this.ledMats.push(lanternMat);
    const gateBars = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 1.15, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x3a3f46, metalness: 0.5, roughness: 0.4 }), 26);
    for (let i = 0; i < 26; i++) { m4.makeTranslation(-1.45 + i * 0.116, 0.8, 6.9); gateBars.setMatrixAt(i, m4); }
    g.add(gateBars);
    box(3.1, 0.08, 0.08, darkMat, 0, 1.4, 6.9);
    // 绿化合批
    const treePos = [[-9, 5.8], [-5.5, 6.2], [5.5, 6.2], [9, 5.8], [-9.2, -5.8], [9.2, -6], [-4.5, 0.5], [3.8, -0.6], [-9.2, 1.5], [9.3, 4.8]];
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.1, 0.8, 6),
      new THREE.MeshStandardMaterial({ color: 0x5a4230, roughness: 0.95 }), treePos.length);
    const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.62, this.isMobile ? 0 : 1),
      new THREE.MeshStandardMaterial({ color: 0x3e7a3c, flatShading: true, roughness: 0.92 }), treePos.length);
    treePos.forEach(([tx, tz], i) => {
      m4.makeTranslation(tx, 0.62, tz); trunks.setMatrixAt(i, m4);
      m4.makeScale(1, 1.15, 1).setPosition(tx, 1.45, tz); crowns.setMatrixAt(i, m4);
    });
    crowns.castShadow = true;
    g.add(trunks, crowns);
    g.traverse(o => { // 小构件不投阴影，省阴影通道drawCall
      if (o.isMesh && o.geometry) {
        o.geometry.computeBoundingSphere();
        if ((o.geometry.boundingSphere?.radius || 0) < 0.95) o.castShadow = false;
      }
    });
    this.scene.add(g);
    this.districtMeshes.changya = g;
    this._changyaSchool = { x: 8, z: -59, group: g };
    [[-1.5, -4.6, 13.5, 4.8, 3.0], [-8.2, -1.6, 3.0, 3.9, 6.5], [7.9, -3.4, 3.4, 4.4, 5.2]].forEach(([lx, lz, w, h, d]) => {
      this._pinOccluders.push({ minX: 8 + lx - w / 2, maxX: 8 + lx + w / 2, minY: 0, maxY: h, minZ: -59 + lz - d / 2, maxZ: -59 + lz + d / 2 });
    });
  }

  updateChristmasBalls(list) {
    this._pendingChristmasBalls = Array.isArray(list) ? list : [];
    const mesh = this._christmasMsgBalls;
    if (!mesh) return;
    const balls = this._pendingChristmasBalls.slice(0, 320);
    this._christmasBallsData = balls;
    const col = new THREE.Color();
    const { bot, top } = this._christmasCanopy;
    // 新增球（非首批下发）播升起+闪烁，让挂球的人当场看到自己的球
    const now = performance.now();
    if (this._christmasKnownIds) {
      balls.forEach(b => {
        if (b.id && !this._christmasKnownIds.has(b.id)) this._christmasBallAnim.set(b.id, now);
      });
    }
    this._christmasKnownIds = new Set(balls.map(b => b.id).filter(Boolean));
    this._christmasBallPos = balls.map((b, i) => {
      const slot = Number.isInteger(b.slot) ? b.slot : i;
      const t = 0.04 + ((slot * 0.6180339887) % 1) * 0.82;
      const y = bot + 1.2 + (top - bot - 2.0) * t;
      const a = slot * 2.39996 + 0.9;
      const r = this._christmasTierAt(t) * 1.04 + 0.42;
      return { x: Math.cos(a) * r, y, z: Math.sin(a) * r, s: b.seed ? 1.08 : 1.0, a };
    });
    balls.forEach((b, i) => {
      const slot = Number.isInteger(b.slot) ? b.slot : i;
      const hex = this._christmasBallCols[(b.color ?? slot) % this._christmasBallCols.length];
      mesh.setColorAt(i, col.setHex(hex).multiplyScalar(1.25)); // 提亮，夜里醒目
      if (this._christmasHalos) this._christmasHalos.setColorAt(i, col.setHex(hex));
    });
    mesh.count = balls.length;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    if (this._christmasHalos) {
      this._christmasHalos.count = balls.length;
      if (this._christmasHalos.instanceColor) this._christmasHalos.instanceColor.needsUpdate = true;
    }
    this._layoutChristmasBalls(now);
    this._christmasLabelAt = 0; // 标签立即重选
  }

  // 按当前位置/动画进度写留言球与光晕矩阵；动画中返回true供animate续帧
  _layoutChristmasBalls(now) {
    const mesh = this._christmasMsgBalls;
    if (!mesh || !this._christmasBallPos) return false;
    const m4 = this._xmM4 || (this._xmM4 = new THREE.Matrix4());
    let animating = false;
    this._christmasBallPos.forEach((p, i) => {
      const b = this._christmasBallsData[i];
      let y = p.y, s = p.s, haloS = p.s;
      const born = b && this._christmasBallAnim.get(b.id);
      if (born) {
        const k = (now - born) / 1800;
        if (k >= 1) this._christmasBallAnim.delete(b.id);
        else {
          animating = true;
          const ease = 1 - Math.pow(1 - k, 3);
          y = 1.6 + (p.y - 1.6) * ease;                       // 从树下升起到挂位
          s = p.s * (0.6 + 0.55 * ease + 0.18 * Math.sin(k * Math.PI * 3) * (1 - k)); // 放大回弹闪烁
          haloS = p.s * (1 + 1.1 * (1 - k));
        }
      }
      p.curY = y; p.curS = s;
      m4.makeScale(s, s, s).setPosition(p.x, y, p.z);
      mesh.setMatrixAt(i, m4);
      if (this._christmasHalos) {
        m4.makeScale(haloS, haloS, haloS).setPosition(p.x, y, p.z);
        this._christmasHalos.setMatrixAt(i, m4);
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (this._christmasHalos) this._christmasHalos.instanceMatrix.needsUpdate = true;
    return animating;
  }

  // 20261225a：遮挡包围盒空间网格（16 单位一格），只查相机→锚点线段 AABB 覆盖格内的候选，
  // 与全量遍历结果一致（相交盒必与线段共享一格），893 盒全查一轮约 0.9ms 的尖峰可降一个量级
  _occCandidates(list, cacheKey, x0, z0, x1, z1) {
    if (!list || !list.length) return list || [];
    let cache = this[cacheKey];
    if (!cache || cache.len !== list.length) {
      const cell = 16, grid = new Map();
      for (const b of list) {
        const ix0 = Math.floor(b.minX / cell), ix1 = Math.floor(b.maxX / cell);
        const iz0 = Math.floor(b.minZ / cell), iz1 = Math.floor(b.maxZ / cell);
        for (let ix = ix0; ix <= ix1; ix++) for (let iz = iz0; iz <= iz1; iz++) {
          const k = ix * 4096 + iz;
          let arr = grid.get(k); if (!arr) grid.set(k, arr = []);
          arr.push(b);
        }
      }
      cache = this[cacheKey] = { len: list.length, grid, cell, stamp: 0, out: [] };
    }
    const { grid, cell, out } = cache;
    out.length = 0;
    const stamp = ++cache.stamp;
    const ix0 = Math.floor(Math.min(x0, x1) / cell), ix1 = Math.floor(Math.max(x0, x1) / cell);
    const iz0 = Math.floor(Math.min(z0, z1) / cell), iz1 = Math.floor(Math.max(z0, z1) / cell);
    for (let ix = ix0; ix <= ix1; ix++) for (let iz = iz0; iz <= iz1; iz++) {
      const arr = grid.get(ix * 4096 + iz);
      if (!arr) continue;
      for (const b of arr) if (b._occStamp !== stamp) { b._occStamp = stamp; out.push(b); }
    }
    return out;
  }

  // 通用锚点遮挡：楼体包围盒+圣诞树冠；锚点所在楼体本身不算遮挡
  _anchorOccluded(x, y, z) {
    const cam = this.camera.position;
    const vx = x - cam.x, vy = y - cam.y, vz = z - cam.z;
    const dist = Math.hypot(vx, vy, vz) || 1;
    for (const b of this._occCandidates(this._pinOccluders, '_pinOccGrid', cam.x, cam.z, x, z)) {
      if (x > b.minX - 0.3 && x < b.maxX + 0.3 && y > b.minY - 0.3 && y < b.maxY + 0.3 && z > b.minZ - 0.3 && z < b.maxZ + 0.3) continue;
      if (b.maxX < Math.min(cam.x, x) || b.minX > Math.max(cam.x, x) ||
          b.maxZ < Math.min(cam.z, z) || b.minZ > Math.max(cam.z, z) || b.maxY < Math.min(cam.y, y)) continue;
      let t0 = 0, t1 = 1, hit = true;
      const axes = this._occAxes || (this._occAxes = [[0,0,0,0],[0,0,0,0],[0,0,0,0]]);
      axes[0][0]=cam.x; axes[0][1]=vx; axes[0][2]=b.minX; axes[0][3]=b.maxX;
      axes[1][0]=cam.y; axes[1][1]=vy; axes[1][2]=b.minY; axes[1][3]=b.maxY;
      axes[2][0]=cam.z; axes[2][1]=vz; axes[2][2]=b.minZ; axes[2][3]=b.maxZ;
      for (let ai = 0; ai < 3; ai++) {
        const o = axes[ai][0], d = axes[ai][1], mn = axes[ai][2], mx = axes[ai][3];
        if (Math.abs(d) < 1e-9) { if (o < mn || o > mx) { hit = false; break; } continue; }
        let ta = (mn - o) / d, tb = (mx - o) / d;
        if (ta > tb) { const tmp = ta; ta = tb; tb = tmp; }
        t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
        if (t0 > t1) { hit = false; break; }
      }
      if (hit && t0 * dist < dist - 1.2 && t1 > 0) return true;
    }
    const tree = this._christmasTree;
    if (tree && this._christmasCanopy) {
      const { bot, top } = this._christmasCanopy;
      for (let k = 1; k < 12; k++) {
        const t = k / 12;
        if (t * dist > dist - 1.2) break;
        const px = cam.x + vx * t, py = cam.y + vy * t, pz = cam.z + vz * t;
        if (py < bot || py > top) continue;
        const canopyR = this._christmasTierAt((py - bot) / (top - bot)) * 1.02 - 0.12;
        if (Math.hypot(px - tree.x, pz - tree.z) < canopyR) return true;
      }
    }
    return false;
  }

  // 留言球是否真被镜头看见：朝向 + 树冠锥体采样 + 楼体包围盒射线。
  // 球在树后/楼后返回false，标签随之隐藏，绝不漂到树冠或楼面上冒充位置。
  _christmasBallVisible(p) {
    const tree = this._christmasTree, cam = this.camera.position;
    const bx = tree.x + p.x, by = (p.curY ?? p.y), bz = tree.z + p.z;
    const dx = cam.x - tree.x, dz = cam.z - tree.z;
    const dl = Math.hypot(dx, dz) || 1;
    const facing = (Math.cos(p.a) * dx + Math.sin(p.a) * dz) / dl;
    if (facing < 0.28) return { visible: false, facing }; // 侧面球中心藏在树冠轮廓后，标签会贴边漂移，不显示
    const vx = bx - cam.x, vy = by - cam.y, vz = bz - cam.z;
    const dist = Math.hypot(vx, vy, vz) || 1;
    const { bot, top } = this._christmasCanopy;
    for (let k = 1; k < 14; k++) {
      const t = k / 14;
      if (t * dist > dist - 0.85) break;
      const px = cam.x + vx * t, py = cam.y + vy * t, pz = cam.z + vz * t;
      if (py < bot || py > top) continue;
      const canopyR = this._christmasTierAt((py - bot) / (top - bot)) * 1.02 - 0.12;
      if (Math.hypot(px - tree.x, pz - tree.z) < canopyR) return { visible: false, facing };
    }
    for (const b of this._occCandidates(this._christmasOccluders, '_xmasOccGrid', cam.x, cam.z, bx, bz)) {
      if (b.maxX < Math.min(cam.x, bx) || b.minX > Math.max(cam.x, bx) ||
          b.maxZ < Math.min(cam.z, bz) || b.minZ > Math.max(cam.z, bz)) continue;
      let t0 = 0, t1 = 1, hit = true;
      const axes = [[cam.x, vx, b.minX, b.maxX], [cam.y, vy, b.minY, b.maxY], [cam.z, vz, b.minZ, b.maxZ]];
      for (const [o, d, mn, mx] of axes) {
        if (Math.abs(d) < 1e-9) { if (o < mn || o > mx) { hit = false; break; } continue; }
        let ta = (mn - o) / d, tb = (mx - o) / d;
        if (ta > tb) { const tmp = ta; ta = tb; tb = tmp; }
        t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
        if (t0 > t1) { hit = false; break; }
      }
      if (hit && t0 * dist < dist - 0.85 && t1 > 0) return { visible: false, facing };
    }
    return { visible: true, facing };
  }

  // 名字标签锚点：投影球心，标签中心与球心同屏x，底尖落在球顶上方数像素。
  // 不用世界y+0.85投影——透视下竖线会斜，标签会横向漂离球体落到楼面上。
  _christmasLabelAnchor(p, w, h) {
    const tree = this._christmasTree;
    const v = this._xmV1 || (this._xmV1 = new THREE.Vector3());
    const bx = tree.x + p.x, by = (p.curY ?? p.y), bz = tree.z + p.z;
    v.set(bx, by, bz).project(this.camera);
    if (v.z > 1 || v.z < -1) return null;
    const sx = (v.x * 0.5 + 0.5) * w, cy = (-v.y * 0.5 + 0.5) * h;
    const e = this.camera.matrixWorld.elements;
    const rWorld = 0.60 * (p.curS ?? p.s ?? 1);
    v.set(bx + e[0] * rWorld, by + e[1] * rWorld, bz + e[2] * rWorld).project(this.camera);
    const rPx = Math.abs((v.x * 0.5 + 0.5) * w - sx);
    return { sx, sy: cy - rPx - 7, cy, rPx };
  }

  // 名字标签：只显示真看得见的球，贪心防重叠，远处全隐藏
  _updateChristmasLabels(w, h, now) {
    const wrap = document.getElementById('pins-overlay');
    const tree = this._christmasTree;
    if (!wrap || !tree || !this._christmasBallsData?.length) {
      if (this._christmasLabelSel?.length) this._christmasLabelSel.forEach(s => { s.el.style.visibility = 'hidden'; });
      return;
    }
    const place = (sel) => {
      const p = this._christmasBallPos[sel.idx];
      if (!p || this.zoomScale > 1.45 || !this._christmasBallVisible(p).visible) {
        sel.el.style.visibility = 'hidden'; return;
      }
      const a = this._christmasLabelAnchor(p, w, h);
      const halfW = sel.halfW || 40;
      const on = a && a.sx - halfW >= 2 && a.sx + halfW <= w - 2 && a.sy >= 26 && a.sy <= h - 8;
      sel.el.style.visibility = on ? 'visible' : 'hidden';
      if (on) sel.el.style.transform = `translate3d(${a.sx.toFixed(1)}px,${a.sy.toFixed(1)}px,0) translate(-50%,-100%)`;
    };
    if (now - this._christmasLabelAt < 120 && this._christmasLabelSel.length) {
      this._christmasLabelSel.forEach(place);
      return;
    }
    this._christmasLabelAt = now;
    const maxShow = this.zoomScale > 1.45 ? 0 : this.zoomScale > 1.15 ? 8 : (w < 520 ? 16 : 24);
    const cands = [];
    if (maxShow > 0) {
      this._christmasBallsData.forEach((b, i) => {
        const p = this._christmasBallPos[i];
        if (!p) return;
        const vis = this._christmasBallVisible(p);
        if (!vis.visible) return;
        const a = this._christmasLabelAnchor(p, w, h);
        if (!a) return;
        const name = String(b.name || '长沙市民').slice(0, 8);
        const halfW = Math.min(66, 20 + name.length * 5.5);
        if (a.sx - halfW < 2 || a.sx + halfW > w - 2 || a.sy < 26 || a.sy > h - 8) return;
        const fresh = this._christmasBallAnim.has(b.id) ? 2 : 0;
        cands.push({ idx: i, sx: a.sx, sy: a.sy, halfW, prio: fresh * 1e13 + (b.at || i) + vis.facing * 1e6 });
      });
      cands.sort((a, b2) => b2.prio - a.prio);
    }
    const picked = [], rects = [];
    for (const c of cands) {
      if (picked.length >= maxShow) break;
      const rect = { x0: c.sx - c.halfW, x1: c.sx + c.halfW, y0: c.sy - 24, y1: c.sy };
      if (rects.some(r => rect.x0 < r.x1 && rect.x1 > r.x0 && rect.y0 < r.y1 && rect.y1 > r.y0)) continue;
      rects.push(rect); picked.push(c);
    }
    while (this._christmasLabels.length < picked.length) {
      const el = document.createElement('button');
      el.className = 'christmas-name-tag';
      el.onclick = (e) => {
        e.stopPropagation();
        if (this.wasDragging) return;
        const idx = Number(el.dataset.idx);
        if (Number.isInteger(idx) && this.callbacks.onObjectClick) {
          this.callbacks.onObjectClick({ type: 'christmas-ball', site: 'ifs', instanceId: idx });
        }
      };
      wrap.appendChild(el);
      this._christmasLabels.push(el);
    }
    this._christmasLabelSel = picked.map((c, k) => {
      const el = this._christmasLabels[k];
      if (!el.isConnected) wrap.appendChild(el);
      const b = this._christmasBallsData[c.idx];
      const name = String(b.name || '长沙市民').slice(0, 8);
      const label = `🎄 ${name}`;
      if (el.textContent !== label) el.textContent = label;
      el.dataset.idx = String(c.idx);
      el.classList.toggle('fresh', this._christmasBallAnim.has(b.id));
      return { el, idx: c.idx, halfW: c.halfW };
    });
    this._christmasLabels.forEach((el, k) => { if (k >= picked.length) el.style.visibility = 'hidden'; });
    this._christmasLabelSel.forEach(place);
  }

  updateBillboards(billboards) {
    this._bbCache = this._bbCache || {};
    billboards.forEach(bb => {
      const sig = `${bb.tag}|${bb.text}|${bb.gold ? 1 : 0}`;
      if (this._bbCache[bb.id] === sig) return; // 内容未变不重绘纹理
      this._bbCache[bb.id] = sig;
      const entry = this.billboardMeshes[bb.id];
      if (entry) {
        if (entry.screen.material.map) entry.screen.material.map.dispose();
        entry.screen.material.map = this.makeBillboardTexture(bb.tag, bb.text, bb.gold);
        entry.screen.material.needsUpdate = true;
      }
      // IFS 巨幕同步 bb_wuyi（高清纹理）
      if (bb.id === 'bb_wuyi' && this.giantScreen) {
        if (this.giantScreen.material.map) this.giantScreen.material.map.dispose();
        this.giantScreen.material.map = this.makeBillboardTexture(bb.tag, bb.text, bb.gold, true);
        this.giantScreen.material.needsUpdate = true;
      }
      // 步行街屏带同步 bb_ifs（共用一张高清纹理）
      if (bb.id === 'bb_ifs' && this.ledBandScreens.length) {
        const old = this.ledBandScreens[0].material.map;
        const tex = this.makeBillboardTexture(bb.tag, bb.text, bb.gold, true);
        this.ledBandScreens.forEach(m => { m.material.map = tex; m.material.needsUpdate = true; });
        if (old && old !== tex) old.dispose();
      }
    });
    // 气艇横幅同步当前包屏文案（玩家/首富包屏优先；文案已在服务端过敏感词拦截，此处只显示）
    if (this.airshipBannerMats.length) {
      const paid = billboards.find(b => /🔥|👑 首富包屏/.test(b.tag || ''));
      const text = paid ? paid.text : '长沙人生 · 免费畅玩';
      if (text !== this._bannerText) {
        this._bannerText = text;
        const old = this.airshipBannerMats[0].map;
        const tex = this.makeBannerTexture(text);
        this.airshipBannerMats.forEach(m => { m.map = tex; m.needsUpdate = true; });
        if (old && old !== tex) old.dispose();
      }
    }
  }

  // 表情动作头顶气泡：getPos 返回 {x,z}（自己或远端玩家位置），2.6 秒上浮消散
  showEmoteBubble(getPos, text) {
    const wrap = document.getElementById('pins-overlay');
    if (!wrap || typeof getPos !== 'function') return;
    const el = document.createElement('div');
    el.className = 'emote-bubble';
    el.textContent = text;
    wrap.appendChild(el);
    this.emoteBubbles.push({ el, getPos, born: performance.now() });
    if (this.emoteBubbles.length > 12) {
      const old = this.emoteBubbles.shift();
      old.el.remove();
    }
  }

  // 限时全城事件：湘江灯光秀（animate 内调制霓虹/倒影/巨幕亮度，结束自动恢复时段光影）
  triggerLightShow(seconds = 14) {
    this._lightShowUntil = performance.now() + seconds * 1000;
  }

  buildSeaPlots() {
    const gridMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, side: THREE.DoubleSide });
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 2; c++) {
        const id = `sea_${r}_${c}`;
        const plot = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), gridMat.clone());
        plot.rotation.x = -Math.PI / 2;
        plot.position.set(-48.5 + c * 3.9, -0.28, -22 + r * 4.0);
        plot.userData.clickMeta = { type: 'seaplot', id };
        this.scene.add(plot);
        this.seaPlotMeshes.push({ id, mesh: plot });
      }
    }
  }

  updateSeaPlots(ownedPlots = {}) {
    this.seaPlotMeshes.forEach(({ id, mesh }) => {
      const data = ownedPlots[id];
      if (data) { mesh.material.color.setHex(0xffffff); mesh.material.opacity = 0.96; mesh.material.map = this.makeFlatText(data.owner, 256, 256, '#fef08a', '#0f172a', 42); }
      else { mesh.material.map = null; mesh.material.color.setHex(0xffffff); mesh.material.opacity = 0.34; }
      mesh.material.needsUpdate = true;
    });
  }

  spawnTree(x, z, leafHex = 0x3d6032) {
    const g = new THREE.Group();
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.15, 1.0, 6), new THREE.MeshStandardMaterial({ color: 0x6e5a48, roughness: 0.9 }));
    t.position.y = 0.5; t.castShadow = true;
    g.add(t);
    const base = new THREE.Color(leafHex);
    [[0, 1.62, 0, 0.88], [0.48, 1.32, 0.2, 0.6], [-0.44, 1.38, -0.18, 0.55]].forEach(([ox, oy, oz, r], i) => {
      const col = base.clone().offsetHSL(0.01 * (i - 1), 0, 0.03 * (1 - i));
      const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(r, this.isMobile ? 0 : 1),
        new THREE.MeshStandardMaterial({ color: col, flatShading: true, roughness: 0.9 }));
      blob.position.set(ox, oy, oz);
      blob.castShadow = true;
      g.add(blob);
    });
    g.position.set(x, 0.1, z);
    this.scene.add(g);
    this.registerPlacement({ label: '景观树', clearance: 0.30,
      getPos: () => g.position, setPos: (nx, nz) => { g.position.x = nx; g.position.z = nz; } });
  }

  // 实例化行道树：公园内 + 湘江风光带 + 黄兴广场周边，数百棵一次绘制，树冠随风轻摆
  buildInstancedTrees(parks) {
    if (this._treesBuilt) return;
    this._treesBuilt = true;
    let treeSeed = 3301;
    const randomTree = () => (treeSeed = treeSeed * 16807 % 2147483647) / 2147483647;
    const spots = [];
    const occupied = new Set();
    const tryAdd = (x, z, y = 0.1) => {
      const key = Math.round(x / 1.15) + ':' + Math.round(z / 1.15);
      if (occupied.has(key)) return false;
      occupied.add(key);
      spots.push([x, z, y]);
      return true;
    };
    const inPoly = (x, z, pts) => {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, zi] = pts[i], [xj, zj] = pts[j];
        if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
      }
      return inside;
    };
    for (const pts of parks) {
      if (!pts || pts.length < 3) continue;
      let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9;
      pts.forEach(([x, z]) => { mnx = Math.min(mnx, x); mxx = Math.max(mxx, x); mnz = Math.min(mnz, z); mxz = Math.max(mxz, z); });
      const area = (mxx - mnx) * (mxz - mnz);
      const tries = Math.min(260, Math.floor(area * 5));
      for (let i = 0; i < tries && spots.length < 240; i++) {
        const x = mnx + randomTree() * (mxx - mnx), z = mnz + randomTree() * (mxz - mnz);
        if (inPoly(x, z, pts)) tryAdd(x, z);
      }
    }
    for (let z = -44; z <= 72; z += 2.45 + randomTree() * 1.32) { // 湘江风光带行道树（沿弯曲岸线）
      if (z > -3 && z < 3) continue; // 避开橘子洲大桥
      tryAdd(shoreX(z) + 1.0 + (randomTree() - 0.5) * 0.7, z + (randomTree() - 0.5) * 1.2);
    }
    // 橘子洲林荫：贴中心线两侧成排 + 内侧树丛（雕塑以北加密，南段避开草坪广场中轴）
    for (let z = -20; z <= 84; z += 2.6) {
      const cx = isleCenterX(z);
      tryAdd(cx - 4.3 + (randomTree() - 0.5) * 0.8, z, 0.42);
      tryAdd(cx + 4.3 + (randomTree() - 0.5) * 0.8, z + 1.3, 0.42);
      if (z % 5.2 < 2.6) tryAdd(cx + (randomTree() > 0.5 ? -2.4 : 2.4), z + 0.7, 0.42);
    }
    for (let z = 88; z <= 100; z += 3.0) { tryAdd(isleCenterX(z) - 3.3, z, 0.42); tryAdd(isleCenterX(z) + 3.3, z + 1.2, 0.42); }
    // 河西岳麓山远景绿地：密植树丛盖住裸露路网线框（只做远景，不建城区）
    for (let i = 0; i < 420; i++) {
      const x = -118 + randomTree() * 48, z = -62 + randomTree() * 150;
      if (z > -13 && z < -2 && x > -82) continue; // 避开桥西引道
      tryAdd(x, z, 0.1);
    }
    const hx = gpsToWorld(REAL_GPS.wuyi.lat, REAL_GPS.wuyi.lng);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 + 0.4;
      tryAdd(hx.x + Math.cos(a) * 2.5, hx.z + Math.sin(a) * 2.5);
    }
    if (!spots.length) return;

    const N = spots.length;
    const trunkMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.061, 0.122, 1.05, this.isMobile ? 5 : 6),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 }), N);
    const canopyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
    canopyMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      this._treeShader = shader;
      shader.vertexShader = 'uniform float uTime;' + String.fromCharCode(10) + shader.vertexShader.replace(
        '#include <begin_vertex>',
        ['#include <begin_vertex>' + String.fromCharCode(10),
         'vec4 iPos = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);',
         'float swayPh = iPos.x * 0.35 + iPos.z * 0.27;',
         'float swayAmt = smoothstep(-0.4, 0.9, position.y) * 0.05;',
         'transformed.x += sin(uTime * 1.35 + swayPh) * swayAmt;',
         'transformed.z += cos(uTime * 1.05 + swayPh * 1.3) * swayAmt * 0.7;'].join(String.fromCharCode(10)));
    };
    canopyMat.customProgramCacheKey = () => 'tree-sway';
    const crown = new THREE.IcosahedronGeometry(0.85, this.isMobile ? 0 : 1); // 手机树冠面数砍至1/4
    const pos = crown.attributes.position, shades = [];
    for (let j = 0; j < pos.count; j++) {
      const x = pos.getX(j), y = pos.getY(j), z = pos.getZ(j);
      const k = 1 + 0.12 * Math.sin(17*x + 24*y - 11*z);
      pos.setXYZ(j, x*k, y*k, z*k);
      const light = 0.84 + 0.37*y;
      shades.push(light*(1 + y*0.12), light, light*0.94);
    }
    crown.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
    const blobsPerTree = this.isMobile ? 3 : 5; // 手机每棵3球（原5球），树冠总面数约-85%
    const canopyMesh = new THREE.InstancedMesh(crown, canopyMat, N * blobsPerTree);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const blobOffsets = [[0, 1.66, 0, 1], [0.52, 1.34, 0.22, 0.7], [-0.48, 1.4, -0.2, 0.64], [0.18, 1.18, -0.42, 0.55], [-0.22, 1.22, 0.44, 0.52]]; // 五球不规则树冠，告别棒棒糖
    spots.forEach(([x, z, gy], i) => {
      const s = 0.55 + randomTree() * 0.42;
      dummy.position.set(x, gy + 0.52 * s, z);
      dummy.scale.setScalar(s);
      dummy.rotation.set(0, randomTree() * Math.PI * 2, 0);
      dummy.updateMatrix();
      trunkMesh.setMatrixAt(i, dummy.matrix);
      trunkMesh.setColorAt(i, col.setHex(0x776452).multiplyScalar(0.64 + randomTree()*0.43));
      const hue = 0.217 + randomTree()*0.102, value = 0.084 + randomTree()*0.057;
      blobOffsets.slice(0, blobsPerTree).forEach(([ox, oy, oz, bs0], b) => {
        const bs = this.isMobile ? bs0 * 1.18 : bs0;
        dummy.position.set(x + ox * s, gy + oy * s, z + oz * s);
        dummy.scale.set(s * bs, s * bs * 0.84, s * bs);
        dummy.rotation.set(randomTree() * 0.6, randomTree() * Math.PI * 2, randomTree() * 0.6);
        dummy.updateMatrix();
        const idx = i * blobsPerTree + b;
        canopyMesh.setMatrixAt(idx, dummy.matrix);
        col.setHSL(hue + randomTree()*0.016, 0.42 + randomTree()*0.12, value * (b ? 0.85 : 1.14));
        canopyMesh.setColorAt(idx, col);
      });
    });
    trunkMesh.castShadow = !this.isMobile;
    canopyMesh.castShadow = !this.isMobile; // 手机：树冠投影肉眼难辨，却占阴影通道大半三角面
    canopyMesh.receiveShadow = true;
    this.scene.add(trunkMesh, canopyMesh);
  }



  // 临街店招带：按 OSM 建筑真实临街边生成店面玻璃层 + 招牌带（合批实例化，贴墙不悬空）
  // 招牌用泛称（湘味小馆/米粉铺等），不用真实品牌名，避商标边界
  buildStreetStorefronts(osm) {
    if (this._storefrontsBuilt || !osm?.buildings) return;
    this._storefrontsBuilt = true;
    const words = ['湘味小馆', '老街茶馆', '米粉铺', '晨光便利', '湘绣衣舍', '咖啡小馆', '麓山书局', '江畔花房'];
    const palette = [['#7a1f1f', '#ffe9c4'], ['#1f4d3a', '#ffe9c4'], ['#8a5a12', '#fff3d6'], ['#5b2a6e', '#ffe9f4'],
                     ['#14425e', '#dff2ff'], ['#3a2a1a', '#ffe9c4'], ['#7a3a12', '#ffe9c4'], ['#20504a', '#e2fff4']];
    // 街道轴线：黄兴路/太平街为南北向，五一大道/坡子街为东西向
    const streets = [
      { axis: 'v', at: 0.15, from: -4, to: 42, dist: 1.7 },   // 黄兴路步行街（街心实测x≈0.15，旧轴1.2偏东约26m）
      { axis: 'h', at: -6.5, from: -24, to: 28, dist: 3.6 },  // 五一大道
      { axis: 'v', at: -18.0, from: -2, to: 16, dist: 2.6 },  // 太平街（街心实测 x=-18.0，旧轴 -16.2 偏东45米）
      { axis: 'h', at: 24.3, from: -20, to: -7, dist: 2.6 }   // 坡子街（街心实测 z=24.3，旧轴 27.0 偏南67米）
    ];
    const signs = words.map(() => []); // per texture: [x,y,z,ry,len]
    const awnings = [];
    const seen = new Set();
    let placed = 0, rejected = 0;
    for (const b of osm.buildings) {
      const pts = b.p;
      if (!pts || pts.length < 3) continue;
      let cx = 0, cz = 0;
      for (const [px, pz] of pts) { cx += px; cz += pz; }
      cx /= pts.length; cz /= pts.length;
      if (cx >= 1.4 && cx <= 16.8 && cz >= 2.0 && cz <= 9.8) continue; // IFS 地标占地
      if (cx < shoreX(cz) + 0.2) continue;
      let signedArea = 0;
      for (let i = 0; i < pts.length; i++) {
        const [x1, z1] = pts[i], [x2, z2] = pts[(i + 1) % pts.length];
        signedArea += (x1 * z2 - x2 * z1);
      }
      const flip = signedArea > 0;
      for (let i = 0; i < pts.length; i++) {
        const pA = pts[i], pB = pts[(i + 1) % pts.length];
        const [ax, az] = flip ? pB : pA;
        const [bx, bz] = flip ? pA : pB;
        const dx = bx - ax, dz = bz - az;
        const len = Math.hypot(dx, dz);
        if (len < 0.7 || len > 5.0) continue;
        const nx = -dz / len, nz = dx / len; // 外法线（与墙面一致，店招朝街）
        const mx = (ax + bx) / 2, mz = (az + bz) / 2;
        // 判定是否临街边：边方向与街道平行、法线朝向街道、距轴线在阈值内
        let onStreet = false;
        for (const st of streets) {
          if (st.axis === 'v') {
            if (Math.abs(dz) < Math.abs(dx) * 1.4) continue;
            if (mz < st.from || mz > st.to || Math.abs(mx - st.at) > st.dist) continue;
            if ((st.at - mx) * nx <= 0) continue;
          } else {
            if (Math.abs(dx) < Math.abs(dz) * 1.4) continue;
            if (mx < st.from || mx > st.to || Math.abs(mz - st.at) > st.dist) continue;
            if ((st.at - mz) * nz <= 0) continue;
          }
          onStreet = true; break;
        }
        if (!onStreet) continue;
        // 长边切段，每段一块店招
        const chunks = Math.max(1, Math.round(len / (Math.abs(mx) < 5 ? 1.32 : 1.53)));
        for (let k = 0; k < chunks; k++) {
          const t = (k + 0.5) / chunks;
          const px = ax + dx * t + nx * 0.07, pz = az + dz * t + nz * 0.07;
          const key = Math.round(px * 2) + ':' + Math.round(pz * 2);
          if (seen.has(key)) continue;
          seen.add(key);
          // 落位校验：招牌中心外侧不得进任何建筑轮廓
          if (!this.placementClear(px + nx * 0.10, pz + nz * 0.10, 0.02)) { rejected++; continue; }
          const segLen = Math.min(1.75, len / chunks - 0.08);
          const ry = Math.atan2(nx, nz);
          const hash = Math.abs(Math.sin(px * 91.7 + pz * 57.3) * 43758.5) % 1;
          signs[Math.floor(hash * words.length) % words.length].push([px, 1.24, pz, ry, segLen]);
          awnings.push([px + nx * 0.13, 0.98, pz + nz * 0.13, ry, segLen, hash]);
          placed++;
          if (placed >= 260) break;
        }
        if (placed >= 260) break;
      }
      if (placed >= 260) break;
    }
    const dummy = new THREE.Object3D();
    r3Shops(this, words, palette, signs);
    if (awnings.length) { // 店面雨棚带：俯视也能读到临街店面层
      const awnMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.06, 0.36),
        new THREE.MeshBasicMaterial({ color: 0xffffff }), awnings.length);
      const awnCol = new THREE.Color();
      awnings.forEach(([x, y, z, ry, len, hash], idx) => {
        dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.set(len, 1, 1);
        dummy.updateMatrix(); awnMesh.setMatrixAt(idx, dummy.matrix);
        awnCol.setHSL(0.02 + hash * 0.09, 0.55, 0.30 + hash * 0.10);
        awnMesh.setColorAt(idx, awnCol);
      });
      this.scene.add(r3Fixed(awnMesh));
    }
    this._storefrontStats = { placed, rejected };
    console.info('[storefronts]', JSON.stringify(this._storefrontStats));
  }

  // 五一广场核心街区样板细节层：店招灯带/路灯/斑马线/行道树池（合批实例化，不动路网坐标）
  buildCoreDistrictDetail() {
    const g = new THREE.Group();
    const dummy = new THREE.Object3D();
    // 店招改由 buildStreetStorefronts 按真实临街边生成（旧版固定坐标发光条易悬空/穿楼，已移除）
    // 路灯：细杆+暖光头，沿两条主街
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x3a4046, roughness: 0.6, metalness: 0.5 });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xffe6b8 });
    const lamps = [];
    for (let z = -24; z <= 28; z += 4.4) { const south = z > 10; lamps.push([south ? -0.18 : -1.35, z]); lamps.push([south ? 0.48 : 0.95, z + 2.2]); } // 步行街段灯贴街缘，北段贴车行道边
    for (let x = -22; x <= 26; x += 4.8) { lamps.push([x, -9.3]); lamps.push([x + 2.4, -3.7]); }
    const poleMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.05, 1.7, 6), poleMat, lamps.length);
    const headMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 10, 8), lampMat, lamps.length);
    const collars = new THREE.InstancedMesh(new THREE.CylinderGeometry(.091,.105,.31,8),poleMat,lamps.length);
    const caps = new THREE.InstancedMesh(new THREE.CylinderGeometry(.055,.147,.084,8),poleMat,lamps.length);
    g.add(r3Fixed(collars),r3Fixed(caps));
    lamps.forEach(([x, z], i) => {
      const applyLamp = (lx, lz) => {
        dummy.rotation.set(0,0,0); dummy.scale.setScalar(1);
        dummy.position.set(lx, 0.95, lz); dummy.updateMatrix(); poleMesh.setMatrixAt(i, dummy.matrix);
        dummy.position.set(lx, 1.82, lz); dummy.updateMatrix(); headMesh.setMatrixAt(i, dummy.matrix);
        poleMesh.instanceMatrix.needsUpdate = true; headMesh.instanceMatrix.needsUpdate = true;
        dummy.position.y=.265; dummy.updateMatrix(); collars.setMatrixAt(i,dummy.matrix);
        dummy.position.y=1.924; dummy.updateMatrix(); caps.setMatrixAt(i,dummy.matrix);
        collars.instanceMatrix.needsUpdate=caps.instanceMatrix.needsUpdate=true;
        collars.boundingSphere=caps.boundingSphere=null;
      };
      applyLamp(x, z);
      const pos = { x, z };
      this.registerPlacement({ label: `路灯#${i}`, clearance: 0.18,
        getPos: () => pos, setPos: (nx, nz) => { pos.x = nx; pos.z = nz; applyLamp(nx, nz); } });
    });
    poleMesh.castShadow = true;
    g.add(r3Fixed(poleMesh), r3Fixed(headMesh));
    // 五一广场路口斑马线
    const zebraMat = new THREE.MeshBasicMaterial({ map:r3Wear(this), color: 0xe8e8e2, transparent: true, opacity: 0.75, depthWrite: false });
    const zebra = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.55, 2.6), zebraMat, 24);
    let zi = 0;
    for (let i = 0; i < 6; i++) for (const [x, z, ry] of [[-2.8 + i * 1.1, -1.2, 0], [-2.8 + i * 1.1, -11.8, 0], [-4.6, -9.4 + i * 1.1, Math.PI/2], [6.2, -9.4 + i * 1.1, Math.PI/2]]) {
      dummy.position.set(x, 0.16, z); dummy.rotation.set(-Math.PI/2, 0, ry); dummy.scale.setScalar(1); dummy.updateMatrix();
      zebra.setMatrixAt(zi++, dummy.matrix);
    }
    zebra.renderOrder = 2;
    g.add(r3Fixed(zebra));
    this.scene.add(g);
  }


  // 街道细节层（样板）：公交站/共享单车电动车停放/路边摊/行道树池/垃圾桶/补斑马线
  // 全部合批实例化（盒/圆柱/圆锥/圆环/树冠/招牌面各一次绘制），不投实时阴影；泛称无真实品牌。
  // OSM 建筑就位后生成，逐件用 placementClear 校验不进建筑；沿街轴线坐标与店招层一致，不动路网。
  buildStreetDetail() {
    if (this._streetDetailBuilt) return;
    this._streetDetailBuilt = true;
    let seed = 20261218;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const boxes = [], cyls = [], cones = [], rings = [], blobs = [], bins = [];
    const busSigns = [], stallSigns = [[], [], [], []], zebras = [];
    const occupied = []; // [x,z,r] 已占位，避免道具互相叠
    const stats = { busStopPos: [], busStops: 0, bikes: 0, ebikes: 0, stalls: 0, trees: 0, bins: 0, zebraStripes: 0, rejected: 0 };
    const rot = (ry, ox, oz) => [ox * Math.cos(ry) + oz * Math.sin(ry), -ox * Math.sin(ry) + oz * Math.cos(ry)];
    // 局部坐标加件：ox 沿街方向、oz 朝街面方向（ry=0 时朝 +Z）
    const box = (cx, cz, ry, ox, oy, oz, sx, sy, sz, color, rz = 0) => {
      const [wx, wz] = rot(ry, ox, oz);
      boxes.push({ x: cx + wx, y: oy, z: cz + wz, ry, rz, sx, sy, sz, color });
    };
    const cyl = (cx, cz, ry, ox, oy, oz, r, h, color, rz = 0, rx = 0) => {
      const [wx, wz] = rot(ry, ox, oz);
      cyls.push({ x: cx + wx, y: oy, z: cz + wz, ry, rz, rx, r, h, color });
    };
    // 落位：不进建筑（中心+两端校验）、不与已占位重叠；沿街方向试移位，实在不行放弃
    const claim = (x, z, ry, halfLen, clearance, occupyR) => {
      for (const shift of [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1]) {
        const [sx, sz] = rot(ry, shift, 0);
        const px = x + sx, pz = z + sz;
        const [ex, ez] = rot(ry, halfLen, 0);
        if (!this.placementClear(px, pz, clearance)) continue;
        if (!this.placementClear(px + ex, pz + ez, clearance * 0.7)) continue;
        if (!this.placementClear(px - ex, pz - ez, clearance * 0.7)) continue;
        if (occupied.some(([ox, oz, orr]) => Math.hypot(px - ox, pz - oz) < orr + occupyR)) continue;
        occupied.push([px, pz, occupyR]);
        return [px, pz];
      }
      stats.rejected++;
      return null;
    };

    // ---- 公交站：候车亭（顶棚/玻璃背板/长椅）+ 站牌杆（泛称「公交站」）----
    const busStop = (x, z, ry) => {
      const p = claim(x, z, ry, 1.0, 0.08, 1.15);
      if (!p) return;
      const [cx, cz] = p;
      box(cx, cz, ry, 0, 1.05, 0, 2.06, 0.05, 0.68, 0xe8e2d4);           // 顶棚白边
      box(cx, cz, ry, 0, 1.12, 0, 2.0, 0.07, 0.62, 0x2e6f73);            // 顶棚（俯视读青色）
      box(cx, cz, ry, 0, 0.55, -0.26, 1.9, 0.85, 0.04, 0x9fc4cc);        // 玻璃背板
      box(cx, cz, ry, 0, 0.34, -0.12, 1.6, 0.07, 0.3, 0x8a6a4a);         // 长椅
      for(const u of [-.66,0,.66]) {
        box(cx,cz,ry,u,.219,-.1,.05,.21,.17,0x35414a);
        box(cx,cz,ry,u,.45,-.19,.044,.27,.045,0x35414a);
      }
      for(const v of [.46,.54]) box(cx,cz,ry,0,v,-.176,1.59,.06,.034,0xac7246);
      box(cx,cz,ry,.57,.801,-.224,.48,.367,.019,0xf5ebcd);
      for(let j=0;j<4;j++) box(cx,cz,ry,.57,.91-.067*j,-.211,.39,.024,.013,j%2?0x387675:0xbd533c);
      for(const u of [-.79,.79]) {
        cyl(cx,cz,ry,u,.287,.239,.053,.358,0x35414a);
        cyl(cx,cz,ry,u,.408,.239,.055,.046,0xf2c46a);
      }
      cyl(cx, cz, ry, -0.92, 0.53, 0.18, 0.035, 1.06, 0x3a4046);
      cyl(cx, cz, ry, 0.92, 0.53, 0.18, 0.035, 1.06, 0x3a4046);
      cyl(cx, cz, ry, 1.28, 0.62, 0.1, 0.03, 1.24, 0x3a4046);            // 站牌杆
      const [sx, sz] = rot(ry, 1.28, 0.1);
      busSigns.push([cx + sx, 1.28, cz + sz, ry]);
      bins.push([cx + rot(ry, -1.25, 0.15)[0], cz + rot(ry, -1.25, 0.15)[1]]);
      stats.busStops++; stats.busStopPos.push([+cx.toFixed(1), +cz.toFixed(1)]);
    };
    // 五一大道两侧（车行道 z -9.3~-3.7，站台贴人行道边，不挡车流）
    [-19, -9.5, 10.5, 20].forEach(x => busStop(x, -9.5, 0));
    [-14, 6, 16.5].forEach(x => busStop(x, -3.5, Math.PI));
    // 黄兴路北段（五一以北车行段两侧）
    busStop(-0.85, -15, Math.PI / 2);
    busStop(3.25, -19.5, -Math.PI / 2);

    // ---- 共享单车 / 电动车停放点：成排停放，颜色泛称（青/黄/蓝/橙）----
    const bike = (cx, cz, ry, color, electric) => {
      const s = electric ? 1.18 : 1.0;
      const wheel = (ox) => { const [wx, wz] = rot(ry, ox * s, 0); rings.push({ x: cx + wx, y: 0.15 * s, z: cz + wz, ry, r: 0.15 * s, color: 0x22262a }); };
      wheel(-0.2); wheel(0.2);
      for(const u of [-.2,.2]) {
        cyl(cx,cz,ry,u*s,.157*s,0,.032,.104,color,0,Math.PI/2);
        box(cx,cz,ry,u*s,.249*s,0,.025,.195*s,.03,0x4b5459);
      }
      box(cx,cz,ry,.221*s,.368*s,0,.032,.124,.034,0xbbc3c4);
      box(cx, cz, ry, 0, 0.28 * s, 0, 0.44 * s, 0.08, 0.08, color, electric ? 0 : 0.18); // 车架斜梁
      box(cx, cz, ry, -0.2 * s, 0.32 * s, 0, 0.3, 0.05, 0.14, color);                 // 后挡泥板（俯视读色）
      box(cx, cz, ry, -0.16 * s, 0.38 * s, 0, 0.16, 0.05, 0.11, 0x2b2b2b);              // 车座
      box(cx, cz, ry, 0.22 * s, 0.42 * s, 0, 0.05, 0.05, 0.3, 0x3a4046);                // 车把
      if (electric) box(cx, cz, ry, -0.02, 0.2, 0, 0.34, 0.2, 0.16, color);              // 电动车身
      else box(cx, cz, ry, 0.27, 0.3, 0, 0.13, 0.14, 0.2, 0x4a4f55);                    // 车筐
    };
    const bikeRow = (x, z, ry, n, color, electric = false) => {
      const p = claim(x, z, ry, n * 0.16, 0.08, n * 0.17);
      if (!p) return;
      const [cx, cz] = p;
      for (let i = 0; i < n; i++) {
        const off = (i - (n - 1) / 2) * 0.32;
        const [wx, wz] = rot(ry, off, (rnd() - 0.5) * 0.06);
        bike(cx + wx, cz + wz, ry + Math.PI / 2 + (rnd() - 0.5) * 0.14, color, electric);
        if (electric) stats.ebikes++; else stats.bikes++;
      }
    };
    const bikeCols = [0x1fa8a0, 0xf2c230, 0x3a7bd5, 0xf2782c];
    // 五一大道人行道边
    bikeRow(-16.5, -9.8, 0, 8, bikeCols[0]); bikeRow(13.5, -9.8, 0, 7, bikeCols[1]);
    bikeRow(-11, -3.2, 0, 7, bikeCols[2]); bikeRow(22.5, -3.2, 0, 6, bikeCols[0], true);
    // 黄兴步行街两侧边缘（不堵街心）
    bikeRow(-0.18, 7, Math.PI / 2, 7, bikeCols[1]); bikeRow(0.5, 12, Math.PI / 2, 6, bikeCols[0]);
    bikeRow(-0.18, 24, Math.PI / 2, 6, bikeCols[3], true); bikeRow(0.5, 33, Math.PI / 2, 7, bikeCols[2]);
    // 太平街 / 坡子街口
    bikeRow(-14.45, 3.5, Math.PI / 2, 6, bikeCols[0]); bikeRow(-17.95, 11, Math.PI / 2, 6, bikeCols[1]);
    bikeRow(-11.5, 25.15, 0, 7, bikeCols[2]); bikeRow(-17.5, 28.85, 0, 6, bikeCols[3], true);

    // ---- 路边小摊：推车 + 遮阳伞 + 泛称招牌 + 货箱/圆凳 ----
    const stallCols = [0xc23b2e, 0x1f7a6d, 0xe07b24, 0x2e5f8a];
    const stall = (x, z, ry, kind) => {
      const p = claim(x, z, ry, 0.55, 0.08, 0.72);
      if (!p) return;
      const [cx, cz] = p;
      const col = stallCols[kind % 4];
      box(cx, cz, ry, 0, 0.3, 0, 0.95, 0.5, 0.55, col);                  // 推车车身
      box(cx, cz, ry, 0, 0.58, 0.02, 1.0, 0.06, 0.62, 0xf3ead8);         // 台面
      box(cx, cz, ry, -0.25, 0.68, 0.05, 0.34, 0.14, 0.3, 0xd9c9a8);     // 货品堆
      box(cx, cz, ry, 0.28, 0.66, -0.05, 0.26, 0.1, 0.26, 0xb8542e);
      cyl(cx, cz, ry, 0, 0.85, -0.12, 0.03, 1.1, 0x5a4a38);              // 伞杆
      const [ux, uz] = rot(ry, 0, -0.12);
      cones.push({ x: cx + ux, y: 1.36, z: cz + uz, r: 0.66, h: 0.3, color: col }); // 遮阳伞
      const [sx, sz] = rot(ry, 0, 0.31);
      stallSigns[kind % 4].push([cx + sx, 0.34, cz + sz, ry]);
      box(cx, cz, ry, 0.68, 0.16, 0.1, 0.3, 0.32, 0.3, 0x9a7b52);        // 货箱
      cyl(cx, cz, ry, -0.62, 0.14, 0.42, 0.13, 0.28, 0x3f6d8e);          // 圆凳
      cyl(cx, cz, ry, 0.1, 0.14, 0.62, 0.13, 0.28, 0xc25e3a);
      stats.stalls++;
    };
    // 坡子街两侧交错（街心留行人通道）
    for (let i = 0; i < 6; i++) stall(-18.6 + i * 2.3, i % 2 ? 28.75 : 25.25, i % 2 ? Math.PI : 0, i);
    // 太平街两侧交错
    for (let i = 0; i < 6; i++) stall(i % 2 ? -14.5 : -17.9, 0.5 + i * 2.5, i % 2 ? -Math.PI / 2 : Math.PI / 2, i + 1);
    // 黄兴步行街边缘少量（避开屏带点击区与街心）
    stall(-0.15, 18.5, Math.PI / 2, 2); stall(0.48, 27.5, -Math.PI / 2, 0); stall(-0.15, 37, Math.PI / 2, 3);

    // ---- 行道树 + 树池：补齐五一/黄兴/坡子街（与路灯错位）----
    const streetTree = (x, z) => {
      const p = claim(x, z, 0, 0.3, 0.12, 0.55);
      if (!p) return;
      const [cx, cz] = p;
      box(cx, cz, 0, 0, 0.14, 0, 0.72, 0.05, 0.72, 0xb9b2a4);            // 树池边框
      box(cx, cz, 0, 0, 0.165, 0, 0.58, 0.03, 0.58, 0x4a3a2a);           // 树池土面
      for(let k=0;k<4;k++) {
        const ry=k*Math.PI/2;
        box(cx,cz,ry,0,.212,.322,.652,.115,.052,0x938579);
        box(cx,cz,ry,0,.247,.212,.421,.134,.143,0x477342);
        if(!this.isMobile || k%2===0) box(cx,cz,ry,.094,.331,.208,.083,.064,.081,k%2?0xe88863:0xffc665);
      }
      cyl(cx, cz, 0, 0, 0.62, 0, 0.07, 0.95, 0x6e5a48);
      const s = 0.62 + rnd() * 0.26;
      [[0, 1.5, 0, 0.78], [0.42, 1.26, 0.18, 0.55], [-0.4, 1.3, -0.16, 0.5]].forEach(([ox, oy, oz, bs]) =>
        blobs.push({ x: cx + ox * s, y: oy * s, z: cz + oz * s, s: bs * s, hue: 0.29 + rnd() * 0.05, li: 0.07 + rnd() * 0.04 }));
      stats.trees++;
    };
    for (let x = -21.6; x <= 25; x += 4.15 + rnd()*1.3) { streetTree(x, -9.55); streetTree(x + 2.4, -3.45); }
    for (let z = -21.8; z <= 40; z += 4.4) { if (z > -11 && z < -2) continue; const south = z > 10; streetTree(south ? -0.2 : -1.45, z); streetTree(south ? 0.52 : 1.05, z + 2.2); }
    for (let x = -19.5; x <= -8; x += 3.6) { streetTree(x, 24.9); streetTree(x + 1.8, 29.1); }

    // ---- 补斑马线：太平街×五一、太平街×坡子街路口（既有五一×黄兴不重复）----
    const crossing = (cx, cz, ry, n = 6) => {
      for (let i = 0; i < n; i++) {
        const [wx, wz] = rot(ry, (i - (n - 1) / 2) * 0.95, 0);
        zebras.push([cx + wx, cz + wz, ry]);
        stats.zebraStripes++;
      }
    };
    crossing(-18.0, -10.6, 0); crossing(-18.0, -2.4, 0);       // 太平街口跨五一大道
    crossing(-18.0, 22.2, 0); crossing(-15.7, 24.3, Math.PI / 2); // 太平南延×坡子街

    // ---- 合批提交 ----
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const commit = (list, geo, mat, apply) => {
      if (!list.length) return null;
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((it, i) => { apply(it, i, mesh); });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.castShadow = false; mesh.receiveShadow = false;
      this.scene.add(r3Fixed(mesh));
      return mesh;
    };
    for(const [x,z] of bins){
      cyl(x,z,0,0,.538,0,.171,.043,0x253139);
      cyl(x,z,0,0,.565,0,.116,.015,0x101820);
      cyl(x,z,0,0,.423,0,.158,.036,0xb6c1b0);
    }
    const streetMaterial = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0.05 });
    const stdMat = () => streetMaterial;
    commit(boxes, new THREE.BoxGeometry(1, 1, 1), stdMat(), (b, i, mesh) => {
      dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(0, b.ry, b.rz || 0);
      dummy.scale.set(b.sx, b.sy, b.sz); dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix); mesh.setColorAt(i, col.setHex(b.color));
    });
    commit(cyls, new THREE.CylinderGeometry(1, 1, 1, 8), stdMat(), (c, i, mesh) => {
      dummy.position.set(c.x, c.y, c.z); dummy.rotation.set(c.rx || 0, c.ry, c.rz || 0);
      dummy.scale.set(c.r, c.h, c.r); dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix); mesh.setColorAt(i, col.setHex(c.color));
    });
    commit(cones, new THREE.ConeGeometry(1, 1, 10), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), (c, i, mesh) => {
      dummy.position.set(c.x, c.y, c.z); dummy.rotation.set(0, 0, 0);
      dummy.scale.set(c.r, c.h, c.r); dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix); mesh.setColorAt(i, col.setHex(c.color));
    });
    commit(rings, new THREE.TorusGeometry(1, 0.22, 6, 14), stdMat(), (r, i, mesh) => {
      dummy.position.set(r.x, r.y, r.z); dummy.rotation.set(0, r.ry, 0);
      dummy.scale.setScalar(r.r); dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix); mesh.setColorAt(i, col.setHex(r.color));
    });
    const streetCrowns = commit(blobs, new THREE.IcosahedronGeometry(1, this.isMobile ? 0 : 1),
      new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.9 }), (b, i, mesh) => {
        dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(0.3, b.x * 1.7, 0.2);
        dummy.scale.set(b.s, b.s * 0.85, b.s); dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix); mesh.setColorAt(i, col.setHSL(b.hue, 0.5, b.li));
      });
    if (streetCrowns) {
      streetCrowns.receiveShadow = true;
      streetCrowns.castShadow = !this.isMobile && !this._softwareGL;
    }
    // 垃圾桶（公交站旁）
    commit(bins, new THREE.CylinderGeometry(0.16, 0.13, 0.42, 8), stdMat(), ([x, z], i, mesh) => {
      dummy.position.set(x, 0.32, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1);
      dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, col.setHex(i % 2 ? 0x2e6f4e : 0x4a5560));
      stats.bins++;
    });
    // 斑马线条
    const zebraMesh = commit(zebras, new THREE.PlaneGeometry(0.5, 2.2),
      new THREE.MeshBasicMaterial({ map:r3Wear(this), color: 0xe8e8e2, transparent: true, opacity: 0.7, depthWrite: false }),
      ([x, z, ry], i, mesh) => {
        dummy.position.set(x, 0.155, z); dummy.rotation.set(-Math.PI / 2, 0, ry);
        dummy.scale.setScalar(1); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
      });
    if (zebraMesh) zebraMesh.renderOrder = 2;
    // 站牌 / 摊位招牌（canvas 泛称字面，俯视微倾可读）
    const signTex = (word, bg, fg) => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 160;
      const g = c.getContext('2d');
      g.fillStyle = bg; g.fillRect(0, 0, 256, 160);
      g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, 240, 144);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '900 62px "PingFang SC", "Microsoft YaHei", sans-serif';
      g.fillText(word, 128, 70);
      g.font = '700 30px sans-serif'; g.fillText('· · ·', 128, 128);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    commit(busSigns, new THREE.PlaneGeometry(0.52, 0.66),
      new THREE.MeshBasicMaterial({ map: signTex('公交站', '#14508c', '#ffffff'), side: THREE.DoubleSide }),
      ([x, y, z, ry], i, mesh) => {
        dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.rotateX(-0.3);
        dummy.scale.setScalar(1); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
      });
    ['糖油粑粑', '臭豆腐', '凉茶铺', '烤串摊'].forEach((word, k) => {
      commit(stallSigns[k], new THREE.PlaneGeometry(0.8, 0.34),
        new THREE.MeshBasicMaterial({ map: signTex(word, '#fff6e0', '#8a2a1a'), side: THREE.DoubleSide }),
        ([x, y, z, ry], i, mesh) => {
          dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.rotateX(-0.35);
          dummy.scale.setScalar(1); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
        });
    });
    stats.instances = boxes.length + cyls.length + cones.length + rings.length + blobs.length +
      bins.length + zebras.length + busSigns.length + stallSigns.flat().length;
    stats.drawCalls = 6 + (zebras.length ? 1 : 0) + 1 + stallSigns.filter(l => l.length).length;
    this._streetDetailStats = stats;
    console.info('[street-detail]', JSON.stringify(stats));
  }

  // 黄兴步行街/解放西/太平街霓虹招牌墙（程序化竖排招牌，黄昏起亮、夜里全开，对标步行街夜市摄影）
  buildNeonSigns() {
    this.neonMats = [];
    const words = ['长沙', '口味虾', '臭豆腐', '奶茶铺', '老字号', '解放西', '太平街', '小龙虾', '糖油粑粑', '剁椒鱼头', '五一广场', '坡子街']; // 泛称避商标
    const palette = ['#ff5454', '#ffae69', '#ffd691', '#63cddc', '#ef83aa', '#8bd1b0', '#fd7954', '#78acde'];
    const makeSignTex = (word, color) => {
      const c = document.createElement('canvas'); c.width = 96; c.height = 384;
      const g = c.getContext('2d');
      g.fillStyle = 'rgba(12,10,18,0.92)'; g.fillRect(0, 0, 96, 384);
      g.shadowColor = color; g.shadowBlur = 12;
      g.strokeStyle = color; g.lineWidth = 3; g.strokeRect(6, 6, 84, 372);
      g.fillStyle = color; g.font = '900 52px "PingFang SC", "Microsoft YaHei", sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowBlur = 9;
      const chars = word.split('');
      const step = Math.min(76, 340 / chars.length);
      chars.forEach((ch, i) => g.fillText(ch, 48, 192 + (i - (chars.length - 1) / 2) * step));
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const texCache = words.map((w, i) => makeSignTex(w, palette[i % palette.length]));
    const addSign = (x, y, z, ry, i, h = 1.8) => {
      const mat = new THREE.MeshBasicMaterial({ map: texCache[i % texCache.length], transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
      mat.forceSinglePass = true; // 平面双面透明招牌无需背、正两次绘制
      mat.color.setScalar(0.88 + (i * 7 % 11) * 0.036);
      this.neonMats.push(mat);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(h * 0.25, h), mat);
      m.position.set(x, y, z); m.rotation.y = ry;
      this.scene.add(m);
      this.registerPlacement({ label: '霓虹招牌', clearance: 0.10,
        getPos: () => m.position, setPos: (nx, nz) => { m.position.x = nx; m.position.z = nz; } });
    };
    let i = 0;
    for (let z = 13; z <= 40; z += 2.7) { // 黄兴南路步行街两侧（贴街边低位，不再悬在屋顶上方）
      addSign(-0.28, 1.55 + (i % 3) * 0.22, z, Math.PI / 2, i++);
      addSign(0.6, 1.7 + (i % 2) * 0.25, z + 1.3, Math.PI / 2, i++);
    }
    for (let x = -13; x <= 0; x += 2.9) { // 解放西酒吧街
      addSign(x, 1.6 + (i % 3) * 0.2, 15.2, 0, i++);
      addSign(x + 1.4, 1.8, 19.6, 0, i++);
    }
    for (let z = -1; z <= 13; z += 2.8) { // 太平老街
      addSign(-17.6, 1.5 + (i % 2) * 0.2, z, Math.PI / 2, i++);
      addSign(-14.9, 1.65, z + 1.4, Math.PI / 2, i++);
    }
  }

  // 江面灯光倒影：沿东岸/桥下/江阁前的加色光带（黄昏橙红、夜里金粉，对标湘江夜景摄影）
  buildRiverReflections() {
    this.reflectMats = [];
    const gradTex = (() => {
      const c = document.createElement('canvas'); c.width = 64; c.height = 256;
      const g = c.getContext('2d');
      const grad = g.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, 'rgba(255,255,255,0.9)');
      grad.addColorStop(0.55, 'rgba(255,255,255,0.35)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad; g.fillRect(0, 0, 64, 256);
      g.globalCompositeOperation = 'destination-in';
      const side = g.createLinearGradient(0, 0, 64, 0);
      side.addColorStop(0, 'rgba(0,0,0,0)'); side.addColorStop(0.5, 'rgba(0,0,0,1)'); side.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = side; g.fillRect(0, 0, 64, 256);
      g.globalCompositeOperation = 'destination-out';
      for (let k = 0; k < 480; k++) { // 水纹碎光
        g.fillStyle = `rgba(0,0,0,${0.22 + Math.random() * 0.56})`;
        g.fillRect(Math.random() * 64, Math.random() * 256, 4 + Math.random() * 16, 1.6);
      }
      const t = new THREE.CanvasTexture(c);
      return t;
    })();
    const streak = (x, z, w, len, color, base, ry = 0) => {
      const mat = new THREE.MeshBasicMaterial({ map: gradTex, color, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      mat.forceSinglePass = true;
      mat.userData.base = base;
      this.reflectMats.push(mat);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), mat);
      m.rotation.x = -Math.PI / 2; m.rotation.z = ry;
      m.position.set(x, -0.30, z);
      m.renderOrder = 2;
      this.scene.add(m);
    };
    // 东岸临江楼群倒影（贴弯曲岸线外侧）
    for (let z = -34; z <= 72; z += 6.5) {
      const warm = [0xffb066, 0xff8a5c, 0xffd28a, 0xff7a9c][Math.abs(Math.round(z)) % 4];
      streak(shoreX(z) - 2.6, z, 3.0, 9, warm, 0.17);
    }
    // 橘子洲大桥灯光倒影
    streak(-43, 3.4, 42, 5.5, 0xffc98a, 0.26, Math.PI / 2);
    streak(-43, -3.6, 42, 4.5, 0xff8ab0, 0.19, Math.PI / 2);
    // 杜甫江阁金光倒影
    const df = gpsToWorld(REAL_GPS.xihu.lat, REAL_GPS.xihu.lng);
    streak(df.x - 3.2, df.z, 3.6, 11, 0xffb84d, 0.34);
    // 夕阳熔金光路（江心偏西）
    streak(-46, 26, 9, 46, 0xff9a4d, 0.16);
  }

  // 橘子洲大桥夜灯：双侧灯带 + 桥头灯柱
  buildBridgeLights() {
    this.bridgeLampMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0 });
    [-0.42, 0.42].forEach(dz => { // 灯带贴收窄后桥缘（旧版 z=±1.95 悬在桥南水面，未对桥轴）
      const strip = new THREE.Mesh(new THREE.BoxGeometry(46, 0.07, 0.07), this.bridgeLampMat);
      strip.position.set(-43, 1.48, -7.6 + dz); strip.rotation.y = -0.048;
      this.scene.add(strip);
    });
    for (let x = -64; x <= -22; x += 4.6) {
      [-0.42, 0.42].forEach(dz => {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), this.bridgeLampMat);
        bulb.position.set(x, 2.12, -7.6 + dz + 0.048 * (x + 43));
        this.scene.add(bulb);
      });
    }
  }

  buildTreesCarsBoatsClouds() {
    const jzz = gpsToWorld(REAL_GPS.juzizhou.lat, REAL_GPS.juzizhou.lng);
    [[isleCenterX(6) - 3.6, 6], [isleCenterX(18) + 3.6, 18], [isleCenterX(30) - 3.6, 30], [shoreX(14) + 1, 14], [shoreX(-12) + 1, -12], [shoreX(30) + 1, 30], [23, -6], [23, 28], [-6, -18], [6, 36]].forEach(([x, z], i) => this.spawnTree(x, z, i % 2 ? 0x33582a : 0x406a33));

    // 车船局部坐标合批。复用 GLTFLoader 已加载的工具；仅灯、车轮和尾迹独立运动或调光。
    const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.16, envMapIntensity: 0.68 });
    const glass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.19, metalness: 0.24, envMapIntensity: 0.85 });
    const lamps = this._transportLights = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xd8d8d8 });
    const batch = (parts, material, shadow = false) => {
      const mesh = new THREE.Mesh(mergeGeometries(parts), material);
      mesh.castShadow = shadow;
      mesh.receiveShadow = material !== lamps;
      return mesh;
    };
    const tint = (geo, hex) => {
      const c = new THREE.Color(hex), colors = new Float32Array(geo.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      return geo;
    };
    const part = (list, color, x,y,z, w,h,d, shape) => {
      const geo = new THREE.BoxGeometry(w,h,d);
      if (shape) {
        const v = geo.attributes.position;
        for (let i = 0; i < v.count; i++) v.setXYZ(i, ...shape(v.getX(i),v.getY(i),v.getZ(i)));
        geo.computeVertexNormals();
      }
      list.push(tint(geo.translate(x,y,z), color));
    };
    // 轮轴沿局部 Z，轮辐与轮胎共用几何，保留滚动且无需额外轮毂 draw call。
    const tire = [tint(new THREE.CylinderGeometry(0.14,0.14,0.09,12).rotateX(Math.PI/2), 0x202224)];
    for (let i = 0; i < 3; i++) {
      part(tire, 0xabb1b4, 0,0,0, 0.18,0.029,0.098);
      tire[tire.length-1].rotateZ(i*Math.PI/3);
    }
    const wheel = batch(tire, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74 }));
    const colors = [0xc89b40,0xbfc4c6,0x21272d,0xe8e7e1,0x626970,0x733d39];
    colors.forEach((color, i) => {
      const dir = i % 2 ? -1 : 1, lane = dir * 0.195, speed = [5.2,3.9,6,5.4,4.6,5.8][i]; // 【样板】车道随车宽收拢
      const g = new THREE.Group(), shell = [], windows = [], lights = [], wheels = [];
      const suv = i === 1 || i === 4, length = suv ? 1.94 : 1.82, roof = suv ? 0.69 : 0.61;
      part(shell, color, 0,0.265,0, length,0.296,0.746, (x,y,z) => [x,y,z*(y>0 ? 0.96 : 1)]);
      part(shell, 0x242a2d, length/2,0.222,0, 0.021,0.094,0.38);
      part(shell, 0x33383a, 0,0.133,0, length*0.94,0.046,0.752);
      const top = suv ? 0.95 : 0.74;
      part(windows, 0x263b49, -0.085,(roof+0.40)/2,0, top+0.42,roof-0.40,0.694,
        (x,y,z) => y > 0 ? [x*top/(top+0.42)-0.045,y,z*0.84] : [x,y,z]);
      part(shell, color, -0.13,roof,0, top+0.025,0.045,0.597);
      if (!i) part(shell, 0xe9dfbc, -0.1,roof+0.056,0, 0.115,0.075,0.27);
      for (const side of [-1,1]) {
        part(shell, 0x151c21, -0.11,(roof+0.4)/2,side*0.32, 0.049,roof-0.4,0.024,
          (x,y,z) => [x,y,z-side*0.055*y/(roof-0.4)]);
        part(shell, color, 0.32,0.444,side*0.374, 0.086,0.05,0.094);
        for (const end of [-1,1]) {
          const wh = wheel.clone(); wh.position.set(length*0.316*end,0.14,side*0.352);
          g.add(wh); wheels.push(wh);
          part(lights, end > 0 ? 0xfff4dc : 0xef392a, end*length/2,0.336,side*0.233, 0.036,0.073,0.171);
          part(lights, 0xffa02b, end*length/2,0.336,side*0.344, 0.039,0.062,0.048);
        }
      }
      g.add(batch(shell,paint,true), batch(windows,glass), batch(lights,lamps));
      g.scale.set(0.52, 0.62, 0.52); // 【样板】车身 1.82→0.95 单位长（约45m→约24m），高保留 0.62 防看不见
      g.position.set(-62 + i*16, 0.14, -7.6 + lane);
      this.scene.add(g);
      this.cars.push({ mesh:g, dir, lane, baseSpeed:speed, phase:i*1.7, wheels, curSpeed:speed });
    });

    // 单张共享尾流 alpha：近端碎沫，向后分叉、衰减的波峰。画布上方对应局部 -Z。
    const foam = document.createElement('canvas'); foam.width = 128; foam.height = 256;
    const fc = foam.getContext('2d');
    for (let j = 0; j < 256; j++) {
      const f = 1-j/256;
      for (const side of [-1,1]) {
        for (let k = 0; k < 3; k++) {
          const edge = 12 + f*(48-k*10) + Math.sin(j*0.25+k)*1.3;
          fc.fillStyle = `rgba(224,242,234,${(1-f)*(0.58+0.24*Math.sin(j*1.82+k))/(1+k)})`;
          fc.fillRect(64+side*edge-1.5,j,3,1);
        }
        fc.fillStyle = `rgba(218,239,230,${0.38*(1-f)**3})`;
        fc.fillRect(49+15*side+8*Math.sin(j*2.77),j,18,1);
      }
    }
    const wakeTex = new THREE.CanvasTexture(foam); wakeTex.colorSpace = THREE.SRGBColorSpace;
    const wakeGeo = new THREE.PlaneGeometry(5.2,6.4).rotateX(-Math.PI/2).translate(0,0,-3.2);
    const ship = [], panes = [], ports = [];
    const bow = (x,y,z) => [x*(z>0 ? 0.42 : 1)*(y<0 ? 0.9 : 1), y, z];
    part(ship, 0x324856, 0,-0.045,0, 1.14,0.20,4.22, bow);
    part(ship, 0xad5743, 0,0.065,0, 1.16,0.06,4.24, bow);
    part(ship, 0xe5e3d9, 0,0.172,0, 1.17,0.17,4.26, bow);
    part(ship, 0xb89e7d, 0,0.27,0, 1.16,0.038,4.23, bow);
    for (let level = 0; level < 2; level++) {
      const y = 0.29 + level*0.237, w = 0.644-level*0.131, d = 2.81-level*0.94;
      part(ship, 0xeae7dc, 0,y+0.10,-0.26, w,0.21,d);
      part(ship, 0xf4f0e6, 0,y+0.22,-0.26, w+0.088,0.045,d+0.13);
      part(panes, 0x304956, 0,y+0.107,-0.26, w+0.012,0.129,d+0.02);
      for (const side of [-1,1]) {
        for (let j = 0; j < 9; j++) {
          const z = -0.26 + d*(j/8-0.5);
          part(ship, 0xd7d8d1, side*w/2,y+0.11,z, 0.035,0.192,0.033);
          if (j%3 === level) part(ports, 0xeeb575, side*(w/2+0.01),y+0.102,z+d/16, 0.013,0.086,d*0.084);
        }
      }
    }
    for (const side of [-1,1]) {
      part(ship, 0xd9dcd5, side*0.438,0.41,-0.72, 0.022,0.023,2.62,
        (x,y,z) => [x-side*0.2*z/2.6,y,z]);
      for (let j = 0; j <= 8; j++) {
        part(ship, 0xcdd2cf, side*(0.538-j*0.025),0.348,-2.02+j*0.325, 0.018,0.122,0.02);
      }
    }
    const vessel = new THREE.Group();
    vessel.add(batch(ship,paint,true),batch(panes,glass),batch(ports,lamps));
    [[-38,-24,1],[-46,28,-1],[-36,8,1]].forEach(([bx,bz,dir],i) => {
      const boat = vessel.clone(), wake = new THREE.Mesh(wakeGeo,
        new THREE.MeshBasicMaterial({ map:wakeTex, transparent:true, opacity:0.52, depthWrite:false }));
      boat.rotation.order = 'YXZ'; boat.rotation.y = wake.rotation.y = dir > 0 ? 0 : Math.PI;
      boat.position.set(bx,-0.4,bz); wake.position.set(bx,-0.382,bz-dir*2);
      this.scene.add(boat,wake);
      this.boats.push({mesh:boat,dir,speed:1.7,phase:i*2.1,wake});
    });

    // 云：薄而透的层云（不再是白色团块），缓慢漂移
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.20, depthWrite: false, fog: false });
    [[-50, 34, -24], [12, 37, -30], [32, 35, 22], [-20, 36, 38], [55, 39, -8]].forEach(([cx, cy, cz]) => {
      const cg = new THREE.Group();
      const p1 = new THREE.Mesh(new THREE.IcosahedronGeometry(2.8, 1), cloudMat);
      const p2 = new THREE.Mesh(new THREE.IcosahedronGeometry(2.0, 1), cloudMat); p2.position.set(2.4, -0.3, 0.4);
      const p3 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.8, 1), cloudMat); p3.position.set(-2.2, -0.4, -0.3);
      cg.add(p1, p2, p3); cg.scale.set(1.7, 0.42, 1.0); cg.position.set(cx, cy, cz);
      cg.renderOrder = 6;
      this.scene.add(cg); this.clouds.push(cg);
    });
  }

  buildPlayerAndCitizens() {
    // 人物：接近真实头身比 + 肩/髋关节摆动 + 鞋子（告别大头玩具感）
    const makeSim = (shirt, hasCrystal, skin = 0xe8c39a) => {
      const g = new THREE.Group();
      const shirtCol = new THREE.Color(shirt);
      const pantsMat = new THREE.MeshStandardMaterial({ color: 0x39424e, roughness: 0.85 });
      const skinMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.65 });
      const mkLeg = (side) => {
        const hip = new THREE.Group();
        hip.position.set(0.15 * side, 0.80, 0);
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.72, 0.22), pantsMat);
        leg.position.y = -0.36; leg.castShadow = true;
        const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.10, 0.34),
          new THREE.MeshStandardMaterial({ color: 0xe8e6e0, roughness: 0.7 }));
        shoe.position.set(0, -0.74, 0.05);
        hip.add(leg, shoe);
        return hip;
      };
      const legL = mkLeg(-1), legR = mkLeg(1);
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.37, 0.80, 10),
        new THREE.MeshStandardMaterial({ color: shirtCol, roughness: 0.8 }));
      torso.scale.z = 0.72;
      torso.position.y = 1.18; torso.castShadow = true;
      const mkArm = (side) => {
        const shoulder = new THREE.Group();
        shoulder.position.set(0.40 * side, 1.48, 0);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.18),
          new THREE.MeshStandardMaterial({ color: shirtCol.clone().offsetHSL(0, 0, -0.06), roughness: 0.85 }));
        arm.position.y = -0.28; arm.castShadow = true;
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), skinMat);
        hand.position.y = -0.63;
        shoulder.add(arm, hand);
        shoulder.rotation.z = 0.10 * side;
        return shoulder;
      };
      const armL = mkArm(-1), armR = mkArm(1);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), skinMat);
      head.position.y = 1.84; head.castShadow = true;
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.285, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
        new THREE.MeshStandardMaterial({ color: 0x2a2320, roughness: 0.9 }));
      hair.position.y = 1.88;
      g.add(legL, legR, torso, armL, armR, head, hair);
      g.userData.legs = [legL, legR];
      g.userData.arms = [armL, armR];
      g.userData.torso = torso;
      if (hasCrystal) {
        const cry = new THREE.Mesh(new THREE.OctahedronGeometry(0.30, 0), new THREE.MeshStandardMaterial({ color: 0x16a34a, emissive: 0x22c55e, emissiveIntensity: 0.55 }));
        cry.scale.set(0.75, 1.35, 0.75); cry.position.y = 2.55; g.add(cry); g.userData.crystal = cry;
      }
      return g;
    };
    this._makeSim = makeSim;

    this.playerSim = makeSim(0x2e8f57, true); this.playerSim.scale.setScalar(0.62);
    this.playerSim.position.set(0.15, 0.15, 16);
    this.scene.add(this.playerSim);
    this._playerVel = new THREE.Vector3();
    this._playerHeading = Math.PI;

    const citizenShirts = [0xc98a3d, 0x4a7ba6, 0xc25e7e, 0x7768a8, 0x4a9aa8, 0x7a9a52];
    const makeCitizen = r3Crowd(this);
    const skins = [0xe8c39a, 0xb87956, 0xf0cda6, 0xd4a87c, 0x99613f, 0xdbb088];
    citizenShirts.forEach((c, i) => {
      const m = makeCitizen(c, i, skins[i]); m.scale.setScalar(0.62);
      const bx = -0.1 + (i % 3) * 0.25, bz = 14 + i * 4.2; // 市民只在黄兴步行街走动，不穿楼
      m.position.set(bx, 0.15, bz);
      this.scene.add(m);
      this.citizens.push({
        mesh: m, baseX: bx, baseZ: bz, phase: i * 1.37,
        vel: new THREE.Vector3(), heading: Math.random() * Math.PI * 2,
        wp: new THREE.Vector3(bx, 0.15, bz), pause: Math.random() * 2,
        walkPhase: Math.random() * 6, hopY: 0, hopV: 0
      });
    });
  }

  // 行走动画：步频/摆幅随速度，身体起伏 + 前倾 + 转向侧倾
  animateSimWalk(mesh, speed, walkPhase, lean = 0) {
    const amp = Math.min(0.62, speed * 0.24);
    const swing = Math.sin(walkPhase * (mesh.userData.cadence || 1)) * amp * (mesh.userData.stride || 1);
    mesh.userData.legs[0].rotation.x = swing;
    mesh.userData.legs[1].rotation.x = -swing;
    if (mesh.userData.arms) {
      mesh.userData.arms[0].rotation.x = -swing * 0.75;
      mesh.userData.arms[1].rotation.x = swing * 0.75;
      if (mesh.userData.carry === 1) mesh.userData.arms[1].rotation.x = swing * .32;
      if (mesh.userData.carry === 2) mesh.userData.arms[1].rotation.x = -1.04 + swing * .14;
    }
    mesh.rotation.x = Math.min(0.14, speed * 0.035);
    mesh.rotation.z = lean;
    return Math.abs(Math.cos(walkPhase)) * Math.min(0.07, speed * 0.022);
  }

  // ===== 实时联机真人 3D 同屏角色管理 =====
  upsertRemotePlayer(p, onClick) {
    if (!p || !p.id) return;
    let entry = this.remotePlayers.get(p.id);
    if (!entry) {
      const colors = [0x0284c7, 0xe11d48, 0xd97706, 0x7c3aed, 0x0d9488];
      let hash = 0;
      for (let i = 0; i < p.id.length; i++) hash = (hash * 31 + p.id.charCodeAt(i)) | 0;
      const mesh = this._makeSim(colors[Math.abs(hash) % colors.length], false); mesh.scale.setScalar(0.62);
      // 真人头顶天蓝菱形标识，一眼区分真人玩家与 NPC
      const diamond = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.6 })
      );
      diamond.scale.set(0.75, 1.25, 0.75);
      diamond.position.y = 2.5;
      mesh.add(diamond);
      mesh.userData.crystal = diamond;
      mesh.position.set(p.x ?? 2, 0.15, p.z ?? 18);
      this.scene.add(mesh);

      const wrap = document.getElementById('pins-overlay');
      const btn = document.createElement('button');
      btn.className = 'pin3d remote-player';
      btn.onclick = (e) => {
        e.stopPropagation();
        if (this.wasDragging) return;
        const meta = this.pickClickMeta(e.clientX, e.clientY); // 气泡挡住广告牌/气艇时优先开广告
        if (meta?.type === 'billboard' && this.callbacks.onObjectClick) return this.callbacks.onObjectClick(meta);
        onClick?.(entry.data);
      };
      if (wrap) wrap.appendChild(btn);

      entry = { mesh, target: new THREE.Vector3(p.x ?? 2, 0.15, p.z ?? 18), el: btn, data: { ...p }, _vis: null, vel: new THREE.Vector3(), heading: 0, walkPhase: 0 };
      this.remotePlayers.set(p.id, entry);
    } else {
      entry.data = { ...entry.data, ...p };
      if (typeof p.x === 'number' && typeof p.z === 'number') entry.target.set(p.x, 0.15, p.z);
    }
    const badgeIcon = (entry.data.badge || '💼').split(' ')[0];
    entry.el.textContent = '';
    const pill = document.createElement('div');
    pill.className = 'rp-pill';
    const iconSpan = document.createElement('span');
    iconSpan.textContent = badgeIcon;
    const nameB = document.createElement('b');
    nameB.textContent = entry.data.name || '市民';
    pill.append(iconSpan, nameB);
    entry.el.appendChild(pill);
  }

  moveRemotePlayer(id, x, z) {
    const entry = this.remotePlayers.get(id);
    if (entry) {
      entry.target.set(x, 0.15, z);
      entry.data.x = x; entry.data.z = z;
    }
  }

  removeRemotePlayer(id) {
    const entry = this.remotePlayers.get(id);
    if (!entry) return;
    this.scene.remove(entry.mesh);
    if (entry.el) entry.el.remove();
    this.remotePlayers.delete(id);
  }

  movePlayerTo(x, z) { this.playerTarget.set(x, 0.15, z); this.desiredTarget.set(x, 0, z); this.spawnRipple(x, z, 0.8); }
  focusPoint(x, z) {
    this.desiredTarget.set(x, 0, z);
    let best = null, bestD = 5.5;
    for (const [id, group] of Object.entries(this.districtMeshes)) {
      const d = Math.hypot(group.position.x - x, group.position.z - z);
      if (d < bestD) { bestD = d; best = id; }
    }
    if (best) this.pulseDistrict(best, 1);
    if (best === 'juzizhou') { this.desiredZoom = 0.55; this.desiredYaw = 0.62; this.desiredTarget.z += 3.2; } // 东南正面看雕塑，南侧草坪广场在前景
  }

  // 地标弹性脉冲：弹簧过冲回弹（点击/聚焦时像被轻轻按了一下）
  pulseDistrict(id, strength = 1) {
    const base = (this._districtBase && this._districtBase[id]) || 1;
    this._districtPulse[id] = { x: 0, v: strength * 2.4, base };
  }

  // 点按涟漪：按压力度决定扩散速度与大小
  spawnRipple(x, z, force = 1) {
    if (!this._rippleGeo) {
      this._rippleGeo = new THREE.RingGeometry(0.44, 0.52, 44);
      this._rippleGeo.rotateX(-Math.PI / 2);
    }
    if (this._ripples.length > 7) {
      const old = this._ripples.shift();
      this.scene.remove(old.mesh);
    }
    const mesh = new THREE.Mesh(this._rippleGeo,
      new THREE.MeshBasicMaterial({ color: 0xeaf6f2, transparent: true, opacity: 0.55, depthWrite: false }));
    mesh.position.set(x, 0.17, z);
    mesh.renderOrder = 3;
    this.scene.add(mesh);
    this._ripples.push({ mesh, t: 0, force });
  }
  zoomBy(delta) { this.desiredZoom = Math.max(0.42, Math.min(1.85, this.desiredZoom + delta)); }
  orbitBy(rad) { this.desiredYaw += rad; }
  setPinAnchors(anchors) { this.pinAnchors = anchors; }
  updateDistrictVisuals(unlockedIds) {
    this._districtBase = this._districtBase || {};
    Object.entries(this.districtMeshes).forEach(([id, group]) => {
      const base = unlockedIds.includes(id) ? 1 : 0.92;
      this._districtBase[id] = base;
      if (!this._districtPulse[id]) group.scale.setScalar(base);
    });
  }

  // 点击拾取：广告牌/气艇优先于地皮，同类按最近距离；供画布点按与气泡标记防挡共用
  pickClickMeta(clientX, clientY) {
    const dom = this.renderer.domElement;
    const rect = dom.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const targets = [...this.clickTargets,
      ...(this.airship ? this.airship.children.filter(o => o.isMesh) : []),
      ...this.seaPlotMeshes.map(s => s.mesh)];
    const hits = this.raycaster.intersectObjects(targets, false)
      .filter(h => h.object.userData.clickMeta);
    if (!hits.length) return null;
    // 留言球最小最优先；广告牌/圣诞树按视觉最近（谁在前面点谁，不串面板）；地皮最后
    const ball = hits.find(h => h.object.userData.clickMeta.type === 'christmas-ball');
    if (ball) return { ...ball.object.userData.clickMeta, instanceId: ball.instanceId };
    const front = hits.filter(h => ['billboard', 'christmas-tree'].includes(h.object.userData.clickMeta.type));
    if (front.length) return front[0].object.userData.clickMeta; // hits已按距离排序
    return hits[0].object.userData.clickMeta;
  }

  bindDragAndClick() {
    const dom = this.renderer.domElement;
    const surface = this.container.parentElement || this.container;
    const pointers = new Map();
    let downX = 0, downY = 0, movedDist = 0, downTime = 0;
    let orbitDrag = false;
    let prevPinchDist = 0, prevPinchAngle = 0, prevMidX = 0, prevMidY = 0;
    // 接触速度采样：松手时按真实方向/力度甩出惯性
    let lastMoveT = 0;
    const panVel = { x: 0, z: 0 };
    let yawVelSample = 0, zoomVelSample = 0;
    let lastTap = { t: 0, x: 0, y: 0 };

    const resetPointers = () => {
      pointers.clear();
      orbitDrag = false;
      prevPinchDist = 0;
      this._dragging = false;
    };

    const softClamp = (v, lo, hi) => v < lo ? lo + (v - lo) * 0.32 : v > hi ? hi + (v - hi) * 0.32 : v;
    const panByScreenDelta = (dx, dy) => {
      const speed = 0.088 * this.zoomScale;
      const cos = Math.cos(this.camYaw), sin = Math.sin(this.camYaw);
      const wx = (-dx * cos - dy * sin) * speed;
      const wz = (-dy * cos + dx * sin) * speed;
      this.desiredTarget.x = softClamp(this.desiredTarget.x + wx, -80, 44);
      this.desiredTarget.z = softClamp(this.desiredTarget.z + wz, -40, 116);
      return { wx, wz };
    };

    surface.addEventListener('touchmove', (e) => {
      if (e.target && e.target.closest && e.target.closest('#map-fab-row')) return;
      e.preventDefault();
    }, { passive: false });

    surface.addEventListener('contextmenu', (e) => e.preventDefault());

    surface.addEventListener('pointerdown', (e) => {
      if (e.target && e.target.closest && e.target.closest('#map-fab-row')) return;
      this.wasDragging = false;
      this._dragging = true;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      lastMoveT = performance.now();
      panVel.x = 0; panVel.z = 0; yawVelSample = 0; zoomVelSample = 0;
      if (pointers.size === 1) {
        downX = e.clientX; downY = e.clientY; movedDist = 0;
        downTime = performance.now();
        orbitDrag = (e.button === 2 || e.shiftKey);
      } else if (pointers.size === 2) {
        const pts = [...pointers.values()];
        prevPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
        prevPinchAngle = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
        prevMidX = (pts[0].x + pts[1].x) * 0.5;
        prevMidY = (pts[0].y + pts[1].y) * 0.5;
        movedDist = 99;
        this.wasDragging = true;
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (!pointers.has(e.pointerId)) return;
      const prev = pointers.get(e.pointerId);
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const now = performance.now();
      const dt = Math.max(8, now - lastMoveT) / 1000;
      lastMoveT = now;

      if (pointers.size === 1) {
        movedDist += Math.hypot(dx, dy);
        if (movedDist > 8) this.wasDragging = true;
        if (orbitDrag) {
          const dYaw = -dx * 0.008;
          this.desiredYaw += dYaw;
          yawVelSample = yawVelSample * 0.6 + (dYaw / dt) * 0.4;
        } else {
          const { wx, wz } = panByScreenDelta(dx, dy);
          panVel.x = panVel.x * 0.55 + (wx / dt) * 0.45;
          panVel.z = panVel.z * 0.55 + (wz / dt) * 0.45;
        }
      } else if (pointers.size >= 2) {
        const pts = [...pointers.values()];
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
        const angle = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
        const midX = (pts[0].x + pts[1].x) * 0.5;
        const midY = (pts[0].y + pts[1].y) * 0.5;

        if (prevPinchDist > 0) {
          const ratio = prevPinchDist / dist;
          // 橡皮筋：允许暂时越过缩放上下限，松手弹簧拉回
          this.desiredZoom = Math.max(0.30, Math.min(2.35, this.desiredZoom * ratio));
          zoomVelSample = zoomVelSample * 0.6 + (Math.log(ratio) / dt) * 0.4;
          let dAngle = angle - prevPinchAngle;
          if (dAngle > Math.PI) dAngle -= Math.PI * 2;
          if (dAngle < -Math.PI) dAngle += Math.PI * 2;
          if (Math.abs(dAngle) < 0.35) {
            this.desiredYaw -= dAngle * 0.85;
            yawVelSample = yawVelSample * 0.6 + (-dAngle * 0.85 / dt) * 0.4;
          }
          const { wx, wz } = panByScreenDelta(midX - prevMidX, midY - prevMidY);
          panVel.x = panVel.x * 0.55 + (wx / dt) * 0.45;
          panVel.z = panVel.z * 0.55 + (wz / dt) * 0.45;
        }
        prevPinchDist = dist;
        prevPinchAngle = angle;
        prevMidX = midX;
        prevMidY = midY;
        this.wasDragging = true;
      }
    });

    const groundPointAt = (clientX, clientY) => {
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const o = this.raycaster.ray.origin, d = this.raycaster.ray.direction;
      if (Math.abs(d.y) < 1e-5) return null;
      const t = (0.12 - o.y) / d.y;
      if (t < 0) return null;
      return { x: o.x + d.x * t, z: o.z + d.z * t };
    };

    const onPointerEnd = (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);
      if (pointers.size < 2) prevPinchDist = 0;
      if (pointers.size === 0) {
        this._dragging = false;
        const wasTap = movedDist <= 8 && !orbitDrag && e.type === 'pointerup';
        orbitDrag = false;
        if (wasTap && e.target === dom) {
          const meta = this.pickClickMeta(e.clientX, e.clientY);
          if (meta && this.callbacks.onObjectClick) {
            this.callbacks.onObjectClick(meta);
          } else {
            // 点按地面：涟漪扩散（力度随按压时长）+ 附近市民受惊小跳 + 地标弹性脉冲
            const gp = groundPointAt(e.clientX, e.clientY);
            if (gp) {
              const press = Math.min(1, (performance.now() - downTime) / 450);
              const force = 0.7 + press * 0.9;
              this.spawnRipple(gp.x, gp.z, force);
              for (const c of this.citizens) {
                const d = Math.hypot(c.mesh.position.x - gp.x, c.mesh.position.z - gp.z);
                if (d < 4.2 && c.hopY === 0) c.hopV = (1 - d / 4.2) * 3.4 * force;
              }
              let best = null, bestD = 4.5;
              for (const [id, group] of Object.entries(this.districtMeshes)) {
                const d = Math.hypot(group.position.x - gp.x, group.position.z - gp.z);
                if (d < bestD) { bestD = d; best = id; }
              }
              if (best) this.pulseDistrict(best, force);
              // 双击：向点按处推近 / 拉远
              const now = performance.now();
              if (now - lastTap.t < 330 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 44) {
                this.desiredZoom = this.desiredZoom > 0.72 ? 0.55 : 0.96;
                this.desiredTarget.x = Math.max(-80, Math.min(44, gp.x));
                this.desiredTarget.z = Math.max(-40, Math.min(116, gp.z));
                lastTap.t = 0;
              } else {
                lastTap = { t: now, x: e.clientX, y: e.clientY };
              }
            }
          }
        } else if (this.wasDragging) {
          // 惯性滑行：按松手瞬间的方向与力度继续滑行，弹簧自然减速停稳
          const throwT = 0.36;
          this.desiredTarget.x = Math.max(-80, Math.min(44, this.desiredTarget.x + panVel.x * throwT));
          this.desiredTarget.z = Math.max(-40, Math.min(116, this.desiredTarget.z + panVel.z * throwT));
          this.desiredYaw += Math.max(-1.6, Math.min(1.6, yawVelSample * 0.30));
          this.desiredZoom = Math.max(0.42, Math.min(1.85,
            this.desiredZoom * Math.exp(Math.max(-0.5, Math.min(0.5, zoomVelSample * 0.14)))));
        }
        if (this.wasDragging) setTimeout(() => { this.wasDragging = false; }, 60);
      }
    };

    window.addEventListener('pointerup', onPointerEnd);
    window.addEventListener('pointercancel', resetPointers);
    window.addEventListener('blur', resetPointers);
    dom.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.zoomBy(e.deltaY * 0.0008);
    }, { passive: false });
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    this._watchFps(performance.now());
    if (this._softwareGL) {
      const now = performance.now();
      if (now - (this._lastFrame || 0) < 50) return;
      this._lastFrame = now;
    }
    const dt = Math.min(0.05, this.clock.getDelta());
    const t = this.clock.elapsedTime;
    const lerpAngle = (a, b, k) => {
      let d = (b - a) % (Math.PI * 2);
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      return a + d * k;
    };

    // 相机弹簧物理：拖动有延迟跟随，松手惯性滑行，停稳带极轻微过冲（自然而非机械）
    const steps = Math.max(1, Math.ceil(dt / 0.016));
    const sh = dt / steps;
    for (let i = 0; i < steps; i++) {
      this._targetVel.x += ((this.desiredTarget.x - this.camTarget.x) * 46 - this._targetVel.x * 13) * sh;
      this._targetVel.z += ((this.desiredTarget.z - this.camTarget.z) * 46 - this._targetVel.z * 13) * sh;
      this.camTarget.x += this._targetVel.x * sh;
      this.camTarget.z += this._targetVel.z * sh;
      this._yawVel += ((this.desiredYaw - this.camYaw) * 52 - this._yawVel * 14) * sh;
      this.camYaw += this._yawVel * sh;
      this._zoomVel += ((this.desiredZoom - this.zoomScale) * 56 - this._zoomVel * 14.5) * sh;
      this.zoomScale += this._zoomVel * sh;
    }
    this.zoomScale = Math.max(0.28, Math.min(2.5, this.zoomScale));

    const r = this.baseCamRadius * this.zoomScale;
    const hY = this.baseCamHeight * this.zoomScale;
    this._camOffsetVec.set(Math.sin(this.camYaw) * r, hY, Math.cos(this.camYaw) * r);
    this.camera.position.copy(this.camTarget).add(this._camOffsetVec);
    this.camera.lookAt(this.camTarget);
    this.updateSunShadow();

    // LED 巨幕/屏带呼吸发光：黄昏夜里更亮，白天保持清晰
    const ledBase = this._lightMode === 'twilight' ? 1.22
      : this._lightMode === 'sunset' ? 1.14
      : this._lightMode === 'dawn' ? 1.06 : 1.0;
    const showOn = performance.now() < this._lightShowUntil;
    if (showOn) {
      // 湘江灯光秀：霓虹/倒影/桥灯/巨幕同频闪烁变色
      const pulse = 0.72 + 0.28 * Math.sin(t * 7.5);
      const hue = [0xffd970, 0x7dd3fc, 0xff9ecb, 0xa7f3d0][Math.floor(t * 1.6) % 4];
      if (this.neonMats) this.neonMats.forEach(m => { m.opacity = pulse; });
      if (this.reflectMats) this.reflectMats.forEach(m => { m.opacity = Math.min(0.85, m.userData.base * 2.6 * pulse); });
      if (this.bridgeLampMat) this.bridgeLampMat.opacity = pulse;
      if (this.shoreLampMat) this.shoreLampMat.opacity = pulse;
      this.ledMats.forEach(m => m.color.setHex(hue).multiplyScalar(1.05 + 0.35 * pulse));
      this._lightShowWasOn = true;
    } else {
      if (this._lightShowWasOn) { // 灯光秀结束，恢复当前时段光影
        this._lightShowWasOn = false;
        if (this._lightMode) this.setLightingMode(this._lightMode);
      }
      const breathe = ledBase + (ledBase > 1 ? 0.07 * Math.sin(t * 1.9) : 0);
      this.ledMats.forEach(m => m.color.setScalar(breathe));
    }

    if (this._christmasTree) { // 圣诞树夜里亮灯呼吸，白天收敛
      const night = this._lightMode === 'twilight' ? 1 : this._lightMode === 'sunset' ? 0.65 : this._lightMode === 'dawn' ? 0.35 : 0.12;
      const tw = 0.88 + 0.12 * Math.sin(t * 3.1);
      if (this._christmasLightMat) this._christmasLightMat.color.setScalar((0.55 + 0.75 * night) * tw);
      if (this._christmasStarMat) this._christmasStarMat.color.setHex(0xffd94d).multiplyScalar(0.8 + 0.55 * night * (0.85 + 0.15 * Math.sin(t * 2.2)));
      if (this._christmasGlow) this._christmasGlow.intensity = 120 * night;
      if (this._christmasGlowMats) this._christmasGlowMats.forEach(m => { m.emissiveIntensity = 0.06 + 0.26 * night; });
      // 留言球光晕呼吸（夜里更亮）+ 挂球升起动画续帧
      if (this._christmasHaloMat) this._christmasHaloMat.opacity = (0.16 + 0.22 * night) * (0.8 + 0.2 * Math.sin(t * 2.6));
      if (this._christmasBallAnim?.size) this._layoutChristmasBalls(performance.now());
      if (this._changyaFlag) this._changyaFlag.rotation.y = Math.sin(t * 2.4) * 0.22;
    }
    // 环境动态：水流、树冠风摆
    if (this.waterTex) { this.waterTex.offset.x = t * 0.009; this.waterTex.offset.y = Math.sin(t*0.35)*0.012 + t*0.0028; }
    if (this._treeShader) this._treeShader.uniforms.uTime.value = t;
    this.updateWeatherFx(dt, t);

    // 沿原 116 单位循环道路，先求同向前车净距，再统一积分，避免首尾穿车。
    for (const c of this.cars) {
      let gap = 116;
      for (const other of this.cars) {
        if (other !== c && other.dir === c.dir) {
          gap = Math.min(gap, (116 + c.dir*(other.mesh.position.x-c.mesh.position.x)) % 116);
        }
      }
      const cruise = c.baseSpeed*(0.87 + 0.16*Math.sin(t*0.32+c.phase));
      const target = Math.min(cruise, Math.max(0,(gap-1.7)*0.89)); // 【样板】车长减半，跟车净距同步收
      c.curSpeed += THREE.MathUtils.clamp(target-c.curSpeed,-dt*3.6,dt*1.8);
      c.step = Math.min(c.curSpeed*dt, Math.max(0,gap-1.35));
    }
    for (const c of this.cars) {
      const x = (c.mesh.position.x + 74 + c.dir*c.step + 116) % 116 - 74;
      const {smoothstep, clamp} = THREE.MathUtils;
      const grade = smoothstep(x,-74,-66) * (1-smoothstep(x,-20,-12));
      const axisZ = -7.6 + 0.048*clamp(x+43,-23,23);
      c.mesh.position.set(x,0.14+grade*0.83,axisZ+c.lane);
      const yaw = 0.048*(smoothstep(x,-67,-65)-smoothstep(x,-21,-19));
      const pitch = 0.104*(smoothstep(x,-74,-73)-smoothstep(x,-67,-66)-smoothstep(x,-20,-19)+smoothstep(x,-13,-12));
      const bank = 0.009*(Math.max(0,1-Math.abs(x+66))-Math.max(0,1-Math.abs(x+20)));
      c.mesh.rotation.set(bank*c.dir, (c.dir < 0 ? Math.PI : 0)-yaw, pitch*c.dir, 'YZX');
      for (const wh of c.wheels) wh.rotation.z -= c.step/0.075; // 【样板】轮径随车身缩放
    }
    for (const b of this.boats) {
      const p = b.mesh.position;
      p.z += b.dir*b.speed*dt;
      if (p.z > 52) p.z = -38;
      if (p.z < -38) p.z = 52;
      p.y = -0.4 + Math.sin(t*0.9+b.phase)*0.016;
      b.mesh.rotation.x = Math.sin(t*0.8+b.phase)*0.009;
      b.mesh.rotation.z = Math.sin(t*0.63+b.phase*1.4)*0.018;
      b.wake.position.z = p.z-b.dir*2;
      const wave = Math.sin(t*1.7+b.phase);
      b.wake.scale.set(1+0.075*wave,1,1+0.046*Math.cos(t*1.1+b.phase));
      b.wake.material.opacity = (this._lightMode === 'twilight' ? 0.19 : 0.48) + 0.04*wave;
    }
    this._updateAirship(dt, t);
    this.clouds.forEach((cl, i) => {
      cl.position.x += dt * (0.45 + i * 0.07);
      cl.position.y += Math.sin(t * 0.11 + i * 1.9) * dt * 0.12;
      if (cl.position.x > 85) cl.position.x = -95;
    });

    // 玩家：加速度/刹车距离驱动的走路（起步渐快、到点渐停、转身平滑）
    if (this.playerSim) {
      const pos = this.playerSim.position;
      const dx = this.playerTarget.x - pos.x, dz = this.playerTarget.z - pos.z;
      const dist = Math.hypot(dx, dz);
      const wantSpeed = Math.min(3.6, dist * 2.4);
      const dvx = dist > 0.01 ? dx / dist * wantSpeed : 0;
      const dvz = dist > 0.01 ? dz / dist * wantSpeed : 0;
      const k = Math.min(1, dt * 5.2);
      this._playerVel.x += (dvx - this._playerVel.x) * k;
      this._playerVel.z += (dvz - this._playerVel.z) * k;
      pos.x += this._playerVel.x * dt;
      pos.z += this._playerVel.z * dt;
      const speed = Math.hypot(this._playerVel.x, this._playerVel.z);
      if (speed > 0.18) {
        this._playerHeading = lerpAngle(this._playerHeading, Math.atan2(this._playerVel.x, this._playerVel.z), Math.min(1, dt * 9));
      }
      this.playerSim.rotation.y = this._playerHeading;
      this._playerWalk = (this._playerWalk || 0) + dt * speed * 3.6;
      const bob = this.animateSimWalk(this.playerSim, speed, this._playerWalk);
      pos.y = 0.15 + bob;
      const cry = this.playerSim.userData.crystal;
      if (cry) { cry.rotation.y = t * 2.2; cry.position.y = 2.55 + Math.sin(t * 3.2) * 0.11; }
    }

    // 市民：寻路漫步（选点→转向加速→到达停顿），被点按涟漪惊到会小跳
    this.citizens.forEach(c => {
      const pos = c.mesh.position;
      if (c.pause > 0) {
        c.pause -= dt;
        c.vel.multiplyScalar(Math.max(0, 1 - dt * 6));
        if (c.pause <= 0) {
          const a = Math.random() * Math.PI * 2, rad = 2.5 + Math.random() * 5.5;
          c.wp.set(Math.max(-0.25, Math.min(0.55, c.baseX + Math.cos(a) * rad * 0.12)), 0.15, Math.max(11.5, Math.min(39, c.baseZ + Math.sin(a) * rad)));
        }
      } else {
        const dx = c.wp.x - pos.x, dz = c.wp.z - pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.45) { c.pause = 1.2 + Math.random() * 3.2; }
        const want = Math.min(1.55, dist * 1.5);
        const dvx = dist > 0.01 ? dx / dist * want : 0;
        const dvz = dist > 0.01 ? dz / dist * want : 0;
        const k = Math.min(1, dt * 3.4);
        c.vel.x += (dvx - c.vel.x) * k;
        c.vel.z += (dvz - c.vel.z) * k;
      }
      pos.x += c.vel.x * dt;
      pos.z += c.vel.z * dt;
      const speed = Math.hypot(c.vel.x, c.vel.z);
      let lean = 0;
      if (speed > 0.15) {
        const targetHeading = Math.atan2(c.vel.x, c.vel.z);
        const before = c.heading;
        c.heading = lerpAngle(c.heading, targetHeading, Math.min(1, dt * 6.5));
        lean = Math.max(-0.09, Math.min(0.09, (before - c.heading) * 0.35));
      }
      c.mesh.rotation.y = c.heading;
      c.walkPhase += dt * speed * 3.8;
      const bob = this.animateSimWalk(c.mesh, speed, c.walkPhase, lean);
      if (c.hopV > 0 || c.hopY > 0) {
        c.hopV -= 21 * dt;
        c.hopY += c.hopV * dt;
        if (c.hopY <= 0) { c.hopY = 0; c.hopV = 0; }
        c.mesh.userData.legs[0].rotation.x = -0.55;
        c.mesh.userData.legs[1].rotation.x = 0.35;
        c.mesh.userData.arms[0].rotation.x = -1.5;
        c.mesh.userData.arms[1].rotation.x = -1.5;
      }
      pos.y = 0.15 + bob + c.hopY;
    });

    // 联机真人：弹簧跟随网络位置（带惯性，不瞬移不抖动）
    for (const rp of this.remotePlayers.values()) {
      const pos = rp.mesh.position;
      rp.vel.x += ((rp.target.x - pos.x) * 16 - rp.vel.x * 7.5) * dt;
      rp.vel.z += ((rp.target.z - pos.z) * 16 - rp.vel.z * 7.5) * dt;
      pos.x += rp.vel.x * dt;
      pos.z += rp.vel.z * dt;
      const speed = Math.hypot(rp.vel.x, rp.vel.z);
      if (speed > 0.2) {
        rp.heading = lerpAngle(rp.heading, Math.atan2(rp.vel.x, rp.vel.z), Math.min(1, dt * 8));
      }
      rp.mesh.rotation.y = rp.heading;
      rp.walkPhase += dt * speed * 3.6;
      pos.y = 0.15 + this.animateSimWalk(rp.mesh, speed, rp.walkPhase);
      if (rp.mesh.userData.crystal) rp.mesh.userData.crystal.rotation.y = t * 2.4;
    }

    // 地标弹性脉冲弹簧
    for (const [id, p] of Object.entries(this._districtPulse)) {
      const group = this.districtMeshes[id];
      if (!group) { delete this._districtPulse[id]; continue; }
      p.v += (-130 * p.x - 11.5 * p.v) * dt;
      p.x += p.v * dt;
      group.scale.setScalar(p.base * (1 + p.x * 0.05));
      if (Math.abs(p.x) < 0.004 && Math.abs(p.v) < 0.02) {
        group.scale.setScalar(p.base);
        delete this._districtPulse[id];
      }
    }
    // 点按涟漪扩散消散
    for (let i = this._ripples.length - 1; i >= 0; i--) {
      const rp = this._ripples[i];
      rp.t += dt;
      const life = 0.95;
      const s = 1 + rp.t * rp.force * 6.5;
      rp.mesh.scale.set(s, 1, s);
      rp.mesh.material.opacity = 0.55 * Math.max(0, 1 - rp.t / life);
      if (rp.t >= life) {
        this.scene.remove(rp.mesh);
        rp.mesh.material.dispose();
        this._ripples.splice(i, 1);
      }
    }

    this._r3People();
    // 阴影隔帧刷新：桌面每帧，手机精细档隔 1 帧、流畅档隔 2 帧（移动小物件影子滞后肉眼难辨）
    if (this.renderer.shadowMap.enabled && this.sun.castShadow) {
      const every = !this.isMobile ? 1 : (this._quality >= 1 ? 3 : 2);
      if (this._shadowForce || (++this._shadowFrame % every) === 0) {
        this.renderer.shadowMap.needsUpdate = true;
        this._shadowForce = false;
      }
    }
    // 多通道渲染：MSAA 离屏（含深度）→ 合成 Shader；无 WebGL2 时直出
    if (this.post) {
      this.post.uniforms.time.value = t;
      this.renderer.setRenderTarget(this.post.rt);
      this.renderer.render(this.scene, this.camera);
      this.renderer.setRenderTarget(null);
      this.renderer.render(this.post.scene, this.post.cam);
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const v = this._projVec;
    const nowMs0 = performance.now();
    const occCheck = nowMs0 - (this._pinOccAt || 0) > (this.isMobile ? 300 : 180); // 遮挡判定节流，拖动不卡
    if (occCheck) this._pinOccAt = nowMs0;
    const camDir = this._camDirVec || (this._camDirVec = new THREE.Vector3());
    this.camera.getWorldDirection(camDir);
    const lc = this._lastPinCam || (this._lastPinCam = { x: 1e9, z: 0, yaw: 0, zoom: 0 });
    const camMoved = Math.abs(this.camTarget.x - lc.x) + Math.abs(this.camTarget.z - lc.z) > 0.004
      || Math.abs(this.camYaw - lc.yaw) > 0.0006 || Math.abs(this.zoomScale - lc.zoom) > 0.0006;
    lc.x = this.camTarget.x; lc.z = this.camTarget.z; lc.yaw = this.camYaw; lc.zoom = this.zoomScale;
    const pinsDue = (camMoved && nowMs0 - (this._pinDomAt || 0) > (this.isMobile ? 50 : 0)) || nowMs0 - (this._pinDomAt || 0) > 300;
    if (pinsDue) { this._pinDomAt = nowMs0;
    for (const p of this.pinAnchors) {
      if (!p.el) continue;
      v.set(p.x, p.y, p.z).project(this.camera);
      const sx = (v.x * 0.5 + 0.5) * w;
      const sy = (-v.y * 0.5 + 0.5) * h;
      const inFront = (p.x - this.camera.position.x) * camDir.x + (p.y - this.camera.position.y) * camDir.y + (p.z - this.camera.position.z) * camDir.z > 0;
      const visible = inFront && v.z <= 1 && sx > -80 && sx < w + 80 && sy > -80 && sy < h + 80;
      p.sx = sx; p.sy = sy; p.behind = !inFront; p.onScreen = visible;
      if (!visible) {
        if (p._vis !== false) { p.el.style.visibility = 'hidden'; p._vis = false; }
        continue;
      }
      if (occCheck) {
        const occ = this._anchorOccluded(p.x, p.y, p.z);
        if (occ !== p._occ) { p._occ = occ; p.el.classList.toggle('pin-occluded', occ); }
      }
      if (p._vis !== true) { p.el.style.visibility = 'visible'; p._vis = true; }
      if (Math.abs(sx - (p._lsx ?? -999)) > 0.4 || Math.abs(sy - (p._lsy ?? -999)) > 0.4) {
        p._lsx = sx; p._lsy = sy;
        p.el.style.transform = `translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0) translate(-50%,-100%)`;
      }
    }
    } // pinsDue
    for (const rp of this.remotePlayers.values()) {
      if (!rp.el) continue;
      v.set(rp.mesh.position.x, 2.08, rp.mesh.position.z).project(this.camera);
      const sx = (v.x * 0.5 + 0.5) * w;
      const sy = (-v.y * 0.5 + 0.5) * h;
      const inFront = (rp.mesh.position.x - this.camera.position.x) * camDir.x + (2.08 - this.camera.position.y) * camDir.y + (rp.mesh.position.z - this.camera.position.z) * camDir.z > 0;
      let visible = inFront && v.z <= 1 && sx > -80 && sx < w + 80 && sy > -80 && sy < h + 80;
      if (visible && occCheck) rp._occ = this._anchorOccluded(rp.mesh.position.x, 1.5, rp.mesh.position.z);
      if (rp._occ) visible = false; // 真人在楼后：标签隐藏，不穿楼显示
      if (!visible) {
        if (rp._vis !== false) { rp.el.style.visibility = 'hidden'; rp._vis = false; }
        continue;
      }
      if (rp._vis !== true) { rp.el.style.visibility = 'visible'; rp._vis = true; }
      if (Math.abs(sx - (rp._lsx ?? -999)) > 0.4 || Math.abs(sy - (rp._lsy ?? -999)) > 0.4) {
        rp._lsx = sx; rp._lsy = sy;
        rp.el.style.transform = `translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0) translate(-50%,-100%)`;
      }
    }
    // 远景剔除（节流）：离镜头焦点太远的动态小物件不绘制
    if (nowMs0 - (this._cullAt || 0) > 400) {
      this._cullAt = nowMs0;
      const fx = this.camTarget.x, fz = this.camTarget.z;
      const cullK = this.isMobile ? 0.60 : 1;
      const cull = (mesh, r) => { if (mesh) mesh.visible = Math.hypot(mesh.position.x - fx, mesh.position.z - fz) < r * cullK; };
      this.citizens.forEach(c => cull(c.mesh, 85));
      this.cars.forEach(c => cull(c.mesh, 110));
      this.boats.forEach(b => cull(b.mesh, 130));
      this.clouds.forEach(c => cull(c, 170));
      if (this._changyaSchool) cull(this._changyaSchool.group, 120);
    }
    // 圣诞树留言球名字标签（面向镜头、防重叠、远处隐藏）
    if (pinsDue || this._christmasBallAnim?.size) this._updateChristmasLabels(w, h, performance.now());
    // 表情气泡：跟随玩家头顶上浮消散
    const nowMs = performance.now();
    for (let i = this.emoteBubbles.length - 1; i >= 0; i--) {
      const b = this.emoteBubbles[i];
      const age = (nowMs - b.born) / 2600;
      if (age >= 1) { b.el.remove(); this.emoteBubbles.splice(i, 1); continue; }
      const p = b.getPos() || { x: 0, z: 0 };
      v.set(p.x, 2.30 + age * 0.9, p.z).project(this.camera);
      const sx = (v.x * 0.5 + 0.5) * w;
      const sy = (-v.y * 0.5 + 0.5) * h;
      b.el.style.opacity = String(age < 0.75 ? 1 : 1 - (age - 0.75) / 0.25);
      b.el.style.visibility = v.z <= 1 ? 'visible' : 'hidden';
      b.el.style.transform = `translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0) translate(-50%,-100%) scale(${1 + 0.12 * Math.sin(age * Math.PI)})`;
    }
  }
}

// R3 | 以下仅创建绘制数据，不向碰撞、拾取、路线或地标遮挡表注册对象。
function r3Fixed(obj) {
  obj.updateMatrix(); obj.matrixAutoUpdate = false;
  return obj;
}

// 市民仍由原来的根节点、肩、髋驱动。两种几何按可见部件紧凑写入，无逐帧克隆。
function r3Crowd(world) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.83 });
  const batches = [new THREE.BoxGeometry(), new THREE.SphereGeometry(1, 9, 6)].map(geo => {
    const mesh = new THREE.InstancedMesh(geo, mat, 192);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.setColorAt(0, new THREE.Color());
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0; mesh.frustumCulled = false;
    world.scene.add(r3Fixed(mesh)); return mesh;
  });
  const people = [], temp = new THREE.Object3D(), matrix = new THREE.Matrix4();
  world._r3People = () => {
    const reduced = world.isMobile || world._softwareGL || world._quality > 0;
    const radius = world._quality === 2 ? 10 : reduced ? 19 : 38;
    batches[0].count = batches[1].count = 0;
    for (let i = 0; i < people.length; i++) {
      const { root, parts, nearCount } = people[i];
      if (!root.visible) continue;
      const x = root.position.x - world.camTarget.x, z = root.position.z - world.camTarget.z;
      const d2 = x*x + z*z;
      if (d2 > 85*85) continue;
      root.updateMatrixWorld(true);
      const end = d2 < radius*radius ? parts.length : nearCount;
      for (let j = 0; j < end; j++) {
        const p = parts[j], b = p.batch;
        matrix.multiplyMatrices(p.joint.matrixWorld, p.local);
        b.setMatrixAt(b.count, matrix); b.setColorAt(b.count++, p.color);
      }
    }
    for (let j = 0; j < 2; j++) {
      const b = batches[j]; b.visible = b.count > 0;
      if (b.visible) { b.instanceMatrix.needsUpdate = true; b.instanceColor.needsUpdate = true; }
    }
  };
  return (shirt, i, skin) => {
    const root = new THREE.Group(), parts = [];
    const joint = (parent, x, y, z) => {
      const o = new THREE.Group(); o.position.set(x,y,z); parent.add(o); return o;
    };
    const body = joint(root,0,0,0);
    const width = [1.04,.86,.95,1.14,.91,1.08][i];
    body.scale.set(width,[1.07,.94,1.02,.89,1.1,.98][i],width);
    body.rotation.y = [.05,-.08,.12,-.04,.03,-.1][i];
    const face = joint(body,0,1.84,0); face.rotation.y = [-.21,.08,.32,-.18,.15,-.07][i];
    const part = (j,c,x,y,z,w,h,d,round=0,tilt=0) => {
      temp.position.set(x,y,z); temp.scale.set(w,h,d); temp.rotation.set(0,0,tilt); temp.updateMatrix();
      parts.push({ joint:j, color:new THREE.Color(c), local:temp.matrix.clone(), batch:batches[round] });
    };
    const hair = [0x302420,0x683c2b,0x1d2030,0x383031,0x251e1c,0x63564b][i];
    const pants = [0x243a51,0xd8c7ab,0x453344,0x344940,0x344161,0x735041][i];
    const shoes = [0x773f2a,0xf6efde,0x332739,0x273036,0xe9ad50,0xb6553d][i];
    const accent = [0x244653,0xb34e33,0xf4cc93,0xf2d39e,0x992e35,0x283348][i];
    const legs = [], arms = [];
    for (const s of [-1,1]) {
      const hip = joint(body,s*.15,.8,0), arm = joint(body,s*.39,1.48,0);
      legs.push(hip); arms.push(arm); arm.rotation.z = s*.10;
      part(hip,pants,0,-.35,0,.225,.71,.235);
      part(hip,shoes,0,-.72,.05,.24,.13,.36);
      part(arm,shirt,0,-.25,0,.17,.56,.2);
      part(arm,skin,0,-.59,0,.088,.12,.094,1);
    }
    Object.assign(root.userData,{ legs,arms, cadence:[.89,1.12,1.03,.93,1.16,.98][i], stride:[1.12,.85,.96,.87,1.05,.93][i], carry:i%3 });
    part(body,shirt,0,1.18,0,.675,.82,.406);
    part(face,skin,0,0,0,.26,.294,.253,1);
    part(face,hair,0,.14,-.045,.28,.194,.267,1);
    const nearCount = parts.length;
    for (const s of [-1,1]) {
      part(face,0x271f1c,s*.098,.002,.235,.022,.029,.014,1);
      part(face,skin,s*.25,-.012,0,.04,.065,.048,1);
      part(legs[s>0?1:0],0xede6d9,0,-.778,.052,.246,.032,.37);
      part(body,accent,.11*s,1.54,.209,.18,.055,.024,0,s*.43);
    }
    part(body,pants,0,.82,0,.684,.064,.415);
    if (i===0 || i===4) {
      part(face,accent,0,.234,0,.294,.145,.29,1);
      part(face,accent,0,.167,.22,.42,.034,.31);
    } else if (i===1 || i===2) {
      part(face,hair,0,-.035,-.181,.273,i===1?.32:.23,.154,1);
      part(face,hair,.07,i===1?.298:.04,-.21,.135,.145,.132,1);
    } else part(face,hair,-.12,.117,.119,.148,.109,.134,1,-.4);
    if (i%3===0) {
      part(body,accent,0,1.23,-.304,.52,.605,.254);
      part(body,pants,0,1.105,-.44,.404,.22,.066);
      for (const s of [-1,1]) part(body,accent,s*.248,1.317,.214,.058,.568,.032);
    } else if (i%3===1) {
      for (const s of [-1,1]) part(arms[1],pants,0,-.721,s*.074,.028,.223,.024);
      part(arms[1],accent,0,-.97,0,.216,.335,.394);
      part(arms[1],0xffe6b3,.11,-.96,0,.014,.073,.22);
    } else {
      part(arms[1],0x1e2831,0,-.68,.095,.154,.046,.263);
      part(arms[1],0x75b3cb,0,-.706,.095,.131,.009,.22);
    }
    people.push({root,parts,nearCount}); return root;
  };
}

// 静态工具：同一父节点内的构件只提交一批，所有颜色均为实例色。
function r3Kit(world, parent) {
  world._r3Cube ||= new THREE.BoxGeometry();
  world._r3Metal ||= new THREE.MeshStandardMaterial({roughness:.56,metalness:.22});
  world._r3Light ||= new THREE.MeshBasicMaterial();
  const temp = new THREE.Object3D(), color = new THREE.Color();
  const solid = [], glow = [], up = new THREE.Vector3(0,1,0), delta = new THREE.Vector3();
  const save = (c,lit) => { temp.updateMatrix(); (lit ? glow : solid).push([temp.matrix.clone(),c]); };
  const box = (x,y,z,w,h,d,c,ry=0,lit=false) => {
    temp.position.set(x,y,z); temp.rotation.set(0,ry,0); temp.scale.set(w,h,d); save(c,lit);
  };
  const beam = (a,b,r,c,lit=false) => {
    delta.subVectors(b,a); temp.scale.set(r,delta.length()+r*.35,r);
    temp.position.lerpVectors(a,b,.5); temp.quaternion.setFromUnitVectors(up,delta.normalize()); save(c,lit);
  };
  const finish = () => {
    for (const list of [solid,glow]) {
      if (!list.length) continue;
      const m = new THREE.InstancedMesh(world._r3Cube,list===solid ? world._r3Metal : world._r3Light,list.length);
      list.forEach(([matrix,c],i)=>{ m.setMatrixAt(i,matrix); m.setColorAt(i,color.set(c)); });
      parent.add(r3Fixed(m));
    }
    r3Lighting(world);
  };
  return {box,beam,finish};
}
function r3Lighting(world) {
  const evening = world._lightMode==='twilight' ? 1 : world._lightMode==='sunset' ? .64 : world._lightMode==='dawn' ? .25 : 0;
  if (world._r3Light) world._r3Light.color.setScalar(.48+evening*.48);
  if (world._r3Shops) world._r3Shops.color.setScalar(.98-evening*.19);
  if (world._r3Windows) world._r3Windows.color.setScalar(.63+evening*.32);
  if (world._r3Materials) for (const [m,level] of world._r3Materials) m.emissiveIntensity = evening*level;
}
function r3Map(canvas,world) {
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(world.isMobile ? 2 : 4,world.renderer.capabilities.getMaxAnisotropy()); return tex;
}
// 图集在初始化时一次烘焙。玻璃的反射和透视商品层在 Canvas 合成，避免多层透明排序。
function r3Shops(world,words,palette,signs) {
  const small = world.isMobile || world._softwareGL || world._quality>0;
  const atlas = document.createElement('canvas'); atlas.width=atlas.height=small?1024:2048;
  const g = atlas.getContext('2d'); g.scale(atlas.width/2048,atlas.height/2048);
  const goods = ['招牌湘菜','桂花乌龙','鲜汤米粉','今日鲜食','秋日新款','手冲咖啡','新书上架','花艺定制'];
  const panes=[],boards=[],kit=r3Kit(world,world.scene);
  const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const text=(t,x,y,s,c)=>{g.font=`bold ${s}px "PingFang SC", "Microsoft YaHei", sans-serif`; g.fillStyle=c; g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y);};
  const plane=(out,i,x,y,z,ry,w,h,sign)=>{
    const geo=new THREE.PlaneGeometry(w,h), uv=geo.attributes.uv;
    for(let n=0;n<4;n++) uv.setXY(n,(i%4*512+4+504*uv.getX(n))/2048,1-(Math.floor(i/4)*1024+(sign?4:324)+(sign?312:696)*(1-uv.getY(n)))/2048);
    if(sign) geo.rotateX(-.42);
    geo.rotateY(ry).translate(x,y,z); out.push(geo);
  };
  signs.forEach((list,i)=>{
    const [base,ink]=palette[i]; g.save();g.translate(i%4*512,Math.floor(i/4)*1024);
    rect(base,0,0,512,320); rect(ink,15,34,482,252);rect(base,19,39,474,242);
    g.save();g.scale(1,1.65);text(words[i],256,98,86,ink);g.restore();
    rect('#392c29',0,320,512,704);
    g.translate(0,320); g.scale(1,2);
    const wall=g.createLinearGradient(0,0,0,352);wall.addColorStop(0,'#563d32');wall.addColorStop(.35,'#efbf81');wall.addColorStop(1,'#694a39');rect(wall,0,0,512,352);
    for(let j=0;j<4;j++){
      const x=54+j*135;rect('#34292a',x,0,3,42);rect('#fff1bb',x-23,42,49,9);
      const halo=g.createRadialGradient(x,52,0,x,52,74);halo.addColorStop(0,'#ffe49ec9');halo.addColorStop(1,'#ffba6400');rect(halo,x-75,0,150,128);
    }
    if(i===4){
      rect('#594139',18,96,476,7);
      for(let j=0;j<6;j++) {g.save();g.translate(53+78*j,123);g.fillStyle=[ink,'#224153',base][j%3];g.beginPath();g.moveTo(-14,0);g.lineTo(-36,24);g.lineTo(-22,49);g.lineTo(-19,41);g.lineTo(-22,121);g.lineTo(23,121);g.lineTo(19,42);g.lineTo(25,49);g.lineTo(36,22);g.lineTo(13,0);g.fill();rect('#4e3421',-2,-23,4,28);g.restore();}
    }else{
      for(let row=0;row<3;row++){
        const y=153+row*64;rect('#593d32',20,y,475,11);
        for(let j=0;j<21;j++){
          const x=25+j*22,h=20+(j*17+i*13+row*9)%34;
          const c=[ink,base,'#b94d35','#e6b154','#374947'][(i+j+row)%5];
          if(i===7){rect('#374b31',x,y-h,7,h);rect(c,x-6,y-h,21,17);}
          else if(i===6) rect(c,x,y-h,18,h);
          else if(i===1||i===3||i===5){rect(c,x,y-h,15,h);rect(c,x+4,y-h-7,8,8);rect(ink,x,y-h*.6,15,7);}
          else if(!(j%3)){rect('#e7c9a1',x,y-13,41,13);rect('#8d3923',x+5,y-20,30,7);}
        }
      }
    }
    rect('#31272a',0,293,512,59);rect(base,19,122,121,141);rect(ink,25,130,109,85);text(goods[i].slice(0,2),80,173,36,base);text(goods[i],80,239,23,ink);
    rect('#23557838',0,0,512,352);g.transform(1,0,-.44,1,0,0);rect('#c0e4ff38',222,0,68,352);rect('#ffffff26',303,0,13,352);rect('#bedcf333',485,0,99,352);g.restore();
    list.forEach(([x,y,z,ry,w])=>{
      plane(boards,i,x,y+.04,z,ry,w,.56,true);
      plane(panes,i,x,.38,z,ry,w,.52,false);
      const s=Math.sin(ry),c=Math.cos(ry);
      const bar=(u,v,f,a,b,d,color,lit=false)=>kit.box(x+c*u+s*f,v,z-s*u+c*f,a,b,d,color,ry,lit);
      for(const u of [-.49,-.12,.15,.49]) bar(u*w,.52,.02,.031,.8,.054,0x30383d);
      bar(0,.776,0,w,.27,.038,0x253743);
      bar(0,.65,.027,w,.033,.048,0xc99457);
      bar(.103*w,.397,.066,.019,.162,.032,0xf4ca87);
      bar(0,.944,.297,w*.98,.028,.028,ink,true);
      if(!small) for(let j=-3;j<=3;j++)bar(j*w*.14,.999,.133,w*.066,.027,.35,ink);
    });
  });
  const map=r3Map(atlas,world);
  for(const list of [boards,panes]) if(list.length){
    const mat=new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide});
    if(list===boards) world._r3Shops=mat; else world._r3Windows=mat;
    world.scene.add(r3Fixed(new THREE.Mesh(mergeGeometries(list),mat)));
    list.forEach(p=>p.dispose());
  }
  kit.finish();
}

function r3Landmark(world,id,model) {
  if (id!=='ifs' && id!=='xihu') return;
  const tower=id==='ifs';
  // 未知替换模型保留热插拔能力，不盲贴原版装饰。
  if(!model.getObjectByName(tower?'T1_Lower':'Roof_3')) return;
  const kit=r3Kit(world,model), reduced=world.isMobile || world._softwareGL || world._quality>0;
  const materials=world._r3Materials ||= new Map();
  const levels={IFS_TopGold:.33,IFS_CornerLED:.36,IFS_LedDash:.42,IFS_GoldRib:.18,DF_WarmWin:.69,DF_Gold:.38,DF_Vermilion:.12,DF_Wall:.15,DF_Stone:.045,DF_TileRoof:.055};
  model.traverse(m=>{
    if(!m.isMesh) return;
    const material=m.material;
    if(material.emissive && levels[material.name]!=null){
      material.emissive.setHex(0xffa04a); materials.set(material,levels[material.name]);
    }
    if(material.name==='IFS_Glass'){material.roughness=.27;material.metalness=.42;material.color.setHex(0x5587a5);}
    r3Fixed(m);
  });
  const side=(k,cx,cz)=>{
    const ry=k*Math.PI/2, s=Math.sin(ry),c=Math.cos(ry);
    const point=(u,y,v)=>new THREE.Vector3(cx+c*u+s*v,y,cz-s*u+c*v);
    const box=(u,y,v,w,h,d,col,lit=false)=>kit.box(cx+c*u+s*v,y,cz-s*u+c*v,w,h,d,col,ry,lit);
    return {point,box};
  };
  if(tower){
    for(const name of ['T1_Lower','T1_Mid','T1_Crown','T2_Lower','T2_Upper']){
      const panel=model.getObjectByName(name); if(!panel?.geometry) continue;
      panel.geometry.computeBoundingBox(); const {min,max}=panel.geometry.boundingBox;
      const crown=/Crown|Upper/.test(name), height=max.y-min.y;
      for(let k=0;k<4;k++){
        const {box}=side(k,(min.x+max.x)/2,(min.z+max.z)/2);
        const w=k%2?max.z-min.z:max.x-min.x, depth=(k%2?max.x-min.x:max.z-min.z)/2;
        const n=reduced?6:10;
        for(let j=0;j<=n;j++) box(w*(j/n-.5),(min.y+max.y)/2,depth+.012,.021,height,.033,crown?0xf2c480:0x9db7c2,crown && j%2===0);
        for(let j=1;j<height/(reduced?.92:.56);j++){
          const y=min.y+j*(reduced?.92:.56);
          box(0,y,depth+.009,w,.038,.028,0x29485e);
          if(j%3!==k%3)box(w*((j*7+k*3)%9-4)/12,y-.11,depth+.007,w*.19,.119,.012,(j+k)%3?0xffd799:0xa6d6f0,true);
        }
        if(crown)box(0,max.y-.19,depth+.028,w,.054,.051,0xffc571,true);
      }
    }
    for(const k of [0,2]){
      const {box}=side(k,0,0);
      for(let j=-5;j<=5;j+=2){
        box(j,.79,3.114,1.8,.99,.026,0x234257);
        for(const u of [-.86,-.33,0,.33,.86])box(j+u,.79,3.15,.043,.99,.053,0xb79965);
        box(j,1.24,3.17,1.76,.048,.06,0xffd297,true);
        if(Math.abs(j)===1){box(j,1.31,3.24,1.91,.075,.31,0xb9b6a8);box(j,1.295,3.399,1.9,.032,.021,0xffe4af,true);}
      }
      box(0,3.37,3.34,13.85,.032,.024,0x83c4ef,true);
    }
  } else {
    const red=0x8f271d, gold=0xf2ae50;
    for(let k=0;k<4;k++){
      const {point,box}=side(k,0,0);
      box(0,.401,2.194,4.4,.064,.038,0xd6bd99);
      for(let a=-4;a<=4;a++) if(k!==0||Math.abs(a)>1)box(a*.45,.212,2.204,.019,.32,.018,0x796a59);
      for(let l=0;l<4;l++){
        const y=[1.70,2.86,3.96,5][l], e=2.05-l*.22, rail=e-.395, floor=[1.01,2.23,3.39,4.49][l];
        box(0,floor+.164,rail,2*rail,.042,.048,red);
        const n=reduced?6:10;
        for(let j=0;j<n;j++)box(rail*(2*j/n-1),floor+.091,rail,.036,.192,.036,red);
        for(const u of [-.8,-.4,0,.4,.8]) {
          box(u*rail,(floor+y)/2,rail-.14,.061,y-floor,.061,red);
          box(u*rail,y-.066,rail-.14,.132,.075,.127,gold);
        }
        for(const s of [-1,1]){
          kit.beam(point(0,y,e),point(s*e,y+.24,e),.044,gold,true);
          const u=s*rail*.86;
          box(u,y-.024,rail,.019,.262,.019,red);
          box(u,y-.201,rail,.137,.19,.137,0xff592a,true);
          for(const v of [-.10,.10]) box(u,y-.201+v,rail,.104,.027,.104,gold,true);
          box(u,y-.365,rail,.022,.12,.022,red);
        }
        // 四段瓦坡与 GLB 的环形顶点吻合，中心低、翼角高。
        const mid=l===3?[0,.093,.273,.512,.8]:[0,.061,.178,.333,.52];
        const edge=[.24,.127,.052,.011,0], count=reduced?3:7;
        for(let j=-count+1;j<=count;j++){
          const t=j/count; let prev;
          for(let a=0;a<=4;a++){
            const radius=e*(1-a*.22);
            const p=point(t*radius,y+mid[a]+edge[a]*Math.abs(t)+.014,radius);
            if(prev)kit.beam(prev,p,j===count?.054:.024,j===count?0xbe8544:0x40505b);
            prev=p;
          }
        }
      }
    }
    const c=document.createElement('canvas');c.width=512;c.height=144;
    const g=c.getContext('2d');g.fillStyle='#242224';g.fillRect(0,0,512,144);g.strokeStyle='#bc904c';g.lineWidth=7;g.strokeRect(7,7,498,130);
    g.font='bold 96px KaiTi,serif';g.textAlign='center';g.fillStyle='#ffd583';g.fillText('杜甫江阁',256,104);
    const plaque=new THREE.Mesh(new THREE.PlaneGeometry(1.12,.315),new THREE.MeshBasicMaterial({map:r3Map(c,world)}));
    plaque.position.set(0,1.49,1.67);model.add(r3Fixed(plaque));
  }
  kit.finish();
}

function r3Wear(world){
  if(world._r3Wear) return world._r3Wear;
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=512;
  const g=canvas.getContext('2d');g.fillStyle='#f4f2e8';g.fillRect(0,0,128,512);
  for(let i=1;i<=740;i++){
    const x=(i*73)%128,y=(i*i*11+i*23)%511;
    g.fillStyle=i%5?'#907f7440':'#5b5d5a85';g.fillRect(x,y,1+i%5,1+i%3);
    g.clearRect(i%2?0:128-i%9,y,i%9,i%6);
  }
  return world._r3Wear=r3Map(canvas,world);
}
