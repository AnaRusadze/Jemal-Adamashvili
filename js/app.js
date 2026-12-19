// Tab routing (#home, #about, ...: one per .page section), mobile menu, language button.
(function () {
  const ROUTES = [...document.querySelectorAll('.page')].map((p) => p.dataset.page);
  const nav = document.getElementById('nav');
  const menuBtn = document.querySelector('.menu-btn');

  function route() {
    const name = location.hash.slice(1);
    // Unknown address: the first tab in the menu (normally Home).
    const page = ROUTES.includes(name) ? name : (Pages.menu.find((m) => m.show !== false) || { page: 'home' }).page;
    document.querySelectorAll('.page').forEach((p) => { p.hidden = p.dataset.page !== page; });
    document.querySelectorAll('[data-route]').forEach((a) => {
      if (a.dataset.route === page) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    nav.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (page === 'scores') Flipbook.show();
    else Flipbook.hide();
  }

  menuBtn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(open));
  });
  document.querySelector('.lang-btn').addEventListener('click', () => I18n.toggle());

  I18n.apply();
  Videos.render();

  // Music page: chips jump to a category and light up while that category is on screen.
  const chips = [...document.querySelectorAll('#music-chips .chip')];
  const mark = (id) => chips.forEach((c) => c.setAttribute('aria-current', String(c.dataset.target === id)));
  chips.forEach((chip) => chip.addEventListener('click', () => {
    // Land just below the sticky chip bar, whatever its height (it wraps on phones).
    // Use where the bar sits once stuck (its CSS top + its height), not where it is right now.
    const toolbar = document.querySelector('.music-toolbar');
    const bar = parseFloat(getComputedStyle(toolbar).top) + toolbar.offsetHeight;
    const top = document.getElementById(chip.dataset.target).getBoundingClientRect().top;
    window.scrollTo({ top: window.scrollY + top - bar - 16 });
    mark(chip.dataset.target);
  }));
  // The active category is the last one whose heading has passed under the sticky chips.
  function markFromScroll() {
    if (!chips.length || document.getElementById('page-music').hidden) return;
    const toolbar = document.querySelector('.music-toolbar');
    const line = parseFloat(getComputedStyle(toolbar).top) + toolbar.offsetHeight + 40;
    let active = chips[0].dataset.target;
    for (const c of chips) if (document.getElementById(c.dataset.target).getBoundingClientRect().top <= line) active = c.dataset.target;
    // At the very bottom the last category may never reach the line: pick it anyway.
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) active = chips[chips.length - 1].dataset.target;
    mark(active);
  }
  window.addEventListener('scroll', markFromScroll, { passive: true });
  if (chips.length) mark(chips[0].dataset.target);
  window.addEventListener('hashchange', route);
  route();
})();
