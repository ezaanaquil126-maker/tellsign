// Keeps a copy of the app's own files so it opens offline. Photos are never stored.
const CACHE = "tellsign-v4", AI_CACHE = "tellsign-ai-v1";
const FILES = [
  "./", "styles.css", "icon.svg", "manifest.webmanifest",
  "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png",
  "src/app.js", "src/color.js", "src/demo.js", "src/engine.js", "src/hemoglobin.js", "src/install.js", "src/knowledge.js",
  "src/landmarks.js", "src/model.js", "src/scanner.js", "src/signals.js",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith("tellsign-") && k !== CACHE && k !== AI_CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Newest version when online, saved copy when not.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  // The AI files are large and never change, so they are saved on first use.
  if (e.request.url.includes("/vendor/mediapipe/")) {
    e.respondWith(caches.open(AI_CACHE).then(async (c) => {
      const saved = await c.match(e.request);
      if (saved) return saved;
      const res = await fetch(e.request);
      if (res.ok) e.waitUntil(c.put(e.request, res.clone()).catch(() => {}));
      return res;
    }));
    return;
  }
  e.respondWith(fetch(e.request).then((res) => {
    if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
    return res;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) ?? Response.error()));
});
