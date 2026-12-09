// sw.js - service worker supaya laman boleh dipasang sebagai app (Android/iOS/desktop) dan dibuka tanpa internet.
// Strategi: rangkaian dahulu untuk fail laman (versi terbaru terus dipakai), cache sebagai sandaran bila luar talian.
// Permintaan ke luar (Apps Script / proksi AI) tidak disentuh.
var CACHE = "mf-v2";
var SHELL = ["./", "index.html", "style.css", "i18n.js", "prompts.js", "examples.js", "data.js", "logo.js", "config.js", "app.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(fetch(req).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || (req.mode === "navigate" ? caches.match("index.html") : undefined); });
  }));
});
