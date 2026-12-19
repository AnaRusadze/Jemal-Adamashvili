// Sheet-music shelves + flipbook built on StPageFlip (vendor/page-flip.browser.js, MIT).
// Books come from data/scores.js, written by tools/build-scores.mjs.
(function () {
  const stage = document.getElementById('flipbook-stage');
  const host = document.getElementById('flipbook');
  const viewer = document.getElementById('viewer');
  const prevBtn = document.getElementById('flip-prev');
  const nextBtn = document.getElementById('flip-next');
  const pageInput = document.getElementById('flip-page');
  const totalEl = document.getElementById('flip-total');
  const titleEl = document.getElementById('book-title');
  const metaEl = document.getElementById('book-meta');
  const sourceEl = document.getElementById('book-source');
  const sourceWrap = document.getElementById('book-source-wrap');

  const books = (window.SCORES && SCORES.books) || [];
  const PRELOAD = 4; // pages either side of the current one that get their image loaded

  let current = books[0] || null;
  let pages = [];
  let aspect = 1 / 1.414;
  let book = null;
  let nodes = [];
  let visible = false;
  let index = 0;
  let resizeTimer;

  const L = (o) => (o && (o[I18n.lang] || o.ka)) || '';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ── shelves ──
  function renderShelves() {
    document.querySelectorAll('.shelf-books').forEach((shelf) => {
      const list = books.filter((b) => b.cat === shelf.dataset.cat);
      if (!list.length) {
        shelf.innerHTML = `<p class="shelf-empty">${esc(I18n.t('scores.empty'))}</p>`;
        return;
      }
      shelf.replaceChildren(...list.map((b) => {
        const el = document.createElement('button');
        el.className = 'book-card';
        if (b === current) el.setAttribute('aria-current', 'true');
        el.innerHTML = `
          <span class="book-cover"><img src="${esc(srcOf(b.pages[0]))}" alt="" loading="lazy"></span>
          <span class="book-info"><strong>${esc(L(b.title))}</strong>
          <small>${b.pages.length} ${esc(I18n.t('scores.pages'))}</small></span>`;
        el.addEventListener('click', () => {
          open(b);
          viewer.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        return el;
      }));
    });
  }

  function renderHeader() {
    if (!current) return;
    titleEl.textContent = L(current.title);
    metaEl.textContent = L(current.meta);
    metaEl.hidden = !metaEl.textContent;
    sourceEl.href = current.source || '#';
    sourceWrap.hidden = !current.source;
  }

  function open(b) {
    current = b;
    index = 0;
    renderShelves();
    renderHeader();
    init();
  }

  // The editor stores uploads as "/assets/..."; the site lives in a sub-folder, so make paths relative.
  function srcOf(p) { return String(p.src || '').replace(/^\/+/, ''); }

  // ── flipbook ──
  function buildPages() {
    return pages.map((p, i) => {
      const el = document.createElement('div');
      el.className = 'score-page';
      // Covers (first and last) are stiff, like a real book.
      if (i === 0 || i === pages.length - 1) el.dataset.density = 'hard';
      const img = document.createElement('img');
      img.dataset.src = srcOf(p);
      img.alt = `${I18n.t('scores.page')} ${i + 1}`;
      img.decoding = 'async';
      el.appendChild(img);
      const shade = document.createElement('div');
      shade.className = 'page-shade';
      el.appendChild(shade);
      if (i > 0) {
        const num = document.createElement('div');
        num.className = 'page-num';
        num.textContent = i + 1;
        el.appendChild(num);
      }
      return el;
    });
  }

  function loadAround(i) {
    nodes.forEach((el, n) => {
      if (Math.abs(n - i) > PRELOAD) return;
      const img = el.querySelector('img[data-src]');
      if (img) { img.src = img.dataset.src; img.removeAttribute('data-src'); }
    });
  }

  function sizeLimits() {
    const fs = document.fullscreenElement === stage;
    const maxH = Math.max(320, window.innerHeight - (fs ? 40 : 260));
    return { maxH, maxW: Math.round(maxH * aspect) };
  }

  function init() {
    destroy();
    if (!current || !visible) return;
    pages = current.pages;
    // Pages uploaded through /admin may have no size: assume the scanned books' 1088×1600.
    aspect = pages[0].w && pages[0].h ? pages[0].w / pages[0].h : 1088 / 1600;
    const mount = document.createElement('div');
    host.replaceChildren(mount);
    nodes = buildPages();
    const { maxH, maxW } = sizeLimits();
    host.style.maxWidth = maxW * 2 + 'px'; // room for a two-page spread, centred
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

    book = new St.PageFlip(mount, {
      width: 600,
      height: Math.round(600 / aspect),
      size: 'stretch',
      minWidth: 220,
      maxWidth: maxW,
      minHeight: Math.round(220 / aspect),
      maxHeight: maxH,
      showCover: true,
      usePortrait: true,
      drawShadow: true,
      maxShadowOpacity: 0.45,
      flippingTime: reduced ? 1 : 850,
      mobileScrollSupport: true,
      startPage: index,
      autoSize: true,
    });
    book.loadFromHTML(nodes);
    totalEl.textContent = pages.length;
    pageInput.max = pages.length;

    book.on('flip', (e) => { index = e.data; update(); });
    book.on('changeOrientation', update);
    update();
  }

  function update() {
    if (!book) return;
    index = book.getCurrentPageIndex();
    pageInput.value = index + 1;
    const landscape = book.getOrientation() === 'landscape';
    prevBtn.disabled = index <= 0;
    nextBtn.disabled = index >= pages.length - 1 - (landscape && index > 0 ? 1 : 0);
    loadAround(index);
    // Shade toward the spine: left pages get it on the right edge and vice versa.
    nodes.forEach((el, n) => {
      el.classList.toggle('--left', landscape && n % 2 === 1);
      el.classList.toggle('--right', landscape && n % 2 === 0 && n > 0);
    });
  }

  function destroy() {
    if (book) { try { book.destroy(); } catch (e) {} book = null; }
  }

  prevBtn.addEventListener('click', () => book && book.flipPrev());
  nextBtn.addEventListener('click', () => book && book.flipNext());
  pageInput.addEventListener('change', () => {
    const n = Math.min(pages.length, Math.max(1, parseInt(pageInput.value, 10) || 1));
    if (book) book.flip(n - 1);
  });

  document.addEventListener('keydown', (e) => {
    if (!visible || !book || e.target.closest('input, textarea')) return;
    if (e.key === 'ArrowRight') { book.flipNext(); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { book.flipPrev(); e.preventDefault(); }
  });

  document.getElementById('flip-fs').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else stage.requestFullscreen?.();
  });
  document.addEventListener('fullscreenchange', () => { if (visible) init(); });
  window.addEventListener('resize', () => {
    if (!visible) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(init, 250); // rebuild so the book fits the new window height
  });
  I18n.onChange(() => { renderShelves(); renderHeader(); });

  viewer.hidden = !current;
  renderShelves();
  renderHeader();

  window.Flipbook = {
    show() {
      visible = true;
      if (!book) requestAnimationFrame(init); // needs to be on screen to measure itself
    },
    hide() { visible = false; },
  };
})();
