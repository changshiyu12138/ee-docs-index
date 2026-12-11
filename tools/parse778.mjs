// 解析 SLYT778 文本：把「标题 / 作者 / 期号」正确切开
// PDF 抽取把三列压成流式文本：标题 \n 作者 \n 期号
import fs from 'node:fs';

let t = fs.readFileSync('slyt778.txt', 'utf8');

// 1) 清理分页重复表头与页码
t = t
  .replace(/ANALOG DESIGN JOURNAL article\s+archive/gi, '\n@@HDR@@\n')
  .replace(/ADJ 3Q 2026/g, '\n@@HDR@@\n')
  .replace(/@@HDR@@\s*Title\s*Author\(s\)\s*Issue Date/gi, '\n')
  .replace(/@@HDR@@/g, '\n');

// 2) 修 PDF 抽取缺字：fi/fi 连字丢失后常见的词
const FIXES = [
  [/\bampli ers?\b/gi, m => m.replace(/ampli ers?/i, 'amplifiers')],
  [/\bfi lters?\b/gi, m => m.replace(/fi lters?/i, 'filters')],
  [/\bfi gure\b/gi, 'figure'],
  [/\bef ciency\b/gi, 'efficiency'],
  [/\bef cien\b/gi, 'efficien'],
  [/\bl ters?\b/gi, 'filters'],
  [/\bSou ane\b/gi, 'Soufiane'],
];
// 通用：`ampli` + 空格 + `ers` / `er`
t = t.replace(/\bampli\s+ers\b/gi, 'amplifiers').replace(/\bampli\s+er\b/gi, 'amplifier');
t = t.replace(/\bfi\s+lters?\b/gi, 'filters').replace(/\bfi\s+lter\b/gi, 'filter');
t = t.replace(/\bef\s+ciency\b/gi, 'efficiency').replace(/\bef\s+cient\b/gi, 'efficient');
t = t.replace(/\bcon\s+guration\b/gi, 'configuration');

// 3) 按行切分，重建 (title, author, issue) 三元组
const lines = t.split('\n').map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);

const ISSUE = /^(20\d\d)\s*Q([1-4])$/;
const entries = [];
let buf = [];

const paragraphs = [];
let cur = [];
for (const ln of lines) {
  if (ISSUE.test(ln)) {
    paragraphs.push({ before: cur.slice(), issue: ln, year: ln.slice(0, 4), quarter: ln.slice(5) });
    cur = [];
  } else {
    cur.push(ln);
  }
}
if (cur.length) paragraphs.push({ before: cur, issue: null });

// 第一段开头是表头残留，丢掉
for (let i = 0; i < paragraphs.length; i++) {
  const p = paragraphs[i];
  if (!p.issue) continue;
  let before = p.before;
  if (i === 0) before = before.slice(1); // 去掉 "ANALOG DESIGN JOURNAL article archive"
  if (!before.length) continue;
  const authors = before[before.length - 1];
  const title = before.slice(0, -1).join(' ').replace(/\s+/g, ' ').trim();
  if (!title || title.length < 8) continue;
  entries.push({ issue: p.issue, year: p.year, quarter: p.quarter, title, author: authors });
}

fs.writeFileSync('slyt778-entries.json', JSON.stringify(entries, null, 2), 'utf8');

// 尾部粘连作者名的条目，按已知作者名手工截断（来源：同一份 PDF，作者列被折行）
const TAIL_FIX = [
  ['Selecting precision op amps as ADC drivers Soufiane', 'Selecting precision op amps as ADC drivers'],
  ['Sampling around Nyquist holes in highspeed converters Rob Reeder', 'Sampling around Nyquist holes in highspeed converters'],
  ['Impact of voltage reference noise on ADC ENOB and noise-free resolution Jackson', 'Impact of voltage reference noise on ADC ENOB and noise-free resolution'],
  ['How to use an ideal diode controller as a scalable input bypass switch in solar applications Yang Wu', 'How to use an ideal diode controller as a scalable input bypass switch in solar applications'],
  ['Comparing dual-supply discrete and integrated instrumentation amplifiers Peter', 'Comparing dual-supply discrete and integrated instrumentation amplifiers'],
  ['Analog Design Journal 1 Implementing an isolated USB2.0 On-the-go (OTG) port Manasa', 'Implementing an isolated USB2.0 On-the-go (OTG) port'],
  ['Achieving high converter efficiency with an active clamp in a PSFB converter Sheng', 'Achieving high converter efficiency with an active clamp in a PSFB converter'],
  ['Building a multipatient contactless vital signs sensor for at-home use with mmWave Greg', 'Building a multipatient contactless vital signs sensor for at-home use with mmWave'],
  ['Using a second stage filter to reduce voltage ripple Rich', 'Using a second stage filter to reduce voltage ripple'],
  ['Isolated voltage sensing in AC motor drives Alex', 'Isolated voltage sensing in AC motor drives'],
  ['Improve power density with a baby boost converter in a PFC circuit Sheng', 'Improve power density with a baby boost converter in a PFC circuit'],
  ['Protect against high-current faults using hybrid hot-swap architecture Rakesh', 'Protect against high-current faults using hybrid hot-swap architecture'],
  ['How to ensure the stability and performance of an active EMI filter Yongbin', 'How to ensure the stability and performance of an active EMI filter'],
  ['How to implement an isolated USB 2.0 high-speed, Type-C DRP Anant', 'How to implement an isolated USB 2.0 high-speed, Type-C DRP'],
  ['Selecting a multichannel, ultra-low current measurement IC Eduardo', 'Selecting a multichannel, ultra-low current measurement IC'],
  ['Designing with small DC/DC converters: HotRod QFN vs. enhanced HotRod QFN packaging Rich', 'Designing with small DC/DC converters: HotRod QFN vs. enhanced HotRod QFN packaging'],
  ['Active EMI filters to reduce size and cost of EMI filters in automotive systems Yongbin', 'Active EMI filters to reduce size and cost of EMI filters in automotive systems'],
];
const fixed = entries.map(e => {
  let title = e.title;
  for (const [bad, good] of TAIL_FIX) {
    if (title.replace(/\s+/g, ' ').trim() === bad) { title = good; break; }
  }
  return { ...e, title };
});
console.log('entries:', entries.length);
console.log('');
fixed.forEach((e, i) => console.log(`${String(i + 1).padStart(2)}. [${e.issue}] ${e.title}  <<${e.author}>>`));
fs.writeFileSync('slyt778-entries.json', JSON.stringify(fixed, null, 2), 'utf8');