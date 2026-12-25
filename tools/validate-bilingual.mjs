import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(ROOT, '..', 'data', 'bilingual');
const expected = { SLYT799: 3, SLYT638: 5, SLYT614: 6, SLYT740: 7, 'MT-092': 9 };
let failed = false;

for (const [id, count] of Object.entries(expected)) {
  const file = path.join(DIR, `${id}.json`);
  if (!fs.existsSync(file)) {
    console.error(`MISSING ${id}`);
    failed = true;
    continue;
  }
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (data.id !== id) throw new Error('id mismatch');
    if (!Array.isArray(data.pages) || data.pages.length !== count) throw new Error(`page count ${data.pages?.length} != ${count}`);
    const pages = new Set();
    let tables = 0;
    let pending = 0;
    for (const page of data.pages) {
      const no = Number(page.page);
      if (!Number.isInteger(no) || no < 1 || no > count || pages.has(no)) throw new Error(`bad page ${page.page}`);
      pages.add(no);
      if (typeof page.title !== 'string' || !page.title.trim()) throw new Error(`page ${no} title empty`);
      if (typeof page.html !== 'string' || !page.html.trim()) throw new Error(`page ${no} html empty`);
      if (/<(script|style|iframe|object|embed)\b/i.test(page.html)) throw new Error(`page ${no} forbidden tag`);
      if (/\son[a-z]+\s*=/i.test(page.html)) throw new Error(`page ${no} event attribute`);
      tables += (page.html.match(/<table\b/gi) || []).length;
      pending += (page.html.match(/待人工确认/g) || []).length;
    }
    for (let i = 1; i <= count; i++) if (!pages.has(i)) throw new Error(`missing page ${i}`);
    console.log(`OK ${id}: ${count} pages, ${tables} tables, ${pending} pending markers`);
  } catch (e) {
    console.error(`FAIL ${id}: ${e.message}`);
    failed = true;
  }
}

if (failed) process.exit(1);
