# datasheet-cn-reader 第三方说明

本项目的中英对照阅读与 AI 网页翻译设计参考了：

- 项目：datasheet-cn-reader
- 地址：https://github.com/yitengchun833-gif/datasheet-cn-reader
- 许可：MIT License
- 版权：Copyright (c) 2026 datasheet-cn-reader contributors

本项目的中英对照阅读、混元/通用 AI 网页翻译与离线 HTML 导入导出功能提取并固化了 `datasheet-cn-reader` 的以下有效内容（保留 MIT 许可声明）：

- 规则与术语表：[docs/datasheet-cn-reader/references/](datasheet-cn-reader/references/)（`translation-rules.md`、`technical-terms.md`、`qa-contract.md`、`universal-prompt.md`）
- 离线自包含 HTML 模板：[assets/datasheet-cn-reader-template.html](../assets/datasheet-cn-reader-template.html)
- 浏览器与 Node 共用的核心引擎：[assets/datasheet-cn-core.js](../assets/datasheet-cn-core.js)（Prompt 构建、混元 MT 纯文本模式还原、SHA-256 校验、受保护 token 提取、页面分类、fail-closed QA 校验、HTML 导入与导出）
- 校验测试脚本：[tools/validate-reader-core.mjs](../tools/validate-reader-core.mjs)

本站使用独立 JS 实现，并未直接打包该项目的 Python CLI 或 MCP Server。

## MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
