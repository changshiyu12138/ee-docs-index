/* GitHub Personal Access Token + private Gist sync for reading progress */
(function () {
  'use strict';

  if ((window.EEIDX_SYNC_CONFIG || {}).workerUrl) return;

  const GIST_DESCRIPTION = 'ee-docs-index-reading-progress';
  const GIST_FILE = 'progress.json';
  const TOKEN_KEY = 'eeidx.github.token';
  const USER_KEY = 'eeidx.github.user';
  const LOCAL_KEY = 'eeidx.read.v1';
  const API = 'https://api.github.com';

  const state = {
    token: '',
    user: null,
    gist: null,
    status: 'local', // local | syncing | synced | error | offline
    busy: false,
    error: ''
  };

  const listeners = new Set();
  let pushTimer = null;
  let modal = null;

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

  function setToken(token) {
    state.token = token || '';
    try {
      if (state.token) sessionStorage.setItem(TOKEN_KEY, state.token);
      else sessionStorage.removeItem(TOKEN_KEY);
    } catch (e) {}
  }
  function getToken() {
    try { return sessionStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; }
  }
  function setUser(user) {
    state.user = user || null;
    try {
      if (state.user) sessionStorage.setItem(USER_KEY, JSON.stringify(state.user));
      else sessionStorage.removeItem(USER_KEY);
    } catch (e) {}
  }
  function getUser() {
    try { return JSON.parse(sessionStorage.getItem(USER_KEY) || 'null'); }
    catch (e) { return null; }
  }

  async function gh(path, options) {
    const opts = options || {};
    const headers = Object.assign({
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ee-docs-index-sync'
    }, opts.headers || {});
    if (state.token) headers.Authorization = 'Bearer ' + state.token;
    const res = await fetch(API + path, {
      method: opts.method || 'GET',
      headers,
      body: opts.body
    });
    if (!res.ok) {
      let msg = res.status + ' ' + res.statusText;
      try {
        const j = await res.json();
        if (j && j.message) msg += ' — ' + j.message;
      } catch (e) {}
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
      const gists = await gh('/gists?per_page=100&page=' + page);
      const hit = gists.find(g => g.description === GIST_DESCRIPTION);
      if (hit) return hit;
      if (!gists || gists.length < 100) break;
    }
    return null;
  }

  async function createGist(read, meta, translator) {
    return gh('/gists', {
      method: 'POST',
      body: JSON.stringify({
        description: GIST_DESCRIPTION,
        public: false,
        files: { [GIST_FILE]: { content: progressContent(read, meta, translator) } }
      })
    });
  }

  async function updateGist(gist, read, meta, translator) {
    return gh('/gists/' + gist.id, {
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
    if (!state.token) return;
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

  async function loginWithToken(rawToken) {
    const token = String(rawToken || '').trim();
    if (!token) { openLoginModal('请输入 GitHub Token'); return; }
    if (state.busy) return;
    state.busy = true;
    state.error = '';
    setToken(token);
    state.status = 'syncing';
    emit();
    openModal('loading');
    try {
      state.user = await gh('/user');
      setUser(state.user);
      await pullRemote();
      state.busy = false;
      closeModal();
      emit();
    } catch (e) {
      setToken('');
      setUser(null);
      state.gist = null;
      state.busy = false;
      state.status = 'local';
      state.error = e.message;
      openModal('error', { message: '登录失败：' + e.message });
      emit();
    }
  }

  function logout() {
    clearTimeout(pushTimer);
    setToken('');
    setUser(null);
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
    const token = getToken();
    if (!token) { emit(); return; }
    setToken(token);
    setUser(getUser());
    state.status = 'syncing';
    emit();
    try {
      if (!state.user) state.user = await gh('/user');
      setUser(state.user);
      await pullRemote();
    } catch (e) {
      state.status = navigator.onLine ? 'error' : 'offline';
      state.error = e.message;
      emit();
    }
  }

  // ---------- UI ----------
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
    if (state.token && state.user) {
      el.innerHTML = `
        <span class="gh-widget">
          <img class="gh-avatar" src="${escapeAttr(state.user.avatar_url || '')}" alt="" referrerpolicy="no-referrer">
          <span class="gh-name">${escapeHtml(state.user.login || 'GitHub')}</span>
          <span class="gh-status ${state.status === 'error' || state.status === 'offline' ? 'is-error' : ''}" title="${escapeAttr(state.error || '')}">${statusText()}</span>
          <button type="button" class="gh-small" data-gh-logout>退出</button>
        </span>`;
    } else {
      el.innerHTML = `<button type="button" class="gh-login" data-gh-login>GitHub 登录同步</button>`;
    }
  }

  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement('div');
    modal.className = 'gh-modal';
    modal.hidden = true;
    modal.innerHTML = `
      <div class="gh-modal-card" role="dialog" aria-modal="true" aria-labelledby="gh-modal-title">
        <button type="button" class="gh-modal-close" data-gh-close aria-label="关闭">×</button>
        <h2 id="gh-modal-title">登录 GitHub 同步已读记录</h2>
        <div class="gh-modal-body"></div>
      </div>`;
    document.body.appendChild(modal);
    modal.addEventListener('click', e => {
      if (e.target === modal || e.target.closest('[data-gh-close]')) closeModal();
    });
    modal.addEventListener('submit', e => {
      if (e.target.id !== 'gh-token-form') return;
      e.preventDefault();
      const input = modal.querySelector('#gh-token');
      if (input) loginWithToken(input.value);
    });
    return modal;
  }

  function openLoginModal(errorMessage) {
    const m = ensureModal();
    const body = m.querySelector('.gh-modal-body');
    body.innerHTML = `
      <p class="gh-muted">粘贴一个有 <strong>gist</strong> 权限的 GitHub Personal Access Token。网站会用它在你的账号下创建一个<strong>私有 Gist</strong>，保存已读记录与研读成就。</p>
      ${errorMessage ? `<p class="gh-error">${escapeHtml(errorMessage)}</p>` : ''}
      <form id="gh-token-form">
        <input id="gh-token" class="gh-token-input" type="password" autocomplete="off" spellcheck="false" placeholder="github_pat_…" aria-label="GitHub Token">
        <div class="gh-modal-actions">
          <button type="submit" class="gh-primary">登录并同步</button>
          <a class="gh-secondary" href="https://github.com/settings/tokens/new?scopes=gist&description=ee-docs-index" target="_blank" rel="noopener">创建 Token ↗</a>
        </div>
      </form>
      <p class="gh-wait">Token 只保存在当前标签页的 sessionStorage 中，不会上传到本站服务器；关闭标签页后需要重新输入。</p>`;
    m.hidden = false;
    setTimeout(() => { const input = modal.querySelector('#gh-token'); if (input) input.focus(); }, 50);
  }

  function openModal(mode, data) {
    const m = ensureModal();
    const body = m.querySelector('.gh-modal-body');
    if (mode === 'loading') {
      body.innerHTML = `<p class="gh-muted">正在验证 GitHub Token 并同步记录…</p><p class="gh-wait"><span class="gh-spinner"></span>请稍候</p>`;
    } else {
      body.innerHTML = `<p class="gh-error">${escapeHtml((data && data.message) || '登录失败，请稍后重试。')}</p>
        <div class="gh-modal-actions"><button type="button" class="gh-primary" data-gh-close>关闭</button></div>`;
    }
    m.hidden = false;
  }
  function closeModal() { if (modal) modal.hidden = true; }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function escapeAttr(s) { return escapeHtml(s); }

  document.addEventListener('click', e => {
    if (e.target.closest('[data-gh-login]')) openLoginModal();
    if (e.target.closest('[data-gh-logout]')) logout();
  });
  window.addEventListener('eeidx:read-change', e => {
    if (e.detail && e.detail.source === 'local' && state.token) pushRead(new Set(e.detail.read));
  });
  window.addEventListener('eeidx:achievement-change', e => {
    if (state.token && (!e.detail || e.detail.source !== 'cloud')) pushRead(getLocalRead());
  });
  window.addEventListener('eeidx:translator-settings-change', e => {
    if (state.token && e.detail && e.detail.source === 'local') pushRead(getLocalRead());
  });
  window.addEventListener('online', () => { if (state.token) pushRead(getLocalRead()); });

  window.EEIdxSync = { state, loginWithToken, logout, syncNow: () => pushRead(getLocalRead()), onChange, getRead: getLocalRead, getMeta: getLocalMeta };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
