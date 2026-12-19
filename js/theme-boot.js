// Colour themes. Loaded in <head> so the saved theme is applied before the page paints.
//
// Each theme has five roles:
//   bg      page background
//   surface cards, header, panels
//   accent  headings, buttons, links
//   text    body text
//   soft    highlights: chips, staff lines, hover fills
//
// To add a theme (for example one saved from the dev palette tool), add an entry below.
(function () {
  const THEMES = [
    { id: 'nostalgia', ka: 'ნოსტალგია', en: 'Nostalgia',
      bg: '#FFFACC', surface: '#FFEFBD', accent: '#53131E', text: '#5A464C', soft: '#B5D6B2' },
    { id: 'pomegranate', ka: 'ბროწეული', en: 'Pomegranate',
      bg: '#FBF4F0', surface: '#F3E1D8', accent: '#8E1B2E', text: '#4A3B3D', soft: '#C9D7C3' },
    { id: 'vineyard', ka: 'ვენახი', en: 'Vineyard',
      bg: '#F5F2EA', surface: '#E8E1CE', accent: '#3E5C3A', text: '#3A3A34', soft: '#E3B85C' },
    { id: 'blacksea', ka: 'შავი ზღვა', en: 'Black Sea',
      bg: '#F2F6F7', surface: '#DCE8EA', accent: '#1F4E5F', text: '#33414A', soft: '#F2B880' },
    { id: 'night', ka: 'ღამის კონცერტი', en: 'Night Concert',
      bg: '#1C1517', surface: '#2A2023', accent: '#F0BBA6', text: '#E6DDD5', soft: '#5F7F5C' },
  ];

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
    s.setProperty('--on-accent', onColor(t.accent));
    s.setProperty('--on-soft', onColor(t.soft));
    document.documentElement.dataset.scheme = luminance(t.bg) < 0.2 ? 'dark' : 'light';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = t.accent;
    document.dispatchEvent(new CustomEvent('themechange', { detail: t }));
  }

  function loadSaved() {
    try {
      const raw = localStorage.getItem('theme');
      if (!raw) return THEMES[0];
      if (raw.startsWith('{')) return JSON.parse(raw); // custom palette from the dev tool
      return THEMES.find((t) => t.id === raw) || THEMES[0];
    } catch (e) {
      return THEMES[0];
    }
  }

  const current = loadSaved();
  applyTheme(current);

  window.Theme = { THEMES, applyTheme, contrast, onColor, luminance, current };
})();
