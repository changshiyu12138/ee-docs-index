# QA Contract

## Pre-translation manifest

`qa_manifest.json` records:

- source PDF SHA-256 and page count;
- each rendered page image SHA-256;
- every detected table candidate, bounding box, row count, row order, and row hashes;
- models, pins, numbers, units, parameter symbols, and test-condition lines;
- page classification, hard-gated token scope, and explicit evidence-based exemptions;
- MIN/TYP/MAX header relationships;
- OCR use, confidence, and uncertain regions.

The table detector records raw candidates because datasheet package drawings can contain nested line grids. The manifest never hides these candidates. The release validator separately guarantees that structured translation tables are not lost or reordered during HTML generation.

Models repeated in headers/footers are hard-gated once at document scope. Electrical-characteristics values remain page-level hard gates. For typical-characteristic plots and measurement diagrams, axis ticks and drawing labels are preserved by the hash-verified embedded source image and are recorded as scoped warnings rather than prose-token failures. On package pages, values from the largest detected dimension table remain hard gates; separate land-pattern drawing annotations stay in the source image. Every such scope decision is serialized in `token_exemptions`.

## Release checks

The validator must fail for:

- page count, order, or page binding mismatch;
- missing, external, corrupt, or wrong embedded source-page image;
- source SHA-256 mismatch;
- missing translation page;
- unresolved or replacement markers;
- changed translation table count, row count, row content, or row order;
- MIN/TYP/MAX order changes;
- missing protected model, number, or unit;
- low-confidence OCR.

Warnings are emitted for:

- possible missing pin or symbol that may be a PDF extraction artifact;
- possible untreated English technical labels unless `--strict-english` promotes them to errors.

## Exit codes

- `0`: all critical gates passed.
- `1`: validation or offline render review failed.
- `2`: configuration, dependency, input, or runtime error.

Never label a nonzero result as a verified release.
