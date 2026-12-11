# 硬件设计文档索引 · TI / 安世半导体 / ADI / ST / NXP / Renesas / Microchip

**在线访问：<https://changshiyu12138.github.io/ee-docs-index/>**

一份从 TI、Nexperia（安世半导体）、ADI、ST、NXP、Renesas、Microchip 七家官网里筛出来的技术文档索引，做成一个可以直接打开的网页。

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

## 当前规模

| 厂商 | 篇数 | 主要构成 |
|---|---:|---|
| TI | 161 | SLYT 123、SLAA 9、SLYY 6、SNVA/SNLA 8、SLUP 4、SLOD 1、其它应用报告 10 |
| Nexperia | 47 | AN9xxxx 器件级设计指南、AN5xxxx 应用设计笔记、AN11xxx 早期应用笔记 |
| ADI | 52 | MT 系列教程 32 篇、AN 应用笔记、Data Conversion Handbook 分章 |
| ST | 23 | MCU、模拟与功率基础应用笔记，加 ESD Documentation 专题 10 篇 |
| NXP | 29 | 原有通用硬件文档，加 General Device Technology Application Notes 官方表 18 条（4 条重叠） |
| Renesas | 20 | 官方 Document Search / MCP 检索出的跨产品硬件方法论专题集合 |
| Microchip | 24 | 原有通用硬件文档，加 Analog and Interface Guide Volume 1 目录 10 篇 |
| **合计** | **356** | **20 个技术方向** |

其中 **4 篇需要厂商账号登录**才能下载（TI 的电子书类），卡片上标了「🔒 需登录」，页面顶部也统计了数量。登录是免费的，注册一下即可——这类文档本身质量很高，值得。

## 官方索引来源说明

原有 TI、Nexperia、ADI 的索引对照见 [官方索引说明](docs/official-indexes.md)。本轮新增四家的来源与取舍如下：

- **ST**：没有统一精选索引，采用官方 **ESD protection - Documentation** 专题集合，纳入其中 10 篇技术文档。详见 [ST 官方索引来源](docs/st-index-source.md)。
- **NXP**：采用官方 **General Device Technology Application Notes** 表格，18/18 全部收录。详见 [NXP 官方索引来源](docs/nxp-index-source.md)。
- **Renesas**：没有统一精选索引，采用官方 **Document Search / MCP `search_documents`** 构建跨产品硬件方法论专题集合，共 20 篇。详见 [Renesas 官方索引来源](docs/renesas-index-source.md)。
- **Microchip**：采用官方 **Analog and Interface Guide – Volume 1（DS00924B）** 目录，10/10 全部收录。详见 [Microchip 官方索引来源](docs/microchip-index-source.md)。

## 链接可信度

索引里每一条链接都经过**实际请求验证**，不是凭记忆或搜索摘要写的：

- 原有 260 条都用 `tools/verify.mjs` 或等价的 PDF 请求逐条跑过，确认返回 `application/pdf` 或有效 HTML，没有 404。
- 本轮新增 96 条已集成；官方重点清单的复验结果为 ST 23/23、NXP General Device Technology 18/18、Renesas 20/20、Microchip Analog and Interface Guide 10/10，均返回 `200` 或 `206` 且 `Content-Type: application/pdf`；NXP 与 Microchip 的其余基础条目作为已校验数据保留。
- 那 4 篇需登录的，验证结果是「302 跳转到 login.ti.com」——这恰好证明**文档存在且只是被登录墙挡住**，不是死链。不存在的编号会返回 404。
- 英文标题优先从 PDF 自身的元数据里读取；元数据不可靠时（如老文档显示 `Introduction`），再核对 PDF 封面/正文。需登录的 4 篇读不到 PDF，标题通过多个独立来源交叉确认。
- 验证脚本保留在 `tools/` 里，文档更新后可以重跑。

## 网页功能

- 关键词搜索（标题、编号、中文译名、推荐理由）
- 按厂商 / 技术方向 / 文档类型筛选，可组合
- 排序：推荐顺序 / 厂商 / 主题 / 难度
- 「已读」标记，存在浏览器本地，关掉再开还在
- 顶部「先读这 17 篇」——如果你只有一晚上，从这里开始
- 「导出当前结果」把筛选后的清单存成 Markdown，方便做学习计划

### 中文精读页（二级界面）

点任意卡片的标题，进入 `viewer.html` 阅读页。**356 篇全部覆盖**，每篇包含：

- **这篇讲什么** —— 文档到底在解决什么问题
- **关键结论** —— 3～5 条能直接拿去用的判断（全站合计 1623 条）
- **术语对照** —— 这篇里的英文术语 → 中文（全站合计 1475 条）
- **怎么读** —— 时间有限时先看哪几节（全站合计 1068 步）
- 顶部一键打开英文原版 PDF，底部上一篇/下一篇（也支持 ← → 方向键，Esc 回索引）

## 目录结构

```
ee-docs-index/
├── index.html           索引页（自包含，数据已内嵌）
├── viewer.html          中文精读阅读页（自包含）
├── template.html        索引页模板
├── viewer-template.html 阅读页模板
├── build.mjs            合并 data/*.json → index.html + viewer.html
├── data/
│   ├── ti.json          TI 数据（主）
│   ├── ti-extra.json    TI 数据（补：布局/EMC/电源/接口）
│   ├── ti-gated.json    TI 需登录的电子书
│   ├── ti-adj-*.json    ADJ 期刊文章补全批次
│   ├── ti-slaa.json     SLAA 应用报告精选
│   ├── ti-slod.json     SLOD 设计手册补遗
│   ├── nxp.json         安世数据（主）
│   ├── nxp-extra.json   安世数据（补）
│   ├── nxp-vendor.json   NXP 官方通用技术表与原有条目
│   ├── st.json           ST 基础应用笔记与 ESD 专题
│   ├── renesas.json      Renesas 硬件方法论专题集合
│   ├── microchip.json    Microchip 基础文档与 Analog/Interface Guide 章节
│   ├── adi-mt.json      ADI 的 MT 系列教程
│   ├── adi.json         ADI 其他文档
│   ├── digest-adi.json   中文精读（ADI 部分）
│   ├── digest-txn.json   中文精读（TI / 安世部分）
│   ├── digest-a1..a16.json 中文精读（其余批次）
│   ├── digest-st.json    中文精读（ST）
│   ├── digest-nxp.json   中文精读（NXP）
│   ├── digest-renesas.json 中文精读（Renesas）
│   ├── digest-microchip.json 中文精读（Microchip）
│   ├── slyt778-checklist.json SLYT778 早期解析清单
│   ├── slyt778-map.json SLYT778 官方索引→编号映射（权威版）
│   ├── curated.json     「先读这 17 篇」的选择与短评
│   └── all.json         构建产物，全部数据的合并视图
├── docs/                调研说明与官方索引对照
└── tools/               数据抓取与校验脚本（不影响网页使用）
```

## 想自己增补

在 `data/` 下改任意 JSON，然后在项目目录执行：

```
node build.mjs
```

构建会按规范化 URL 去重，但**保留 `#page=` 等文档内定位片段**。因此 Microchip 合集里同一本 PDF 的不同章节可以分别收录，不会被误去重。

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
- **精读不是全文翻译**：356 篇都是按内容写的导读与要点，不是逐段机翻。要全文双语对照，需要翻译 API 并本地生成（成品不宜公开转载厂商全文译文）。
- **TI 的登录墙**：Circuit Cookbook、LDO Basics 这类电子书需要免费 myTI 账号，点开会先跳到登录页，登录后自动回到文档。卡片上有「🔒 需登录」标记，页面顶部统计了总数。
- **ADI**：《Linear Circuit Design Handbook》《Op Amp Applications Handbook》官网只提供分章 PDF，且部分用子集字体，机读不出章节名，所以只收了能确认标题的章节。
- **安世**：官网对脚本抓取有 WAF 拦截，但**用浏览器打开完全正常**，链接本身没问题。
- **Microchip 合集章节**：Analog and Interface Guide Volume 1 的 10 篇文章共享同一个 PDF，URL 用 `#page=` 区分；构建去重会保留这些片段。
- **Renesas 文档落地页**：部分官方链接先进入文档详情页，再提供 PDF 下载；索引保留官方权威 URL。
- 少数文档的中文译名是按内容意译的，不是官方译名；英文标题才是准确依据。
- 「已读」进度存在浏览器 localStorage，换设备或清缓存会丢。

---

文档选择与中文精读由我判断，链接有效性由脚本验证。若你发现某条链接失效或某篇讲得其实很一般，告诉我，我改。
