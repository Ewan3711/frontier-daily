# Task-04 验收报告：混合零成本上线方案（已上线）

> 本报告在线上部署与双通道推送实测完成后更新；本轮仅修改结项文档，
> 未改动 `frontend/`、`pipeline/` 业务脚本及 `.github/workflows/` 下任何文件。

## 1. 架构与实测结论

- GitHub 仓库：<https://github.com/Ewan3711/frontier-daily.git>
- GitHub Pages 线上地址：<https://ewan3711.github.io/frontier-daily/>（公开免登录可访问，已完成线上页面验证）

按 `test-gateway` 实测结论（GitHub 海外云机直连 `http://aihubapi.sdau.edu.cn/v1` 超时）采用混合方案：

```text
[本地 Windows，24h 开机 + 校园网]
  06:30 Windows 任务计划程序 → pipeline\run_daily.bat
        ├─ git pull --rebase origin main
        ├─ python pipeline\build_data.py（抓取 + 打分 + 校内网关中文加工）
        └─ 有变化才 git add / commit / push origin main
                       │
                       ▼
[GitHub 云端]
  deploy-pages.yml ── main 分支 public-data/**、frontend/** 变更触发
        └─ npm ci && npm run build → GitHub Pages
  daily-push.yml ── cron '0 0 * * *'（UTC 00:00 = 北京时间 08:00）
        └─ 微信（PushPlus 主 / Server酱备）+ 邮箱（SMTP）
        └─ 回写 public-data/.push_state.json
```

云端不需要 `DEEPSEEK_API_KEY`；校内网关地址与模型写在 `pipeline/config.yaml`
（`http://aihubapi.sdau.edu.cn/v1` / `deepseek-v4.1-flash-1214`），密钥仅存本地 `pipeline/.env`（已被 `.gitignore` 忽略）。

## 2. 交付文件

| 文件 | 说明 |
| --- | --- |
| `pipeline/run_daily.bat` | 本地定时任务入口：`chcp 65001` + `PYTHONUTF8=1` / `PYTHONIOENCODING=utf-8` 防后台 GBK 编码错误；pull → build_data → 有变化才 commit/push，失败写日志并返回非零，完成后清理临时变更文件 |
| `pipeline/register_task.ps1` | 一键 Create/Query/Delete Windows 任务计划（含时区换算说明；`Create` 设置 `AllowStartIfOnBatteries`、`DontStopIfGoingOnBatteries`、`StartWhenAvailable`；PowerShell 语法解析 `PARSE_OK`） |
| `pipeline/summarize.py` | 系统提示词第 6 条：禁止中文摘要/亮点输出原始 LaTeX 命令（如 `\\widehat`、`\\sqrt`），改用普通文字或 Unicode 符号 |
| `.gitignore` | 忽略 `.env` / `.env.*`（保留 `.env.example`）、缓存、`frontend/node_modules/`、`frontend/dist/`、`docs/daily-run.log`、`.DS_Store`、`Thumbs.db` |
| `.github/workflows/deploy-pages.yml` | `push(main, paths)` + `workflow_dispatch`；`contents: read` / `pages: write` / `id-token: write`；`concurrency: pages`；Node 20 构建并部署 Pages |
| `.github/workflows/daily-push.yml` | `schedule` + `workflow_dispatch(force)`；`contents: write`；`TZ: Asia/Shanghai`；注入推送与 `SITE_URL` Secrets（无 `DEEPSEEK_API_KEY`）；有状态变动时 `[skip ci]` 提交回写 |
| `README.md` | 混合架构图、本地定时注册/手动执行/排障、GitHub Secrets 清单、可选 Cloudflare Pages 镜像 |
| `docs/SHA256SUMS.txt` | 46 行，覆盖工作流、脚本、模板、前端与公共数据（按约定不含 `docs/` 下的报告与日志，也未收录 `.push_state.json`） |

远端清理：`origin/main` 原有提交 `e0a4136` 仅包含临时测试工作流 `.github/workflows/main.yml`
（name: `test-gateway`，用于测试 `http://aihubapi.sdau.edu.cn/v1/models`）。已通过合并与
`8090884` 删除该文件，当前 GitHub Actions 仅保留 `Deploy Pages` 与 `Daily Push`，本地
`git ls-files .github/workflows` 亦仅有这两个文件。

## 3. 完整提交链

`git --no-pager log --graph --oneline -n 10` 实测：

```text
* b849171 chore(push): update push state [skip ci]
* 9bad924 chore(push): update push state [skip ci]
* 8090884 chore: remove temporary remote main.yml workflow
*   db8fd88 Merge remote-tracking branch 'origin/main'
|\
| * e0a4136 Add GitHub Actions workflow for SDAU AI Gateway test
* 00d4f2f chore: harden daily runner and scheduled task settings
* ac24977 docs: add task 04 acceptance report
* c38f8cf chore: update checksum manifest for task 04
* 729505d feat: hybrid zero-cost daily pipeline, pages deploy and push workflows
```

| 提交 | 说明 |
| --- | --- |
| `729505d` | 首版混合方案：两个工作流、本地脚本、提示词修复、README 与校验清单（72 文件） |
| `c38f8cf` | Task-04 校验清单更新 |
| `ac24977` | 首版 Task-04 验收报告 |
| `00d4f2f` | 加固 `run_daily.bat`（UTF-8 环境、临时文件清理）与 `register_task.ps1`（电源/错过触发设置） |
| `e0a4136` | 远端原有临时网关测试工作流（`main.yml` / `test-gateway`） |
| `db8fd88` | 无历史关联安全合并远端 `main` |
| `8090884` | 删除临时 `.github/workflows/main.yml`；该提交触发 `Deploy Pages #1` |
| `9bad924` | `Daily Push` 首次实测成功后自动回写 `public-data/.push_state.json`（新增 12 行） |
| `b849171` | 修正收发邮箱 Secret 后 `force` 重推成功，更新 `.push_state.json`（2 行变更） |

本地 `main` 与 `origin/main` 已同步至 `b849171`。

## 4. Gate-04 最终上线验收清单

| # | 验收项 | 状态 | 实测结论 |
| --- | --- | --- | --- |
| 1 | `git status` / `git log` 干净，无 `pipeline/.env` 泄露 | 通过 | `git status` 工作区干净且与 `origin/main` 同步；`git ls-files` 过滤 `.env`、`node_modules`、`frontend/dist`、`daily-run.log` 仅命中 `pipeline/.env.example` |
| 2 | 工作流完整内容 + GitHub 网页手动触发全绿 | 通过 | 两个工作流已推送并在远端存在（临时 `main.yml` 已删除）；`Deploy Pages #1`（由 `8090884` 触发）全绿通过，耗时 47s；`Daily Push` 已在 GitHub 网页手动触发并实测通过（含 `force` 重推）；结果由用户在 GitHub 网页现场确认 |
| 3 | 线上地址桌面端与移动端实测，静态资源 `./` 无 404，`./data/index.json` 与 `./data/rss.xml` 正常加载 | 通过 | <https://ewan3711.github.io/frontier-daily/> 公开免登录可访问，用户已完成线上页面验证（Vite `base: './'` 相对资源与数据加载正常） |
| 4 | 推送 Secrets 真实发送（微信 / 邮箱），`SITE_URL` 指向线上站点 | 通过 | 修正收发邮箱 Secret 后执行 `force` 重推，手机端（PushPlus）与邮箱（SMTP）均已收到推送；`public-data/.push_state.json` 记录 2026-12-21 `wechat` 与 `email` 均为 `ok: true`（推送时间 15:19 +08:00）；`SITE_URL` 配置为线上地址 |
| 5 | 本地 Windows 任务计划程序已注册成功 | 已注册，待首次运行验证 | 见第 5 节；任务已启用/就绪，尚未到首次触发时间，尚无 `docs/daily-run.log` |
| 6 | 更新后的 `docs/Task-04-report.md` 与 `docs/SHA256SUMS.txt` | 通过 | 本报告已更新；`docs/SHA256SUMS.txt` 维持 46 行覆盖约定，`sha256sum -c` 0 FAILED |

说明：仓库 `docs/screenshots/` 保留的是 Task-01~03 阶段本地截图（`01`~`08`）；第 2~5 项的
Actions 全绿、线上页面、手机/邮箱推送与任务计划查询结果由用户在对应现场核验，本报告仅记录
已确认的事实，未新增线上截图文件入库。

另：GitHub Repository secrets 列表中此前仍保留 `DEEPSEEK_API_KEY`，混合方案下云端并不使用，属可选清理项。

## 5. 本地 Windows 定时任务状态

- 已在一台 24 小时开机的 Windows 电脑（账户 Ewan，系统时区 UTC+8 北京时间）注册
  `\FrontierDaily-0630`，状态“已启用 / 就绪”。
- 触发：每天 06:30 本地时间；执行 `E:\Joker\pipeline\run_daily.bat`（工作目录 `E:\Joker`）；
  使用当前用户交互式登录运行（锁屏通常不影响触发，需保持账户登录、不注销）。
- 下次运行时间：`2026/12/22 6:30:00`。
- 当前状态：**已注册待首次运行验证**——上次运行时间为 `1999/11/30`，上次运行结果状态码
  `267011`（尚未运行），尚未实跑生成 `docs/daily-run.log`。
- 已知无害小瑕疵：`schtasks /query` 中任务中文描述出现乱码（脚本为 UTF-8 无 BOM，被
  PowerShell 5.1 按 GBK 读取所致）；执行路径与参数均为 ASCII，不影响运行，本轮未修改
  `register_task.ps1`。

## 6. 本机网络与 Git 运维记录

- 24h 电脑系统代理为 `127.0.0.1:7897`（未写入终端环境变量）；直连解析 `github.com` 超时，
  校内网关 `aihubapi.sdau.edu.cn`（`10.3.20.2`）可正常解析。
- 为避免影响校内网关，仅对 GitHub 作用域配置了 Git 代理与传输选项：
  - `http.https://github.com.proxy = http://127.0.0.1:7897`
  - `http.sslBackend = openssl`
  - `http.https://github.com.version = HTTP/1.1`
- 此前代理通道曾偶发 TLS 握手断开（ERR=35 / unexpected eof），稳定后恢复为 HTTP 200（约 0.86–0.95s）。

## 7. 后续运维关注项（非阻断）

1. **明早 06:30 首次自动运行**（或手动 `Start-ScheduledTask -TaskName FrontierDaily-0630`）后，
   核查 `docs/daily-run.log` 是否出现 `run_daily success`；重点关注定时任务环境下无
   `HTTP_PROXY` 环境变量时，海外信源与校内网关的连通性。
2. 在 24h 电脑执行 `cmdkey /list | findstr -i github` 复核 GitHub 凭据已持久化，并保持代理
   客户端开机运行在稳定节点。
3. 可选：删除 GitHub Secrets 中不再使用的 `DEEPSEEK_API_KEY`。
4. 若无代理环境下直连 `github.io` 较慢，可按 `README.md` 绑定 Cloudflare Pages 镜像。

## 8. 结论

Task-04 混合零成本上线方案已完成远端部署与双通道推送实测：GitHub Pages 线上站点可访问，
`Deploy Pages` 与 `Daily Push` 两个工作流运行通过，微信（PushPlus）与邮箱（SMTP）均收到推送，
`public-data/.push_state.json` 已由工作流回写，临时测试工作流已清理，本地无敏感文件入库。
唯一待闭环事项为 Windows 定时任务 2026-12-22 06:30 的首次自动运行验证，以及第 7 节列出的
非阻断运维关注项。
