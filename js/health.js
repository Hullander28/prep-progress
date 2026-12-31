/* Prep & Progress — health import merge, daily readiness, and type toggles.
   Native reads go through PPNative. Web keeps manual entry. */
(function (root) {
  const C = root.PPCalc;

  const TYPES = [
    { id: "weight", label: "Weigh-ins", native: "weight", supported: true, unavailable: "" },
    { id: "steps", label: "Steps", native: "steps", supported: true, unavailable: "" },
    { id: "heart", label: "Heart rate", native: "heartRate", supported: true, unavailable: "" },
  ];

  function nativePlatform() {
    const cap = root.Capacitor;
    if (cap && typeof cap.getPlatform === "function") {
      try {
        return String(cap.getPlatform() || "");
      } catch (err) {}
    }
    return "";
  }

  function androidNativeHidesActivity() {
    const native = root.PPNative;
    const isNative = !!(native && native.isNative && native.isNative());
    return isNative && nativePlatform() === "android";
  }

  function refreshTypeSupport() {
    const hide = androidNativeHidesActivity();
    TYPES.forEach((t) => {
      if (t.id === "steps" || t.id === "heart") {
        t.supported = !hide;
        t.unavailable = hide
          ? "This Android app currently syncs weigh-ins. Steps and heart rate stay in Samsung Health."
          : "";
      } else {
        t.supported = true;
        t.unavailable = "";
      }
    });
    return TYPES;
  }

  function nativeReadTypes(settings) {
    refreshTypeSupport();
    const s = settings || {};
    const read = [];
    TYPES.forEach((t) => {
      if (t.supported && s[t.id] && t.native) read.push(t.native);
    });
    return read;
  }

  function defaultHealth() {
    return {
      settings: { weight: true, steps: true, sleep: true, heart: true, workouts: true, writeWorkouts: false },
      days: {},
      lastSyncAt: "",
      lastError: "",
    };
  }

  function migrateHealth(raw) {
    refreshTypeSupport();
    const blank = defaultHealth();
    const h = raw && typeof raw === "object" ? raw : blank;
    h.settings = Object.assign(blank.settings, h.settings || {});
    TYPES.forEach((t) => {
      if (h.settings[t.id] == null) h.settings[t.id] = true;
    });
    if (h.settings.writeWorkouts == null) h.settings.writeWorkouts = false;
    h.days = h.days && typeof h.days === "object" ? h.days : {};
    h.lastSyncAt = h.lastSyncAt || "";
    h.lastError = h.lastError || "";
    return h;
  }

  function dayOf(iso) {
    return String(iso || "").slice(0, 10);
  }

  function mergeWeights(existing, imported, units) {
    const list = (existing || []).slice();
    const byDate = {};
    list.forEach((w, i) => {
      byDate[w.date] = i;
    });
    let added = 0;
    let skipped = 0;
    (imported || []).forEach((row) => {
      const date = dayOf(row.date || row.startDate);
      let kg = Number(row.kg != null ? row.kg : row.value);
      if (!date || !isFinite(kg) || kg <= 0) return;
      let weight = kg;
      if (units !== "metric" && C && C.kgToLb) weight = C.round1(C.kgToLb(kg));
      else if (C && C.round1) weight = C.round1(weight);
      if (byDate[date] != null) {
        skipped += 1;
        return;
      }
      list.push({ date: date, weight: weight, source: "health" });
      byDate[date] = list.length - 1;
      added += 1;
    });
    list.sort((a, b) => String(a.date).localeCompare(String(b.date)));
    return { weights: list, added: added, skipped: skipped };
  }

  function applyDay(health, iso, patch) {
    const h = migrateHealth(health);
    const date = dayOf(iso);
    h.days[date] = Object.assign({}, h.days[date] || {}, patch || {});
    return h;
  }

  function dayStats(health, iso) {
    const h = migrateHealth(health);
    return h.days[dayOf(iso)] || {};
  }

  function readiness(opts) {
    const o = opts || {};
    const today = o.today || (C && C.localISODate ? C.localISODate() : "");
    const yesterday = C && C.addDaysISO ? C.addDaysISO(today, -1) : today;
    const health = migrateHealth(o.health);
    const habits = o.habits || {};
    const gym = o.gym || {};
    const sleepMin = Number((health.days[yesterday] && health.days[yesterday].sleepMin) || (habits.sleep && habits.sleep[yesterday]) || 0);
    const rhr = Number(
      (health.days[today] && (health.days[today].restingHr || health.days[today].heartRate)) ||
        (health.days[yesterday] && (health.days[yesterday].restingHr || health.days[yesterday].heartRate)) ||
        0
    );
    const steps = Number((health.days[yesterday] && health.days[yesterday].steps) || 0);
    let matLoad = 0;
    ((gym.matSessions || [])).forEach((s) => {
      if (s.date === yesterday) matLoad += (Number(s.durationMin) || 0) * ((Number(s.intensity) || 6) / 5);
    });
    const reasons = [];
    let score = 100;
    if (sleepMin && sleepMin < 360) {
      score -= 25;
      reasons.push("Sleep was under 6 hours.");
    } else if (sleepMin && sleepMin < 420) {
      score -= 10;
      reasons.push("Sleep was a bit short.");
    }
    if (matLoad >= 90) {
      score -= 20;
      reasons.push("Yesterday’s rolls were hard.");
    }
    if (rhr >= 75) {
      score -= 10;
      reasons.push("Resting heart rate is elevated.");
    }
    if (steps && steps < 3000) score -= 5;
    score = Math.max(20, Math.min(100, score));
    let level = "ready";
    if (score < 60) level = "ease";
    else if (score < 80) level = "steady";
    return {
      score: score,
      level: level,
      sleepMin: sleepMin,
      restingHr: rhr,
      matLoad: Math.round(matLoad),
      reasons: reasons,
      easeOff: level === "ease",
      why: reasons.length ? reasons.join(" ") + " The coach will keep today easier." : "Recovery looks fine for the planned session.",
    };
  }

  function availability() {
    refreshTypeSupport();
    const native = root.PPNative;
    if (native && native.healthAvailable && native.healthAvailable()) return { ok: true, via: "native" };
    return { ok: false, via: "web", message: "Samsung Health and Apple Health sync are available in the phone app. Manual entry still works here." };
  }

  const api = {
    TYPES: TYPES,
    refreshTypeSupport: refreshTypeSupport,
    nativeReadTypes: nativeReadTypes,
    defaultHealth: defaultHealth,
    migrateHealth: migrateHealth,
    mergeWeights: mergeWeights,
    applyDay: applyDay,
    dayStats: dayStats,
    readiness: readiness,
    availability: availability,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PPHealth = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
