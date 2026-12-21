# 前沿科技与学术日报

个人学术与科技新闻主页：每日 06:30 本地抓取与 DeepSeek 中文加工，08:00 云端微信 + 邮箱推送，静态站点发布到 GitHub Pages。

- 仓库：<https://github.com/Ewan3711/frontier-daily.git>
- 线上：<https://ewan3711.github.io/frontier-daily/>

## 1. 混合零成本架构

```text
[本地 Windows，24h 开机 + 校园网]
  06:30  Windows 任务计划程序
        └─ pipeline/run_daily.bat
             ├─ git pull --rebase origin main
             ├─ python pipeline/build_data.py
             │    ├─ arXiv / Hugging Face / RSS / GitHub 抓取
             │    ├─ 去重 + 垂直加权 Top 40
             │    ├─ 山农校内网关 DeepSeek 中文加工（免费）
             │    └─ 写 public-data/ 并同步 frontend/public/data/
             └─ git add / commit / push origin main
                       │
                       ▼
[GitHub 云端]
  deploy-pages.yml ── 监听 public-data/** 与 frontend/** 变更
        └─ npm ci && npm run build → GitHub Pages 发布
  daily-push.yml ── 每天 UTC 00:00（北京时间 08:00）
        └─ python pipeline/push_digest.py
             ├─ 微信：PushPlus（主）/ Server酱（备）
             ├─ 邮箱：SMTP SSL 465 / STARTTLS 587
             └─ 回写 public-data/.push_state.json（幂等去重）
```

要点：**云端不需要 `DEEPSEEK_API_KEY`**。校内网关只能从本地校园网访问，
因此抓取与加工放在本地，云端只负责 Pages 构建与消息推送。

## 2. 本地定时抓取

### 一键注册

在系统时区为北京时间（UTC+8）的机器上，以管理员或当前用户 PowerShell 执行：

```powershell
cd E:\Joker
.\pipeline\register_task.ps1 -Action Create       # 每天本机 06:30
.\pipeline\register_task.ps1 -Action Query        # 查看任务状态
.\pipeline\register_task.ps1 -Action Delete       # 删除任务
```

若系统时区为东京时间（UTC+9），要对应北京时间 06:30 需传 `-Time '07:30'`。
任务按“本机本地时间”触发，使用当前用户、交互式登录，运行日志写入 `docs/daily-run.log`。

### 手动执行

```bat
E:\Joker\pipeline\run_daily.bat
```

脚本会先 `git pull --rebase`，再运行 `build_data.py`，仅当 `public-data/` 或
`frontend/public/data/` 有变化时才提交并推送。任何步骤失败都会写日志并返回非零退出码。

排查：

```powershell
schtasks /query /tn FrontierDaily-0630 /v /fo LIST
Get-Content E:\Joker\docs\daily-run.log -Tail 50
```

常见问题：Git 未配置身份或凭据、本地 DNS 无法解析 `github.com`、
`.env` 中 `DEEPSEEK_API_KEY` 失效或校内网关不可达。

## 3. GitHub Secrets 配置

在仓库 Settings → Secrets and variables → Actions 添加：

| Secret | 用途 | 云端是否需要 |
| --- | --- | --- |
| `PUSHPLUS_TOKEN` | PushPlus 微信主通道 | 是 |
| `SERVERCHAN_SENDKEY` | Server酱微信备选通道 | 否（可选） |
| `SMTP_HOST` | SMTP 服务器，如 `smtp.qq.com` | 是 |
| `SMTP_PORT` | `465`（SSL）或 `587`（STARTTLS） | 是 |
| `SMTP_USER` | SMTP 用户名 | 是 |
| `SMTP_PASS` | 邮箱授权码（非登录密码） | 是 |
| `MAIL_FROM` | 发件人地址 | 是 |
| `MAIL_TO` | 收件人，多个用逗号分隔 | 是 |
| `SITE_URL` | `https://ewan3711.github.io/frontier-daily/` | 是 |
| `DEEPSEEK_API_KEY` | 本地加工用 | **否**（仅存本地 `pipeline/.env`） |
| `GITHUB_TOKEN` | 本地 GitHub 搜索可选 | 否 |

`.env` 与所有密钥均不入库；`pipeline/.env.example` 只是模板。

## 4. 开发与验证

```bash
cd E:\Joker\frontend
npm ci && npm run build && npm run preview

cd E:\Joker
python pipeline/build_data.py --dry-run
python pipeline/push_digest.py --dry-run
```

## 5. 可选：Cloudflare Pages 国内加速镜像

1. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git，选择本仓库。
2. Build command 填 `npm run build`，Build output directory 填 `frontend/dist`，Root directory 填 `frontend`。
3. 环境变量设置 `NODE_VERSION=20`。
4. 自定义域名（如 `daily.example.com`）绑定后，将 GitHub Secrets 中的 `SITE_URL` 改为该域名，
   使推送文末“查看今日完整版”指向加速镜像。
5. 镜像会自动跟随 `main` 分支更新，无需额外工作流。
