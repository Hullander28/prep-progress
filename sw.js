/* Prep & Progress service worker — cache the shell first; data and feature scripts fill in on use. */
const VERSION = "pp-v30-2027-01-01-cleanup";
const SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./js/boot.js",
  "./js/calc.js",
  "./js/config.js",
  "./js/util.js",
  "./js/catalog.js",
  "./js/recents.js",
  "./js/favorites.js",
  "./js/sync.js",
  "./js/native.js",
  "./js/billing.js",
  "./js/rest-notify.js",
  "./js/achievements.js",
  "./js/app.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-192.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon.png",
  "./privacy.html",
  "./terms.html",
  "./delete-account.html",
  "./privacy-health.html",
];

const FEATURES = [
  "./js/gym-lib.js",
  "./js/gym.js",
  "./js/bjj.js",
  "./js/coach.js",
  "./js/gym-ui.js",
  "./js/coach-ui.js",
  "./js/health.js",
  "./js/habits.js",
  "./js/mealplan.js",
  "./js/progress.js",
  "./js/partners.js",
  "./js/wellness-ui.js",
  "./js/suggest.js",
  "./js/scaler.js",
  "./js/scan.js",
  "./js/voice.js",
  "./js/photo.js",
  "./data/import-template.csv",
  "./data/recipes.json",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim()).then(() =>
      caches.open(VERSION).then((cache) => cache.addAll(FEATURES).catch(() => {}))
    )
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

function cacheable(url) {
  return (
    url.pathname.endsWith(".json") ||
    url.pathname.endsWith(".css") ||
    url.pathname.endsWith(".js") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".webmanifest") ||
    url.pathname.endsWith(".html") ||
    url.pathname.endsWith(".csv") ||
    url.pathname.endsWith("/")
  );
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(req).then((cached) => {
      const fetched = fetch(req).then((res) => {
        if (res && res.ok && cacheable(url)) {
          const copy = res.clone();
          caches.open(VERSION).then((cache) => cache.put(req, copy));
        }
        return res;
      });
      if (cached) {
        fetched.catch(() => {});
        return cached;
      }
      return fetched.catch(() => caches.match("./index.html"));
    })
  );
});
