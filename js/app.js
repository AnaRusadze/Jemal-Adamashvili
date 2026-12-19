// Tab routing (#home, #about, #music, #scores, #works), mobile menu, language button.
(function () {
  const ROUTES = ['home', 'about', 'music', 'scores', 'works'];
  const nav = document.getElementById('nav');
  const menuBtn = document.querySelector('.menu-btn');

  function route() {
    const name = location.hash.slice(1);
    const page = ROUTES.includes(name) ? name : 'home';
    document.querySelectorAll('.page').forEach((p) => { p.hidden = p.dataset.page !== page; });
    document.querySelectorAll('[data-route]').forEach((a) => {
      if (a.dataset.route === page) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    nav.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (page === 'scores') Flipbook.show();
    else Flipbook.hide();
  }

  menuBtn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(open));
  });
  document.querySelector('.lang-btn').addEventListener('click', () => I18n.toggle());

  I18n.apply();
  Videos.render();
  window.addEventListener('hashchange', route);
  route();
})();
