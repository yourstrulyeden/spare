const CACHE = "spare-v4ce914c3c421";
const FILES = ["./", "./index.html", "./manifest.webmanifest",
               "./icon-180.png", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks =>
    Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  if (new URL(e.request.url).pathname.endsWith("rules.enc")) return;
  const net = () => fetch(e.request, {cache: "no-cache"}).then(r => {
      if (r && r.ok) {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return r;
      }
      if (e.request.mode !== "navigate") return r;
      return caches.match(e.request).then(m => m || caches.match("./index.html")).then(m => m || r);
    }).catch(() => caches.match(e.request).then(m => {
      if (m) return m;
      if (e.request.mode === "navigate") return caches.match("./index.html");
      return Response.error();
    }));
  if (e.request.mode !== "navigate") { e.respondWith(net()); return; }
  const answer = net();
  e.waitUntil(answer);
  e.respondWith(new Promise(ok => {
    answer.then(ok);
    setTimeout(() => caches.match(e.request).then(m => m || caches.match("./index.html"))
                                            .then(m => { if (m) ok(m); }), 700);
  }));
});
