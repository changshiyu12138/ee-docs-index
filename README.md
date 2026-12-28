# 硬件设计文档索引 · 多厂商官方技术文档

**在线访问：<https://changshiyu12138.github.io/ee-docs-index/>**

一份从 TI、Nexperia（安世半导体）、ADI（含 Maxim）、ST、NXP、Renesas、Microchip、Infineon、onsemi、Wolfspeed、ROHM、MPS、Cirrus Logic、Silicon Labs、TE Connectivity、Molex、AMD Xilinx、Intel Altera、TDK、Murata、Vishay 二十一家官网里筛出来的技术文档索引，做成一个可以直接打开的网页。

本地打开方式：双击 `index.html`。不需要服务器、不需要联网（除了点文档链接时）。

---

## 收什么，不收什么

只收**跨产品、讲工程方法论**的文档：

- 应用手册 / Application Note
- 设计指南、系统级设计方法
- PCB 布局、接地、EMI/EMC 抑制指南
- 选型指南、误差分析、噪声分析
- 成体系的教材与教程（如 ADI 的 MT 系列、TI 的 Analog Design Journal）

**不收**：单颗芯片的 datasheet、产品页、营销白皮书、封装/环保/供应商政策类文档。

判断标准很简单：读完能不能改变你画板子、算参数、排查问题的方式。做不到的就不进这份索引。

新增厂商必须先找到官网精选文章/专题索引，再按索引全量收录，不允许自行限制篇数；详见 [收录政策](docs/collection-policy.md)。

## 当前规模

| 厂商 | 篇数 | 主要构成 |
|---|---:|---|
| TI | 162 | SLYT 123、SLAA 9、SLYY 7、SNVA/SNLA 8、SLUP 4、SLOD 1、其它应用报告 10 |
| Nexperia | 226 | 原有 47 篇 + 官方 Documentation Center 缺口 175 篇 + 2 篇手册种子 + 2 个官方索引页 |
| ADI（含 Maxim 归档） | 455 | 原有 52 篇 + Maxim Integrated 工程方法文档 403 篇（来自 ADI 官方站内搜索索引） |
| ST | 23 | MCU、模拟与功率基础应用笔记，加 ESD Documentation 专题 10 篇 |
| NXP | 29 | 原有通用硬件文档，加 General Device Technology Application Notes 官方表 18 条（4 条重叠） |
| Renesas | 20 | 官方 Document Search / MCP 检索出的跨产品硬件方法论专题集合 |
| Microchip | 24 | 原有通用硬件文档，加 Analog and Interface Guide Volume 1 目录 10 篇 |
| Infineon | 65 | PSoC 6 / PSoC 4 / CoolSiC 官方应用笔记索引全量 + 功率器件种子 + 3 个索引页 |
| onsemi | 33 | System Solution Guides 官方索引 32 篇 + 索引页 |
| Wolfspeed | 40 | Knowledge Center 128 条中保留的 36 篇工程文档 + 3 篇官方 PDF + 索引页 |
| ROHM | 46 | Tech Web 官方下载索引 31 篇 + 14 篇专题文章 + 索引页 |
| MPS | 73 | Application Notes 官方索引 72 篇 + 索引页 |
| Cirrus Logic | 47 | 官方 Resource Library 中 Application Note 全量 47 篇 |
| Silicon Labs | 49 | Wireless Hardware Application Notes 专题 6 个子页，58 条去重为 49 篇 |
| TE Connectivity | 6 | 官方 Connector Design Navigator 系列：Power、Signal、Sealed、GRACE INERTIA、MATE-N-LOK、RAST |
| Molex | 24 | Connectors 101 官方栏目归档 16 篇 + Engineering Insights 2 篇 + 官方设计指南/技术文章 6 篇 |
| AMD Xilinx | 18 | Vivado Developer Hub 官方 Tutorials 7 篇 + Courses 11 篇 |
| Intel Altera | 26 | docs.altera.com PCB Layout & Packaging 14 篇 + Power & Thermal Management 12 篇 |
| TDK | 5 | TDK Electronics Application Guides 官方索引全量 5 篇 |
| Murata | 69 | 官方 Capacitor Guide 28 篇 + Inductor Guide 8 篇 + Noise Suppression Filter Guide 33 篇 |
| Vishay | 18 | Document Library 的 Published Articles 专题，36 行去重为 18 篇 |
| **合计** | **1458** | **43 个技术方向** |

其中 **36 篇需要厂商账号登录或接受许可**才能下载完整版（TI 电子书 4 篇、onsemi SSG 32 篇），卡片上标了「🔒 需登录」。onsemi 已额外保留可免费打开的 Preview PDF。

## 官方索引来源说明

原有 TI、Nexperia、ADI 的索引对照见 [官方索引说明](docs/official-indexes.md)。本轮新增厂商的来源与取舍如下：

- **ST**：没有统一精选索引，采用官方 **ESD protection - Documentation** 专题集合，纳入其中 10 篇技术文档。详见 [ST 官方索引来源](docs/st-index-source.md)。
- **NXP**：采用官方 **General Device Technology Application Notes** 表格，18/18 全部收录。详见 [NXP 官方索引来源](docs/nxp-index-source.md)。
- **Renesas**：没有统一精选索引，采用官方 **Document Search / MCP `search_documents`** 构建跨产品硬件方法论专题集合，共 20 篇。详见 [Renesas 官方索引来源](docs/renesas-index-source.md)。
- **Microchip**：采用官方 **Analog and Interface Guide – Volume 1（DS00924B）** 目录，10/10 全部收录。详见 [Microchip 官方索引来源](docs/microchip-index-source.md)。
- **Infineon**：PSoC 6 26 条、PSoC 4 21 条、CoolSiC 2 条官方应用笔记表全量解析，去重后 48 篇。
- **onsemi**：System Solution Guides 官方索引 32/32 全量收录。
- **Wolfspeed**：Knowledge Center 128 条中保留 36 篇工程文档，其余 92 条在 manifest 记录剔除原因。
- **ROHM**：Tech Web 官方 Download Technical Documents 31/31 全量收录。
- **MPS**：Application Notes 官方总表 72/72 全量收录。
- **Nexperia**：Documentation Center REST 索引 222 条，176 个缺口全部有归宿；IAN 精选 13/13 已覆盖。

### 本轮新增厂商（按官网精选索引收录）

- **Cirrus Logic**：Resource Library 筛选 `resourceType = Application Note`，47/47 全量；47 个 PDF 全部验证通过。
- **Silicon Labs**：Wireless Hardware Application Notes v2.0.1 六个子页，58 个索引条目去重为 49 篇；因原站 PDF 对服务器请求返回 403，卡片链接使用官方 `docs.silabs.com` HTML 入口。
- **TE Connectivity**：Connector Design Navigator 系列 6 份官方 PDF，全部验证通过。
- **TDK**：Tech Library → Publications → Application Guides，官方索引 5 项全量。
- **Murata**：Capacitor Guide（28）、Inductor Guide（8）、Noise Suppression Filter Guide（33），共 69 篇全量，中文标题与摘要来自 Murata 官方中文文章。
- **AMD Xilinx**：Vivado Developer Hub 官方 Tutorials 7 篇 + Courses 11 篇，共 18 篇。
- **Intel Altera**：docs.altera.com 的 PCB Layout & Packaging 专题 14 篇 + Power & Thermal Management Application Notes 专题 12 篇，共 26 篇。
- **Vishay**：Document Library 的 Published Articles 专题，36 行去重为 18 篇，全部验证通过。
- **Molex**：Connectors 101 官方栏目经 `experience.molex.com` WordPress API 全量归档 16 篇（栏目元数据计数 19，已发布接口返回 16，差异写入 manifest），另收录 Engineering Insights 2 篇和官方设计指南/技术文章 6 篇，共 24 篇。当前 `www.molex.com` 从本机网络超时，因此链接验证状态按官方 API 返回或公开搜索索引如实标注；Logo 暂用文字徽标。
- **Maxim Integrated（归入 ADI）**：原 Maxim 官网已并入 ADI。通过 ADI 官方站内搜索索引 `analogcom_web_en` 精确查询 `"Maxim"`，共 650 条；按跨产品工程方法标准保留 403 篇、剔除 247 篇。403 条保留 URL 均实测 HTTP 200，位于 analog.com 官方域名。中文精读为基于官方标题、分类与元数据生成的结构化学习摘要。

各厂商的索引 URL、条目映射与验证状态见 `data/*-index-manifest.json`。

## 链接可信度

索引里每一条链接都经过**实际请求验证**，不是凭记忆或搜索摘要写的：

- 原有 793 条及本轮可访问的官方文档 URL 都用 `tools/verify.mjs` 或等价的 PDF 请求逐条跑过，确认返回 `application/pdf` 或有效 HTML，没有 404。
- Molex 官网从当前网络连接超时，Maxim 旧站返回 403；这两部分的实际访问限制已在各自 manifest 中如实标注，未伪称已验证。
- TI 的 4 篇电子书验证结果为「302 跳转到 login.ti.com」；onsemi 的 32 篇 SSG 完整版需登录，已保留可免费打开的 Preview PDF。
- 英文标题优先从 PDF 自身的元数据读取；元数据不可靠时再核对 PDF 封面/正文或官方页面标题。
- 各厂商官方索引的条目总数、保留/剔除原因与逐条映射保存在 `data/*-index-manifest.json`。
- 验证脚本保留在 `tools/` 里，文档更新后可以重跑。

## 网页功能

- 关键词搜索（标题、编号、中文译名、推荐理由）
- 按厂商 / 技术方向 / 文档类型筛选，可组合
- 排序：推荐顺序 / 厂商 / 主题 / 难度
- 「已读」标记，存在浏览器本地，关掉再开还在
- 「导出当前结果」把筛选后的清单存成 Markdown，方便做学习计划
- 夜间模式：默认跟随系统，可点顶部月亮 / 太阳按钮切换，并记住手动选择
- 研读成就：古风称号、方向修为、类型勋章、厂商足迹、连续研读与里程碑
- 中英对照阅读：5 篇短 PDF 采用逐页卡片布局，左侧原 PDF、右侧结构化中文 HTML
- AI 后台翻译：用户配置 OpenAI 兼容大模型后，点击「中英对照」创建任务并显示成功提示
- 页面右上角集中放置主题切换、研读成就、翻译设置与 GitHub 同步入口

### 中文精读页（二级界面）

点任意卡片的标题，进入 `viewer.html` 阅读页。**1458 篇全部覆盖**，每篇包含：

- **这篇讲什么** —— 文档到底在解决什么问题
- **关键结论** —— 3～5 条能直接拿去用的判断（全站合计 3534 条）
- **术语对照** —— 这篇里的英文术语 → 中文（全站合计 3210 条）
- **怎么读** —— 时间有限时先看哪几节（全站合计 2229 步）
- 顶部一键打开英文原版 PDF，底部上一篇/下一篇（也支持 ← → 方向键，Esc 回索引）

## 中英对照阅读（MVP）

首批启用 5 篇短 PDF：

- SLYT799（3 页）
- SLYT638（5 页）
- SLYT614（6 页）
- SLYT740（7 页）
- MT-092（9 页）

这 5 篇已内置 AI 翻译版，阅读器会优先加载内置译文；其余 **708 篇** 可访问直链 PDF 的文章（共 **713 篇**）支持通过 Cloudflare Worker 代理拉取官网原 PDF 后后台翻译，其余 **745 篇** 网页或需登录条目也在主页卡片提供 **「本地翻译」** 按钮（可上传本地 PDF 或直接导入 `datasheet-cn-reader` 生成的离线 HTML）。

### 使用流程

1. 点击主页右上角 **「翻译设置」**
2. 可一键点击 **「腾讯混元（推荐）」** 预设（自动填入 `https://api.hunyuan.cloud.tencent.com/v1` 和 `hunyuan-translation`），或填写任意 OpenAI 兼容的 Base URL、API Key 与模型
3. **翻译模式** 默认为「自动识别」：检测到 `hunyuan-translation` / `HY-MT` 等专用翻译模型时自动切换为纯文本 MT 模式（不发送 `system` role，按段分块翻译后还原表格、标题、列表与注意框）；通用/指令模型则使用结构化 JSON HTML 模式
4. 点击 **「测试模型」** 验证接口可用后保存
5. 回到任意文章卡片，点击 **「翻译」** 按钮即可启动后台翻译，卡片上会实时同步 `翻译中 x/y`、`查看译文`、`重试翻译` 和取消按钮
6. 在阅读页可点击 **「QA 报告」** 查看 fail-closed 质量核验结果，点击 **「导出 HTML」** 下载兼容 `datasheet-cn-reader` 规范的单文件离线 HTML，或点击 **「导入 HTML」** 直接打开 `datasheet-cn-reader` 生成的 HTML

### 预置 `datasheet-cn-reader` HTML

将 `datasheet-cn-reader` 生成的自包含 HTML 放在 `assets/translations/<文档id>.html`（也支持 `<文档id>_中文网页阅读版.html` 或 `<文档id>_reader.html`），重新运行 `node build.mjs` 后，主页卡片和详情页会自动识别并提供 **「查看译文 ↗」** 直达链接。

### 固化的 `datasheet-cn-reader` 规则与引擎

已从 [datasheet-cn-reader](https://github.com/yitengchun833-gif/datasheet-cn-reader) 提取并固化以下有效内容（保留 MIT 许可声明，见 [第三方说明](docs/datasheet-cn-reader-notice.md)）：

- 规则、术语表与 QA 契约：`docs/datasheet-cn-reader/references/`
- 离线自包含 HTML 模板：`assets/datasheet-cn-reader-template.html`
- 核心引擎：`assets/datasheet-cn-core.js`（浏览器与 Node 共用：规则 Prompt、16 组专业术语表、混元 MT 适配、受保护型号/数值/单位/MIN-TYP-MAX 顺序校验、HTML 白名单清洗、离线 HTML 导入/导出）
- 测试校验：`node tools/validate-reader-core.mjs`

PDF 由 Cloudflare Worker 按白名单代理读取，覆盖全部 17 个已收录厂商 PDF 域名（`ti.com`、`ti.com.cn`、`analog.com`、`st.com`、`nxp.com`、`renesas.com`、`microchip.com`、`infineon.com`、`onsemi.com`、`wolfspeed.com`、`rohm.com`、`monolithicpower.com`、`nexperia.com`、`cirrus.com`、`vishay.com`、`te.com`、`molex.com`），避免形成开放代理。

## GitHub 已读与成就同步

点击页面右上角的 **GitHub 登录**，浏览器会直接跳转到 GitHub 官方授权页；授权后自动回到网站并完成登录，不再需要复制 Token。

- 使用 GitHub OAuth 授权码流程，只申请 `gist` 权限。
- Client Secret 保存在 Cloudflare Worker Secret 中，不会出现在网页里。
- GitHub Access Token 保存在 HttpOnly Cookie 中，前端 JavaScript 无法读取。
- 私有 Gist 描述为 `ee-docs-index-reading-progress`，文件为 `progress.json`。
- Gist 内容为 v2，包含 `read` 与 `achievements`；旧版 v1 记录仍可读取。
- 登录后以 Gist 为云端来源；如果还没有 Gist，会把当前本地记录上传并创建。
- 退出登录后保留本地记录，不影响未登录使用。

Worker 的配置与部署步骤见 [worker/README.md](worker/README.md)。网站端的 Worker 地址在 `assets/sync-config.js` 中配置；地址为空时保留 PAT 兼容登录，配置 Worker 后自动切换为 OAuth。

## 目录结构

```
ee-docs-index/
├── index.html           索引页（自包含，数据已内嵌）
├── viewer.html          中文精读阅读页（自包含）
├── reader.html          中英对照 PDF 阅读页
├── template.html        索引页模板
├── viewer-template.html 阅读页模板
├── reader-template.html 中英对照阅读页模板
├── build.mjs            合并 data/*.json → index.html + viewer.html + reader.html
├── data/
│   ├── ti.json          TI 数据（主）
│   ├── ti-extra.json    TI 数据（补：布局/EMC/电源/接口）
│   ├── ti-gated.json    TI 需登录的电子书
│   ├── ti-adj-*.json    ADJ 期刊文章补全批次
│   ├── ti-slaa.json     SLAA 应用报告精选
│   ├── ti-slod.json     SLOD 设计手册补遗
│   ├── infineon*.json   Infineon 官方索引与文档
│   ├── onsemi*.json     onsemi SSG 索引与文档
│   ├── wolfspeed*.json  Wolfspeed Knowledge Center 索引与文档
│   ├── rohm*.json       ROHM Tech Web 索引与文档
│   ├── mps*.json        MPS Application Notes 索引与文档
│   ├── nxp.json         安世数据（主）
│   ├── nxp-extra.json   安世数据（补）
│   ├── nxp-handbooks.json 安世官方文档中心缺口全量
│   ├── nxp-index.json   安世官方索引页
│   ├── nxp-vendor.json   NXP 官方通用技术表与原有条目
│   ├── st.json           ST 基础应用笔记与 ESD 专题
│   ├── renesas.json      Renesas 硬件方法论专题集合
│   ├── microchip.json    Microchip 基础文档与 Analog/Interface Guide 章节
│   ├── adi-mt.json      ADI 的 MT 系列教程
│   ├── adi.json         ADI 其他文档
│   ├── digest-*.json    中文精读（按厂商/批次）
│   ├── *-index-manifest.json 官方索引来源、条目与覆盖映射
│   ├── slyt778-checklist.json SLYT778 早期解析清单
│   ├── slyt778-map.json SLYT778 官方索引→编号映射（权威版）
│   ├── bilingual/        5 篇实验 PDF 的内置 AI 中文 HTML
│   └── all.json         构建产物，全部数据的合并视图
├── assets/
│   ├── vendors/          厂商 Logo
│   ├── vendor/           PDF.js 浏览器与 Worker 文件
│   ├── translations/     中文译版 PDF（按文档 id 命名）
│   ├── reader.js         逐页卡片阅读器与后台翻译任务
│   ├── reader.css        逐页卡片阅读器样式
│   ├── translator-settings.js 全局模型设置、任务状态与提示
│   ├── translator-settings.css 全局翻译设置界面样式
│   ├── sync.js          GitHub OAuth 登录与 Gist 同步客户端
│   ├── sync-pat.js      Worker 配置前的 PAT 兼容登录
│   ├── sync-config.js   Cloudflare Worker 地址配置
│   ├── sync.css          登录与同步状态样式
│   ├── theme.js         夜间模式切换与偏好记忆
│   ├── theme.css        日间 / 夜间主题样式
│   ├── achievements.js  研读成就、连续研读与成就面板
│   └── achievements.css 成就面板与右上角操作区样式
├── worker/              Cloudflare OAuth Worker 与 GitHub API 代理
├── docs/                调研说明与官方索引对照
└── tools/               数据抓取与校验脚本（不影响网页使用）
```

## 想自己增补

在 `data/` 下改任意 JSON，然后在项目目录执行：

```
node build.mjs
```

构建会按规范化 URL 去重，但**保留 `#page=` 等文档内定位片段**。因此 Microchip 合集里同一本 PDF 的不同章节可以分别收录，不会被误去重。

中文译版 PDF 放在 `assets/translations/<文档id>.pdf`（也支持 `<文档id>_中文翻译.pdf`）。构建时自动检测，阅读页会在英文原版按钮右侧显示「打开中文译版 PDF」。

新增文档的条目格式：

```json
{
  "id": "SLYT499",
  "title": "原文英文标题（照抄，不要改写）",
  "titleZh": "中文标题或一句话中译",
  "type": "技术文章",
  "topics": ["PCB Layout", "EMC与信号完整性"],
  "level": "进阶",
  "why": "40-80 字，说清楚这份文档解决什么工程问题、读完能掌握什么。",
  "url": "https://www.ti.com/lit/an/slyt499/slyt499.pdf"
}
```

精读内容放在任意 `data/digest-*.json`，用文档编号做 key：

```json
{
  "SLYT499": {
    "summary": "这篇讲什么，100 字左右",
    "points": ["关键结论一", "关键结论二", "关键结论三"],
    "glossary": [{ "en": "return path", "zh": "回流路径" }],
    "howto": ["先看哪一节", "再看哪一节"]
  }
}
```

校验新加的链接：

```
node tools/verify.mjs urls.txt        # 每行一个 URL
```

从 PDF 里读出真实标题（避免标题写错）：

```
node tools/pdfinfo.mjs urls.txt
```

## 已知限制

- **原版 PDF 无法内嵌**：部分厂商（如 TI、ADI、安世）设置了 `X-Frame-Options` 或 `Content-Security-Policy: frame-ancestors`，禁止第三方页面嵌入；TI 和 ADI 也不返回 `Access-Control-Allow-Origin`，浏览器拿不到 PDF 字节流，所以没法用 PDF.js 自己渲染、再叠加译文并同步滚动。原文只能在新标签页打开，中文部分以「精读」形式提供。
- **精读不是全文翻译**：1458 篇都是按内容写的导读与要点，不是逐段机翻。要全文双语对照，需要翻译 API 并本地生成（成品不宜公开转载厂商全文译文）。
- **TI 的登录墙**：Circuit Cookbook、LDO Basics 这类电子书需要免费 myTI 账号，点开会先跳到登录页，登录后自动回到文档。卡片上有「🔒 需登录」标记，页面顶部统计了总数。
- **onsemi 的完整版门控**：32 篇 System Solution Guide 完整版需登录或接受许可；索引同时保留官方 Preview PDF，阅读页提供「打开预览 PDF」按钮。
- **ADI**：《Linear Circuit Design Handbook》《Op Amp Applications Handbook》官网只提供分章 PDF，且部分用子集字体，机读不出章节名，所以只收了能确认标题的章节。
- **安世**：官网对脚本抓取有 WAF 拦截，但**用浏览器打开完全正常**，链接本身没问题。
- **Microchip 合集章节**：Analog and Interface Guide Volume 1 的 10 篇文章共享同一个 PDF，URL 用 `#page=` 区分；构建去重会保留这些片段。
- **Renesas 文档落地页**：部分官方链接先进入文档详情页，再提供 PDF 下载；索引保留官方权威 URL。
- 少数文档的中文译名是按内容意译的，不是官方译名；英文标题才是准确依据。
- 未登录 GitHub 时，已读与成就记录只存在当前浏览器；登录后可同步到私有 Gist。

---

文档选择与中文精读由我判断，链接有效性由脚本验证。若你发现某条链接失效或某篇讲得其实很一般，告诉我，我改。
