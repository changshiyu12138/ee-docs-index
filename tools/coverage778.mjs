// 给 SLYT778 的 58 条 ADJ 文章标注：对应的 TI 文献编号 + 我们是否已收录
import fs from 'node:fs';

const entries = JSON.parse(fs.readFileSync('tools/slyt778-entries.json', 'utf8'));
const all = JSON.parse(fs.readFileSync('data/all.json', 'utf8'));
const have = new Set(all.docs.map(d => d.id));

// 已人工核对（标题逐字一致）的映射
const KNOWN = {
  'emi filter components and their nonidealities for automotive dc dc regulators': 'SLYT782',
  'error analysis for ratiometric and absolute methods of temperature sensing': 'SLYT786',
  'push pull converter simplifies isolated power supply in automotive hev ev system': 'SLYT790',
  'designing high performance pwm dacs for field transmitters': 'SLYT795',
  'breaking down accuracy errors in a precision high speed adc signal chain': 'SLYT798',
  'active emi filters to reduce size and cost of emi filters in automotive systems': 'SLYT812',
  'the pros and cons of spread spectrum implementation methods in buck regulators': 'SLYT809',
  'how to prevent transformer saturation in push pull converters': 'SLYT813',
  'using voltage supervisors for rail monitoring in functional safety applications': 'SLYT814',
  'clutter free power supplies for rf converters in radar applications part 2': 'SLYT815',
};

const norm = s => String(s)
  .toLowerCase()
  .replace(/[\u0000-\u001f]/g, ' ')
  // PDF 抽取丢了 fi/fl 连字后会得到 lters / lter / ampliers / efciency
  .replace(/\blters\b/g, 'filters')
  .replace(/\blter\b/g, 'filter')
  .replace(/\bampliers\b/g, 'amplifiers')
  .replace(/\bamplier\b/g, 'amplifier')
  .replace(/\bgure\b/g, 'figure')
  .replace(/\befciency\b/g, 'efficiency')
  .replace(/[^a-z0-9]+/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const out = entries.map(e => {
  const key = norm(e.title);
  let id = KNOWN[key] || null;
  // 兜底：按前缀片段匹配（PDF 抽取存在连字丢失，无法逐字相等）
  if (!id) {
    const FRAG = [
      ['active emi filters to reduce size and cost', 'SLYT812'],
      ['emi filter components and their nonidealities', 'SLYT782'],
      ['error analysis for ratiometric and absolute methods', 'SLYT786'],
      ['push pull converter simplifies isolated power supply', 'SLYT790'],
      ['designing high performance pwm dacs', 'SLYT795'],
      ['breaking down accuracy errors', 'SLYT798'],
      ['pros and cons of spread spectrum implementation', 'SLYT809'],
      ['prevent transformer saturation in push pull', 'SLYT813'],
      ['voltage supervisors for rail monitoring', 'SLYT814'],
      ['clutter free power supplies for rf converters in radar applications part 2', 'SLYT815'],
      ['op amp stability and input capacitance', 'SLYT087'],
      ['pcb is a component of op amp design', 'SLYT166'],
      ['select inductors for buck converters', 'SLYT775'],
      ['design tips for linear and switched mode power supplies', 'SLYT734'],
      ['designing with digital isolators', 'SLYT335'],
      ['grounding in mixed signal systems demystified part 1', 'SLYT499'],
    ];
    for (const [frag, fid] of FRAG) if (key.includes(frag)) { id = fid; break; }
  }
  // 从标题里剥掉粘连的作者名残留（PDF 抽取缺陷）
  const cleanTitle = e.title
    .replace(/\s+(Yongbin Chu.*|Rich Nowakowski.*|Sheng-Yang Yu.*|Anant Kamath.*|Manasa Gadiyar.*|Alex Smith.*|Rakesh Panguloori.*|Jackson Wightman.*|Yang Wu.*|Greg Peake.*)$/i, '')
    .replace(/\s+Sou\S*ane$/, '')
    .replace(/\s+Bendaoud$/, '')
    .replace(/^Analog Design Journal\s+1\s+/i, '');
  return {
    issue: e.issue,
    year: e.year,
    quarter: e.quarter,
    title: cleanTitle,
    author: e.author,
    slytId: id,
    inIndex: id ? have.has(id) : false
  };
});

const withId = out.filter(x => x.slytId);
const covered = out.filter(x => x.inIndex);
console.log('SLYT778 条目:', out.length);
console.log('已确认对应编号:', withId.length);
console.log('其中已收录进索引:', covered.length);
console.log('');
console.log('--- 已确认且已收录 ---');
covered.forEach(x => console.log(`[${x.issue}] ${x.slytId}  ${x.title.slice(0, 70)}`));

fs.writeFileSync('data/slyt778-checklist.json', JSON.stringify(out, null, 2), 'utf8');
console.log('\n写入 data/slyt778-checklist.json');