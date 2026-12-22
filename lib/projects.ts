export interface ProjectImage {
  src: string;
  caption: string;
  caption_zh?: string;
}

export interface Project {
  slug: string;
  title: string;
  title_zh?: string;
  description: string;
  description_zh?: string;
  detail: string;
  detail_zh?: string;
  tags: string[];
  href: string;
  demoHref?: string;
  reportHref?: string; // a write-up hosted on this site, opened in the browser's PDF viewer
  reportKind?: "report" | "slides"; // what reportHref points to; decides the button label (default "report")
  highlight: boolean;
  highlightOrder?: number; // lower = earlier in homepage highlights
  period: string;
  completedAt: string; // YYYY-MM for sorting
  images?: ProjectImage[];
}

export const projects: Project[] = [
  {
    slug: "tsmc-investment-report",
    title: "TSMC Investment Report",
    title_zh: "台积电投资研究报告",
    description:
      "An investment report on TSMC, the manufacturer behind the most advanced chips from Nvidia, Apple and AMD. It rates the stock a buy, backed by a financial model built from the company's filings and forecast through 2028.",
    description_zh:
      "一份台积电（TSMC）投资报告。台积电为英伟达、苹果和 AMD 制造最先进的芯片。报告给出「买入」评级，依据是一套根据公司财报搭建、预测到 2028 年的财务模型。",
    detail: `TSMC (Taiwan Semiconductor Manufacturing Company) makes chips that other companies design: nearly every advanced processor from Nvidia, Apple, AMD and Broadcom comes out of its factories. This report asks whether the stock is worth buying, and its answer is yes: a BUY rating and a price target of NT$2,703 (New Taiwan dollars), 34% above the NT$2,010 the stock closed at on December 11, 2026.

The argument in one line: TSMC is the toll collector of advanced computing. Whichever company wins the race in AI chips, its chips still have to be made by TSMC. Because TSMC only manufactures and never competes with its customers, they trust it with their most valuable designs. Its rivals Samsung and Intel cannot make the same promise, because both sell chips of their own.

The numbers back this up. In 2025 TSMC earned a 52% return on the money invested in its business, about five times what its investors require, and even in the 2023 industry downturn that return was still 31%. Behind the report is an earnings model built in Excel from TSMC's public filings. It forecasts the company's results through 2028 and assumes growth slows after 2026 instead of continuing at today's pace.

The price target values TSMC at 13 times its forecast 2028 operating profit before depreciation. A second method, a discounted cash flow (future cash converted into today's money), is used as a cross-check and also puts the stock above its market price. The report is just as specific about what could go wrong: TSMC's most advanced factories are concentrated in Taiwan, and its growth depends heavily on AI spending. If investors went back to valuing TSMC the way they did at its 2022 low, the same forecast would be worth about NT$1,560 per share, roughly 22% below the NT$2,010 closing price.

This analysis is for informational purposes only and does not constitute investment advice. The full report is linked below.`,
    detail_zh: `台积电（TSMC）是一家芯片代工厂：别的公司设计芯片，它负责制造，英伟达、苹果、AMD 和博通几乎所有的先进处理器都出自它的工厂。这份报告要回答的问题是：它的股票值不值得买？报告的结论是值得：评级为「买入」，目标价为 2,703 新台币，比 2026 年 12 月 11 日的收盘价 2,010 新台币高 34%。

核心观点可以用一句话概括：台积电是先进计算的「收费站」。无论哪家公司在 AI 芯片的竞争中胜出，它的芯片都得交给台积电来造。台积电只做制造，从不与客户竞争，客户因此放心把最有价值的设计交给它。它的对手三星和英特尔给不了同样的承诺，因为它们自己也卖芯片。

财务数据印证了这个判断。2025 年，台积电的投入资本回报率达到 52%，也就是投在业务里的每 100 元一年能赚到 52 元，大约是投资者所要求回报率的五倍；即使在 2023 年的行业低谷，这一回报率也还有 31%。报告背后是一套用 Excel 搭建的盈利预测模型，数据来自台积电的公开财报。模型把公司业绩预测到 2028 年，并假设 2026 年之后增长放缓，而不是照现在的速度一直涨下去。

目标价的算法是：按 2028 年预测营业利润（未扣除折旧）的 13 倍给台积电估值。报告还用现金流折现法（把未来预计赚到的现金折算成今天的钱）做了印证，得出的价值同样高于当时的股价。报告对风险同样写得很具体：台积电最先进的工厂集中在台湾，增长又高度依赖 AI 支出。如果市场给台积电的估值跌回 2022 年低点时的水平，按同样的预测，每股只值约 1,560 新台币，比 2,010 新台币的收盘价低约 22%。

本分析仅供参考，不构成投资建议。完整报告见下方链接。`,
    tags: ["Equity Research", "Valuation", "Financial Modeling", "Excel"],
    href: "",
    reportHref: "/projects/tsmc-investment-report.pdf",
    highlight: false,
    period: "Dec 2026",
    completedAt: "2026-12",
  },
  {
    slug: "epidemic-engine",
    title: "The Epidemic Engine",
    title_zh: "The Epidemic Engine：疫情风险预警系统",
    description:
      "An end-to-end data pipeline on Kubernetes that turns a simulated feed of public-health events from five U.S. cities into hourly outbreak-risk decisions. It combines exactly-once event routing on Kafka, Spark analytics, a model that is retrained daily and promoted only when it passes checks, and pipeline monitoring.",
    description_zh:
      "一条运行在 Kubernetes 上的端到端数据流水线：把美国五座城市的模拟公共卫生数据流转化为每小时一次的疫情风险判断。它包括基于 Kafka 的恰好一次事件路由、Spark 分析、每天重新训练且通过检验才上线的模型，以及流水线监控。",
    detail: `The Epidemic Engine reads a simulated feed of public-health events from five U.S. cities. The feed covers six event types, including clinic visits, symptom reports, hospital admissions and emergency incidents. Every hour, the system turns these events into an outbreak-risk decision for each city: LOW, WATCH or ALERT. It runs end to end inside a single Kubernetes namespace with 6 CPUs and 8 GiB of memory, shared with the Kafka broker.

## How It Works

Event stream → Validate & route → Analytics & features → Train & promote → Hourly decisions → Monitoring

**Validate and route.** An hourly Tekton pipeline checks each event against a written data contract. Valid events go to one Kafka topic per event type. Malformed events go to a quarantine topic, along with every rule they broke, so no data is lost.

**Analytics and features.** Spark jobs compute analytics into PostgreSQL and MongoDB and build hourly feature rows for the model. A job can be rerun safely: a rerun replaces its earlier results instead of duplicating them.

**Train and promote.** A logistic regression is retrained every day. A new version replaces the active one only if its predictions in Spark and in the Python inference service agree, and it scores at least as well as the active model on held-out days.

**Decide.** Every hour, an inference service chooses the status with the lowest expected cost, using a configurable cost table in which missing an ALERT costs far more than a false alarm. It stores each decision with the three features that contributed most to it. On three held-out days, this rule cut the total decision cost by 38% compared with picking the most likely status, and still caught every ALERT hour.

**Monitor.** Scheduled checks raise an alert when a stage of the pipeline falls behind, or when the live model's macro-F1 score on recent labeled hours drops below a threshold.

## Highlights

**Exactly-once routing.** Routed events, quarantine records and Kafka offsets are committed in one transaction. We killed a run partway through to show that no event is lost or routed twice: the rerun committed 1,804 messages, none of them twice.

**Data-driven design choices.** We found 88,270 event IDs shared by different events. Removing duplicates by ID alone would have deleted real events, so an event's identity is its ID plus its timestamp. Human reviewers also corrected 39% of the feed's automated ALERT labels, so training waits 24 hours, until a label can no longer be corrected, before using it.

**Safe model updates.** A rejected model never replaces the active one. We deliberately deployed a broken model, and the monitoring check flagged it about 12 hours later, as soon as it had enough labeled hours to judge it.

**Tested on every change.** GitHub Actions runs 209 automated tests on every pull request.

**Scale.** The first pipeline run processed over one million events in about two minutes.

## Tech Stack

Python · Apache Kafka · Apache Spark (PySpark, MLlib) · Kubernetes · Tekton · PostgreSQL · MongoDB · GitHub Actions`,
    detail_zh: `The Epidemic Engine 读取美国五座城市的模拟公共卫生数据流。数据流包含六类事件，包括门诊就诊、症状报告、入院和急救事件等。每小时，系统把这些事件转化为每座城市的疫情风险判断：LOW、WATCH 或 ALERT。整套系统端到端运行在同一个 Kubernetes 命名空间里，资源配额为 6 核 CPU 和 8 GiB 内存，并与 Kafka broker 共用。

## 工作原理

事件流 → 校验与路由 → 分析与特征 → 训练与上线 → 每小时判断 → 监控

**校验与路由。** 一条每小时运行的 Tekton 流水线按照成文的数据契约校验每一条事件。合格的事件按类型写入各自的 Kafka 主题，每类一个；不合格的事件连同它违反的每一条规则一起写入隔离主题，所以不会丢数据。

**分析与特征。** Spark 作业把分析结果写入 PostgreSQL 和 MongoDB，并为模型生成每小时一行的特征数据。作业可以放心重跑：重跑会覆盖之前的结果，不会产生重复数据。

**训练与上线。** 逻辑回归模型每天重新训练一次。新版本必须同时满足两个条件才会替换线上模型：它在 Spark 和 Python 推理服务中的预测结果一致；它在留出的几天数据上的得分不低于线上模型。

**判断。** 每小时，推理服务按一张可配置的代价表，选出期望代价最低的状态；在这张表里，漏报一次 ALERT 的代价远高于一次误报。每个判断都会连同贡献最大的三个特征一起保存。在留出的三天数据上，与「选可能性最大的状态」相比，这条规则把决策总代价降低了 38%，而且没有漏掉任何一个本该是 ALERT 的小时。

**监控。** 流水线的某个环节出现滞后时，定时检查会发出告警；线上模型在最近一批已有标签的小时数据上 macro-F1 低于阈值时，也会告警。

## 亮点

**恰好一次路由。** 路由后的事件、隔离记录和 Kafka 偏移量在同一个事务里提交。我们把一次运行中途强行终止，以验证事件既不会丢失，也不会被重复路由：重跑提交了 1,804 条消息，没有一条重复。

**由数据决定的设计。** 我们发现有 88,270 个事件 ID 被不同的事件共用。只按 ID 去重会删掉真实的事件，所以事件的唯一标识是「ID 加时间戳」。另外，数据流中自动生成的 ALERT 标签有 39% 后来被人工审核更正，所以训练要等满 24 小时、标签不能再被更正之后，才使用这些标签。

**安全的模型更新。** 未通过检验的模型绝不会替换线上模型。我们故意部署了一个有问题的模型：大约 12 小时后，已有标签的小时数刚够用来评估，监控检查就发出了告警。

**每次改动都经过测试。** 每次提交 pull request，GitHub Actions 都会运行 209 项自动化测试。

**规模。** 流水线第一次运行就在大约两分钟内处理了一百多万条事件。

## 技术栈

Python · Apache Kafka · Apache Spark（PySpark、MLlib）· Kubernetes · Tekton · PostgreSQL · MongoDB · GitHub Actions`,
    tags: ["Python", "Apache Kafka", "Apache Spark", "Kubernetes", "Machine Learning"],
    href: "",
    reportHref: "/projects/epidemic-engine-slides.pdf",
    reportKind: "slides",
    highlight: false,
    period: "Sep 2026 – Dec 2026",
    completedAt: "2026-12",
  },
  {
    slug: "llm-idea-space",
    title: "LLM Idea Space: Prompt Language vs. Stated Context",
    title_zh: "大语言模型的创意空间：提示语言 vs. 明示语境",
    description:
      "A pre-registered study of whether an LLM comes up with different ideas when asked in Chinese instead of English. Across four models and 6,000 generated ideas, one added sentence saying the idea is for China changed the ideas far more than switching the language did.",
    description_zh:
      "一项预注册研究：同一个大语言模型，用中文提问和用英文提问，给出的想法会不一样吗？在四个模型、6,000 条生成结果中，只加一句话说明想法面向中国，带来的改变就远远超过切换语言本身。",
    detail: `If you ask the same AI model for an idea in Chinese instead of English, do you get different ideas? And if you do, is it the language doing the work, or the cultural context the language brings to mind? This project is an experiment designed to tell those two apart. It was pre-registered: the expected results, the amount of data and the rules for judging the outcome were written down and locked before the main run.

Each model was asked for one idea at a time under three versions of the same prompt: plain English, English with one added sentence saying the idea is for the Chinese context, and a sentence-by-sentence Chinese translation. A second, independent batch of the English prompt showed how much two runs differ by chance alone. The experiment covered two tasks (a consumer product idea and a scientific research idea), three models from OpenAI, Google and DeepSeek, and a fourth from Alibaba held back to re-test the conclusions on fresh data: 6,000 generated ideas in total.

To compare what the models came up with, a separate AI model acted as a judge and grouped the answers into distinct ideas. Its accuracy was checked against a set of answer pairs marked by hand as the same idea or different ideas, before any of the main results were computed. The analysis borrows tools ecologists use to count species: how many distinct ideas a model can reach, how often each one shows up, and how much two sets of ideas overlap.

The result was the opposite of what the study expected going in. Prompting in Chinese does change the mix of ideas, but they stay in the same neighborhood as the English ones: the model mostly reshuffles how likely each idea is. One English sentence naming the Chinese context, on the other hand, moved every model to an almost entirely different set of ideas. Writing in Chinese did not, by itself, make the models think about China. At most 23% of the Chinese-prompt answers mentioned anything specific to China, against 100% of the answers to the prompt with the context sentence. The pattern held in all four models and both tasks.

Two side findings. How many different ideas a model produces depends far more on the model than on the language: one model that kept repeating the same handful of product ideas in English opened up in Chinese, while the other three narrowed. And the ideas from both the Chinese prompt and the context-sentence prompt were generally rated as less valuable than the plain-English ones, mostly because they were harder to carry out. An AI judge and a person rating them without knowing which prompt they came from agreed on this. The clearest exception was the model held back for the re-test, whose product ideas were rated higher under those two prompts than in plain English.

The whole pipeline is written in Python, from collecting the models' answers through an API to the statistics and figures. The full 18-page report is linked below; the code, data and pre-registration are in the repository.`,
    detail_zh: `同一个 AI 模型，用中文而不是英文向它要一个想法，得到的想法会不一样吗？如果会，起作用的是语言本身，还是语言所带出的文化语境？这个项目是一项实验，目的就是把这两者区分开。实验做了预注册：预期结果、数据量和判定规则都在正式运行前写明并锁定。

每个模型都要在同一条提示的三个版本下作答，每次只给出一个想法。三个版本分别是：纯英文；英文加一句说明「面向中国语境」的话；以及逐句对应的中文翻译。另外再独立跑一批相同的英文提示，用来衡量：即使提示完全相同，两次运行的结果也会因为随机性相差多少。实验包含两类任务（消费产品创意与科研选题）、来自 OpenAI、Google 和 DeepSeek 的三个模型，以及一个事先留出、用于在全新数据上复核结论的第四个模型（来自阿里巴巴），总计生成 6,000 条想法。

为了比较模型给出的内容，先由另一个 AI 模型充当评审，把回答归并为一个个不同的想法；它的准确性用一批人工标注为「同一想法」或「不同想法」的回答对检验过，标注在计算任何正式结果之前完成。分析方法借用了生态学家统计物种的工具：一个模型总共能想到多少种不同的想法、每种想法出现得有多频繁、两组想法之间有多少重叠。

结果与研究开始时的预期正好相反。用中文提问确实会改变想法的分布，但这些想法仍然落在与英文想法相同的区域里，模型主要只是调整了每个想法出现的概率。而一句点明中国语境的英文，却让每个模型都转向了一组几乎完全不同的想法。单纯用中文写提示，并不会让模型去「想中国的事」：中文提示下最多只有 23% 的回答提到了中国特有的内容，而加了语境句的提示是 100%。这一规律在四个模型、两类任务中全部成立。

另有两个附带发现。模型能想出多少种不同的想法，受模型本身的影响远大于受语言的影响：有一个模型在英文下反复给出同样几个产品创意，换成中文后打开了思路，另外三个模型的思路却收窄了。此外，无论是中文提示，还是加了语境句的英文提示，所产生的想法总体上都被评为不如纯英文提示的有价值，主要是因为可行性较差；AI 评审和不知道想法出自哪种提示的人工评分结论一致。最明显的例外是用于复核的那个模型：它的产品创意在这两种提示下的评分反而高于纯英文。

整套流程用 Python 编写，从通过 API 收集模型的回答，到统计分析和作图。完整的 18 页报告见下方链接；代码、数据和预注册文档都在项目仓库中。`,
    tags: ["Python", "LLM Evaluation", "Experimental Design", "Statistics"],
    href: "https://github.com/SHyalan12/llm-idea-space",
    reportHref: "/projects/llm-idea-space-report.pdf",
    highlight: true,
    highlightOrder: 1,
    period: "Jul 2026 – Oct 2026",
    completedAt: "2026-10",
  },
  {
    slug: "bcan-boston-heating",
    title: "Boston Building Heating Systems: BCAN Data Integration",
    title_zh: "波士顿建筑供暖系统：BCAN 数据整合",
    description:
      "Building-level dataset integrating three City of Boston public datasets to infer heating systems, paired with a client-facing property map that helps BCAN identify high-emission buildings for decarbonization outreach.",
    description_zh:
      "整合波士顿市三套公开数据集，构建建筑级别的供暖系统推断数据集，并配套一个面向客户的房产地图，帮助 BCAN 识别高排放建筑，推动脱碳外展工作。",
    detail: `Created a building-level dataset for heating-system inference by integrating three City of Boston public datasets using Python and pandas, with parcel ID matching and address standardization to reconcile records across sources that don't share a common key.

Screened unstructured permit comments with a hybrid of keyword rules and API-based LLM prompts, surfacing records tied to heating installation, replacement, upgrade, and fuel conversion — turning free-text permit notes into structured signals.

Designed a client-facing Boston property map with search, filters, and exportable results, helping the Boston Climate Action Network (BCAN) identify likely high-emission heating systems and target buildings for decarbonization outreach.`,
    detail_zh: `使用 Python 与 pandas 整合波士顿市三套公开数据集，通过地块 ID 匹配与地址标准化，将缺乏统一主键的多源记录对齐，构建出建筑级别的供暖系统推断数据集。

针对非结构化的施工许可备注，结合关键词规则与基于 API 的大语言模型提示，筛选出涉及供暖系统安装、更换、升级与燃料转换的记录，将自由文本转化为结构化信号。

设计了一套面向客户的波士顿房产地图，支持搜索、筛选与结果导出，帮助 Boston Climate Action Network（BCAN）识别可能的高排放供暖建筑，为脱碳外展工作精准定位目标。`,
    tags: ["Python", "LLM", "Data Integration", "Data Visualization"],
    href: "",
    demoHref: "https://bcan.vercel.app/",
    highlight: true,
    highlightOrder: 3,
    period: "Jan 2026 – May 2026",
    completedAt: "2026-05",
  },
  {
    slug: "progressive-mass",
    title: "Progressive Mass: Home Rule Petition",
    title_zh: "Progressive Mass：自治请愿数据分析",
    description:
      "End-to-end data pipeline using the MA Legislature Public API to collect and structure 10 years of petition data. Built a refiling fatigue analysis dashboard to quantify repeated filings and their impact on success rates.",
    description_zh:
      "基于马萨诸塞州立法机构公开 API，构建端到端数据管道，采集整理十年请愿数据，并通过仪表板量化反复提交对请愿成功率的影响。",
    detail: `Built an end-to-end data pipeline using the Massachusetts Legislature Public API to collect and structure over 10 years of Home Rule Petition data. The pipeline ingests raw legislative records, normalizes them into a structured SQL schema, and surfaces patterns across petition cycles.

Developed a refiling fatigue analysis dashboard to quantify how repeatedly filing the same petition correlates with long-term success or failure rates. The analysis revealed meaningful trends in legislative persistence and outcome probability over time.

Due to data closure restrictions, the linked page shows only the project poster and a summary of key outcomes.`,
    detail_zh: `基于马萨诸塞州立法机构公开 API，构建了一套端到端数据管道，采集并整理了十年以上的自治请愿历史数据。管道将原始立法记录标准化为结构化 SQL 模式，并梳理出跨届请愿的规律性变化。

开发了一套「反复提交疲劳」分析仪表板，量化同一请愿多次提交与长期成功或失败率之间的相关性，揭示了立法坚持度与结果概率随时间演变的内在规律。

由于数据保密限制，项目页面仅展示项目海报及核心成果摘要。`,
    tags: ["Python", "SQL", "Data Pipeline", "API"],
    href: "https://www.linkedin.com/in/hongyaoshao/overlay/Project/1195618083/treasury/?profileId=ACoAAFJYEjgBric1E2h3quoOjgbC0F9Rw06BwSU",
    highlight: false,
    period: "Sep 2025 – Dec 2025",
    completedAt: "2025-12",
  },
  {
    slug: "llm-article-summarizer",
    title: "LLM Article Summarizer",
    title_zh: "大语言模型文章摘要工具",
    description:
      "LLM-powered article analyzer exploring how prompt design influences model outputs. Demonstrates the impact of prompt engineering on summarization quality and response variability.",
    description_zh:
      "基于大语言模型的文章分析工具，探究提示词设计对模型输出的影响，展示提示工程在摘要质量与结果一致性上的实质差异。",
    detail: `Built an LLM-powered article analysis tool that takes arbitrary web articles as input and generates structured summaries using large language models. The core focus was exploring how prompt design — instruction framing, few-shot examples, output format constraints — influences the quality, consistency, and variability of model outputs.

The project demonstrates concrete differences between naive and engineered prompts: structured prompts with explicit role instructions and output templates consistently produced more accurate and stable summaries compared to open-ended prompts.`,
    detail_zh: `构建了一款基于大语言模型的文章分析工具，输入任意网页文章，生成结构化摘要。核心研究方向是提示词设计——指令框架、少样本示例、输出格式约束——如何影响模型输出的质量、一致性与变异性。

实验结果表明，精心设计的提示词与随意的提示词之间存在显著差距：带有明确角色指令和输出模板的结构化提示，相比开放式提示，能持续生成更准确、更稳定的摘要。`,
    tags: ["Python", "LLM", "NLP", "Prompt Engineering"],
    href: "https://github.com/SHyalan12/article_summarizer",
    highlight: false,
    period: "Nov 2025",
    completedAt: "2025-11",
  },
  {
    slug: "emotion-recognition-audio",
    title: "Emotion Recognition from Audio",
    title_zh: "基于音频的情绪识别",
    description:
      "Python/TensorFlow pipeline that transforms raw audio into mel-spectrograms for CNN-based emotion classification. Fine-tuned model performance through structured hyperparameter sweeps across speech and song datasets.",
    description_zh:
      "使用 Python/TensorFlow 将原始音频转换为梅尔频谱图，训练 CNN 模型进行情绪分类，通过系统化超参数调优在歌唱与语音数据集上提升模型性能。",
    detail: `Emotions shape how we communicate — but can a machine learn to hear them? This project explores that question by training CNN models to recognize emotions directly from audio, without ever reading a word.

The key idea: convert raw audio into spectrograms — visual "heat maps" that reveal how the frequencies of a sound change over time. Instead of processing waveforms, the model looks at these images and learns to distinguish patterns tied to emotions like anger, calm, happiness, or sadness. Audio clips were sourced from the RAVDESS dataset, covering both song and speech.

One early insight was that song and speech carry emotion very differently, so we trained two separate models. The song model reached 77.60% validation accuracy, performing best on neutral, angry, calm, and happy. The speech model reached 62.77%, best on disgust, calm, and angry — speech emotion proved harder to generalize.

To make the models more robust, we applied data augmentation: adding background noise, shifting pitch, and modifying playback speed to expand the training set and reduce overfitting.

As a fun real-world test, we ran the model on a spectrogram generated from a real lecture recording — a professor saying "please fill out course evaluation when you get back to your dorm." The model's prediction: calm, with 95% confidence.

The trained model is also deployed as an interactive demo on Hugging Face Spaces — upload your own audio clip and see what the model hears.`,
    detail_zh: `情绪主导着我们的沟通方式——但机器能学会「听懂」情绪吗？本项目训练 CNN 模型，让其直接从音频中识别情绪，无需理解任何文字。

核心思路：将原始音频转化为频谱图——一种可视化的「热力图」，展示声音频率随时间的变化规律。模型通过分析这些图像，学习辨别与愤怒、平静、快乐、悲伤等情绪相关联的声学特征。音频数据来自 RAVDESS 数据集，涵盖歌唱与语音两类。

研究发现，歌唱与语音在情绪表达上差异显著，因此分别训练了两个模型。歌唱模型验证集准确率达 77.60%，在中性、愤怒、平静和快乐情绪上表现最佳；语音模型达到 62.77%，在厌恶、平静和愤怒上表现较好——语音情绪的泛化难度更大。

为增强模型鲁棒性，采用了数据增强策略：添加背景噪音、变换音调、调整播放速度，扩充训练集并降低过拟合。

作为趣味测试，我们对一段真实课堂录音生成频谱图并输入模型——内容是教授说"请回宿舍后填写课程评价"。模型的预测结果：平静，置信度 95%。

训练完成的模型已部署为 Hugging Face Spaces 上的交互式 Demo——上传你自己的音频片段，听听模型「听」到的情绪。`,
    tags: ["Python", "TensorFlow", "CNN", "Librosa"],
    href: "https://github.com/SHyalan12/Emotion-Recognition-from-Audio-Using-CNN-Based-Spectrogram",
    demoHref: "https://huggingface.co/spaces/shhyalan/emotion-recognition",
    highlight: true,
    highlightOrder: 2,
    period: "Feb 2025 – May 2025",
    completedAt: "2025-05",
    images: [
      {
        src: "/projects/03-01-05-01-01-01-01.png",
        caption: "Speech spectrogram — angry emotion. Brighter regions indicate higher energy frequencies, characteristic of the sharp, high-intensity vocal patterns of anger.",
        caption_zh: "语音频谱图——愤怒情绪。高亮区域代表高能量频率，对应愤怒情绪中尖锐、高强度的声学特征。",
      },
    ],
  },
  {
    slug: "us-highway-structure",
    title: "US Highway Network Structure Analysis",
    title_zh: "美国公路网络结构分析",
    description:
      "Graph analysis of the US interstate highway network in Rust, using degree and closeness centrality to rank states by their strategic importance in the national road system.",
    description_zh:
      "用 Rust 对美国州际公路网络进行图分析，通过度中心性与接近中心性指标评估各州在全国路网中的战略地位。",
    detail: `Modeled the US highway system as a graph — states as nodes, highways as edges — and used Rust to compute which states are most critical to national connectivity.

Two metrics were applied: degree centrality (how many direct highway links a state has) and closeness centrality (how efficiently a state can reach every other state). North Carolina ranked highest for direct connections with 49 links, while Missouri topped overall network centrality.

Built using the petgraph library with Dijkstra's algorithm for shortest-path calculations. Raw highway data was sourced from Kaggle, filtered to remove decommissioned routes, and processed into ranked CSV outputs.`,
    detail_zh: `将美国公路系统建模为图结构——以州为节点，以公路为边——用 Rust 计算哪些州对全国路网连通性最为关键。

应用了两项指标：度中心性（一个州直接相连的公路数量）和接近中心性（一个州到达其他所有州的效率）。北卡罗来纳州以 49 条直连公路在度中心性上排名第一，而密苏里州在整体网络中心性上位居榜首。

项目基于 petgraph 库构建，采用 Dijkstra 算法计算最短路径。原始公路数据来源于 Kaggle，经过滤除已废除路线的处理后，输出为带排名的 CSV 文件。`,
    tags: ["Rust", "Graph Theory", "Network Analysis", "Data Structures"],
    href: "https://github.com/SHyalan12/US_Highway_Structure",
    highlight: false,
    period: "Mar 2024 – May 2024",
    completedAt: "2024-05",
  },
  {
    slug: "delivery-performance-dynamics",
    title: "Delivery Performance Dynamics Analysis",
    title_zh: "配送绩效动态分析",
    description:
      "Statistical and machine learning analysis of delivery performance data, identifying key correlations between personnel performance, delivery times, and customer satisfaction.",
    description_zh:
      "运用统计学与机器学习方法分析配送绩效数据，识别人员表现、配送时效与客户满意度之间的关键关联。",
    detail: `Analyzed a real-world delivery dataset to understand what drives performance and customer satisfaction. Using OLS regression and ANOVA, identified statistically significant correlations between personnel metrics, delivery times, and satisfaction scores — separating signal from noise in a multi-variable environment.

Built machine learning models in Python, including Random Forests, to predict delivery time and rank the factors with the most impact on overall efficiency. The final model achieved an F1 score above 0.85, demonstrating strong predictive accuracy across the test set.

The project highlighted how operational decisions — staffing, routing, and workload distribution — compound in their effect on end-to-end delivery performance.`,
    detail_zh: `对真实配送数据集进行分析，探究影响绩效与客户满意度的核心因素。借助 OLS 回归与方差分析（ANOVA），识别出人员指标、配送时效与满意度评分之间具有统计显著性的相关关系，从多变量环境中提取有效信号。

使用 Python 构建机器学习模型（包括随机森林），预测配送时效并对整体效率影响最大的因素进行排序，最终模型 F1 分数超过 0.85，在测试集上表现出较强的预测能力。

项目揭示了运营决策——人员配置、路线规划与工作量分配——如何在端到端配送绩效上产生复合影响。`,
    tags: ["Python", "Scikit-Learn", "OLS Regression", "ANOVA", "Random Forest"],
    href: "",
    highlight: false,
    period: "Oct 2023 – Dec 2023",
    completedAt: "2023-12",
  },
];

export const sortedProjects = [...projects].sort((a, b) =>
  b.completedAt.localeCompare(a.completedAt)
);

export function getProjectBySlug(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}

export function getHighlightedProjects(): Project[] {
  return [...projects]
    .filter((p) => p.highlight)
    .sort((a, b) => (a.highlightOrder ?? 999) - (b.highlightOrder ?? 999));
}
