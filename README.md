# Changsha Life — Changsha Atlas

**Changsha Life is a free 1:1 3D city life and travel game set in the real Changsha, Hunan, China.** Explore Wuyi Square and real landmarks including IFS, Orange Isle (橘子洲), Huangxing Road (黄兴路), and Du Fu River Pavilion (杜甫江阁), recreated from real OpenStreetMap streets and building outlines. Deliver food, run shops, buy a home, and work your way up to become the richest person in Changsha — a virtual trip to real Changsha, Hunan, China, free to play in your browser.

**🎮 Play free in your browser: https://ouyangxiuwen-collab.github.io/changsha-life/**

---

# 长沙人生 · Changsha Atlas


在手机里逛 1:1 真实五一广场，从送外卖打拼到长沙首富的免费 3D 小游戏。


**🎮 在线试玩：http://134.175.45.144/**（手机浏览器点开就玩，不下载；国内网络打开，关 VPN 更稳）


| 五一广场 | 气艇横幅 | 核心街区 | 橘子洲 |
|---|---|---|---|
| ![五一广场](docs/screenshots/wuyi-ui.jpg) | ![气艇横幅](docs/screenshots/airship.jpg) | ![核心街区](docs/screenshots/wuyi-core.jpg) | ![橘子洲](docs/screenshots/juzizhou.jpg) |


## 这是什么


基于 OpenStreetMap 真实路网与建筑轮廓的长沙五一广场 3D 城市生活模拟。IFS、黄兴铜像、太平街、杜甫江阁、橘子洲雕塑都在真实位置；光影按北京时间真实时段变化，并同步长沙实时天气。


## 玩法


- **出身抽签**：拆迁户、学霸、负债打工人……开局决定你的打拼路线
- **打拼赚钱**：送外卖 → 买电动车（单量加成）→ 开店经营 → 买房装修收租 → 冲全城首富榜
- **街区小游戏**：每个街区一个专属小游戏，随解锁逐步开放——杜甫江阁对诗、解放西摇骰子、太平街画画、坡子街炸臭豆腐、橘子洲烟花……
- **老长沙 NPC**：问答形式聊长沙好吃好玩，一键飞到推荐地点打卡
- **联机同屏**：真人玩家同城在线，全城弹幕、广告牌包屏、空飘气艇横幅、整点湘江灯光秀
- **新手引导**：7 步任务链带你熟悉游戏，地图跳动箭头指路


## 本地运行


需要 Node.js（零依赖，无需 npm install）：


```bash
node server/multiplayerServer.mjs
# 打开 http://localhost:8765
```


微信小游戏版在 `minigame/`，用微信开发者工具导入该目录（正式发布需注册小游戏 AppID）。


## 技术栈


- Three.js（本地 vendor，不依赖 CDN）实时 3D 渲染，建筑合批绘制保手机流畅
- OpenStreetMap 路网/建筑轮廓数据（`assets/changsha_atlas_osm.json`）
- 地标 Blender 建模导出 `.glb`（IFS、杜甫江阁、太平街、油脂厂、黄兴铜像、橘子洲、橘子洲大桥）
- 零依赖 Node.js HTTP 静态服务 + WebSocket 多人联机，服务端敏感词拦截
- Open-Meteo 长沙实时天气


## 合规说明


- 纯免费、无内购、无广告弹窗
- 无诱导分享文案
- 昵称、弹幕、广告牌等用户内容经服务端敏感词拦截
- 地图数据 © OpenStreetMap contributors（ODbL）；地标摄影图仅作建模参考，未使用原图


## 声明


本项目为独立开发作品，游戏内场景为程序化建模还原，与真实建筑存在差异。**内容由 AI 辅助生成。**

