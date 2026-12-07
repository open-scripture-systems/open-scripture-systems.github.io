/* The learning app offline. This worker lives in /learn/, so it only ever controls /learn/ and /learn/check/; no other
   page of the site is touched. Network first, so a new release is seen at once; the kept copy answers only when the
   network does not. Kept: the two pages, the romaji helper, the app's manifest, and the Japanese strings of the header. */
var CACHE = 'ows-learn-v1';
var FILES = ['./', './check/', './wanakana.min.js', './manifest.webmanifest', './mark.svg', './mark-dark.svg', './icon-192.png'];
var SCOPE = new URL('./', self.location.href).pathname;

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('ows-learn-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(SCOPE) !== 0 && !/\/i18n\/ja\.json$/.test(url.pathname)) return;
  e.respondWith(fetch(e.request).then(function (r) {
    if (r && r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(url.pathname, copy); }); }
    return r;
  }, function () {
    return caches.match(url.pathname).then(function (hit) { return hit || caches.match(url.pathname, { ignoreSearch: true }) || Response.error(); });
  }));
});
