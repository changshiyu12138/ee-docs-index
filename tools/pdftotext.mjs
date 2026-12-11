// 从 PDF 里抽正文文本（处理 FlateDecode + 基本 Tj/TJ 操作符）
import fs from 'node:fs';
import zlib from 'node:zlib';

const pdfPath = process.argv[2];
const buf = fs.readFileSync(pdfPath);
const latin = buf.toString('latin1');

// 抓所有 stream ... endstream
const chunks = [];
const re = /stream\r?\n/g;
let m;
while ((m = re.exec(latin)) !== null) {
  const start = m.index + m[0].length;
  const end = latin.indexOf('endstream', start);
  if (end < 0) continue;
  const raw = buf.subarray(start, end);
  let data = null;
  try { data = zlib.inflateSync(raw); }
  catch (e) {
    try { data = zlib.inflateRawSync(raw); } catch (e2) { }
  }
  if (data) chunks.push(data.toString('latin1'));
}

console.log('decompressed streams:', chunks.length, 'total chars:', chunks.reduce((s, c) => s + c.length, 0));

// 提取文本：支持 ( ) 字符串和 < > 十六进制
function extractText(content) {
  const out = [];
  // TJ 数组与 Tj 字符串
  const tokenRe = /\((?:[^()\\]|\\.)*\)|<[0-9A-Fa-f\s]+>|\bTJ\b|\bTj\b|\bTd\b|\bTD\b|\bT\*\b|\bET\b/g;
  let t;
  const stack = [];
  while ((t = tokenRe.exec(content)) !== null) {
    const tok = t[0];
    if (tok === 'Td' || tok === 'TD' || tok === 'T*' || tok === 'ET') {
      if (out.length && out[out.length - 1] !== '\n') out.push('\n');
    } else if (tok.startsWith('(')) {
      let s = tok.slice(1, -1);
      s = s.replace(/\\([()\\])/g, '$1').replace(/\\n/g, '\n').replace(/\\r/g, '').replace(/\\t/g, ' ').replace(/\\([0-7]{1,3})/g, (_, o) => String.fromCharCode(parseInt(o, 8)));
      stack.push(s);
    } else if (tok.startsWith('<')) {
      const hex = tok.slice(1, -1).replace(/\s+/g, '');
      let s = '';
      for (let i = 0; i + 1 < hex.length; i += 2) s += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
      stack.push(s);
    } else if (tok === 'Tj' || tok === 'TJ') {
      out.push(stack.join(''));
      stack.length = 0;
    }
  }
  return out.join(' ');
}

let text = chunks.map(extractText).join('\n');
// 清理
text = text.replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').trim();
fs.writeFileSync(pdfPath.replace(/\.pdf$/, '.txt'), text, 'utf8');
console.log('extracted chars:', text.length);
console.log('--- preview ---');
console.log(text.slice(0, 3000));