/* Light/dark theme with system default and remembered manual choice. */
(function () {
  'use strict';

  const KEY = 'eeidx.theme';
  const root = document.documentElement;
  const media = window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

  function storedTheme() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }

  function systemTheme() {
    return media && media.matches ? 'dark' : 'light';
  }

  function currentTheme() {
    return root.dataset.theme === 'dark' ? 'dark' : 'light';
  }

  function updateButtons() {
    const dark = currentTheme() === 'dark';
    const label = dark ? '切换到日间模式' : '切换到夜间模式';
    document.querySelectorAll('.theme-toggle').forEach(function (button) {
      button.setAttribute('aria-label', label);
      button.setAttribute('title', label);
      button.setAttribute('aria-pressed', String(dark));
    });
  }

  function applyTheme(theme, persist) {
    root.dataset.theme = theme === 'dark' ? 'dark' : 'light';
    if (persist) {
      try { localStorage.setItem(KEY, root.dataset.theme); } catch (e) {}
    }
    updateButtons();
  }

  function init() {
    const saved = storedTheme();
    applyTheme(saved === 'dark' || saved === 'light' ? saved : systemTheme(), false);

    document.querySelectorAll('.theme-toggle').forEach(function (button) {
      button.addEventListener('click', function () {
        applyTheme(currentTheme() === 'dark' ? 'light' : 'dark', true);
      });
    });

    if (media) {
      const onSystemChange = function (event) {
        if (!storedTheme()) applyTheme(event.matches ? 'dark' : 'light', false);
      };
      if (media.addEventListener) media.addEventListener('change', onSystemChange);
      else if (media.addListener) media.addListener(onSystemChange);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
