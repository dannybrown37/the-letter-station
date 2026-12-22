const SHELL = "shell-v14";
const IMAGES = "images-v1";
const SHELL_FILES = [
  "./", "index.html", "style.css", "manifest.webmanifest", "icon.svg",
  "js/app.js", "js/data.js", "js/logic.js", "js/keyshop.js", "js/keyshop-logic.js", "js/usmap.js",
  "js/spotter.js", "js/spotter-logic.js", "js/lineup.js", "js/lineup-logic.js",
  "js/shopping.js", "js/shopping-logic.js", "js/pancake.js", "js/pancake-logic.js",
  "js/bike.js", "js/bike-logic.js",
  "js/tycoon.js", "js/tycoon-logic.js", "js/capitals.js", "js/capitals-logic.js",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== IMAGES).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Network first for our own files so a deploy shows up right away when online.
async function networkFirst(req) {
  const cache = await caches.open(SHELL);
  try {
    const res = await fetch(req, { cache: "no-cache" });
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch {
    return (await cache.match(req, { ignoreSearch: true })) ?? cache.match("index.html");
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(IMAGES);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === "opaque") cache.put(req, res.clone());
  return res;
}

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin === location.origin) e.respondWith(networkFirst(e.request));
  else if (url.hostname === "upload.wikimedia.org") e.respondWith(cacheFirst(e.request));
});
