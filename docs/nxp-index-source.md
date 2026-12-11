# NXP 官方精选索引来源与解析方法

## 结论

在 NXP 官方文档库中**没有找到一份覆盖全公司、统一发布的“精选应用笔记索引 PDF”**。NXP 的官方总文档库是完整检索库，不是人工精选清单；真正接近“精选文章索引表”的，是 RF Power Application Notes 下按器件技术、频段和功能拆分的官方网页表格。

本次采用其中最符合“跨产品、讲通用方法论”的官方表格：

- **页面标题**：General Device Technology Application Notes
- **官方 URL**：<https://www.nxp.com/products/rf/rf-power-application-notes/rf-power-application-notes-by-device-technology/general-device-technology-application-notes:RF_DEVTECH_GEN_APP_NOTES>
- **覆盖范围**：RF 功率器件通用技术，包括数据手册参数、频率响应、大/小信号阻抗、匹配网络、微带设计、测试夹具、热/机械安装和装配可靠性。
- **表格条目数**：18
- **收录状态**：18/18 全部进入 `data/nxp-vendor.json`，并全部在 `data/digest-nxp.json` 提供中文精读。

该表是 NXP 官方网页表格，不是第三方转载，也不是营销页面。表头为 `ID and Description / Vendor ID / Format / Size K / Rev # / Date Last Modified`。

## 采用的官方清单（18/18）

| # | ID | 官方标题 | PDF URL | 状态 |
|---:|---|---|---|---|
| 1 | AN1107 | Understanding RF Data Sheet Parameters | <https://www.nxp.com/docs/en/application-note/AN1107.pdf> | 已收录 |
| 2 | AN139A | Understanding Transistor Response Parameters | <https://www.nxp.com/docs/en/application-note/AN139A.pdf> | 已收录 |
| 3 | AN1526 | RF Power Device Impedances: Practical Considerations | <https://www.nxp.com/docs/en/application-note/AN1526.pdf> | 已收录 |
| 4 | AN1617 | Mounting Recommendations for Copper Tungsten Flanged Transistors | <https://www.nxp.com/docs/en/application-note/AN1617.pdf> | 已收录 |
| 5 | AN1696 | Broadband Intermodulation Performance Development Using the Rohde and Schwarz Vector Network Analyzer ZVR | <https://www.nxp.com/docs/en/application-note/AN1696.pdf> | 已收录 |
| 6 | AN1907 | Solder Reflow Attach Method for High Power RF Devices in Over-Molded Plastic Packages | <https://www.nxp.com/docs/en/application-note/AN1907.pdf> | 已收录 |
| 7 | AN1977 | Quiescent Current Control for the RF Integrated Circuit Device Family | <https://www.nxp.com/docs/en/application-note/AN1977.pdf> | 已收录 |
| 8 | AN1987 | Quiescent Current Control for the RF Integrated Circuit Device Family | <https://www.nxp.com/docs/en/application-note/AN1987.pdf> | 已收录 |
| 9 | AN215A | RF Small Signal Design Using Two-Port Parameters | <https://www.nxp.com/docs/en/application-note/AN215A.pdf> | 已收录 |
| 10 | AN267 | Matching Network Designs with Computer Solutions | <https://www.nxp.com/docs/en/application-note/AN267.pdf> | 已收录 |
| 11 | AN282A | Systemizing RF Power Amplifier Design | <https://www.nxp.com/docs/en/application-note/AN282A.pdf> | 已收录 |
| 12 | AN3263 | Bolt Down Mounting Method for High Power RF Transistors and RFICs in Over-Molded Plastic Packages | <https://www.nxp.com/docs/en/application-note/AN3263.pdf> | 已收录 |
| 13 | AN3789 | Clamping of High Power RF Transistors and RFICs in Over-Molded Plastic Packages | <https://www.nxp.com/docs/en/application-note/AN3789.pdf> | 已收录 |
| 14 | AN419 | UHF Amplifier Design Using Data Sheet Design Curves | <https://www.nxp.com/docs/en/application-note/AN419.pdf> | 已收录 |
| 15 | AN548A | Microstrip Design Techniques for UHF Amplifiers | <https://www.nxp.com/docs/en/application-note/AN548A.pdf> | 已收录 |
| 16 | AN721 | Impedance Matching Networks Applied to RF Power Transistors | <https://www.nxp.com/docs/en/application-note/AN721.pdf> | 已收录 |
| 17 | AN923 | 800 MHz Test Fixture Design | <https://www.nxp.com/docs/en/application-note/AN923.pdf> | 已收录 |
| 18 | AN955 | A Cost Effective VHF Amplifier for Land Mobile Radios | <https://www.nxp.com/docs/en/application-note/AN955.pdf> | 已收录 |

## 清单解析方法

1. 直接请求上述 NXP 官方页面，确认返回 `HTTP 200` 且页面包含 `General Device Technology Application Notes` 标题。
2. 定位官方表格，逐行读取 `ID and Description` 列的锚点文本和相对链接。
3. 仅接受形如 `ANxxxxx` 的文档编号；把 `/docs/en/application-note/ANxxxxx.pdf` 补全为 `https://www.nxp.com` 绝对 URL。
4. 将表格中的 18 个编号与 PDF 元数据、PDF 封面或 NXP 官方文档搜索 API 返回标题交叉核对；遇到元数据缺失或乱码时，以官方表格标题为准。
5. 对每个最终 URL 发真实 HTTP 请求，记录状态码、`Content-Type` 和文件大小；只接受 `200` 或 `206` 且 `Content-Type: application/pdf`。
6. 将 18 个编号与 `data/nxp-vendor.json` 的 `docs[].id` 做集合差集，要求表内编号全部存在；再与 `data/digest-nxp.json` 的 key 做集合差集，要求每篇都有精读。

官方文档搜索 API 也用于辅助核对，查询入口为：

```text
https://www.nxp.com/webapp-rest/api/search/getAsset/allResults/{collection=documents&start=0&max=50&language=en&query=type>>Application Note&keyword=<关键词>&app=DocLibrary&parameters=typeTax.type.deviceTax.applicationTax.DocLanguage_en.DocLanguage_zh.DocLanguage_ja.application}
```

## 其他候选官方索引（未全量收录）

这些页面也是 NXP 官方索引/表格，但分别覆盖特定器件技术、频段或功能，不是统一的全公司精选清单：

| 候选索引 | 官方 URL | 未采用原因 |
|---|---|---|
| NXP Documentation 总文档库 | <https://www.nxp.com/design/design-center/documentation:DOCUMENTATION> | 完整检索库，包含数据手册、参考手册、用户指南、勘误等，不是精选文章表 |
| RF Power Application Notes 总入口 | <https://www.nxp.com/products/radio-frequency-rf/rf-power-application-notes:RF_APP_NOTES> | 分类导航页，本身不是文章清单 |
| FET Application Notes | <https://www.nxp.com/products/radio-frequency-rf/rf-power-application-notes/rf-power-application-notes-by-device-technology/fet-application-notes:RF_DEVTECH_FET_APP_NOTES> | 限定 FET 器件技术 |
| GaAs Application Notes | <https://www.nxp.com/products/radio-frequency-rf/rf-power-application-notes/rf-power-application-notes-by-device-technology/gaas-application-notes:RF_DEVTECH_GAAS_APP_NOTES> | 限定 GaAs 器件技术 |
| LDMOS Application Notes | <https://www.nxp.com/products/radio-frequency-rf/rf-power-application-notes/rf-power-application-notes-by-device-technology/ldmos-application-notes:RF_DEVTECH_LDMOS_APP_NOTES> | 限定 LDMOS 器件技术 |
| VHF/UHF Application Notes | <https://www.nxp.com/products/radio-frequency-rf/rf-power-application-notes/rf-power-application-notes-by-frequency-range/vhf-uhf-application-notes:RF_FREQ_VHF_UHF_APP_NOTES> | 按频段划分，含较多具体器件/设计实例 |
| 800/900 MHz Application Notes | <https://www.nxp.com/products/radio-frequency-rf/rf-power-application-notes/rf-power-application-notes-by-frequency-range/800-900-mhz-application-notes:RF_FREQ_800_900_MHZ_APP_NOTES> | 按频段划分 |
| General Frequency Range Application Notes | <https://www.nxp.com/products/radio-frequency-rf/rf-power-application-notes/rf-power-application-notes-by-frequency-range/general-frequency-range-application-notes:RF_FREQ_GEN_FREQ_RANGE_APP_NOTES> | 与 General Device Technology 表有大量重叠 |
| Amplifier Design Application Notes | <https://www.nxp.com/products/radio-frequency-rf/rf-power-application-notes/rf-power-application-notes-by-function/amplifier-design-application-notes:RF_FUNC_AMP_DESIGN_APP_NOTES> | 仅覆盖放大器设计功能 |
| General Function Application Notes | <https://www.nxp.com/products/radio-frequency-rf/rf-power-application-notes/rf-power-application-notes-by-function/general-function-application-notes:RF_FUNC_GEN_APP_NOTES> | RF 功能分类，不是全公司范围 |
| Measurement/Characterization Application Notes | <https://www.nxp.com/products/radio-frequency-rf/rf-power-application-notes/rf-power-application-notes-by-function/measurement-characterization-application-notes:RF_FUNC_MEAS_CHAR_APP_NOTES> | 仅覆盖测量与表征 |
| Mechanical/Thermal Application Notes | <https://www.nxp.com/products/radio-frequency-rf/rf-power-application-notes/rf-power-application-notes-by-function/mechanical-thermal-application-notes:RF_FUNC_MECH_THERMAL_APP_NOTES> | 仅覆盖机械与热设计 |
| Microstrip Design Application Notes | <https://www.nxp.com/products/radio-frequency-rf/rf-power-application-notes/rf-power-application-notes-by-function/microstrip-design-application-notes:RF_FUNC_MICROSTRIP_DESIGN_APP_NOTES> | 仅覆盖微带设计 |
| Modeling Application Notes | <https://www.nxp.com/products/radio-frequency-rf/rf-power-application-notes/rf-power-application-notes-by-function/modeling-application-notes:RF_FUNC_MODELING_APP_NOTES> | 仅覆盖建模 |
| Transistor Design Application Notes | <https://www.nxp.com/products/radio-frequency-rf/rf-power-application-notes/rf-power-application-notes-by-function/transistor-design-application-notes:RF_FUNC_TRANS_DESIGN_APP_NOTES> | 仅覆盖晶体管设计 |
| List of MagniV and S12(X) Application notes | <https://community.nxp.com/docs/DOC-341377> | NXP 官方社区清单，但限定 MagniV/S12(X)，且不是统一精选索引 |

## 与已有 15 篇的关系

原有 15 篇覆盖 EMC、PCB、传感器、接口、隔离、汽车电子和通用 MCU 设计；其中 AN1107、AN1526、AN721、AN548A 已属于上述 18 篇官方清单。本轮补入其余 14 篇后，`data/nxp-vendor.json` 与 `data/digest-nxp.json` 各包含 **29 条**，且官方清单 18 条无遗漏。
