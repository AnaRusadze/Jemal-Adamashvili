// Gallery tab: photo grid from data/content/gallery.json and a full-size viewer (← → keys, swipe).
(function () {
  const grid = document.getElementById('gallery-grid');
  const dialog = document.getElementById('photo-viewer');
  const img = document.getElementById('photo-img');
  const caption = document.getElementById('photo-caption');
  const count = document.getElementById('photo-count');
  const photos = (CONTENT.gallery.photos || []).filter((p) => p.src);
  let at = -1;

  const L = (o) => (o && (o[I18n.lang] || o.ka)) || '';
  const text = (p) => [L(p.caption), p.credit ? `© ${p.credit}` : ''].filter(Boolean).join(' · ');

  function render() {
    document.getElementById('gallery-lead').hidden = !I18n.t('gallery.lead');
    if (!photos.length) {
      grid.innerHTML = '';
      const p = document.createElement('p');
      p.className = 'shelf-empty';
      p.textContent = I18n.t('gallery.empty');
      grid.append(p);
      return;
    }
    grid.replaceChildren(...photos.map((p, i) => {
      const btn = document.createElement('button');
      btn.className = 'gallery-item';
      btn.setAttribute('aria-label', L(p.caption) || `${i + 1}`);
      const im = document.createElement('img');
      im.src = Pages.src(p.src);
      im.alt = L(p.caption);
      im.loading = 'lazy';
      btn.append(im);
      if (L(p.caption)) {
        const cap = document.createElement('span');
        cap.className = 'gallery-caption';
        cap.textContent = L(p.caption);
        btn.append(cap);
      }
      btn.addEventListener('click', () => show(i));
      return btn;
    }));
  }

  function show(i) {
    at = (i + photos.length) % photos.length;
    const p = photos[at];
    img.src = Pages.src(p.src);
    img.alt = L(p.caption);
    caption.textContent = text(p);
    count.textContent = `${at + 1} / ${photos.length}`;
    const many = photos.length > 1;
    document.getElementById('photo-prev').hidden = !many;
    document.getElementById('photo-next').hidden = !many;
    if (!dialog.open) dialog.showModal();
  }

  document.getElementById('photo-prev').addEventListener('click', () => show(at - 1));
  document.getElementById('photo-next').addEventListener('click', () => show(at + 1));
  document.getElementById('photo-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(at - 1);
    if (e.key === 'ArrowRight') show(at + 1);
  });
  let x0 = null;
  dialog.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  dialog.addEventListener('touchend', (e) => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50 && photos.length > 1) show(at + (dx < 0 ? 1 : -1));
    x0 = null;
  });

  I18n.onChange(() => { render(); if (dialog.open) show(at); });
  render();
})();
