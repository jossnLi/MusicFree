# MusicFree（Fork）

> ⚠️ **Fork 声明**
> 本仓库是 [maotoumao/MusicFree](https://github.com/maotoumao/MusicFree) 的个人二次开发分支，**不是官方版本**，也不代表原作者的意见或路线。
> 上游由 maotoumao 维护，功能请求、Bug 报告、插件问题请到[上游仓库](https://github.com/maotoumao/MusicFree/issues)提交；本仓库只处理本分支改动引入的问题。
> 本分支基于上游 `master` 的 `4c4c814`（2026-12-05），当前领先上游 2 个提交、改动 55 个文件（+3119 / −1211）。

---

## 为什么有这个分支

上游是一个插件化、无广告的免费音乐播放器，功能完整、插件生态成熟。本分支不改播放内核、不改插件协议，只做一件事：

**把「工具型列表界面」重做成设计稿式的卡片流界面。**

具体动机：

- 底部导航和播放条原本贴在屏幕边缘，视觉上把内容切碎，希望在浏览歌单时保持整块内容区完整；
- 五个主页面各自带大标题，滚动后标题与页头动作挤在两行，希望在单行页头里同时容纳标题和操作；
- 主色是品牌橙，与封面图的彩色内容冲突，希望换成更中性的品牌绿，让封面成为唯一高饱和元素；
- 首页、下载管理、榜单的信息密度偏低，一次只能看一件事，希望一屏内看到进度、队列和结果。

---

## 与上游的差异

### 导航与页头

- 新增 `src/app/navigation/TabBar.tsx`（251 行）与 `MainTabs.tsx`：底部导航改为浮起的玻璃胶囊——模糊、薄渐变、顶部镜面弧、发丝描边、投影，高度 62，左右各内缩 12；导出 `tabBarHeightFor` 供页面与播放条共用同一套留白。
- `RootNavigator.tsx` 接入新的 Tab 容器，新增依赖 `@react-navigation/bottom-tabs`（这是本分支唯一新增的运行时依赖）。
- `src/components/layout/AppBar.tsx` 新增 `large` / `transparent` 两档：标题 3xl 与行内动作同排，页面不再出现第二条分隔线；五个主页面（音乐库、本地音乐、下载管理、榜单、推荐歌单）统一接入单行大标题页头，原来放在内容区里的大标题已删除。
- 新增 `src/components/ui/SectionHeader.tsx`，统一「小标题 + 右侧操作」的行内节奏。

### 播放条

- `src/widgets/MusicBar.tsx` 抽出与 TabBar 相同的玻璃卡材质，新增 `capsule` 形态：在 Tab 页里作为布局的一部分占位（不再绝对浮起遮挡内容），首页仍保持绝对浮起。

### 视觉与主题

- 主色由品牌橙改为品牌绿：浅色 `#22a96a`（白字满足 3:1 对比）、沉浸页强调档 `#22a96a` / 实心档 `#177d4e`；`src/design/tokens/colors.ts` 的 `primary`、`primarySoft`、`coverAccent` 系列同步切换，`resolveThemeColors.test.ts` 改为按绝对门槛断言。
- `Chip` 选中态改为实心墨黑药丸、未选中为白药丸 + 发丝边；`ProgressBar` 支持自定义厚度；`Icon` 与 `iconStroke` 统一描边粗细。
- 新增图标：`compass`、`folder`、`smartphone`、`sparkles`，并接入 `icons.generated.ts`。

### 四个 Tab 页内容区重建

- **首页**：删除入口宫格（`EntryCards`、`HomeEntries`、`entryGrid`）、历史卡与搜索入口，改为 `EntryRail` 横向入口轨道、`ContinueCard` 继续播放卡、`PlaylistCard` 歌单卡、`AmbientGlow` 背景光晕，歌单区 `PlaylistTabs` 重写。
- **本地音乐**：页头补「首数 · 体积」摘要；全部/歌手/专辑/文件夹四档改为胶囊切换；新增「最近添加」横向货架（按入库时间倒序，`RecentlyAddedShelf.tsx`）与「全部歌曲」小标题，排序与多选收成右侧两枚图标。配套 hooks：`useLocalLibrarySummary`、`useRecentlyAdded`。
- **下载管理**：四个筛选面改为一屏纵排——总览卡（合并百分比、已下/总量、全部暂停/继续）、进行中任务卡（粗进度条 + 圆形主动作）、等待中透明卡（队列名次 + 取消）、失败可重试、已完成分组。新增 `DownloadSummaryCard.tsx`、`DownloadTaskCard.tsx`，聚合 hook `useDownloadAggregate`。
- **榜单**：源切换改胶囊；新增榜首大图（封面 + 眉标 + 说明 + 播放键）与三列名次网格（01…N 连续编号）。
- **推荐歌单**：分类带改胶囊，`CategoryBar` 收窄为图标 + 标签；新增精选大卡 `FeaturedPlaylistCard.tsx` 与「为你精选」分组。

### 其他

- 文案：`zh-CN` / `zh-TW` / `en-US` 三语补齐 `recentlyAdded`、`allSongs`、`summary`、`section`、`picks`、`heroKicker` 等键。
- 移除文件：`EntryCards.tsx`、`HistoryEntryCard.tsx`、`HomeEntries.tsx`、`SearchEntry.tsx`、`HomeBottomInset.tsx`、`lib/entryGrid.ts` 及对应测试。

---

## 环境要求

| 项 | 要求 |
|---|---|
| Node | `>= 22.22.1`（见 `package.json` 的 `engines`） |
| 包管理 | npm（仓库带 `package-lock.json`） |
| Android 构建 | JDK 17 + Android SDK，`cpp/taglib-engine` 由 CMake 构建 |
| iOS 构建 | Xcode + CocoaPods + Ruby（`Gemfile`） |
| 校验 | `npm test`（Jest）、`npm run lint`（ESLint）、`npm run depcruise`（依赖边界） |

## 安装与运行

```bash
npm ci
npm start                 # Metro
npm run android           # 直接跑 Android（不再单独起 packager）
npm run ios               # iOS
npm run build-android     # assembleRelease
```

与上游完全一致，没有额外的私有配置项、密钥或本地服务依赖。

---

## 与上游的关系

- **同步策略**：只跟上游 `master`，按 rebase 保持线性历史；改到公共文件的提交尽量拆分，便于后续 rebase 时逐个丢弃。
- **不修改**：播放内核、插件加载与协议、插件市场、下载引擎的重试策略，保证上游插件仍可直接使用。
- **上游优先**：本分支不合并上游 PR；如本分支的改动值得上游吸收，会以独立 patch 形式向上游提 PR，是否接受由上游决定。
- **兼容性**：包名、数据目录、插件 schema 与上游一致，上游插件可直接使用。但签名不同，本仓库构建的安装包**不能覆盖安装官方版本**；切换前先导出备份并卸载，卸载会清空本地数据（歌单、下载缓存、设置）。

## 已知限制

- 只覆盖 UI 层，夜间模式下沉浸页配色按对比度门槛校验，逐页真机走查需自行回归。
- 平板与折叠屏的双栏布局未纳入本轮改动范围，大屏下玻璃胶囊导航的内缩值仍按手机取值。
- `cpp/taglib-engine` 与 Xcode 工程未改动；iOS 侧沿用上游，构建与回归需自行验证。。

## 许可证

本仓库沿用上游的 **AGPL-3.0**（见 `LICENSE`），保留原作者 maotoumao 的版权声明与项目署名；本分支的修改部分同样以 AGPL-3.0 发布。二次分发请保留原仓库地址与本声明。

## 致谢

上游 [maotoumao/MusicFree](https://github.com/maotoumao/MusicFree) 及其插件作者。本分支的所有功能能力都来自上游，本仓库只负责界面层。
