(() => {
  const key = 'street-survival-theme';
  const root = document.documentElement;
  let theme = 'light';
  try {
    if (localStorage.getItem(key) === 'dark') theme = 'dark';
  } catch {}
  root.dataset.streetTheme = theme;

  function updateControls() {
    const next = theme === 'dark' ? '浅色' : '深色';
    for (const button of document.querySelectorAll('[data-street-theme-toggle]')) {
      button.setAttribute('aria-label', '切换'+next+'主题');
      button.querySelector('span').textContent = next;
      button.querySelector('i').className = 'fa-solid fa-'+(theme === 'dark' ? 'sun' : 'moon');
    }
  }

  document.addEventListener('DOMContentLoaded', updateControls, {once:true});
  document.addEventListener('click', event => {
    if (!event.target.closest('[data-street-theme-toggle]')) return;
    theme = theme === 'dark' ? 'light' : 'dark';
    root.dataset.streetTheme = theme;
    updateControls();
    try { localStorage.setItem(key, theme) } catch {}
  });
})();
