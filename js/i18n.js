// Language switching. Georgian is the default; the choice is remembered in localStorage.
(function () {
  const LANGS = ['ka', 'en'];
  let lang = 'ka';
  try {
    const saved = localStorage.getItem('lang');
    if (LANGS.includes(saved)) lang = saved;
  } catch (e) {}
  const params = new URLSearchParams(location.search);
  if (LANGS.includes(params.get('lang'))) lang = params.get('lang');

  const listeners = [];

  function t(key) {
    const dict = window.I18N[lang] || {};
    return key in dict ? dict[key] : window.I18N.ka[key] ?? ''; // empty text stays empty
  }

  function apply(root = document) {
    root.querySelectorAll('[data-i18n]').forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
    root.querySelectorAll('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
    root.querySelectorAll('[data-i18n-title]').forEach((el) => el.setAttribute('title', t(el.dataset.i18nTitle)));
    root.querySelectorAll('[data-i18n-alt]').forEach((el) => el.setAttribute('alt', t(el.dataset.i18nAlt)));
    document.documentElement.lang = lang;
    document.title = t('tabTitle');
  }

  function set(next) {
    if (!LANGS.includes(next) || next === lang) return;
    lang = next;
    try { localStorage.setItem('lang', lang); } catch (e) {}
    apply();
    listeners.forEach((fn) => fn(lang));
  }

  window.I18n = {
    t,
    apply,
    set,
    get lang() { return lang; },
    toggle() { set(lang === 'ka' ? 'en' : 'ka'); },
    onChange(fn) { listeners.push(fn); },
  };
})();
