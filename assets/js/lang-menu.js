/* K-Shop Pass — language dropdown on the static guide pages.
   The home pages use app.js for the same button (#langBtn / #langMenu); on the
   guide pages every option is a plain link to the same article (or hub) in
   another language, so this file only opens, closes and moves the focus. */
(function () {
  'use strict';
  var btn = document.getElementById('langBtn');
  var menu = document.getElementById('langMenu');
  if (!btn || !menu) return;

  function links() {
    return Array.prototype.slice.call(menu.querySelectorAll('li a'));
  }
  function close() {
    menu.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
  }
  function open() {
    menu.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
  }

  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (menu.hidden) open(); else close();
  });

  btn.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      open();
      var cur = menu.querySelector('li[aria-selected="true"] a') || links()[0];
      if (cur) cur.focus();
    }
  });

  menu.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      close();
      btn.focus();
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    var all = links();
    var i = all.indexOf(document.activeElement);
    if (i === -1) return;
    e.preventDefault();
    var next = e.key === 'ArrowDown' ? Math.min(i + 1, all.length - 1) : Math.max(i - 1, 0);
    all[next].focus();
  });

  document.addEventListener('click', function (e) {
    if (!menu.hidden && !menu.contains(e.target) && e.target !== btn && !btn.contains(e.target)) close();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !menu.hidden) {
      close();
      btn.focus();
    }
  });
})();

/* K-Shop Pass — offline (PWA) on the static guide pages.
   Same small footer badge and optional add-to-home-screen button as app.js. */
(function () {
  'use strict';
  var area = document.querySelector('[data-sw-area]');
  var badge = document.querySelector('[data-sw-badge]');
  var installBtns = Array.prototype.slice.call(document.querySelectorAll('[data-sw-install]'));
  var installEvt = null;

  function showBadge() {
    if (!badge) return;
    if (area) area.hidden = false;
    badge.hidden = false;
  }

  function start() {
    if (!('serviceWorker' in navigator)) return;
    var link = document.querySelector('link[rel="manifest"]');
    if (!link) return;
    try {
      var swUrl = new URL('sw.js', link.href).href;
      var scope = new URL('./', link.href).pathname;
      var reg = navigator.serviceWorker.register(swUrl, { scope: scope });
      if (reg && reg.catch) reg.catch(function () {});
      navigator.serviceWorker.ready.then(showBadge).catch(function () {});
    } catch (e) { /* older browser — the page keeps working online */ }
  }

  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start);

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    installEvt = e;
    if (area) area.hidden = false;
    installBtns.forEach(function (b) { b.hidden = false; });
  });
  window.addEventListener('appinstalled', function () {
    installEvt = null;
    installBtns.forEach(function (b) { b.hidden = true; });
  });
  installBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      if (!installEvt) return;
      var evt = installEvt;
      installEvt = null;
      b.hidden = true;
      try { evt.prompt(); } catch (e) { /* prompt unavailable */ }
    });
  });
})();
