/* Service worker: guarda la app para abrirla rápido y sin cobertura.
   Las teselas del mapa y la ruta online no se guardan (lo prohíben las políticas de uso). */
const CACHE = "rumbo-v9";
const SHELL = ["./", "index.html", "css/styles.css", "js/config.js", "js/app.js", "data/pois.json", "data/ruta-respaldo.json", "data/provincias.json",
  "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png",
  "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css",
  "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  const shell = url.origin === location.origin || url.hostname === "cdnjs.cloudflare.com";
  if (!shell) return; // teselas, rutas y fuentes van siempre a la red
  // red primero (para ver cambios al momento) y caché si no hay conexión
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request)));
});
