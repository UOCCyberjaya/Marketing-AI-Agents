// sw.js - service worker supaya laman boleh dipasang sebagai app (Android/iOS/desktop) dan dibuka tanpa internet.
// Strategi: rangkaian dahulu untuk fail laman (versi terbaru terus dipakai), cache sebagai sandaran bila luar talian.
// Permintaan ke luar (Apps Script / proksi AI) tidak disentuh.
var CACHE = "mf-v7";
var SHELL = ["./", "index.html", "style.css", "i18n.js", "prompts.js", "examples.js", "animatic.js", "data.js", "logo.js", "config.js", "app.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  // video (Range / 206) tidak dicache: biar pelayar strim terus dari GitHub Pages
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin || req.headers.has("range") || /\.(mp4|webm)$/i.test(new URL(req.url).pathname)) return;
  e.respondWith(fetch(req).then(function (res) {
    if (res && res.status === 200) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || (req.mode === "navigate" ? caches.match("index.html") : undefined); });
  }));
});
