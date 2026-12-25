/* Shared translation model settings, background task state, and global toasts. */
(function () {
  'use strict';

  const SETTINGS_KEY = 'eeidx.translator.settings.v1';
  const TASK_PREFIX = 'eeidx.translate.task.';
  const BUNDLED_DOCS = new Set(['SLYT799', 'SLYT638', 'SLYT614', 'SLYT740', 'MT-092']);
  let modal = null;
  let modelOptions = [];
  const taskWindows = new Map();
  const notifiedTasks = new Set();

  function defaults() {
    return { baseUrl: '', apiKey: '', model: '', vision: false };
  }

  function getSettings() {
    try {
      const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
      if (!raw || typeof raw !== 'object') return defaults();
      return {
        baseUrl: String(raw.baseUrl || raw.custom && raw.custom.baseUrl || ''),
        apiKey: String(raw.apiKey || raw.custom && raw.custom.apiKey || ''),
        model: String(raw.model || raw.custom && raw.custom.model || ''),
        vision: !!raw.vision
      };
    } catch (e) { return defaults(); }
  }

  function saveSettings(settings) {
    const value = {
      baseUrl: String(settings.baseUrl || '').trim(),
      apiKey: String(settings.apiKey || '').trim(),
      model: String(settings.model || '').trim(),
      vision: !!settings.vision
    };
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(value)); } catch (e) {}
    window.dispatchEvent(new CustomEvent('eeidx:translator-settings-change', { detail: value }));
    return value;
  }

  function isConfigured() {
    const s = getSettings();
    return !!(s.baseUrl && s.apiKey && s.model);
  }

  function taskKey(id) { return TASK_PREFIX + id; }

  function getTask(id) {
    try { return JSON.parse(localStorage.getItem(taskKey(id)) || 'null'); }
    catch (e) { return null; }
  }

  function saveTask(task) {
    task.updatedAt = new Date().toISOString();
    try { localStorage.setItem(taskKey(task.id), JSON.stringify(task)); } catch (e) {}
    window.dispatchEvent(new CustomEvent('eeidx:translation-task-change', { detail: task }));
    return task;
  }

  function createTask(id) {
    if (!id) return null;
    const existing = getTask(id);
    if (existing && (existing.status === 'queued' || existing.status === 'running')) return existing;
    const settings = getSettings();
    if (existing && existing.status === 'completed' && existing.model === settings.model) return existing;
    const task = {
      id,
      status: 'queued',
      model: settings.model,
      vision: settings.vision,
      totalPages: existing && existing.totalPages || 0,
      completed: existing && existing.model === settings.model && Array.isArray(existing.completed) ? existing.completed : [],
      failed: existing && existing.model === settings.model && Array.isArray(existing.failed) ? existing.failed : [],
      createdAt: existing && existing.createdAt || new Date().toISOString()
    };
    return saveTask(task);
  }

  function updateTask(id, patch) {
    const task = getTask(id) || createTask(id);
    if (!task) return null;
    Object.assign(task, patch || {});
    return saveTask(task);
  }

  function cancelTask(id) {
    const task = getTask(id);
    if (!task) return null;
    const win = taskWindows.get(id);
    if (win && !win.closed) win.close();
    taskWindows.delete(id);
    notifiedTasks.delete(id);
    return updateTask(id, { status: 'cancelled', failed: [] });
  }

  function syncBilingualControls() {
    document.querySelectorAll('[data-bilingual-control]').forEach(el => {
      const id = el.dataset.bilingualControl;
      const task = getTask(id);
      const bundled = el.dataset.bundled === 'true';
      const main = el.querySelector('[data-bilingual-main]');
      const cancel = el.querySelector('[data-bilingual-cancel]');
      if (!main) return;
      let text = '中英对照';
      if (bundled) text = task && task.status === 'completed' ? '查看译文' : '加载译文';
      else if (task) {
        if (task.status === 'queued' || task.status === 'running') text = '翻译中';
        else if (task.status === 'completed') text = '查看译文';
        else if (task.status === 'failed') text = '重试翻译';
        else if (task.status === 'cancelled') text = '重新翻译';
      }
      main.textContent = text;
      if (cancel) cancel.hidden = !(task && (task.status === 'queued' || task.status === 'running'));
    });
  }

  function mountBilingualControl(container, id, href, bundled) {
    if (!container) return;
    container.dataset.bilingualControl = id;
    container.dataset.bundled = bundled ? 'true' : 'false';
    container.hidden = false;
    container.innerHTML = `
      <a class="viewer-bilingual-main" data-bilingual-main data-bilingual-start="${escapeAttr(id)}" href="${escapeAttr(href || '')}">中英对照</a>
      <button type="button" class="viewer-bilingual-cancel" data-bilingual-cancel="${escapeAttr(id)}" hidden>取消翻译</button>`;
    syncBilingualControls();
  }

  function escapeAttr(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function toast(message, type, action) {
    let box = document.getElementById('global-toasts');
    if (!box) {
      box = document.createElement('div');
      box.id = 'global-toasts';
      box.className = 'global-toasts';
      document.body.appendChild(box);
    }
    const item = document.createElement('div');
    item.className = 'global-toast ' + (type || 'success');
    item.setAttribute('role', 'status');
    const text = document.createElement('span');
    text.textContent = message;
    item.appendChild(text);
    if (action && action.href) {
      const link = document.createElement('a');
      link.href = action.href;
      link.textContent = action.label || '打开';
      item.appendChild(link);
    }
    box.appendChild(item);
    setTimeout(() => item.remove(), action ? 8000 : 3600);
  }

  function apiRoot(value) {
    let root = String(value || '').trim().replace(/\/$/, '');
    if (root.endsWith('/chat/completions')) root = root.slice(0, -'/chat/completions'.length);
    if (root.endsWith('/models')) root = root.slice(0, -'/models'.length);
    return root;
  }

  function formSettings() {
    return {
      baseUrl: modal.querySelector('#translator-base-url').value.trim(),
      apiKey: modal.querySelector('#translator-api-key').value.trim(),
      model: modal.querySelector('#translator-model').value.trim(),
      vision: modal.querySelector('#translator-vision').checked
    };
  }

  function setModelStatus(message, type) {
    const el = modal.querySelector('#translator-model-status');
    el.textContent = message || '';
    el.className = 'translator-model-status' + (type ? ' ' + type : '');
  }

  async function fetchModels() {
    const current = formSettings();
    if (!current.baseUrl || !current.apiKey) {
      setModelStatus('请先填写 Base URL 和 API Key', 'error');
      return;
    }
    const button = modal.querySelector('[data-translator-fetch-models]');
    button.disabled = true;
    button.textContent = '获取中…';
    setModelStatus('正在获取模型列表…');
    try {
      const res = await fetch(apiRoot(current.baseUrl) + '/models', {
        headers: { Authorization: `Bearer ${current.apiKey}`, Accept: 'application/json' },
        cache: 'no-store'
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const list = Array.isArray(data.data) ? data.data : Array.isArray(data.models) ? data.models : [];
      const ids = list.map(item => typeof item === 'string' ? item : item && item.id).filter(Boolean);
      if (!ids.length) throw new Error('接口没有返回可用模型');
      modelOptions = ids;
      if (!current.model) modal.querySelector('#translator-model').value = ids[0];
      renderModelList('');
      hideModelList();
      setModelStatus(`已获取 ${ids.length} 个模型`, 'success');
      toast(`模型列表已更新：${ids.length} 个`, 'success');
    } catch (e) {
      setModelStatus('获取失败：' + e.message, 'error');
      toast('获取模型失败：' + e.message, 'error');
    } finally {
      button.disabled = false;
      button.textContent = '获取模型';
    }
  }

  async function testModel() {
    const current = formSettings();
    if (!current.baseUrl || !current.apiKey || !current.model) {
      setModelStatus('请完整填写 Base URL、API Key 和模型', 'error');
      return;
    }
    const button = modal.querySelector('[data-translator-test-model]');
    button.disabled = true;
    button.textContent = '测试中…';
    setModelStatus('正在测试模型…');
    try {
      const endpoint = apiRoot(current.baseUrl) + '/chat/completions';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${current.apiKey}` },
        body: JSON.stringify({
          model: current.model,
          temperature: 0,
          messages: [{ role: 'user', content: 'Reply with OK only.' }]
        }),
        cache: 'no-store',
        signal: AbortSignal.timeout(60000)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const reply = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
      if (!reply) throw new Error('接口未返回消息内容');
      setModelStatus(`测试成功：${String(reply).trim().slice(0, 80)}`, 'success');
      toast('模型测试成功', 'success');
    } catch (e) {
      setModelStatus('测试失败：' + e.message, 'error');
      toast('模型测试失败：' + e.message, 'error');
    } finally {
      button.disabled = false;
      button.textContent = '测试模型';
    }
  }

  function renderModelList(filter) {
    const list = modal.querySelector('#translator-model-list');
    const query = String(filter || '').toLowerCase();
    const matches = modelOptions.filter(id => !query || id.toLowerCase().includes(query));
    list.innerHTML = '';
    if (!modelOptions.length) {
      const empty = document.createElement('div');
      empty.className = 'translator-model-empty';
      empty.textContent = '请先点击「获取模型」';
      list.appendChild(empty);
    } else if (!matches.length) {
      const empty = document.createElement('div');
      empty.className = 'translator-model-empty';
      empty.textContent = '没有匹配的模型';
      list.appendChild(empty);
    } else {
      matches.forEach(id => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'translator-model-option';
        item.textContent = id;
        item.addEventListener('click', () => {
          modal.querySelector('#translator-model').value = id;
          hideModelList();
          setModelStatus(`已选择模型：${id}`, 'success');
        });
        list.appendChild(item);
      });
    }
    list.hidden = false;
  }

  function toggleModelList() {
    const list = modal.querySelector('#translator-model-list');
    if (list.hidden) renderModelList('');
    else hideModelList();
  }

  function hideModelList() {
    const list = modal.querySelector('#translator-model-list');
    if (list) list.hidden = true;
  }

  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'translator-settings-modal';
    modal.className = 'translator-modal';
    modal.hidden = true;
    modal.innerHTML = `
      <div class="translator-dialog" role="dialog" aria-modal="true" aria-labelledby="translator-settings-title">
        <header>
          <div><span class="translator-eyebrow">Translation API</span><h2 id="translator-settings-title">翻译模型设置</h2></div>
          <button type="button" data-translator-close aria-label="关闭">×</button>
        </header>
        <div class="translator-body">
          <p class="translator-help">填写任意 OpenAI 兼容的大模型接口。配置只保存在当前浏览器，点击「中英对照」后会创建后台翻译任务。</p>
          <label class="translator-field">API Base URL
            <input id="translator-base-url" type="url" placeholder="https://api.openai.com/v1" autocomplete="off">
          </label>
          <label class="translator-field">API Key
            <input id="translator-api-key" type="password" placeholder="sk-..." autocomplete="off">
          </label>
          <div class="translator-field">
            <span>模型</span>
            <div class="translator-model-row">
              <div class="translator-model-input">
                <input id="translator-model" type="text" placeholder="gpt-4o-mini / deepseek-chat / ..." autocomplete="off">
                <button type="button" data-translator-toggle-models aria-label="展开模型列表">▾</button>
              </div>
              <button type="button" data-translator-fetch-models>获取模型</button>
              <button type="button" data-translator-test-model>测试模型</button>
            </div>
            <div id="translator-model-list" class="translator-model-list" hidden></div>
            <div id="translator-model-status" class="translator-model-status"></div>
          </div>
          <label class="translator-check"><input id="translator-vision" type="checkbox"> 发送页面图像（仅视觉模型）</label>
          <p class="translator-help">API Key 不会上传到本站服务器。若接口不允许浏览器跨域，请使用支持 CORS 的服务。</p>
        </div>
        <footer>
          <button type="button" class="translator-primary" data-translator-save>保存设置</button>
          <button type="button" data-translator-close>取消</button>
        </footer>
      </div>`;
    document.body.appendChild(modal);
    modal.addEventListener('click', e => {
      if (e.target.closest('[data-translator-close]')) closeSettings();
      if (e.target.closest('[data-translator-toggle-models]')) toggleModelList();
      if (e.target.closest('[data-translator-fetch-models]')) fetchModels();
      if (e.target.closest('[data-translator-test-model]')) testModel();
      if (e.target.closest('[data-translator-save]')) {
        const settings = saveSettings({
          baseUrl: modal.querySelector('#translator-base-url').value,
          apiKey: modal.querySelector('#translator-api-key').value,
          model: modal.querySelector('#translator-model').value,
          vision: modal.querySelector('#translator-vision').checked
        });
        if (!settings.baseUrl || !settings.apiKey || !settings.model) {
          toast('请完整填写 Base URL、API Key 和模型', 'error');
          return;
        }
        closeSettings();
        toast('翻译模型已保存', 'success');
      }
    });
    modal.addEventListener('input', e => {
      if (e.target.id === 'translator-model' && modelOptions.length) renderModelList(e.target.value);
    });
    return modal;
  }

  function openSettings() {
    const m = ensureModal();
    const settings = getSettings();
    m.querySelector('#translator-base-url').value = settings.baseUrl;
    m.querySelector('#translator-api-key').value = settings.apiKey;
    m.querySelector('#translator-model').value = settings.model;
    m.querySelector('#translator-vision').checked = settings.vision;
    setModelStatus('');
    hideModelList();
    m.hidden = false;
    setTimeout(() => m.querySelector('#translator-base-url').focus(), 30);
  }

  function closeSettings() { if (modal) modal.hidden = true; }

  document.addEventListener('click', e => {
    if (modal && !modal.hidden && !e.target.closest('.translator-model-input') && !e.target.closest('.translator-model-list')) hideModelList();
    if (e.target.closest('[data-translator-settings]')) openSettings();
    const cancel = e.target.closest('[data-bilingual-cancel]');
    if (cancel) {
      cancelTask(cancel.dataset.bilingualCancel);
      toast('已取消翻译', 'success');
      return;
    }
    const start = e.target.closest('[data-bilingual-start]');
    if (!start) return;
    e.preventDefault();
    if (!isConfigured() && !BUNDLED_DOCS.has(start.dataset.bilingualStart)) {
      toast('请先配置翻译模型 API', 'error');
      openSettings();
      return;
    }
    const id = start.dataset.bilingualStart;
    const task = createTask(id);
    if (!task) return;
    if (task.status === 'completed') {
      toast('翻译已完成', 'success', { href: start.href, label: '打开阅读' });
      return;
    }
    const existing = taskWindows.get(id);
    if (existing && !existing.closed) {
      existing.focus();
      toast('翻译任务正在后台进行', 'success');
      return;
    }
    const reader = window.open(start.href, '_blank');
    if (reader) {
      taskWindows.set(id, reader);
      try { reader.blur(); window.focus(); } catch (e) {}
      toast('翻译任务已启动，正在后台处理', 'success');
    } else {
      toast('无法打开后台标签页，请允许浏览器弹窗', 'error');
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !modal || modal.hidden) return;
    const list = modal.querySelector('#translator-model-list');
    if (list && !list.hidden) { hideModelList(); return; }
    closeSettings();
  });

  window.addEventListener('eeidx:translation-task-change', syncBilingualControls);
  syncBilingualControls();

  window.addEventListener('storage', e => {
    if (!e.key || !e.key.startsWith(TASK_PREFIX) || !e.newValue) return;
    let task;
    try { task = JSON.parse(e.newValue); } catch (err) { return; }
    if (!task || !task.id) return;
    syncBilingualControls();
    if (task.status === 'completed' && !notifiedTasks.has(task.id)) {
      notifiedTasks.add(task.id);
      toast(`翻译完成：${task.id}`, 'success', { href: `reader.html?id=${encodeURIComponent(task.id)}`, label: '打开阅读' });
    } else if (task.status === 'failed' && !notifiedTasks.has(task.id)) {
      notifiedTasks.add(task.id);
      toast(`翻译失败：${task.id}`, 'error', { href: `reader.html?id=${encodeURIComponent(task.id)}`, label: '查看原因' });
    } else if (task.status === 'queued' || task.status === 'running') {
      notifiedTasks.delete(task.id);
    }
  });

  window.EEIdxTranslator = {
    getSettings,
    saveSettings,
    isConfigured,
    openSettings,
    closeSettings,
    toast,
    getTask,
    createTask,
    updateTask,
    cancelTask,
    mountBilingualControl,
    syncBilingualControls
  };
})();
