/* The learning app offline. This worker lives in /learn/, so it only ever controls /learn/ and /learn/check/; no other
   page of the site is touched.

   Version: the build writes a short hash of the app's files in place of the word after "ows-learn-" below
   (scripts/learn_pack.py, worker). A new release changes the hash, so this file changes, the browser installs the new
   worker, it keeps a fresh copy of every file in a new cache and throws the old cache away. Nothing stale is kept.

   A page (and the strings of the shared header in the reader's language): the network first, so a new release is seen at
   once; the kept copy answers only when the network does not. The app's other files (icons, the mark, the romaji helper, the review
   scheduler, the manifest): the kept copy first, since it belongs to this build; the network when it is not kept yet.
   Kept from the start: everything in FILES, with the app's own screen text in Spanish, Chinese and French (ui-es.json,
   ui-zh.json, ui-fr.json). The one file outside /learn/ is the site's Japanese strings, so the header is in Japanese
   offline too; the site's strings in another language (i18n/es.json) are kept once they have been read. The site's web fonts live outside /learn/ (fonts/) and are not kept here: offline the
   browser uses its own copy of them if it has one, and the device's fonts if not. */
var CACHE = 'ows-learn-a0a3530c84ad';
var FILES = ['./', './check/', './wanakana.min.js', './fsrs.js', './manifest.webmanifest', './mark.svg', './mark-dark.svg', './icon-192.png', './icon-512.png',
             './icon-512-maskable.png', './apple-touch-icon.png', './ui-es.json', './ui-zh.json', './ui-fr.json', '../i18n/ja.json'];
var SCOPE = new URL('./', self.location.href).pathname;

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('ows-learn-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
function keep(path, r) {
  if (r && r.ok) { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(path, copy); }); }
  return r;
}
function kept(path) { return caches.open(CACHE).then(function (c) { return c.match(path); }); }
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url), strings = /\/i18n\/[a-z-]+\.json$/.test(url.pathname);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.indexOf(SCOPE) !== 0 && !strings) return;
  if (/\/sw\.js$/.test(url.pathname)) return;  /* the worker itself always comes from the network */
  var path = url.pathname, page = e.request.mode === 'navigate' || /\/$/.test(path);
  if (page || strings) {
    e.respondWith(fetch(e.request).then(function (r) { return keep(path, r); }, function () {
      return kept(path).then(function (hit) { return hit || Response.error(); });
    }));
  } else {
    e.respondWith(kept(path).then(function (hit) {
      return hit || fetch(e.request).then(function (r) { return keep(path, r); });
    }));
  }
});
