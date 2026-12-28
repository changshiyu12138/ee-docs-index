// 把 data/*.json + curated.json 合并成自包含的 index.html
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BILINGUAL_DOCS } from './worker/src/bilingual-config.js';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(DIR, 'data');

const COLORS = {
  TI: '#b3121b',
  Nexperia: '#0b6b62',
  ADI: '#0067b9',
  ST: '#001e91',
  NXP: '#6d28d9',
  Renesas: '#2a2c9d',
  Microchip: '#a16207',
  Infineon: '#5b2c83',
  onsemi: '#e36c0a',
  Wolfspeed: '#582c83',
  ROHM: '#d7092f',
  MPS: '#0b5cab',
  'Cirrus Logic': '#006b54',
  'Silicon Labs': '#0076a8',
  'TE Connectivity': '#0072ce',
  Molex: '#e31b23',
  'AMD Xilinx': '#c8102e',
  'Intel Altera': '#0068b5',
  TDK: '#c7000b',
  Murata: '#c8102e',
  Vishay: '#005eb8'
};
const ORDER = ['TI', 'Nexperia', 'ADI', 'ST', 'NXP', 'Renesas', 'Microchip', 'Infineon', 'onsemi', 'Wolfspeed', 'ROHM', 'MPS', 'Cirrus Logic', 'Silicon Labs', 'TE Connectivity', 'Molex', 'AMD Xilinx', 'Intel Altera', 'TDK', 'Murata', 'Vishay'];
const VENDOR_META = {
  TI: { short: 'TI', logo: 'assets/vendors/ti.jpg' },
  Nexperia: { short: 'N', logo: 'assets/vendors/nexperia.png', logoSize: 40 },
  ADI: { short: 'ADI', logo: 'assets/vendors/adi.jpg', logoTheme: '#0067b9', logoSize: 38 },
  ST: { short: 'ST', logo: 'assets/vendors/st.webp', logoTheme: '#001e91', logoSize: 32 },
  NXP: { short: 'NXP', logo: 'assets/vendors/nxp.svg' },
  Renesas: { short: 'R', logo: 'assets/vendors/renesas.png', logoCover: true },
  Microchip: { short: 'MCP', logo: 'assets/vendors/microchip.png' },
  Infineon: { short: 'IFX', logo: 'assets/vendors/infineon.svg' },
  onsemi: { short: 'on', logo: 'assets/vendors/onsemi.png' },
  Wolfspeed: { short: 'W', logo: 'assets/vendors/wolfspeed.png', logoTheme: '#582c83', logoSize: 38 },
  ROHM: { short: 'ROHM', logo: 'assets/vendors/rohm.svg', logoTheme: '#d7092f', logoSize: 38 },
  MPS: { short: 'MPS', logo: '' },
  'Cirrus Logic': { short: 'CL', logo: 'assets/vendors/cirrus-mark.png', logoTheme: '#0b1f33', logoSize: 38 },
  'Silicon Labs': { short: 'SiLabs', logo: 'assets/vendors/silabs.svg' },
  'TE Connectivity': { short: 'TE', logo: 'assets/vendors/te-connectivity.png', logoSize: 38 },
  Molex: { short: 'M', logo: '' },
  'AMD Xilinx': { short: 'Xilinx', logo: 'assets/vendors/xilinx.svg' },
  'Intel Altera': { short: 'Altera', logo: 'assets/vendors/altera.svg' },
  TDK: { short: 'TDK', logo: 'assets/vendors/tdk.svg', logoSize: 38 },
  Murata: { short: 'Murata', logo: 'assets/vendors/murata.svg', logoSize: 38 },
  Vishay: { short: 'Vishay', logo: 'assets/vendors/vishay.png' }
};

// URL 去重时保留 #page= 等文档内定位片段；同一 PDF 的不同章节仍是不同文档。
function docKey(url) {
  try {
    const u = new URL(url);
    u.protocol = u.protocol.toLowerCase();
    u.hostname = u.hostname.toLowerCase();
    if (u.protocol === 'http:') u.protocol = 'https:';
    return u.href;
  } catch {
    return url.trim().replace(/^http:/i, 'https:');
  }
}

function pdfSource(doc) {
  if (doc.gated && !doc.previewUrl) return '';
  const candidate = [doc.url, doc.previewUrl].find(url => {
    try { return new URL(url).pathname.toLowerCase().endsWith('.pdf'); }
    catch (e) { return false; }
  });
  return candidate ? candidate.replace(/^http:/i, 'https:') : '';
}

// --- 读取厂商数据 ---
const files = fs.existsSync(DATA_DIR)
  ? fs.readdirSync(DATA_DIR).filter(f =>
      f.endsWith('.json') &&
      !f.startsWith('.') &&
      f !== 'all.json' &&
      f !== 'curated.json' &&
      !f.startsWith('digest') &&
      !f.includes('checklist') &&
      !f.endsWith('-index-manifest.json') &&
      f !== 'slyt778-map.json'
    )
  : [];

const vendors = [];
const docs = [];
const seen = new Set();
const ignoredIds = new Set();
let translationCount = 0;
const vIndex = new Map(); // vendor -> vendors[] 中的引用

for (const f of files) {
  const raw = JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), 'utf8'));
  if (!raw.docs || !raw.docs.length) { console.warn(`! ${f} 没有 docs`); continue; }
  if (!ORDER.includes(raw.vendor)) {
    for (const d of raw.docs) if (d.id) ignoredIds.add(d.id);
    console.warn(`- 跳过未启用厂商 ${raw.vendor} (${f})`);
    continue;
  }
  if (!vIndex.has(raw.vendor)) {
    const v = {
      vendor: raw.vendor,
      vendorFull: raw.vendorFull || raw.vendor,
      site: raw.site || '',
      intro: raw.intro || '',
      color: COLORS[raw.vendor] || '#16181d',
      short: VENDOR_META[raw.vendor]?.short || raw.vendor.slice(0, 3).toUpperCase(),
      logo: VENDOR_META[raw.vendor]?.logo || '',
      logoCover: !!VENDOR_META[raw.vendor]?.logoCover,
      logoTheme: VENDOR_META[raw.vendor]?.logoTheme || '',
      logoSize: VENDOR_META[raw.vendor]?.logoSize || 0
    };
    vendors.push(v);
    vIndex.set(raw.vendor, v);
  } else if (!vIndex.get(raw.vendor).intro && raw.intro) {
    vIndex.get(raw.vendor).intro = raw.intro;
  }
  let kept = 0, dropped = 0;
  for (const d of raw.docs) {
    if (!d.url || !d.title) { dropped++; continue; }
    const key = docKey(d.url);
    if (seen.has(key)) { dropped++; continue; }
    seen.add(key);
    const translationNames = d.id ? [`${d.id}.pdf`, `${d.id}_中文翻译.pdf`] : [];
    const translationName = translationNames.find(name =>
      fs.existsSync(path.join(DIR, 'assets', 'translations', name))
    );
    const translationUrl = translationName ? `assets/translations/${translationName}` : '';
    const translatedHtmlNames = d.id ? [`${d.id}.html`, `${d.id}_中文网页阅读版.html`, `${d.id}_reader.html`] : [];
    const translatedHtmlName = translatedHtmlNames.find(name =>
      fs.existsSync(path.join(DIR, 'assets', 'translations', name))
    );
    const translatedHtmlUrl = translatedHtmlName ? `assets/translations/${translatedHtmlName}` : '';
    if (translationUrl || translatedHtmlUrl) translationCount++;
    const bilingualPdf = d.id ? (BILINGUAL_DOCS[d.id] || pdfSource(d)) : '';
    docs.push({
      vendor: raw.vendor,
      id: d.id || '',
      title: d.title,
      titleZh: d.titleZh || '',
      type: d.type || '应用手册',
      topics: Array.isArray(d.topics) && d.topics.length ? d.topics : ['其他'],
      level: d.level || '进阶',
      why: d.why || '',
      url: d.url,
      gated: !!d.gated,
      gateNote: d.gateNote || '',
      previewUrl: d.previewUrl || '',
      translationUrl,
      translatedHtmlUrl,
      ...(bilingualPdf ? { bilingualUrl: `reader.html?id=${encodeURIComponent(d.id)}`, bundledBilingual: !!BILINGUAL_DOCS[d.id] } : {}),
      digestDepth: d.digestDepth || '',
      pick: null
    });
    kept++;
  }
  console.log(`${raw.vendor} (${f}): 收录 ${kept} 篇${dropped ? `（去重/丢弃 ${dropped}）` : ''}`);
}

// 按 ORDER 排序厂商
vendors.sort((a, b) => {
  const ia = ORDER.indexOf(a.vendor), ib = ORDER.indexOf(b.vendor);
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
});

// --- 精读内容 ---
const digest = {};
const digestFiles = fs.readdirSync(DATA_DIR).filter(f => /^digest.*\.json$/.test(f));
for (const f of digestFiles) {
  Object.assign(digest, JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), 'utf8')));
}
let withDigest = 0;
for (const d of docs) {
  if (d.id && digest[d.id]) { d.digest = digest[d.id]; withDigest++; }
}
const usedIds = new Set(docs.map(d => d.id));
const orphan = Object.keys(digest).filter(k => !usedIds.has(k) && !ignoredIds.has(k));
console.log(`精读覆盖 ${withDigest} / ${docs.length} 篇（来自 ${digestFiles.join('、')}）`);
if (orphan.length) console.warn(`! 精读里这些编号没有对应文档: ${orphan.join(', ')}`);

// --- 写出 ---
const builtAt = new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });

// 首页：不带精读正文，只标记是否有，减小体积
const indexDocs = docs.map(d => {
  const { digest: g, ...rest } = d;
  return { ...rest, hasDigest: !!g };
});
const payload = { builtAt, vendors, docs: indexDocs };

const tpl = fs.readFileSync(path.join(DIR, 'template.html'), 'utf8');
const json = JSON.stringify(payload).replace(/<\//g, '<\\/');
const html = tpl.replace('__DATA__', () => json);
fs.writeFileSync(path.join(DIR, 'index.html'), html, 'utf8');
fs.writeFileSync(path.join(DATA_DIR, 'all.json'), JSON.stringify(payload, null, 2), 'utf8');

// 阅读页：按首页默认顺序排列，上一篇/下一篇跟着走
const viewerDocs = [...docs].sort((a, b) =>
  (a.pick || 99) - (b.pick || 99) || a.vendor.localeCompare(b.vendor)
);
const viewerPayload = { builtAt, vendors, docs: viewerDocs };
const viewerTpl = fs.readFileSync(path.join(DIR, 'viewer-template.html'), 'utf8');
const viewerJson = JSON.stringify(viewerPayload).replace(/<\//g, '<\\/');
const viewerHtml = viewerTpl.replace('__DATA__', () => viewerJson);
fs.writeFileSync(path.join(DIR, 'viewer.html'), viewerHtml, 'utf8');

const readerDocs = docs.filter(d => d.id).map(({ digest, ...rest }) => rest);
const readerPayload = { builtAt, vendors, docs: readerDocs };
const readerTpl = fs.readFileSync(path.join(DIR, 'reader-template.html'), 'utf8');
const readerJson = JSON.stringify(readerPayload).replace(/<\//g, '<\\/');
const readerHtml = readerTpl.replace('__DATA__', () => readerJson);
fs.writeFileSync(path.join(DIR, 'reader.html'), readerHtml, 'utf8');

const byV = {};
docs.forEach(d => byV[d.vendor] = (byV[d.vendor] || 0) + 1);
console.log(`\n合计 ${docs.length} 篇，中文译版 ${translationCount} 篇，中英对照 ${readerDocs.length} 篇`);
console.log(`  index.html   ${(html.length / 1024).toFixed(0)} KB`);
console.log(`  viewer.html  ${(viewerHtml.length / 1024).toFixed(0)} KB`);
console.log(`  reader.html  ${(readerHtml.length / 1024).toFixed(0)} KB`);
console.log(byV);
