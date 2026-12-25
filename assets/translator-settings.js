/* Shared translation model settings, background task state, and global toasts. */
(function () {
  'use strict';

  const SETTINGS_KEY = 'eeidx.translator.settings.v1';
  const TASK_PREFIX = 'eeidx.translate.task.';
  let modal = null;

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

  function toast(message, type) {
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
    item.textContent = message;
    box.appendChild(item);
    setTimeout(() => item.remove(), 3600);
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
          <label class="translator-field">模型
            <input id="translator-model" type="text" placeholder="gpt-4o-mini / deepseek-chat / ..." autocomplete="off">
          </label>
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
      if (e.target === modal || e.target.closest('[data-translator-close]')) closeSettings();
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
    return modal;
  }

  function openSettings() {
    const m = ensureModal();
    const settings = getSettings();
    m.querySelector('#translator-base-url').value = settings.baseUrl;
    m.querySelector('#translator-api-key').value = settings.apiKey;
    m.querySelector('#translator-model').value = settings.model;
    m.querySelector('#translator-vision').checked = settings.vision;
    m.hidden = false;
    setTimeout(() => m.querySelector('#translator-base-url').focus(), 30);
  }

  function closeSettings() { if (modal) modal.hidden = true; }

  document.addEventListener('click', e => {
    if (e.target.closest('[data-translator-settings]')) openSettings();
    const start = e.target.closest('[data-bilingual-start]');
    if (!start) return;
    e.preventDefault();
    if (!isConfigured()) {
      toast('请先配置翻译模型 API', 'error');
      openSettings();
      return;
    }
    const id = start.dataset.bilingualStart;
    const task = createTask(id);
    if (!task) return;
    toast(task.status === 'completed' ? '翻译已完成，直接打开阅读器' : '翻译任务已启动，正在后台处理', 'success');
    setTimeout(() => { window.location.href = start.href; }, 900);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal && !modal.hidden) closeSettings();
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
    updateTask
  };
})();
