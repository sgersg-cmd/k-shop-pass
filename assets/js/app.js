(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };

  /* ================================================================
     Formatting helpers
     ================================================================ */

  function readNum(el) {
    if (!el) return 0;
    var raw = String(el.value || '').replace(/[^0-9.\-]/g, '');
    var n = parseFloat(raw);
    return isFinite(n) ? n : 0;
  }

  function fmt(n) {
    return Math.round(Math.abs(n)).toLocaleString('en-US');
  }

  /* ₩12,345 — rows and small figures */
  function krw(n) {
    return (n < 0 ? '−' : '') + '₩' + fmt(n);
  }

  function pct1(n) {
    return (Math.round(n * 10) / 10).toFixed(1) + '%';
  }

  /* half-step rounding for shoe sizes: 42.25 -> 42.5, 42.75 -> 43 */
  function roundHalf(n) {
    return Math.round(n * 2) / 2;
  }

  function sizeLabel(n) {
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
  }

  /* Daily reference rates (KRW per 1 unit of currency). assets/data/fx.json
     is refreshed once a day by .github/workflows/update-fx.yml; the block
     below is the built-in fallback used offline or when the fetch fails,
     and the same workflow rewrites it together with fx.json. */
  /* FX-BUILTIN-START */
  var FX_BUILTIN = { date: '2027-01-02', source: 'https://open.er-api.com/v6/latest/KRW', rates: { USD: 1329.79, JPY: 8.18, CNY: 199.88, TWD: 40.07, HKD: 169.52 } };
  /* FX-BUILTIN-END */
  var FX = { date: FX_BUILTIN.date, rates: FX_BUILTIN.rates };
  var FX_URL = 'assets/data/fx.json';
  /* Rate boxes shipped in the HTML carry a static value that is not rewritten
     by the daily rate workflow. Track hand edits so those can be told apart
     from the static default and refreshed like an untouched box. */
  var rateUserEdited = { r: false, d: false };

  var CURINFO = {
    USD: { prefix: '$', dec: 2, ref: FX.rates.USD },
    JPY: { prefix: '¥', dec: 0, ref: FX.rates.JPY },
    CNY: { prefix: 'CN¥', dec: 2, ref: FX.rates.CNY },
    TWD: { prefix: 'NT$', dec: 0, ref: FX.rates.TWD },
    HKD: { prefix: 'HK$', dec: 0, ref: FX.rates.HKD }
  };

  function money(cur, amountKRW, rate) {
    var info = CURINFO[cur] || CURINFO.USD;
    if (!(rate > 0)) return '—';
    var v = amountKRW / rate;
    if (info.dec === 0) return info.prefix + Math.round(v).toLocaleString('en-US');
    return info.prefix + v.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  /* ================================================================
     Language — English is the page source, every other language is a
     pack loaded on demand from assets/js/i18n/<lang>.js
     ================================================================ */

  var LANGS = ['en', 'ja', 'zh-cn', 'zh-tw', 'vi', 'id', 'th'];
  var LANG_ATTR = {
    en: 'en', ja: 'ja', 'zh-cn': 'zh-Hans', 'zh-tw': 'zh-Hant',
    vi: 'vi', id: 'id', th: 'th'
  };
  var LANG_NAME = {
    en: 'English', ja: '日本語', 'zh-cn': '简体中文', 'zh-tw': '繁體中文',
    vi: 'Tiếng Việt', id: 'Bahasa Indonesia', th: 'ภาษาไทย'
  };
  /* Shorter button labels for the narrow header (≤560px). "Bahasa Indonesia"
     does not fit a 390px phone header, so the button says Indonesia there;
     the language menu keeps the full name. */
  var LANG_SHORT = { id: 'Indonesia' };

  var PAGE = document.body.getAttribute('data-page') || 'index';
  /* Static language entry pages (/ja/, /vi/ …) live one folder below the
     root, so they set data-asset-base="../" to load their language pack. */
  var ASSET_BASE = document.documentElement.getAttribute('data-asset-base') || '';
  var PAGE_LANG = document.documentElement.getAttribute('data-lang') || '';
  var LANG = 'en';
  var EN = { ui: {}, guides: [], title: '', desc: '' };
  var packLoads = {};

  function packOf(lang) {
    return (window.I18N && window.I18N[lang]) || null;
  }

  /* Text of a static UI key in the language on screen (English is the HTML). */
  function uiText(key) {
    var pack = packOf(LANG);
    var enPack = packOf('en');
    if (pack && pack.ui && pack.ui[key] != null) return pack.ui[key];
    if (enPack && enPack.ui && enPack.ui[key] != null) return enPack.ui[key];
    return (EN.ui && EN.ui[key]) || '';
  }

  /* "Reference rate as of YYYY-MM-DD" — the date comes from fx.json (or the
     built-in fallback), never from a hard-coded sentence. */
  function updateRateFoot() {
    var text = msg('rateFoot', { date: FX.date });
    if (!text) return;
    ['#r-rate-foot', '#d-rate-foot'].forEach(function (sel) {
      var el = $(sel);
      if (el) el.innerHTML = text;
    });
  }

  function validFx(d) {
    if (!d || typeof d !== 'object' || !d.rates) return false;
    if (typeof d.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d.date)) return false;
    return ['USD', 'JPY', 'CNY', 'TWD', 'HKD'].every(function (k) {
      var v = Number(d.rates[k]);
      return isFinite(v) && v > 0;
    });
  }

  function applyFx(d) {
    var prev = {};
    Object.keys(CURINFO).forEach(function (k) { prev[k] = CURINFO[k].ref; });
    FX = { date: d.date, rates: d.rates };
    Object.keys(CURINFO).forEach(function (k) {
      CURINFO[k].ref = Math.round(Number(d.rates[k]) * 100) / 100;
    });
    /* keep a rate the visitor typed by hand; replace only an untouched box
       (still at the built-in rate, or still at the HTML's static default) */
    ['r', 'd'].forEach(function (p) {
      var el = $('#' + p + '-rate');
      if (!el) return;
      var curEl = $('input[name="' + p + '-cur"]:checked');
      var cur = curEl ? curEl.value : 'USD';
      if (!CURINFO[cur]) return;
      var shown = String(el.value || '').replace(/,/g, '').trim();
      var htmlDefault = String(el.defaultValue || '').replace(/,/g, '').trim();
      var untouched = shown === '' || Number(shown) === Number(prev[cur]) ||
        (!rateUserEdited[p] && htmlDefault !== '' && Number(shown) === Number(htmlDefault));
      if (untouched) {
        el.value = String(CURINFO[cur].ref);
        rateUserEdited[p] = false;
      }
    });
    updateRateFoot();
    renderAll();
    document.documentElement.setAttribute('data-fx-loaded', d.date);
  }

  /* Bring a box still showing the HTML's static default to the built-in rate
     at boot, so the fallback (offline or failed fetch) never shows it stale. */
  function syncUntouchedRates() {
    ['r', 'd'].forEach(function (p) {
      var el = $('#' + p + '-rate');
      if (!el || rateUserEdited[p]) return;
      var shown = String(el.value || '').replace(/,/g, '').trim();
      var htmlDefault = String(el.defaultValue || '').replace(/,/g, '').trim();
      if (htmlDefault === '' || Number(shown) !== Number(htmlDefault)) return;
      var curEl = $('input[name="' + p + '-cur"]:checked');
      var cur = curEl ? curEl.value : 'USD';
      if (CURINFO[cur]) el.value = String(CURINFO[cur].ref);
    });
  }

  function loadFx() {
    if (typeof fetch !== 'function') return;
    try {
      fetch(ASSET_BASE + FX_URL, { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) { if (validFx(d)) applyFx(d); })
        .catch(function () { /* offline or file:// — built-in rates stay */ });
    } catch (e) { /* fetch blocked — built-in rates stay */ }
  }

  function loadPack(lang) {
    if (lang === 'en' || packOf(lang)) return Promise.resolve(packOf(lang));
    if (packLoads[lang]) return packLoads[lang];
    packLoads[lang] = new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = ASSET_BASE + 'assets/js/i18n/' + lang + '.js';
      s.async = true;
      s.onload = function () { resolve(packOf(lang)); };
      s.onerror = function () { resolve(null); };
      document.head.appendChild(s);
    });
    return packLoads[lang];
  }

  function msg(key, vars) {
    var pack = packOf(LANG);
    var enPack = packOf('en');
    var text = '';
    if (pack && pack.msg && pack.msg[key] != null) text = pack.msg[key];
    else if (enPack && enPack.msg && enPack.msg[key] != null) text = enPack.msg[key];
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        text = text.replace(new RegExp('\\{' + k + '\\}', 'g'), vars[k]);
      });
    }
    return text;
  }

  function captureEnglish() {
    $$('[data-i18n]').forEach(function (el) {
      EN.ui[el.getAttribute('data-i18n')] = el.innerHTML;
    });
    $$('[data-i18n-placeholder]').forEach(function (el) {
      EN.ui[el.getAttribute('data-i18n-placeholder')] = el.getAttribute('placeholder') || '';
    });
    EN.guides = $$('.guide').map(function (el) { return el.innerHTML; });
    EN.title = document.title;
    var d = $('meta[name="description"]');
    EN.desc = d ? d.getAttribute('content') : '';
  }

  function applyLang(lang, persist) {
    LANG = LANGS.indexOf(lang) === -1 ? 'en' : lang;
    var pack = packOf(LANG) || {};
    var pagePack = (window.I18N_PAGES && window.I18N_PAGES[LANG] && window.I18N_PAGES[LANG][PAGE]) || null;

    document.documentElement.lang = LANG_ATTR[LANG];
    document.documentElement.setAttribute('dir', 'ltr');

    $$('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (key === 'lang.menu') return;  /* the listbox header follows the menu, not the page */
      if (key === 't1.rateFoot') return;  /* filled with the live fx date in updateRateFoot() */
      var value;
      if (pack.ui && pack.ui[key] != null) value = pack.ui[key];
      else if (pagePack && pagePack[key] != null) value = pagePack[key];
      else value = EN.ui[key];
      if (value != null) el.innerHTML = value;
    });

    $$('[data-i18n-placeholder]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-placeholder');
      var value;
      if (pack.ui && pack.ui[key] != null) value = pack.ui[key];
      else if (pagePack && pagePack[key] != null) value = pagePack[key];
      else value = EN.ui[key];
      if (value != null) el.setAttribute('placeholder', value);
    });

    var guides = $$('.guide');
    guides.forEach(function (el, i) {
      var html = (pack.guides && pack.guides[i]) ? pack.guides[i] : EN.guides[i];
      if (html != null) el.innerHTML = html;
    });

    /* the listbox header is written in the language being chosen */
    var menuHead = $('#langMenu .mh');
    if (menuHead) menuHead.innerHTML = (pack.ui && pack.ui['lang.menu']) || EN.ui['lang.menu'] || 'Choose your language';

    var doc = (PAGE === 'index') ? pack.doc : (pagePack || (pack.pages && pack.pages[PAGE]));
    if (doc && doc.title) document.title = doc.title;
    else document.title = EN.title;
    if (doc && doc.desc) {
      var meta = $('meta[name="description"]');
      if (meta) meta.setAttribute('content', doc.desc);
    } else {
      var metaEn = $('meta[name="description"]');
      if (metaEn) metaEn.setAttribute('content', EN.desc);
    }

    setLangButton();
    updateRateFoot();

    $$('#langMenu li[role="option"]').forEach(function (li) {
      li.setAttribute('aria-selected', li.getAttribute('data-lang') === LANG ? 'true' : 'false');
    });
    $$('[data-lang-link]').forEach(function (a) {
      /* All seven languages now have their own guides and hub. English uses
         guides/index.html; every other language has guides/<lang>/index.html. */
      var href = a.getAttribute('data-lang-link').replace('{lang}', LANG);
      if (LANG === 'en') href = href.replace('guides/en/index.html', 'guides/index.html');
      a.setAttribute('href', href);
    });
    localizeLinks();

    if (persist) {
      try { localStorage.setItem('ksp_lang', LANG); } catch (e) { /* storage blocked */ }
    }

    /* the size table caches itself by language+size; drop the cache so the
       table is rebuilt in the language that is now on screen */
    var tableBox = $('#s-table');
    if (tableBox) tableBox.removeAttribute('data-key');

    renderAll();
  }

  function setLangButton() {
    var label = $('#langLabel');
    if (!label) return;
    var narrow = false;
    try { narrow = window.matchMedia('(max-width:560px)').matches; } catch (e) { /* no matchMedia */ }
    label.textContent = (narrow && LANG_SHORT[LANG]) ? LANG_SHORT[LANG] : LANG_NAME[LANG];
  }

  /* The region entry pages (/ja/, /vi/ …) take their language from the path,
     so the dropdown on those pages moves to the matching entry page. Reloading
     or sharing the address then keeps the language that is on screen. */
  function langEntryHref(lang) {
    var dir = (lang === 'en') ? '../' : '../' + lang + '/';
    return dir + (window.location.hash || '');
  }

  function selectLang(lang, persist) {
    if (LANGS.indexOf(lang) === -1) lang = 'en';
    if (PAGE_LANG) {
      var queryLang = null;
      try { queryLang = new URLSearchParams(window.location.search).get('lang'); } catch (e) { /* ignore */ }
      if (lang !== PAGE_LANG || queryLang) {
        if (persist) {
          try { localStorage.setItem('ksp_lang', lang); } catch (e) { /* storage blocked */ }
        }
        window.location.href = langEntryHref(lang);
        return;
      }
    }
    loadPack(lang).then(function () {
      applyLang(lang, persist);
      if (persist) syncLangQuery();
    });
  }

  /* about.html / privacy.html / contact.html are one file per page opened with
     ?lang=xx, and the root page can be opened with ?lang=xx too (guide links do
     this). After a dropdown switch, put the chosen language back into the
     address so a reload (or a shared link) stays in that language. */
  function syncLangQuery() {
    if (PAGE_LANG) return;
    try {
      var url = new URL(window.location.href);
      var hasQ = url.searchParams.has('lang');
      var isSub = (PAGE === 'about' || PAGE === 'privacy' || PAGE === 'contact');
      if (!hasQ && !isSub) return;
      if (url.searchParams.get('lang') === LANG) return;
      url.searchParams.set('lang', LANG);
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (e) { /* old browser */ }
  }

  /* Internal links written in the page or in a translated pack (index,
     about, privacy, contact) keep the language the visitor is reading. */
  function localizeLinks() {
    $$('a[href]').forEach(function (a) {
      if (a.hasAttribute('data-lang-link')) return;
      var href = a.getAttribute('href') || '';
      if (!href || /^(https?:|mailto:|tel:|#|javascript:)/i.test(href)) return;
      var m = href.match(/^((?:\.\.\/)*)([^?#]+)(\?[^#]*)?(#.*)?$/);
      if (!m) return;
      var base = m[1], path = m[2], hash = m[4] || '';
      var slash = path.lastIndexOf('/');
      var dir = slash === -1 ? '' : path.slice(0, slash + 1);
      var name = path.slice(slash + 1);
      if (dir.indexOf('guides/') !== -1) return;
      if (name === 'about.html' || name === 'privacy.html' || name === 'contact.html' || name === 'index.html') {
        a.setAttribute('href', base + dir + name + '?lang=' + LANG + hash);
      }
    });
  }

  /* ================================================================
     Tax refund table — Global Tax Free published bands (80 steps)
     Each entry: [minimum, upper bound exclusive, refund in KRW]
     ================================================================ */

  var BANDS = [
    [15000, 30000, 1000], [30000, 50000, 2000], [50000, 75000, 3000], [75000, 100000, 5000],
    [100000, 125000, 7000], [125000, 150000, 8000], [150000, 175000, 9000], [175000, 200000, 10000],
    [200000, 225000, 12000], [225000, 250000, 13000], [250000, 275000, 15000], [275000, 300000, 17000],
    [300000, 325000, 19000], [325000, 350000, 21000], [350000, 375000, 23000], [375000, 400000, 25000],
    [400000, 425000, 27000], [425000, 450000, 28000], [450000, 475000, 30000], [475000, 500000, 32000],
    [500000, 550000, 35000], [550000, 600000, 37000], [600000, 650000, 41000], [650000, 700000, 45000],
    [700000, 750000, 50000], [750000, 800000, 53000], [800000, 850000, 57000], [850000, 900000, 60000],
    [900000, 950000, 65000], [950000, 1000000, 68000], [1000000, 1100000, 75000], [1100000, 1200000, 80000],
    [1200000, 1300000, 90000], [1300000, 1400000, 95000], [1400000, 1500000, 105000], [1500000, 1600000, 110000],
    [1600000, 1700000, 115000], [1700000, 1800000, 127000], [1800000, 1900000, 135000], [1900000, 2000000, 140000],
    [2000000, 2100000, 150000], [2100000, 2200000, 155000], [2200000, 2300000, 160000], [2300000, 2400000, 170000],
    [2400000, 2500000, 177000], [2500000, 2600000, 185000], [2600000, 2700000, 190000], [2700000, 2800000, 200000],
    [2800000, 2900000, 210000], [2900000, 3000000, 215000], [3000000, 3100000, 225000], [3100000, 3200000, 230000],
    [3200000, 3300000, 235000], [3300000, 3400000, 240000], [3400000, 3500000, 250000], [3500000, 3600000, 260000],
    [3600000, 3700000, 270000], [3700000, 3800000, 280000], [3800000, 3900000, 285000], [3900000, 4000000, 290000],
    [4000000, 4100000, 300000], [4100000, 4200000, 310000], [4200000, 4300000, 315000], [4300000, 4400000, 320000],
    [4400000, 4500000, 333000], [4500000, 4600000, 340000], [4600000, 4700000, 350000], [4700000, 4800000, 360000],
    [4800000, 4900000, 370000], [4900000, 5000000, 380000], [5000000, 5100000, 390000], [5100000, 5200000, 400000],
    [5200000, 5300000, 410000], [5300000, 5400000, 420000], [5400000, 5500000, 430000], [5500000, 5600000, 440000],
    [5600000, 5700000, 450000], [5700000, 5800000, 460000], [5800000, 5900000, 470000], [5900000, 6000000, 480000]
  ];

  var MIN_PURCHASE = 15000;
  var INSTANT_CAP = 1000000;
  var TOTAL_CAP = 5000000;
  var DOWNTOWN_CAP = 6000000;
  var FLAT_FROM = 6000000;

  function vatInside(price) {
    return Math.round(price * 10 / 110);
  }

  /* returns { refund, band } or null when the receipt is too small */
  function refundFor(price) {
    if (price < MIN_PURCHASE) return null;
    if (price >= FLAT_FROM) {
      var r = Math.floor(vatInside(price) * 0.9 / 100) * 100;
      return { refund: r, band: null };
    }
    for (var i = 0; i < BANDS.length; i++) {
      if (price >= BANDS[i][0] && price < BANDS[i][1]) {
        return { refund: BANDS[i][2], band: BANDS[i] };
      }
    }
    return null;
  }

  function bandText(band) {
    if (!band) return msg('bandUp');
    return '₩' + fmt(band[0]) + ' – ₩' + fmt(band[1] - 1);
  }

  function calcRefund() {
    if (!$('#r-price')) return;

    var price = readNum($('#r-price'));
    var methodEl = $('input[name="r-method"]:checked');
    var method = methodEl ? methodEl.value : 'instant';
    var curEl = $('input[name="r-cur"]:checked');
    var cur = curEl ? curEl.value : 'USD';
    var rate = readNum($('#r-rate'));

    var vat = price > 0 ? vatInside(price) : 0;
    var hit = refundFor(price);
    var refund = hit ? hit.refund : 0;
    var fee = vat - refund;
    var effPct = price > 0 ? (refund / price) * 100 : 0;
    var sharePct = vat > 0 ? Math.round((refund / vat) * 100) : 0;

    /* headline */
    var main = $('.refund[data-result="refund"]');
    var amountEl = $('#r-refund');
    if (amountEl) amountEl.textContent = fmt(refund);
    if (main) main.classList.toggle('is-empty', price <= 0 || !hit);

    var sub = $('#r-sub');
    if (sub) {
      if (price <= 0) {
        sub.textContent = '—';
      } else if (!hit) {
        sub.textContent = msg('subNone');
      } else {
        sub.innerHTML = '≈ <b>' + money(cur, refund, rate) + '</b>';
      }
    }

    /* the two numbers kept on the surface: what you actually pay, and how
       this method pays the refund back */
    setText('#r-net', krw(price - refund));
    setText('#r-status', method === 'instant' ? msg('statusInstant') : msg('statusAirport'));

    /* rows */
    setText('#r-row-price', krw(price));
    setText('#r-row-vat', krw(vat));
    setText('#r-row-fee', fee > 0 ? krw(-fee) : '₩0');
    setText('#r-row-refund', krw(refund));
    setText('#r-band', price >= FLAT_FROM ? msg('bandUp') : (hit ? bandText(hit.band) : '—'));

    setText('#r-eff', pct1(effPct));
    setText('#r-share', sharePct + '%');

    /* method footnote */
    setText('#r-method-foot', method === 'instant' ? msg('footInstant') : msg('footAirport'));

    /* currency hint */
    var hint = $('#r-rate-hint');
    if (hint) hint.textContent = msg('rateHint', { cur: cur });

    /* live limit warning band + cashier screen follow the inputs */
    updateRefundWarn(price, method);
    updateCashier(price, method);

    /* insight */
    var box = $('#r-insight');
    if (box) {
      var text = '';
      var warn = false;

      if (price <= 0) {
        text = msg('typeFirst');
      } else if (!hit) {
        var need = MIN_PURCHASE - price;
        var atMin = refundFor(MIN_PURCHASE);
        text = msg('belowMin', { gap: krw(need), refund: krw(atMin ? atMin.refund : 0) });
        warn = true;
      } else if (method === 'instant' && price >= INSTANT_CAP) {
        text = msg('instantOver');
        warn = true;
      } else if (method === 'airport' && price > DOWNTOWN_CAP) {
        text = msg('downtownOver');
      } else if (price >= FLAT_FROM) {
        text = msg('topBand');
      } else if (hit.band) {
        var next = null;
        for (var i = 0; i < BANDS.length; i++) {
          if (BANDS[i][0] === hit.band[1]) { next = BANDS[i]; break; }
        }
        if (next) {
          var gap = next[0] - price;
          text = msg('nextStep', {
            gap: krw(gap),
            refund: krw(next[2]),
            diff: krw(next[2] - refund)
          });
        } else {
          text = msg('normal', { refund: krw(refund), vat: krw(vat), pct: pct1(effPct) });
        }
      } else {
        text = msg('normal', { refund: krw(refund), vat: krw(vat), pct: pct1(effPct) });
      }

      box.innerHTML = text;
      box.classList.toggle('is-warn', warn);
      box.hidden = !text;
    }
  }

  /* Dynamic warning band under the refund headline:
       receipt < ₩15,000            → not eligible
       receipt > ₩5,000,000         → trip total cap for instant refunds
       instant and >= ₩1,000,000    → cannot be refunded at checkout (+ switch button) */
  function updateRefundWarn(price, method) {
    var band = $('#r-warn');
    if (!band) return;
    var textEl = $('#r-warn-text');
    var btn = $('#r-warn-switch');
    var text = '';
    var kind = 'none';
    var showBtn = false;

    if (price > 0 && price < MIN_PURCHASE) {
      kind = 'min';
      text = msg('warnMin');
    } else if (price > TOTAL_CAP) {
      kind = 'total';
      text = msg('warnTotal');
    } else if (method === 'instant' && price >= INSTANT_CAP) {
      kind = 'cap';
      text = msg('warnCap');
      showBtn = true;
    }

    band.hidden = !text;
    band.className = 'warn-band' + (text ? ' is-warn' : '');
    band.setAttribute('data-kind', kind);
    if (textEl) textEl.textContent = text;
    if (btn) {
      btn.hidden = !showBtn;
      btn.textContent = msg('warnSwitch');
    }
  }

  /* Full-screen "Show to cashier" card — Korean sentences the staff reads. */
  function updateCashier(price, method) {
    var inst = $('#cashier-say-instant');
    var doc = $('#cashier-say-doc');
    var isInstant = method === 'instant';
    if (inst) inst.hidden = !isInstant;
    if (doc) doc.hidden = isInstant;
    var amt = $('#cashier-amt');
    if (amt) amt.textContent = price > 0 ? krw(price) : '';
  }

  var cashierModal = null;
  var cashierLastFocus = null;

  function openCashier() {
    if (!cashierModal) return;
    cashierLastFocus = document.activeElement;
    cashierModal.hidden = false;
    document.documentElement.classList.add('modal-open');
    var closeBtn = $('#cashier-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeCashier() {
    if (!cashierModal || cashierModal.hidden) return;
    cashierModal.hidden = true;
    document.documentElement.classList.remove('modal-open');
    if (cashierLastFocus && cashierLastFocus.focus) cashierLastFocus.focus();
  }

  /* ================================================================
     Sizes
     ================================================================ */

  var SHOE_MIN = 200;
  var SHOE_MAX = 320;

  function shoeConvert(mm) {
    var cm = mm / 10;
    return {
      usW: roundHalf(8 + (mm - 250) / 10),
      usM: roundHalf(7 + (mm - 250) / 10),
      eu: roundHalf(1.5 * cm + 2),
      jp: cm
    };
  }

  var WOMEN = [
    { kr: 85, intl: 'XS', legacy: '44', jp: 'S', us: 'XS', eu: '34' },
    { kr: 90, intl: 'S', legacy: '55', jp: 'M', us: 'S', eu: '36' },
    { kr: 95, intl: 'M', legacy: '66', jp: 'L', us: 'M', eu: '38' },
    { kr: 100, intl: 'L', legacy: '77', jp: 'XL', us: 'L', eu: '40' },
    { kr: 105, intl: 'XL', legacy: '88', jp: '3L', us: 'XL', eu: '42' }
  ];

  var MEN = [
    { kr: 90, intl: 'XS', jp: 'S', us: 'XS', eu: '44' },
    { kr: 95, intl: 'S', jp: 'M', us: 'S', eu: '46' },
    { kr: 100, intl: 'M', jp: 'L', us: 'M', eu: '48' },
    { kr: 105, intl: 'L', jp: 'XL', us: 'L', eu: '50' },
    { kr: 110, intl: 'XL', jp: '3L', us: 'XL', eu: '52' }
  ];

  function currentCat() {
    var el = $('input[name="s-cat"]:checked');
    return el ? el.value : 'shoes';
  }

  function nearestRow(rows, value) {
    var best = rows[0];
    var bestDiff = Math.abs(rows[0].kr - value);
    rows.forEach(function (r) {
      var d = Math.abs(r.kr - value);
      if (d < bestDiff) { best = r; bestDiff = d; }
    });
    return best;
  }

  function buildSizeChips(cat) {
    var box = $('#s-chips');
    if (!box) return;
    /* Rebuilding while a click is in flight would destroy the button between
       mousedown and mouseup, so only rebuild when the category really changes. */
    if (box.getAttribute('data-cat') === cat) return;
    box.setAttribute('data-cat', cat);
    var values = cat === 'shoes' ? [240, 250, 260, 270]
      : (cat === 'women' ? [85, 90, 95, 100, 105] : [90, 95, 100, 105, 110]);
    box.innerHTML = values.map(function (v) {
      return '<button type="button" class="chip" data-for="s-size" data-set="' + v + '">' + v + '</button>';
    }).join('');
  }

  function setSizeShell(cat) {
    if (cat === 'shoes') {
      setText('#s-size-label', msg('shoeLabel'));
      setText('#s-size-hint', msg('shoeHint'));
      setText('#s-size-unit', msg('shoeUnit'));
      setText('#s-size-foot', msg('shoeFoot'));
    } else {
      setText('#s-size-label', msg('topLabel'));
      setText('#s-size-hint', cat === 'women' ? msg('topWomanHint') : msg('topManHint'));
      setText('#s-size-unit', msg('topUnit'));
      setText('#s-size-foot', msg('topFoot'));
    }
    var label = $('#s-size-label');
    if (label) label.setAttribute('for', 's-size');
    buildSizeChips(cat);
  }

  function sizeTable(cat, marker) {
    var head = '';
    var body = '';
    var th = function (label, num) {
      return '<th scope="col"' + (num ? ' class="num"' : '') + '>' + label + '</th>';
    };

    if (cat === 'shoes') {
      head = th(msg('thKRmm')) + th(msg('thUSW'), 1) + th(msg('thUSM'), 1) + th(msg('thEU'), 1) + th(msg('thJP'), 1);
      var mm;
      for (mm = 220; mm <= 290; mm += 10) {
        var c = shoeConvert(mm);
        var on = marker === mm ? ' class="on"' : '';
        body += '<tr' + on + '><td>' + mm + '</td><td class="num">' + sizeLabel(c.usW) + '</td><td class="num">' +
          sizeLabel(c.usM) + '</td><td class="num">' + sizeLabel(c.eu) + '</td><td class="num">' + c.jp.toFixed(1) + '</td></tr>';
      }
    } else if (cat === 'women') {
      head = th(msg('thKR'), 1) + th(msg('thLegacy'), 1) + th(msg('thIntl')) + th(msg('thJPtop')) +
        th(msg('thUS')) + th(msg('thEU'), 1);
      WOMEN.forEach(function (r) {
        body += '<tr' + (marker === r.kr ? ' class="on"' : '') + '><td>' + r.kr + '</td><td class="num">' + r.legacy +
          '</td><td>' + r.intl + '</td><td>' + r.jp + '</td><td>' + r.us + '</td><td class="num">' + r.eu + '</td></tr>';
      });
    } else {
      head = th(msg('thKR'), 1) + th(msg('thIntl')) + th(msg('thJPtop')) + th(msg('thUS')) + th(msg('thEU'), 1);
      MEN.forEach(function (r) {
        body += '<tr' + (marker === r.kr ? ' class="on"' : '') + '><td>' + r.kr + '</td><td>' + r.intl +
          '</td><td>' + r.jp + '</td><td>' + r.us + '</td><td class="num">' + r.eu + '</td></tr>';
      });
    }

    return '<table class="tbl-size"><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table>';
  }

  function convCell(label, value) {
    return '<div><div class="k">' + label + '</div><div class="v">' + value + '</div></div>';
  }

  function calcSizes() {
    if (!$('#s-size')) return;

    var cat = currentCat();
    var raw = readNum($('#s-size'));
    setSizeShell(cat);

    var conv = $('#s-conv');
    var noteEl = $('#s-conv-note');
    var resLabel = $('#s-res-label');
    var insight = $('#s-insight');
    var tableBox = $('#s-table');
    var tableDesc = $('#s-table-desc');
    var warn = false;

    setText('#s-table-title', msg('tableTitle'));

    if (cat === 'shoes') {
      var mm = Math.round(raw);
      var inRange = mm >= SHOE_MIN && mm <= SHOE_MAX;
      var c = shoeConvert(inRange ? mm : 250);

      if (conv) {
        conv.innerHTML = convCell(msg('cUSW'), sizeLabel(c.usW)) +
          convCell(msg('cUSM'), sizeLabel(c.usM)) +
          convCell(msg('cEU'), sizeLabel(c.eu)) +
          convCell(msg('cJP'), c.jp.toFixed(1));
      }
      if (resLabel) resLabel.textContent = msg('resShoe', { n: fmt(inRange ? mm : 250) });
      if (noteEl) { noteEl.hidden = true; noteEl.textContent = ''; }

      var marker = inRange ? Math.round(mm / 5) * 5 : 250;
      marker = Math.min(290, Math.max(220, marker));
      var shoeKey = LANG + '|shoes:' + marker;
      if (tableBox && tableBox.getAttribute('data-key') !== shoeKey) {
        tableBox.innerHTML = sizeTable('shoes', inRange ? marker : 250);
        tableBox.setAttribute('data-key', shoeKey);
      }
      if (tableDesc) tableDesc.textContent = msg('tableShoe');

      if (insight) {
        if (!inRange) {
          insight.innerHTML = msg('shoeRange');
          warn = true;
        } else {
          insight.innerHTML = msg('shoeInsight', { n: fmt(mm), cm: c.jp.toFixed(1) });
        }
      }
    } else {
      var rows = cat === 'women' ? WOMEN : MEN;
      var value = Math.round(raw);
      var row = nearestRow(rows, value);
      var snapped = value !== row.kr;

      if (conv) {
        conv.innerHTML = convCell(msg('cIntl'), row.intl) + convCell(msg('cJP'), row.jp) +
          convCell(msg('cUS'), row.us) + convCell(msg('cEU'), row.eu);
      }
      if (resLabel) resLabel.textContent = cat === 'women' ? msg('resWoman', { n: row.kr }) : msg('resMan', { n: row.kr });

      if (noteEl) {
        if (cat === 'women') {
          noteEl.hidden = false;
          noteEl.textContent = msg('legacyLine', { legacy: row.legacy, kr: row.kr });
        } else {
          noteEl.hidden = true;
          noteEl.textContent = '';
        }
      }

      var topKey = LANG + '|' + cat + ':' + row.kr;
      if (tableBox && tableBox.getAttribute('data-key') !== topKey) {
        tableBox.innerHTML = sizeTable(cat, row.kr);
        tableBox.setAttribute('data-key', topKey);
      }
      if (tableDesc) tableDesc.textContent = cat === 'women' ? msg('tableWoman') : msg('tableMan');

      if (insight) {
        if (snapped) {
          insight.innerHTML = msg('snap', { n: row.kr });
        } else if (cat === 'women') {
          insight.innerHTML = msg('womanInsight', { n: row.kr, intl: row.intl, legacy: row.legacy });
        } else {
          insight.innerHTML = msg('manInsight', { n: row.kr, intl: row.intl });
        }
      }
    }

    if (insight) insight.classList.toggle('is-warn', warn);
    /* a warning needs to be seen: open the folded note when something is off */
    var sDet = $('#s-details');
    if (sDet && warn) sDet.open = true;
  }

  /* ================================================================
     Discount / split / currency
     ================================================================ */

  function calcDiscount() {
    if (!$('#d-price')) return;

    var price = readNum($('#d-price'));
    var discRaw = readNum($('#d-disc'));
    var disc = Math.min(100, Math.max(0, discRaw));
    var removeVat = $('#d-vat') ? $('#d-vat').checked : false;
    var curEl = $('input[name="d-cur"]:checked');
    var cur = curEl ? curEl.value : 'USD';
    var rate = readNum($('#d-rate'));
    var people = Math.max(1, Math.round(readNum($('#d-split')) || 1));

    var afterDiscount = price * (1 - disc / 100);
    var total = removeVat ? afterDiscount / 1.1 : afterDiscount;
    var vatCut = afterDiscount - total;
    var saved = price - total;

    var main = $('.refund[data-result="discount"]');
    var amountEl = $('#d-total');
    if (amountEl) amountEl.textContent = fmt(total);
    if (main) main.classList.toggle('is-empty', price <= 0);

    var sub = $('#d-sub');
    if (sub) {
      sub.innerHTML = price > 0 ? '≈ <b>' + money(cur, total, rate) + '</b>' : '—';
    }

    var saveEl = $('#d-saved');
    if (saveEl) {
      saveEl.textContent = price > 0 ? msg('save', { saved: krw(saved) }) : '';
      saveEl.hidden = !(price > 0);
    }

    var splitBox = $('#d-split-box');
    if (splitBox) splitBox.hidden = people < 2;

    var cap = $('#d-res-cap');
    if (cap) cap.textContent = disc > 0 ? msg('capDisc', { d: sizeLabel(disc) }) : msg('capNone');

    setText('#d-row-price', krw(price));
    setText('#d-row-disc-k', msg('discK', { d: sizeLabel(disc) }));
    setText('#d-row-disc', disc > 0 ? krw(-(price - afterDiscount)) : '₩0');

    /* VAT is shown as a plain reference figure while it is still inside the
       price; only when the duty-free switch really takes it out does it
       become a deduction with a minus sign. */
    var vatRow = $('#d-row-vat-row');
    if (vatRow) vatRow.hidden = false;
    setText('#d-row-vat-k', removeVat ? msg('rowVatRemoved') : msg('rowVatRef'));
    var vatEl = $('#d-row-vat');
    if (vatEl) {
      if (removeVat) {
        vatEl.textContent = krw(-(afterDiscount - total));
        vatEl.classList.add('minus');
      } else {
        vatEl.textContent = krw(afterDiscount * 10 / 110);
        vatEl.classList.remove('minus');
      }
    }
    setText('#d-row-total', krw(total));

    setText('#d-each', krw(total / people));
    setText('#d-each-home', money(cur, total / people, rate));

    var hint = $('#d-rate-hint');
    if (hint) hint.textContent = msg('rateHint', { cur: cur });

    var box = $('#d-insight');
    if (box) {
      var text = '';
      if (price > 0) {
        text = people > 1
          ? msg('t3split', {
              n: people,
              each: krw(total / people),
              eachHome: money(cur, total / people, rate)
            })
          : msg('t3one', { total: krw(total), home: money(cur, total, rate) });
        if (removeVat) text += ' ' + msg('t3vat', { vat: krw(vatCut) });
      }
      box.innerHTML = text;
      box.hidden = !text;
      box.classList.remove('is-warn');
    }
  }

  /* ================================================================
     Small DOM helpers
     ================================================================ */

  function setText(sel, text) {
    var el = $(sel);
    if (el) el.textContent = text;
  }

  /* ================================================================
     Tabs
     ================================================================ */

  var TAB_NAMES = ['refund', 'sizes', 'discount'];

  function selectTab(name, updateHash) {
    if (TAB_NAMES.indexOf(name) === -1) return;
    $$('.tab-panel').forEach(function (p) {
      p.hidden = p.id !== 'panel-' + name;
    });
    $$('.tab').forEach(function (b) {
      var on = b.getAttribute('data-tab') === name;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    syncNav(name);
    if (updateHash !== false && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '#' + name);
    }
  }

  /* Header menu: the active underline follows the calculator now on screen. */
  function syncNav(name) {
    $$('.nav a[data-goto]').forEach(function (a) {
      var on = a.getAttribute('data-goto') === name;
      if (on) {
        a.classList.add('on');
        a.setAttribute('aria-current', 'page');
      } else {
        a.classList.remove('on');
        a.removeAttribute('aria-current');
      }
    });
  }

  function goToTab(name) {
    selectTab(name);
    var tabs = $('.tabs');
    if (tabs && tabs.getBoundingClientRect().top < 0) {
      var y = tabs.getBoundingClientRect().top + window.pageYOffset - 76;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  }

  $$('.tab').forEach(function (btn, idx) {
    btn.addEventListener('click', function () {
      selectTab(btn.getAttribute('data-tab'));
    });
    btn.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight') next = (idx + 1) % TAB_NAMES.length;
      if (e.key === 'ArrowLeft') next = (idx - 1 + TAB_NAMES.length) % TAB_NAMES.length;
      if (e.key === 'Home') next = 0;
      if (e.key === 'End') next = TAB_NAMES.length - 1;
      if (next !== null) {
        e.preventDefault();
        var target = $$('.tab')[next];
        target.focus();
        selectTab(target.getAttribute('data-tab'));
      }
    });
  });

  $$('[data-goto]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      goToTab(a.getAttribute('data-goto'));
    });
  });

  window.addEventListener('hashchange', function () {
    var h = (window.location.hash || '').replace('#', '');
    if (TAB_NAMES.indexOf(h) !== -1) selectTab(h, false);
    openFold(h);
  });

  /* guide folds: <details id="guide-..."> — open when a link or the URL points at one */
  function openFold(id) {
    if (!id) return;
    var el = document.getElementById(id);
    if (el && el.tagName === 'DETAILS') el.open = true;
  }
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="#guide-"]') : null;
    if (a) openFold((a.getAttribute('href') || '').slice(1));
  });

  /* ================================================================
     Input behaviour
     ================================================================ */

  function attachMoneyFormat(el) {
    el.addEventListener('input', function () {
      var raw = el.value;
      var caret = el.selectionStart === null ? raw.length : el.selectionStart;
      var digitsBefore = raw.slice(0, caret).replace(/\D/g, '').length;
      var digits = raw.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
      if (digits.length > 12) digits = digits.slice(0, 12);
      var out = digits ? Number(digits).toLocaleString('en-US') : '';
      el.value = out;

      var pos = out.length;
      if (digitsBefore === 0) {
        pos = 0;
      } else {
        var seen = 0;
        for (var i = 0; i < out.length; i++) {
          var ch = out.charAt(i);
          if (ch >= '0' && ch <= '9') {
            seen++;
            if (seen === digitsBefore) { pos = i + 1; break; }
          }
        }
      }
      try { el.setSelectionRange(pos, pos); } catch (e) { /* ignore */ }
    });
  }

  function attachPercentFilter(el) {
    el.addEventListener('input', function () {
      var cleaned = el.value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
      if (cleaned.length > 5) cleaned = cleaned.slice(0, 5);
      if (cleaned !== el.value) el.value = cleaned;
    });
  }

  function attachRateFilter(el) {
    el.addEventListener('input', function () {
      var cleaned = el.value.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
      if (cleaned.length > 9) cleaned = cleaned.slice(0, 9);
      if (cleaned !== el.value) el.value = cleaned;
    });
  }

  function attachCountFilter(el) {
    el.addEventListener('input', function () {
      var cleaned = el.value.replace(/\D/g, '').slice(0, 2);
      if (cleaned !== el.value) el.value = cleaned;
    });
  }

  /* ================================================================
     Chips and resets (delegated so rebuilt chip rows keep working)
     ================================================================ */

  var DEFAULTS = {
    refund: { 'r-price': '100,000', method: 'instant', cur: 'USD' },
    sizes: { 's-size': '250', cat: 'shoes' },
    discount: { 'd-price': '30,000', 'd-disc': '10', 'd-split': '2', vat: false, cur: 'USD' }
  };

  function setInput(id, value) {
    var el = $('#' + id);
    if (!el) return;
    el.value = value;
    if (id === 'r-rate') rateUserEdited.r = false;
    if (id === 'd-rate') rateUserEdited.d = false;
  }

  function resetTab(name) {
    var d = DEFAULTS[name];
    if (!d) return;
    Object.keys(d).forEach(function (key) {
      if (key === 'method' || key === 'cur' || key === 'cat' || key === 'vat') return;
      setInput(key, d[key]);
    });
    if (name === 'refund') {
      var m = $('input[name="r-method"][value="' + d.method + '"]');
      if (m) m.checked = true;
      var c = $('input[name="r-cur"][value="' + d.cur + '"]');
      if (c) c.checked = true;
      setInput('r-rate', String(CURINFO[d.cur].ref));
    }
    if (name === 'sizes') {
      var cat = $('input[name="s-cat"][value="' + d.cat + '"]');
      if (cat) cat.checked = true;
    }
    if (name === 'discount') {
      var v = $('#d-vat');
      if (v) v.checked = !!d.vat;
      var dc = $('input[name="d-cur"][value="' + d.cur + '"]');
      if (dc) dc.checked = true;
      setInput('d-rate', String(CURINFO[d.cur].ref));
    }
    renderAll();
  }

  function handleChip(chip) {
    var target = $('#' + chip.getAttribute('data-for'));
    if (!target) return;

    if (chip.hasAttribute('data-add')) {
      var base = readNum(target);
      var next = Math.max(0, base + Number(chip.getAttribute('data-add')));
      target.value = next ? next.toLocaleString('en-US') : '';
    } else if (chip.hasAttribute('data-set')) {
      var set = chip.getAttribute('data-set');
      if (set === '') {
        target.value = '';
      } else if (target.hasAttribute('data-money')) {
        target.value = Number(set).toLocaleString('en-US');
      } else {
        target.value = set;
      }
    }
    renderAll();
    target.focus();
  }

  document.addEventListener('click', function (e) {
    var chip = e.target.closest ? e.target.closest('.chip') : null;
    if (chip) { handleChip(chip); return; }
    var reset = e.target.closest ? e.target.closest('[data-reset]') : null;
    if (reset) resetTab(reset.getAttribute('data-reset'));
  });

  /* ================================================================
     Language menu
     ================================================================ */

  var langBtn = $('#langBtn');
  var langMenu = $('#langMenu');

  if (langBtn && langMenu) {
    var items = $$('#langMenu li[role="option"]');

    var closeMenu = function () {
      langMenu.hidden = true;
      langBtn.setAttribute('aria-expanded', 'false');
    };
    var openMenu = function () {
      langMenu.hidden = false;
      langBtn.setAttribute('aria-expanded', 'true');
    };

    langBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (langMenu.hidden) openMenu(); else closeMenu();
    });
    langBtn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        openMenu();
        var current = $('#langMenu li[aria-selected="true"]') || items[0];
        if (current) current.focus();
      }
    });

    items.forEach(function (li) {
      li.tabIndex = -1;
      li.addEventListener('click', function () {
        selectLang(li.getAttribute('data-lang'), true);
        closeMenu();
        langBtn.focus();
      });
      li.addEventListener('keydown', function (e) {
        var i = items.indexOf(li);
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectLang(li.getAttribute('data-lang'), true);
          closeMenu();
          langBtn.focus();
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          items[Math.min(i + 1, items.length - 1)].focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          items[Math.max(i - 1, 0)].focus();
        } else if (e.key === 'Escape') {
          closeMenu();
          langBtn.focus();
        }
      });
    });

    document.addEventListener('click', function (e) {
      if (!langMenu.hidden && !langMenu.contains(e.target) && e.target !== langBtn) closeMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !langMenu.hidden) { closeMenu(); langBtn.focus(); }
    });
  }

  /* ================================================================
     Contact form (contact.html) — posts to the LingoQR Worker's shared
     /api/feedback endpoint. No third-party service, no database of our own.
     ================================================================ */

  var FEEDBACK_URL = 'https://pickscanqr.com/api/feedback';

  function initContactForm() {
    var form = $('#contactForm');
    if (!form) return;

    var openedAt = Date.now();
    var catEl = $('#cf-cat');
    var msgEl = $('#cf-msg');
    var contactEl = $('#cf-contact');
    var hpEl = $('#cf-hp');
    var btn = $('#cf-send');
    var statusEl = $('#cf-status');
    var doneEl = $('#cf-done');
    var againBtn = $('#cf-again');
    var busy = false;

    /* dynamic messages live as hidden [data-i18n] templates so they follow
       the language on screen the same way the rest of the page does */
    function tpl(key) {
      var el = $('#cf-tpl [data-i18n="' + key + '"]');
      return el ? el.textContent : '';
    }

    function setStatus(kind, key) {
      statusEl.className = 'cstatus is-' + kind;
      statusEl.textContent = tpl(key);
      statusEl.setAttribute('data-i18n', key);
      statusEl.hidden = false;
    }

    function clearStatus() {
      statusEl.hidden = true;
      statusEl.textContent = '';
      statusEl.removeAttribute('data-i18n');
    }

    function setBusy(on) {
      busy = on;
      btn.disabled = on;
      btn.textContent = on ? tpl('contact.sending') : tpl('contact.submit');
    }

    msgEl.addEventListener('input', clearStatus);
    contactEl.addEventListener('input', clearStatus);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;

      var message = (msgEl.value || '').trim();
      var contact = (contactEl.value || '').trim();

      if (!message) {
        setStatus('err', 'contact.errEmpty');
        msgEl.focus();
        return;
      }
      if (contact && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) {
        setStatus('err', 'contact.errEmail');
        contactEl.focus();
        return;
      }

      var payload = {
        source: 'kshop-pass',
        category: catEl ? catEl.value : 'other',
        message: message,
        page: window.location.href,
        locale: LANG,
        hp: hpEl ? hpEl.value : '',
        elapsed_ms: Date.now() - openedAt
      };
      if (contact) payload.contact = contact;

      clearStatus();
      setBusy(true);

      fetch(FEEDBACK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (res) {
        if (res.status === 201) {
          form.hidden = true;
          doneEl.hidden = false;
          if (againBtn) againBtn.focus();
        } else {
          setBusy(false);
          setStatus('err', 'contact.errBody');
        }
      }).catch(function () {
        setBusy(false);
        setStatus('err', 'contact.errBody');
      });
    });

    if (againBtn) {
      againBtn.addEventListener('click', function () {
        form.reset();
        clearStatus();
        setBusy(false);
        form.hidden = false;
        doneEl.hidden = true;
        msgEl.focus();
      });
    }
  }

  /* ================================================================
     Offline (PWA) — service worker, footer badge, install button
     ================================================================ */
  function initPwa() {
    var area = $('[data-sw-area]');
    var badge = $('[data-sw-badge]');
    var installBtns = $$('[data-sw-install]');
    var installEvt = null;

    function showBadge() {
      if (!badge) return;
      if (area) area.hidden = false;
      badge.hidden = false;
    }

    /* sw.js sits beside the manifest, one level up from language pages and
       three levels up from guide articles; scope is that same folder. */
    function start() {
      if (!('serviceWorker' in navigator)) return;
      var link = $('link[rel="manifest"]');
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

    /* Android/Chrome only: a small option, never a popup. */
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      installEvt = e;
      if (area) area.hidden = false;
      installBtns.forEach(function (btn) { btn.hidden = false; });
    });
    window.addEventListener('appinstalled', function () {
      installEvt = null;
      installBtns.forEach(function (btn) { btn.hidden = true; });
    });
    installBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!installEvt) return;
        var evt = installEvt;
        installEvt = null;
        btn.hidden = true;
        try { evt.prompt(); } catch (e) { /* prompt unavailable */ }
      });
    });
  }

  /* ================================================================
     Boot
     ================================================================ */

  function renderAll() {
    calcRefund();
    calcSizes();
    calcDiscount();
  }

  function boot() {
    captureEnglish();

    /* Show-to-cashier card: open from the refund panel, close with the
       button, the backdrop or Esc. Pure client side, nothing leaves the page. */
    cashierModal = $('#cashierModal');
    var cashierBtn = $('#r-cashier');
    if (cashierBtn && cashierModal) {
      cashierBtn.addEventListener('click', openCashier);
      document.addEventListener('click', function (e) {
        if (e.target && e.target.closest && e.target.closest('[data-cashier-close]')) closeCashier();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !cashierModal.hidden) closeCashier();
      });
    }
    document.addEventListener('click', function (e) {
      var sw = e.target && e.target.closest ? e.target.closest('#r-warn-switch') : null;
      if (sw) {
        var air = $('input[name="r-method"][value="airport"]');
        if (air) {
          air.checked = true;
          renderAll();
          air.focus();
        }
      }
    });

    $$('input[data-money]').forEach(attachMoneyFormat);
    $$('input[data-percent]').forEach(attachPercentFilter);
    $$('input[data-rate]').forEach(function (el) {
      attachRateFilter(el);
      el.addEventListener('input', function () { rateUserEdited[el.id === 'd-rate' ? 'd' : 'r'] = true; });
    });
    $$('input[data-count]').forEach(attachCountFilter);

    $$('input[data-money], input[data-percent], input[data-rate], input[data-count], input[type="radio"], input[type="checkbox"]')
      .forEach(function (el) {
        el.addEventListener('input', renderAll);
        el.addEventListener('change', renderAll);
      });

    /* currency switch: fill the reference rate for the chosen currency */
    $$('input[name="r-cur"]').forEach(function (radio) {
      radio.addEventListener('change', function () {
        var info = CURINFO[radio.value];
        if (info) setInput('r-rate', String(info.ref));
        renderAll();
      });
    });
    $$('input[name="d-cur"]').forEach(function (radio) {
      radio.addEventListener('change', function () {
        var info = CURINFO[radio.value];
        if (info) setInput('d-rate', String(info.ref));
        renderAll();
      });
    });

    /* category switch: set a sensible starting size */
    $$('input[name="s-cat"]').forEach(function (radio) {
      radio.addEventListener('change', function () {
        setInput('s-size', radio.value === 'shoes' ? '250' : (radio.value === 'women' ? '95' : '100'));
        renderAll();
      });
    });

    var initialLang = (LANGS.indexOf(PAGE_LANG) !== -1) ? PAGE_LANG : 'en';
    try {
      var qs = new URLSearchParams(window.location.search);
      var q = qs.get('lang');
      var saved = localStorage.getItem('ksp_lang');
      if (q && LANGS.indexOf(q) !== -1) initialLang = q;
      else if (!PAGE_LANG && saved && LANGS.indexOf(saved) !== -1) initialLang = saved;
    } catch (e) { /* storage or URLSearchParams unavailable */ }

    var h = (window.location.hash || '').replace('#', '');
    if (TAB_NAMES.indexOf(h) !== -1) selectTab(h, false);
    else if ($('#panel-refund')) selectTab('refund', !h);
    openFold(h);

    applyLang(initialLang, false);
    if (initialLang !== 'en') selectLang(initialLang, false);

    if (window.matchMedia) {
      try {
        var narrowMq = window.matchMedia('(max-width:560px)');
        if (narrowMq.addEventListener) narrowMq.addEventListener('change', setLangButton);
        else if (narrowMq.addListener) narrowMq.addListener(setLangButton);
      } catch (e) { /* ignore */ }
    }

    initContactForm();
    initPwa();
    syncUntouchedRates();
    loadFx();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
