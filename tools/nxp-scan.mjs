// 按编号探测 Nexperia 应用笔记的存在性与真实标题
import fs from 'node:fs';
import { probePdf } from './pdfinfo.mjs';

const nums = [];
for (let i = 11100; i <= 11350; i++) nums.push('AN' + i);
for (let i = 50001; i <= 50025; i++) nums.push('AN' + i);
for (let i = 90000; i <= 90040; i++) nums.push('AN' + i);

const out = [];
for (let i = 0; i < nums.length; i += 10) {
  const batch = nums.slice(i, i + 10);
  const rs = await Promise.all(batch.map(id => {
    const url = `https://assets.nexperia.com/documents/application-note/${id}.pdf`;
    return probePdf(url).then(r => ({ ...r, id }));
  }));
  out.push(...rs);
  process.stdout.write(`\r${Math.min(i + 10, nums.length)}/${nums.length} 命中=${out.filter(r => r.status === 200).length}  `);
}
console.log('');
fs.writeFileSync('nxp-titles.json', JSON.stringify(out, null, 2), 'utf8');
const good = out.filter(r => r.status === 200);
console.log(`\n存在 ${good.length} / ${nums.length}\n`);
for (const r of good) console.log(`${r.id}\t${r.title || '(无标题)'}`);
