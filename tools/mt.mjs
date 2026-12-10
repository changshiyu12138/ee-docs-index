// 枚举 ADI MT 系列 101 篇，抓真实标题
import fs from 'node:fs';
import { probePdf } from './pdfinfo.mjs';

const nums = [];
for (let i = 1; i <= 101; i++) nums.push(i);

const out = [];
for (let i = 0; i < nums.length; i += 5) {
  const batch = nums.slice(i, i + 5).map(n => {
    const id = 'MT-' + String(n).padStart(3, '0');
    return `https://www.analog.com/media/en/training-seminars/tutorials/${id}.pdf`;
  });
  out.push(...await Promise.all(batch.map(probePdf)));
}

for (const r of out) console.log(`${r.status === 200 ? ' ' : '!'} ${r.title || r.url}`);
fs.writeFileSync('mt-titles.json', JSON.stringify(out, null, 2), 'utf8');
console.log(`\n有效 ${out.filter(r => r.status === 200).length} / ${out.length}`);
