# 官方索引体系调研与补全记录

更新时间：2026-12-11。目的：核实「按厂商官方精选索引来选文章」这条路是否可行，以及我们现有收录的覆盖率。

---

## 一、当前收录规模

| 厂商 | 篇数 | 主要构成 |
|---|---|---|
| TI | 161 | SLYT 123、SLAA 9、SLYY 6、SNVA/SNLA 8、SLUP 4、SLOD 1、其它应用报告 10 |
| Nexperia | 47 | AN9xxxx 器件级设计指南、AN5xxxx 应用设计笔记、AN11xxx 早期应用笔记 |
| ADI | 52 | MT 系列教程 32 篇、AN 应用笔记、Data Conversion Handbook 分章 |
| **合计** | **260** | 全部有中文精读 |

## 二、TI 的系列构成

TI 每篇文献都有 Literature Number，**前缀本身就代表系列**，不是一个统一体系。当前已覆盖的主要前缀：

| 前缀 | 系列含义 | 已收录 |
|---|---|---|
| SLYT | Analog Design Journal（模拟设计期刊）文章 | 123 |
| SLAA | 模拟应用报告 | 9 |
| SLYY | 电子书 / 培训手册 | 6 |
| SNVA / SNLA | 应用报告（原 National 体系） | 8 |
| SLUP | 电源设计研讨会讲义（PSDS） | 4 |
| SLOD | 设计手册（单篇补遗） | 1 |
| SLVA / SLLA / SZZA 等 | 各类应用报告 | 各 1–2 |

尚未系统覆盖的主要系列：SLVU（电源用户指南）、SZZQ（质量标准）、TIDR/TIDA（参考设计说明）、SBOA（早期 Burr-Brown 运放应用报告）。

## 三、SLYT778 是什么

**SLYT778 = Analog Design Journal Article Archive Guide**，是《模拟设计期刊》的官方文章总索引（表格：标题 / 作者 / 期号）。

抽取核对结果：

- **59 篇文章**
- **17 个期号**，范围 **2021 Q2 ～ 2026 Q2**
- 按年：2021 年 11 篇、2022 年 13 篇、2023 年 9 篇、2024 年 12 篇、2025 年 8 篇、2026 年 7 篇
- 2023 Q4、2024 Q4 本来就没有刊期（已核对原始文本，不是抽取遗漏）

**关键结论：SLYT778 只覆盖 2021 年以后的文章。** 我们此前收录的 SLYT782 / 786 / 790 / 795 / 798 等虽然编号落在 ADJ 区间，但发表时间在 2020 年及以前，本来就不在这份索引里。

## 四、本轮 ADJ 补全

按官方索引与编号区间筛选，本轮累计新增 **90 篇 ADJ 文章**：

- SLYT809 / 813 / 814 / 815：4 篇补充
- SLYT779～SLYT808 区间：18 篇
- 2021 年前的老 ADJ 文章抽样筛选：15 篇
- 按 SLYT778 官方映射补入剩余 53 篇（2021–2026）

新增内容包括展频取舍、推挽变压器饱和、功能安全电压监控、雷达 RF 电源、GaN 与 SiC 对比、低 EMI 变压器结构、图腾柱 PFC 过零尖峰、RF 采样电源、JESD204B 等。

### 与 SLYT778 的精确对应

已完成 59 条官方索引的编号映射：**58 条 high 置信度，1 条无法确认编号**。已映射条目全部实际下载 PDF 并核对封面标题，URL 均验证为有效 PDF。

唯一未映射：2022 Q3《Extending the holdup time for a wide-input DC/DC converter》。候选 SLYT828、SLYT829、SLYT832 的 TI PDF/页面均返回 404，因此没有猜号。

完整映射见 `data/slyt778-map.json`；原始 58 条解析清单见 `data/slyt778-checklist.json`（该文件是早期解析产物，缺少 2025 Q2 的 SLYT867，以 map 文件为准）。

## 五、ADJ 编号区间实测

对 SLYT778～SLYT900 逐个探测 PDF：

- **101 个编号存在**，但其中约 60 个是文章正文页片段（元数据标题为 `Introduction` / `Conclusion`），不是独立文献。
- 真正带完整标题的约 **41 个**。
- 区间内还夹着整期合订本：SLYT861（2024 Issue 3）、SLYT868（2025 Issue 1）、SLYT880（2026 Issue 1）。
- 因此不能按编号顺序批量抓取，必须靠标题筛选。

## 六、另外两家的官方索引体系

### ADI

- **MT 系列教程（MT-001 ～ MT-101）本身就是官方精选体系**，已全部核实存在并提取真实标题，我们收录了其中 32 篇。
- **《Analog Dialogue》有按期合订本 PDF**，旧地址规律为
  `https://www.analog.com/library/analogdialogue/cd/vol{V}n{N}.pdf`
  实测在 vol44～vol50 区间有 21 期可用（覆盖不全，部分返回内容只是封面图）。
- ADI 的 `analog-dialogue.html` 页面是 JS 渲染，静态抓取拿不到卷期列表。
- **官方设计手册**按章拆分：`design-handbooks/Data-Conversion-Handbook/Chapter{1..9}.pdf`、`design-handbooks/Op-Amp-Applications/Section{1..7}.pdf`。`Linear Circuit Design Handbook` 未找到可验证的官方整本 PDF。

### 安世（Nexperia）

- **IAN 系列（Interactive Application Notes）= 官方精选的 13 篇**。
- 其中 12 篇对应 AN5xxxx；**IAN50012 实际对应 AN90034**，不是 AN50012。
- AN90034（Nexperia Precision Electrothermal models in SPICE and VHDL-AMS for Power MOSFETs）已收录，因此 IAN 精选内容实际覆盖 **13 / 13**。
- 官网 `/applications/interactive-app-notes` 页面只暴露这 13 篇，其余 AN 编号需逐个探测。

## 七、SLAA 系列补全

- TI 官方 sitemap 中 SLAA 系列共 **96 个编号**，全部实测存在。
- 其中约 2/3 是 MSP430 固件、代码示例、器件说明或 erratum，不属于通用硬件方法论文档。
- 本轮精选 **8 篇**入库：SLAA013、SLAA036、SLAA068、SLAA114、SLAA172、SLAA426、SLAA672、SLAA691。
- 剔除 4 篇边界项：SLAA822（具体 D 类功放 PBTL）、SLAA462（EM430 参考设计）、SLAA458（MSP430 血氧仪）、SLAA752（TSW 采集卡 MATLAB 工具文档）。

## 八、SLOD 系列补遗

- 当前官方 sitemap 中 **SLOD 为 0 条**；SLOD001–SLOD200 的标准 TI URL 全部 404。
- 历史可确认编号只有 **SLOD006**，修订版 SLOD006A / SLOD006B。
- 实际可获取且值得收录的只有 **SLOD006B《Op Amps for Everyone Design Guide》**。
- 因 www.ti.com 标准 URL 已失效，使用 TI 官方 E2E 中国镜像，实测 HTTP 206、`application/pdf`、2,061,665 字节。
- SLOD 应标记为「单篇补遗」，不能用其他系列改名凑数。

## 九、当前结论

- **TI**：SLYT778 的 59 条官方条目已尽可能映射到编号，58 条入库，1 条确实找不到官方编号；SLAA 与 SLOD 也已完成精选/补遗。
- **ADI**：MT 系列和官方手册章节已基本覆盖。
- **安世**：IAN 精选 13/13 内容已覆盖。
- 后续可选方向：SLVU、SBOA、TIDR/TIDA；这些不属于当前「官方精选索引」主线。
