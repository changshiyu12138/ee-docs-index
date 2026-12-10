// 扫 TI 的指定前缀文献，抓真实标题（用于筛选高价值文档）
import fs from 'node:fs';
import { probePdf } from './pdfinfo.mjs';

const ALL = fs.readFileSync('ti-lits.txt', 'utf8').split(/\r?\n/).filter(Boolean);
const WANT = (process.argv[2] || 'slyt,slup,szza,sboa,slla').split(',').map(s => s.trim().toLowerCase());

const picked = [];
const seen = new Set();
for (const u of ALL) {
  const m = u.match(/\/lit\/pdf\/([a-z]+)(\d+)$/i);
  if (!m) continue;
  const p = m[1].toLowerCase();
  if (!WANT.includes(p)) continue;
  const id = (p + m[2]).toUpperCase();
  if (seen.has(id)) continue;
  seen.add(id);
  picked.push({ id, url: `https://www.ti.com/lit/an/${id.toLowerCase()}/${id.toLowerCase()}.pdf` });
}

console.log('候选:', picked.length, '前缀:', WANT.join(','));
const out = [];
for (let i = 0; i < picked.length; i += 8) {
  const batch = picked.slice(i, i + 8);
  const rs = await Promise.all(batch.map(b => probePdf(b.url).then(r => ({ ...r, id: b.id }))));
  out.push(...rs);
  process.stdout.write(`\r${Math.min(i + 8, picked.length)}/${picked.length}  `);
}
console.log('');
fs.writeFileSync('ti-titles2.json', JSON.stringify(out, null, 2), 'utf8');
const good = out.filter(r => r.status === 200);
console.log(`有效 ${good.length} / ${out.length}，其中有标题 ${good.filter(r => r.title).length}`);
