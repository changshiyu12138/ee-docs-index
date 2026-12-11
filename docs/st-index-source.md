# ST 官方索引来源与专题集合解析

更新时间：2026-12-11。

## 结论

在 ST 官网**没有找到一份覆盖全公司、跨产品线统一发布的“精选应用笔记索引 PDF”或“精选文章网页表”**。ST 的官方文档组织方式是「产品/系列 Documentation 页 + 全量搜索库 + sitemap」，而不是像 TI SLYT778、NXP IAN 那样的统一精选清单。

本任务采用一个明确命名的官方专题集合进行全量展开：

- **集合标题**：ESD protection - Documentation
- **官方 URL**：<https://www.st.com/en/protections-and-emi-filters/esd-protection/documentation.html>
- **覆盖范围**：ESD 保护器件、汽车 CAN、USB Type-C、高速低电容保护、TVS 钳位、Flip Chip 封装与相关滤波/防护文档。
- **表格规模**：35 个 `/resource/` 文档链接。
- **按本任务范围纳入**：10 篇技术文档（5 篇 Application Note、3 篇 Technical Note、2 篇 Technical Article）。
- **收录状态**：10/10 全部进入 `data/st.json`，10/10 在 `data/digest-st.json` 有中文精读。
- **排除项**：25 篇，其中 datasheet 5、data brief 2、brochure 3、flyer 5、product presentation 5、application presentation 5；这些属于器件数据手册、产品短册、营销或应用展示材料，按原任务约束排除。

加上原有 13 篇，ST 当前共 **23 篇**，全部有精读；最终 URL 复验 **23/23** 返回 `200` 或 `206` 且 `Content-Type: application/pdf`。

## 采用的官方专题清单（10/10）

| # | ID | 官方标题 | 类型 | PDF URL | 状态 |
|---:|---|---|---|---|---|
| 1 | TN1310 | FAQ ESD protection | Technical Note | <https://www.st.com/resource/en/technical_note/tn1310-faq-esd-protection-stmicroelectronics.pdf> | 已收录 |
| 2 | TN1471 | FAQ automotive ESDCAN | Technical Note | <https://www.st.com/resource/en/technical_note/tn1471-faq-automotive-esdcan-stmicroelectronics.pdf> | 已收录 |
| 3 | TN1521 | FAQ USB-C PD | Technical Note | <https://www.st.com/resource/en/technical_note/tn1521-faq-usbc-pd-stmicroelectronics.pdf> | 已收录 |
| 4 | TA0324 | ESD protection improvement in cellular handsets | Technical Article | <https://www.st.com/resource/en/technical_article/ta0324-esd-protection-improvement-in-cellular-handsets-stmicroelectronics.pdf> | 已收录 |
| 5 | TA0325 | ESD protection with ultra-low capacitance for high bandwidth applications | Technical Article | <https://www.st.com/resource/en/technical_article/ta0325-esd-protection-with-ultralow-capacitance-for-high-bandwidth-applications-stmicroelectronics.pdf> | 已收录 |
| 6 | AN1235 | IPAD 500 μm Flip Chip: package description and recommendations for use | Application Note | <https://www.st.com/resource/en/application_note/an1235-ipad-500-m-flip-chip-package-description-and-recommendations-for-use-stmicroelectronics.pdf> | 已收录 |
| 7 | AN2689 | Protection of automotive electronics from electrical hazards, guidelines for design and component selection | Application Note | <https://www.st.com/resource/en/application_note/an2689-protection-of-automotive-electronics-from-electrical-hazards-guidelines-for-design-and-component-selection-stmicroelectronics.pdf> | 已收录 |
| 8 | AN316 | TVS clamping protection mode | Application Note | <https://www.st.com/resource/en/application_note/an316-tvs-clamping-protection-mode-stmicroelectronics.pdf> | 已收录 |
| 9 | AN4196 | Flip Chip package description and recommendations for use | Application Note | <https://www.st.com/resource/en/application_note/an4196-flip-chip-package-description-and-recommendations-for-use-stmicroelectronics.pdf> | 已收录 |
| 10 | AN4871 | USB Type-C® protection and filtering | Application Note | <https://www.st.com/resource/en/application_note/an4871-usb-typec-protection-and-filtering-stmicroelectronics.pdf> | 已收录 |

原有 `DM00548138`（Fundamentals of ESD protection at system level）不在上述 Documentation 表中，但由 ST 的 ESD protection 产品专题页直接链接，已作为基础条目保留。

## 清单解析方法

1. 请求官方 `ESD protection - Documentation` 页面，确认 `HTTP 200` 且标题为 `ESD protection - Documentation - STMicroelectronics`。
2. 提取所有以 `/resource/en/` 开头的锚点，按路径中的文档类别分类：`application_note`、`technical_note`、`technical_article`、`datasheet`、`data_brief`、`brochure`、`flyer`、`product_presentation`、`application_presentation`。
3. 仅纳入 `application_note`、`technical_note`、`technical_article` 三类，共 10 条；其余 25 条按原任务的“排除单颗器件 datasheet、产品页、营销材料”约束剔除。
4. 以官方页面锚点文本作为标题第一来源，再下载 PDF 核对封面/正文；元数据缺失或误抓图片标题时，以官方页面标题和 PDF 封面为准。
5. 对每个 URL 发真实 HTTP Range 请求，接受 `200` 或 `206` 且 `Content-Type: application/pdf`，排除 404、登录页、搜索页和 HTML 落地页。
6. 将 10 个 ID 与 `data/st.json` 的 `docs[].id`、`data/digest-st.json` 的 key 做集合差集，要求均为空；同时校验 type、topics、level 枚举和精读字段数量。

## 其他候选官方索引及为何不构成统一精选表

| 候选索引 | 官方 URL | 核查结果 | 为何不是统一精选表 |
|---|---|---|---|
| MCU: Technical documentation library (PDF) | <https://www.st.com/content/st_com/en/stm32-mcu-developer-zone/developer-resources.html> | `HTTP 200`；页面为 HTML 资源导航，直接 AN 链接 0 个 | 标题虽含 PDF，但实际是 MCU 开发者资源入口，不是文章清单 |
| MPU: Technical documentation library (PDF) | <https://www.st.com/content/st_com/en/stm32-mpu-developer-zone/developer-resources.html> | `HTTP 200`；直接 AN 链接 0 个 | 同上，且只覆盖 STM32 MPU 开发生态 |
| STM32 embedded software - Documentation | <https://www.st.com/en/embedded-software/stm32-embedded-software/documentation.html> | `HTTP 200`；99 个资源链接，其中 AN 5 个 | 是 STM32 嵌入式软件的资源表，混有固件、数据简报、安全公告和用户手册，不是跨产品硬件精选 |
| STM32WB series - Documentation | <https://www.st.com/en/microcontrollers-microprocessors/stm32wb-series/documentation.html> | `HTTP 200`；15 个 AN 链接 | 单系列完整文档地图，含大量无线固件/协议资料，不是全公司精选 |
| STM32U5 series - Documentation | <https://www.st.com/en/microcontrollers-microprocessors/stm32u5-series/documentation.html> | `HTTP 200`；4 个 AN 链接 | 单系列文档地图 |
| STM32L4 series - Documentation | <https://www.st.com/en/microcontrollers-microprocessors/stm32l4-series/documentation.html> | `HTTP 200`；5 个 AN 链接 | 单系列文档地图 |
| STM32G4 series - Documentation | <https://www.st.com/en/microcontrollers-microprocessors/stm32g4-series/documentation.html> | `HTTP 200`；5 个 AN 链接 | 单系列文档地图 |
| STM32H7 series - Documentation | <https://www.st.com/en/microcontrollers-microprocessors/stm32h7-series/documentation.html> | `HTTP 200`；4 个 AN 链接 | 单系列文档地图 |
| STM32N6 series - Documentation | <https://www.st.com/en/microcontrollers-microprocessors/stm32n6-series/documentation.html> | `HTTP 200`；4 个 AN 链接 | 单系列文档地图 |
| ST 官方搜索 API | <https://dev-search.st.com/api/v1/search> | 查询 `application note` 返回 2382 条；前 100 条全部为 `resources` | 是全量检索库，不含编辑精选语义；`keyResources` 未形成统一清单 |
| ST sitemap | <https://www.st.com/content/st_com/sitemap-index.xml> | 10 个子 sitemap；含大量单个 PDF URL | 机器可读的全量 URL 清单，不是文章推荐表 |
| ST Support Resources / Tools | <https://www.st.com/content/st_com/en/support/resources.html> | `HTTP 200`；直接 AN 链接 0 个 | 工具、计算器与仿真资源导航 |
| STM32 MCU Wiki / Step-by-Step | <https://wiki.st.com/stm32mcu/wiki/STM32StepByStep:STM32_step_by_step_overview> | `HTTP 200`；教程导航页 | 是学习路径，不是应用笔记索引表 |
| Transient voltage suppressors (TVS) - Documentation | <https://www.st.com/en/protections-and-emi-filters/transient-voltage-suppressors-tvs/documentation.html> | `HTTP 200`；专题资源表 | 与 ESD 集合大量重叠，且含具体器件/封装文档，因此未重复全量展开 |
| Protections and EMI filters - Documentation | <https://www.st.com/en/protections-and-emi-filters/documentation.html> | `HTTP 200`；类别资源表 | 范围更宽，混有 brochure、selection guide、white paper 和产品展示，不是统一精选文章表 |

## 证据边界

- 本结论覆盖 ST 当前英文官网、官方搜索 API、10 个 sitemap 分图、STM32 MCU/MPU 资源页、主要 STM32 系列 Documentation 页、ESD/TVS/Protections 专题页和 STM32 Wiki。
- 未发现标题明确为 “Application Note Index”“Selected Application Notes”“Featured Application Notes” 或 “Technical Literature Index” 的统一官方文档。
- ST 不同产品类别另有 Documentation 表，但它们是分类资源表，不是跨产品编辑精选；本任务选择其中主题最集中、边界最清晰的 `ESD protection - Documentation` 做全量技术文档展开。
