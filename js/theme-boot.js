// Colour themes. Loaded in <head> so the saved theme is applied before the page paints.
//
// Each theme has five roles:
//   bg      page background
//   surface cards, header, panels
//   accent  headings, buttons, links
//   text    body text
//   soft    highlights: chips, staff lines, hover fills
// and two optional ones (the accent is used when they are missing):
//   heading  headings and the name
//   button   main buttons
//   buttonText  text on main buttons (default: white or near-black, whichever reads better)
//
// The palettes live in data/themes.json (edit them in /admin → Palettes; the first one is the default).
// js/boot.js loads that file and calls Theme.setThemes(). The visitor's choice is cached in
// localStorage, so the page paints in the right colours before the file arrives.
(function () {
  // Used only until data/themes.json has loaded (and if it ever fails to load).
  const THEMES = [
    { id: 'polaroid', ka: 'პოლაროიდი', en: 'Polaroid', bg: '#EDE4CC', surface: '#F5F1E6', accent: '#1A8A8B',
      text: '#2E2A24', soft: '#95B1A8', heading: '#4A2230', button: '#D28C1D', buttonText: '#FFFFFF' },
    { id: 'storybook', ka: 'ზღაპარი', en: 'Storybook', bg: '#F6EEDC', surface: '#FBF7EE', accent: '#197877',
      text: '#3B3034', soft: '#7DC1BA', heading: '#4A2233', button: '#C9821B' },
  ];
  const ROLES = ['bg', 'surface', 'accent', 'text', 'soft'];
  const hex = (v) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : '');
  const valid = (t) => t && ROLES.every((k) => /^#[0-9a-f]{6}$/i.test(t[k] || ''));

  function hexToRgb(hex) {
    const n = parseInt(hex.replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function luminance(hex) {
    const [r, g, b] = hexToRgb(hex).map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function contrast(a, b) {
    const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (l1 + 0.05) / (l2 + 0.05);
  }
  // Pick the more readable of near-black / near-white on a given colour.
  function onColor(hex) {
    return contrast(hex, '#FFFFFF') >= contrast(hex, '#1A1416') ? '#FFFFFF' : '#1A1416';
  }

  function applyTheme(t) {
    const s = document.documentElement.style;
    s.setProperty('--bg', t.bg);
    s.setProperty('--surface', t.surface);
    s.setProperty('--accent', t.accent);
    s.setProperty('--text', t.text);
    s.setProperty('--soft', t.soft);
    // White on the accent (active tab, chips) whenever it is readable enough (3:1), else near-black.
    s.setProperty('--on-accent', contrast(t.accent, '#FFFFFF') >= 3 ? '#FFFFFF' : '#1A1416');
    s.setProperty('--on-soft', onColor(t.soft));
    const heading = hex(t.heading) || t.accent;
    const button = hex(t.button) || t.accent;
    s.setProperty('--heading', heading);
    s.setProperty('--button', button);
    // White on a button when it is at least as readable as large text needs (3:1), else dark.
    s.setProperty('--on-button', hex(t.buttonText) || (contrast(button, '#FFFFFF') >= 3 ? '#FFFFFF' : '#1A1416'));
    document.documentElement.dataset.scheme = luminance(t.bg) < 0.2 ? 'dark' : 'light';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = t.accent;
    document.dispatchEvent(new CustomEvent('themechange', { detail: t }));
  }

  // localStorage "theme": a theme id, or a JSON palette saved from the dev tool.
  // localStorage "themeColors": the colours of the chosen id, for painting before the JSON loads.
  function savedChoice() {
    try { return localStorage.getItem('theme') || ''; } catch (e) { return ''; }
  }
  function loadSaved() {
    const raw = savedChoice();
    try {
      if (raw.startsWith('{')) { const t = JSON.parse(raw); if (valid(t)) return t; }
      if (raw) {
        const cached = JSON.parse(localStorage.getItem('themeColors') || 'null');
        if (cached && cached.id === raw && valid(cached)) return cached;
      }
    } catch (e) {}
    return THEMES.find((t) => t.id === raw) || THEMES[0];
  }

  // Apply a theme from the list and remember it.
  function choose(t) {
    applyTheme(t);
    try {
      localStorage.setItem('theme', t.id);
      localStorage.setItem('themeColors', JSON.stringify(t));
    } catch (e) {}
    window.Theme.current = t;
  }

  // Replace the palette list (keeps the same array, so other scripts see the change).
  function setThemes(list) {
    const good = (Array.isArray(list) ? list : []).filter((t) => valid(t) && t.id);
    if (!good.length) return;
    THEMES.splice(0, THEMES.length, ...good);
    const raw = savedChoice();
    if (raw.startsWith('{')) return; // a dev-tool palette stays as it is
    const t = THEMES.find((x) => x.id === raw) || THEMES[0];
    applyTheme(t);
    window.Theme.current = t;
    if (raw) { try { localStorage.setItem('themeColors', JSON.stringify(t)); } catch (e) {} }
  }

  const current = loadSaved();
  applyTheme(current);

  window.Theme = { THEMES, applyTheme, choose, setThemes, contrast, onColor, luminance, current };
})();
