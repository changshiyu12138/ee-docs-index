import * as pdfjsLib from './vendor/pdf.min.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.mjs', import.meta.url).href;

const WORKER = String((window.EEIDX_SYNC_CONFIG || {}).workerUrl || '').replace(/\/$/, '');
const CACHE_KEY = 'eeidx.translation.cache.v1';
const data = JSON.parse(document.getElementById('doc-data').textContent);
const doc = data.docs.find(d => d.id === new URLSearchParams(location.search).get('id'));
const $ = id => document.getElementById(id);

let pdfDoc = null;
let task = null;
let running = false;
let settings = window.EEIdxTranslator ? window.EEIdxTranslator.getSettings() : { baseUrl: '', apiKey: '', model: '', vision: false };
let cache = loadCache();
const pageTexts = new Map();
const pageCanvases = new Map();

if (!doc) {
  showMessage('文档未启用中英对照', '当前 MVP 仅支持首批 5 篇短 PDF。');
} else {
  $('reader-title').textContent = `${doc.titleZh || doc.title} · 中文网页阅读版`;
  $('reader-subtitle').textContent = `${doc.id} · ${doc.vendor} · 左侧原 PDF，右侧结构化中文`;
  $('original-link').href = doc.url;
  document.title = `${doc.titleZh || doc.title} · 中英对照`;
  initReader();
}

function loadCache() {
  try {
    const raw = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch (e) { return {}; }
}

function saveCache() {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(cache)); } catch (e) {}
}

function hashText(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function cacheKey(pageNo, text) {
  return `web:${doc.id}:${settings.model}:${settings.vision ? 1 : 0}:${pageNo}:${hashText(text)}`;
}

function configured() {
  return !!(settings.baseUrl && settings.apiKey && settings.model);
}

async function initReader() {
  if (!window.EEIdxTranslator) {
    showMessage('翻译设置模块未加载', '请刷新页面后重试。');
    return;
  }
  if (!WORKER) {
    showMessage('PDF 服务尚未配置', '请先部署 Cloudflare Worker。');
    return;
  }
  let bundledLoaded = false;
  try {
    const pdfSource = doc.previewUrl || doc.url;
    const res = await fetch(`${WORKER}/api/pdf?id=${encodeURIComponent(doc.id)}&url=${encodeURIComponent(pdfSource)}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(await responseError(res));
    const buffer = await res.arrayBuffer();
    pdfDoc = await pdfjsLib.getDocument({ data: new Uint8Array(buffer), useSystemFonts: true }).promise;
    buildCards();
    buildNav();
    await renderAllSources();
    bundledLoaded = await loadBundledTranslation();
    if (!bundledLoaded) {
      restoreCachedPages();
      task = window.EEIdxTranslator.getTask(doc.id);
      if (!task && configured()) task = window.EEIdxTranslator.createTask(doc.id);
      if (task) task = window.EEIdxTranslator.updateTask(doc.id, { totalPages: pdfDoc.numPages });
      updateProgress();
      if (configured()) {
        if (!task || task.status !== 'completed') await startTask();
      } else {
        showMessage('请先配置翻译模型 API', '点击右上角「翻译设置」，填写 Base URL、API Key 和模型后，后台翻译会自动开始。');
        updateProgress();
      }
    }
  } catch (e) {
    showMessage('PDF 加载失败', e.message);
  }

  window.addEventListener('eeidx:translation-task-change', e => {
    if (!e.detail || e.detail.id !== doc.id) return;
    task = e.detail;
    if (task.status === 'cancelled') {
      translationRun++;
      running = false;
      updateProgress();
    }
  });
  window.addEventListener('eeidx:translator-settings-change', () => {
    settings = window.EEIdxTranslator.getSettings();
    if (pdfDoc && configured() && !running && (!task || task.source !== 'bundled')) startTask();
  });
  $('retry-failed').addEventListener('click', () => {
    if (!task) return;
    task = window.EEIdxTranslator.updateTask(doc.id, { status: 'queued', failed: [] });
    startTask();
  });
}

async function loadBundledTranslation() {
  try {
    const res = await fetch(`data/bilingual/${encodeURIComponent(doc.id)}.json?v=ai-1`, { cache: 'no-cache' });
    if (!res.ok) return false;
    const data = await res.json();
    if (!data || data.id !== doc.id || !Array.isArray(data.pages) || data.pages.length !== pdfDoc.numPages) return false;
    const pages = new Map(data.pages.map(item => [Number(item.page), item]));
    for (let pageNo = 1; pageNo <= pdfDoc.numPages; pageNo++) {
      const item = pages.get(pageNo);
      if (!item || typeof item.html !== 'string' || !item.html.trim()) return false;
    }
    for (let pageNo = 1; pageNo <= pdfDoc.numPages; pageNo++) {
      const item = pages.get(pageNo);
      const safeHtml = sanitizeHtml(item.html);
      renderWebPage(pageNo, String(item.title || `第 ${pageNo} 页`), safeHtml);
      const key = cacheKey(pageNo, pageTexts.get(pageNo) || '');
      cache[key] = { title: item.title || `第 ${pageNo} 页`, html: safeHtml, provider: 'ai-bundled', updatedAt: new Date().toISOString() };
    }
    saveCache();
    task = window.EEIdxTranslator.updateTask(doc.id, {
      status: 'completed',
      source: 'bundled',
      model: 'ai-bundled',
      vision: false,
      totalPages: pdfDoc.numPages,
      completed: Array.from({ length: pdfDoc.numPages }, (_, i) => i + 1),
      failed: []
    });
    updateProgress();
    return true;
  } catch (e) {
    return false;
  }
}

async function responseError(res) {
  try {
    const data = await res.json();
    return data.message || `HTTP ${res.status}`;
  } catch (e) { return `HTTP ${res.status}`; }
}

function buildCards() {
  const root = $('reader-pages');
  root.innerHTML = '';
  for (let pageNo = 1; pageNo <= pdfDoc.numPages; pageNo++) {
    const card = document.createElement('section');
    card.className = 'page-card';
    card.id = `p${pageNo}`;
    card.dataset.sourcePage = pageNo;
    card.innerHTML = `
      <header class="page-title"><span>第 ${pageNo} 页</span><h2>等待翻译</h2></header>
      <div class="page-grid">
        <figure class="source-wrap">
          <canvas class="source-canvas"></canvas>
          <figcaption>原始手册第 ${pageNo} 页</figcaption>
        </figure>
        <article class="translation"><div class="page-state pending"><span>等待后台翻译…</span></div></article>
      </div>`;
    root.appendChild(card);
  }
  const footer = document.createElement('div');
  footer.className = 'reader-footer';
  footer.textContent = `共 ${pdfDoc.numPages} 页 · 参数、型号、引脚、符号、数值、单位和测试条件以源 PDF 为准`;
  root.appendChild(footer);
}

function buildNav() {
  const nav = $('page-nav');
  nav.innerHTML = '';
  for (let pageNo = 1; pageNo <= pdfDoc.numPages; pageNo++) {
    const link = document.createElement('a');
    link.href = `#p${pageNo}`;
    link.textContent = pageNo;
    link.dataset.page = pageNo;
    link.className = 'pending';
    link.addEventListener('click', e => {
      e.preventDefault();
      document.getElementById(`p${pageNo}`).scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    nav.appendChild(link);
  }
}

async function renderAllSources() {
  for (let pageNo = 1; pageNo <= pdfDoc.numPages; pageNo++) {
    const page = await pdfDoc.getPage(pageNo);
    const viewport = page.getViewport({ scale: 1.25 });
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const canvas = document.querySelector(`#p${pageNo} .source-canvas`);
    canvas.width = Math.floor(viewport.width * dpr);
    canvas.height = Math.floor(viewport.height * dpr);
    await page.render({
      canvasContext: canvas.getContext('2d'),
      viewport,
      transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined
    }).promise;
    pageCanvases.set(pageNo, canvas);
    pageTexts.set(pageNo, await extractPageText(page));
  }
}

async function extractPageText(page) {
  const content = await page.getTextContent();
  const lines = [];
  let line = '';
  let lastY = null;
  for (const item of content.items) {
    const text = String(item.str || '').replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const y = item.transform && item.transform[5];
    if (lastY !== null && y !== undefined && Math.abs(y - lastY) > 2.2) {
      if (line.trim()) lines.push(line.trim());
      line = text;
    } else {
      line += (line ? ' ' : '') + text;
    }
    if (y !== undefined) lastY = y;
  }
  if (line.trim()) lines.push(line.trim());
  return lines.join('\n').trim();
}

function restoreCachedPages() {
  if (!task) return;
  for (let pageNo = 1; pageNo <= pdfDoc.numPages; pageNo++) {
    const text = pageTexts.get(pageNo) || '';
    const key = cacheKey(pageNo, text);
    if (cache[key] && cache[key].html) {
      renderWebPage(pageNo, cache[key].title, cache[key].html);
      if (!task.completed.includes(pageNo)) {
        task = window.EEIdxTranslator.updateTask(doc.id, { completed: [...task.completed, pageNo] });
      }
    }
  }
  updateProgress();
}

async function startTask() {
  if (!pdfDoc || running || !configured()) return;
  running = true;
  task = window.EEIdxTranslator.updateTask(doc.id, { status: 'running', totalPages: pdfDoc.numPages });
  updateProgress();
  try {
    for (let pageNo = 1; pageNo <= pdfDoc.numPages; pageNo++) {
      if (task.status === 'cancelled') return;
      const text = pageTexts.get(pageNo) || '';
      const key = cacheKey(pageNo, text);
      if (task.completed.includes(pageNo) && cache[key] && cache[key].html) {
        renderWebPage(pageNo, cache[key].title, cache[key].html);
        continue;
      }
      if (task.failed.includes(pageNo)) continue;
      await translatePage(pageNo);
    }
    if (task.status === 'cancelled') return;
    const complete = task.completed.length >= pdfDoc.numPages;
    task = window.EEIdxTranslator.updateTask(doc.id, { status: complete ? 'completed' : 'failed' });
    if (complete) window.EEIdxTranslator.toast('全部页面翻译完成', 'success');
  } catch (e) {
    if (task.status === 'cancelled') return;
    task = window.EEIdxTranslator.updateTask(doc.id, { status: 'failed' });
    window.EEIdxTranslator.toast('翻译任务中断：' + e.message, 'error');
  } finally {
    running = false;
    updateProgress();
  }
}

async function translatePage(pageNo) {
  const card = document.getElementById(`p${pageNo}`);
  const article = card.querySelector('.translation');
  const title = card.querySelector('.page-title h2');
  article.innerHTML = '<div class="page-state"><span class="spinner"></span><span>AI 正在生成本页…</span></div>';
  title.textContent = '正在翻译…';
  setNavState(pageNo, 'translating');
  const original = pageTexts.get(pageNo) || '';
  if (!original) {
    const message = '这一页没有可提取的文本层';
    article.innerHTML = `<div class="page-state error"><span>${message}</span></div>`;
    title.textContent = message;
    task = window.EEIdxTranslator.updateTask(doc.id, { failed: [...new Set([...task.failed, pageNo])] });
    setNavState(pageNo, 'failed');
    updateProgress();
    throw new Error(message);
  }
  try {
    const result = await generateWebPageCustom(original, pageNo);
    if (task.status === 'cancelled') return;
    const safeHtml = sanitizeHtml(result.html);
    const key = cacheKey(pageNo, original);
    cache[key] = { title: result.title, html: safeHtml, provider: 'custom', updatedAt: new Date().toISOString() };
    saveCache();
    renderWebPage(pageNo, result.title, safeHtml);
    task = window.EEIdxTranslator.updateTask(doc.id, {
      completed: [...new Set([...task.completed, pageNo])].sort((a, b) => a - b),
      failed: task.failed.filter(p => p !== pageNo)
    });
    setNavState(pageNo, 'done');
    updateProgress();
  } catch (e) {
    if (task.status === 'cancelled') return;
    article.innerHTML = `<div class="page-state error"><span>翻译失败：${escapeHtml(e.message)}</span></div>`;
    title.textContent = '翻译失败';
    task = window.EEIdxTranslator.updateTask(doc.id, { failed: [...new Set([...task.failed, pageNo])] });
    setNavState(pageNo, 'failed');
    updateProgress();
    throw e;
  }
}

async function generateWebPageCustom(original, pageNumber) {
  let endpoint = settings.baseUrl.trim().replace(/\/$/, '');
  if (!endpoint.endsWith('/chat/completions')) endpoint += '/chat/completions';
  const system = [
    'You convert one English semiconductor PDF page into a page-aligned Simplified Chinese HTML fragment for engineers.',
    'Return ONLY valid JSON with exactly two keys: title and html.',
    'Translate natural language, headings, notes, and table cells into Simplified Chinese.',
    'Preserve exactly: product models, ordering codes, pin names, symbols, formulas, numeric values, signs, ranges, decimal precision, units, test conditions, MIN/TYP/MAX order, and page/figure/table order.',
    'Use real HTML tables with thead/tbody/tr/th/td. Do not flatten tables into images or plain text.',
    'Do not invent missing values. Mark uncertain text with 待人工确认.',
    'The html value must be a fragment, not a full document. Do not include script, style, iframe, or event handlers.',
    'Prefer concise engineering Chinese and keep the source page structure.'
  ].join(' ');
  const prompt = `Document: ${doc.titleZh || doc.title}\nPage: ${pageNumber}\n\nExtracted source text:\n${original}`;
  let content = prompt;
  if (settings.vision) {
    const canvas = pageCanvases.get(pageNumber);
    if (canvas) {
      content = [
        { type: 'text', text: prompt + '\n\nAlso use the attached rendered source page image to recover table layout and unclear text.' },
        { type: 'image_url', image_url: { url: canvas.toDataURL('image/png') } }
      ];
    }
  }
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${settings.apiKey}` },
    body: JSON.stringify({
      model: settings.model,
      temperature: 0,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content }
      ]
    }),
    signal: AbortSignal.timeout(180000)
  });
  if (!res.ok) throw new Error(`自定义 API HTTP ${res.status}`);
  const data = await res.json();
  const raw = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  if (!raw) throw new Error('自定义 API 返回了空内容');
  const parsed = parseGeneratedJson(String(raw));
  if (!parsed.html || typeof parsed.html !== 'string') throw new Error('模型没有返回有效的 html 字段');
  return { title: String(parsed.title || `第 ${pageNumber} 页`), html: parsed.html };
}

function parseGeneratedJson(raw) {
  let text = raw.trim();
  if (text.startsWith('```')) text = text.replace(/^```(?:json)?\s*/i, '').replace(/```$/, '').trim();
  try { return JSON.parse(text); } catch (e) {}
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start >= 0 && end > start) return JSON.parse(text.slice(start, end + 1));
  throw new Error('模型输出不是有效 JSON');
}

function sanitizeHtml(html) {
  const parsed = new DOMParser().parseFromString(String(html), 'text/html');
  parsed.querySelectorAll('script,style,iframe,object,embed,link,meta,form,input,button,textarea,select').forEach(el => el.remove());
  const allowedTags = new Set(['h1','h2','h3','h4','h5','header','figure','figcaption','p','ul','ol','li','strong','em','b','i','span','div','br','hr','sub','sup','code','pre','blockquote','table','thead','tbody','tfoot','tr','th','td','caption','colgroup','col','a','img','details','summary']);
  const allowedAttrs = new Set(['class','colspan','rowspan','scope','align','valign','href','src','alt','title']);
  [...parsed.body.querySelectorAll('*')].forEach(el => {
    const tag = el.tagName.toLowerCase();
    if (!allowedTags.has(tag)) {
      el.replaceWith(...el.childNodes);
      return;
    }
    [...el.attributes].forEach(attr => {
      const name = attr.name.toLowerCase();
      if (!allowedAttrs.has(name)) el.removeAttribute(attr.name);
    });
    if (el.hasAttribute('href') && !/^https?:\/\//i.test(el.getAttribute('href') || '')) el.removeAttribute('href');
    if (el.hasAttribute('src') && !/^data:image\/(png|jpeg|webp);base64,/i.test(el.getAttribute('src') || '')) el.removeAttribute('src');
  });
  parsed.querySelectorAll('table').forEach(table => {
    if (!table.parentElement || !table.parentElement.classList.contains('table-scroll')) {
      const wrapper = parsed.createElement('div');
      wrapper.className = 'table-scroll';
      table.parentNode.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    }
  });
  return parsed.body.innerHTML;
}

function renderWebPage(pageNo, title, html) {
  const card = document.getElementById(`p${pageNo}`);
  card.querySelector('.page-title h2').textContent = title;
  const article = card.querySelector('.translation');
  article.innerHTML = '';
  const body = document.createElement('div');
  body.innerHTML = html;
  article.appendChild(body);
}

function setNavState(pageNo, state) {
  const link = document.querySelector(`#page-nav a[data-page="${pageNo}"]`);
  if (!link) return;
  link.className = state;
}

function updateProgress() {
  const total = pdfDoc ? pdfDoc.numPages : 0;
  const completed = task && Array.isArray(task.completed) ? task.completed.length : 0;
  const failed = task && Array.isArray(task.failed) ? task.failed.length : 0;
  $('task-count').textContent = `${completed} / ${total}`;
  $('task-progress').style.width = (total ? completed / total * 100 : 0) + '%';
  $('retry-failed').hidden = !failed;
  if (!task) {
    $('task-status').textContent = configured() ? '等待启动' : '需要配置模型';
    return;
  }
  if (task.status === 'completed') $('task-status').textContent = task.source === 'bundled' ? '内置 AI 译文' : '翻译完成';
  else if (task.status === 'cancelled') $('task-status').textContent = '已取消';
  else if (task.status === 'failed') $('task-status').textContent = failed ? `失败 ${failed} 页` : '任务已停止';
  else if (task.status === 'running') $('task-status').textContent = `后台翻译中 ${completed}/${total}`;
  else $('task-status').textContent = '任务排队中';
  for (let pageNo = 1; pageNo <= total; pageNo++) {
    if (task.completed.includes(pageNo)) setNavState(pageNo, 'done');
    else if (task.failed.includes(pageNo)) setNavState(pageNo, 'failed');
    else setNavState(pageNo, task.status === 'running' ? 'pending' : 'pending');
  }
}

function showMessage(title, detail) {
  const box = $('reader-message');
  box.hidden = false;
  box.innerHTML = '';
  const h = document.createElement('h2');
  h.textContent = title;
  const p = document.createElement('p');
  p.textContent = detail;
  box.appendChild(h);
  box.appendChild(p);
}

function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
