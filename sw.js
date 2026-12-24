// Keeps sales-book working with no internet, and picks up new versions as soon as there's internet.
// Your orders is saved on your device, never online.
const CACHE = "sales-book-v4";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable.png", "./apple-touch-icon.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const req = e.request; if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  const page = req.mode === "navigate" || /\/(index\.html)?$/.test(new URL(req.url).pathname);
  if (page) { // the app itself: newest from the internet first, the saved copy when offline
    e.respondWith((async () => { const c = await caches.open(CACHE);
      try { const r = await Promise.race([fetch(req, { cache: "no-store" }), new Promise((_, rej) => setTimeout(rej, 5000))]); if (r.ok) c.put("./index.html", r.clone()); return r; }
      catch (err) { return (await c.match("./index.html")) || (await c.match(req, { ignoreSearch: true })) || Response.error(); } })());
    return;
  }
  e.respondWith(caches.open(CACHE).then(async (c) => { const hit = await c.match(req, { ignoreSearch: true }); const net = fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => hit); return hit || net; }));
});
