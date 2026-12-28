import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import {
  TECHNICAL_TERMS,
  isDedicatedMtModel,
  resolveTranslationMode,
  chunkTextForMt,
  buildMtUserPrompt,
  plainTextToStructuredHtml,
  classifyPage,
  extractTokens,
  buildDocumentManifest,
  validatePageHtml,
  validateDocument,
  buildStandaloneReaderHtml,
  parseStandaloneReaderHtml,
  sha256Hex
} from '../assets/datasheet-cn-core.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

assert.equal(TECHNICAL_TERMS.length, 16, 'Expected 16 solidified technical terms');

// Hunyuan / MT detection
assert.equal(isDedicatedMtModel('hunyuan-translation'), true);
assert.equal(isDedicatedMtModel('hunyuan-translation-lite'), true);
assert.equal(isDedicatedMtModel('HY-MT1.5-7B'), true);
assert.equal(isDedicatedMtModel('hy-mt2-pro'), true);
assert.equal(isDedicatedMtModel('hunyuan-turbos-latest'), false);
assert.equal(isDedicatedMtModel('gpt-4o-mini'), false);
assert.equal(resolveTranslationMode('hunyuan-translation', 'auto'), 'mt-text');
assert.equal(resolveTranslationMode('hunyuan-translation', 'html'), 'html');
assert.equal(resolveTranslationMode('gpt-4o-mini', 'auto'), 'html');
assert.equal(resolveTranslationMode('gpt-4o-mini', 'mt-text'), 'mt-text');

// Chunking & MT prompt
const chunks = chunkTextForMt('Para 1 '.repeat(150) + '\n\n' + 'Para 2 '.repeat(150), 1000);
assert.ok(chunks.length >= 2, 'Long text should split into multiple MT chunks');
assert.ok(chunks.every(c => c.length <= 1000), 'Chunks should respect maxChars');
const mtPrompt = buildMtUserPrompt('On-resistance is 5 Ω typ.');
assert.match(mtPrompt, /MIN\/TYP\/MAX/);

// Plain-text MT output -> structured HTML with table, heading, list, note
const reconstructed = plainTextToStructuredHtml([
  '1 电气特性',
  '注意：所有参数在 TA = 25 °C 下测得。',
  '- 低导通电阻',
  '- 宽电源范围',
  '参数 | 符号 | MIN | TYP | MAX | 单位',
  '--- | --- | --- | --- | --- | ---',
  '导通电阻 | RON | - | 5.2 | 8.0 | Ω',
  '漏电流 | ICC | - | 1.0 | 2.5 | μA'
].join('\n'), 2);
assert.equal(reconstructed.title, '1 电气特性');
assert.match(reconstructed.html, /<h3>1 电气特性<\/h3>/);
assert.match(reconstructed.html, /<div class="note">/);
assert.match(reconstructed.html, /<ul><li>低导通电阻<\/li>/);
assert.match(reconstructed.html, /<table><thead><tr><th>参数<\/th>/);
assert.match(reconstructed.html, /<td>5\.2<\/td>/);

// Token extraction & page classification
assert.equal(classifyPage('ELECTRICAL CHARACTERISTICS\nTA = 25 °C'), 'electrical_characteristics');
assert.equal(classifyPage('TYPICAL CHARACTERISTICS\nFig 1'), 'typical_characteristics');
assert.equal(classifyPage('PACKAGE OUTLINE DIMENSIONS'), 'package_outline');

const sampleSource = 'ELECTRICAL CHARACTERISTICS\nRS2057 has RON = 5.2 Ω typ, VCC = 3.3 V, MIN TYP MAX.';
const tokens = extractTokens(sampleSource);
assert.ok(tokens.models.includes('RS2057'));
assert.ok(tokens.numbers.includes('5.2'));
assert.ok(tokens.numbers.includes('3.3'));
assert.ok(tokens.units.includes('Ω'));
assert.ok(tokens.units.includes('V'));

const sha = await sha256Hex('test-pdf-bytes');
assert.equal(sha.length, 64);

const manifest = buildDocumentManifest({
  sourceFilename: 'RS2057.pdf',
  sourceSha256: sha,
  pages: [
    { page: 1, text: sampleSource, imageSha256: 'img1' },
    { page: 2, text: 'TYPICAL CHARACTERISTICS\n10 20 30 MHz', imageSha256: 'img2' }
  ]
});
assert.equal(manifest.page_count, 2);
assert.deepEqual(manifest.global_critical_tokens.models, ['RS2057']);
assert.deepEqual(manifest.pages[1].critical_tokens.numbers, [], 'Plot page numbers should be exempted');

// Fail-closed QA checks
const passingHtml = '<h3>电气特性</h3><p>RS2057 导通电阻 RON = 5.2 Ω 典型值，VCC = 3.3 V。</p><table><thead><tr><th>MIN</th><th>TYP</th><th>MAX</th></tr></thead><tbody><tr><td>-</td><td>5.2</td><td>8.0</td></tr></tbody></table>';
const passReport = validatePageHtml({ pageNo: 1, manifestPage: manifest.pages[0], html: passingHtml });
assert.equal(passReport.status, 'passed', JSON.stringify(passReport.issues));

const badOrderHtml = '<p>RS2057 5.2 Ω 3.3 V</p><table><tr><th>MAX</th><th>TYP</th><th>MIN</th></tr></table>';
const badOrderReport = validatePageHtml({ pageNo: 1, manifestPage: manifest.pages[0], html: badOrderHtml });
assert.equal(badOrderReport.status, 'failed');
assert.ok(badOrderReport.issues.some(i => i.code === 'min_typ_max_order'));

const pendingReport = validatePageHtml({ pageNo: 1, manifestPage: manifest.pages[0], html: '<p>待人工确认 RS2057 5.2 Ω 3.3 V</p>' });
assert.equal(pendingReport.status, 'failed');
assert.ok(pendingReport.issues.some(i => i.code === 'uncertain_content'));

const missingNumReport = validatePageHtml({ pageNo: 1, manifestPage: manifest.pages[0], html: '<p>RS2057 3.3 V</p>' });
assert.equal(missingNumReport.status, 'failed');
assert.ok(missingNumReport.issues.some(i => i.code === 'missing_numbers' && i.tokens.includes('5.2')));

const docReport = validateDocument({
  manifest,
  pages: [
    { page: 1, html: passingHtml },
    { page: 2, html: '<p>典型特性曲线见左侧原图。</p>' }
  ]
});
assert.equal(docReport.status, 'passed', JSON.stringify(docReport.issues));

// Standalone HTML round-trip with the solidified datasheet-cn-reader template
const template = fs.readFileSync(path.join(ROOT, 'assets', 'datasheet-cn-reader-template.html'), 'utf8');
const standalone = buildStandaloneReaderHtml({
  template,
  title: 'RS2057 中文网页阅读版',
  sourceFilename: 'RS2057.pdf',
  sourceSha256: sha,
  pages: [
    { page: 1, title: '电气特性', html: passingHtml, imageDataUrl: 'data:image/png;base64,iVBORw0KGgo=', imageSha256: 'img1' },
    { page: 2, title: '典型特性', html: '<p>典型特性曲线</p>', imageDataUrl: 'data:image/png;base64,iVBORw0KGgo=', imageSha256: 'img2' }
  ]
});
assert.match(standalone, new RegExp(`<meta name="source-sha256" content="${sha}">`));
assert.match(standalone, /<meta name="source-pages" content="2">/);
const parsed = parseStandaloneReaderHtml(standalone);
assert.equal(parsed.sourceSha256, sha);
assert.equal(parsed.pageCount, 2);
assert.equal(parsed.pages[0].title, '电气特性');
assert.equal(parsed.pages[1].title, '典型特性');
assert.match(parsed.pages[0].html, /RS2057/);

console.log('OK datasheet-cn-core: all assertions passed');
