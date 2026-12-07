/* Prep & Progress — starred foods, recipes, and preps. */
(function (root) {
  "use strict";

  function keyFor(entry) {
    if (!entry) return "";
    if (root.PPRecents && root.PPRecents.keyFor) return root.PPRecents.keyFor(entry);
    if (entry.kind === "recipe" && entry.recipeId) return "recipe:" + entry.recipeId;
    if (entry.foodId) return "food:" + entry.foodId;
    const n = String(entry.name || "").trim().toLowerCase();
    return n ? "name:" + n : "";
  }

  function has(list, key) {
    if (!key) return false;
    return (list || []).some((item) => item && item.key === key);
  }

  function toggle(list, snap) {
    const items = (list || []).slice();
    if (!snap || !snap.key || !snap.name) return { list: items, on: false };
    const i = items.findIndex((item) => item && item.key === snap.key);
    if (i >= 0) {
      items.splice(i, 1);
      return { list: items, on: false };
    }
    items.unshift(snap);
    return { list: items.slice(0, 80), on: true };
  }

  function snapshot(entry, extra) {
    const key = (extra && extra.key) || keyFor(entry);
    if (!entry || !key || !entry.name) return null;
    const num = (n) => {
      const v = Number(n);
      return isFinite(v) ? v : 0;
    };
    return {
      key: key,
      name: String(entry.name),
      kind: entry.kind === "recipe" || entry.recipeId ? "recipe" : "food",
      foodId: entry.foodId || null,
      recipeId: entry.recipeId || null,
      grams: entry.grams == null || entry.grams === "" ? null : num(entry.grams),
      portionName: entry.portionName || "",
      servings: entry.servings == null || entry.servings === "" ? null : num(entry.servings),
      kcal: num(entry.kcal),
      protein: num(entry.protein),
      carbs: num(entry.carbs),
      fat: num(entry.fat),
      meal: entry.meal || "",
      starredAt: (extra && extra.starredAt) || new Date().toISOString(),
    };
  }

  const api = { keyFor: keyFor, has: has, toggle: toggle, snapshot: snapshot };
  root.PPFavorites = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
