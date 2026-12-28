/* K-Shop Pass — service worker (offline calculator + saved guides).
   The site lives at https://sgersg-cmd.github.io/k-shop-pass/ on GitHub Pages
   and at the server root on local previews, so every cache URL is built from
   the registration scope instead of a hard-coded path. */
'use strict';

var SCOPE = new URL(self.registration.scope).pathname; /* '/k-shop-pass/' or '/' */
var CACHE = 'k-shop-pass-v1-2026-12-28';
var CACHE_PREFIX = 'k-shop-pass-';
var HOME = SCOPE;

/* Core calculator: home + 7 language entry pages, the three info pages, CSS, JS,
   daily-fx data, logo, icons. Guides are cached the first time they are opened. */
var CORE = [
  '',
  'en/', 'ja/', 'zh-cn/', 'zh-tw/', 'vi/', 'id/', 'th/',
  'about.html', 'privacy.html', 'contact.html',
  'assets/css/style.css',
  'assets/js/i18n.js',
  'assets/js/app.js',
  'assets/js/lang-menu.js',
  'assets/js/i18n/en.js',
  'assets/js/i18n/ja.js',
  'assets/js/i18n/zh-cn.js',
  'assets/js/i18n/zh-tw.js',
  'assets/js/i18n/vi.js',
  'assets/js/i18n/id.js',
  'assets/js/i18n/th.js',
  'assets/js/i18n/pages.js',
  'assets/data/fx.json',
  'assets/img/lingoqr-mark.svg',
  'assets/img/lingoqr-wordmark.svg',
  'assets/img/icon-192.png',
  'assets/img/icon-512.png',
  'assets/img/apple-touch-icon.png',
  'favicon.svg',
  'manifest.webmanifest'
];

var PRECACHE = CORE.map(function (p) { return SCOPE + p; });

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(PRECACHE);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE) return caches.delete(key);
        return null;
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function isHtml(request, url) {
  if (request.mode === 'navigate') return true;
  return /\.html?$/i.test(url.pathname) || url.pathname.slice(-1) === '/';
}

function isFx(url) {
  return /\/assets\/data\/fx\.json$/i.test(url.pathname);
}

function isStaticAsset(url) {
  return /\.(?:css|js|svg|png|jpe?g|webp|gif|ico|woff2?|webmanifest)$/i.test(url.pathname);
}

/* Cached page lookup. Tolerates ?lang=… queries and the /dir/ ↔ /dir/index.html
   pair, so an offline reload of any saved page finds its copy. */
function matchPage(request) {
  return caches.open(CACHE).then(function (cache) {
    return cache.match(request, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      var url = new URL(request.url);
      var p = url.pathname;
      var alt = null;
      if (/\/index\.html?$/i.test(p)) alt = p.replace(/index\.html?$/i, '');
      else if (p.slice(-1) === '/') alt = p + 'index.html';
      if (!alt) return null;
      return cache.match(new URL(alt, url.origin).href);
    });
  });
}

/* HTML and fx.json: always try the network first, fall back to the cache offline.
   So the newest exchange rate and the newest page show whenever the visitor is
   online, and the saved copy keeps the calculator working with no signal. */
function networkFirst(event) {
  var request = event.request;
  var work = fetch(request).then(function (response) {
    if (response && response.ok) {
      var copy = response.clone();
      caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
      return response;
    }
    return matchPage(request).then(function (hit) {
      return hit || response;
    });
  }).catch(function () {
    return matchPage(request).then(function (hit) {
      if (hit) return hit;
      /* offline page never saved: show the cached calculator home */
      if (request.mode === 'navigate') {
        return caches.open(CACHE).then(function (cache) {
          return cache.match(new URL(HOME, self.location.origin).href);
        }).then(function (home) {
          return home || Response.error();
        });
      }
      return Response.error();
    });
  });
  event.waitUntil(work);
  return work;
}

/* CSS, JS, icons, fonts, logos: serve the saved copy at once and refresh it in
   the background (stale-while-revalidate). */
function staleWhileRevalidate(event, request) {
  var update = caches.open(CACHE).then(function (cache) {
    return fetch(request).then(function (response) {
      if (response && response.ok) cache.put(request, response.clone());
      return response;
    }).catch(function () { return null; });
  });
  event.waitUntil(update);
  return caches.open(CACHE).then(function (cache) {
    return cache.match(request, { ignoreSearch: true });
  }).then(function (cached) {
    if (cached) return cached;
    return update.then(function (response) {
      return response || Response.error();
    });
  });
}

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;

  var url;
  try { url = new URL(request.url); } catch (e) { return; }

  /* Cloudflare Web Analytics (and every other third-party call) goes straight
     to the network and is never cached or answered from the cache. */
  if (/(^|\.)cloudflareinsights\.com$/i.test(url.hostname)) return;
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(SCOPE) !== 0) return;
  if (url.pathname === SCOPE + 'sw.js') return;

  if (isHtml(request, url) || isFx(url)) {
    event.respondWith(networkFirst(event));
  } else if (isStaticAsset(url)) {
    event.respondWith(staleWhileRevalidate(event, request));
  }
});
