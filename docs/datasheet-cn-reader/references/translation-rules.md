# Translation Rules

## Authority and revision control

1. Treat the user-supplied PDF as the only authority for parameter values.
2. Record its SHA-256 before translation.
3. Use websites or other revisions only to confirm terminology.
4. If another revision differs, record the difference in the QA report; do not silently replace the uploaded value.

## Translate

- Descriptive headings, paragraphs, notes, warnings, captions, and natural-language table cells.
- Standard technical terms with stable Chinese equivalents.
- Explanations surrounding equations or test circuits.

## Preserve exactly

- Product models and ordering codes.
- Pin names and channel names.
- Parameter symbols and subscripts.
- Formulas and logical expressions.
- All numeric values, signs, ranges, and decimal precision.
- Units.
- Test conditions, including the value bound to each condition symbol.
- MIN, TYP, and MAX column order and cell assignment.
- Page, figure, table, and note ordering.

## Uncertainty

- Write `待人工确认` at the exact uncertain location.
- Record the page, source text, reason, and proposed interpretation in `translation.json`.
- Do not infer a clipped OCR character from a different datasheet revision.
- A release containing `待人工确认` must fail validation.

## Table handling

- Keep one logical source row as one HTML row.
- Do not combine rows solely to improve visual compactness.
- Use `<table>`, `<thead>`, `<tbody>`, `<th>`, and `<td>` semantics.
- Preserve repeated header rows when they carry MIN/TYP/MAX meaning.
- Verify electrical-characteristics and package-dimension tables manually after automated checks.
