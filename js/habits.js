/* Prep & Progress — water, sleep, supplements, and reminder scheduling. */
(function (root) {
  const DEFAULT_SUPPS = [
    { id: "creatine", name: "Creatine" },
    { id: "protein", name: "Protein" },
  ];

  function defaultHabits() {
    return {
      waterGoalMl: 2500,
      water: {},
      sleep: {},
      supplements: DEFAULT_SUPPS.slice(),
      checks: {},
      reminders: {
        enabled: false,
        water: "10:00",
        sleep: "21:30",
        supplements: "08:00",
        quietStart: "22:00",
        quietEnd: "07:00",
      },
    };
  }

  function migrateHabits(raw) {
    const blank = defaultHabits();
    const h = raw && typeof raw === "object" ? raw : blank;
    h.waterGoalMl = Math.max(250, Number(h.waterGoalMl) || 2500);
    h.water = h.water && typeof h.water === "object" ? h.water : {};
    h.sleep = h.sleep && typeof h.sleep === "object" ? h.sleep : {};
    h.supplements = Array.isArray(h.supplements) && h.supplements.length ? h.supplements : DEFAULT_SUPPS.slice();
    h.checks = h.checks && typeof h.checks === "object" ? h.checks : {};
    h.reminders = Object.assign(blank.reminders, h.reminders || {});
    return h;
  }

  function addWater(habits, iso, ml) {
    const h = migrateHabits(habits);
    const add = Math.max(0, Number(ml) || 0);
    h.water[iso] = Math.max(0, (Number(h.water[iso]) || 0) + add);
    return h;
  }

  function logSleep(habits, iso, minutes, source) {
    const h = migrateHabits(habits);
    h.sleep[iso] = { minutes: Math.max(0, Number(minutes) || 0), source: source || "manual" };
    return h;
  }

  function toggleSupp(habits, iso, id) {
    const h = migrateHabits(habits);
    h.checks[iso] = Object.assign({}, h.checks[iso] || {});
    h.checks[iso][id] = !h.checks[iso][id];
    return h;
  }

  function addSupplement(habits, name) {
    const h = migrateHabits(habits);
    const label = String(name || "").trim();
    if (!label) return h;
    const id = label.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 24) || "custom";
    if (!h.supplements.some((s) => s.id === id)) h.supplements.push({ id: id, name: label });
    return h;
  }

  function minutesOf(hhmm) {
    const p = String(hhmm || "00:00").split(":");
    return (Number(p[0]) || 0) * 60 + (Number(p[1]) || 0);
  }

  function inQuietHours(hhmm, reminders) {
    const r = reminders || {};
    const t = minutesOf(hhmm);
    const start = minutesOf(r.quietStart || "22:00");
    const end = minutesOf(r.quietEnd || "07:00");
    if (start === end) return false;
    if (start < end) return t >= start && t < end;
    return t >= start || t < end;
  }

  function reminderPlan(habits, now) {
    const h = migrateHabits(habits);
    const r = h.reminders;
    if (!r.enabled) return [];
    const d = now ? new Date(now) : new Date();
    const hhmm = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    if (inQuietHours(hhmm, r)) return [];
    const out = [];
    [
      { id: 72001, key: "water", title: "Water", body: "A glass of water keeps the day on track." },
      { id: 72002, key: "sleep", title: "Sleep", body: "Wind down and log tonight’s sleep." },
      { id: 72003, key: "supplements", title: "Supplements", body: "Check off creatine, protein, or your custom items." },
    ].forEach((row) => {
      if (r[row.key] === hhmm) out.push(row);
    });
    return out;
  }

  const api = {
    DEFAULT_SUPPS: DEFAULT_SUPPS,
    defaultHabits: defaultHabits,
    migrateHabits: migrateHabits,
    addWater: addWater,
    logSleep: logSleep,
    toggleSupp: toggleSupp,
    addSupplement: addSupplement,
    inQuietHours: inQuietHours,
    reminderPlan: reminderPlan,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PPHabits = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
