// 从 PDF 里提取真实标题（先看头部 8KB，再回退到尾部 24KB；覆盖线性化与非线性化两种）
import fs from 'node:fs';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36';

function decodePdfString(s) {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c !== '\\') { out += c; continue; }
    const n = s[++i];
    if (n === undefined) break;
    if (n === 'n') out += '\n';
    else if (n === 'r') out += '\r';
    else if (n === 't') out += '\t';
    else if (n === 'b') out += '\b';
    else if (n === 'f') out += '\f';
    else if (n === '(' || n === ')' || n === '\\') out += n;
    else if (n >= '0' && n <= '7') {
      let oct = n;
      while (oct.length < 3 && s[i + 1] >= '0' && s[i + 1] <= '7') oct += s[++i];
      out += String.fromCharCode(parseInt(oct, 8));
    } else out += n;
  }
  return out;
}

function fixUtf16(s) {
  if (s.charCodeAt(0) === 0xFE && s.charCodeAt(1) === 0xFF) {
    let out = '';
    for (let i = 2; i + 1 < s.length; i += 2) {
      out += String.fromCharCode((s.charCodeAt(i) << 8) | s.charCodeAt(i + 1));
    }
    return out;
  }
  return s;
}

function extractTitle(text) {
  // 只取 Info 字典里的 /Title，避免误抓页面内容
  const re = /\/Title\s*\(((?:[^()\\]|\\.)*)\)/;
  const m = text.match(re);
  if (m) return fixUtf16(decodePdfString(m[1])).replace(/\s+/g, ' ').trim();
  const h = text.match(/\/Title\s*<([0-9A-Fa-f\s]+)>/);
  if (h) {
    const hex = h[1].replace(/\s+/g, '');
    let s = '';
    for (let i = 0; i + 3 < hex.length; i += 4) s += String.fromCharCode(parseInt(hex.substr(i, 4), 16));
    return s.replace(/\s+/g, ' ').trim();
  }
  const x = text.match(/<dc:title>[\s\S]{0,400}?<rdf:li[^>]*>([\s\S]*?)<\/rdf:li>/);
  if (x) return x[1].replace(/\s+/g, ' ').trim();
  return '';
}

async function getRange(url, range) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, 'Accept': 'application/pdf,*/*', 'Range': range },
    signal: AbortSignal.timeout(25000),
    redirect: 'follow'
  });
  if (res.status >= 400) return { bad: res.status };
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('pdf')) return { bad: 'ct:' + ct, finalUrl: res.url };
  return { buf: Buffer.from(await res.arrayBuffer()), finalUrl: res.url };
}

export async function probePdf(url) {
  try {
    const head = await getRange(url, 'bytes=0-8191');
    if (head.bad) return { url, status: typeof head.bad === 'number' ? head.bad : 0, err: head.bad, finalUrl: head.finalUrl };
    let title = extractTitle(head.buf.toString('latin1'));
    if (!title) {
      const tail = await getRange(url, 'bytes=-24576');
      if (!tail.bad) title = extractTitle(tail.buf.toString('latin1'));
    }
    return { url, status: 200, ct: 'pdf', title, finalUrl: head.finalUrl };
  } catch (e) {
    return { url, status: 0, err: e.name + ':' + e.message };
  }
}

if (process.argv[1] && process.argv[1].endsWith('pdfinfo.mjs')) {
  const args = process.argv.slice(2);
  const urls = args[0] === '--inline'
    ? args.slice(1)
    : fs.readFileSync(args[0], 'utf8').split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('#'));

  const out = [];
  for (let i = 0; i < urls.length; i += 5) {
    out.push(...await Promise.all(urls.slice(i, i + 5).map(probePdf)));
  }
  let ok = 0;
  for (const r of out) {
    if (r.status === 200) { ok++; console.log(`  OK  ${r.url}\n      ${r.title || '(无标题)'}`); }
    else console.log(`  BAD ${r.url}  [${r.status} ${r.err || ''}]`);
  }
  console.log(`\n=== 有效 ${ok} / ${out.length} ===`);
  if (args[0] !== '--inline') fs.writeFileSync(args[0].replace(/\.txt$/, '') + '.titles.json', JSON.stringify(out, null, 2), 'utf8');
}
