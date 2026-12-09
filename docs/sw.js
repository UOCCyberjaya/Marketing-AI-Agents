// sw.js - service worker supaya laman dibuka serta-merta, boleh dipasang sebagai app dan dibuka tanpa internet.
// Strategi: cache dahulu (laman terus keluar walaupun rangkaian lambat), kemudian ambil versi terbaru di belakang.
// Jika fail berubah (ETag lain), halaman diberitahu untuk menawarkan "Muat semula".
// Permintaan ke luar (Apps Script / proksi AI) dan video tidak disentuh.
var CACHE = "mf-v15";
var SHELL = ["./", "index.html", "style.css", "i18n.js", "prompts.js", "examples.js", "animatic.js", "data.js", "logo.js", "config.js", "app.js", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "fonts/plus-jakarta-sans-latin.woff2"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
var lastNote = 0;
function tagOf(r) { return r ? (r.headers.get("etag") || r.headers.get("last-modified") || "") : ""; }
function notify() {
  if (Date.now() - lastNote < 15000) return; lastNote = Date.now();
  self.clients.matchAll({ type: "window" }).then(function (cs) { cs.forEach(function (c) { c.postMessage({ type: "mf-update" }); }); });
}
self.addEventListener("fetch", function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin || req.headers.has("range") || /\.(mp4|webm)$/i.test(url.pathname)) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.status === 200) {
          if (hit && tagOf(hit) && tagOf(res) && tagOf(hit) !== tagOf(res)) notify();
          c.put(req, res.clone());
        }
        return res;
      });
      if (hit) { e.waitUntil(net.catch(function () {})); return hit; }
      return net.catch(function () { return req.mode === "navigate" ? c.match("index.html") : Response.error(); });
    });
  }));
});
