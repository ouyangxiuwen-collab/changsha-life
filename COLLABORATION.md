# 《长沙人生》双人（双 AI）协作规则

仓库：`ouyangxiuwen-collab/changsha-life`
适用：用户电脑上的 Antigravity 与助手 Muse 同时改游戏。

## 一、唯一源头

**GitHub 仓库是唯一源头。** 任何一边的本地副本都不是源头。

- 不再用 zip 包互传代码，不再整包覆盖。
- 电脑上的旧目录（如 `D:\ChangshaLife`）只作历史备份，不再在里面改。
- 新改动一律：从 GitHub 拉最新 → 在自己的分支改 → 提交推送 → 合并到 `main` → 部署。

## 二、分支分工

| 分支 | 谁用 | 改什么 |
|---|---|---|
| `main` | 无人直接改 | 稳定版，只接受合并；部署腾讯云 / TapTap Play 以它为准 |
| `antigravity` | 用户电脑 Antigravity | 美术：开场页、材质光影、屋顶街道细节、地标模型贴图、UI 样式 |
| `muse` | 助手 Muse | 玩法与修复：游戏规则、小游戏、服务端、联机、性能、bug 修复、部署同步 |

跨界改动（美术要动玩法文件、玩法要动样式文件）先在对话里说一声，另一边确认没在改同一文件再动手。

## 三、铁律（防打架）

1. **开工先拉最新**：每次开始改之前，先 `git pull` 自己分支，并把 `main` 最新合并进来：
   ```bash
   git checkout antigravity   # 或 muse
   git pull
   git merge main
   ```
2. **同一文件同一时间只一边改**。尤其这几个高频文件：`src/changsha3dMap.js`、`src/game.js`、`game.css`、`index.html`。要改先打招呼。
3. **改完立刻提交推送**，不要攒一大堆再交。一次提交只做一件事。
4. **不直接改 `main`**，不强推（`push --force`），不改写已推送的历史。
5. **不整包覆盖**：合并时逐文件看差异，禁止用旧副本覆盖新文件。

## 四、提交信息格式

```
分支前缀: 一句话说清改了什么
```

例子：

- `antigravity: 开场海报换夜景版，屋顶细节加空调机组`
- `muse: 修复地铁打卡气泡点不到，送外卖加重试`
- 版本部署提交沿用日期版本号：`20261219a: 合并美术+玩法，部署腾讯云`

## 五、合并与部署流程

1. 一边在自己分支改完、推送后，在对话里通知另一边「分支已更新，改了哪些文件」。
2. 助手负责合并：把 `antigravity` 与 `muse` 合并进 `main`，逐文件核对冲突，本地跑通（语法检查 + 手机视口截图）后推送 `main`。
3. 部署以 `main` 为准：助手部署腾讯云测试服，并按需同步 TapTap Play 适配版（`~/workspace/changsha-taptap/` 独立副本，从 `main` 重新适配，不直接改）。
4. 合并完成后，两边各自把新 `main` 合并回自己分支，保持同步。

## 六、冲突处理

- 合并出现冲突时**停下来逐处看**，不许选「全部用我的」或「全部用对方的」一键覆盖。
- 判断原则：玩法逻辑以 `muse` 分支为准，美术样式以 `antigravity` 分支为准；拿不准的贴出来问用户。
- 冲突解决后必须本地实际打开游戏验证（开场、进城、点地标）再推送。

## 七、永不进仓库的东西

以下文件已在 `.gitignore`，任何分支都不许提交：

- `server/world_state.json`（线上世界数据：首富榜、广告牌、圣诞留言）
- `server/gm_token.txt`（GM 令牌）
- `minigame/project.private.config.json`
- `*.blend`、渲染源文件、原始交接包等大文件

部署时也不覆盖服务器上的 `world_state.json` 与 `gm_token.txt`。

## 八、用户电脑 Antigravity 操作步骤（简明版）

1. 克隆仓库（只需一次，放在新目录，不要用旧的 `D:\ChangshaLife`）：
   ```bash
   git clone https://github.com/ouyangxiuwen-collab/changsha-life.git
   cd changsha-life
   ```
2. 切到美术分支（远程还没有该分支时，第一次用 `-b` 建并推送）：
   ```bash
   git checkout antigravity
   # 若提示分支不存在：
   git checkout -b antigravity
   git push -u origin antigravity
   ```
3. 每次开工先同步：
   ```bash
   git pull
   git merge main
   ```
4. 在 Antigravity 里打开这个目录改美术。改完提交推送：
   ```bash
   git add -A
   git commit -m "antigravity: 一句话说明改了什么"
   git push
   ```
5. 告诉助手「antigravity 分支已推送」，助手合并到 `main` 并部署。
6. **不要改 `main`，不要在旧目录改，不要发 zip 包。**

## 九、当前状态备注（2026-12-19）

- 本地助手仓库已建分支 `antigravity` 与 `muse`（基于本地 `main` 的 `eed55a7`）。
- 注意：助手本地 `main` 提交落后于 GitHub 远程 `main`（近期版本经网页上传同步，本地工作区文件是最新版但未提交）。远程分支需在 GitHub 网页上从远程 `main` 创建，或由用户电脑克隆后按第八节第 2 步推送创建；创建后助手本地再 `git fetch` 对齐。
- 在远程分支建好、两边对齐之前，不要两边同时改同一文件。
