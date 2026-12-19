// Sheet-music shelves + flipbook built on StPageFlip (vendor/page-flip.browser.js, MIT).
// Books come from data/scores.json (tools/build-scores.mjs, /admin); each book lists its songs.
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
  const booksRow = document.getElementById('books');

  // Each song is a page range of its book: "from" is its first page, "to" its last (empty = up to
  // the next song, or the end of the book). Books without songs are shown whole on their shelf.
  function songsOf(b) {
    const list = (b.songs || []).filter((s) => s.from >= 1 && s.from <= b.pages.length);
    return list.map((s, i) => {
      const next = list[i + 1] ? list[i + 1].from - 1 : b.pages.length;
      const to = Math.min(b.pages.length, Math.max(s.from, s.to || next));
      return { book: b, song: s, from: s.from, to };
    });
  }
  const whole = (b) => ({ book: b, song: null, from: 1, to: b.pages.length });
  const shelfItems = (cat) => books.filter((b) => b.cat === cat)
    .flatMap((b) => (songsOf(b).length ? songsOf(b) : [whole(b)]));
  const firstShelf = document.querySelector('.shelf-items');
  const same = (a, b) => a && b && a.book === b.book && a.from === b.from && a.to === b.to;

  let current = (firstShelf && shelfItems(firstShelf.dataset.cat)[0]) || (books[0] && whole(books[0])) || null;
  let pages = [];
  let aspect = 1 / 1.414;
  let book = null;
  let nodes = [];
  let visible = false;
  let index = 0;
  let resizeTimer;

  const L = (o) => (o && (o[I18n.lang] || o.ka)) || '';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const range = (it) => (it.from === it.to ? `${it.from}` : `${it.from}–${it.to}`);

  function select(it) {
    open(it);
    viewer.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ── shelves: one card per song (or per book without a song list) ──
  function renderShelves() {
    document.querySelectorAll('.shelf-items').forEach((shelf) => {
      const list = shelfItems(shelf.dataset.cat);
      if (!list.length) {
        shelf.innerHTML = `<p class="shelf-empty">${esc(I18n.t('scores.empty'))}</p>`;
        return;
      }
      shelf.replaceChildren(...list.map((it) => {
        const el = document.createElement('button');
        el.className = 'song-card';
        if (same(it, current)) el.setAttribute('aria-current', 'true');
        const n = it.to - it.from + 1;
        const title = it.song ? L(it.song.title) : L(it.book.title);
        const note = it.song ? L(it.song.note) : '';
        el.innerHTML = `
          <span class="song-thumb"><img src="${esc(srcOf(it.book.pages[it.from - 1]))}" alt="" loading="lazy"></span>
          <span class="song-info"><strong>${esc(title)}</strong>
          ${note ? `<em>${esc(note)}</em>` : ''}
          <small>${n} ${esc(I18n.t('scores.pages'))}${it.song ? ` · ${esc(L(it.book.title))}` : ''}</small></span>`;
        el.addEventListener('click', () => select(it));
        return el;
      }));
    });
    // Complete books, covers and forewords included.
    booksRow.replaceChildren(...books.map((b) => {
      const it = whole(b);
      const el = document.createElement('button');
      el.className = 'book-card';
      if (same(it, current)) el.setAttribute('aria-current', 'true');
      el.innerHTML = `
        <span class="book-cover"><img src="${esc(srcOf(b.pages[0]))}" alt="" loading="lazy"></span>
        <span class="book-info"><strong>${esc(L(b.title))}</strong>
        <small>${b.pages.length} ${esc(I18n.t('scores.pages'))}</small></span>`;
      el.addEventListener('click', () => select(it));
      return el;
    }));
    booksRow.parentElement.hidden = !books.length;
  }

  function renderHeader() {
    if (!current) return;
    const { book: b, song } = current;
    titleEl.textContent = song ? L(song.title) : L(b.title);
    metaEl.textContent = song
      ? [L(song.note), `${I18n.t('scores.fromBook')} ${I18n.lang === 'ka' ? `„${L(b.title)}“` : `“${L(b.title)}”`}, ${I18n.t('scores.pagesShort')} ${range(current)}`].filter(Boolean).join(' · ')
      : L(b.meta);
    metaEl.hidden = !metaEl.textContent;
    sourceEl.href = b.source || '#';
    sourceWrap.hidden = !b.source;
  }

  function open(it) {
    current = it;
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
      // A whole book's covers (first and last) are stiff, like a real book.
      if (!current.song && (i === 0 || i === pages.length - 1)) el.dataset.density = 'hard';
      const img = document.createElement('img');
      img.dataset.src = srcOf(p);
      img.alt = `${I18n.t('scores.page')} ${i + 1}`;
      img.decoding = 'async';
      el.appendChild(img);
      const shade = document.createElement('div');
      shade.className = 'page-shade';
      el.appendChild(shade);
      if (i > 0 || current.song) {
        const num = document.createElement('div');
        num.className = 'page-num';
        num.textContent = current.from + i; // page number in the book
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
    pages = current.book.pages.slice(current.from - 1, current.to);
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
      showCover: !current.song, // a song opens as a spread; a book on its cover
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
    const cover = !current.song;
    prevBtn.disabled = index <= 0;
    nextBtn.disabled = index >= pages.length - 1 - (landscape && (index > 0 || !cover) ? 1 : 0);
    loadAround(index);
    // Shade toward the spine: left pages get it on the right edge and vice versa.
    nodes.forEach((el, n) => {
      const left = cover ? n % 2 === 1 : n % 2 === 0;
      el.classList.toggle('--left', landscape && left);
      el.classList.toggle('--right', landscape && !left && (n > 0 || !cover));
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
