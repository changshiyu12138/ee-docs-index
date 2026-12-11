# 硬件设计文档索引 · TI / 安世半导体 / ADI

**在线访问：<https://changshiyu12138.github.io/ee-docs-index/>**

一份从 TI、Nexperia（安世半导体）、ADI 三家官网里筛出来的技术文档索引，做成一个可以直接打开的网页。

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
|---|---|---|
| TI | 161 | SLYT 123、SLAA 9、SLYY 6、SNVA/SNLA 8、SLUP 4、SLOD 1、其它应用报告 10 |
| Nexperia | 47 | AN9xxxx 器件级设计指南、AN5xxxx 应用设计笔记、AN11xxx 早期应用笔记 |
| ADI | 52 | MT 系列教程 32 篇、AN 应用笔记、Data Conversion Handbook 分章 |
| **合计** | **260** | 19 个技术方向 |

其中 **4 篇需要厂商账号登录**才能下载（TI 的电子书类），卡片上标了「🔒 需登录」，页面顶部也统计了数量。登录是免费的，注册一下即可——这类文档本身质量很高，值得。

## 链接可信度

索引里每一条链接都是**实际请求验证过**的，不是凭记忆或搜索摘要写的：

- 全部 260 条都用 `tools/verify.mjs` 或等价的 PDF 请求逐条跑过，确认返回 `application/pdf` 或有效 HTML，没有 404。
- 那 4 篇需登录的，验证结果是「302 跳转到 login.ti.com」——这恰好证明**文档存在且只是被登录墙挡住**，不是死链。不存在的编号会返回 404。
- 英文标题优先从 PDF 自身的元数据里读取；元数据不可靠时（如老文档显示 `Introduction`），再核对 PDF 封面/正文。需登录的 4 篇读不到 PDF，标题通过多个独立来源交叉确认。
- 验证脚本保留在 `tools/` 里，文档更新后可以重跑。

## 网页功能

- 关键词搜索（标题、编号、中文译名、推荐理由）
- 按厂商 / 技术方向 / 文档类型筛选，可组合
- 排序：推荐顺序 / 厂商 / 主题 / 难度
- 「已读」标记，存在浏览器本地，关掉再开还在
- 顶部「先读这 13 篇」——如果你只有一晚上，从这里开始
- 「导出当前结果」把筛选后的清单存成 Markdown，方便做学习计划

### 中文精读页（二级界面）

点任意卡片的标题，进入 `viewer.html` 阅读页。**260 篇全部覆盖**，每篇包含：

- **这篇讲什么** —— 文档到底在解决什么问题
- **关键结论** —— 3～5 条能直接拿去用的判断（全站合计约 1140 条）
- **术语对照** —— 这篇里的英文术语 → 中文（全站合计约 1040 条）
- **怎么读** —— 时间有限时先看哪几节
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
│   ├── adi-mt.json      ADI 的 MT 系列教程
│   ├── adi.json         ADI 其他文档
│   ├── digest-adi.json  中文精读（ADI 部分）
│   ├── digest-txn.json  中文精读（TI / 安世部分）
│   ├── digest-a1..a16.json 中文精读（其余批次）
│   ├── slyt778-checklist.json SLYT778 早期解析清单
│   ├── slyt778-map.json SLYT778 官方索引→编号映射（权威版）
│   ├── curated.json     「先读这 13 篇」的选择与短评
│   └── all.json         构建产物，全部数据的合并视图
├── docs/                调研说明与官方索引对照
└── tools/               数据抓取与校验脚本（不影响网页使用）
```

## 想自己增补

在 `data/` 下改任意 JSON，然后在项目目录执行：

```
node build.mjs
```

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

- **原版 PDF 无法内嵌**：TI 设了 `X-Frame-Options: SAMEORIGIN`，ADI 与安世设了 `Content-Security-Policy: frame-ancestors`，三家都禁止第三方页面嵌入。TI 和 ADI 也不返回 `Access-Control-Allow-Origin`，浏览器拿不到 PDF 字节流，所以没法用 PDF.js 自己渲染、再叠加译文并同步滚动。原文只能在新标签页打开，中文部分以「精读」形式提供。
- **精读不是全文翻译**：260 篇都是按内容写的导读与要点，不是逐段机翻。要全文双语对照，需要翻译 API 并本地生成（成品不宜公开转载厂商全文译文）。
- **TI 的登录墙**：Circuit Cookbook、LDO Basics 这类电子书需要免费 myTI 账号，点开会先跳到登录页，登录后自动回到文档。卡片上有「🔒 需登录」标记，页面顶部统计了总数。
- **ADI**：《Linear Circuit Design Handbook》《Op Amp Applications Handbook》官网只提供分章 PDF，且部分用子集字体，机读不出章节名，所以只收了能确认标题的章节。
- **安世**：官网对脚本抓取有 WAF 拦截，但**用浏览器打开完全正常**，链接本身没问题。
- 少数文档的中文译名是按内容意译的，不是官方译名；英文标题才是准确依据。
- 「已读」进度存在浏览器 localStorage，换设备或清缓存会丢。

---

文档选择与中文精读由我判断，链接有效性由脚本验证。若你发现某条链接失效或某篇讲得其实很一般，告诉我，我改。