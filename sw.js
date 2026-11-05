/* Lets Agent Notes open with no internet. Only the app's own page is stored here,
   never notes or saved texts, which stay in the browser's own storage. */
const CACHE = "agent-notes-offline-v1";
const PAGE = "./";
const NETWORK_WAIT_MS = 3000;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.add(PAGE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

/* Newest version when online. The saved copy when offline or very slow. */
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(PAGE);
    const fresh = fetch(event.request).then((response) => {
      if (response.ok) cache.put(PAGE, response.clone());
      return response;
    });
    if (!saved) return fresh;
    fresh.catch(() => {});
    const waited = new Promise((resolve) => setTimeout(() => resolve(saved), NETWORK_WAIT_MS));
    const result = await Promise.race([fresh.then((r) => (r.ok ? r : saved)).catch(() => saved), waited]);
    event.waitUntil(fresh.then(() => {}, () => {}));
    return result;
  })());
});
