(function () {
  'use strict';
  var AR = '٠١٢٣٤٥٦٧٨٩';
  var $ = function (id) { return document.getElementById(id); };
  var root = document.documentElement;
  var elTitle = $('surah-title'), elMeta = $('surah-meta'), elKicker = $('surah-kicker'),
      elBism = $('bismillah'), elAyahs = $('ayahs'), elPrev = $('prev-surah'), elNext = $('next-surah'),
      elOverlay = $('overlay'), elList = $('slist'), elQ = $('q'), elResume = $('resume'),
      elChip = $('chip'), elChipRef = $('chip-ref'), elNote = $('note'), elProgress = $('progress').firstElementChild,
      elSheet = $('settings'), elSizeVal = $('size-val');
  var index = [], pages = [], juzs = [], cur = 1, curName = '', curPage = 0, selAyah = 0, selText = '';
  var mode = read('q.mode', 'flow');

  function toAr(n) { return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function read(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }

  /* ---------- theme: auto / dark / ivory ---------- */
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function resolveTheme(pref) { return pref === 'auto' ? (mq && mq.matches ? 'dark' : 'ivory') : pref; }
  function applyTheme() {
    var pref = read('q.theme', 'auto');
    var theme = resolveTheme(pref);
    root.setAttribute('data-theme', theme);
    var m = document.querySelector('meta[name=theme-color]');
    if (m) m.setAttribute('content', theme === 'dark' ? '#0c0c0e' : '#f7f3e9');
    var seg = $('theme-seg');
    if (seg) {
      [].forEach.call(seg.children, function (b) {
        b.setAttribute('aria-pressed', String(b.dataset.themePref === pref));
      });
    }
    var hint = $('theme-hint');
    if (hint) {
      hint.textContent = pref === 'auto'
        ? ('تلقائي: الآن ' + (theme === 'dark' ? 'داكن' : 'فاتح') + ' حسب إعداد جهازك.')
        : 'المظهر ثابت على اختيارك.';
    }
  }
  applyTheme();
  if (mq) {
    var onScheme = function () { if (read('q.theme', 'auto') === 'auto') applyTheme(); };
    if (mq.addEventListener) mq.addEventListener('change', onScheme);
    else if (mq.addListener) mq.addListener(onScheme);
  }
  $('theme-seg').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-theme-pref]');
    if (!b) return;
    store('q.theme', b.dataset.themePref);
    applyTheme();
  });

  /* ---------- font size ---------- */
  var steps = [0.9, 1, 1.12, 1.26];
  var si = steps.indexOf(parseFloat(read('q.scale', '1')));
  if (si < 0) si = 1;
  function applyScale() {
    root.style.setProperty('--qscale', String(steps[si]));
    store('q.scale', String(steps[si]));
    elSizeVal.textContent = toAr(Math.round(steps[si] * 100)) + '٪';
  }
  applyScale();
  $('btn-font-inc').addEventListener('click', function () { si = Math.min(steps.length - 1, si + 1); applyScale(); });
  $('btn-font-dec').addEventListener('click', function () { si = Math.max(0, si - 1); applyScale(); });

  /* ---------- settings sheet ---------- */
  function openSheet() { if (autoOn) setAuto(false); elSheet.hidden = false; document.body.style.overflow = 'hidden'; }
  function closeSheet() { elSheet.hidden = true; if (elOverlay.hidden) document.body.style.overflow = ''; }
  $('btn-settings').addEventListener('click', openSheet);
  $('btn-settings-close').addEventListener('click', closeSheet);
  elSheet.addEventListener('click', function (e) { if (e.target === elSheet) closeSheet(); });

  /* ---------- reading mode ---------- */
  function paintMode() {
    var seg = $('mode-seg');
    [].forEach.call(seg.children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === mode)); });
    $('mode-hint').textContent = mode === 'page'
      ? 'صفحات المصحف: ٦٠٤ صفحات كما في مصحف المدينة.'
      : 'متواصل: سورة كاملة في صفحة واحدة بلا انقطاع.';
  }
  paintMode();
  $('mode-seg').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-mode]'); if (!b) return;
    mode = b.dataset.mode; store('q.mode', mode); paintMode();
    if (mode === 'page') { var p = pageOf(cur, 1); go('#/p/' + p); }
    else { go('#/' + cur); }
    closeSheet();
  });

  /* ---------- surah list ---------- */
  function norm(s) {
    return String(s).replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627').replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647').trim();
  }
  function buildList() {
    elList.innerHTML = index.map(function (s) {
      return '<button class="si" type="button" data-n="' + s.n + '"><span class="n">' + toAr(s.n) + '</span>' +
        '<span class="nm">' + s.name + '</span><span class="c">' + toAr(s.count) + '</span></button>';
    }).join('');
  }
  elList.addEventListener('click', function (e) {
    var b = e.target.closest('.si'); if (!b) return;
    go(+b.dataset.n); closeIndex();
  });
  elQ.addEventListener('input', function () {
    var q = norm(elQ.value);
    [].forEach.call(elList.children, function (el) {
      var name = norm(el.querySelector('.nm').textContent);
      el.style.display = (!q || name.indexOf(q) > -1) ? '' : 'none';
    });
  });
  function openIndex() {
    if (autoOn) setAuto(false);
    elOverlay.hidden = false; document.body.style.overflow = 'hidden';
    var last = lastPos();
    if (last && last.n) {
      elResume.hidden = false;
      elResume.innerHTML = 'متابعة القراءة: <b>سورة ' + nameOf(last.n) + '</b> · آية ' + toAr(last.a);
    }
    elQ.value = '';
    [].forEach.call(elList.children, function (el) { el.style.display = ''; el.classList.toggle('on', +el.dataset.n === cur); });
    var on = elList.querySelector('.si.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'center' });
  }
  function closeIndex() { elOverlay.hidden = true; if (elSheet.hidden) document.body.style.overflow = ''; }
  $('btn-index').addEventListener('click', openIndex);
  $('btn-close').addEventListener('click', closeIndex);
  elResume.addEventListener('click', function () { var last = lastPos(); if (!last) return; go(last.n, last.a); closeIndex(); });
  function nameOf(n) { var s = index[n - 1]; return s ? s.name : ''; }

  /* ---------- position + progress ---------- */
  function lastPos() { try { return JSON.parse(read('q.pos', 'null')); } catch (e) { return null; } }
  var saveTimer = 0;
  function savePos() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var best = 1, nodes = elAyahs.children;
      for (var i = 0; i < nodes.length; i++) {
        if (nodes[i].getBoundingClientRect().top < 140) best = i + 1; else break;
      }
      store('q.pos', JSON.stringify({ n: cur, a: best }));
    }, 600);
  }
  function updateProgress() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var p = h > 0 ? Math.min(1, Math.max(0, (window.pageYOffset || 0) / h)) : 0;
    elProgress.style.width = (p * 100).toFixed(1) + '%';
  }
  window.addEventListener('scroll', function () { savePos(); updateProgress(); }, { passive: true });
  window.addEventListener('resize', function () { updateProgress(); fitPage(); });

  /* ---------- routing ---------- */
  function go(n, a) {
    if (typeof n === 'string') { location.hash = n; return; }
    var h = '#/' + n + (a ? ':' + a : '');
    if (location.hash === h) render(n, a); else location.hash = h;
  }
  function route() {
    var pg = /^#\/p\/(\d{1,3})/.exec(location.hash);
    if (pg) { renderPage(+pg[1]); return; }
    var m = /^#\/(\d{1,3})(?::(\d{1,3}))?/.exec(location.hash);
    if (m) { render(+m[1], m[2] ? +m[2] : 0); return; }
    var last = lastPos();
    if (mode === 'page') { renderPage(last && last.p ? last.p : 1); return; }
    render(last && last.n ? last.n : 1, last && last.a ? last.a : 0);
  }
  window.addEventListener('hashchange', route);

  var pagew = null, rendering = 0;
  fetch('data/pagew.json').then(function (r) { return r.json(); }).then(function (d) { pagew = d; fitPage(); }).catch(function () {});
  function render(n, a) {
    if (!index.length) return;
    n = Math.min(114, Math.max(1, n || 1));
    var meta = index[n - 1], token = ++rendering;
    fetch('data/s/' + n + '.json', { cache: 'force-cache' }).then(function (r) { return r.json(); }).then(function (d) {
      if (token !== rendering) return;
      cur = n; curName = meta.name;
      elKicker.textContent = 'السورة ' + toAr(n) + ' من ' + toAr(114);
      elTitle.textContent = 'سورة ' + meta.name;
      elMeta.textContent = meta.type + ' · ' + toAr(meta.count) + ' آيات' + (meta.juz ? ' · الجزء ' + toAr(meta.juz) : '');
      elBism.hidden = (n === 1 || n === 9);
      document.title = 'سورة ' + meta.name + ' — القرآن الكريم';
      var out = [];
      for (var i = 0; i < d.ayahs.length; i++) {
        out.push('<span class="ay" id="a' + (i + 1) + '" data-a="' + (i + 1) + '">' + d.ayahs[i] +
          '<span class="num" aria-hidden="true">' + toAr(i + 1) + '</span></span> ');
      }
      elAyahs.innerHTML = out.join('');
      elChip.hidden = true; selAyah = 0;
      elPrev.hidden = n <= 1; elNext.hidden = n >= 114;
      if (n > 1) elPrev.innerHTML = '<span>السورة السابقة</span>' + nameOf(n - 1);
      if (n < 114) elNext.innerHTML = '<span>السورة التالية</span>' + nameOf(n + 1);
      elPrev.setAttribute('href', '#/' + (n - 1));
      elNext.setAttribute('href', '#/' + (n + 1));
      if (a) {
        var t = document.getElementById('a' + a);
        if (t) {
          t.classList.add('on');
          var y = t.getBoundingClientRect().top + (window.pageYOffset || 0) - 96;
          window.scrollTo(0, Math.max(0, y));
        }
      } else { window.scrollTo(0, 0); }
      store('q.pos', JSON.stringify({ n: n, a: a || 1 }));
      updateProgress();
      [n - 1, n + 1].forEach(function (k) {
        if (k >= 1 && k <= 114) fetch('data/s/' + k + '.json', { cache: 'force-cache' }).catch(function () {});
      });
    }).catch(function () {
      elAyahs.textContent = 'تعذّر تحميل السورة. تأكد من الاتصال في أول زيارة.';
    });
  }

  /* ---------- mushaf pages ---------- */
  function pageOf(s, a) {
    var idx = 0;
    for (var i = 0; i < pages.length; i++) {
      var q = pages[i];
      if (q.s < s || (q.s === s && q.a <= a)) idx = i; else break;
    }
    return idx + 1;
  }
  function juzOf(s, a) {
    var n = 1;
    for (var i = 0; i < juzs.length; i++) {
      var q = juzs[i];
      if (q.s < s || (q.s === s && q.a <= a)) n = q.j; else break;
    }
    return n;
  }
  function surahData(s) {
    return fetch('data/s/' + s + '.json', { cache: 'force-cache' }).then(function (r) { return r.json(); });
  }
  function fitPage() {
    var wrap = elAyahs.querySelector('.mushaf');
    if (!wrap) return;
    var avail = wrap.clientWidth - 6;
    if (avail <= 0) return;
    var els = wrap.querySelectorAll('.pl'), i, fs = 0;
    var w100 = pagew && pagew[curPage];
    if (w100 > 0) {
      fs = avail * 100 / w100;
    } else {
      var max = 0;
      for (i = 0; i < els.length; i++) max = Math.max(max, els[i].getBoundingClientRect().width);
      var base = parseFloat(getComputedStyle(wrap).fontSize) || 20;
      if (max > 0) fs = base * avail / max;
      if (!fs) return;
    }
    if (fs > 34) fs = 34;
    wrap.style.fontSize = fs.toFixed(2) + 'px';
    for (i = 0; i < els.length; i++) {
      els[i].parentNode.classList.toggle('c', els[i].getBoundingClientRect().width < avail * 0.55);
    }
  }

  function renderPage(n) {
    if (!pages.length) return;
    n = Math.min(604, Math.max(1, n || 1));
    var st = pages[n - 1];
    var token = ++rendering;
    fetch('data/pages/' + ('00' + n).slice(-3) + '.json', { cache: 'force-cache' }).then(function (r) { return r.json(); }).then(function (d) {
      if (token !== rendering) return;
      var out = [];
      d.lines.forEach(function (ln) {
        if (ln.t === 'h') out.push('<div class="sh"><b>' + ln.x + '</b></div>');
        else if (ln.t === 'b') out.push('<div class="pline pline-b"><span class="pl">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</span></div>');
        else out.push('<div class="pline"><span class="pl">' + ln.x + '</span></div>');
      });
      curPage = n; cur = st.s;
      elKicker.textContent = 'صفحة ' + toAr(n) + ' من ' + toAr(604);
      elTitle.textContent = 'الجزء ' + toAr(juzOf(st.s, st.a)) + ' · سورة ' + nameOf(st.s);
      elMeta.textContent = 'مصحف المدينة · ' + toAr(604) + ' صفحة';
      elBism.hidden = true;
      document.title = 'صفحة ' + n + ' — القرآن الكريم';
      elAyahs.innerHTML = '<div class="page-wrap"><div class="phead"><span>الجزء ' + toAr(juzOf(st.s, st.a)) + '</span><span>صفحة ' + toAr(n) + '</span></div><div class="mushaf">' + out.join('') + '</div><div class="pfoot">' + toAr(n) + '</div></div>';
      fitPage();
      requestAnimationFrame(fitPage);
      setTimeout(fitPage, 350);
      setTimeout(fitPage, 1200);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitPage(); });
      elChip.hidden = true;
      elPrev.hidden = n <= 1; elNext.hidden = n >= 604;
      elPrev.innerHTML = '<span>الصفحة السابقة</span>' + toAr(n - 1);
      elNext.innerHTML = '<span>الصفحة التالية</span>' + toAr(n + 1);
      elPrev.setAttribute('href', '#/p/' + (n - 1));
      elNext.setAttribute('href', '#/p/' + (n + 1));
      window.scrollTo(0, 0);
      store('q.pos', JSON.stringify({ p: n, n: st.s, a: st.a }));
      updateProgress();
      [n - 1, n + 1].forEach(function (k) { if (k >= 1 && k <= 604) fetch('data/pages/' + ('00' + k).slice(-3) + '.json', { cache: 'force-cache' }).catch(function () {}); });
    }).catch(function () { elAyahs.textContent = 'تعذّر تحميل الصفحة.'; });
  }

  /* ---------- ayah select + copy ---------- */
  elAyahs.addEventListener('click', function (e) {
    var ay = e.target.closest('.ay'); if (!ay) return;
    [].forEach.call(elAyahs.querySelectorAll('.ay.on'), function (x) { x.classList.remove('on'); });
    ay.classList.add('on');
    selAyah = +ay.dataset.a;
    selText = ay.firstChild ? ay.firstChild.textContent : ay.textContent;
    elChipRef.textContent = 'سورة ' + curName + ' · ' + toAr(selAyah);
    elChip.hidden = false;
    store('q.pos', JSON.stringify({ n: cur, a: selAyah }));
  });
  $('chip-copy').addEventListener('click', function () {
    var txt = selText.trim() + ' — سورة ' + curName + ': ' + toAr(selAyah);
    var btn = $('chip-copy');
    function done() { var old = btn.textContent; btn.textContent = 'تم النسخ'; setTimeout(function () { btn.textContent = old; }, 1200); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = txt; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, fallback);
    else fallback();
  });

  /* ---------- keyboard ---------- */
  document.addEventListener('keydown', function (e) {
    if (!elSheet.hidden) { if (e.key === 'Escape') closeSheet(); return; }
    if (!elOverlay.hidden) { if (e.key === 'Escape') closeIndex(); return; }
    if (e.key === 'ArrowLeft' && cur < 114) go(cur + 1);
    if (e.key === 'ArrowRight' && cur > 1) go(cur - 1);
  });

  /* ---------- auto scroll ---------- */
  var SPEEDS = [{ n: 'بطيء', v: 24 }, { n: 'متوسط', v: 44 }, { n: 'سريع', v: 72 }];
  var autoOn = false, sp = 1, raf = 0, last = 0, hold = 0, wake = null;
  var elAuto = $('auto'), elAutoBtn = $('btn-auto'), elAutoLbl = $('auto-lbl'), elAutoSp = $('btn-auto-speed');
  elAutoSp.textContent = SPEEDS[sp].n;
  elAutoSp.addEventListener('click', function () {
    sp = (sp + 1) % SPEEDS.length;
    elAutoSp.textContent = SPEEDS[sp].n;
  });
  function keepAwake() {
    if (!('wakeLock' in navigator) || wake) return;
    navigator.wakeLock.request('screen').then(function (l) { wake = l; l.addEventListener('release', function () { wake = null; }); }).catch(function () {});
  }
  function dropWake() { if (wake) { wake.release().catch(function () {}); wake = null; } }
  function setAuto(on) {
    autoOn = on;
    elAuto.classList.toggle('on', on);
    elAutoBtn.setAttribute('aria-pressed', String(on));
    elAutoLbl.textContent = on ? 'إيقاف' : 'تشغيل تلقائي';
    if (on) { last = performance.now(); raf = requestAnimationFrame(tick); keepAwake(); }
    else { cancelAnimationFrame(raf); raf = 0; dropWake(); }
  }
  function tick(t) {
    if (!autoOn) return;
    var dt = Math.min(0.08, (t - last) / 1000); last = t;
    if (t < hold) { raf = requestAnimationFrame(tick); return; }
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var y = (window.pageYOffset || 0) + SPEEDS[sp].v * dt;
    if (y >= max - 1) {
      if (mode === 'page') {
        if (curPage < 604) { hold = t + 900; go('#/p/' + (curPage + 1)); }
        else setAuto(false);
      } else {
        if (cur < 114) { hold = t + 900; go(cur + 1); }
        else setAuto(false);
      }
    } else { window.scrollTo(0, y); }
    raf = requestAnimationFrame(tick);
  }
  elAutoBtn.addEventListener('click', function () { setAuto(!autoOn); });
  function stopAuto(e) { if (autoOn && e.target && e.target.closest && e.target.closest('#auto')) return; if (autoOn) setAuto(false); }
  ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, stopAuto, { passive: true });
  });
  document.addEventListener('visibilitychange', function () {
    if (autoOn && document.visibilityState === 'visible') keepAwake();
  });

  /* ---------- offline ---------- */
  var TOTAL = 114, TOTAL_ALL = 114 + 604;
  function setNote(t) { elNote.textContent = t; }
  function readyNote() { store('q.ready', '1'); setNote('متاح بدون إنترنت ✓ · النص من مشروع تنزيل بخط عثماني حفص'); }
  function cacheState() {
    if (!('caches' in window)) return Promise.resolve(null);
    return caches.keys().then(function (names) {
      var best = { ready: false, done: 0 };
      return Promise.all(names.map(function (n) {
        return caches.open(n).then(function (c) {
          return Promise.all([c.match('offline-ready.txt'), c.keys()]).then(function (r) {
            var done = 0;
            for (var i = 0; i < r[1].length; i++) { if (/\/data\/s\/\d+\.json$/.test(r[1][i].url)) done++; }
            if (r[0]) best.ready = true;
            if (done > best.done) best.done = done;
          });
        }).catch(function () {});
      })).then(function () { return best; });
    }).catch(function () { return null; });
  }
  var tries = 0;
  function pollCache() {
    cacheState().then(function (st) {
      if (!st) return;
      if (st.ready || st.done >= TOTAL_ALL) { readyNote(); return; }
      setNote('يُحفظ على جهازك للعمل بدون إنترنت… ' + toAr(st.done) + ' من ' + toAr(TOTAL_ALL));
      if (tries++ < 40) setTimeout(pollCache, 4000);
    });
  }
  if (read('q.ready', '') === '1') readyNote();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('sw.js').then(function () { setTimeout(pollCache, 1500); }).catch(function () {});
    navigator.serviceWorker.addEventListener('message', function (e) {
      var d = e.data || {};
      if (d.type === 'progress') setNote('يُحفظ على جهازك للعمل بدون إنترنت… ' + toAr(d.done) + ' من ' + toAr(d.total));
      else if (d.type === 'ready') readyNote();
    });
  } else if (read('q.ready', '') !== '1') {
    setNote('النص القرآني من مشروع تنزيل (tanzil.net) · توزيع الأسطر من Quran.com · الخط عثماني حفص من مجمع الملك فهد لطباعة المصحف الشريف.');
  }

  /* ---------- boot ---------- */
  Promise.all([
    fetch('data/index.json').then(function (r) { return r.json(); }),
    fetch('data/pages.json').then(function (r) { return r.json(); }),
    fetch('data/juz.json').then(function (r) { return r.json(); })
  ]).then(function (res) {
    index = res[0]; pages = res[1]; juzs = res[2];
    buildList(); route();
  }).catch(function () { elAyahs.textContent = 'تعذّر تحميل الفهرس.'; });
})();
