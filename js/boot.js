// Loads the site's content (JSON files edited through /admin), then starts the page scripts in order.
//
// Each tab has its own file in data/content/<tab>.json. Every translatable text in it is a pair
// { "ka": "...", "en": "..." }; the pair at about.json → facts[0].label gets the translation key
// "about.facts.0.label". Pairs in site.json keep a bare key ("name", "role", ...). An empty English
// text falls back to Georgian. Lists (paragraphs, facts, photos, ...) are turned into HTML by js/pages.js.
(function () {
  const CONTENT = ['site', 'menu', 'home', 'about', 'music', 'scores', 'works', 'gallery'];
  const SCRIPTS = [
    'vendor/page-flip.browser.js',
    'js/i18n.js',
    'js/pages.js',
    'js/theme.js',
    'js/videos.js',
    'js/flipbook.js',
    'js/gallery.js',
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

  const isPair = (v) => v && typeof v === 'object' && !Array.isArray(v) && 'ka' in v &&
    Object.keys(v).every((k) => k === 'ka' || k === 'en');

  // Walk a content file and put every { ka, en } pair into the dictionary under its path.
  function flatten(value, key, dict) {
    if (isPair(value)) {
      for (const lang of ['ka', 'en']) if (value[lang]) dict[lang][key] = value[lang];
    } else if (value && typeof value === 'object') {
      for (const [k, v] of Object.entries(value)) flatten(v, key ? `${key}.${k}` : k, dict);
    }
  }

  async function start() {
    // Palettes: applied as soon as they arrive; a failure keeps the built-in default.
    getJSON('data/themes.json').then((d) => window.Theme && Theme.setThemes(d.themes)).catch(console.error);

    const [files, videos, scores] = await Promise.all([
      Promise.all(CONTENT.map((s) => getJSON(`data/content/${s}.json`))),
      getJSON('data/videos.json'),
      getJSON('data/scores.json'),
    ]);

    const content = Object.fromEntries(CONTENT.map((s, i) => [s, files[i]]));
    const dict = { ka: {}, en: {} };
    for (const [section, data] of Object.entries(content)) {
      if (section === 'menu') continue;
      flatten(data, section === 'site' ? '' : section, dict);
    }
    // Menu titles: "nav.<page>"
    for (const item of content.menu.items || []) flatten(item.title, `nav.${item.page}`, dict);

    window.CONTENT = content;
    window.I18N = dict;
    window.VIDEOS = videos;
    window.SCORES = scores;

    // Ask the server whether each script changed (cheap when it didn't), so a cached old script is never
    // run against new content after an update; then run them in order.
    await Promise.all(SCRIPTS.map((src) => fetch(src, { cache: 'no-cache' }).catch(() => {})));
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
