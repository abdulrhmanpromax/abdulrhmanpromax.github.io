/* Quran reader — offline cache. Bump VERSION to ship changes. */
var VERSION = 'quran-v1';
var SHELL = ['./', './index.html', './styles.css', './app.js', './manifest.webmanifest',
  './data/index.json', './icon.png', './fonts/uthmanic-hafs.ttf',
  './fonts/rubik-arabic.woff2', './fonts/rubik-latin.woff2'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return c.addAll(SHELL);
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }).then(function () { prefetchAll(); }));
});

function prefetchAll() {
  var TOTAL = 114, done = 0, queue = [];
  for (var i = 1; i <= TOTAL; i++) queue.push('data/s/' + i + '.json');
  var c;
  caches.open(VERSION).then(function (cache) {
    c = cache;
    var workers = [];
    var running = 0, idx = 0;
    function next() {
      if (idx >= queue.length) return Promise.resolve();
      var url = queue[idx++];
      running++;
      return c.match(url).then(function (hit) {
        if (hit) { done++; return; }
        return fetch(url, { cache: 'no-cache' }).then(function (r) {
          if (r && r.ok) return c.put(url, r.clone());
        }).catch(function () {}).then(function () { done++; });
      }).then(function () {
        running--;
        if (done % 20 === 0) broadcast({ type: 'progress', done: done, total: TOTAL });
        return next();
      });
    }
    for (var k = 0; k < 4; k++) workers.push(next());
    Promise.all(workers).then(function () {
      broadcast({ type: 'progress', done: TOTAL, total: TOTAL });
      broadcast({ type: 'ready' });
    });
  });
}

function broadcast(msg) {
  self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    list.forEach(function (client) { client.postMessage(msg); });
  });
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
