// Loads the site's content (JSON files edited through /admin), then starts the page scripts in order.
// Text lives in data/text/<section>.json as { ka: {...}, en: {...} }; field "lead" in home.json
// becomes the key "home.lead". Fields in site.json keep their bare name ("name", "role", ...).
(function () {
  const TEXT_SECTIONS = ['site', 'meta', 'nav', 'ui', 'home', 'about', 'music', 'scores', 'works'];
  const SCRIPTS = [
    'vendor/page-flip.browser.js',
    'js/i18n.js',
    'js/theme.js',
    'js/videos.js',
    'js/flipbook.js',
    'js/app.js',
    'js/dev-palette.js', // dev-only palette tool: remove this line before launch
  ];

  const getJSON = (path) =>
    fetch(path, { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
      return r.json();
    });

  const loadScript = (src) =>
    new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error(`Could not load ${src}`));
      document.body.appendChild(s);
    });

  async function start() {
    // Palettes: applied as soon as they arrive; a failure keeps the built-in default.
    getJSON('data/themes.json').then((d) => window.Theme && Theme.setThemes(d.themes)).catch(console.error);

    const [texts, videos, scores] = await Promise.all([
      Promise.all(TEXT_SECTIONS.map((s) => getJSON(`data/text/${s}.json`))),
      getJSON('data/videos.json'),
      getJSON('data/scores.json'),
    ]);

    const dict = { ka: {}, en: {} };
    texts.forEach((file, i) => {
      const section = TEXT_SECTIONS[i];
      for (const lang of ['ka', 'en']) {
        for (const [field, value] of Object.entries(file[lang] || {})) {
          if (value == null || value === '') continue; // empty English falls back to Georgian
          dict[lang][section === 'site' ? field : `${section}.${field}`] = value;
        }
      }
    });
    window.I18N = dict;
    window.VIDEOS = videos;
    window.SCORES = scores;

    for (const src of SCRIPTS) await loadScript(src);
  }

  start().catch((err) => {
    console.error(err);
    const note = document.createElement('p');
    note.style.cssText = 'margin:2rem;padding:1rem;border:1px solid currentColor';
    note.textContent = location.protocol === 'file:'
      ? 'Open this site through a web server (see README: python3 tools/serve.py).'
      : 'The page content could not be loaded. Please reload.';
    document.querySelector('main')?.prepend(note) || document.body.prepend(note);
  });
})();
