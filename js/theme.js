// Theme picker in the header. Palettes come from data/themes.json (see js/theme-boot.js).
(function () {
  const btn = document.querySelector('.theme-btn');
  const menu = document.querySelector('.theme-menu');

  function currentId() {
    try { return localStorage.getItem('theme') || Theme.THEMES[0].id; } catch (e) { return Theme.THEMES[0].id; }
  }

  function render() {
    const active = currentId();
    menu.innerHTML = '';
    Theme.THEMES.forEach((th) => {
      const item = document.createElement('button');
      item.className = 'theme-item';
      item.setAttribute('role', 'menuitemradio');
      item.setAttribute('aria-checked', String(th.id === active));
      item.innerHTML =
        '<span class="swatches">' +
        ['bg', 'surface', 'soft', 'text', 'accent'].map((k) => `<i style="background:${th[k]}"></i>`).join('') +
        `</span><span>${th[I18n.lang] || th.en}</span>`;
      item.addEventListener('click', () => {
        Theme.choose(th);
        close();
        render();
      });
      menu.appendChild(item);
    });
  }

  function open() { render(); menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); }
  function close() { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); }

  btn.addEventListener('click', (e) => { e.stopPropagation(); menu.hidden ? open() : close(); });
  document.addEventListener('click', (e) => { if (!menu.contains(e.target)) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  I18n.onChange(render);

  window.ThemePicker = { render };
})();
