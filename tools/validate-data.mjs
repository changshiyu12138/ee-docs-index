// 校验构建后的 data/all.json：文档字段、URL、精读覆盖与基本质量
import fs from 'node:fs';

const file = process.argv[2] || 'data/all.json';
const data = JSON.parse(fs.readFileSync(file, 'utf8'));
const docs = data.docs || [];
const digest = {};
for (const f of fs.readdirSync('data').filter(f => /^digest.*\.json$/.test(f))) {
  Object.assign(digest, JSON.parse(fs.readFileSync('data/' + f, 'utf8')));
}

const TYPES = new Set([
  '应用手册', '设计指南', 'Layout指南', 'EMC指南', '选型指南',
  '教材手册', '系列教程', '技术文章', '研讨会资料', '可靠性指南'
]);
const LEVELS = new Set(['入门', '进阶', '深水区']);
const VENDORS = new Set(['TI', 'Nexperia', 'ADI', 'ST', 'NXP', 'Renesas', 'Microchip', 'Infineon', 'onsemi', 'Wolfspeed', 'ROHM', 'MPS']);

const errors = [];
const ids = new Set();
const urls = new Set();
let points = 0;
let glossary = 0;

for (const d of docs) {
  const label = d.id || d.url || '(unknown)';
  if (!d.id) errors.push(`${label}: 缺 id`);
  if (ids.has(d.id)) errors.push(`${label}: id 重复`);
  ids.add(d.id);
  if (!d.title) errors.push(`${label}: 缺 title`);
  if (!d.url || !/^https?:\/\//.test(d.url)) errors.push(`${label}: URL 非法`);
  if (urls.has(d.url)) errors.push(`${label}: URL 重复`);
  urls.add(d.url);
  if (!VENDORS.has(d.vendor)) errors.push(`${label}: 未启用厂商 ${d.vendor}`);
  if (!TYPES.has(d.type)) errors.push(`${label}: type 非法 ${d.type}`);
  if (!LEVELS.has(d.level)) errors.push(`${label}: level 非法 ${d.level}`);
  if (!Array.isArray(d.topics) || d.topics.length === 0) errors.push(`${label}: topics 为空`);
  if (!d.why || d.why.length < 20) errors.push(`${label}: why 太短`);
  const g = d.digest || digest[d.id];
  if (!d.hasDigest && !g) errors.push(`${label}: 缺精读`);
  if (g) {
    if (!g.summary || g.summary.length < 40) errors.push(`${label}: summary 太短`);
    if (!Array.isArray(g.points) || g.points.length < 3) errors.push(`${label}: points 不足`);
    if (!Array.isArray(g.glossary) || g.glossary.length < 3) errors.push(`${label}: glossary 不足`);
    if (!Array.isArray(g.howto) || g.howto.length < 2) errors.push(`${label}: howto 不足`);
    points += g.points?.length || 0;
    glossary += g.glossary?.length || 0;
  }
}

const byVendor = docs.reduce((a, d) => {
  a[d.vendor] = (a[d.vendor] || 0) + 1;
  return a;
}, {});

console.log(`文档: ${docs.length}`);
console.log(`厂商: ${JSON.stringify(byVendor)}`);
console.log(`精读: ${docs.filter(d => d.hasDigest).length}/${docs.length}`);
console.log(`关键结论: ${points}  术语: ${glossary}`);
console.log(`唯一 ID: ${ids.size}  唯一 URL: ${urls.size}`);
if (errors.length) {
  console.error(`\n发现 ${errors.length} 个问题:`);
  errors.slice(0, 100).forEach(e => console.error(' - ' + e));
  process.exit(1);
}
console.log('\n校验通过。');
