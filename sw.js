/* Dave Darts : ouverture hors ligne. Page en réseau d'abord (3 s), sinon cache. */
var CACHE = "dd-v5";
var CORE = ["./", "fart.m4a", "manifest.webmanifest", "apple-touch-icon.png", "icon-192.png", "icon-512.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.map(function (k) { if (k !== CACHE) return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
function net(req, ms) {
  return new Promise(function (ok, ko) {
    var t = setTimeout(function () { ko(new Error("timeout")); }, ms);
    fetch(req).then(function (r) { clearTimeout(t); ok(r); }, function (x) { clearTimeout(t); ko(x); });
  });
}
self.addEventListener("fetch", function (e) {
  var req = e.request; if (req.method !== "GET") return;
  var u = new URL(req.url), same = u.origin === self.location.origin;
  if (req.mode === "navigate" && same) {
    e.respondWith(net(req, 3000).then(function (r) {
      if (r && r.ok) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put("./", cp); }); }
      return r;
    }).catch(function () { return caches.match("./"); }));
    return;
  }
  var fonts = u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com";
  if (same || fonts) {
    e.respondWith(caches.match(req, { ignoreSearch: same }).then(function (hit) {
      var f = fetch(req).then(function (r) {
        if (r && (r.ok || r.type === "opaque")) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(req, cp); }); }
        return r;
      });
      if (hit) { f.catch(function () {}); return hit; }
      return f.catch(function () { return new Response("", { status: 504 }); });
    }));
  }
});
