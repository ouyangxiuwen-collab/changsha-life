# 《长沙人生 · Changsha Atlas》项目交接与 AI 优化指南

## 1. 项目定位与核心目标
- **产品形态**：1:1 真实 3D 长沙五一广场城市生活模拟游戏（Web H5 联机版 + 原生微信小游戏版 `minigame/`）。
- **视觉对标**：**Sydney Atlas**（100% 1:1 纯线性 OpenStreetMap 建筑沙盘 + 柔和灰蓝玻璃/象牙白/暖陶土建筑模型质感 + 屋顶机房退台 + 二次贝塞尔平滑道路 + 36° 航拍视角 + 极简悬浮 UI）。
- **核心玩法对标**：**Lagos Life**（终身一次出身抽签 5% 拆迁户 / 15% 学霸 / 80% 负债打工人、实时北京时间与周六扣租、多职业打工、砍价买房、开店自动分红、16 处免费五一周边 Citywalk 集章、3D 街头广告牌、湘江江面格子、全城实时首富榜、真人 3D 同屏互动与微信战绩海报）。
- **国内合规底线**：纯免费无内购（免版号）、绝不做政治/竞选设定（用“实时首富榜”替代）、绝不做微信诱导分享文案。

---

## 2. 核心有效文件清单（已剔除早期废弃原型）

### A. 网页 H5 + 多人实时联机版
- `index.html`：主页面（支持竖屏/横屏自动感应、微信链接预览 Meta、360° 环绕/缩放/光影/静音悬浮按钮）。
- `game.css`：明亮建筑沙盘风样式 + 极简 3D 投影锚点 + 横屏/矮屏手机自适应布局。
- `src/changsha3dMap.js`：Three.js 3D 长沙核心引擎
  - 1:1 纯线性米制投影（`SCALE_X = 3918`, `SCALE_Z = 4433`）
  - 加载 `assets/changsha_atlas_osm.json`（1,604 栋真实建筑 + 5 套材质 + 屋顶机房 + 798 条贝塞尔平滑道路 + 17 处公园）
  - 自动热插拔 `assets/models/*.glb`（已内置 Blender 5.3 导出的 `ifs.glb`、`dufu.glb`、`taiping.glb`、`oilfactory.glb`）
  - 单指拖动 + 双指缩放/360° 环绕 + 白天/夕阳/夜景光影 + 真人 3D 同屏小人
- `src/game.js`：完整玩法主逻辑（出身签、5 种打工小游戏、老板娘砍价、房产+3 家店铺自动分红、4 个长沙街头奇遇、16 处免费 Citywalk 集章、首富榜与广告牌）。
- `src/multiplayer.js`：前端 WebSocket 自动重连联机客户端。
- `src/sfx.js`：零体积 Web Audio 原生合成音效引擎（地铁叮咚、金币、盖章、抽签、弹窗）。
- `src/poster.js`：Canvas 一键生成 720×1040 微信长按保存战绩/出身鉴定海报。
- `server/multiplayerServer.mjs`：零依赖原生 Node.js HTTP + RFC 6455 WebSocket 联机服务端（支持真人同屏、共享首富榜/广告牌/湘江格/弹幕广播/发红包，状态持久化至 `server/world_state.json`）。

### B. 3D 资产与 Blender 5.3 工程
- `assets/changsha_atlas_osm.json`：离线 1:1 真实五一广场 OpenStreetMap 数据（359 KB）。
- `assets/models/ifs.glb` / `dufu.glb` / `taiping.glb` / `oilfactory.glb`：Blender 5.3 导出的 4 大精雕地标（总计 715 KB）。
- `assets/models/blend/*.blend`：4 份可直接在 Blender 5.3 中二次精修的源文件。
- `tools/blender_build_landmarks.py`：Blender 5.3 批量建模导出脚本。
- `vendor/` & `utils/`：本地离线 Three.js / GLTFLoader / RoomEnvironment / BufferGeometryUtils。

### C. 原生微信小游戏版（主包仅 1.64 MB < 4 MB 限制）
- `minigame/project.config.json` & `minigame/game.json`：微信开发者工具小游戏工程配置。
- `minigame/libs/weapp-adapter.js`：轻量微信 WebGL / Three.js 适配层。
- `minigame/game.js`：小游戏主入口（已接入 1,604 栋真实建筑、平滑道路、正交 2D HUD、防右上角官方胶囊遮挡、多指触控、本地存档与微信原生转发卡片）。

---

## 3. 本地运行方式
- **启动 H5 + 多人联机服**：`node server/multiplayerServer.mjs` → 浏览器打开 `http://localhost:8765`
- **重跑 Blender 精雕地标**：`blender --background --python tools/blender_build_landmarks.py`
- **运行微信小游戏**：微信开发者工具 → 小游戏 → 导入 `minigame/` 目录

---

## 4. 建议交给其他 AI 重点优化的方向
1. **美术与材质精细化**：给 Blender 导出的 4 个地标（及新增 `huangxing.glb`、`juzizhou.glb`、`aiwanting.glb`）贴上更精细的实景 PBR 贴图与环境光烘焙，进一步逼近 Sydney Atlas 电影级质感。
2. **微信小游戏功能补齐**：把 H5 版的 `GLTFLoader` 加载 4 个 Blender `.glb`、小游戏内音效、以及更多小游戏互动界面同步进 `minigame/game.js`。
3. **深度玩法与社交留存**：新增「买房后室内家具装修」、「首富开启全城 5 分钟收益翻倍福利」、「玩家私聊气泡」或接入微信小游戏官方免费联机（`wx.getGameServerManager`）。
