/* GitHub OAuth via Cloudflare Worker + private Gist sync. */
(function () {
  'use strict';

  const GIST_DESCRIPTION = 'ee-docs-index-reading-progress';
  const GIST_FILE = 'progress.json';
  const LOCAL_KEY = 'eeidx.read.v1';
  const WORKER = String((window.EEIDX_SYNC_CONFIG || {}).workerUrl || '').replace(/\/$/, '');
  if (!WORKER) return;

  const state = {
    user: null,
    gist: null,
    status: 'local', // local | syncing | synced | error | offline
    busy: false,
    error: ''
  };

  const listeners = new Set();
  let pushTimer = null;

  function emit() {
    listeners.forEach(fn => { try { fn(state); } catch (e) { console.error(e); } });
    renderWidget();
  }
  function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

  function getLocalRead() {
    try { return new Set(JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]')); }
    catch (e) { return new Set(); }
  }
  function setLocalRead(read, source) {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify([...read])); } catch (e) {}
    window.dispatchEvent(new CustomEvent('eeidx:read-change', {
      detail: { read: [...read], source: source || 'local' }
    }));
  }
  function getLocalMeta() {
    try {
      return window.EEIdxAchievements && window.EEIdxAchievements.getSyncData
        ? window.EEIdxAchievements.getSyncData()
        : null;
    } catch (e) { return null; }
  }
  function getLocalTranslator() {
    try {
      return window.EEIdxTranslator && window.EEIdxTranslator.getSyncData
        ? window.EEIdxTranslator.getSyncData()
        : null;
    } catch (e) { return null; }
  }
  function emitAuthChange() {
    window.dispatchEvent(new CustomEvent('eeidx:auth-change', { detail: { user: state.user } }));
  }

  async function api(path, options) {
    if (!WORKER) {
      const err = new Error('同步服务尚未配置');
      err.status = 0;
      throw err;
    }
    const opts = options || {};
    const headers = new Headers(opts.headers || {});
    headers.set('Accept', 'application/json');
    if (opts.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    const res = await fetch(WORKER + path, {
      method: opts.method || 'GET',
      headers,
      body: opts.body,
      credentials: 'include',
      mode: 'cors',
      cache: 'no-store'
    });
    if (!res.ok) {
      let msg = res.status + ' ' + res.statusText;
      try {
        const data = await res.json();
        if (data && data.message) msg += ' — ' + data.message;
      } catch (e) {}
      if (res.status === 401) {
        state.user = null;
        state.gist = null;
      }
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    if (res.status === 204) return null;
    return res.json();
  }

  function progressContent(read, meta, translator) {
    const data = {
      version: 2,
      updatedAt: new Date().toISOString(),
      read: [...read]
    };
    if (meta) data.achievements = meta;
    if (translator) data.translator = translator;
    return JSON.stringify(data, null, 2);
  }

  async function findGist() {
    for (let page = 1; page <= 5; page++) {
      const gists = await api('/api/gists?per_page=100&page=' + page);
      const hit = gists.find(g => g.description === GIST_DESCRIPTION);
      if (hit) return hit;
      if (!gists || gists.length < 100) break;
    }
    return null;
  }

  async function createGist(read, meta, translator) {
    return api('/api/gists', {
      method: 'POST',
      body: JSON.stringify({
        description: GIST_DESCRIPTION,
        public: false,
        files: { [GIST_FILE]: { content: progressContent(read, meta, translator) } }
      })
    });
  }

  async function updateGist(gist, read, meta, translator) {
    return api('/api/gists/' + gist.id, {
      method: 'PATCH',
      body: JSON.stringify({
        files: { [GIST_FILE]: { content: progressContent(read, meta, translator) } }
      })
    });
  }

  function parseGist(gist) {
    const file = gist && gist.files && gist.files[GIST_FILE];
    if (!file || !file.content) return { read: new Set(), achievements: null, translator: null };
    try {
      const data = JSON.parse(file.content);
      return {
        read: new Set(Array.isArray(data.read) ? data.read : []),
        achievements: data.achievements && typeof data.achievements === 'object' ? data.achievements : null,
        translator: data.translator && typeof data.translator === 'object' ? data.translator : null
      };
    } catch (e) { return { read: new Set(), achievements: null, translator: null }; }
  }

  async function pullRemote() {
    state.status = 'syncing';
    emit();
    const gist = await findGist();
    if (gist) {
      state.gist = gist;
      const remote = parseGist(gist);
      setLocalRead(remote.read, 'cloud');
      if (window.EEIdxAchievements && window.EEIdxAchievements.mergeRemote) {
        window.EEIdxAchievements.mergeRemote(remote.achievements);
      }
      if (window.EEIdxTranslator && window.EEIdxTranslator.applyRemoteSettings) {
        window.EEIdxTranslator.applyRemoteSettings(remote.translator, state.user && state.user.login);
      }
    } else {
      state.gist = await createGist(getLocalRead(), getLocalMeta(), getLocalTranslator());
      if (window.EEIdxTranslator && window.EEIdxTranslator.applyRemoteSettings) {
        window.EEIdxTranslator.applyRemoteSettings(null, state.user && state.user.login);
      }
    }
    state.status = 'synced';
    emitAuthChange();
    emit();
  }

  function pushRead(read) {
    if (!state.user) return;
    clearTimeout(pushTimer);
    state.status = 'syncing';
    emit();
    pushTimer = setTimeout(async () => {
      try {
        const meta = getLocalMeta();
        const translator = getLocalTranslator();
        if (!state.gist) state.gist = await findGist();
        if (!state.gist) state.gist = await createGist(read, meta, translator);
        else state.gist = await updateGist(state.gist, read, meta, translator);
        state.status = 'synced';
        state.error = '';
      } catch (e) {
        state.status = navigator.onLine ? 'error' : 'offline';
        state.error = e.message;
        console.error('Gist sync failed:', e);
      }
      emit();
    }, 700);
  }

  function login() {
    if (!WORKER) {
      state.error = '同步服务尚未配置，请先部署 Cloudflare Worker。';
      emit();
      return;
    }
    window.location.href = WORKER + '/auth/start';
  }

  async function logout() {
    clearTimeout(pushTimer);
    try { await api('/auth/logout', { method: 'POST' }); } catch (e) {}
    state.user = null;
    state.gist = null;
    state.status = 'local';
    state.error = '';
    if (window.EEIdxTranslator && window.EEIdxTranslator.clearLocalSettings) {
      window.EEIdxTranslator.clearLocalSettings();
    }
    emitAuthChange();
    emit();
  }

  async function init() {
    try {
      sessionStorage.removeItem('eeidx.github.token');
      sessionStorage.removeItem('eeidx.github.user');
    } catch (e) {}
    const params = new URLSearchParams(location.search);
    const authError = params.get('auth') === 'error'
      ? (params.get('message') || 'GitHub 授权失败')
      : '';
    if (!WORKER) {
      if (authError) { state.error = authError; state.status = 'error'; }
      emit();
      return;
    }
    state.status = 'syncing';
    emit();
    try {
      state.user = await api('/api/me');
      await pullRemote();
    } catch (e) {
      if (e.status === 401) {
        state.user = null;
        state.status = authError ? 'error' : 'local';
        state.error = authError;
      } else {
        state.status = navigator.onLine ? 'error' : 'offline';
        state.error = e.message;
      }
      emit();
    }
  }

  function statusText() {
    if (state.status === 'syncing') return '同步中…';
    if (state.status === 'synced') return '已同步';
    if (state.status === 'error') return '同步失败';
    if (state.status === 'offline') return '离线';
    return '本地记录';
  }

  function renderWidget() {
    const el = document.getElementById('sync-widget');
    if (!el) return;
    if (state.user) {
      el.innerHTML = `
        <span class="gh-widget">
          <img class="gh-avatar" src="${escapeAttr(state.user.avatar_url || '')}" alt="" referrerpolicy="no-referrer">
          <span class="gh-name">${escapeHtml(state.user.login || 'GitHub')}</span>
          <span class="gh-status ${state.status === 'error' || state.status === 'offline' ? 'is-error' : ''}" title="${escapeAttr(state.error || '')}">${statusText()}</span>
          <button type="button" class="gh-small" data-gh-logout>退出</button>
        </span>`;
    } else {
      el.innerHTML = `<button type="button" class="gh-login" data-gh-login title="${escapeAttr(state.error || '')}">GitHub 登录</button>`;
    }
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function escapeAttr(s) { return escapeHtml(s); }

  document.addEventListener('click', e => {
    if (e.target.closest('[data-gh-login]')) login();
    if (e.target.closest('[data-gh-logout]')) logout();
  });
  window.addEventListener('eeidx:read-change', e => {
    if (e.detail && e.detail.source === 'local' && state.user) pushRead(new Set(e.detail.read));
  });
  window.addEventListener('eeidx:achievement-change', e => {
    if (state.user && (!e.detail || e.detail.source !== 'cloud')) pushRead(getLocalRead());
  });
  window.addEventListener('eeidx:translator-settings-change', e => {
    if (state.user && e.detail && e.detail.source === 'local') pushRead(getLocalRead());
  });
  window.addEventListener('online', () => { if (state.user) pushRead(getLocalRead()); });

  window.EEIdxSync = { state, login, logout, syncNow: () => pushRead(getLocalRead()), onChange, getRead: getLocalRead, getMeta: getLocalMeta };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
