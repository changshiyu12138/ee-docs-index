# Universal Prompt

Use the `datasheet-cn-reader` project to convert the supplied English chip-datasheet PDF into a page-aligned Chinese HTML reader.

Run the extraction and manifest commands first. Translate only English natural language. Preserve every product model, pin name, parameter symbol, formula, numeric value, unit, test condition, row order, and MIN/TYP/MAX relationship. If anything is uncertain, mark it `待人工确认` and do not claim completion.

Build one self-contained HTML file with one section per PDF page, an embedded source-page image on the left, structured Chinese content on the right, real HTML tables, page navigation, responsive layout, and offline support. Run validation and render review. A nonzero validation result is a hard stop; report exact page/table/token errors and fix them before delivery.
