import * as pdfjsLib from './vendor/pdf.min.mjs';
import {
  STANDALONE_READER_TEMPLATE,
  sha256Hex,
  resolveTranslationMode,
  buildDocumentManifest,
  buildStructuredSystemPrompt,
  buildStructuredUserPrompt,
  chunkTextForMt,
  buildMtUserPrompt,
  plainTextToStructuredHtml,
  validatePageHtml,
  validateDocument,
  sanitizeHtmlFragment,
  buildStandaloneReaderHtml,
  parseStandaloneReaderHtml,
  escapeHtml
} from './datasheet-cn-core.js';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.mjs', import.meta.url).href;

const WORKER = String((window.EEIDX_SYNC_CONFIG || {}).workerUrl || '').replace(/\/$/, '');
const CACHE_KEY = 'eeidx.translation.cache.v2';
const PROMPT_VERSION = 'cn-reader-v2';

const params = new URLSearchParams(location.search);
const docId = params.get('id') || '';
const forceLocal = params.get('local') === '1';
const data = JSON.parse(document.getElementById('doc-data').textContent);
const doc = data.docs.find(d => d.id === docId) || {
  id: docId || 'LOCAL',
  vendor: '本地文档',
  title: '本地 PDF / HTML 阅读与翻译',
  titleZh: '本地 PDF / HTML 阅读与翻译',
  url: '',
  bilingualUrl: ''
};
const $ = id => document.getElementById(id);

let pdfDoc = null;
let task = null;
let running = false;
let translationRun = 0;
let sourceSha256 = '';
let sourceFilename = '';
let manifest = null;
let importedMode = false;
let settings = getSettings();
let cache = loadCache();
let activeMode = resolveTranslationMode(settings.model, settings.translationMode);

const pageTexts = new Map();
const pageCanvases = new Map();
const pageRenderPromises = new Map();
const pageResults = new Map(); // pageNo -> { page, title, html, imageDataUrl, imageSha256 }
const pageQaReports = new Map(); // pageNo -> report

function getSettings() {
  return window.EEIdxTranslator
    ? window.EEIdxTranslator.getSettings()
    : { baseUrl: '', apiKey: '', model: '', vision: false, translationMode: 'auto' };
}

function configured() {
  return !!(settings.baseUrl && settings.apiKey && settings.model);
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

function cacheKey(pageNo, text, mode) {
  return `${PROMPT_VERSION}:${doc.id}:${mode}:${settings.model}:${settings.vision ? 1 : 0}:${pageNo}:${hashText(text)}`;
}

function updateModeBadge() {
  activeMode = resolveTranslationMode(settings.model, settings.translationMode);
  const badge = $('mode-badge');
  if (!badge) return;
  if (importedMode) {
    badge.textContent = '已导入 HTML';
    badge.hidden = false;
    return;
  }
  if (!configured()) {
    badge.hidden = true;
    return;
  }
  badge.textContent = activeMode === 'mt-text' ? '混元/MT 纯文本模式' : '结构化 HTML 模式';
  badge.hidden = false;
}

function bindEvents() {
  $('import-pdf-btn').addEventListener('click', () => $('import-pdf-input').click());
  $('import-html-btn').addEventListener('click', () => $('import-html-input').click());
  $('export-html-btn').addEventListener('click', exportStandaloneHtml);
  $('qa-report-btn').addEventListener('click', openQaModal);
  $('qa-close-btn').addEventListener('click', closeQaModal);
  $('qa-modal').addEventListener('click', e => {
    if (e.target === $('qa-modal')) closeQaModal();
  });
  $('import-pdf-input').addEventListener('change', async e => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (file) await loadLocalPdfFile(file);
  });
  $('import-html-input').addEventListener('change', async e => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (file) await loadLocalHtmlFile(file);
  });
  $('retry-failed').addEventListener('click', () => {
    if (!pdfDoc || !task) return;
    task = window.EEIdxTranslator.updateTask(doc.id, { status: 'queued', failed: [] });
    startTask();
  });
  $('cancel-task-btn').addEventListener('click', () => {
    translationRun++;
    running = false;
    if (window.EEIdxTranslator) task = window.EEIdxTranslator.updateTask(doc.id, { status: 'cancelled' });
    updateProgress();
  });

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
    settings = getSettings();
    updateModeBadge();
    if (pdfDoc && !importedMode && configured() && !running && (!task || task.source !== 'bundled')) {
      startTask();
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('qa-modal').hidden) closeQaModal();
  });

  // Global drag-and-drop support for local PDF or datasheet-cn-reader HTML.
  document.addEventListener('dragover', e => {
    e.preventDefault();
    const dz = document.querySelector('.reader-dropzone');
    if (dz) dz.classList.add('is-dragover');
  });
  document.addEventListener('dragleave', () => {
    const dz = document.querySelector('.reader-dropzone');
    if (dz) dz.classList.remove('is-dragover');
  });
  document.addEventListener('drop', async e => {
    e.preventDefault();
    const dz = document.querySelector('.reader-dropzone');
    if (dz) dz.classList.remove('is-dragover');
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (!file) return;
    if (/\.html?$/i.test(file.name)) await loadLocalHtmlFile(file);
    else if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') await loadLocalPdfFile(file);
    else if (window.EEIdxTranslator) window.EEIdxTranslator.toast('仅支持 .pdf 或 .html 文件', 'error');
  });
}

function initHeader() {
  $('reader-title').textContent = `${doc.titleZh || doc.title} · 中文网页阅读版`;
  $('reader-subtitle').textContent = `${doc.id} · ${doc.vendor} · 基于 datasheet-cn-reader 规范（左侧原 PDF，右侧结构化中文）`;
  if (doc.url) {
    $('original-link').href = doc.url;
    $('original-link').hidden = false;
  } else {
    $('original-link').hidden = true;
  }
  document.title = `${doc.titleZh || doc.title} · 中英对照`;
  updateModeBadge();
}

async function initReader() {
  initHeader();
  bindEvents();

  if (doc.translatedHtmlUrl && !forceLocal) {
    try {
      const res = await fetch(doc.translatedHtmlUrl, { cache: 'no-cache' });
      if (res.ok) {
        await renderImportedHtml(await res.text(), doc.translatedHtmlUrl.split('/').pop());
        return;
      }
    } catch (e) {}
  }

  if (forceLocal || !doc.bilingualUrl) {
    showDropzone(
      doc.gated
        ? '该文档需登录厂商账号下载 PDF，请登录后将原 PDF 下载到本地，再在此处上传翻译。'
        : '该条目链接为官网网页或索引页（非直链 PDF）。你可以上传本地 PDF 自动翻译，或直接导入由 datasheet-cn-reader 生成的离线 HTML。'
    );
    updateProgress();
    return;
  }

  if (!WORKER) {
    showDropzone('Cloudflare Worker 尚未配置，无法代理拉取官网 PDF。你也可以直接上传本地 PDF 或导入离线 HTML。');
    return;
  }

  try {
    const pdfSource = doc.previewUrl || doc.url;
    setStatusText('正在拉取官网 PDF…');
    const res = await fetch(`${WORKER}/api/pdf?id=${encodeURIComponent(doc.id)}&url=${encodeURIComponent(pdfSource)}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(await responseError(res));
    const buffer = await res.arrayBuffer();
    const filename = guessFilename(pdfSource, `${doc.id}.pdf`);
    await loadPdfBuffer(buffer, filename);
  } catch (e) {
    showDropzone(`拉取官网 PDF 失败：${e.message}。你可以点击「选择本地 PDF」手动上传，或直接导入由 datasheet-cn-reader 生成的 HTML。`);
  }
}

function guessFilename(url, fallback) {
  try {
    const seg = new URL(url).pathname.split('/').filter(Boolean).pop();
    if (seg && /\.pdf$/i.test(seg)) return seg;
  } catch (e) {}
  return fallback;
}

async function loadLocalPdfFile(file) {
  try {
    setStatusText(`正在读取本地 PDF：${file.name}…`);
    const buffer = await file.arrayBuffer();
    await loadPdfBuffer(buffer, file.name);
  } catch (e) {
    showMessage('本地 PDF 加载失败', e.message);
  }
}

async function loadLocalHtmlFile(file) {
  try {
    const html = await file.text();
    await renderImportedHtml(html, file.name);
  } catch (e) {
    showMessage('HTML 导入失败', e.message);
  }
}

async function renderImportedHtml(htmlString, filename) {
  translationRun++;
  running = false;
  importedMode = true;
  pdfDoc = null;
  pageResults.clear();
  pageQaReports.clear();

  const parsed = parseStandaloneReaderHtml(htmlString);
  if (!parsed.pages.length) {
    throw new Error('未在 HTML 中检测到 datasheet-cn-reader 的 section.page-card 页面结构');
  }
  sourceFilename = filename || 'imported.html';
  sourceSha256 = parsed.sourceSha256 || '';
  manifest = null;

  $('reader-message').hidden = true;
  $('reader-title').textContent = parsed.title || `${doc.titleZh || doc.title}`;
  $('reader-subtitle').textContent = `${doc.id} · 导入自 ${sourceFilename}${sourceSha256 ? ` · SHA-256: ${sourceSha256.slice(0, 12)}…` : ''}`;
  $('export-html-btn').hidden = false;
  updateModeBadge();

  const root = $('reader-pages');
  root.innerHTML = '';
  const nav = $('page-nav');
  nav.innerHTML = '';

  for (const page of parsed.pages) {
    const pageNo = page.page;
    const card = createPageCard(pageNo, {
      useImage: true,
      imageDataUrl: page.imageDataUrl,
      alt: `${sourceFilename} 第 ${pageNo} 页`
    });
    root.appendChild(card);

    const link = document.createElement('a');
    link.href = `#p${pageNo}`;
    link.textContent = pageNo;
    link.dataset.page = pageNo;
    link.className = 'done';
    link.addEventListener('click', e => {
      e.preventDefault();
      card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    nav.appendChild(link);

    const safeHtml = sanitizeHtmlFragment(page.html);
    pageResults.set(pageNo, {
      page: pageNo,
      title: page.title,
      html: safeHtml,
      imageDataUrl: page.imageDataUrl || '',
      imageSha256: page.imageSha256 || ''
    });
    renderWebPage(pageNo, page.title, safeHtml);
    const qa = validatePageHtml({ pageNo, manifestPage: null, html: safeHtml });
    pageQaReports.set(pageNo, qa);
    updatePageQaBadge(pageNo, qa);
  }

  appendFooter(parsed.pages.length);
  if (window.EEIdxTranslator) {
    task = window.EEIdxTranslator.updateTask(doc.id, {
      status: 'completed',
      source: 'imported-html',
      totalPages: parsed.pages.length,
      completed: parsed.pages.map(p => p.page),
      failed: []
    });
  }
  $('task-count').textContent = `${parsed.pages.length} / ${parsed.pages.length}`;
  $('task-progress').style.width = '100%';
  setStatusText('已加载 HTML 阅读版');
  updateDocumentQaButton();
}

async function loadPdfBuffer(buffer, filename) {
  translationRun++;
  running = false;
  importedMode = false;
  pageTexts.clear();
  pageCanvases.clear();
  pageRenderPromises.clear();
  pageResults.clear();
  pageQaReports.clear();

  sourceFilename = filename || `${doc.id}.pdf`;
  sourceSha256 = await sha256Hex(buffer);
  pdfDoc = await pdfjsLib.getDocument({ data: new Uint8Array(buffer), useSystemFonts: true }).promise;

  $('reader-message').hidden = true;
  $('export-html-btn').hidden = false;
  $('reader-subtitle').textContent = `${doc.id} · ${sourceFilename} · SHA-256: ${sourceSha256.slice(0, 12)}… · ${pdfDoc.numPages} 页`;

  buildCards();
  buildNav();

  setStatusText('正在提取 PDF 文本并生成校验清单…');
  const manifestPages = [];
  for (let pageNo = 1; pageNo <= pdfDoc.numPages; pageNo++) {
    const page = await pdfDoc.getPage(pageNo);
    const text = await extractPageText(page);
    pageTexts.set(pageNo, text);
    manifestPages.push({ page: pageNo, text, imageSha256: '' });
  }
  manifest = buildDocumentManifest({
    sourceFilename,
    sourceSha256,
    pages: manifestPages
  });

  // Start rendering page images progressively in the background without blocking translation!
  renderCanvasesInBackground();

  const bundledLoaded = await loadBundledTranslation();
  if (!bundledLoaded) {
    restoreCachedPages();
    if (window.EEIdxTranslator) {
      task = window.EEIdxTranslator.getTask(doc.id);
      if (!task && configured()) task = window.EEIdxTranslator.createTask(doc.id);
      if (task) task = window.EEIdxTranslator.updateTask(doc.id, { totalPages: pdfDoc.numPages });
    }
    updateProgress();
    if (configured()) {
      if (!task || task.status !== 'completed') await startTask();
    } else {
      showMessage('请先配置翻译模型 API', '点击右上角「翻译设置」，可一键选用腾讯混元预设或填写任意 OpenAI 兼容接口。保存后会自动开始翻译。');
      updateProgress();
    }
  }
}

async function loadBundledTranslation() {
  if (!doc.bundledBilingual) return false;
  try {
    const res = await fetch(`data/bilingual/${encodeURIComponent(doc.id)}.json?v=ai-1`, { cache: 'no-cache' });
    if (!res.ok) return false;
    const bundled = await res.json();
    if (!bundled || bundled.id !== doc.id || !Array.isArray(bundled.pages) || bundled.pages.length !== pdfDoc.numPages) return false;
    const pages = new Map(bundled.pages.map(item => [Number(item.page), item]));
    for (let pageNo = 1; pageNo <= pdfDoc.numPages; pageNo++) {
      const item = pages.get(pageNo);
      if (!item || typeof item.html !== 'string' || !item.html.trim()) return false;
    }
    for (let pageNo = 1; pageNo <= pdfDoc.numPages; pageNo++) {
      const item = pages.get(pageNo);
      const safeHtml = sanitizeHtmlFragment(item.html);
      const pageTitle = String(item.title || `第 ${pageNo} 页`);
      renderWebPage(pageNo, pageTitle, safeHtml);
      pageResults.set(pageNo, { page: pageNo, title: pageTitle, html: safeHtml });
      const mp = manifest ? manifest.pages.find(p => p.page === pageNo) : null;
      const qa = validatePageHtml({ pageNo, manifestPage: mp, html: safeHtml });
      pageQaReports.set(pageNo, qa);
      updatePageQaBadge(pageNo, qa);
    }
    if (window.EEIdxTranslator) {
      task = window.EEIdxTranslator.updateTask(doc.id, {
        status: 'completed',
        source: 'bundled',
        model: 'ai-bundled',
        vision: false,
        totalPages: pdfDoc.numPages,
        completed: Array.from({ length: pdfDoc.numPages }, (_, i) => i + 1),
        failed: []
      });
    }
    updateProgress();
    updateDocumentQaButton();
    return true;
  } catch (e) {
    return false;
  }
}

async function responseError(res) {
  try {
    const body = await res.json();
    return body.message || `HTTP ${res.status}`;
  } catch (e) { return `HTTP ${res.status}`; }
}

function createPageCard(pageNo, opts = {}) {
  const card = document.createElement('section');
  card.className = 'page-card';
  card.id = `p${pageNo}`;
  card.dataset.sourcePage = pageNo;

  const sourceVisual = opts.useImage
    ? (opts.imageDataUrl
      ? `<img class="source-page" data-source-image="${pageNo}" src="${opts.imageDataUrl}" alt="${escapeHtml(opts.alt || `第 ${pageNo} 页`)}">`
      : `<div class="note">原图未嵌入（请对照源 PDF 第 ${pageNo} 页）</div>`)
    : `<canvas class="source-canvas"></canvas>`;

  card.innerHTML = `
    <header class="page-title">
      <span class="page-no">第 ${pageNo} 页</span>
      <h2>等待翻译</h2>
      <button type="button" class="page-qa-badge" data-qa-page="${pageNo}" hidden>QA</button>
    </header>
    <div class="page-grid">
      <figure class="source-wrap">
        ${sourceVisual}
        <figcaption>原始手册第 ${pageNo} 页</figcaption>
      </figure>
      <article class="translation" data-translation-page="${pageNo}"><div class="page-state pending"><span>等待后台翻译…</span></div></article>
    </div>`;

  card.querySelector('.page-qa-badge').addEventListener('click', () => openQaModal(pageNo));
  return card;
}

function appendFooter(pageCount) {
  const root = $('reader-pages');
  const footer = document.createElement('div');
  footer.className = 'reader-footer';
  footer.textContent = `共 ${pageCount} 页 · 参数、型号、引脚、符号、数值、单位和测试条件以源 PDF 为准 · 规范来源：datasheet-cn-reader (MIT)`;
  root.appendChild(footer);
}

function buildCards() {
  const root = $('reader-pages');
  root.innerHTML = '';
  for (let pageNo = 1; pageNo <= pdfDoc.numPages; pageNo++) {
    root.appendChild(createPageCard(pageNo));
  }
  appendFooter(pdfDoc.numPages);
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
      const target = document.getElementById(`p${pageNo}`);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    nav.appendChild(link);
  }
}

function renderPageCanvas(pageNo) {
  if (pageCanvases.has(pageNo)) return Promise.resolve(pageCanvases.get(pageNo));
  if (pageRenderPromises.has(pageNo)) return pageRenderPromises.get(pageNo);

  const p = (async () => {
    const page = await pdfDoc.getPage(pageNo);
    const viewport = page.getViewport({ scale: 1.25 });
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const canvas = document.querySelector(`#p${pageNo} .source-canvas`);
    if (!canvas) return null;
    canvas.width = Math.floor(viewport.width * dpr);
    canvas.height = Math.floor(viewport.height * dpr);
    await page.render({
      canvasContext: canvas.getContext('2d'),
      viewport,
      transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined
    }).promise;
    pageCanvases.set(pageNo, canvas);
    return canvas;
  })();

  pageRenderPromises.set(pageNo, p);
  return p;
}

async function renderCanvasesInBackground() {
  const localDoc = pdfDoc;
  if (!localDoc) return;
  for (let pageNo = 1; pageNo <= localDoc.numPages; pageNo++) {
    if (pdfDoc !== localDoc) return;
    await renderPageCanvas(pageNo);
    await new Promise(resolve => setTimeout(resolve, 0));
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
  const mode = resolveTranslationMode(settings.model, settings.translationMode);
  for (let pageNo = 1; pageNo <= pdfDoc.numPages; pageNo++) {
    const text = pageTexts.get(pageNo) || '';
    const key = cacheKey(pageNo, text, mode);
    if (cache[key] && cache[key].html) {
      const safeHtml = sanitizeHtmlFragment(cache[key].html);
      const pageTitle = cache[key].title || `第 ${pageNo} 页`;
      renderWebPage(pageNo, pageTitle, safeHtml);
      pageResults.set(pageNo, { page: pageNo, title: pageTitle, html: safeHtml });
      const mp = manifest ? manifest.pages.find(p => p.page === pageNo) : null;
      const qa = validatePageHtml({ pageNo, manifestPage: mp, html: safeHtml });
      pageQaReports.set(pageNo, qa);
      updatePageQaBadge(pageNo, qa);
      if (window.EEIdxTranslator && task && !task.completed.includes(pageNo)) {
        task = window.EEIdxTranslator.updateTask(doc.id, { completed: [...task.completed, pageNo] });
      }
    }
  }
  updateProgress();
  updateDocumentQaButton();
}

async function startTask() {
  if (!pdfDoc || running || !configured()) return;
  const runId = ++translationRun;
  running = true;
  const mode = resolveTranslationMode(settings.model, settings.translationMode);
  updateModeBadge();
  task = window.EEIdxTranslator.updateTask(doc.id, {
    status: 'running',
    model: settings.model,
    translationMode: mode,
    totalPages: pdfDoc.numPages
  });
  updateProgress();
  try {
    for (let pageNo = 1; pageNo <= pdfDoc.numPages; pageNo++) {
      if (runId !== translationRun || task.status === 'cancelled') return;
      const text = pageTexts.get(pageNo) || '';
      const key = cacheKey(pageNo, text, mode);
      if (cache[key] && cache[key].html) {
        const safeHtml = sanitizeHtmlFragment(cache[key].html);
        const pageTitle = cache[key].title || `第 ${pageNo} 页`;
        renderWebPage(pageNo, pageTitle, safeHtml);
        pageResults.set(pageNo, { page: pageNo, title: pageTitle, html: safeHtml });
        const mp = manifest ? manifest.pages.find(p => p.page === pageNo) : null;
        const qa = validatePageHtml({ pageNo, manifestPage: mp, html: safeHtml });
        pageQaReports.set(pageNo, qa);
        updatePageQaBadge(pageNo, qa);
        if (!task.completed.includes(pageNo)) {
          task = window.EEIdxTranslator.updateTask(doc.id, {
            completed: [...new Set([...task.completed, pageNo])].sort((a, b) => a - b)
          });
        }
        updateProgress();
        continue;
      }
      if (task.failed.includes(pageNo)) continue;
      await translatePage(pageNo, mode, runId);
    }
    if (runId !== translationRun || task.status === 'cancelled') return;
    const complete = task.completed.length >= pdfDoc.numPages;
    task = window.EEIdxTranslator.updateTask(doc.id, { status: complete ? 'completed' : 'failed' });
    updateDocumentQaButton();
    if (complete) window.EEIdxTranslator.toast('全部页面翻译完成', 'success');
  } catch (e) {
    if (runId !== translationRun || (task && task.status === 'cancelled')) return;
    task = window.EEIdxTranslator.updateTask(doc.id, { status: 'failed' });
    window.EEIdxTranslator.toast('翻译任务中断：' + e.message, 'error');
  } finally {
    if (runId === translationRun) running = false;
    updateProgress();
  }
}

async function translatePage(pageNo, mode, runId) {
  const card = document.getElementById(`p${pageNo}`);
  const article = card.querySelector('.translation');
  const titleEl = card.querySelector('.page-title h2');
  article.innerHTML = `<div class="page-state"><span class="spinner"></span><span>AI 正在翻译本页（${mode === 'mt-text' ? '混元/MT 模式' : '结构化 HTML 模式'}）…</span></div>`;
  titleEl.textContent = '正在翻译…';
  setNavState(pageNo, 'translating');

  const original = pageTexts.get(pageNo) || '';
  if (!original) {
    const message = '这一页没有可提取的文本层（可能是扫描图片页，请配合视觉模型或外部 OCR）';
    article.innerHTML = `<div class="page-state error"><span>${message}</span></div>`;
    titleEl.textContent = '无文本层';
    task = window.EEIdxTranslator.updateTask(doc.id, { failed: [...new Set([...task.failed, pageNo])] });
    setNavState(pageNo, 'failed');
    updateProgress();
    throw new Error(message);
  }

  try {
    const result = mode === 'mt-text'
      ? await translatePageWithMt(original, pageNo, runId)
      : await translatePageStructured(original, pageNo);
    if (runId !== translationRun || task.status === 'cancelled') return;

    const safeHtml = sanitizeHtmlFragment(result.html);
    const key = cacheKey(pageNo, original, mode);
    cache[key] = {
      title: result.title,
      html: safeHtml,
      provider: mode,
      model: settings.model,
      updatedAt: new Date().toISOString()
    };
    saveCache();

    renderWebPage(pageNo, result.title, safeHtml);
    pageResults.set(pageNo, { page: pageNo, title: result.title, html: safeHtml });

    const mp = manifest ? manifest.pages.find(p => p.page === pageNo) : null;
    const qa = validatePageHtml({ pageNo, manifestPage: mp, html: safeHtml });
    pageQaReports.set(pageNo, qa);
    updatePageQaBadge(pageNo, qa);

    task = window.EEIdxTranslator.updateTask(doc.id, {
      completed: [...new Set([...task.completed, pageNo])].sort((a, b) => a - b),
      failed: task.failed.filter(p => p !== pageNo)
    });
    updateDocumentQaButton();
    updateProgress();
  } catch (e) {
    if (runId !== translationRun || task.status === 'cancelled') return;
    article.innerHTML = `<div class="page-state error"><span>翻译失败：${escapeHtml(e.message)}</span></div>`;
    titleEl.textContent = '翻译失败';
    task = window.EEIdxTranslator.updateTask(doc.id, { failed: [...new Set([...task.failed, pageNo])] });
    setNavState(pageNo, 'failed');
    updateProgress();
    throw e;
  }
}

function chatEndpoint() {
  let endpoint = settings.baseUrl.trim().replace(/\/$/, '');
  if (!endpoint.endsWith('/chat/completions')) endpoint += '/chat/completions';
  return endpoint;
}

async function callChatApi(messages) {
  const res = await fetch(chatEndpoint(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${settings.apiKey}` },
    body: JSON.stringify({
      model: settings.model,
      temperature: 0,
      messages
    }),
    signal: AbortSignal.timeout(180000)
  });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errBody = await res.json();
      const msg = errBody && (errBody.error && errBody.error.message || errBody.message);
      if (msg) detail += `：${msg}`;
    } catch (e) {}
    throw new Error(`模型 API 错误 ${detail}`);
  }
  const body = await res.json();
  const raw = body.choices && body.choices[0] && body.choices[0].message && body.choices[0].message.content;
  if (!raw) throw new Error('模型 API 返回了空内容');
  return String(raw);
}

async function translatePageStructured(original, pageNumber) {
  const mp = manifest ? manifest.pages.find(p => p.page === pageNumber) : null;
  const system = buildStructuredSystemPrompt();
  let imageUrl = '';
  if (settings.vision) {
    const canvas = await renderPageCanvas(pageNumber);
    if (canvas) imageUrl = canvas.toDataURL('image/png');
  }
  const prompt = buildStructuredUserPrompt({
    docTitle: doc.titleZh || doc.title,
    pageNo: pageNumber,
    totalPages: pdfDoc ? pdfDoc.numPages : 0,
    pageKind: mp ? mp.page_kind : 'general',
    sourceText: original,
    hasImage: !!imageUrl
  });
  const content = imageUrl
    ? [
        { type: 'text', text: prompt },
        { type: 'image_url', image_url: { url: imageUrl } }
      ]
    : prompt;

  const raw = await callChatApi([
    { role: 'system', content: system },
    { role: 'user', content }
  ]);
  const parsed = parseGeneratedJson(raw);
  if (!parsed.html || typeof parsed.html !== 'string') throw new Error('模型没有返回有效的 html 字段');
  return { title: String(parsed.title || `第 ${pageNumber} 页`), html: parsed.html };
}

async function translatePageWithMt(original, pageNumber, runId) {
  const chunks = chunkTextForMt(original, 1800);
  const translatedParts = [];
  for (const chunk of chunks) {
    if (runId !== translationRun || task.status === 'cancelled') {
      throw new Error('已取消');
    }
    // Dedicated MT models (e.g. hunyuan-translation / HY-MT) must NOT receive a system role message.
    const raw = await callChatApi([
      { role: 'user', content: buildMtUserPrompt(chunk) }
    ]);
    translatedParts.push(raw.trim());
  }
  return plainTextToStructuredHtml(translatedParts.join('\n\n'), pageNumber);
}

function parseGeneratedJson(raw) {
  let text = raw.trim();
  if (text.startsWith('```')) text = text.replace(/^```(?:json)?\s*/i, '').replace(/```$/, '').trim();
  try { return JSON.parse(text); } catch (e) {}
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start >= 0 && end > start) return JSON.parse(text.slice(start, end + 1));
  throw new Error('模型输出不是有效 JSON（如果使用的是混元翻译/HY-MT 模型，请在「翻译设置」里切换为「专用翻译模型模式」）');
}

function renderWebPage(pageNo, title, html) {
  const card = document.getElementById(`p${pageNo}`);
  if (!card) return;
  card.querySelector('.page-title h2').textContent = title;
  const article = card.querySelector('.translation');
  article.innerHTML = '';
  const body = document.createElement('div');
  body.innerHTML = html;
  article.appendChild(body);
}

function updatePageQaBadge(pageNo, qa) {
  const card = document.getElementById(`p${pageNo}`);
  if (!card || !qa) return;
  const badge = card.querySelector('.page-qa-badge');
  badge.hidden = false;
  badge.className = `page-qa-badge ${qa.status}`;
  if (qa.status === 'failed') badge.textContent = `QA ${qa.critical_count} 项待修`;
  else if (qa.status === 'warning') badge.textContent = `QA ${qa.warning_count} 条提醒`;
  else badge.textContent = 'QA 通过';
  setNavState(pageNo, qa.status === 'failed' ? 'failed' : (qa.status === 'warning' ? 'warning' : 'done'));
}

function getDocumentQaReport() {
  const pages = [...pageResults.values()].sort((a, b) => a.page - b.page);
  if (manifest) return validateDocument({ manifest, pages });
  const issues = [];
  const pageReports = [];
  for (const p of pages) {
    const r = pageQaReports.get(p.page) || validatePageHtml({ pageNo: p.page, manifestPage: null, html: p.html });
    pageReports.push(r);
    issues.push(...r.issues);
  }
  const critical = issues.filter(i => i.severity === 'critical').length;
  const warnings = issues.filter(i => i.severity === 'warning').length;
  const infos = issues.filter(i => i.severity === 'info').length;
  return {
    status: critical ? 'failed' : 'passed',
    source_sha256: sourceSha256,
    pdf_pages: pages.length,
    html_pages: pages.length,
    critical_error_count: critical,
    warning_count: warnings,
    info_count: infos,
    pages: pageReports,
    issues
  };
}

function updateDocumentQaButton() {
  const btn = $('qa-report-btn');
  if (!btn) return;
  if (!pageResults.size) {
    btn.hidden = true;
    return;
  }
  const report = getDocumentQaReport();
  btn.hidden = false;
  btn.className = 'reader-qa-btn ' + (report.critical_error_count ? 'failed' : (report.warning_count ? 'warning' : 'passed'));
  if (report.critical_error_count) btn.textContent = `QA 失败 (${report.critical_error_count})`;
  else if (report.warning_count) btn.textContent = `QA 通过 (${report.warning_count} 提醒)`;
  else btn.textContent = 'QA 全部通过';
}

function openQaModal(focusPage) {
  const report = getDocumentQaReport();
  const body = $('qa-body');
  const filtered = typeof focusPage === 'number'
    ? report.issues.filter(i => i.page === focusPage)
    : report.issues;
  const title = typeof focusPage === 'number'
    ? `第 ${focusPage} 页质量核验`
    : '整份文档质量核验报告';
  $('qa-dialog-title').textContent = title;

  let html = `
    <div class="qa-summary">
      <span class="qa-stat">状态：<strong>${report.status === 'passed' ? '通过' : '未通过（fail-closed）'}</strong></span>
      <span class="qa-stat">严重问题：<strong>${report.critical_error_count}</strong></span>
      <span class="qa-stat">提醒：<strong>${report.warning_count}</strong></span>
      <span class="qa-stat">已翻译页数：<strong>${report.html_pages}${report.pdf_pages ? ` / ${report.pdf_pages}` : ''}</strong></span>
    </div>`;
  if (sourceSha256) {
    html += `<p class="small" style="font-family:ui-monospace,Menlo,Consolas,monospace;overflow-wrap:anywhere">源 PDF SHA-256：${escapeHtml(sourceSha256)}</p>`;
  }
  if (!filtered.length) {
    html += `<div class="note">未检测到严重错误或提醒。</div>`;
  } else {
    html += filtered.map(item => {
      const loc = item.page ? `第 ${item.page} 页 · ` : '';
      return `<div class="qa-issue ${escapeHtml(item.severity)}"><strong>[${escapeHtml(item.severity.toUpperCase())}]</strong> ${loc}<code>${escapeHtml(item.code)}</code>：${escapeHtml(item.message)}</div>`;
    }).join('');
  }
  body.innerHTML = html;
  $('qa-modal').hidden = false;
}

function closeQaModal() {
  $('qa-modal').hidden = true;
}

async function exportStandaloneHtml() {
  const pages = [...pageResults.values()].sort((a, b) => a.page - b.page);
  if (!pages.length) {
    if (window.EEIdxTranslator) window.EEIdxTranslator.toast('还没有可导出的译文页面', 'error');
    return;
  }
  const btn = $('export-html-btn');
  const oldLabel = btn.textContent;
  btn.disabled = true;
  btn.textContent = '正在打包…';
  try {
    let template = STANDALONE_READER_TEMPLATE;
    try {
      const res = await fetch('assets/datasheet-cn-reader-template.html', { cache: 'no-cache' });
      if (res.ok) template = await res.text();
    } catch (e) {}

    const exportPages = [];
    for (const p of pages) {
      let imageDataUrl = p.imageDataUrl || '';
      let imageSha256 = p.imageSha256 || '';
      if (!imageDataUrl && pdfDoc) {
        const canvas = await renderPageCanvas(p.page);
        if (canvas) {
          imageDataUrl = canvas.toDataURL('image/png');
          const b64 = imageDataUrl.split(',')[1] || '';
          const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
          imageSha256 = await sha256Hex(bin);
        }
      }
      exportPages.push({
        page: p.page,
        title: p.title,
        html: p.html,
        imageDataUrl,
        imageSha256
      });
    }

    const html = buildStandaloneReaderHtml({
      template,
      title: `${doc.titleZh || doc.title} 中文网页阅读版`,
      sourceFilename: sourceFilename || `${doc.id}.pdf`,
      sourceSha256: sourceSha256 || '',
      pages: exportPages
    });
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${doc.id || 'document'}_中文网页阅读版.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    if (window.EEIdxTranslator) window.EEIdxTranslator.toast('已导出兼容 datasheet-cn-reader 的离线 HTML', 'success');
  } catch (e) {
    if (window.EEIdxTranslator) window.EEIdxTranslator.toast('导出失败：' + e.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = oldLabel;
  }
}

function setNavState(pageNo, state) {
  const link = document.querySelector(`#page-nav a[data-page="${pageNo}"]`);
  if (!link) return;
  link.className = state;
}

function setStatusText(text) {
  const el = $('task-status');
  if (el) el.textContent = text;
}

function updateProgress() {
  const total = pdfDoc ? pdfDoc.numPages : pageResults.size;
  const completed = task && Array.isArray(task.completed) ? task.completed.length : pageResults.size;
  const failed = task && Array.isArray(task.failed) ? task.failed.length : 0;
  $('task-count').textContent = `${completed} / ${total}`;
  $('task-progress').style.width = (total ? completed / total * 100 : 0) + '%';
  $('retry-failed').hidden = !failed;
  $('cancel-task-btn').hidden = !(task && (task.status === 'queued' || task.status === 'running'));
  if (!task) {
    setStatusText(configured() ? '等待启动' : '需要配置模型');
    return;
  }
  if (task.status === 'completed') {
    setStatusText(task.source === 'bundled' ? '内置 AI 译文' : (task.source === 'imported-html' ? '已导入 HTML' : '翻译完成'));
  } else if (task.status === 'cancelled') setStatusText('已取消');
  else if (task.status === 'failed') setStatusText(failed ? `失败 ${failed} 页` : '任务已停止');
  else if (task.status === 'running') setStatusText(`后台翻译中 ${completed}/${total}`);
  else setStatusText('任务排队中');

  for (let pageNo = 1; pageNo <= total; pageNo++) {
    const qa = pageQaReports.get(pageNo);
    if (task.failed.includes(pageNo)) setNavState(pageNo, 'failed');
    else if (task.completed.includes(pageNo)) {
      setNavState(pageNo, qa && qa.status === 'failed' ? 'failed' : (qa && qa.status === 'warning' ? 'warning' : 'done'));
    } else setNavState(pageNo, 'pending');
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

function showDropzone(detail) {
  const box = $('reader-message');
  box.hidden = false;
  box.innerHTML = `
    <div class="reader-dropzone">
      <h2>上传本地 PDF 或导入 HTML 阅读版</h2>
      <p>${escapeHtml(detail)}</p>
      <div class="reader-message-actions">
        <button type="button" class="reader-tool-btn" id="dz-pick-pdf">选择本地 PDF</button>
        <button type="button" class="reader-tool-btn" id="dz-pick-html">导入 datasheet-cn-reader HTML</button>
      </div>
    </div>`;
  box.querySelector('#dz-pick-pdf').addEventListener('click', () => $('import-pdf-input').click());
  box.querySelector('#dz-pick-html').addEventListener('click', () => $('import-html-input').click());
}

initReader();
