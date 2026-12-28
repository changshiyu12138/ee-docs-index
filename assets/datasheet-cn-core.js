/**
 * datasheet-cn-core.js
 * Solidified rules, technical glossary, Hunyuan MT compatibility, fail-closed QA validator,
 * and self-contained HTML builder/parser extracted from datasheet-cn-reader (MIT License).
 * Works identically in browsers (ES module) and Node.js (zero external dependencies).
 */

export const SKILL_SOURCE = 'https://github.com/yitengchun833-gif/datasheet-cn-reader';

export const TECHNICAL_TERMS = [
  ['analog switch', '模拟开关'],
  ['multiplexer / demultiplexer', '多路复用器 / 解复用器'],
  ['on-resistance', '导通电阻'],
  ['on-resistance match between channels', '通道间导通电阻匹配'],
  ['on-resistance flatness', '导通电阻平坦度'],
  ['leakage current', '漏电流'],
  ['logic input threshold high / low', '逻辑输入高 / 低阈值'],
  ['turn-on / turn-off time', '导通 / 关断时间'],
  ['break-before-make', '先断后通'],
  ['off-isolation', '关断隔离度'],
  ['bandwidth', '带宽'],
  ['charge injection', '电荷注入'],
  ['total harmonic distortion', '总谐波失真'],
  ['supply range', '电源范围'],
  ['package outline dimensions', '封装外形尺寸'],
  ['recommended land pattern', '推荐焊盘图形']
];

export const UNIT_RE = /(?<![A-Za-z])(?:°C|℃|kΩ|MΩ|mΩ|Ω|µA|μA|uA|mA|nA|pA|A|µV|μV|uV|mV|kV|V|µF|μF|uF|mF|nF|pF|F|GHz|MHz|kHz|Hz|µs|μs|us|ms|ns|ps|s|dB|dBm|%)(?![A-Za-z])/g;

export const NUMBER_RE = /(?<![A-Za-z0-9])[-+−–]?(?:\d+\.\d+|\d+)(?:[eE][-+]?\d+)?(?![A-Za-z0-9])/g;

// Includes datasheet-cn-reader's RS series plus common analog/power/MCU semiconductor prefixes.
export const MODEL_RE = /\b(?:RS\d{4}[A-Z0-9-]*|(?:TPS|TLV|INA|OPA|ISO|UCC|DRV|PMP|LM|LT|LTC|AD|ADS|DAC|MAX|STM32|MCP|PIC|SN|PCF)\d{2,5}[A-Z0-9-]*)\b/gi;

export const PIN_NAMES = new Set([
  'A', 'B', 'C', 'D', 'X', 'Y', 'Z', 'S', 'IN', 'OUT', 'NO', 'NC', 'COM',
  'GND', 'VCC', 'VDD', 'VSS', 'VEE', 'EN', 'ENABLE', 'EP',
  'X0', 'X1', 'X2', 'X3', 'X4', 'X5', 'X6', 'X7',
  'Y0', 'Y1', 'Y2', 'Y3', 'S0', 'S1', 'S2'
]);

export const KNOWN_SYMBOLS = new Set([
  'RON', 'RFLAT(ON)', 'ΔRON', 'OISO', 'BW', 'THD', 'ICC', 'TON', 'TOFF',
  'TD', 'TTRANS', 'TBBM', 'Q', 'CIN', 'COFF', 'CON', 'VIH', 'VIL', 'IIH', 'IIL'
]);

const ENGLISH_ALLOW_RE = /\b(?:MIN|TYP|MAX|SOIC|SSOP|TSSOP|QFN|MSOP|SOT|BSC|TOP VIEW|BOTTOM VIEW|SIDE VIEW|ENABLE|NETWORK ANALYZER|CAPACITANCE ANALYZER|CHANNEL SELECT|NO CONNECT)\b/gi;

const MT_MODEL_RE = /(?:hunyuan[-_]?translation|hunyuan[-_]?mt|hy[-_]?mt|hy[-_]?simulmt|nllb|m2m100|opus[-_]?mt)/i;

export const ALLOWED_HTML_CLASSES = new Set([
  'split', 'term-grid', 'note', 'warning', 'condition', 'small',
  'table-scroll', 'compact', 'spec', 'over'
]);

export const STANDALONE_READER_TEMPLATE = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="source-sha256" content="{{SOURCE_SHA256}}">
<meta name="source-pages" content="{{PAGE_COUNT}}">
<title>{{TITLE}}</title>
<style>
:root{--ink:#172033;--muted:#5e6878;--line:#c7d0de;--soft:#f4f7fb;--brand:#1754b8;--warn:#fff0d9}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;color:var(--ink);background:#eef2f7;font-family:"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",Arial,sans-serif;line-height:1.6}
.top{background:linear-gradient(135deg,#0d2d66,#1754b8);color:#fff;padding:30px max(20px,calc((100vw - 1480px)/2))}
.top h1{margin:0 0 8px;font-size:clamp(26px,3vw,40px)}.top p{margin:5px 0}.hash{font-family:Consolas,monospace;overflow-wrap:anywhere;font-size:12px;opacity:.82}
.nav{position:sticky;top:0;z-index:20;background:#fff;border-bottom:1px solid var(--line);padding:9px max(20px,calc((100vw - 1480px)/2));display:flex;gap:7px;flex-wrap:wrap}
.nav a{color:var(--brand);text-decoration:none;border:1px solid #b9c9e7;border-radius:7px;min-width:31px;padding:3px 8px;text-align:center}
main{max-width:1480px;margin:24px auto;padding:0 18px 60px}.page-card{background:#fff;border:1px solid var(--line);border-radius:12px;margin:0 0 28px;overflow:hidden;box-shadow:0 4px 18px #1f325112;scroll-margin-top:60px}
.page-title{display:flex;gap:13px;align-items:center;padding:13px 18px;background:var(--soft);border-bottom:1px solid var(--line)}.page-title span{background:var(--brand);color:#fff;border-radius:6px;padding:3px 9px;font-size:13px}.page-title h2{margin:0;font-size:20px}
.page-grid{display:grid;grid-template-columns:minmax(380px,43%) 1fr;align-items:start}.source-wrap{margin:0;padding:18px;background:#f8fafc;border-right:1px solid var(--line);position:sticky;top:55px}.source-page{display:block;width:100%;height:auto;background:#fff;box-shadow:0 2px 10px #0002}
figcaption{text-align:center;color:var(--muted);font-size:13px;margin-top:8px}.translation{padding:20px 24px 30px;min-width:0}
h3{color:#173e7a;border-left:4px solid var(--brand);padding-left:9px;margin:20px 0 9px;font-size:19px}h3:first-child{margin-top:0}h4{margin:14px 0 6px}p{margin:8px 0}ul{margin:7px 0 12px;padding-left:23px}
.split,.term-grid{display:grid;grid-template-columns:1fr 1fr;gap:15px}.note,.warning,.condition{padding:10px 13px;border-radius:7px;margin:12px 0}.note,.condition{background:#e9f1ff;border-left:4px solid var(--brand)}.warning{background:var(--warn);border-left:4px solid #d78100}.small{font-size:13px;color:var(--muted)}
.table-scroll{overflow-x:auto;margin:10px 0 16px}table{border-collapse:collapse;width:100%;min-width:620px;font-size:14px}th,td{border:1px solid #8f99a8;padding:6px 7px;vertical-align:middle}th{background:#e9eef6;text-align:center;white-space:nowrap}.compact td,.compact th{text-align:center}.spec{min-width:920px;font-size:12.5px}.spec td:nth-last-child(-n+5){text-align:center;white-space:nowrap}.over{text-decoration:overline}
.footer{text-align:center;color:var(--muted);padding:0 18px 40px}
@media(max-width:980px){.page-grid{grid-template-columns:1fr}.source-wrap{position:static;border-right:0;border-bottom:1px solid var(--line)}.source-page{max-height:75vh;object-fit:contain}}
@media(max-width:640px){.split,.term-grid{grid-template-columns:1fr}.translation{padding:16px 14px 24px}}
@media print{.nav{display:none}body{background:#fff}.page-card{break-after:page;border:0;box-shadow:none}.source-wrap{position:static}}
</style>
</head>
<body>
<header class="top"><h1>{{TITLE}}</h1><p>左侧为上传 PDF 的逐页原图，右侧为中文结构化内容。参数、型号、引脚、符号、数值、单位和测试条件以源 PDF 为准。</p><p class="hash">源文件：{{SOURCE_FILENAME}} · SHA-256：{{SOURCE_SHA256}}</p></header>
<nav class="nav" aria-label="页码跳转">{{NAV}}</nav>
<main>{{PAGES}}</main>
<footer class="footer">共 {{PAGE_COUNT}} 页 · 离线自包含阅读版</footer>
</body>
</html>
`;

export function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]));
}

export function normalizeText(text) {
  return String(text || '')
    .normalize('NFKC')
    .replace(/−|–/g, '-')
    .replace(/µ/g, 'μ')
    .replace(/\u00a0/g, ' ');
}

export function compactTokenText(text) {
  return normalizeText(text).replace(/\s+/g, '').toLowerCase();
}

export function uniqueInOrder(items) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    if (item && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

export function hashStringHex(input) {
  // Fast deterministic 64-bit FNV-1a pair for synchronous row/cache signatures.
  const str = String(input || '');
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b1;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

export async function sha256Hex(input) {
  let bytes;
  if (typeof input === 'string') bytes = new TextEncoder().encode(input);
  else if (input instanceof ArrayBuffer) bytes = new Uint8Array(input);
  else if (ArrayBuffer.isView(input)) bytes = new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  else throw new TypeError('Unsupported input for sha256Hex');

  if (globalThis.crypto && globalThis.crypto.subtle) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback for environments without Web Crypto.
  return 'fnv-' + hashStringHex(new TextDecoder('latin1').decode(bytes));
}

export function isDedicatedMtModel(model) {
  return MT_MODEL_RE.test(String(model || '').trim());
}

export function resolveTranslationMode(model, mode) {
  if (mode === 'html' || mode === 'mt-text') return mode;
  return isDedicatedMtModel(model) ? 'mt-text' : 'html';
}

export function extractTokens(text) {
  const norm = normalizeText(text);
  const words = norm.match(/\b[A-Za-z][A-Za-z0-9_()-]*\b/g) || [];
  const pins = words.filter(w => PIN_NAMES.has(w.toUpperCase()));
  const symbols = words.filter(w => KNOWN_SYMBOLS.has(w.toUpperCase()));
  const extraSymbols = norm.match(/(?:ΔR(?:ON)?|RFLAT\(ON\)|t(?:ON|OFF|D|TRANS|BBM))/g) || [];
  const models = (norm.match(new RegExp(MODEL_RE.source, 'gi')) || []).map(m => m.toUpperCase());
  const numbers = norm.match(new RegExp(NUMBER_RE.source, 'g')) || [];
  const units = norm.match(new RegExp(UNIT_RE.source, 'g')) || [];
  const testConditions = [];
  for (const line of norm.split(/\r?\n/)) {
    if (line.includes('=') && /\b(?:VCC|VDD|TA|RL|CL|VIN|VOUT|f)\b/i.test(line)) {
      testConditions.push(line.replace(/\s+/g, ' ').trim());
    }
  }
  return {
    models: uniqueInOrder(models),
    pins: uniqueInOrder(pins),
    numbers: uniqueInOrder(numbers),
    units: uniqueInOrder(units),
    symbols: uniqueInOrder([...symbols, ...extraSymbols]),
    test_conditions: uniqueInOrder(testConditions)
  };
}

export function classifyPage(text) {
  const upper = normalizeText(text).toUpperCase();
  if (upper.includes('ELECTRICAL CHARACTERISTICS')) return 'electrical_characteristics';
  if (
    upper.includes('PACKAGE OUTLINE DIMENSIONS') ||
    (upper.includes('DIMENSIONS IN MILLIMETERS') && upper.includes('DIMENSIONS IN INCHES'))
  ) {
    return 'package_outline';
  }
  if (upper.includes('TYPICAL CHARACTERISTICS')) return 'typical_characteristics';
  if (upper.includes('PARAMETER MEASUREMENT INFORMATION') || /\bFIGURE\s*\d+/.test(upper)) {
    return 'measurement_figures';
  }
  return 'general';
}

export function cleanMatrix(matrix) {
  if (!Array.isArray(matrix) || !matrix.length) return [];
  const width = Math.max(0, ...matrix.map(r => (Array.isArray(r) ? r.length : 0)));
  const rows = matrix.map(row => {
    const cells = (Array.isArray(row) ? row : []).map(cell =>
      String(cell == null ? '' : cell).replace(/\s+/g, ' ').trim()
    );
    while (cells.length < width) cells.push('');
    return cells;
  });
  while (rows.length && !rows[rows.length - 1].some(Boolean)) rows.pop();
  return rows;
}

export function tableSignature(rows) {
  const clean = cleanMatrix(rows);
  const rowHashes = clean.map(r => hashStringHex(r.join('\u241f')));
  return {
    row_count: clean.length,
    column_count: clean.reduce((max, r) => Math.max(max, r.length), 0),
    row_hashes: rowHashes,
    table_hash: hashStringHex(clean.map(r => r.join('\u241f')).join('\u241e'))
  };
}

export function findMinTypMax(rows) {
  const rels = [];
  for (let i = 0; i < rows.length; i++) {
    const upper = rows[i].map(cell => normalizeText(cell).trim().toUpperCase());
    if (upper.includes('MIN') && upper.includes('TYP') && upper.includes('MAX')) {
      rels.push({
        header_row: i,
        min_col: upper.indexOf('MIN'),
        typ_col: upper.indexOf('TYP'),
        max_col: upper.indexOf('MAX')
      });
    }
  }
  return rels;
}

export function buildPageManifest(pageNo, text, extra = {}) {
  const tokens = extractTokens(text);
  const pageKind = classifyPage(text);
  const criticalTokens = {
    models: [],
    pins: [...tokens.pins],
    numbers: [...tokens.numbers],
    units: [...tokens.units],
    symbols: [...tokens.symbols],
    test_conditions: [...tokens.test_conditions]
  };
  const tokenExemptions = [];
  if (pageKind === 'typical_characteristics' || pageKind === 'measurement_figures') {
    criticalTokens.numbers = [];
    criticalTokens.units = [];
    tokenExemptions.push({
      categories: ['numbers', 'units'],
      reason: '图表刻度或电路/测量图标签保留在原始页面图像中，不作为正文硬性失败门控。'
    });
  } else if (pageKind === 'package_outline') {
    tokenExemptions.push({
      categories: ['numbers', 'units'],
      reason: '封装图及焊盘标注保留在原始页面图像中；正文仅对表格维度进行核验。'
    });
  }
  if (tokens.models.length) {
    tokenExemptions.push({
      categories: ['models'],
      reason: '页眉页脚重复型号在整份文档维度统一核验。'
    });
  }
  return {
    page: pageNo,
    page_kind: pageKind,
    text_sha256: hashStringHex(normalizeText(text)),
    image_sha256: extra.imageSha256 || '',
    critical_tokens: criticalTokens,
    token_exemptions: tokenExemptions,
    ...tokens,
    ocr: { used: false, confidence: 1.0, uncertain_regions: [] }
  };
}

export function buildDocumentManifest({ sourceFilename, sourceSha256, pages }) {
  const globalTokens = {
    models: [],
    pins: [],
    numbers: [],
    units: [],
    symbols: [],
    test_conditions: []
  };
  const manifestPages = pages.map(p => {
    const mp = buildPageManifest(p.page, p.text || '', { imageSha256: p.imageSha256 || '' });
    for (const key of Object.keys(globalTokens)) {
      globalTokens[key].push(...(mp[key] || []));
    }
    return mp;
  });
  for (const key of Object.keys(globalTokens)) {
    globalTokens[key] = uniqueInOrder(globalTokens[key]);
  }
  return {
    schema_version: '1.0',
    source_filename: sourceFilename || '',
    source_sha256: sourceSha256 || '',
    page_count: manifestPages.length,
    pages: manifestPages,
    global: globalTokens,
    global_critical_tokens: { models: globalTokens.models }
  };
}

export function glossaryPromptText() {
  return TECHNICAL_TERMS.map(([en, zh]) => `- ${en} → ${zh}`).join('\n');
}

export function buildStructuredSystemPrompt() {
  return [
    'You are an expert semiconductor technical translator converting ONE English PDF page into a page-aligned Simplified Chinese HTML fragment for hardware engineers.',
    'Return ONLY valid JSON with exactly two keys: "title" (concise Chinese page title) and "html" (HTML fragment string).',
    'Follow the datasheet-cn-reader contract strictly:',
    '1. Translate English natural language, headings, paragraphs, notes, warnings, captions, and descriptive table cells into concise engineering Simplified Chinese.',
    '2. Preserve EXACTLY: product models, ordering codes, pin names, channel names, parameter symbols and subscripts (keep English symbol beside Chinese term), formulas, logical expressions, all numeric values, signs, ranges, decimal precision, units, test conditions (including value bound to each condition symbol), MIN/TYP/MAX column order and cell assignment, and page/figure/table/note ordering.',
    '3. Do NOT invent or guess missing values. Write "待人工确认" at any uncertain location.',
    '4. Use real HTML tables (<table><thead><tbody><tr><th><td>) with one logical source row per HTML row. Preserve repeated headers carrying MIN/TYP/MAX meaning. Wrap active-low pin names in <span class="over">NAME</span> when appropriate.',
    '5. You may use semantic classes: "note", "condition", "warning", "small", "split", "term-grid", "compact", "spec", "over".',
    '6. Output ONLY an HTML fragment inside "html" — no <html>, <head>, <body>, <script>, <style>, <iframe>, or inline event handlers.',
    'Preferred technical terminology:',
    glossaryPromptText()
  ].join('\n');
}

export function buildStructuredUserPrompt({ docTitle, pageNo, totalPages, pageKind, sourceText, hasImage }) {
  const parts = [
    `Document: ${docTitle || 'Technical Document'}`,
    `Page: ${pageNo}${totalPages ? ` / ${totalPages}` : ''}`,
    `Page classification: ${pageKind || 'general'}`,
    '',
    'Extracted source text:',
    String(sourceText || '').trim()
  ];
  if (hasImage) {
    parts.push('', 'Also use the attached rendered source page image to recover table layout, column alignment, MIN/TYP/MAX order, symbols, and unclear text.');
  }
  return parts.join('\n');
}

export function chunkTextForMt(text, maxChars = 1800) {
  const normalized = String(text || '').replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];
  if (normalized.length <= maxChars) return [normalized];

  const blocks = normalized.split(/\n{2,}/);
  const chunks = [];
  let current = '';

  const pushCurrent = () => {
    if (current.trim()) chunks.push(current.trim());
    current = '';
  };

  for (const block of blocks) {
    if (block.length > maxChars) {
      pushCurrent();
      const lines = block.split('\n');
      for (const line of lines) {
        if ((current ? current.length + 1 : 0) + line.length > maxChars) {
          pushCurrent();
        }
        if (line.length > maxChars) {
          for (let i = 0; i < line.length; i += maxChars) {
            chunks.push(line.slice(i, i + maxChars));
          }
        } else {
          current += (current ? '\n' : '') + line;
        }
      }
      pushCurrent();
      continue;
    }
    const candidateLen = (current ? current.length + 2 : 0) + block.length;
    if (candidateLen > maxChars) {
      pushCurrent();
      current = block;
    } else {
      current += (current ? '\n\n' : '') + block;
    }
  }
  pushCurrent();
  return chunks;
}

export function buildMtUserPrompt(chunkText) {
  return [
    '将以下英文电子工程技术文档翻译为简体中文。',
    '只输出译文，不要额外解释或添加前言。',
    '严格保留原样：所有产品型号、订购代码、引脚名、参数符号、公式、数值、正负号、小数精度、单位、测试条件以及 MIN/TYP/MAX 顺序和换行结构。',
    '',
    String(chunkText || '').trim()
  ].join('\n');
}

function splitRowColumns(line) {
  const trimmed = line.trim();
  if (!trimmed) return null;
  if (trimmed.includes('\t')) {
    const cols = trimmed.split('\t').map(s => s.trim());
    if (cols.length >= 2) return cols;
  }
  if (trimmed.includes('|')) {
    const raw = trimmed.replace(/^\|/, '').replace(/\|$/, '');
    const cols = raw.split('|').map(s => s.trim());
    if (cols.length >= 2 && !cols.every(c => /^:?-{2,}:?$/.test(c))) return cols;
    if (cols.every(c => /^:?-{2,}:?$/.test(c))) return [];
  }
  if (/\s{2,}/.test(trimmed)) {
    const cols = trimmed.split(/\s{2,}/).map(s => s.trim()).filter(Boolean);
    if (cols.length >= 3) return cols;
  }
  return null;
}

export function plainTextToStructuredHtml(text, pageNo = 1) {
  const rawLines = String(text || '').replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let i = 0;

  while (i < rawLines.length) {
    const line = rawLines[i].trim();
    if (!line) { i++; continue; }

    // Markdown / aligned table block
    const firstCols = splitRowColumns(rawLines[i]);
    if (firstCols !== null) {
      const tableRows = [];
      while (i < rawLines.length) {
        const cur = rawLines[i];
        if (!cur.trim()) break;
        const cols = splitRowColumns(cur);
        if (cols === null) break;
        if (cols.length > 0) tableRows.push(cols);
        i++;
      }
      if (tableRows.length >= 2) {
        const colCount = Math.max(...tableRows.map(r => r.length));
        const normRow = r => [...r, ...Array(Math.max(0, colCount - r.length)).fill('')];
        const header = normRow(tableRows[0]);
        const body = tableRows.slice(1).map(normRow);
        const thead = `<thead><tr>${header.map(c => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead>`;
        const tbody = `<tbody>${body.map(r => `<tr>${r.map(c => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody>`;
        blocks.push(`<div class="table-scroll"><table>${thead}${tbody}</table></div>`);
        continue;
      } else if (tableRows.length === 1) {
        blocks.push(`<p>${escapeHtml(tableRows[0].join('  '))}</p>`);
        continue;
      }
    }

    // Bullet list
    if (/^(?:[-*•·])\s+/.test(line)) {
      const items = [];
      while (i < rawLines.length && /^(?:[-*•·])\s+/.test(rawLines[i].trim())) {
        items.push(rawLines[i].trim().replace(/^(?:[-*•·])\s+/, ''));
        i++;
      }
      blocks.push(`<ul>${items.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`);
      continue;
    }

    // Warning / Note callout
    if (/^(?:警告|小心|CAUTION|WARNING)\s*[:：]/i.test(line)) {
      blocks.push(`<div class="warning">${escapeHtml(line)}</div>`);
      i++;
      continue;
    }
    if (/^(?:注|注意|说明|提示|NOTE)\s*[:：]/i.test(line)) {
      blocks.push(`<div class="note">${escapeHtml(line)}</div>`);
      i++;
      continue;
    }

    // Section heading (markdown #, numbered section, or short standalone title)
    const mdHeading = line.match(/^#{1,4}\s+(.+)$/);
    if (mdHeading) {
      blocks.push(`<h3>${escapeHtml(mdHeading[1].trim())}</h3>`);
      i++;
      continue;
    }
    if (/^\d+(?:\.\d+){0,2}\s+\S/.test(line) && line.length <= 60) {
      blocks.push(`<h3>${escapeHtml(line)}</h3>`);
      i++;
      continue;
    }

    // Regular paragraph — join consecutive short prose lines unless clearly distinct
    const para = [line];
    i++;
    while (i < rawLines.length) {
      const next = rawLines[i].trim();
      if (!next) break;
      if (splitRowColumns(rawLines[i]) !== null) break;
      if (/^(?:[-*•·])\s+/.test(next)) break;
      if (/^(?:#{1,4}\s+|(?:警告|小心|CAUTION|WARNING|注|注意|说明|提示|NOTE)\s*[:：])/i.test(next)) break;
      if (/^\d+(?:\.\d+){0,2}\s+\S/.test(next) && next.length <= 60) break;
      para.push(next);
      i++;
    }
    blocks.push(`<p>${escapeHtml(para.join(' '))}</p>`);
  }

  const firstTitleLine = rawLines.map(l => l.trim().replace(/^#{1,4}\s+/, '')).find(l => l && l.length <= 60);
  const title = firstTitleLine || `第 ${pageNo} 页`;
  const html = blocks.join('\n') || `<div class="warning">待人工确认：本页译文为空。</div>`;
  return { title, html };
}

function decodeBasicEntities(value) {
  return String(value || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&');
}

function stripTagsToText(html) {
  return decodeBasicEntities(String(html || '').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractHtmlTables(fragment) {
  if (typeof DOMParser !== 'undefined') {
    const parsed = new DOMParser().parseFromString(String(fragment || ''), 'text/html');
    return [...parsed.querySelectorAll('table')].map(table =>
      [...table.querySelectorAll('tr')].map(tr =>
        [...tr.querySelectorAll('th,td')].map(cell => (cell.textContent || '').replace(/\s+/g, ' ').trim())
      )
    );
  }
  const tables = [];
  const tableRe = /<table\b[^>]*>([\s\S]*?)<\/table>/gi;
  let tm;
  while ((tm = tableRe.exec(String(fragment || '')))) {
    const rows = [];
    const trRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
    let rm;
    while ((rm = trRe.exec(tm[1]))) {
      const cells = [];
      const cellRe = /<(?:th|td)\b[^>]*>([\s\S]*?)<\/(?:th|td)>/gi;
      let cm;
      while ((cm = cellRe.exec(rm[1]))) cells.push(stripTagsToText(cm[1]));
      rows.push(cells);
    }
    tables.push(rows);
  }
  return tables;
}

export function extractHtmlText(fragment) {
  if (typeof DOMParser !== 'undefined') {
    const parsed = new DOMParser().parseFromString(String(fragment || ''), 'text/html');
    return (parsed.body.textContent || '').replace(/\s+/g, ' ').trim();
  }
  return stripTagsToText(fragment);
}

export function validatePageHtml({ pageNo, manifestPage, html, strictEnglish = false }) {
  const issues = [];
  const add = (severity, code, message, extra = {}) => {
    issues.push({ severity, code, page: pageNo, message, ...extra });
  };

  const text = extractHtmlText(html);
  if (!text) {
    add('critical', 'translation_empty', '译文内容为空');
  }
  if (text.includes('待人工确认') || text.includes('\ufffd')) {
    add('critical', 'uncertain_content', '译文包含「待人工确认」或乱码替换符');
  }

  const tables = extractHtmlTables(html);
  tables.forEach((rows, idx) => {
    rows.forEach((row, rowIdx) => {
      const flat = row.map(c => c.toUpperCase()).join(' | ');
      if (flat.includes('MIN') && flat.includes('TYP') && flat.includes('MAX')) {
        const positions = [flat.indexOf('MIN'), flat.indexOf('TYP'), flat.indexOf('MAX')];
        if (!(positions[0] <= positions[1] && positions[1] <= positions[2])) {
          add('critical', 'min_typ_max_order', `表格 ${idx + 1} MIN/TYP/MAX 列顺序异常`, { row: rowIdx });
        }
      }
    });
  });

  if (manifestPage) {
    const compact = compactTokenText(text);
    const categories = ['models', 'pins', 'numbers', 'units', 'symbols'];
    for (const category of categories) {
      const scoped = (manifestPage.critical_tokens && manifestPage.critical_tokens[category]) || [];
      const missing = scoped.filter(token => !compact.includes(compactTokenText(token)));
      if (missing.length) {
        const severity = (category === 'models' || category === 'numbers' || category === 'units') ? 'critical' : 'warning';
        add(severity, `missing_${category}`, `缺少受保护的 ${category}：${missing.slice(0, 12).join(', ')}`, { tokens: missing });
      }
    }
    for (const exemption of manifestPage.token_exemptions || []) {
      add('info', 'token_scope_exemption', exemption.reason, { categories: exemption.categories || [] });
    }
  }

  const englishRuns = [];
  const runRe = /(?:\b[A-Za-z][A-Za-z'-]*\b[\s,:;/()-]*){5,}/g;
  let m;
  while ((m = runRe.exec(text))) {
    const run = m[0].trim();
    const cleaned = run.replace(ENGLISH_ALLOW_RE, '');
    if ((cleaned.match(/\b[A-Za-z]{2,}\b/g) || []).length >= 5) {
      englishRuns.push(run);
    }
  }
  if (englishRuns.length) {
    add(
      strictEnglish ? 'critical' : 'warning',
      'untreated_english',
      `存在可能未翻译的英文片段（${englishRuns.length} 处）`,
      { examples: englishRuns.slice(0, 3) }
    );
  }

  const criticalCount = issues.filter(i => i.severity === 'critical').length;
  const warningCount = issues.filter(i => i.severity === 'warning').length;
  return {
    page: pageNo,
    status: criticalCount ? 'failed' : (warningCount ? 'warning' : 'passed'),
    table_count: tables.length,
    critical_count: criticalCount,
    warning_count: warningCount,
    issues
  };
}

export function validateDocument({ manifest, pages, strictEnglish = false }) {
  const issues = [];
  const expectedPages = Number(manifest && manifest.page_count) || 0;
  const sorted = [...(pages || [])].sort((a, b) => Number(a.page) - Number(b.page));
  const pageReports = [];

  if (expectedPages && sorted.length !== expectedPages) {
    issues.push({
      severity: 'critical',
      code: 'page_count',
      message: `HTML 页数 ${sorted.length} ≠ PDF 页数 ${expectedPages}`
    });
  }
  const pageNos = sorted.map(p => Number(p.page));
  if (expectedPages && JSON.stringify(pageNos) !== JSON.stringify(Array.from({ length: expectedPages }, (_, i) => i + 1))) {
    issues.push({
      severity: 'critical',
      code: 'page_order',
      message: `页面编号/顺序异常：${pageNos.join(', ')}`
    });
  }

  let docText = '';
  for (const page of sorted) {
    const pageNo = Number(page.page);
    const mp = manifest && Array.isArray(manifest.pages) ? manifest.pages.find(x => x.page === pageNo) : null;
    const report = validatePageHtml({ pageNo, manifestPage: mp, html: page.html || '', strictEnglish });
    pageReports.push(report);
    issues.push(...report.issues);
    docText += ' ' + extractHtmlText(page.html || '');
  }

  const docCompact = compactTokenText(docText);
  const globalCritical = (manifest && manifest.global_critical_tokens) || {};
  for (const [category, tokens] of Object.entries(globalCritical)) {
    const missing = (tokens || []).filter(token => !docCompact.includes(compactTokenText(token)));
    if (missing.length) {
      issues.push({
        severity: 'critical',
        code: `missing_global_${category}`,
        message: `整份文档缺少受保护的 ${category}：${missing.slice(0, 12).join(', ')}`,
        tokens: missing
      });
    }
  }

  const critical = issues.filter(i => i.severity === 'critical');
  const warnings = issues.filter(i => i.severity === 'warning');
  const infos = issues.filter(i => i.severity === 'info');
  return {
    schema_version: '1.0',
    status: critical.length ? 'failed' : 'passed',
    source_sha256: (manifest && manifest.source_sha256) || '',
    pdf_pages: expectedPages,
    html_pages: sorted.length,
    critical_error_count: critical.length,
    warning_count: warnings.length,
    info_count: infos.length,
    pages: pageReports,
    issues
  };
}

export function sanitizeHtmlFragment(html) {
  if (typeof DOMParser === 'undefined') return String(html || '');
  const parsed = new DOMParser().parseFromString(String(html || ''), 'text/html');
  parsed.querySelectorAll('script,style,iframe,object,embed,link,meta,form,input,button,textarea,select').forEach(el => el.remove());
  const allowedTags = new Set([
    'h1', 'h2', 'h3', 'h4', 'h5', 'header', 'figure', 'figcaption', 'p', 'ul', 'ol', 'li',
    'strong', 'em', 'b', 'i', 'span', 'div', 'br', 'hr', 'sub', 'sup', 'code', 'pre', 'blockquote',
    'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption', 'colgroup', 'col',
    'a', 'img', 'details', 'summary'
  ]);
  const allowedAttrs = new Set(['class', 'colspan', 'rowspan', 'scope', 'align', 'valign', 'href', 'src', 'alt', 'title', 'data-table-index']);
  [...parsed.body.querySelectorAll('*')].forEach(el => {
    const tag = el.tagName.toLowerCase();
    if (!allowedTags.has(tag)) {
      el.replaceWith(...el.childNodes);
      return;
    }
    [...el.attributes].forEach(attr => {
      const name = attr.name.toLowerCase();
      if (!allowedAttrs.has(name)) el.removeAttribute(attr.name);
    });
    if (el.hasAttribute('class')) {
      const kept = (el.getAttribute('class') || '')
        .split(/\s+/)
        .filter(cls => ALLOWED_HTML_CLASSES.has(cls));
      if (kept.length) el.setAttribute('class', kept.join(' '));
      else el.removeAttribute('class');
    }
    if (el.hasAttribute('href') && !/^https?:\/\//i.test(el.getAttribute('href') || '')) el.removeAttribute('href');
    if (el.hasAttribute('src') && !/^data:image\/(png|jpeg|webp);base64,/i.test(el.getAttribute('src') || '')) el.removeAttribute('src');
  });
  let tableIdx = 0;
  parsed.querySelectorAll('table').forEach(table => {
    tableIdx++;
    table.setAttribute('data-table-index', String(tableIdx));
    if (!table.parentElement || !table.parentElement.classList.contains('table-scroll')) {
      const wrapper = parsed.createElement('div');
      wrapper.className = 'table-scroll';
      table.parentNode.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    }
  });
  return parsed.body.innerHTML;
}

export function buildStandaloneReaderHtml({ template, title, sourceFilename, sourceSha256, pages }) {
  const tpl = template || STANDALONE_READER_TEMPLATE;
  const sorted = [...(pages || [])].sort((a, b) => Number(a.page) - Number(b.page));
  const nav = sorted.map(p => `<a href="#p${p.page}">${p.page}</a>`).join('');
  const cards = sorted.map(p => {
    const imgHtml = p.imageDataUrl
      ? `<img class="source-page" data-source-image="${p.page}" data-image-sha256="${escapeHtml(p.imageSha256 || '')}" src="${p.imageDataUrl}" alt="${escapeHtml(sourceFilename || title)} 原始手册第 ${p.page} 页">`
      : `<div class="note">原图未嵌入（请对照源 PDF 第 ${p.page} 页）</div>`;
    return [
      `<section class="page-card" data-source-page="${p.page}" id="p${p.page}">`,
      `<header class="page-title"><span>第 ${p.page} 页</span><h2>${escapeHtml(p.title || `第 ${p.page} 页`)}</h2></header>`,
      `<div class="page-grid"><figure class="source-wrap">${imgHtml}<figcaption>原始手册第 ${p.page} 页</figcaption></figure>`,
      `<article class="translation" data-translation-page="${p.page}">${p.html || ''}</article>`,
      `</div></section>`
    ].join('');
  }).join('');

  return tpl
    .replaceAll('{{TITLE}}', escapeHtml(title || '中文网页阅读版'))
    .replaceAll('{{SOURCE_FILENAME}}', escapeHtml(sourceFilename || 'document.pdf'))
    .replaceAll('{{SOURCE_SHA256}}', escapeHtml(sourceSha256 || ''))
    .replaceAll('{{PAGE_COUNT}}', String(sorted.length))
    .replaceAll('{{NAV}}', nav)
    .replaceAll('{{PAGES}}', cards);
}

export function parseStandaloneReaderHtml(htmlString) {
  if (typeof DOMParser !== 'undefined') {
    const parsed = new DOMParser().parseFromString(String(htmlString || ''), 'text/html');
    const title = (parsed.querySelector('header.top h1')?.textContent || parsed.title || '导入的中文阅读版').trim();
    const sourceSha256 = (parsed.querySelector('meta[name="source-sha256"]')?.getAttribute('content') || '').trim();
    const cards = [...parsed.querySelectorAll('section.page-card')];
    const pages = cards.map((card, idx) => {
      const page = Number(card.getAttribute('data-source-page')) || idx + 1;
      const pageTitle = (card.querySelector('.page-title h2')?.textContent || `第 ${page} 页`).trim();
      const article = card.querySelector('article.translation') || card.querySelector('.translation');
      const img = card.querySelector('img.source-page');
      const rawSrc = img?.getAttribute('src') || '';
      const safeSrc = /^data:image\/(png|jpeg|webp);base64,/i.test(rawSrc) ? rawSrc : '';
      return {
        page,
        title: pageTitle,
        html: article ? sanitizeHtmlFragment(article.innerHTML) : '',
        imageDataUrl: safeSrc,
        imageSha256: img?.getAttribute('data-image-sha256') || ''
      };
    });
    return { title, sourceSha256, pageCount: pages.length, pages };
  }

  // Pure-JS fallback parser for Node.js verification scripts.
  const src = String(htmlString || '');
  const titleMatch = src.match(/<title>([\s\S]*?)<\/title>/i);
  const shaMatch = src.match(/<meta\s+name="source-sha256"\s+content="([^"]*)"/i);
  const cards = [];
  const cardRe = /<section\b[^>]*class="[^"]*\bpage-card\b[^"]*"[^>]*data-source-page="(\d+)"[^>]*>([\s\S]*?)<\/section>/gi;
  let cm;
  while ((cm = cardRe.exec(src))) {
    const page = Number(cm[1]);
    const body = cm[2];
    const h2 = body.match(/<header\b[^>]*class="[^"]*\bpage-title\b[^"]*"[^>]*>[\s\S]*?<h2>([\s\S]*?)<\/h2>/i);
    const art = body.match(/<article\b[^>]*class="[^"]*\btranslation\b[^"]*"[^>]*>([\s\S]*?)<\/article>/i);
    const img = body.match(/<img\b[^>]*class="[^"]*\bsource-page\b[^"]*"[^>]*src="([^"]*)"[^>]*>/i);
    cards.push({
      page,
      title: h2 ? decodeBasicEntities(h2[1]).trim() : `第 ${page} 页`,
      html: art ? art[1] : '',
      imageDataUrl: img && /^data:image\/(png|jpeg|webp);base64,/i.test(img[1]) ? img[1] : '',
      imageSha256: ''
    });
  }
  return {
    title: titleMatch ? decodeBasicEntities(titleMatch[1]).trim() : '导入的中文阅读版',
    sourceSha256: shaMatch ? shaMatch[1] : '',
    pageCount: cards.length,
    pages: cards
  };
}
