/* Scent Crown service worker.
 * - Pages: network first, falling back to the last copy, then to /offline.
 * - Build assets, perfume photos, chest art, icons: cache first (they are versioned or never change).
 * - Never caches POSTs (votes, chests, server actions), the API, auth or Stripe.
 */
const VERSION = "v2";
const STATIC = `static-${VERSION}`;
const PAGES = `pages-${VERSION}`;
const PRECACHE = ["/offline", "/icons/icon-192.png", "/chest/chest-320.webp"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(STATIC).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => ![STATIC, PAGES].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const isStatic = (url) =>
  url.pathname.startsWith("/_next/static/") ||
  url.pathname.startsWith("/perfumes/") ||
  url.pathname.startsWith("/chest/") ||
  url.pathname.startsWith("/icons/");

const isPrivate = (url) =>
  url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/") || url.pathname.startsWith("/_next/image");

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || isPrivate(url)) return;
  // Server-action and RSC requests carry these headers; leave them to the network.
  if (req.headers.get("next-action") || req.headers.get("rsc")) return;

  if (isStatic(url)) {
    event.respondWith(
      caches.open(STATIC).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) event.waitUntil(cache.put(req, res.clone()));
        return res;
      }),
    );
    return;
  }

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          // Only public pages are kept for offline; signed-in pages may hold personal data.
          const personal = ["/profile", "/battle", "/chests", "/premium"].some((p) => url.pathname.startsWith(p));
          if (res.ok && !personal) {
            const copy = res.clone(); // clone now, before the browser reads the body
            event.waitUntil(caches.open(PAGES).then((c) => c.put(req, copy)));
          }
          return res;
        })
        .catch(async () => (await caches.match(req, { ignoreVary: true })) || (await caches.match("/offline"))),
    );
  }
});
