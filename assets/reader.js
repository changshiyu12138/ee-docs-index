import * as pdfjsLib from './vendor/pdf.min.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.mjs', import.meta.url).href;

const WORKER = String((window.EEIDX_SYNC_CONFIG || {}).workerUrl || '').replace(/\/$/, '');
const SETTINGS_KEY = 'eeidx.translator.settings.v1';
const CACHE_KEY = 'eeidx.translation.cache.v1';
const data = JSON.parse(document.getElementById('doc-data').textContent);
const doc = data.docs.find(d => d.id === new URLSearchParams(location.search).get('id'));

const $ = id => document.getElementById(id);
let pdfDoc = null;
let currentPage = 1;
let scale = 1;
let renderTask = null;
let translating = false;
let translationRun = 0;
let readerMode = new URLSearchParams(location.search).get('mode') === 'web' ? 'web' : 'translate';
let settings = loadSettings();
let cache = loadCache();

if (!doc) {
  $('reader-title').textContent = '文档未启用中英对照';
  $('reader-subtitle').textContent = '当前 MVP 仅支持 5 篇短 PDF';
  $('pdf-loading').textContent = '请从索引页选择带有「中英对照」按钮的文章。';
} else {
  $('reader-title').textContent = doc.titleZh || doc.title;
  $('reader-subtitle').textContent = `${doc.id} · ${doc.vendor}`;
  $('original-link').href = doc.url;
  document.title = `${doc.titleZh || doc.title} · 中英对照`;
  initReader();
}

function loadSettings() {
  const fallback = { provider: 'free', vision: false, custom: { baseUrl: '', apiKey: '', model: '' } };
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
    if (!raw || typeof raw !== 'object') return fallback;
    return {
      provider: raw.provider === 'custom' ? 'custom' : 'free',
      vision: !!raw.vision,
      custom: {
        baseUrl: String(raw.custom && raw.custom.baseUrl || ''),
        apiKey: String(raw.custom && raw.custom.apiKey || ''),
        model: String(raw.custom && raw.custom.model || '')
      }
    };
  } catch (e) { return fallback; }
}

function saveSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) {}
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

function cacheKey(text, provider) {
  const model = provider === 'custom' ? settings.custom.model : 'free';
  return `${doc.id}:${provider}:${model}:${hashText(text)}`;
}

async function initReader() {
  syncSettingsForm();
  $('reader-mode').value = readerMode;
  updateModeUi();
  bindEvents();
  if (!WORKER) {
    $('pdf-loading').textContent = '翻译服务尚未配置。';
    return;
  }
  try {
    const res = await fetch(`${WORKER}/api/pdf?id=${encodeURIComponent(doc.id)}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(await responseError(res));
    const buffer = await res.arrayBuffer();
    pdfDoc = await pdfjsLib.getDocument({ data: new Uint8Array(buffer), useSystemFonts: true }).promise;
    $('pdf-loading').hidden = true;
    $('page-total').textContent = pdfDoc.numPages;
    $('page-input').max = pdfDoc.numPages;
    $('translation-status').textContent = '就绪';
    await renderPage(1);
  } catch (e) {
    $('pdf-loading').textContent = 'PDF 加载失败：' + e.message;
    $('translation-status').textContent = '加载失败';
  }
}

async function responseError(res) {
  try {
    const data = await res.json();
    return data.message || `HTTP ${res.status}`;
  } catch (e) { return `HTTP ${res.status}`; }
}

function updateModeUi() {
  $('translate-page').textContent = readerMode === 'web' ? '生成本页' : '翻译本页';
  $('translation-content').innerHTML = readerMode === 'web'
    ? '<div class="reader-placeholder">AI 网页模式会使用你配置的大模型，把本页整理成结构化中文 HTML。</div>'
    : '<div class="reader-placeholder">左侧加载完成后，这里会显示中文翻译。</div>';
}

function bindEvents() {
  $('prev-page').addEventListener('click', () => goToPage(currentPage - 1));
  $('next-page').addEventListener('click', () => goToPage(currentPage + 1));
  $('page-input').addEventListener('change', e => goToPage(Number(e.target.value)));
  $('zoom-select').addEventListener('change', e => { scale = Number(e.target.value); renderPage(currentPage, false); });
  $('reader-mode').addEventListener('change', e => {
    readerMode = e.target.value === 'web' ? 'web' : 'translate';
    updateModeUi();
    if (pdfDoc) translatePage(true);
  });
  $('translate-page').addEventListener('click', () => translatePage(true));
  $('open-settings').addEventListener('click', openSettings);
  $('close-settings').addEventListener('click', closeSettings);
  $('save-settings').addEventListener('click', saveSettingsFromForm);
  $('clear-cache').addEventListener('click', () => {
    cache = {};
    saveCache();
    showToast('翻译缓存已清除');
    if (pdfDoc) translatePage(true);
  });
  $('provider-select').addEventListener('change', e => {
    $('custom-fields').hidden = e.target.value !== 'custom';
  });
  $('settings-modal').addEventListener('click', e => {
    if (e.target === $('settings-modal')) closeSettings();
  });
  document.addEventListener('keydown', e => {
    if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
    if (e.key === 'ArrowLeft') goToPage(currentPage - 1);
    if (e.key === 'ArrowRight') goToPage(currentPage + 1);
    if (e.key === 'Escape') closeSettings();
  });
  window.addEventListener('resize', () => { if (pdfDoc) renderPage(currentPage, false); });
}

async function goToPage(page) {
  if (!pdfDoc) return;
  const next = Math.max(1, Math.min(pdfDoc.numPages, page));
  if (next === currentPage) return;
  await renderPage(next);
}

async function renderPage(pageNumber, auto = true) {
  if (!pdfDoc) return;
  translationRun++;
  currentPage = Math.max(1, Math.min(pdfDoc.numPages, pageNumber));
  $('page-input').value = currentPage;
  const page = await pdfDoc.getPage(currentPage);
  const viewport = page.getViewport({ scale });
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = $('pdf-canvas');
  canvas.width = Math.floor(viewport.width * dpr);
  canvas.height = Math.floor(viewport.height * dpr);
  canvas.style.width = `${Math.floor(viewport.width)}px`;
  canvas.style.height = `${Math.floor(viewport.height)}px`;
  if (renderTask) renderTask.cancel();
  renderTask = page.render({ canvasContext: canvas.getContext('2d'), viewport, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined });
  try { await renderTask.promise; } catch (e) { if (e.name !== 'RenderingCancelledException') console.error(e); }
  $('translation-status').textContent = `第 ${currentPage} / ${pdfDoc.numPages} 页`;
  if (auto && $('auto-translate').checked) translatePage(false);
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

function chunkText(text, maxChars = 900) {
  const paragraphs = text.split(/\n+/).map(s => s.trim()).filter(Boolean);
  const chunks = [];
  let current = '';
  for (const paragraph of paragraphs) {
    if (!current) { current = paragraph; continue; }
    if ((current + '\n' + paragraph).length <= maxChars) current += '\n' + paragraph;
    else { chunks.push(current); current = paragraph; }
  }
  if (current) chunks.push(current);
  return chunks.flatMap(chunk => {
    if (chunk.length <= maxChars) return [chunk];
    const parts = [];
    for (let i = 0; i < chunk.length; i += maxChars) parts.push(chunk.slice(i, i + maxChars));
    return parts;
  });
}

async function translatePage(force) {
  if (!pdfDoc) return;
  const run = ++translationRun;
  if (readerMode === 'web') return generateWebPage(force, run);
  const page = await pdfDoc.getPage(currentPage);
  const original = await extractPageText(page);
  if (!original) {
    $('translation-content').innerHTML = '<div class="reader-placeholder">这一页没有可提取的文本层，可能是扫描件或纯图片。</div>';
    return;
  }
  const chunks = chunkText(original);
  translating = true;
  $('translate-page').disabled = true;
  $('translation-status').textContent = '翻译中…';
  $('translation-content').innerHTML = '';
  try {
    let completed = 0;
    let provider = '';
    for (const chunk of chunks) {
      const key = cacheKey(chunk, settings.provider);
      let translated = !force && cache[key] && cache[key].text;
      provider = cache[key] && cache[key].provider || provider;
      if (!translated) {
        const result = await translateText(chunk);
        if (run !== translationRun) return;
        translated = result.text;
        provider = result.provider;
        cache[key] = { text: translated, provider, updatedAt: new Date().toISOString() };
        saveCache();
      }
      if (run !== translationRun) return;
      const block = document.createElement('div');
      block.className = 'translation-block';
      if ($('show-original').checked) {
        const source = document.createElement('div');
        source.className = 'translation-original';
        source.textContent = chunk;
        block.appendChild(source);
      }
      const target = document.createElement('div');
      target.className = 'translation-text';
      target.textContent = translated;
      block.appendChild(target);
      $('translation-content').appendChild(block);
      completed++;
      $('translation-status').textContent = `翻译中 ${completed}/${chunks.length}`;
    }
    if (run !== translationRun) return;
    $('translation-status').textContent = `翻译完成 · ${provider || (settings.provider === 'custom' ? settings.custom.model : '免费 API')}`;
  } catch (e) {
    if (run !== translationRun) return;
    const box = document.createElement('div');
    box.className = 'translation-error';
    box.textContent = '翻译失败：' + e.message + '。可打开「翻译设置」切换自定义大模型 API。';
    $('translation-content').appendChild(box);
    $('translation-status').textContent = '翻译失败';
  } finally {
    if (run === translationRun) {
      translating = false;
      $('translate-page').disabled = false;
    }
  }
}

async function generateWebPage(force, run) {
  const config = settings.custom;
  if (settings.provider !== 'custom' || !config.baseUrl || !config.apiKey || !config.model) {
    $('translation-content').innerHTML = '<div class="translation-error">AI 网页模式需要自定义大模型 API。请打开「翻译设置」，选择「自定义大模型 API」并填写 Base URL、API Key 和模型。</div>';
    $('translation-status').textContent = '需要配置模型';
    return;
  }
  const page = await pdfDoc.getPage(currentPage);
  const original = await extractPageText(page);
  if (!original) {
    $('translation-content').innerHTML = '<div class="reader-placeholder">这一页没有可提取的文本层，无法生成结构化网页。</div>';
    return;
  }
  const key = `web:${doc.id}:${config.model}:${settings.vision ? 1 : 0}:${hashText(original)}`;
  if (!force && cache[key] && cache[key].html) {
    renderWebPage(cache[key].title, cache[key].html);
    $('translation-status').textContent = '已读取本地 AI 网页缓存';
    return;
  }

  translating = true;
  $('translate-page').disabled = true;
  $('translation-status').textContent = 'AI 正在生成本页…';
  $('translation-content').innerHTML = '<div class="reader-placeholder">正在整理标题、段落、表格与技术参数…</div>';
  try {
    const result = await generateWebPageCustom(original, currentPage);
    if (run !== translationRun) return;
    const safeHtml = sanitizeHtml(result.html);
    cache[key] = { title: result.title, html: safeHtml, provider: 'custom', updatedAt: new Date().toISOString() };
    saveCache();
    renderWebPage(result.title, safeHtml);
    $('translation-status').textContent = `AI 网页已生成 · ${config.model}`;
  } catch (e) {
    if (run !== translationRun) return;
    const box = document.createElement('div');
    box.className = 'translation-error';
    box.textContent = 'AI 网页生成失败：' + e.message;
    $('translation-content').replaceChildren(box);
    $('translation-status').textContent = '生成失败';
  } finally {
    if (run === translationRun) {
      translating = false;
      $('translate-page').disabled = false;
    }
  }
}

async function generateWebPageCustom(original, pageNumber) {
  const config = settings.custom;
  let endpoint = config.baseUrl.trim().replace(/\/$/, '');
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
    const canvas = $('pdf-canvas');
    if (canvas && canvas.width && canvas.height) {
      content = [
        { type: 'text', text: prompt + '\n\nAlso use the attached rendered source page image to recover table layout and unclear text.' },
        { type: 'image_url', image_url: { url: canvas.toDataURL('image/png') } }
      ];
    }
  }
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.apiKey}` },
    body: JSON.stringify({
      model: config.model,
      temperature: 0,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content }
      ]
    })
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
  const allowedTags = new Set(['h3','h4','h5','p','ul','ol','li','strong','em','b','i','span','div','br','hr','sub','sup','code','pre','blockquote','table','thead','tbody','tfoot','tr','th','td','caption','colgroup','col','a','img','details','summary']);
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

function renderWebPage(title, html) {
  const root = document.createElement('div');
  root.className = 'web-page';
  const heading = document.createElement('h2');
  heading.textContent = title;
  root.appendChild(heading);
  const body = document.createElement('div');
  body.innerHTML = html;
  root.appendChild(body);
  $('translation-content').replaceChildren(root);
}

async function translateText(text) {
  if (settings.provider === 'custom') return translateCustom(text);
  try {
    return await translateFreeDirect(text);
  } catch (directError) {
    if (!WORKER) throw directError;
  }
  const res = await fetch(`${WORKER}/api/translate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
    cache: 'no-store'
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.message || `HTTP ${res.status}`);
  }
  return res.json();
}

async function translateFreeDirect(text) {
  const errors = [];
  try {
    const url = new URL('https://clients5.google.com/translate_a/t');
    url.searchParams.set('client', 'dict-chrome-ex');
    url.searchParams.set('sl', 'en');
    url.searchParams.set('tl', 'zh-CN');
    url.searchParams.set('q', text);
    const res = await fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' });
    if (!res.ok) throw new Error('Google HTTP ' + res.status);
    const data = await res.json();
    const translated = Array.isArray(data) && typeof data[0] === 'string' ? data.join('').trim() : '';
    if (!translated) throw new Error('Google returned empty text');
    return { text: translated, provider: 'google' };
  } catch (e) { errors.push(e); }

  try {
    const url = new URL('https://api.mymemory.translated.net/get');
    url.searchParams.set('q', text);
    url.searchParams.set('langpair', 'en|zh-CN');
    const res = await fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' });
    if (!res.ok) throw new Error('MyMemory HTTP ' + res.status);
    const data = await res.json();
    if (data.responseStatus !== 200 || data.quotaFinished) throw new Error(data.responseDetails || 'MyMemory quota exhausted');
    const translated = String(data.responseData && data.responseData.translatedText || '').trim();
    if (!translated) throw new Error('MyMemory returned empty text');
    return { text: translated, provider: 'mymemory' };
  } catch (e) { errors.push(e); }

  throw errors[0] || new Error('Free translation providers failed');
}

async function translateCustom(text) {
  const config = settings.custom;
  if (!config.baseUrl || !config.apiKey || !config.model) throw new Error('请完整填写 Base URL、API Key 和模型');
  let endpoint = config.baseUrl.trim().replace(/\/$/, '');
  if (!endpoint.endsWith('/chat/completions')) endpoint += '/chat/completions';
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.apiKey}` },
    body: JSON.stringify({
      model: config.model,
      temperature: 0,
      messages: [
        { role: 'system', content: 'You are a professional technical translator. Translate the user text into Simplified Chinese. Preserve technical terms, equations, component names, and paragraph breaks. Return only the translation.' },
        { role: 'user', content: text }
      ]
    })
  });
  if (!res.ok) throw new Error(`自定义 API HTTP ${res.status}`);
  const data = await res.json();
  const translated = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  if (!translated || !String(translated).trim()) throw new Error('自定义 API 返回了空译文');
  return { text: String(translated).trim(), provider: 'custom' };
}

function syncSettingsForm() {
  $('provider-select').value = settings.provider;
  $('custom-base-url').value = settings.custom.baseUrl;
  $('custom-api-key').value = settings.custom.apiKey;
  $('custom-model').value = settings.custom.model;
  $('custom-vision').checked = settings.vision;
  $('custom-fields').hidden = settings.provider !== 'custom';
}

function openSettings() {
  syncSettingsForm();
  $('settings-modal').hidden = false;
}

function closeSettings() {
  $('settings-modal').hidden = true;
}

function saveSettingsFromForm() {
  settings = {
    provider: $('provider-select').value === 'custom' ? 'custom' : 'free',
    vision: $('custom-vision').checked,
    custom: {
      baseUrl: $('custom-base-url').value.trim(),
      apiKey: $('custom-api-key').value.trim(),
      model: $('custom-model').value.trim()
    }
  };
  saveSettings();
  closeSettings();
  showToast('翻译设置已保存');
  if (pdfDoc) translatePage(true);
}

function showToast(message) {
  const toast = $('reader-toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { toast.hidden = true; }, 2600);
}
