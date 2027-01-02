(function () {
  'use strict';
  var AR = '٠١٢٣٤٥٦٧٨٩';
  var $ = function (id) { return document.getElementById(id); };
  var root = document.documentElement;
  var elTitle = $('surah-title'), elMeta = $('surah-meta'), elBism = $('bismillah'),
      elAyahs = $('ayahs'), elPrev = $('prev-surah'), elNext = $('next-surah'),
      elOverlay = $('overlay'), elList = $('slist'), elQ = $('q'),
      elChip = $('chip'), elChipRef = $('chip-ref'), elNote = $('note'),
      elResume = $('resume');
  var index = [], cur = 1, curName = '', selAyah = 0, selText = '';

  function toAr(n) { return String(n).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function read(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }

  /* ---------- theme + font size ---------- */
  var theme = read('q.theme', 'dark');
  root.setAttribute('data-theme', theme);
  var sizes = [1.62, 1.85, 2.1, 2.4];
  var fs = parseFloat(read('q.fs', '1.85')) || 1.85;
  function applyFs() { root.style.setProperty('--qfs', fs + 'rem'); store('q.fs', fs); }
  applyFs();
  $('btn-theme').addEventListener('click', function () {
    theme = theme === 'dark' ? 'ivory' : 'dark';
    root.setAttribute('data-theme', theme); store('q.theme', theme);
    var m = document.querySelector('meta[name=theme-color]');
    if (m) m.setAttribute('content', theme === 'dark' ? '#0d0d0f' : '#f7f3e9');
  });
  $('btn-font-inc').addEventListener('click', function () {
    var i = sizes.indexOf(fs); fs = sizes[Math.min(sizes.length - 1, (i < 0 ? 1 : i) + 1)]; applyFs();
  });
  $('btn-font-dec').addEventListener('click', function () {
    var i = sizes.indexOf(fs); fs = sizes[Math.max(0, (i < 0 ? 1 : i) - 1)]; applyFs();
  });

  /* ---------- surah index list ---------- */
  function norm(s) {
    return String(s).replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627').replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647').trim();
  }
  function buildList() {
    var html = index.map(function (s) {
      return '<button class="si" type="button" data-n="' + s.n + '"><span class="n">' + toAr(s.n) + '</span>' +
        '<span class="nm">' + s.name + '</span><span class="c">' + toAr(s.count) + '</span></button>';
    }).join('');
    elList.innerHTML = html;
  }
  elList.addEventListener('click', function (e) {
    var b = e.target.closest('.si'); if (!b) return;
    go(+b.dataset.n);
    closeIndex();
  });
  elQ.addEventListener('input', function () {
    var q = norm(elQ.value);
    [].forEach.call(elList.children, function (el) {
      var name = norm(el.querySelector('.nm').textContent);
      var num = el.querySelector('.n').textContent;
      el.style.display = (!q || name.indexOf(q) > -1 || num.indexOf(elQ.value.trim()) > -1) ? '' : 'none';
    });
  });
  function openIndex() {
    elOverlay.hidden = false; document.body.style.overflow = 'hidden';
    var last = lastPos();
    if (last && last.n) {
      elResume.hidden = false;
      elResume.innerHTML = 'متابعة القراءة: <b>سورة ' + nameOf(last.n) + '</b> · آية ' + toAr(last.a);
    }
    elQ.value = ''; [].forEach.call(elList.children, function (el) { el.style.display = ''; });
    [].forEach.call(elList.children, function (el) { el.classList.toggle('on', +el.dataset.n === cur); });
    var on = elList.querySelector('.si.on'); if (on) on.scrollIntoView({ block: 'center' });
  }
  function closeIndex() { elOverlay.hidden = true; document.body.style.overflow = ''; }
  $('btn-index').addEventListener('click', openIndex);
  $('btn-close').addEventListener('click', closeIndex);
  elResume.addEventListener('click', function () {
    var last = lastPos(); if (!last) return;
    go(last.n, last.a); closeIndex();
  });
  function nameOf(n) { var s = index[n - 1]; return s ? s.name : ''; }

  /* ---------- position memory ---------- */
  function lastPos() { try { return JSON.parse(read('q.pos', 'null')); } catch (e) { return null; } }
  var saveTimer = 0;
  function savePos() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      var top = 0, best = 1;
      var nodes = elAyahs.children;
      for (var i = 0; i < nodes.length; i++) {
        if (nodes[i].getBoundingClientRect().top < 140) { best = i + 1; top = 1; } else break;
      }
      store('q.pos', JSON.stringify({ n: cur, a: best }));
    }, 700);
  }
  window.addEventListener('scroll', savePos, { passive: true });

  /* ---------- routing ---------- */
  function go(n, a) {
    var h = '#/' + n + (a ? ':' + a : '');
    if (location.hash === h) { render(n, a); } else { location.hash = h; }
  }
  function route() {
    var m = /^#\/(\d{1,3})(?::(\d{1,3}))?/.exec(location.hash);
    if (m) { render(+m[1], m[2] ? +m[2] : 0); return; }
    var last = lastPos();
    render(last && last.n ? last.n : 1, last && last.a ? last.a : 0);
  }
  window.addEventListener('hashchange', route);

  var rendering = 0;
  function render(n, a) {
    if (!index.length) return;
    n = Math.min(114, Math.max(1, n || 1));
    var meta = index[n - 1];
    var token = ++rendering;
    fetch('data/s/' + n + '.json', { cache: 'force-cache' }).then(function (r) { return r.json(); }).then(function (d) {
      if (token !== rendering) return;
      cur = n; curName = meta.name;
      elTitle.textContent = 'سورة ' + meta.name;
      elMeta.textContent = meta.type + ' · ' + toAr(meta.count) + ' آيات' + (meta.juz ? ' · الجزء ' + toAr(meta.juz) : '');
      elBism.hidden = (n === 1 || n === 9);
      document.title = 'سورة ' + meta.name + ' — القرآن الكريم';
      var out = [], i;
      for (i = 0; i < d.ayahs.length; i++) {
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
        if (t) { t.scrollIntoView({ block: 'center' }); t.classList.add('on'); }
      } else { window.scrollTo(0, 0); }
      store('q.pos', JSON.stringify({ n: n, a: a || 1 }));
      [n - 1, n + 1].forEach(function (k) {
        if (k >= 1 && k <= 114) fetch('data/s/' + k + '.json', { cache: 'force-cache' }).catch(function () {});
      });
    }).catch(function () {
      elAyahs.textContent = 'تعذّر تحميل السورة. تأكد من الاتصال في أول زيارة.';
    });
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
    var done = function () {
      var b = $('chip-copy'); var old = b.textContent;
      b.textContent = 'تم النسخ'; setTimeout(function () { b.textContent = old; }, 1200);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, fallback);
    } else { fallback(); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = txt; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      document.body.removeChild(ta);
    }
  });

  /* ---------- keyboard ---------- */
  document.addEventListener('keydown', function (e) {
    if (!elOverlay.hidden) { if (e.key === 'Escape') closeIndex(); return; }
    if (e.key === 'ArrowLeft' && cur < 114) go(cur + 1);
    if (e.key === 'ArrowRight' && cur > 1) go(cur - 1);
  });

  /* ---------- offline ---------- */
  function setNote(t) { elNote.textContent = t; }
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    var total = 114, done = 0;
    navigator.serviceWorker.register('sw.js').then(function () {
      if (read('q.ready', '') === '1') { setNote('متاح بدون إنترنت ✓ · النص بخط عثماني حفص'); return; }
      setNote('يُحفظ على جهازك للعمل بدون إنترنت…');
    }).catch(function () {});
    navigator.serviceWorker.addEventListener('message', function (e) {
      var d = e.data || {};
      if (d.type === 'progress') {
        setNote('يُحفظ على جهازك للعمل بدون إنترنت… ' + toAr(d.done) + ' من ' + toAr(d.total));
      } else if (d.type === 'ready') {
        store('q.ready', '1');
        setNote('متاح بدون إنترنت ✓ · النص بخط عثماني حفص');
      }
    });
  } else {
    setNote('النص بخط عثماني حفص (مجمع الملك فهد لطباعة المصحف الشريف).');
  }

  /* ---------- boot ---------- */
  fetch('data/index.json').then(function (r) { return r.json(); }).then(function (d) {
    index = d; buildList(); route();
  }).catch(function () {
    elAyahs.textContent = 'تعذّر تحميل الفهرس.';
  });
})();
