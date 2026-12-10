// 批量校验 URL 是否指向真实文档
// 用法: node verify.mjs urls.txt        (每行一个 URL, # 开头是注释)
//       node verify.mjs --inline "url1" "url2" ...
// 输出: 每条 URL 的 状态 / 类型 / 大小 / 最终地址（跟随重定向后）
import fs from 'node:fs';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36';

async function check(url) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), 20000);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: ac.signal,
      headers: {
        'User-Agent': UA,
        'Accept': 'text/html,application/xhtml+xml,application/pdf,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Range': 'bytes=0-2047'
      }
    });
    const ct = (res.headers.get('content-type') || '').split(';')[0].trim();
    let bytes = res.headers.get('content-range') || res.headers.get('content-length') || '';
    const final = res.url;
    const redirected = final.replace(/^https?:\/\//, '') !== url.replace(/^https?:\/\//, '');
    let body = '';
    if (ct === 'text/html') { try { body = (await res.text()).slice(0, 400); } catch {} }
    return { url, status: res.status, ct, bytes, final, redirected, body };
  } catch (e) {
    return { url, status: 0, ct: 'ERR', err: e.name + ': ' + e.message };
  } finally { clearTimeout(t); }
}

const args = process.argv.slice(2);
let urls = [];
if (args[0] === '--inline') urls = args.slice(1);
else if (args[0]) urls = fs.readFileSync(args[0], 'utf8').split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('#'));
else { console.error('need urls.txt or --inline'); process.exit(1); }

const CONC = 6;
const out = [];
for (let i = 0; i < urls.length; i += CONC) {
  const batch = urls.slice(i, i + CONC);
  const rs = await Promise.all(batch.map(check));
  for (const r of rs) {
    let verdict;
    if (r.status === 0) verdict = 'ERR';
    else if (r.status >= 400) verdict = 'BAD(' + r.status + ')';
    else if (r.ct === 'application/pdf') verdict = 'PDF';
    else if (r.ct.includes('html')) verdict = 'HTML' + (r.redirected && /login|signin/i.test(r.final) ? '->LOGIN' : '');
    else verdict = r.ct || 'OK';
    r.verdict = verdict;
    out.push(r);
    const flag = verdict === 'PDF' ? ' ' : '!';
    console.log(`${flag} ${verdict.padEnd(10)} ${String(r.bytes).padEnd(10)} ${r.url}`);
    if (r.redirected) console.log(`    -> ${r.final}`);
    if (r.err) console.log(`    ${r.err}`);
  }
}

const ok = out.filter(r => r.verdict === 'PDF').length;
console.log(`\n=== PDF 命中 ${ok} / ${out.length} ===`);
if (args[0] !== '--inline') fs.writeFileSync(args[0].replace(/\.txt$/, '') + '.result.json', JSON.stringify(out, null, 2));
