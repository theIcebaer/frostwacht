const prefix = "frostwacht:" + self.registration.scope + ":";
const version = prefix + "BUILD_ID";
const assets = [
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
];
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(version)
      .then((cache) =>
        cache.addAll(
          assets.map((path) => new Request(path, { cache: "reload" })),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== version) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  url.search = "";
  const scope = self.registration.scope;
  const index = new URL("./index.html", scope).href;
  const isGame = [scope, index, new URL("./spielen.html", scope).href].includes(
    url.href,
  );
  if (isGame) {
    // A navigation always gets the current self-contained game when online.
    // Updating the worker never forces an ongoing game to reload.
    event.respondWith(
      (async () => {
        const cache = await caches.open(version);
        try {
          const response = await fetch(request, { cache: "no-store" });
          if (response.ok) {
            try {
              await cache.put(index, response.clone());
            } catch {}
            return response;
          }
          return (await cache.match(index)) || response;
        } catch (error) {
          const offline = await cache.match(index);
          if (offline) return offline;
          throw error;
        }
      })(),
    );
    return;
  }
  if (!assets.some((a) => new URL(a, scope).href === url.href)) return;
  event.respondWith(
    caches
      .open(version)
      .then(async (cache) => (await cache.match(url.href)) || fetch(request)),
  );
});
