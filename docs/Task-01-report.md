# Task-01 验收报告：个人学术与科技新闻主页 — 前端脚手架与门户 UI

## 1. 任务概述

本阶段完成 `E:\Joker` 下的前端工程搭建、山东农业大学门户风格 UI、Mock 数据契约落地与本地静态构建验证。
按任务单要求，**未接入**真实外部抓取或 DeepSeek API（留待 Task-02），代码中**未硬编码**任何 API Key、邮箱密码或推送 Token。

## 2. 环境与依赖版本

| 项目 | 版本 |
| --- | --- |
| 操作系统 | Windows (win32) |
| Node.js | v26.15.1 |
| npm | 11.21.3 |
| React | 18.3.1 |
| React DOM | 18.3.1 |
| TypeScript | 5.9.3 |
| Vite | 6.4.6 |
| @vitejs/plugin-react | 4.7.0 |
| Tailwind CSS | 3.4.19 |
| PostCSS | 8.5.35 |
| Autoprefixer | 10.7.1 |
| @types/react | 18.3.33 |
| @types/react-dom | 18.3.7 |

## 3. 启动与构建命令

在 `E:\Joker\frontend` 下执行：

```bash
npm install        # 首次安装依赖
npm run dev        # 开发服务器（predev 自动同步数据）
npm run build      # tsc --noEmit && vite build（prebuild 自动同步数据）
npm run preview    # 预览构建产物，默认 http://localhost:4173
npm run sync-data  # 手动将 public-data/ 同步到 frontend/public/data/
```

其中 `prebuild` / `predev` 由 npm 生命周期自动触发，调用 `scripts/sync-data.mjs`，
先清空 `frontend/public/data/` 再完整复制 `public-data/`，保证构建产物数据始终与源目录一致。
`vite.config.ts` 已设置 `base: './'`，产物可部署到 GitHub Pages 子路径。

## 4. 目录清单

```text
E:\Joker\
├── frontend\
│   ├── public\data\                 # 构建时同步的静态数据（4 个文件）
│   ├── scripts\sync-data.mjs        # 数据同步脚本
│   ├── src\
│   │   ├── components\              # Header / NavBar / DigestCard / NewsCard /
│   │   │                            # ChannelSection / BookmarkDrawer / TodayFocus /
│   │   │                            # Footer / Icons
│   │   ├── types\index.ts           # Channel / NewsItem / DailyData / ArchiveIndex 契约
│   │   ├── utils\                   # search / filter / format / bookmarks
│   │   ├── App.tsx                  # 状态编排与页面布局
│   │   ├── config.ts                # 站点名称等配置常量、频道映射
│   │   ├── main.tsx
│   │   └── index.css                # Tailwind 入口与基础样式
│   ├── index.html
│   ├── package.json / package-lock.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── .gitignore
├── pipeline\README.md               # Task-02/03 占位说明
├── public-data\
│   ├── index.json                   # latest=2026-12-21, dates=[12-21, 12-20]
│   ├── 2026-12-21.json              # 24 条，6 频道各 4 条
│   ├── 2026-12-20.json              # 12 条，6 频道各 2 条
│   └── rss.xml                      # RSS 2.0，7 条 item
└── docs\
    ├── screenshots\                 # 6 张实测截图
    ├── Task-01-report.md            # 本报告
    └── SHA256SUMS.txt               # 校验清单
```

## 5. 数据契约落地

- `index.json` 严格为 `{ latest, dates }`。
- 日报文件严格包含 `date` / `generated_at` / `digest_summary` / `items`。
- 每条 item 含 `id`、`title_en`、`summary_zh`、`highlights_zh`、`url`、`source`、`channel`、`tags`、`score`、`published_at`。
- `channel` 严格取值 `ai | embodied | cv | smart_agri | agri_tech | opensource`，已用脚本校验：
  - `2026-12-21.json`：24 条，六频道各 4 条。
  - `2026-12-20.json`：12 条，六频道各 2 条。
- 英文原标题链接均带 `target="_blank" rel="noopener noreferrer"`。

## 6. 功能与交互实测

通过 `vite preview` + Chromium 实测（1440px 桌面、390px 移动端）：

| 功能 | 实测结果 |
| --- | --- |
| 频道导航与筛选 | 点击“人工智能”显示 4 条，标题与计数正确；一键“清除筛选”恢复首页 |
| 标签筛选 | 点击卡片 `#LLM` 标签，标题变为“标签：LLM”，可清除 |
| 关键词搜索 | 搜索 `LiDAR` 得 1 条；`arXiv` 得 12 条；`zzzz-no-match` 显示友好空状态；匹配 `title_en`/`summary_zh`/`source`/`tags`，不区分大小写 |
| 日期归档切换 | 下拉切至 `2026-12-20`，综述与条目数（12 条）正确切换 |
| 收藏夹 | 收藏 3 条后角标显示 3；单条取消、清空确认可用；刷新后快照仍在（localStorage 持久化） |
| 导出 JSON | 下载文件名 `bookmarks-backup-2026-12-21.json`，含完整快照 |
| 导入 JSON | 实测混合文件：新增 1 条、重复跳过 1 条、格式错误 1 条并给出提示；非法 JSON 给出“JSON 解析失败”提示 |
| 深色模式 | 切换后立即生效，刷新后仍为深色；文字/卡片对比度可读 |
| 高亮要点 | 卡片“亮点”可展开/收起 `highlights_zh` |
| 控制台 | 最终检查 0 errors / 0 warnings（已用内联 SVG favicon 消除 favicon 404） |

## 7. 构建输出摘要

在 `frontend/` 执行 `npm run build`，退出码 0，`tsc --noEmit` 零报错：

```text
> frontier-tech-academic-daily@1.0.0 prebuild
> node scripts/sync-data.mjs
[sync-data] 已将 4 个文件同步到 frontend/public/data/:
  - 2026-12-20.json
  - 2026-12-21.json
  - index.json
  - rss.xml

> frontier-tech-academic-daily@1.0.0 build
> tsc --noEmit && vite build

vite v6.4.6 building for production...
transforming...
✓ 41 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.84 kB │ gzip:  0.58 kB
dist/assets/index-3eZdPA0c.css   26.48 kB │ gzip:  5.29 kB
dist/assets/index-B6kIAdrk.js   174.20 kB │ gzip: 55.42 kB
✓ built in 1.16s
```

## 8. 实测截图清单

| 文件 | 内容 |
| --- | --- |
| `docs/screenshots/01-desktop-light.png` | 1440px 桌面首页浅色模式 |
| `docs/screenshots/02-desktop-dark.png` | 1440px 桌面首页深色模式 |
| `docs/screenshots/03-mobile-home.png` | 390px 移动端首页 |
| `docs/screenshots/04-search-state.png` | 关键词搜索结果状态（arXiv，12 条） |
| `docs/screenshots/05-channel-filter.png` | 频道筛选状态（人工智能，4 条） |
| `docs/screenshots/06-bookmark-drawer.png` | 收藏夹抽屉（含导出/导入/清空按钮及 3 条收藏） |

## 9. 已知问题与后续工作

- 页脚 GitHub 仓库链接为占位地址（`SITE_CONFIG.githubUrl`），待仓库确定后改一处配置即可。
- 站点名称抽离在 `frontend/src/config.ts` 的 `SITE_CONFIG.name`，后续改名无需改动组件。
- 数据为 Mock，DeepSeek 摘要与真实采集尚未接入，按任务单安排留待 Task-02/03。
- `pipeline/README.md` 仅为占位说明，无可执行脚本。
- 移动端导航为平滑横向滚动（隐藏滚动条），符合任务单要求；浅色/深色模式均已验证。
