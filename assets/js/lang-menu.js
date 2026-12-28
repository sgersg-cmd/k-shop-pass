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
