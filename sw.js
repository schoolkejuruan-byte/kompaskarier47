/* Service worker: cache cangkang aplikasi agar cepat dan hemat kuota. Permintaan ke server (Apps Script) tidak pernah di-cache. */
var CACHE = "kk-20261218082643";
var FILES = ["./", "index.html", "styles.css", "config.js", "api.js", "report.js", "app.js", "questions.json", "manifest.webmanifest", "icons/logo.jpg", "icons/icon-192.png"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener("activate", function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener("fetch", function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(function (r) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, cp); }); return r; }).catch(function () { return caches.match(e.request); }));
});
