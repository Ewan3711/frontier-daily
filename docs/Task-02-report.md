# Task-02 验收报告：数据采集、去重加权与 DeepSeek API 加工管道

## 1. 前置门禁

Task-01 已验收通过（`docs/Task-01-report.md`），本阶段未修改任何前端 UI 组件与样式文件；
仅由管道按数据契约重写了 `public-data/` 与 `frontend/public/data/`，并重新构建前端以加载真实数据。

## 2. 环境与依赖

| 项目 | 版本 |
| --- | --- |
| 操作系统 | Windows (win32) |
| Python | 3.12.10（任务要求 3.11+，代码使用 3.11 语法，已验证兼容） |
| httpx | 0.27.2 |
| feedparser | 6.0.11 |
| beautifulsoup4 | 4.12.3 |
| openai | 1.30.3 |
| python-dotenv | 1.0.1 |
| tzdata | 2024.2 |
| PyYAML | 6.0.1 |

安装命令：`python -m pip install -r pipeline/requirements.txt`

## 3. 交付文件

```text
pipeline/
├── requirements.txt      # 固定依赖版本
├── config.yaml           # 信源/频道/加权/Top N/归档策略，全部开关集中管理
├── .env.example          # 环境变量模板（无真实值）
├── README.md             # Task-01 占位说明，保留
├── sources.py            # 多信源采集，单信源异常隔离
├── scoring.py            # URL/标题去重、垂直加权、0–100 归一化、Top N 漏斗
├── summarize.py          # DeepSeek 加工、JSON 校验、重试退避、降级兜底
└── build_data.py         # 主入口：采集→初筛→加工→写文件→同步
```

根目录 `.gitignore` 已忽略 `.env` / `.env.*`（保留 `.env.example`）、`__pycache__/`、`venv/`、前端产物。
代码中无任何硬编码密钥；`DEEPSEEK_API_KEY`、`GITHUB_TOKEN` 仅通过 `os.getenv()` 读取。
所有日期时间统一使用 `zoneinfo.ZoneInfo("Asia/Shanghai")`，输出均带 `+08:00`。

## 4. 命令

```bash
cd /e/Joker
python pipeline/build_data.py --dry-run   # 只采集/去重/打分，不调 API、不写数据
python pipeline/build_data.py             # 完整运行
```

## 5. Gate-02 交付项一：dry-run 日志摘要

完整日志见 `docs/Task-02-dry-run.log`，总耗时 **239.89s**。

| 信源 | 状态 | 原始条数 |
| --- | --- | --- |
| huggingface | failed（DNS `getaddrinfo failed`） | 0 |
| arxiv | ok（4 条查询均 HTTP 200；近 3 天无新条目，回退最新 40 条） | 160 |
| rss | ok（OpenAI News / Google AI Blog 成功；Anthropic 404、AgFunderNews 403、HN 间歇超时） | 16 |
| github | ok（DNS 失败，连续 2 次后提前终止；0 条） | 0 |

- 原始合计：**56 条**（各信源按上限均衡截断后）
- 去重后：**55 条**（移除 1 条）
- 进入 DeepSeek 的候选池：**40 条**，规则分范围 **55–95**
- 频道分布：`ai 11`、`cv 9`、`embodied 10`、`smart_agri 10`
- 高分样例：`DangerWorld for Safer Policy...`（95，arXiv cs.RO）、`DexLoop...`（95，arXiv cs.RO）

## 6. Gate-02 交付项二：完整运行日志摘要

完整日志见 `docs/Task-02-run.log`，总耗时 **205.68s**。

- **重要说明**：当前环境未配置 `DEEPSEEK_API_KEY`，因此本次为管道自带的**降级兜底**路径，
  **API 调用 0 次、估算 token 0、降级 41 条**（40 条资讯 + 1 条综述）。
  所有摘要保留原始英文文本并标记 `[自动降级·保留原始英文摘要]`。
  真实 DeepSeek 调用尚无法验证，需按第 10 节配置密钥后重跑。
- 写出 `public-data/2026-12-21.json`：**40 条，37.7 KB（38647 字节）**
- 更新 `index.json`：`latest=2026-12-21`，`dates=[2026-12-21, 2026-12-20]`
- 生成 `rss.xml`：**30 条，覆盖 2 天，22226 字节**
- 同步 4 个文件至 `frontend/public/data/`
- 最终频道分布：`ai 10`、`cv 10`、`embodied 10`、`smart_agri 10`

## 7. Gate-02 交付项三：真实数据样例

`digest_summary`（降级生成）：

> 今日共收录 40 条高权重资讯，覆盖 具身智能 10 条、计算机视觉 10 条、智慧农业 10 条、人工智能 10 条。其中值得关注的包括：DangerWorld for Safer Policy: Learning Safety-critical World Models for Safer Au；DexLoop: A Scalable, Generalizable, ... 本综述由规则引擎生成（DeepSeek API 不可用，自动降级），建议配置 DEEPSEEK_API_KEY 后重新运行以获得更完整的中文解读。

前 5 条（摘要为降级保留的英文原文，此处截断展示）：

| id | channel | score | title_en |
| --- | --- | --- | --- |
| arxiv-7e2d2dc95a09 | embodied | 95 | DangerWorld for Safer Policy: Learning Safety-critical World Models for Safer Autonomous Driving Policies |
| arxiv-298d5522bd38 | embodied | 95 | DexLoop: A Scalable, Generalizable, Asynchronous Learning System for Real-World Robot Post-training |
| rss-efa04a3b73d6 | cv | 87 | Undocumented credits Easter egg in Windows NT 4.0's AVI driver (mciavi32.dll) |
| arxiv-838d3d016813 | cv | 85 | MisLocus: A single-cell imaging benchmark for protein mislocalization |
| arxiv-0dfe8fea6f03 | cv | 85 | WorldAtlas: A Unified Large-Scale Benchmark for World Generation toward World Intelligence |

前端加载真实数据后的首页截图：`docs/screenshots/07-real-data-home.png`（1440px，控制台 0 errors / 0 warnings）。

## 8. Gate-02 交付项四：RSS 合法性

使用 `xml.etree.ElementTree.parse("public-data/rss.xml")` 校验通过：
根元素 `rss`，`version="2.0"`，`channel/item` 共 **30** 个。
XML 特殊字符由 ElementTree 自动转义；`pubDate` 使用 RFC 822 格式。

## 9. 已知问题与限制

- **DeepSeek 真实调用未验证**：环境无 `DEEPSEEK_API_KEY`，本次运行走降级兜底。
- **网络限制**：`huggingface.co` 与 `api.github.com` DNS 解析失败；Anthropic RSS 返回 404；AgFunderNews 返回 403；Hacker News 间歇性超时。因此 `agri_tech` 与 `opensource` 频道本次候选为 0。
- **arXiv 数据滞后**：API 最新提交日期为 2026-12-17，晚于设定的 3 天回看窗口，已按设计回退到最新条目并记录 WARNING。
- **规则归类误差**：无 LLM 校正时，HN 一条 Windows AVI 驱动帖子因命中 `video` 被归入 `cv`。配置 API Key 后由 DeepSeek 重新归类可消除。
- Task-01 的 Mock 数据已按本阶段要求被真实数据覆盖（`2026-12-20.json` 仍为 Task-01 Mock，用于归档切换验证）。

## 10. 配置密钥后的真实运行步骤

```bash
cd /e/Joker/pipeline
cp .env.example .env
# 编辑 .env，填入 DEEPSEEK_API_KEY=你的真实密钥（可选 GITHUB_TOKEN）
cd /e/Joker
python pipeline/build_data.py
```

运行后应看到 `DeepSeek 加工完成：调用 40+ 次，估算 token ...，降级 0 条`，
并生成中文 `summary_zh` / `highlights_zh` / 规范化 `tags` 与 LLM 生成的 `digest_summary`。

---

## 11. Task-02-fix：信源噪音治理与补验结果

### 11.1 修复内容（仅改动 `pipeline/`，未改 `frontend/` 任何代码或样式）

| 文件 | 修复 |
| --- | --- |
| `config.yaml` | arXiv 农业检索式绑定农业上下文并 `ANDNOT` 排除 astro-ph / physics.ao-ph / econ / q-fin |
| `config.yaml` | 新增 `exclude_keywords`、`off_topic_patterns`、`general_feed_tech_keywords` |
| `config.yaml` | Anthropic News RSS（实测 404）设为 `enabled: false`；AgFunderNews（httpx 实测仍 403）设为 `enabled: false`；新增实测 HTTP 200 的 Farm Progress 并加技术关键词过滤 |
| `sources.py` | 新增 `keyword_hit()` 词边界匹配；补齐浏览器请求头；`httpx.Client(..., trust_env=True)` 支持代理；通用新闻流技术关键词门槛与排除词；arXiv 逐查询异常隔离；RSS 过滤日志 |
| `scoring.py` | 新增 `is_noise()` 主题兜底过滤；`keyword_bonus` 改用词边界匹配；修正 `Hugging Face` 来源键 |
| `build_data.py` | dry-run 日志增加主题过滤移除计数 |

### 11.2 修复后 dry-run（`docs/Task-02-fix-dry-run.log`，192.70s）

| 信源 | 状态 | 原始条数 |
| --- | --- | --- |
| huggingface | failed（DNS） | 0 |
| arxiv | ok（ai 查询超时，其余 3 条成功并逐查询隔离） | 30 |
| rss | ok（OpenAI 8 / Google 7 / HN 3 / Farm Progress 0） | 18 |
| github | failed（DNS，连续 2 次后提前终止） | 0 |

- 原始合计 48 → 主题过滤移除 0 → 去重后 48 → 候选池 **40 条**，规则分 **57–95**
- 分布：`ai 10`、`cv 10`、`embodied 10`、`smart_agri 10`
- **噪声清除确认**：日志中不再出现 `habitability / M stars / electricity market / post-election / Windows NT / Easter egg / Market beyond your means` 等字样；前 5 条均为高相关 arXiv 论文（DangerWorld 95、DexLoop 95、MisLocus 85、WorldAtlas 85、DriveMirror 85）。
- 单元验证：`keyword_hit('rain','ai') == False`、`keyword_hit('avi','ai') == False`、`keyword_hit('AI model','ai') == True`；6 条已知噪声标题全部被 `is_noise()` 判为 True，5 条目标域标题全部为 False。

### 11.3 完整运行

**首次尝试（官方端点，`docs/Task-02-fix-run.log`，471.95s）**：`.env` 中的密钥被 `https://api.deepseek.com` 返回 **401 Authentication Fails**（响应掩码末四位 6228）；108 次调用、估算 token 19945、失败 36、降级 36 条。用户随后确认该密钥属于校内第三方网关。

**最终成功运行（网关端点，`docs/Task-02-fix-run-valid.log`，356.86s）**：将 `config.yaml` 的 `deepseek.base_url` 改为 `http://aihubapi.sdau.edu.cn/v1`、`model` 改为网关 `/v1/models` 返回的 `deepseek-v4.1-flash-1214` 后：

- **API 调用 39 次，估算 token 31736，失败 0，降级 0 条**（3 次 429 限流由第 2 次重试成功消化）。
- 写出 `public-data/2026-12-21.json`：**35 条，48.7 KB**；`index.json` latest=2026-12-21（2 天）；`rss.xml` 30 条；同步 4 个文件到前端。
- 最终分布：`ai 15`、`cv 8`、`embodied 3`、`smart_agri 9`（LLM 对部分条目做了跨频道修正）。
- 校验：**35/35 条 `summary_zh` 含中文，0 条降级标记，英文 `title_en` 全部原样保留**。
- 真实 DeepSeek 闭环验证通过。

### 11.4 更新后的样例（`public-data/2026-12-21.json`，真实中文加工结果）

`digest_summary`：

> 今日主线之一是具身智能与世界模型：从掩码视频-动作联合预测、度量几何推理基准，到协同占用世界模型与灵巧人形移动操作数据合成，重点在于把规划、推理与动作统一到可学习的表征与生成框架中。其二是3D/4D视觉与生成式建模：动态高斯泼溅的按需容量激活、结构化潜在空间的3D修复、医学图像翻译的自适应停止，以及AI生成图像检测的时间泛化评测，均强调效率、泛化与可靠性。农业科技方向覆盖开放词汇语义建图、RGB引导热红外超分、几何感知3D场景图遮挡推理、番茄成熟度数据集、近地土壤制图、施肥氧化亚氮预测与生菜生长状态空间建模，并延伸到地空异构机器人协同和无源无线湿度传感。污水处理多智能体框架则把机理模型、工程知识库与数字孪生结合，推动从情景模拟走向可解释的自适应低碳运行决策。

前 5 条完整 JSON：

```json
[
  {
    "id": "arxiv-eefce67ae42d",
    "title_en": "Masked Video-Action Prediction",
    "summary_zh": "论文提出 Video-Action Joint Predictor（VAJP），将轨迹表示为帧与动作交错的单一序列，并训练双向 Transformer 通过不同掩码统一完成前向预测、动作推断与规划，使规划转化为掩码推断而非搜索。作者识别并消除了朴素联合训练导致的“动作盲”坍缩，采用块跨度掩码和仅视觉正则化。仅 1.15M 参数的模型可在单次 1.8 ms 前向中完成无搜索规划，在 3D Cube 和 Navier-Stokes 任务上显著优于 CEM 基线，并平均超过 17 倍大的 DINO-WM 11%。",
    "highlights_zh": [
      "用统一掩码接口同时实现前向预测、动作推断和规划，无需独立逆动力学模型或策略头。",
      "块跨度掩码与仅视觉正则化解决了联合训练中的动作盲坍缩问题。",
      "1.15M 小模型单次前向即可无搜索规划，并在多个核心域及视觉扰动下保持强鲁棒性。"
    ],
    "url": "https://arxiv.org/abs/2612.29977",
    "source": "arXiv cs.CV",
    "channel": "cv",
    "tags": [
      "cs.CV",
      "cs.AI",
      "world model",
      "masked prediction",
      "video-action"
    ],
    "score": 86,
    "published_at": "2026-12-18T11:33:24+08:00"
  },
  {
    "id": "arxiv-8edd9a6b0012",
    "title_en": "Beyond Scene Geometry: Benchmarking and Enhancing Embodied Metric Reasoning",
    "summary_zh": "论文提出 ESQA 基准，包含 ScanNet 场景中的 170,251 个问题，覆盖 11 项任务，用于考察具身智能体在给定数值位姿与物理属性条件下的定量度量推理与动作相关几何判断。针对物体级视觉特征与智能体位姿表示相分离的问题，作者提出 SelfRel-a2o，通过联合场景-智能体变换下的自监督一致性以及位姿条件重建来学习智能体-物体几何表示，并用其调制对应视觉特征。实验显示，该方法在相对角度与相对位置阈值判断准确率上分别达到 39.93% 和 52.10%，比最强基线高 23.53 和 25.34 个百分点，并在多个现有情境问答基准与机器人采集场景上取得一致提升。",
    "highlights_zh": [
      "构建 ESQA 基准：170,251 个问题、11 项任务，首次系统评估依赖智能体位姿与物理属性的定量几何推理。",
      "提出 SelfRel-a2o，以自监督一致性与位姿条件重建学习智能体-物体几何表示，并用于视觉特征的查询级调制。",
      "相对角度、相对位置阈值准确率分别领先最强基线 23.53 与 25.34 个百分点，且无需目标域微调即可泛化到机器人采集场景。"
    ],
    "url": "https://arxiv.org/abs/2612.30012",
    "source": "arXiv cs.CV",
    "channel": "embodied",
    "tags": [
      "embodied AI",
      "3D scene understanding",
      "benchmark",
      "metric reasoning",
      "self-supervised learning"
    ],
    "score": 85,
    "published_at": "2026-12-18T12:19:03+08:00"
  },
  {
    "id": "arxiv-b3ee6c88dd79",
    "title_en": "CoWM-Forecast: A Collaborative Occupancy World Model for Dynamic 4D Scene Forecasting",
    "summary_zh": "本文提出 CoWM-Forecast，一种面向通信受限场景的协同占用世界模型，用于动态 4D 语义占用预测。该方法通过跨车共享码本的 CoTokenizer 将稠密占用栅格压缩为紧凑 BEV token 索引进行车际传输，并用 Cross-Agent Context 编码器与 Spatio-Temporal Propagation 解码器融合邻车与自身历史观测来预测未来自车中心占用状态。在 Co3SOP 与 CoHFF 数据集上，其在 1/2/3 秒预测时域上的语义 mIoU 相比现有最优基线分别相对提升 9.17% 和 12.52%，3 秒时域提升达 9.86% 和 13.72%。",
    "highlights_zh": [
      "提出协同占用世界模型 CoWM-Forecast，利用邻车共享观测突破自车视角遮挡与距离限制",
      "CoTokenizer 以共享码本压缩占用栅格为紧凑 BEV token，降低车际通信开销",
      "在 Co3SOP 与 CoHFF 上 1-3 秒时域 mIoU 相对提升 9.17%/12.52%，3 秒时域达 9.86%/13.72%"
    ],
    "url": "https://arxiv.org/abs/2612.29959",
    "source": "arXiv cs.CV",
    "channel": "cv",
    "tags": [
      "occupancy forecasting",
      "world model",
      "collaborative perception",
      "4D scene",
      "V2X"
    ],
    "score": 84,
    "published_at": "2026-12-18T11:19:13+08:00"
  },
  {
    "id": "arxiv-0f79adee1583",
    "title_en": "RipScape: A Multi-scene Rip Current Dataset with Diverse Environmental Conditions and Scene-invariant Detection",
    "summary_zh": "针对离岸流检测训练数据缺乏环境条件与观测视角多样性的问题，提出RipScape数据集，包含10,185张训练图像和24段测试视频，覆盖多海岸场景、环境动态与异质视角。基于该数据集构建场景不变离岸流检测器，抑制由环境与视角引起的特征变化，提升跨场景泛化能力。实验表明该数据集在多样性与真实性上优于现有基准，方法在复杂真实条件下具有更强泛化性能。",
    "highlights_zh": [
      "构建显式覆盖环境条件、时间上下文和观测视角变化的离岸流检测数据集RipScape",
      "提出场景不变检测器，缓解环境与视角导致的特征差异并提升跨场景泛化",
      "数据集与代码已公开，为真实海岸场景离岸流检测提供新基准"
    ],
    "url": "https://arxiv.org/abs/2612.30010",
    "source": "arXiv cs.CV",
    "channel": "cv",
    "tags": [
      "rip current detection",
      "dataset",
      "scene-invariant",
      "cross-scene generalization",
      "coastal vision"
    ],
    "score": 84,
    "published_at": "2026-12-18T12:15:30+08:00"
  },
  {
    "id": "arxiv-4ff311fbdad4",
    "title_en": "Flash4DGS: Fast and Compact 4D Gaussian Splatting for Dynamic Scene Rendering",
    "summary_zh": "Flash4DGS 针对动态场景的 4D 高斯泼溅渲染：如果对每个基元都完整分配角度-时间基，存储和计算开销会很高，因此本文提出一种按需激活外观容量的方法。该方法从基础颜色出发，用零系数探测候选 4D 球谐（4DSH）频带，再依据跨观测的梯度一致性生成有界系数更新，并且只有在两个独立采样观测集上联合降低渲染损失时才接受更新。在 Neural 3D Video 上，该方法在与 Uniform 4DSH 相同的 7k 次迭代下将 PSNR 提升 0.86 dB；只有 6.4% 的非 DC 系数行被激活，模型缩小 4.8 倍，渲染速度达到 1841 FPS。",
    "highlights_zh": [
      "提出“先验证、后激活”的稀疏 4DSH 容量分配策略，避免为所有高斯基元统一分配高维角度与时间基。",
      "利用零系数探测和跨观测梯度一致性，只在两个独立采样观测集上联合降低渲染损失时才接受系数更新。",
      "在 Neural 3D Video 上：PSNR 提升 0.86 dB，仅 6.4% 的非 DC 系数行被激活，模型缩小 4.8 倍，渲染速度达到 1841 FPS；并在 MeetRoom、Technicolor、VRU Basketball 上完成验证。"
    ],
    "url": "https://arxiv.org/abs/2612.30011",
    "source": "arXiv cs.CV",
    "channel": "cv",
    "tags": [
      "4D Gaussian Splatting",
      "动态场景渲染",
      "球谐函数",
      "模型压缩",
      "cs.CV"
    ],
    "score": 85,
    "published_at": "2026-12-18T12:18:10+08:00"
  }
]
```

### 11.5 前端与校验

- `npm run build` 零报错；截图 `docs/screenshots/07-real-data-home.png`（1440px，35 条真实采集数据、中文摘要与中文综述、英文原标题保留，控制台 0 errors / 0 warnings）。
- 前端源码哈希与 Gate-01 **完全一致**：`package.json` `f092a2fe...`、`vite.config.ts` `1567cf65...`、`src/App.tsx` `6f9a1e1f...`、`src/components/NewsCard.tsx` `9afd7241...`、`src/index.css` `f7d49d25...`，未误改。
- `docs/SHA256SUMS.txt` 已更新，覆盖 `pipeline/` 全部代码与配置及前端/数据文件，`sha256sum -c` 0 失败。

### 11.6 结论与剩余限制

- **真实 DeepSeek 闭环验证已完成**：39 次调用、0 降级、35/35 中文摘要、英文原标题完整保留。
- 网关限流为 15 请求/分钟，3 次 429 已由指数退避重试消化，未产生降级。
- 网络可达时仍可恢复 huggingface / GitHub / AgFunderNews 信源，以覆盖 `opensource` 与 `agri_tech` 频道；本次 `opensource` 候选为 0。
- 密钥仅存于 `pipeline/.env`（已在 `.gitignore` 中），报告与日志中只出现 API 返回的掩码末四位，未泄露完整密钥。
