# Renesas 官方索引来源与专题集合解析

更新时间：2026-12-11。

## 结论

在 Renesas 英文、日文和简体中文官网资料中，**没有找到一份覆盖全公司、统一发布的“精选应用笔记索引 PDF”或“精选文章网页表”**。Renesas 的官方资料组织方式是「全量 Document Search + Web Data API/MCP + 各产品族 Documentation 页」，而不是人工编辑一份跨产品文章目录。

本次采用官方 **Document Search / MCP `search_documents`** 作为索引来源，并按原任务的硬件方法论方向构建一个边界明确的专题集合：

- **集合名称**：Renesas 跨产品硬件方法论专题集合
- **官方索引**：Documentation & Downloads Search，<https://www.renesas.com/en/support/document-search?page=0>
- **官方机器索引**：Renesas MCP Server，<https://www.renesas.com/en/design-resources/renesas-mcp-server>；端点 <https://api.renesas.com/mcp>
- **检索字段**：`search_documents` / `get_document` 返回的 `dcpDocumentId`、`title`、`url`、`type`、`fileType`、`secureDocument`、`category`、`product`
- **主题查询**：EMC、ESD、ground、noise、power supply、PCB layout、thermal、sensor interface、CAN、Ethernet、USB、clock、RF、isolation、decoupling、signal integrity、hardware design、layout
- **纳入规则**：`Application Note` 或 `Guide`、`secureDocument=false`、`fileType=PDF`；排除 datasheet、产品页、营销材料、纯代码包和单颗器件应用示例；优先跨产品/跨系列可复用的工程方法
- **最终清单**：20 条
- **收录状态**：20/20 进入 `data/renesas.json`，20/20 在 `data/digest-renesas.json` 有中文精读

需要特别说明：这 20 条**不是 Renesas 官方预设的“精选清单”**，而是本次依据官方全量索引字段构建的专题集合。由于官网不存在统一精选索引，不能把“全量文档库”误称为“全量精选清单”。

## 本次采用的专题清单（20/20）

| # | 收录 ID | 官方标题 | 官方类型 | 状态 |
|---:|---|---|---|---|
| 1 | r32an0008 | AHL EMC Design Considerations Application Note | Application Note | 已收录 |
| 2 | r16an0049 | Importance of Grounding in Battery Management Systems | Application Note | 已收录 |
| 3 | an1980 | AN1980: Ground Potential Differences: Origin and Remedies | Application Note | 已收录 |
| 4 | an1681 | AN1681: Grounding Techniques | Application Note | 已收录 |
| 5 | an503 | Thermal Resistance and its Applications | Application Note | 已收录 |
| 6 | r01an7202 | Renesas RX and RA families Design Guide for Main Clock Circuits and Sub Clock Circuits Rev1.02 | Application Note | 已收录 |
| 7 | r01an1411 | RX Family Hardware Design Guide Application Note Rev.1.11 | Application Note | 已收录 |
| 8 | r01an7087 | RA8 MCU Quick Design Guide | Application Note | 已收录 |
| 9 | r01an6669 | RZ/T2M, RZ/T2ME, RZ/T2L, RZ/N2L Group Hardware Design Guide | Application Note | 已收录 |
| 10 | r07an0054 | PCB Layout and Gate Drive Guidelines for Renesas Low-Voltage GaN Devices | Application Note | 已收录 |
| 11 | an535 | AN535: Design Considerations for a Data Acquisition System (DAS) | Application Note | 已收录 |
| 12 | an1213 | AN1213: Selecting the Optimal High-Speed Amplifier for Low-Noise Applications | Application Note | 已收录 |
| 13 | r01an7419 | RZ/T2H and RZ/N2H Group Hardware Design Guide | Guide | 已收录 |
| 14 | an1684 | AN1684: Nonideality of Ground | Application Note | 已收录 |
| 15 | an123 | AN-123: ESD Considerations in High Speed Circuits | Application Note | 已收录 |
| 16 | an116 | AN-116: Decoupling Double Density Components | Application Note | 已收录 |
| 17 | an150 | AN-150 Clock and Signal Distribution | Application Note | 已收录 |
| 18 | r01an5287 | Best Practices for Analog PCB Layout Using RA2A1 MCU | Application Note | 已收录 |
| 19 | r01an3413 | RL78/G1H Guidelines for RF Board Design Rev.3.00 | Application Note | 已收录 |
| 20 | an519 | AN519 : Operational Amplifier Noise Prediction | Application Note | 已收录 |

## 清单解析与验证方法

1. 通过官方 MCP `search_documents` 做主题检索，再用 `get_document` 按 DCP ID 拉取权威元数据；英文标题直接取自官方 `title` 字段，不根据 URL 猜测。
2. 以 `dcpDocumentId` 去重，过滤 `secureDocument=true`、非 PDF、datasheet、brochure、sample code 和明显单器件文档。
3. 对最终 20 个 URL 发真实 HTTPS Range 请求，接受 `200` 或 `206` 且 `Content-Type: application/pdf`；20/20 通过。
4. 下载 PDF，使用工作区 `tools/pdftotext.mjs` 提取正文；对提取失败或编码异常的文档，结合官方元数据、目录和可读正文片段进行人工核对，不编造标题或编号。
5. 每篇提炼 80–140 字中文 summary、3–5 条关键结论、3–5 个术语和 2–3 步阅读路径，写入 `data/digest-renesas.json`。
6. 对 `data/renesas.json` 与 `data/digest-renesas.json` 做集合差集和枚举校验：20 条文档、20 条精读、无缺失、无额外 key、type/topics/level 全部合法。
7. 临时下载的 PDF 与提取文本已删除；本任务只写入指定的两个数据文件和本说明文件。

## 其他候选官方索引/专题资料

| 候选官方资料 | 官方 URL | 核查结果与未采用原因 |
|---|---|---|
| Documentation & Downloads Search | <https://www.renesas.com/en/support/document-search?page=0> | 官方全量动态检索表，覆盖 datasheet、application note、manual、errata；不是人工精选清单 |
| Renesas MCP Server | <https://www.renesas.com/en/design-resources/renesas-mcp-server> | 官方机器可读全量索引，`search_documents` 可检索所有文档；不含编辑精选语义 |
| 各产品族 Documentation 页 | 例如 RA、RX、RZ、RL78、RH850 产品页 | 单产品族文档地图，混有 datasheet、用户手册、软件包和参考设计，不是跨产品文章精选 |
| RX Compiler Application Notes 系列 | 官方 MCP 中可检索到多卷 | 是编译器使用教程系列，不是应用笔记总索引 |
| Renesas General-Purpose Microcontrollers/Microprocessors Lineup Catalog | 官方 MCP 中可检索到 | 产品选型目录，不是文章索引 |
| RZ Family DRAM List、PCB Design Checklist、Schematic and Layout Checklist 等 | 官方 MCP 中可检索到 | 是具体器件/板级检查表，不是文章合集 |

## 证据边界

- 已核查英文、日文、简体中文官方 MCP 检索，并用 `type=Application Note` 结构化分页扫描前 5000 条应用笔记标题；未发现标题明确为 “Application Note Index”“Selected Application Notes”“Featured Application Notes”“Document Index” 或 “Technical Literature Index” 的统一官方文档。
- 该结论覆盖 Renesas 当前官方 Document Search、MCP、主要产品族文档入口和可检索的官方文档元数据；不排除未来官网新增人工精选合集。
- 因为不存在统一精选索引，本任务没有把全量文档库冒充精选清单，而是明确采用上文的 20 条跨产品硬件方法论专题集合，并做到该集合 20/20 全量收录与精读。
