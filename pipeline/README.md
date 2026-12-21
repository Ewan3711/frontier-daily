# pipeline（采集与推送脚本 · 占位）

本目录预留给后续阶段使用：

- **Task-02**：Python 定时采集脚本，负责抓取 arXiv / GitHub / Hugging Face 等来源，
  经 DeepSeek 摘要与打分后生成 `public-data/YYYY-MM-DD.json` 与 `rss.xml`。
- **Task-03**：推送脚本，负责归档索引更新与消息推送。

当前阶段（Task-01）仅搭建前端与 Mock 数据契约，本目录暂无可执行脚本。
请注意：**不要**在此处或任何配置文件中硬编码真实 API Key、邮箱密码或推送 Token，
所有密钥应通过环境变量注入。
