# Task-03 验收报告：微信 + 邮箱每日简报推送模块

## 1. 前置门禁

Task-02 已验收通过：`public-data/2026-12-21.json`（35 条真实中文数据）由 DeepSeek 网关稳定产出，
并已同步至 `frontend/public/data/`。本阶段未修改 `frontend/` 任何代码与样式。

## 2. 新增 / 更新文件

```text
pipeline/
├── push_digest.py                 # 主推送脚本
├── templates/
│   ├── digest_wechat.md           # 微信 Markdown 模板
│   └── digest_email.html          # 邮箱 HTML 模板（山农绿 #0B5E3B）
└── .env.example                   # 补齐微信 / SMTP / SITE_URL 全部变量说明
public-data/
└── .push_state.json               # 幂等状态文件（真实推送时生成，dry-run 不写入）
docs/
├── push-preview/
│   ├── 2026-12-21-wechat.md       # dry-run 微信预览
│   └── 2026-12-21-email.html      # dry-run HTML 邮件预览
└── screenshots/
    └── 08-email-html-preview.png  # HTML 邮件截图
```

## 3. 配置方法

在 `pipeline/.env` 中配置（`.env` 已在 `.gitignore` 中）：

```dotenv
PUSHPLUS_TOKEN=          # PushPlus 主通道 token
SERVERCHAN_SENDKEY=      # Server酱备选 sendkey（可选）
SMTP_HOST=smtp.qq.com    # 或 smtp.163.com / smtp.gmail.com
SMTP_PORT=465            # 465=SSL（默认），587=STARTTLS
SMTP_USER=
SMTP_PASS=               # 邮箱授权码，非登录密码
MAIL_FROM=
MAIL_TO=                 # 多个收件人逗号分隔
SITE_URL=                # 文末“查看今日完整版”链接
```

未配置的通道会打印明确 warning 并跳过；若全部未配置，脚本只警告并以退出码 0 结束。
任何凭据均未硬编码，代码中只通过 `os.getenv()` 读取。

## 4. 命令

```bash
cd /e/Joker
python pipeline/push_digest.py --dry-run              # 仅渲染预览
python pipeline/push_digest.py                        # 推送今日（或 index.latest）
python pipeline/push_digest.py --date 2026-12-21      # 指定日期
python pipeline/push_digest.py --force                # 忽略幂等强制重推
```

## 5. 实现要点

- **时区**：`zoneinfo.ZoneInfo("Asia/Shanghai")` 显式判定今日日期；当日 JSON 不存在时回退 `index.json` 的 `latest` 并打印 WARNING。
- **幂等**：状态文件 `public-data/.push_state.json` 按日期记录 `wechat` / `email` 通道成功时间；`--force` 可绕过；`--dry-run` 不写状态。
- **内容**：标题 `【前沿日报】YYYY-MM-DD | 今日 Top X 速递`；展示 `digest_summary`；按 `score` 降序取 Top 10，先按频道优先级（具身智能→智慧农业→农业科技→CV→开源→AI）各取 1 条，再按频道轮转补齐，避免单一频道刷屏。
- **单条格式**：英文原标题（链接）+ 中文摘要（1–2 句，≤150 字）+ `来源 | 频道 | 分数` + 原文直达链接。
- **微信**：PushPlus 为默认主通道（`template: markdown`，校验 `code == 200`）；Server酱为备选（`title` + `desp`，校验 `code == 0`）；两者独立，任一成功即视为微信通道成功。
- **邮箱**：标准 SMTP，465 SSL / 587 STARTTLS，同时发送 `text/plain` 与 `text/html`，HTML 内联样式适配手机端。
- **重试**：每通道最多 3 次尝试（首次 + 重试 2 次），间隔 3 秒；仅当“已配置”通道失败才返回退出码 1。

## 6. Gate-03 交付项一：dry-run 输出

完整日志见 `docs/Task-03-dry-run.log`。微信 Markdown 预览要点：

- 标题：`【前沿日报】2026-12-21 | 今日 Top 10 速递`
- 综述：完整展示 DeepSeek 生成的中文 `digest_summary`
- 精选 10 条，频道分布：`具身智能 3`、`智慧农业 3`、`计算机视觉 2`、`人工智能 2`
- 每条示例：

```markdown
1. **Masked Video-Action Prediction**
   论文提出 Video-Action Joint Predictor（VAJP），将轨迹表示为帧与动作交错的单一序列……
   `arXiv cs.CV | 计算机视觉 | 86` · [原文直达](https://arxiv.org/abs/2612.29977)
```

- 文末：`[查看今日完整版](#)`（SITE_URL 未配置时用 `#` 占位并打印 WARNING）
- HTML 邮件截图：`docs/screenshots/08-email-html-preview.png`（700px，绿色顶栏、中文综述卡片、10 条卡片、英文标题与原链接均正常，无乱码）
- dry-run 结束后 `public-data/.push_state.json` 未生成，确认未写状态、未调用推送接口。

## 7. 幂等逻辑单元验证

```text
was_pushed(wechat) @ 已推送日期        -> True
was_pushed(email)  @ 已推送日期        -> False
was_pushed(wechat) @ 其他日期         -> False
selected 10 条，频道 = ai/cv/embodied/smart_agri
全部含英文标题 + 中文摘要 + 原文链接；摘要压缩后最长 132 字
```

## 8. Gate-03 交付项二 / 三：真实发送与手机截图

**未执行**。当前 `.env` 中 PushPlus / Server酱 / SMTP / SITE_URL 全部为空，用户确认选择“暂不真发，先交付”，
因此无可提供的真实发送日志、微信收到的消息截图与邮箱 HTML 截图。
**已测 SMTP 服务商：无**（未进行任何真实 SMTP 连接）。
脚本已内置 465/587 两种模式，配置后可直接验证。

自行验证命令：

```bash
# 填入 pipeline/.env 后
cd /e/Joker
python pipeline/push_digest.py            # 首次发送
python pipeline/push_digest.py            # 再次运行：应提示“今日已推送，跳过”
python pipeline/push_digest.py --force    # 强制重推
```

## 9. 校验清单

`docs/SHA256SUMS.txt` 已更新，覆盖 `push_digest.py`、`templates/` 与既有 pipeline / 前端 / 数据文件，
`sha256sum -c` 0 失败。前端源码哈希与 Gate-01 保持一致。

## 10. 已知限制

- 本次数据无 `opensource` / `agri_tech` 条目，Top 10 仅覆盖 4 个频道；网络恢复后可自动覆盖全六频道。
- `SITE_URL` 未配置时文末链接为占位符 `#`，配置后自动替换。
- 幂等状态文件按“日期 + 通道”粒度记录；同一天多渠道各自独立去重。
