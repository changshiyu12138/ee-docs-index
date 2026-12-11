# Microchip 官方精选索引来源与解析方法

## 结论

没有找到一份覆盖 Microchip 全公司、统一发布的“精选应用笔记索引 PDF”。官方 Application Notes 页面是完整检索库，页面显示 **4221** 篇，不是人工精选清单；官方旧 DOC《Application Notes, Code Examples & Templates》也只是跳转到 alphabetical / release-date 列表的导航页，本身不含文章表。

本次采用一本明确带有目录、由 Microchip 官方出版的专题文章合集作为精选集合：

- **文档标题**：Analog and Interface Guide – Volume 1
- **文档编号**：DS00924B
- **官方 URL**：<https://ww1.microchip.com/downloads/en/DeviceDoc/00924B.pdf>
- **出版信息**：© 2005 Microchip Technology Incorporated，32 页
- **集合性质**：A Compilation of Technical Articles and Design Notes；目录明确列出 10 篇文章，全部由 Bonnie C. Baker 撰写
- **覆盖范围**：混合信号 PCB 布局、ADC 采集与测试、热管理、仪表放大/PGA、有源滤波和 CAN 网络
- **清单条目数**：10
- **收录状态**：10/10 全部进入 `data/microchip.json`，并全部在 `data/digest-microchip.json` 提供中文精读

该合集不是单颗芯片 datasheet，也不是产品营销页；它的人工目录和连续正文符合“官方精选文章索引/专题集合”的验收口径。

## 采用的官方清单（10/10）

| # | 收录 ID | 官方标题 | 目录印刷页 | PDF 页 | 状态 |
|---:|---|---|---:|---:|---|
| 1 | DS00924B-01 | An Intuitive Approach To Mixed Signal Layout – Part 1 – The Art Of Laying Out Two Layer Boards | 1 | 3 | 已收录 |
| 2 | DS00924B-02 | An Intuitive Approach To Mixed Signal Layout – Part 2 – Could It Be Possible That Analog Layout Differs From Digital Layout Techniques? | 5 | 7 | 已收录 |
| 3 | DS00924B-03 | An Intuitive Approach To Mixed Signal Layout – Part 3 – Where the Board and Component Parasitics Can Do the Most Damage | 8 | 10 | 已收录 |
| 4 | DS00924B-04 | An Intuitive Approach To Mixed Signal Layout – Part 4 – Layout Techniques To Use As The ADC Accuracy And Resolution Increases | 11 | 13 | 已收录 |
| 5 | DS00924B-05 | An Intuitive Approach To Mixed Signal Layout – Part 5 – The Trouble With Troubleshooting Your Layout Without The Right Tools | 13 | 15 | 已收录 |
| 6 | DS00924B-06 | An Intuitive Approach To Mixed Signal Layout – Part 6 – Layout Tricks For A 12-Bit Sensing System | 15 | 17 | 已收录 |
| 7 | DS00924B-07 | Keeping Power Hungry Circuits Under Thermal Control | 19 | 21 | 已收录 |
| 8 | DS00924B-08 | Instrumentation Electronics At A Juncture | 21 | 23 | 已收录 |
| 9 | DS00924B-09 | Select The Right Operational Amplifier For Your Filtering Circuits | 23 | 25 | 已收录 |
| 10 | DS00924B-10 | Ease Into The Flexible CANbus Network | 25 | 27 | 已收录 |

## 清单解析方法

1. 实际请求官方 PDF，确认 `HTTP 200`、`Content-Type: application/pdf`、文件大小 1,916,351 字节（以本次下载为准）。
2. 使用 PDF 文本解析库读取封面、目录和全文；对 `ﬁ` 等连字做规范化，但保留官方标题的实词与大小写。
3. 以目录页的 10 个标题作为唯一收录清单，不按正文中的推荐参考、产品列表或营销页扩题。
4. 将目录印刷页映射到 PDF 物理页：封面和目录共 2 页，因此 PDF 页 = 印刷页 + 2；每条 URL 添加 `#page=N` 便于直接定位。
5. 为每篇文章建立稳定 ID `DS00924B-01`～`DS00924B-10`，标题逐字取自官方目录；中文标题为意译，不替代英文原题。
6. 对每篇正文提取 summary、关键结论、术语和阅读路径，全部写入 `data/digest-microchip.json`。
7. 对最终 10 个 URL 发真实 HTTP 请求；`#page` 片段不改变服务器响应，10 条均返回 `200 application/pdf`。
8. 将官方 10 个 ID 与 `data/microchip.json`、`data/digest-microchip.json` 做集合差集，要求 10/10 无遗漏。

## 其他候选官方索引/专题集合

以下是本次调研发现的官方索引或专题合集。它们都是真实官方资料，但分别覆盖特定产品线或功能，不是统一的全公司精选清单；本轮不把它们混入 DS00924B 的 10 条验收集合。

| 候选索引/合集 | 官方 URL | 性质与未采用原因 |
|---|---|---|
| Application Notes | <https://www.microchip.com/en-us/application-notes> | 官方完整检索库，显示 4221 篇；不是人工精选表 |
| Application Notes, Code Examples & Templates | <https://ww1.microchip.com/downloads/en/AppNotes/Application%20Notes.doc> | 2006 年官方导航 DOC；仅链接到 Alphabetical / By Release Date，无文章清单 |
| Analog and Interface Guide – Volume 2 | <https://ww1.microchip.com/downloads/en/DeviceDoc/21975B.pdf> | 官方专题合集；范围与 Volume 1 同系列，本轮未纳入 |
| Signal Chain Design Guide | <https://ww1.microchip.com/downloads/en/DeviceDoc/21825F.pdf> | 官方模拟信号链设计指南；偏具体器件与方案，不是统一索引 |
| Motor Control and Drive Design Solutions | <https://ww1.microchip.com/downloads/en/DeviceDoc/00000896M.pdf> | 官方电机控制专题资料；覆盖电机/驱动产品线 |
| Intelligent Power Supply Design Solutions | <https://ww1.microchip.com/downloads/en/DeviceDoc/00001240F.pdf> | 官方电源设计专题资料；覆盖电源管理产品线 |
| Connectivity Solutions for Embedded Design | <https://ww1.microchip.com/downloads/en/DeviceDoc/01181G.pdf> | 官方连接技术专题资料；覆盖通信接口产品线 |
| Temperature Sensors and Fan Control Design Guide | <https://ww1.microchip.com/downloads/aemDocuments/documents/MSLD/ProductDocuments/Brochures/Temperature-Sensor-Design-Guide-DS20001895.pdf> | 官方温度传感与风扇控制专题指南；范围较窄 |

## 与原有 14 篇的关系

原有 14 篇覆盖通用 PCB/EMC、MCU、运放、ADC、时钟、电源和电机控制，作为基础保留。本轮把 DS00924B 目录中的 10 篇全部补入后，`data/microchip.json` 与 `data/digest-microchip.json` 各包含 **24 条**；其中官方合集清单 **10/10 无遗漏**。
