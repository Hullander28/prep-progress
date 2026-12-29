/* Prep & Progress service worker — cache-first app shell for offline use. */
const VERSION = "pp-v21-2026-12-29-wellness";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./js/calc.js",
  "./js/achievements.js",
  "./js/config.js",
  "./js/sync.js",
  "./js/catalog.js",
  "./js/scan.js",
  "./js/recents.js",
  "./js/favorites.js",
  "./js/gemini-default.js",
  "./js/suggest.js",
  "./js/scaler.js",
  "./js/native.js",
  "./js/rest-notify.js",
  "./js/voice.js",
  "./js/photo.js",
  "./js/health.js",
  "./js/habits.js",
  "./js/mealplan.js",
  "./js/progress.js",
  "./js/partners.js",
  "./js/gym.js",
  "./js/bjj.js",
  "./js/coach.js",
  "./js/gym-ui.js",
  "./js/coach-ui.js",
  "./js/wellness-ui.js",
  "./js/app.js",
  "./manifest.webmanifest",
  "./data/foods.json",
  "./data/restaurants.json",
  "./data/grocery.json",
  "./data/recipes.json",
  "./data/import-template.csv",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-192.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

let restTimer = 0;
self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "pp-rest-cancel") {
    if (restTimer) clearTimeout(restTimer);
    restTimer = 0;
    return;
  }
  if (data.type === "pp-rest-schedule") {
    if (restTimer) clearTimeout(restTimer);
    const wait = Math.max(0, Number(data.at) - Date.now());
    restTimer = setTimeout(() => {
      restTimer = 0;
      self.registration.showNotification(data.title || "Rest done", {
        body: data.body || "Time for the next set.",
        tag: "pp-rest",
        renotify: true,
        data: { rest: true },
      });
    }, wait);
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      if (clients && clients[0] && clients[0].focus) return clients[0].focus();
      if (self.clients.openWindow) return self.clients.openWindow("./");
    })
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok && (url.pathname.endsWith(".json") || url.pathname.endsWith(".css") || url.pathname.endsWith(".js") || url.pathname.endsWith(".png") || url.pathname.endsWith(".webmanifest") || url.pathname.endsWith(".html") || url.pathname.endsWith("/"))) {
          const copy = res.clone();
          caches.open(VERSION).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => caches.match("./index.html"));
    })
  );
});
