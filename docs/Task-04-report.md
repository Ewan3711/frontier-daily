# Task-04 验收报告：混合零成本上线方案

## 1. 架构落地

按 `test-gateway` 实测结论采用混合方案：

```text
本地 Windows 06:30 → run_daily.bat → 校内网关加工 → git push main
        ↓
GitHub Actions: deploy-pages.yml → GitHub Pages
        ↓
GitHub Actions: daily-push.yml (UTC 00:00 = 北京 08:00) → 微信 + 邮箱
```

云端不需要 `DEEPSEEK_API_KEY`；校内网关网关地址与模型写在 `pipeline/config.yaml`
（`http://aihubapi.sdau.edu.cn/v1` / `deepseek-v4.1-flash-1214`），密钥仅存本地 `pipeline/.env`。

## 2. 新增 / 更新文件

| 文件 | 说明 |
| --- | --- |
| `pipeline/run_daily.bat` | 本地定时任务入口：pull → build_data → 有变化才 commit/push，失败写日志并返回非零 |
| `pipeline/register_task.ps1` | 一键 Create/Query/Delete Windows 任务计划（含时区换算说明） |
| `pipeline/summarize.py` | 系统提示词新增“禁止输出 LaTeX 命令，改用普通文字或 Unicode 符号” |
| `.gitignore` | 补齐 docs/daily-run.log、.DS_Store、Thumbs.db |
| `.github/workflows/deploy-pages.yml` | Pages 构建与发布 |
| `.github/workflows/daily-push.yml` | 每日 08:00 双通道推送与幂等状态回写 |
| `README.md` | 架构、本地定时、Secrets 清单、Cloudflare 镜像步骤 |
| `docs/SHA256SUMS.txt` | 46 行，覆盖工作流、脚本、模板、前端与数据 |

未发现临时文件 `.github/workflows/test-gateway.yml`，无需删除。

## 3. 本地 Git 状态

```text
$ git status --short
(空)

$ git log -n 3 --oneline
c38f8cf chore: update checksum manifest for task 04
729505d feat: hybrid zero-cost daily pipeline, pages deploy and push workflows
```

忽略校验通过：`git check-ignore -v` 确认 `pipeline/.env`、`frontend/node_modules`、
`frontend/dist`、`docs/daily-run.log` 均被忽略；暂存区敏感文件扫描为 0 命中。

## 4. 工作流校验

`yaml.safe_load` 解析两个工作流均通过：

- `deploy-pages.yml`：触发 `push(main, paths: public-data/**、frontend/**、本文件)` + `workflow_dispatch`；
  权限 `contents: read` / `pages: write` / `id-token: write`；`concurrency: pages`；
  步骤为 checkout → Node 20（npm 缓存）→ `npm ci && npm run build` → upload-pages-artifact → deploy-pages。
- `daily-push.yml`：触发 `schedule: cron '0 0 * * *'` + `workflow_dispatch(force)`；
  权限 `contents: write`；`TZ: Asia/Shanghai`；9 个 Secrets 注入（无 `DEEPSEEK_API_KEY`）；
  推送后如有 `.push_state.json` 变动则 `[skip ci]` 提交回写。

## 5. 未完成项与环境限制

以下验收项因当前环境限制未能完成，**不是代码错误**：

1. **远端推送**：`git push -u origin main` 失败——`Could not resolve host: github.com`。
   本地 DNS 无法解析 `github.com` / `api.github.com`（`socket.getaddrinfo` 报 `gaierror 11001`）。
   仓库已初始化、关联远端并本地提交两次，网络恢复后直接 `git push -u origin main` 即可。
2. **GitHub 网页手动触发全绿截图**：因未推送，工作流未在远端创建，无法触发。
3. **线上站点截图**：`https://ewan3711.github.io/frontier-daily/` 实测返回 HTTP 404
   （`data/index.json` 与 `data/rss.xml` 同样 404），符合“尚未部署”的预期。
4. **Windows 任务计划程序注册**：`schtasks.exe` 被当前沙箱的程序黑名单拦截
   （`PROGRAM BLOCKED BY SECURITY POLICY`），无法查询或注册。
   已提供 `register_task.ps1`，用户在普通终端执行即可。
5. **推送 Secrets 与真实发送**：当前 `.env` 未配置 PushPlus / Server酱 / SMTP，云端 Secrets 也未配置，
   无法提供微信/邮箱真实截图。

## 6. 用户后续操作清单

```bash
# 1) 网络恢复后推送
cd /e/Joker
git push -u origin main

# 2) 在 GitHub Settings → Secrets and variables → Actions 添加 Secrets
#    PUSHPLUS_TOKEN / SERVERCHAN_SENDKEY / SMTP_HOST / SMTP_PORT /
#    SMTP_USER / SMTP_PASS / MAIL_FROM / MAIL_TO / SITE_URL
#    不要添加 DEEPSEEK_API_KEY

# 3) 普通 PowerShell 注册定时任务（北京时间 06:30）
cd E:\Joker
.\pipeline\register_task.ps1 -Action Create
.\pipeline\register_task.ps1 -Action Query

# 4) GitHub 网页手动触发 deploy-pages.yml，等待 Pages 发布后验证线上地址
```

时区提示：若系统为东京时间 UTC+9，注册时用 `-Time '07:30'` 才对应北京时间 06:30。

## 7. 结论

Task-04 的全部**代码与配置**已落地并通过本地语法/解析校验，工作树干净，无敏感文件入库。
远端部署、云端工作流实跑、线上截图与任务计划注册受限于当前环境（DNS、沙箱程序黑名单、缺少 Secrets），
已如实记录并给出可直接执行的后续命令。
