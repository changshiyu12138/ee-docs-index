# 官方索引体系调研（SLYT778 及另两家）

调研时间：2026-12-11。目的：核实「按厂商官方精选索引来选文章」这条路是否可行，以及我们现有收录的覆盖率。

---

## 一、TI 的系列构成

TI 每篇文献都有 Literature Number，**前缀本身就代表系列**，不是一个统一体系。我们目前已收录的 TI 文献按前缀分布：

| 前缀 | 系列含义 | 已收录 |
|---|---|---|
| SLYT | Analog Design Journal（模拟设计期刊）文章 | 33 |
| SLYY | 电子书 / 培训手册 | 6 |
| SNVA | 应用报告（电源，原 National 体系） | 5 |
| SLUP | 电源设计研讨会讲义（PSDS） | 4 |
| SNLA | 应用报告（信号链，原 National 体系） | 3 |
| SLVA | 电源应用报告 | 2 |
| SLLA | 接口应用报告（RS-485 等） | 2 |
| SCAA / SLOA / SLPA / SDAA / SLAA / SNAA / SZZA | 各类应用报告 | 各 1 |

此外 TI 还有我们**尚未涉及**的主要系列：SLOD（设计手册）、SLVU（电源用户指南）、SZZQ（质量标准）、TIDR/TIDA（参考设计说明）、SLAA 大规模应用报告群、SBOA（早期 Burr-Brown 运放应用报告）。

## 二、SLYT778 到底是什么

**SLYT778 = Analog Design Journal Article Archive Guide**，是《模拟设计期刊》的**全部文章总索引**（表格：标题 / 作者 / 期号）。

抽出的实际内容：

- **58 篇文章**
- **17 个期号**，范围为 **2021 Q2 ～ 2026 Q2**
- 按年：2021 年 11 篇、2022 年 13 篇、2023 年 8 篇、2024 年 12 篇、2025 年 7 篇、2026 年 7 篇
- 2023 Q4、2024 Q4 本就没有刊期（不是抽取遗漏，已核对原始文本）

**关键结论：SLYT778 只覆盖 2021 年以后的文章。** 我们收录的 SLYT782 / 786 / 790 / 795 / 798 等虽然编号落在 ADJ 区间，但发表时间在 2020 年及以前，**本来就不在这份索引里**——不是我们漏收。

## 三、我们与 SLYT778 的实际关系

- 我们收录的 33 篇 SLYT 中，**26 篇编号 < 778**，属于 SLYT778 索引范围之前的老文章（SLYT087 运放稳定性、SLYT166 PCB 是运放元件、SLYT499/512 混合信号接地等）。
- 落在 778–890 区间的我们收了 **7 篇**，其中能确认被 SLYT778 收录的只有 **SLYT812**（2021 Q3，Active EMI Filters）。
- 已确认 SLYT778 与我们都有、且标题逐字一致的：**1 篇**（SLYT812）。
- 已确认编号对应关系但**不在 SLYT778 内**的：SLYT809（扩频取舍）、SLYT813（推挽变压器饱和）、SLYT814（电压监控器）、SLYT815（雷达 RF 电源 Part 2）——这 4 篇是我们未收录、且 SLYT778 也未收录的 ADJ 文章。

完整 58 条清单与标注见 `data/slyt778-checklist.json`。

## 四、ADJ 编号区间（778–890）实测

对 SLYT778～SLYT900 逐个探测 PDF，得到：

- **101 个编号存在**，但其中约 60 个是**文章正文页片段**（元数据标题为 `Introduction` / `Conclusion`），不是独立文献。
- 真正带完整标题的约 **41 个**。
- 区间内还夹着**整期合订本**：SLYT861（2024 Issue 3）、SLYT868（2025 Issue 1）、SLYT880（2026 Issue 1）。
- 因此**不能按编号顺序批量抓取**，必须靠标题筛选。

## 五、另外两家的官方索引体系

### ADI

- **MT 系列教程（MT-001 ～ MT-101）本身就是一套官方精选体系**，已全部核实存在并提取真实标题，我们收录了其中 32 篇。
- **《Analog Dialogue》有按期合订本 PDF**，旧地址规律为
  `https://www.analog.com/library/analogdialogue/cd/vol{V}n{N}.pdf`
  实测在 vol44～vol50 区间有 21 期可用（覆盖不全，返回内容有的只是封面图 `ADI_Logo KO`）。
- ADI 的 `analog-dialogue.html` 页面是 JS 渲染，抓不到卷期列表。
- **官方设计手册**按章拆分：`design-handbooks/Data-Conversion-Handbook/Chapter{1..9}.pdf`、`design-handbooks/Op-Amp-Applications/Section{1..7}.pdf`（实测 Section1、Section2 存在）。`Linear Circuit Design Handbook` 未找到可验证的官方整本 PDF。

### 安世（Nexperia）

- **IAN 系列（Interactive Application Notes）= 官方精选的 13 篇**，推荐度最高。
- 对应关系：IAN5xxxx ↔ AN5xxxx（同一内容，IAN 是交互式版本）。
- 我们已收录 **12 / 13**，仅缺 **IAN50012 / AN50012**。
- 官网 `/applications/interactive-app-notes` 页面只暴露这 13 篇，其余 AN 编号需逐个探测。

## 六、结论：按官方索引来选文章，可行但只能作为补充

1. **TI**：SLYT778 是 ADJ 文章的权威清单，但**只覆盖 2021 年起**，用它精选可以补齐 2021–2026 的 ADJ 文章，但不能替代对整个 SLYT 区间的筛选。
2. **ADI**：MT 系列和官方手册章节已经是最好的「官方精选」，已基本覆盖。
3. **安世**：IAN 13 篇是官方精选，已覆盖 12 篇，补 1 篇即可。

**待办**：
- 从 SLYT778 的 58 条里，挑出我们没有的、且有工程价值的文章补进索引（需先确定各自的 SLYT 编号）。
- 补 AN50012（安世 IAN 精选缺口）。
- 若要覆盖 2021 年前的 ADJ 老文章，SLYT778 帮不上，仍需按 SLYT 编号区间筛选。