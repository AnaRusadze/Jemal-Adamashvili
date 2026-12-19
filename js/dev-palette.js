// DEVELOPMENT ONLY — random palette explorer.
// Appears on localhost / 127.0.0.1 / file:// or when the URL has ?dev=1.
// Remove the <script src="js/dev-palette.js"> line from index.html before launch.
(function () {
  const params = new URLSearchParams(location.search);
  const isLocal = ['localhost', '127.0.0.1', '[::1]', ''].includes(location.hostname);
  if (params.get('dev') === '0' || !(isLocal || params.get('dev') === '1')) return;

  const ROLES = [
    { key: 'bg', label: 'bg' },
    { key: 'surface', label: 'surface' },
    { key: 'soft', label: 'soft' },
    { key: 'text', label: 'text' },
    { key: 'accent', label: 'accent' },
  ];
  const locked = new Set();
  const history = [];
  let palette = { ...pickCurrent() };

  // ── colour helpers ──
  const rand = (a, b) => a + Math.random() * (b - a);
  const wrap = (h) => ((h % 360) + 360) % 360;
  function hsl(h, s, l) {
    s /= 100; l /= 100;
    const k = (n) => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return '#' + [f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  }
  // Move lightness until the colour reaches the wanted contrast against `against`.
  function ensureContrast(h, s, l, against, min, dir) {
    let hex = hsl(h, s, l);
    for (let i = 0; i < 60 && Theme.contrast(hex, against) < min; i++) {
      l = Math.max(0, Math.min(100, l + dir));
      hex = hsl(h, s, l);
    }
    return hex;
  }

  function pickCurrent() {
    const cs = getComputedStyle(document.documentElement);
    const o = {};
    ROLES.forEach((r) => { o[r.key] = cs.getPropertyValue('--' + r.key).trim().toUpperCase(); });
    return o;
  }

  function generate() {
    const dark = Math.random() < 0.2;
    const base = rand(0, 360);
    const scheme = ['analogous', 'complementary', 'split', 'triadic'][Math.floor(Math.random() * 4)];
    const offs = { analogous: [0, 30, -30], complementary: [0, 180, 20], split: [0, 150, 210], triadic: [0, 120, 240] }[scheme];
    const hBg = wrap(base + rand(-10, 10));
    const hAccent = wrap(base + offs[1] + rand(-12, 12));
    const hSoft = wrap(base + offs[2] + rand(-15, 15));
    const p = {};

    if (!dark) {
      p.bg = hsl(hBg, rand(35, 90), rand(93, 97.5));
      p.surface = hsl(hBg, rand(35, 85), rand(86, 91));
      p.accent = ensureContrast(hAccent, rand(45, 80), rand(20, 34), p.bg, 6, -2);
      p.text = ensureContrast(wrap((hBg + hAccent) / 2), rand(8, 22), rand(26, 36), p.bg, 7, -2);
      p.soft = hsl(hSoft, rand(30, 55), rand(68, 80));
    } else {
      p.bg = hsl(hBg, rand(10, 25), rand(7, 11));
      p.surface = hsl(hBg, rand(10, 25), rand(13, 17));
      p.accent = ensureContrast(hAccent, rand(55, 85), rand(70, 80), p.bg, 6, 2);
      p.text = ensureContrast(hBg, rand(8, 20), rand(84, 90), p.bg, 9, 2);
      p.soft = hsl(hSoft, rand(25, 45), rand(32, 42));
    }
    locked.forEach((k) => { p[k] = palette[k]; });
    // Keep readability even when some colours are locked.
    if (Theme.contrast(p.text, p.bg) < 4.5 || Theme.contrast(p.accent, p.bg) < 4.5 || Theme.contrast(p.text, p.surface) < 4.5) {
      return locked.size >= 3 ? p : generate();
    }
    return p;
  }

  function apply(p, push = true) {
    if (push) history.push(palette);
    palette = { ...p };
    Theme.applyTheme(palette);
    render();
  }

  // ── UI ──
  const css = `
    .devp{position:fixed;left:16px;bottom:16px;z-index:9999;font:13px/1.4 system-ui,sans-serif;color:#eee;
      background:#18181bf2;border:1px solid #333;border-radius:14px;box-shadow:0 10px 40px #0007;width:250px;overflow:hidden}
    .devp header{display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:#000;font-weight:700;letter-spacing:.05em}
    .devp header button{background:none;border:0;color:#aaa;cursor:pointer;font-size:15px}
    .devp .sw{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));height:58px}
    .devp .sw button{border:0;cursor:pointer;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;padding:4px 2px;overflow:hidden;font:9.5px/1.25 ui-monospace,monospace}
    .devp .sw b{font-size:12px}
    .devp .acts{display:flex;flex-wrap:wrap;gap:6px;padding:8px}
    .devp .acts button{flex:1 1 auto;background:#2a2a2e;color:#eee;border:1px solid #3a3a40;border-radius:8px;padding:5px 6px;cursor:pointer;font:inherit}
    .devp .acts button:hover{background:#3a3a40}
    .devp .acts .go{background:#e5e5e5;color:#111;font-weight:700;flex-basis:100%}
    .devp .note{padding:0 12px 10px;color:#999;font-size:11.5px}
    .devp.min .sw,.devp.min .acts,.devp.min .note{display:none}
    .devp.min{width:auto}`;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  const panel = document.createElement('div');
  panel.className = 'devp';
  panel.innerHTML = `
    <header><span>🎨 DEV · palette</span><button data-a="min" title="Minimise">▁</button></header>
    <div class="sw"></div>
    <div class="acts">
      <button class="go" data-a="rand" title="Shortcut: Shift + R">⟳ Random palette</button>
      <button data-a="back">↶ Back</button>
      <button data-a="copy">Copy</button>
      <button data-a="save">Save as theme</button>
      <button data-a="reset">Reset</button>
    </div>
    <div class="note">Click a swatch to lock it 🔒. “Save” keeps it in this browser and copies its colours; add it in /admin → Palettes.</div>`;
  document.body.appendChild(panel);
  const sw = panel.querySelector('.sw');

  function render() {
    sw.innerHTML = '';
    ROLES.forEach((r) => {
      const b = document.createElement('button');
      const hex = palette[r.key];
      b.style.background = hex;
      b.style.color = Theme.onColor(hex);
      b.title = `${r.label} — click to ${locked.has(r.key) ? 'unlock' : 'lock'}`;
      b.innerHTML = `<b>${locked.has(r.key) ? '🔒' : ''}</b><span>${r.label}</span><span>${hex}</span>`;
      b.addEventListener('click', () => {
        locked.has(r.key) ? locked.delete(r.key) : locked.add(r.key);
        render();
      });
      sw.appendChild(b);
    });
  }

  function snippet() {
    const id = 'custom' + Date.now().toString(36).slice(-4);
    return JSON.stringify({ id, ka: 'ახალი', en: 'New', bg: palette.bg, surface: palette.surface, accent: palette.accent, text: palette.text, soft: palette.soft }, null, 2);
  }
  function copy(text, btn) {
    navigator.clipboard?.writeText(text).then(() => {
      const old = btn.textContent; btn.textContent = '✓ Copied'; setTimeout(() => (btn.textContent = old), 1200);
    }).catch(() => prompt('Copy:', text));
  }

  panel.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    switch (b.dataset.a) {
      case 'rand': apply(generate()); break;
      case 'back': if (history.length) apply(history.pop(), false); break;
      case 'copy': copy(ROLES.map((r) => palette[r.key]).join(' '), b); break;
      case 'save':
        try { localStorage.setItem('theme', JSON.stringify(palette)); } catch (err) {}
        console.log('Add in /admin → Palettes (these colours), or to data/themes.json:\n' + snippet());
        copy(snippet(), b);
        break;
      case 'reset':
        try { localStorage.removeItem('theme'); localStorage.removeItem('themeColors'); } catch (err) {}
        locked.clear();
        apply({ ...Theme.THEMES[0] });
        break;
      case 'min': panel.classList.toggle('min'); break;
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.shiftKey && e.key.toLowerCase() === 'r' && !e.target.closest('input, textarea')) apply(generate());
  });

  // Follow the header theme picker too.
  document.addEventListener('themechange', (e) => {
    if (e.detail === palette) return;
    ROLES.forEach((r) => { palette[r.key] = e.detail[r.key]; });
    render();
  });

  render();
  window.DevPalette = { generate, apply };
})();
