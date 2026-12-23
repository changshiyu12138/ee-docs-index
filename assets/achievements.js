/* 研读成就：由已读记录推导称号、方向/类型/厂商修为与连续研读里程碑。 */
(function () {
  'use strict';

  const STORE_KEY = 'eeidx.achievements.v1';
  const READ_KEY = 'eeidx.read.v1';
  const dataEl = document.getElementById('doc-data');
  const DATA = dataEl ? JSON.parse(dataEl.textContent) : { docs: [], vendors: [] };
  const DOCS = Array.isArray(DATA.docs) ? DATA.docs : [];
  const byUrl = new Map(DOCS.map(d => [d.url, d]));

  const RANKS = [
    { min: 1, title: '初窥门径', seal: '初', description: '读完第一篇，研读之路由此开始。' },
    { min: 5, title: '崭露头角', seal: '锐', description: '开始形成自己的技术阅读脉络。' },
    { min: 15, title: '游刃有余', seal: '熟', description: '常见工程问题已能迅速定位资料。' },
    { min: 30, title: '炉火纯青', seal: '精', description: '阅读不再是任务，而是稳定的工程习惯。' },
    { min: 60, title: '登峰造极', seal: '极', description: '跨领域资料开始融会贯通。' },
    { min: 100, title: '一代宗师', seal: '宗', description: '以百篇文献筑起自己的技术体系。' },
    { min: 200, title: '万卷通神', seal: '神', description: '藏书万卷，终成一家之言。' }
  ];
  const TOPIC_LEVELS = [
    { min: 1, title: '涉猎' },
    { min: 3, title: '熟习' },
    { min: 5, title: '精通' },
    { min: 8, title: '大师' }
  ];
  const TYPE_LEVELS = [
    { min: 1, title: '初识' },
    { min: 5, title: '熟习' },
    { min: 15, title: '精通' },
    { min: 30, title: '大成' }
  ];
  const VENDOR_LEVELS = [
    { min: 1, title: '初识' },
    { min: 10, title: '熟客' },
    { min: 25, title: '专家' }
  ];

  const topicTotals = new Map();
  const typeTotals = new Map();
  const vendorTotals = new Map();
  DOCS.forEach(d => {
    typeTotals.set(d.type || '未分类', (typeTotals.get(d.type || '未分类') || 0) + 1);
    vendorTotals.set(d.vendor || '未分类', (vendorTotals.get(d.vendor || '未分类') || 0) + 1);
    (d.topics || []).forEach(t => topicTotals.set(t, (topicTotals.get(t) || 0) + 1));
  });

  let read = new Set();
  let state = loadState();
  let initialized = false;
  let modal = null;
  let activeTab = 'overview';
  let lastFocus = null;

  function loadState() {
    const fallback = { version: 1, unlockedAt: {}, seen: [], studyDays: [], updatedAt: '' };
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (!raw || typeof raw !== 'object') return fallback;
      return {
        version: 1,
        unlockedAt: raw.unlockedAt && typeof raw.unlockedAt === 'object' ? raw.unlockedAt : {},
        seen: Array.isArray(raw.seen) ? raw.seen.filter(x => typeof x === 'string') : [],
        studyDays: Array.isArray(raw.studyDays) ? raw.studyDays.filter(x => typeof x === 'string') : [],
        updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : ''
      };
    } catch (e) {
      return fallback;
    }
  }

  function saveState() {
    state.studyDays = [...new Set(state.studyDays)].sort();
    state.seen = [...new Set(state.seen)];
    state.updatedAt = new Date().toISOString();
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function loadRead() {
    try { read = new Set(JSON.parse(localStorage.getItem(READ_KEY) || '[]')); }
    catch (e) { read = new Set(); }
  }

  function dateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function shiftDate(key, delta) {
    const [y, m, d] = key.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    date.setDate(date.getDate() + delta);
    return dateKey(date);
  }

  function streakInfo(days) {
    const set = new Set(days);
    if (!set.size) return { current: 0, best: 0 };
    const sorted = [...set].sort();
    let best = 1;
    let run = 1;
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i] === shiftDate(sorted[i - 1], 1)) run++;
      else run = 1;
      best = Math.max(best, run);
    }
    const today = dateKey(new Date());
    let cursor = set.has(today) ? today : shiftDate(today, -1);
    let current = 0;
    while (set.has(cursor)) {
      current++;
      cursor = shiftDate(cursor, -1);
    }
    return { current, best };
  }

  function computeSnapshot() {
    const readDocs = [...read].map(url => byUrl.get(url)).filter(Boolean);
    const topicCounts = new Map();
    const typeCounts = new Map();
    const vendorCounts = new Map();
    readDocs.forEach(d => {
      typeCounts.set(d.type || '未分类', (typeCounts.get(d.type || '未分类') || 0) + 1);
      vendorCounts.set(d.vendor || '未分类', (vendorCounts.get(d.vendor || '未分类') || 0) + 1);
      (d.topics || []).forEach(t => topicCounts.set(t, (topicCounts.get(t) || 0) + 1));
    });
    const streak = streakInfo(state.studyDays);
    const currentRank = [...RANKS].reverse().find(r => readDocs.length >= r.min) || null;
    const nextRank = RANKS.find(r => readDocs.length < r.min) || null;
    return {
      readCount: readDocs.length,
      totalDocs: DOCS.length,
      topicCounts,
      typeCounts,
      vendorCounts,
      uniqueTopics: topicCounts.size,
      uniqueTypes: typeCounts.size,
      uniqueVendors: vendorCounts.size,
      totalTopics: topicTotals.size,
      totalTypes: typeTotals.size,
      totalVendors: vendorTotals.size,
      streak: streak.current,
      bestStreak: streak.best,
      currentRank,
      nextRank
    };
  }

  function uniqueThresholds(total, levels) {
    const result = [];
    levels.forEach(level => {
      const min = Math.min(level.min, total);
      if (min <= 0) return;
      const last = result[result.length - 1];
      if (last && last.min === min) last.title = level.title;
      else result.push({ min, title: level.title });
    });
    return result;
  }

  function buildDefinitions(s) {
    const defs = [];
    RANKS.forEach((r, i) => defs.push({
      id: `rank-${i + 1}`, category: 'rank', title: r.title, seal: r.seal,
      description: r.description, current: s.readCount, target: r.min
    }));

    topicTotals.forEach((total, topic) => {
      TOPIC_LEVELS.forEach((level, i) => defs.push({
        id: `topic-${encodeURIComponent(topic)}-${i + 1}`, category: 'topic', group: topic,
        title: `${topic} · ${level.title}`, description: `在「${topic}」方向累计读完 ${level.min} 篇`,
        current: s.topicCounts.get(topic) || 0, target: level.min
      }));
    });

    typeTotals.forEach((total, type) => {
      uniqueThresholds(total, TYPE_LEVELS).forEach((level, i) => defs.push({
        id: `type-${encodeURIComponent(type)}-${i + 1}`, category: 'type', group: type,
        title: `${type} · ${level.title}`, description: `累计读完 ${level.min} 篇${type}`,
        current: s.typeCounts.get(type) || 0, target: level.min
      }));
    });

    vendorTotals.forEach((total, vendor) => {
      uniqueThresholds(total, VENDOR_LEVELS).forEach((level, i) => defs.push({
        id: `vendor-${encodeURIComponent(vendor)}-${i + 1}`, category: 'vendor', group: vendor,
        title: `${vendor} · ${level.title}`, description: `累计读完 ${level.min} 篇 ${vendor} 文档`,
        current: s.vendorCounts.get(vendor) || 0, target: level.min
      }));
    });

    const milestones = [
      ['first-read', '第一篇', '完成第一次研读', 1, s.readCount],
      ['read-10', '十卷初成', '累计读完 10 篇文档', 10, s.readCount],
      ['read-50', '半百之功', '累计读完 50 篇文档', 50, s.readCount],
      ['read-100', '百卷通识', '累计读完 100 篇文档', 100, s.readCount],
      ['read-200', '二百卷', '累计读完 200 篇文档', 200, s.readCount],
      ['read-500', '五百卷', '累计读完 500 篇文档', 500, s.readCount],
      ['read-all', '万卷归藏', `读完索引内全部 ${s.totalDocs} 篇文档`, s.totalDocs, s.readCount],
      ['all-topics', '诸艺皆通', `每个技术方向至少读 1 篇（${s.totalTopics} 个方向）`, s.totalTopics, s.uniqueTopics],
      ['all-types', '博览群书', `每种文档类型至少读 1 篇（${s.totalTypes} 种类型）`, s.totalTypes, s.uniqueTypes],
      ['all-vendors', '十二家皆涉猎', `12 家厂商均有研读记录`, s.totalVendors, s.uniqueVendors],
      ['streak-3', '三日不辍', '连续研读 3 天', 3, s.bestStreak],
      ['streak-7', '七日之功', '连续研读 7 天', 7, s.bestStreak],
      ['streak-30', '一月精进', '连续研读 30 天', 30, s.bestStreak]
    ];
    milestones.forEach(([id, title, description, target, current]) => defs.push({
      id, category: 'milestone', title, description, target, current
    }));
    return defs.map(def => ({ ...def, unlocked: def.current >= def.target, progress: Math.min(1, def.current / def.target) }));
  }

  function dispatchChange(source) {
    window.dispatchEvent(new CustomEvent('eeidx:achievement-change', { detail: { source: source || 'local' } }));
  }

  function refresh(options) {
    const opts = options || {};
    const wasInitialized = initialized;
    const snapshot = computeSnapshot();
    const defs = buildDefinitions(snapshot);
    const now = new Date().toISOString();
    const seen = new Set(state.seen);
    const fresh = [];
    let changed = false;

    defs.forEach(def => {
      if (!def.unlocked) return;
      if (!state.unlockedAt[def.id]) {
        state.unlockedAt[def.id] = now;
        changed = true;
      }
      if (!seen.has(def.id)) {
        if (!opts.silent && wasInitialized) fresh.push(def);
        seen.add(def.id);
        state.seen.push(def.id);
        changed = true;
      }
    });

    if (changed) saveState();
    updateToggle(snapshot);
    if (modal && !modal.hidden) renderPanel(snapshot, defs);
    if (fresh.length) showToasts(fresh);
    if (changed && wasInitialized && opts.source !== 'cloud') dispatchChange(opts.source || 'local');
    initialized = true;
    return { snapshot, defs };
  }

  function updateToggle(snapshot) {
    const button = document.querySelector('[data-achievement-toggle]');
    if (!button) return;
    const label = snapshot.currentRank ? snapshot.currentRank.title : '研读成就';
    const labelEl = button.querySelector('[data-achievement-label]');
    if (labelEl) labelEl.textContent = label;
    button.setAttribute('aria-label', `打开研读成就：${label}`);
    button.setAttribute('title', `研读成就 · ${label}`);
  }

  function recordStudy() {
    const today = dateKey(new Date());
    if (state.studyDays.includes(today)) return false;
    state.studyDays.push(today);
    saveState();
    refresh({ silent: false, source: 'local' });
    return true;
  }

  function normalizeRemote(remote) {
    if (!remote || typeof remote !== 'object') return { unlockedAt: {}, seen: [], studyDays: [] };
    return {
      unlockedAt: remote.unlockedAt && typeof remote.unlockedAt === 'object' ? remote.unlockedAt : {},
      seen: Array.isArray(remote.seen) ? remote.seen.filter(x => typeof x === 'string') : [],
      studyDays: Array.isArray(remote.studyDays) ? remote.studyDays.filter(x => typeof x === 'string') : []
    };
  }

  function mergeRemote(remote) {
    const incoming = normalizeRemote(remote);
    let changed = false;
    incoming.studyDays.forEach(day => {
      if (!state.studyDays.includes(day)) { state.studyDays.push(day); changed = true; }
    });
    Object.keys(incoming.unlockedAt).forEach(id => {
      const time = incoming.unlockedAt[id];
      if (typeof time !== 'string') return;
      if (!state.unlockedAt[id] || time < state.unlockedAt[id]) {
        state.unlockedAt[id] = time;
        changed = true;
      }
    });
    incoming.seen.forEach(id => {
      if (!state.seen.includes(id)) { state.seen.push(id); changed = true; }
    });
    if (changed) saveState();
    refresh({ silent: true, source: 'cloud' });
    return changed;
  }

  function getSyncData() {
    return {
      version: 1,
      unlockedAt: { ...state.unlockedAt },
      seen: [...state.seen],
      studyDays: [...state.studyDays],
      updatedAt: state.updatedAt
    };
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement('div');
    modal.className = 'achv-modal';
    modal.hidden = true;
    modal.innerHTML = `
      <div class="achv-dialog" role="dialog" aria-modal="true" aria-labelledby="achv-title">
        <header class="achv-header">
          <div><span class="achv-eyebrow">研读修为</span><h2 id="achv-title">成就典籍</h2></div>
          <button type="button" class="achv-close" data-achv-close aria-label="关闭成就面板">×</button>
        </header>
        <div class="achv-hero" id="achv-hero"></div>
        <nav class="achv-tabs" aria-label="成就分类">
          <button type="button" data-achv-tab="overview">总览</button>
          <button type="button" data-achv-tab="topic">方向</button>
          <button type="button" data-achv-tab="type">类型</button>
          <button type="button" data-achv-tab="vendor">厂商</button>
        </nav>
        <div class="achv-content" id="achv-content"></div>
      </div>`;
    document.body.appendChild(modal);
    modal.addEventListener('click', e => {
      if (e.target === modal || e.target.closest('[data-achv-close]')) closePanel();
      const tab = e.target.closest('[data-achv-tab]');
      if (tab) { activeTab = tab.dataset.achvTab; renderPanel(); }
    });
    return modal;
  }

  function openPanel() {
    lastFocus = document.activeElement;
    const m = ensureModal();
    renderPanel();
    m.hidden = false;
    document.body.classList.add('achv-open');
    setTimeout(() => { const close = m.querySelector('[data-achv-close]'); if (close) close.focus(); }, 30);
  }

  function closePanel() {
    if (!modal) return;
    modal.hidden = true;
    document.body.classList.remove('achv-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function renderPanel(snapshot, defs) {
    const m = ensureModal();
    const s = snapshot || computeSnapshot();
    const all = defs || buildDefinitions(s);
    const hero = m.querySelector('#achv-hero');
    const content = m.querySelector('#achv-content');
    const rank = s.currentRank;
    const next = s.nextRank;
    const rankProgress = next ? s.readCount / next.min : 1;
    hero.innerHTML = `
      <div class="achv-rank-seal">${rank ? esc(rank.seal) : '始'}</div>
      <div class="achv-rank-main">
        <span class="achv-eyebrow">当前称号</span>
        <h3>${rank ? esc(rank.title) : '尚未启程'}</h3>
        <p>${rank ? esc(rank.description) : '读完第一篇文档，开启你的研读修为。'}</p>
        <div class="achv-rank-progress"><i style="width:${Math.round(rankProgress * 100)}%"></i></div>
        <span class="achv-rank-next">${next ? `距「${esc(next.title)}」还需 ${Math.max(0, next.min - s.readCount)} 篇` : '已至最高称号'}</span>
      </div>
      <div class="achv-hero-stats">
        <div><b>${s.readCount}</b><span>已读篇数</span></div>
        <div><b>${s.streak}</b><span>连续研读</span></div>
        <div><b>${s.bestStreak}</b><span>最佳连续</span></div>
      </div>`;

    m.querySelectorAll('[data-achv-tab]').forEach(btn => {
      const on = btn.dataset.achvTab === activeTab;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', String(on));
    });

    if (activeTab === 'overview') {
      const milestones = all.filter(d => d.category === 'milestone');
      const recent = Object.keys(state.unlockedAt)
        .sort((a, b) => String(state.unlockedAt[b]).localeCompare(String(state.unlockedAt[a])))
        .slice(0, 6)
        .map(id => all.find(d => d.id === id))
        .filter(Boolean);
      content.innerHTML = `
        <section class="achv-section">
          <div class="achv-section-head"><h3>里程碑</h3><span>${milestones.filter(d => d.unlocked).length} / ${milestones.length} 已解锁</span></div>
          <div class="achv-grid">${milestones.map(d => milestoneCard(d)).join('')}</div>
        </section>
        <section class="achv-section">
          <div class="achv-section-head"><h3>最近解锁</h3><span>按解锁时间</span></div>
          ${recent.length ? `<div class="achv-recent">${recent.map(d => `
            <div class="achv-recent-item"><span>✦</span><div><b>${esc(d.title)}</b><small>${esc(formatUnlockTime(state.unlockedAt[d.id]))}</small></div></div>`).join('')}</div>`
            : '<div class="achv-empty">完成第一篇精读后，这里会记录你的解锁进度。</div>'}
        </section>`;
      return;
    }

    const groups = groupAchievements(all, activeTab, s);
    content.innerHTML = `
      <section class="achv-section">
        <div class="achv-section-head"><h3>${activeTab === 'topic' ? '方向修为' : activeTab === 'type' ? '类型勋章' : '厂商足迹'}</h3><span>${groups.filter(g => g.unlocked).length} / ${groups.length} 已涉猎</span></div>
        <div class="achv-grid achv-grid-groups">${groups.map(groupCard).join('')}</div>
      </section>`;
  }

  function milestoneCard(def) {
    return `<article class="achv-card ${def.unlocked ? 'is-unlocked' : ''}">
      <div class="achv-card-icon">${def.unlocked ? '✦' : '◇'}</div>
      <div class="achv-card-main"><h4>${esc(def.title)}</h4><p>${esc(def.description)}</p>
        <div class="achv-bar"><i style="width:${Math.round(def.progress * 100)}%"></i></div></div>
      <div class="achv-card-count">${def.current}/${def.target}</div>
    </article>`;
  }

  function groupAchievements(defs, category, snapshot) {
    const grouped = new Map();
    defs.filter(d => d.category === category).forEach(d => {
      if (!grouped.has(d.group)) grouped.set(d.group, []);
      grouped.get(d.group).push(d);
    });
    const order = category === 'topic' ? [...topicTotals.keys()] : category === 'type' ? [...typeTotals.keys()] : [...vendorTotals.keys()];
    return order.map(name => {
      const levels = grouped.get(name) || [];
      const achieved = levels.filter(d => d.unlocked);
      const currentLevel = achieved.length ? achieved[achieved.length - 1].title.replace(`${name} · `, '') : '未涉猎';
      const next = levels.find(d => !d.unlocked) || null;
      const current = next ? next.current : (levels.length ? levels[levels.length - 1].current : 0);
      const target = next ? next.target : (levels.length ? levels[levels.length - 1].target : 1);
      return {
        name, currentLevel, nextLevel: next ? next.title.replace(`${name} · `, '') : '已至顶峰',
        current, target, unlocked: achieved.length > 0, complete: !next,
        progress: next ? Math.min(1, current / target) : 1
      };
    });
  }

  function groupCard(group) {
    return `<article class="achv-card achv-group ${group.unlocked ? 'is-unlocked' : ''} ${group.complete ? 'is-complete' : ''}">
      <div class="achv-card-icon">${group.complete ? '✦' : group.unlocked ? '◆' : '◇'}</div>
      <div class="achv-card-main">
        <h4>${esc(group.name)} <span>${esc(group.currentLevel)}</span></h4>
        <p>${group.complete ? '此类别已修至顶峰' : `下一境：${esc(group.nextLevel)}`}</p>
        <div class="achv-bar"><i style="width:${Math.round(group.progress * 100)}%"></i></div>
      </div>
      <div class="achv-card-count">${group.current}/${group.target}</div>
    </article>`;
  }

  function formatUnlockTime(value) {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });
  }

  function showToasts(defs) {
    let box = document.getElementById('achv-toasts');
    if (!box) {
      box = document.createElement('div');
      box.id = 'achv-toasts';
      box.className = 'achv-toasts';
      box.setAttribute('role', 'status');
      document.body.appendChild(box);
    }
    defs.slice(0, 3).forEach(def => {
      const toast = document.createElement('div');
      toast.className = 'achv-toast';
      toast.innerHTML = `<span>✦</span><div><b>解锁成就</b><small>${esc(def.title)}</small></div>`;
      box.appendChild(toast);
      setTimeout(() => toast.remove(), 4600);
    });
  }

  document.addEventListener('click', e => {
    if (e.target.closest('[data-achievement-toggle]')) openPanel();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal && !modal.hidden) closePanel();
  });
  window.addEventListener('eeidx:read-change', e => {
    if (!e.detail || !Array.isArray(e.detail.read)) return;
    read = new Set(e.detail.read);
    refresh({ silent: e.detail.source === 'cloud', source: e.detail.source || 'local' });
  });
  window.addEventListener('storage', e => {
    if (e.key === READ_KEY) { loadRead(); refresh({ silent: true, source: 'local' }); }
    if (e.key === STORE_KEY) { state = loadState(); refresh({ silent: true, source: 'cloud' }); }
  });

  window.EEIdxAchievements = {
    recordStudy,
    getSyncData,
    mergeRemote,
    openPanel,
    refresh: () => refresh({ silent: true, source: 'local' }),
    getSnapshot: computeSnapshot
  };

  function init() {
    loadRead();
    refresh({ silent: true, source: 'local' });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
