/* Prep & Progress — load the shell first, then feature modules when idle or needed.
   No bundler: each file stays a classic script. */
(function (root) {
  const CORE = [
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
  ];

  const GROUPS = {
    ideas: ["./js/suggest.js", "./js/scaler.js"],
    capture: ["./js/scan.js", "./js/voice.js", "./js/photo.js"],
    gym: ["./js/gym-lib.js", "./js/gym.js", "./js/bjj.js", "./js/gym-ui.js"],
    coach: ["./js/coach.js", "./js/coach-ui.js"],
    wellness: [
      "./js/health.js",
      "./js/habits.js",
      "./js/mealplan.js",
      "./js/progress.js",
      "./js/partners.js",
      "./js/wellness-ui.js",
    ],
  };

  const TAB_GROUPS = {
    gym: ["gym", "coach", "wellness"],
    coach: ["gym", "coach", "wellness"],
    today: ["gym", "coach", "wellness", "ideas"],
    foods: ["capture", "ideas"],
    prep: ["ideas"],
    suggest: ["ideas"],
    surprise: ["ideas"],
    scaler: ["ideas"],
    favorites: ["ideas"],
    plan: ["gym"],
    awards: ["gym"],
    health: ["gym", "wellness"],
    meals: ["gym", "wellness", "ideas"],
    photos: ["wellness"],
    partners: ["gym", "wellness"],
    habits: ["gym", "wellness"],
    profile: ["ideas", "wellness"],
    more: ["ideas", "wellness"],
    train: ["gym", "coach", "wellness"],
    progress: ["gym"],
  };

  const loaded = {};
  const pending = {};

  function loadScript(src) {
    if (loaded[src]) return loaded[src];
    loaded[src] = new Promise(function (resolve, reject) {
      const existing = document.querySelector('script[data-pp-src="' + src + '"]');
      if (existing) {
        resolve();
        return;
      }
      const s = document.createElement("script");
      s.src = src;
      s.async = false;
      s.dataset.ppSrc = src;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error("Could not load " + src)); };
      document.body.appendChild(s);
    });
    return loaded[src];
  }

  function loadList(list) {
    return list.reduce(function (chain, src) {
      return chain.then(function () { return loadScript(src); });
    }, Promise.resolve());
  }

  function loadCore() {
    const mods = CORE.slice(0, -1);
    const app = CORE[CORE.length - 1];
    return Promise.all(mods.map(loadScript)).then(function () { return loadScript(app); });
  }

  function ensure(group) {
    if (!GROUPS[group]) return Promise.resolve();
    if (pending[group]) return pending[group];
    const deps = group === "coach" ? ensure("gym") : group === "wellness" ? ensure("gym") : Promise.resolve();
    pending[group] = deps.then(function () { return loadList(GROUPS[group]); });
    return pending[group];
  }

  function ensureForTab(tab) {
    const groups = TAB_GROUPS[tab] || [];
    return groups.reduce(function (chain, group) {
      return chain.then(function () { return ensure(group); });
    }, Promise.resolve());
  }

  function ensureAll() {
    return ["ideas", "capture", "gym", "coach", "wellness"].reduce(function (chain, group) {
      return chain.then(function () { return ensure(group); });
    }, Promise.resolve());
  }

  function warmFeatures() {
    ensureForTab("today").then(function () {
      if (root.PPApp && root.PPApp.render) root.PPApp.render();
    }).catch(function () {});
  }

  root.PPBoot = {
    ensure: ensure,
    ensureForTab: ensureForTab,
    ensureAll: ensureAll,
    core: CORE.slice(),
    groups: GROUPS,
  };

  loadCore().then(function () {
    warmFeatures();
  }).catch(function (err) {
    const app = document.getElementById("app");
    if (app) app.innerHTML = '<div class="boot" role="status"><p>Could not start Prep &amp; Progress.</p></div>';
    if (root.console && console.error) console.error(err);
  });
})(typeof window !== "undefined" ? window : globalThis);
