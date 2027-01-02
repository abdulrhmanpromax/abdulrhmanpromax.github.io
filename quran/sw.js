/* Quran reader — offline cache. Bump VERSION to ship changes. */
var VERSION = 'quran-v8';
var MARK = 'offline-ready.txt';
var TOTAL = 114;
var SHELL = ['./', './index.html', './styles.css', './app.js', './manifest.webmanifest',
  './data/index.json', './data/pages.json', './data/juz.json', './data/pagew.json', './icon.png', './fonts/uthmanic-hafs.ttf',
  './fonts/rubik-arabic.woff2', './fonts/rubik-latin.woff2', './fonts/amiri-quran.woff2'];

self.addEventListener('install', function (e) {
  /* Fetch each shell file from the network, bypassing the HTTP cache, so a new
     version never caches the previous deploy's app.js or styles.css. */
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return Promise.all(SHELL.map(function (u) {
      return fetch(new Request(u, { cache: 'reload' })).then(function (res) {
        if (!res || !res.ok) throw new Error('shell ' + u);
        return c.put(u, res);
      });
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }).then(function () { prefetchAll(); }));
});

function broadcast(msg) {
  self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    list.forEach(function (client) { client.postMessage(msg); });
  });
}

var prefetching = false;

async function prefetchAll() {
  if (prefetching) return;
  prefetching = true;
  var cache = await caches.open(VERSION);
  var queue = [];
  for (var i = 1; i <= TOTAL; i++) queue.push('data/s/' + i + '.json');
  for (var q = 1; q <= 604; q++) queue.push('data/pages/' + ('00' + q).slice(-3) + '.json');
  var next = 0, ok = 0, fails = [];

  async function worker() {
    while (next < queue.length) {
      var url = queue[next++];
      try {
        if (await cache.match(url)) { ok++; continue; }
        var res = await fetch(url, { cache: 'no-cache' });
        if (!res || !res.ok) throw new Error('bad response');
        await cache.put(url, res.clone());
        ok++;
      } catch (err) { fails.push(url); }
      if (ok % 20 === 0) broadcast({ type: 'progress', done: ok, total: TOTAL + 604 });
    }
  }

  await Promise.all([worker(), worker(), worker(), worker()]);

  for (var j = 0; j < fails.length; j++) {
    try {
      var r = await fetch(fails[j], { cache: 'no-cache' });
      if (r && r.ok) { await cache.put(fails[j], r.clone()); ok++; }
    } catch (e2) {}
  }

  prefetching = false;
  if (ok >= TOTAL + 604) {
    await cache.put(MARK, new Response('1', { headers: { 'content-type': 'text/plain' } }));
    broadcast({ type: 'progress', done: TOTAL + 604, total: TOTAL + 604 });
    broadcast({ type: 'ready' });
  } else {
    setTimeout(prefetchAll, 15000);
  }
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.indexOf(location.pathname.replace(/sw\.js$/, '')) !== 0) return;

  e.respondWith(caches.open(VERSION).then(function (cache) {
    return cache.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
        return res;
      }).catch(function () {
        if (req.mode === 'navigate') return cache.match('./index.html');
        throw new Error('offline');
      });
    });
  }));
});
