// 从 TI 文献 sitemap 里筛出应用手册类，批量抓真实标题
import fs from 'node:fs';
import { probePdf } from './pdfinfo.mjs';

const ALL = fs.readFileSync('ti-lits.txt', 'utf8').split(/\r?\n/).filter(Boolean);

// 只要"工程方法论"类的前缀：应用报告/设计指南/白皮书
const WANT = ['slaa', 'slva', 'slyt', 'szza', 'sboa', 'sbaa', 'slla', 'szza', 'slod', 'szzk'];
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
  picked.push({ id, url: `https://www.ti.com/lit/an/${id.toLowerCase()}/${id.toLowerCase()}.pdf`, sitemapUrl: u });
}

console.log('候选:', picked.length);
const cap = Number(process.argv[2] || 400);
const list = picked.slice(0, cap);

const out = [];
for (let i = 0; i < list.length; i += 8) {
  const batch = list.slice(i, i + 8);
  const rs = await Promise.all(batch.map(b => probePdf(b.url).then(r => ({ ...r, id: b.id, sitemapUrl: b.sitemapUrl }))));
  out.push(...rs);
  process.stdout.write(`\r${Math.min(i + 8, list.length)}/${list.length}  有效=${out.filter(r => r.status === 200).length}   `);
}
console.log('');
fs.writeFileSync('ti-titles.json', JSON.stringify(out, null, 2), 'utf8');
const good = out.filter(r => r.status === 200 && r.title);
console.log(`有效且有标题: ${good.length} / ${out.length}`);
