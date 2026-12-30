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
      ),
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
  const target =
    url.href === scope ? new URL("./index.html", scope).href : url.href;
  if (!assets.some((a) => new URL(a, scope).href === target)) return;
  event.respondWith(
    caches
      .open(version)
      .then(async (cache) => (await cache.match(target)) || fetch(request)),
  );
});
