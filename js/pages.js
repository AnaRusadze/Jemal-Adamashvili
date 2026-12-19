// Builds the parts of each tab that come from lists in data/content/*.json: the menu (order and
// titles), About paragraphs / facts / honours, Music categories, Sheet-music shelves, Works groups.
// Elements only get data-i18n keys here; js/i18n.js fills in the text in the chosen language.
(function () {
  const C = window.CONTENT;
  const h = (tag, attrs = {}, children = []) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'i18n') el.dataset.i18n = v;
      else if (k === 'class') el.className = v;
      else el.setAttribute(k, v);
    }
    el.append(...[].concat(children));
    return el;
  };
  const has = (key) => key in I18N.ka || key in I18N.en;
  const fill = (id, nodes) => { const el = document.getElementById(id); if (el) el.replaceChildren(...nodes); };
  // Uploaded files are stored as "/assets/..."; the site may live in a sub-folder, so make them relative.
  const src = (p) => String(p || '').replace(/^\/+/, '');

  // ── Menu: order, titles, hidden tabs ──
  const PAGES = [...document.querySelectorAll('.page')].map((p) => p.dataset.page);
  const menu = (C.menu.items || []).filter((m) => PAGES.includes(m.page));
  // Tabs missing from the menu file still work by link, they just aren't listed.
  fill('nav', menu.filter((m) => m.show !== false).map((m) =>
    h('a', { href: `#${m.page}`, 'data-route': m.page, i18n: `nav.${m.page}` })));

  // ── Page background picture and how strongly it shows (0–100) ──
  const root = document.documentElement.style;
  if (C.site.background) root.setProperty('--page-image', `url("${new URL(src(C.site.background), document.baseURI).href}")`); // absolute: a url() in a variable is read relative to the stylesheet
  else if (C.site.background === '') root.setProperty('--page-image', 'none');
  if (Number.isFinite(C.site.backgroundOpacity)) root.setProperty('--page-image-opacity', Math.min(100, Math.max(0, C.site.backgroundOpacity)) / 100);

  // ── Home ──
  if (C.home.portrait) document.querySelector('.portrait img').src = src(C.home.portrait);

  // ── About ──
  fill('about-text', (C.about.paragraphs || []).map((_, i) =>
    h('p', { class: i === 0 ? 'dropcap' : null, i18n: `about.paragraphs.${i}.text` })));
  fill('about-facts', (C.about.facts || []).flatMap((_, i) => [
    h('dt', { i18n: `about.facts.${i}.label` }), h('dd', { i18n: `about.facts.${i}.value` })]));
  fill('about-honours', (C.about.honours || []).map((_, i) => h('li', { i18n: `about.honours.${i}.text` })));
  document.getElementById('about-honours-title').hidden = !(C.about.honours || []).length;
  const photo = document.querySelector('.facts-photo');
  if (C.about.photo) photo.src = src(C.about.photo); else photo.remove();

  // ── Music: one chip and one section per category ──
  const cats = C.music.categories || [];
  fill('music-chips', cats.map((c, i) =>
    h('button', { type: 'button', class: 'chip', 'data-target': `sec-${c.id}`, i18n: `music.categories.${i}.title` })));
  fill('music-sections', cats.map((c, i) => h('section', { class: 'video-section', id: `sec-${c.id}` }, [
    h('h2', { i18n: `music.categories.${i}.title` }),
    h('div', { class: 'video-grid', 'data-video-cat': c.id }),
  ])));

  // ── Sheet music: one shelf per category ──
  fill('shelves', (C.scores.shelves || []).map((s, i) => h('section', { class: 'shelf' }, [
    h('h2', { i18n: `scores.shelves.${i}.title` }),
    h('div', { class: 'shelf-items', 'data-cat': s.id }),
  ])));

  // ── Works: one card per group (a list, a paragraph, or both) ──
  fill('works-grid', (C.works.groups || []).map((g, i) => {
    const items = g.items || [];
    const text = has(`works.groups.${i}.text`);
    return h('div', { class: `card work-card${text && !items.length ? ' wide' : ''}` }, [
      h('h2', { i18n: `works.groups.${i}.title` }),
      items.length ? h('ul', {}, items.map((_, j) => h('li', { i18n: `works.groups.${i}.items.${j}.text` }))) : '',
      text ? h('p', { class: 'tours', i18n: `works.groups.${i}.text` }) : '',
    ]);
  }));

  window.Pages = { menu, src };
})();
