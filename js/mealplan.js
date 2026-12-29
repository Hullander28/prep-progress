/* Prep & Progress — offline 1–7 day meal plans from foods the user already eats. */
(function (root) {
  const MEALS = ["breakfast", "lunch", "dinner", "snack"];
  const SHARE = { breakfast: 0.27, lunch: 0.33, dinner: 0.3, snack: 0.1 };

  function num(n) {
    const v = Number(n);
    return isFinite(v) ? v : 0;
  }
  function round1(n) {
    return Math.round((num(n) + Number.EPSILON) * 10) / 10;
  }

  function defaultPrefs() {
    return { exclude: [], prefer: [], days: 3 };
  }

  function textOf(item) {
    return String((item && (item.name || item.title)) || "").toLowerCase();
  }

  function blocked(item, prefs) {
    const t = textOf(item);
    return ((prefs && prefs.exclude) || []).some((x) => x && t.indexOf(String(x).toLowerCase()) >= 0);
  }

  function preferred(item, prefs) {
    const t = textOf(item);
    return ((prefs && prefs.prefer) || []).some((x) => x && t.indexOf(String(x).toLowerCase()) >= 0);
  }

  function poolFrom(opts) {
    const o = opts || {};
    const prefs = o.prefs || defaultPrefs();
    const out = [];
    const seen = {};
    function add(item, source) {
      if (!item || blocked(item, prefs)) return;
      const key = (item.id || item.name) + ":" + source;
      if (seen[key]) return;
      seen[key] = true;
      out.push({
        id: item.id || item.name,
        name: item.name,
        meals: item.meals || MEALS,
        kcal: num(item.kcal),
        protein: num(item.protein),
        carbs: num(item.carbs),
        fat: num(item.fat),
        ingredients: item.ingredients || [],
        source: source,
        prefer: preferred(item, prefs),
      });
    }
    (o.favorites || []).forEach((f) => add(f, "favorite"));
    (o.recents || []).forEach((f) => add(f, "recent"));
    (o.preps || []).forEach((f) => add(f, "prep"));
    (o.recipes || []).forEach((f) => add(f, "recipe"));
    return out;
  }

  function fitScore(item, target) {
    const dk = Math.abs(num(item.kcal) - num(target.kcal));
    const dp = Math.abs(num(item.protein) - num(target.protein));
    return dk + dp * 4 - (item.prefer ? 40 : 0) - (item.source === "favorite" || item.source === "recent" ? 20 : 0);
  }

  function scaleItem(item, target) {
    const base = Math.max(1, num(item.kcal));
    const scale = Math.max(0.5, Math.min(1.6, num(target.kcal) / base));
    return {
      id: item.id,
      name: item.name,
      source: item.source,
      scale: round1(scale),
      kcal: round1(num(item.kcal) * scale),
      protein: round1(num(item.protein) * scale),
      carbs: round1(num(item.carbs) * scale),
      fat: round1(num(item.fat) * scale),
      ingredients: (item.ingredients || []).map((ing) => ({
        name: ing.name,
        grams: round1(num(ing.grams) * scale),
        amount: ing.amount || "",
      })),
    };
  }

  function pickMeal(pool, meal, target, used) {
    const candidates = pool.filter((item) => (item.meals || MEALS).indexOf(meal) >= 0 && !used[item.id + meal]);
    const list = candidates.length ? candidates : pool.filter((item) => !used[item.id]);
    list.sort((a, b) => fitScore(a, target) - fitScore(b, target));
    return list[0] || null;
  }

  function generatePlan(opts) {
    const o = opts || {};
    const days = Math.max(1, Math.min(7, Number(o.days) || 3));
    const prefs = Object.assign(defaultPrefs(), o.prefs || {});
    const pool = poolFrom(o);
    const start = o.start || "";
    const planDays = [];
    for (let i = 0; i < days; i++) {
      const date = o.dates && o.dates[i] ? o.dates[i] : start;
      const targets = (o.targetsFor && o.targetsFor(date)) || o.targets || { calorieTarget: 2000, proteinG: 140, carbsG: 180, fatG: 60 };
      const used = {};
      const meals = {};
      MEALS.forEach((meal) => {
        const target = {
          kcal: num(targets.calorieTarget) * SHARE[meal],
          protein: num(targets.proteinG) * SHARE[meal],
        };
        const item = pickMeal(pool, meal, target, used);
        if (!item) {
          meals[meal] = null;
          return;
        }
        used[item.id + meal] = true;
        meals[meal] = scaleItem(item, target);
      });
      planDays.push({ date: date, training: !!(targets && targets.trainingBump), meals: meals, targets: targets });
    }
    return {
      id: "mp" + Date.now().toString(36),
      days: planDays,
      prefs: prefs,
      generatedOn: start,
      why: "Built from favorites, recent foods, preps, and built-in recipes that fit each day’s calorie and protein targets.",
    };
  }

  function swapMeal(plan, dayIndex, meal, opts) {
    const next = JSON.parse(JSON.stringify(plan || { days: [] }));
    const day = next.days[dayIndex];
    if (!day) return next;
    const pool = poolFrom(opts || {});
    const current = day.meals && day.meals[meal];
    const target = {
      kcal: num(day.targets && day.targets.calorieTarget) * (SHARE[meal] || 0.25),
      protein: num(day.targets && day.targets.proteinG) * (SHARE[meal] || 0.25),
    };
    const used = {};
    if (current) used[current.id + meal] = true;
    const item = pickMeal(pool.filter((x) => !current || x.id !== current.id), meal, target, used);
    if (item) day.meals[meal] = scaleItem(item, target);
    return next;
  }

  function dayTotals(day) {
    const tot = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
    MEALS.forEach((meal) => {
      const item = day && day.meals && day.meals[meal];
      if (!item) return;
      tot.kcal += num(item.kcal);
      tot.protein += num(item.protein);
      tot.carbs += num(item.carbs);
      tot.fat += num(item.fat);
    });
    tot.kcal = round1(tot.kcal);
    tot.protein = round1(tot.protein);
    tot.carbs = round1(tot.carbs);
    tot.fat = round1(tot.fat);
    return tot;
  }

  function shoppingFromPlan(plan) {
    const bag = {};
    ((plan && plan.days) || []).forEach((day) => {
      MEALS.forEach((meal) => {
        const item = day.meals && day.meals[meal];
        ((item && item.ingredients) || []).forEach((ing) => {
          const key = String(ing.name || "").toLowerCase();
          if (!key) return;
          if (!bag[key]) bag[key] = { name: ing.name, grams: 0 };
          bag[key].grams = round1(bag[key].grams + num(ing.grams));
        });
      });
    });
    return Object.keys(bag)
      .sort()
      .map((k) => bag[k]);
  }

  function shoppingText(rows) {
    return (rows || []).map((r) => r.name + " — " + r.grams + " g").join("\n");
  }

  const api = {
    MEALS: MEALS,
    defaultPrefs: defaultPrefs,
    poolFrom: poolFrom,
    generatePlan: generatePlan,
    swapMeal: swapMeal,
    dayTotals: dayTotals,
    shoppingFromPlan: shoppingFromPlan,
    shoppingText: shoppingText,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PPMealPlan = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
