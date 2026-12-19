// Video thumbnails + in-page player. The YouTube player is only loaded when a video is clicked.
(function () {
  const PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4l14 8-14 8z"/></svg>';
  const YT_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .6 12 31 31 0 0 0 1 16.8a3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8ZM9.7 15V9l5.8 3-5.8 3Z"/></svg>';

  const featured = document.getElementById('featured-grid');
  const dialog = document.getElementById('player');
  const slot = document.getElementById('player-slot');
  const titleEl = document.getElementById('player-title');
  const ytBtn = document.getElementById('player-yt');
  let current = null;

  const watchUrl = (id) => `https://www.youtube.com/watch?v=${id}`;
  const title = (v) => v[I18n.lang] || v.ka;
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function card(v) {
    const el = document.createElement('article');
    el.className = 'video-card';
    el.dataset.cat = v.cat;
    el.innerHTML = `
      <button class="video-thumb" aria-label="${esc(I18n.t('music.play'))}: ${esc(title(v))}">
        <img src="https://i.ytimg.com/vi/${v.id}/hqdefault.jpg" alt="" loading="lazy" width="480" height="360">
        <span class="play-badge">${PLAY_ICON}</span>
      </button>
      <div class="video-meta">
        <div>
          <h3 class="video-title">${esc(title(v))}</h3>
        </div>
        <a class="yt-link" href="${watchUrl(v.id)}" target="_blank" rel="noopener"
           title="${esc(I18n.t('music.onYoutube'))}" aria-label="${esc(I18n.t('music.onYoutube'))}: ${esc(title(v))}">${YT_ICON}</a>
      </div>`;
    el.querySelector('.video-thumb').addEventListener('click', () => open(v));
    return el;
  }

  function render() {
    const items = VIDEOS.items;
    // One grid per Music category (built by js/pages.js); other categories only appear as featured.
    document.querySelectorAll('[data-video-cat]').forEach((grid) =>
      grid.replaceChildren(...items.filter((v) => v.cat === grid.dataset.videoCat).map(card)));
    featured.replaceChildren(...items.filter((v) => v.featured).sort((a, b) => a.featured - b.featured).map(card));
  }

  function open(v) {
    current = v;
    // youtube-nocookie: no tracking cookies until the visitor presses play.
    const src = `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0&modestbranding=1&hl=${I18n.lang}`;
    slot.innerHTML = `<iframe src="${src}" title="${esc(title(v))}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    titleEl.textContent = title(v);
    ytBtn.href = watchUrl(v.id);
    dialog.showModal();
  }

  function close() {
    dialog.close();
  }
  dialog.addEventListener('close', () => { slot.innerHTML = ''; current = null; }); // stops playback
  document.getElementById('player-close').addEventListener('click', close);
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); }); // click on backdrop
  // Pause video when leaving to YouTube so it doesn't play twice.
  ytBtn.addEventListener('click', () => setTimeout(close, 100));

  I18n.onChange(() => {
    render();
    if (current) titleEl.textContent = title(current);
  });

  window.Videos = { render };
})();
