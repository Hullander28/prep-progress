/* Prep & Progress — meal suggestions scaled to remaining macros.
   Built-in recipes and AI recipes share one fitter. No network and no API key here. */
(function (root) {
  const MEAL_SHARE = { breakfast: 0.27, lunch: 0.33, dinner: 0.35, snack: 0.12 };
  const STEPS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5];
  const PROVIDER = {
    id: "gemini",
    name: "Google Gemini",
    keyName: "Google AI Studio API key",
    model: "gemini-3.5-flash-lite",
    models: ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-flash-latest"],
    keyUrl: "https://aistudio.google.com/apikey",
    storageKey: "prepProgress.aiKey.v1",
    endpoint: "https://generativelanguage.googleapis.com/v1beta/models/",
  };

  function num(n) {
    const v = Number(n);
    return isFinite(v) ? v : 0;
  }
  function round1(n) {
    return Math.round((num(n) + Number.EPSILON) * 10) / 10;
  }
  function round0(n) {
    return Math.round(num(n));
  }
  function clamp(n, lo, hi) {
    return Math.min(hi, Math.max(lo, n));
  }

  function remainingOf(targets, logged) {
    const t = targets || {};
    const g = logged || {};
    return {
      kcal: Math.max(0, num(t.calorieTarget) - num(g.kcal)),
      protein: Math.max(0, num(t.proteinG) - num(g.protein)),
      carbs: Math.max(0, num(t.carbsG) - num(g.carbs)),
      fat: Math.max(0, num(t.fatG) - num(g.fat)),
    };
  }

  function budgetFor(targets, remaining, meal) {
    const share = MEAL_SHARE[meal] || 0.3;
    const t = targets || {};
    const r = remaining || { kcal: 0, protein: 0, carbs: 0, fat: 0 };
    return {
      kcal: Math.min(r.kcal, Math.max(0, num(t.calorieTarget) * share)),
      protein: Math.min(r.protein, Math.max(0, num(t.proteinG) * share)),
      carbs: Math.min(r.carbs, Math.max(0, num(t.carbsG) * share)),
      fat: Math.min(r.fat, Math.max(0, num(t.fatG) * share)),
    };
  }

  function ingredientSum(recipe) {
    const list = (recipe && recipe.ingredients) || [];
    return list.reduce(
      (acc, ing) => {
        acc.kcal += num(ing.kcal);
        acc.protein += num(ing.protein);
        acc.carbs += num(ing.carbs);
        acc.fat += num(ing.fat);
        acc.grams += num(ing.grams);
        return acc;
      },
      { kcal: 0, protein: 0, carbs: 0, fat: 0, grams: 0 }
    );
  }

  function baseMacros(recipe) {
    const list = (recipe && recipe.ingredients) || [];
    if (list.length) return ingredientSum(recipe);
    return {
      kcal: num(recipe && recipe.kcal),
      protein: num(recipe && recipe.protein),
      carbs: num(recipe && recipe.carbs),
      fat: num(recipe && recipe.fat),
      grams: num(recipe && recipe.grams),
    };
  }

  function scaleMacros(base, scale) {
    const s = num(scale);
    return {
      kcal: num(base.kcal) * s,
      protein: num(base.protein) * s,
      carbs: num(base.carbs) * s,
      fat: num(base.fat) * s,
      grams: num(base.grams) * s,
    };
  }

  function presentMacros(m) {
    return {
      kcal: round0(m.kcal),
      protein: round1(m.protein),
      carbs: round1(m.carbs),
      fat: round1(m.fat),
    };
  }

  function portionLabel(scale) {
    const n = Math.round(num(scale) * 100) / 100;
    const pretty = Number(n.toFixed(2)).toString();
    return pretty + (n === 1 ? " serving" : " servings");
  }

  function isHighProtein(recipe, base) {
    if (recipe && recipe.highProtein) return true;
    const tags = (recipe && recipe.tags) || [];
    if (tags.indexOf("high-protein") >= 0) return true;
    if (!base || base.kcal < 50) return false;
    return (base.protein * 4) / base.kcal >= 0.3 && base.protein >= 18;
  }

  function fits(base, scale, remaining) {
    const m = scaleMacros(base, scale);
    if (m.kcal > remaining.kcal + 12) return false;
    if (base.carbs > 2 && m.carbs > remaining.carbs * 1.1 + 6) return false;
    if (base.fat > 1.5 && m.fat > remaining.fat * 1.12 + 4) return false;
    return true;
  }

  function maxPractical(recipe, base, meal) {
    const grams = num(base.grams);
    if (meal === "snack") return grams >= 350 || base.kcal >= 400 ? 1.5 : 2;
    if (grams >= 550 || base.kcal >= 520) return 1.75;
    return 2;
  }

  function chooseScale(recipe, base, remaining, budget, meal) {
    if (!base.kcal || base.kcal < 40) return 0;
    if (remaining.kcal < 40) return 0;
    const minS = meal === "snack" ? 0.25 : 0.5;
    const cap = maxPractical(recipe, base, meal);
    const ideal = budget.kcal > 30 ? budget.kcal / base.kcal : remaining.kcal / base.kcal;
    const floorK = meal === "snack" ? 40 : 90;
    let best = 0;
    let bestDist = Infinity;
    STEPS.forEach((step) => {
      if (step + 1e-9 < minS || step > cap + 1e-9) return;
      if (!fits(base, step, remaining)) return;
      const kcal = base.kcal * step;
      if (kcal + 0.5 < floorK && remaining.kcal >= floorK + 30) return;
      let dist = Math.abs(step - ideal);
      if (step > ideal + 0.2) dist += 0.15;
      if (dist < bestDist - 1e-9) {
        bestDist = dist;
        best = step;
      }
    });
    return best;
  }

  function scoreItem(base, scaled, budget, remaining, targets, scale) {
    const bk = Math.max(budget.kcal, 1);
    const kcalFit = 1 - Math.min(1, Math.abs(scaled.kcal - budget.kcal) / bk);
    const proTarget = Math.max(budget.protein, 8);
    const proFill = Math.min(1.15, scaled.protein / proTarget);
    const dayK = Math.max(num(targets.calorieTarget), 1);
    const dayP = Math.max(num(targets.proteinG), 1);
    const proteinBehind = remaining.protein / dayP - remaining.kcal / dayK;
    const proWeight = proteinBehind > 0.08 ? 1.35 : 0.85;
    const carbOver = Math.max(0, scaled.carbs - Math.max(budget.carbs, 1) * 1.25) / Math.max(budget.carbs, 1);
    const fatOver = Math.max(0, scaled.fat - Math.max(budget.fat, 1) * 1.25) / Math.max(budget.fat, 1);
    const density = base.kcal > 0 ? (base.protein * 4) / base.kcal : 0;
    const densityBonus = (proteinBehind > 0.08 ? 0.45 : 0.12) * clamp(density, 0, 1);
    let score = kcalFit * 1.55 + proFill * proWeight + densityBonus - carbOver * 0.7 - fatOver * 0.75;
    if (scale >= 2) score -= 0.22;
    if (scale >= 2.5) score -= 0.18;
    if (scale <= 0.5 && budget.kcal > scaled.kcal * 1.6) score -= 0.12;
    return score;
  }

  function fitLabel(scaled, budget, remaining, targets, meal) {
    const share = num(targets.calorieTarget) * (MEAL_SHARE[meal] || 0.3);
    if (share > 80 && remaining.kcal + 20 < share * 0.85) return "Sized to what's left";
    if (budget.kcal > 0 && scaled.kcal >= budget.kcal * 0.82) return "Fills this meal";
    return "Lighter portion";
  }

  /**
   * Rank recipes for one person and one meal.
   * targets: { calorieTarget, proteinG, carbsG, fatG }
   * logged: { kcal, protein, carbs, fat }
   * recipes: collection items with ingredients (per 1 serving) and meals[]
   */
  function rank(opts) {
    const o = opts || {};
    const meal = o.meal || "dinner";
    const targets = o.targets || {};
    const remaining = remainingOf(targets, o.logged || {});
    const budget = budgetFor(targets, remaining, meal);
    const avoid = {};
    (o.avoidNames || []).forEach((name) => {
      const key = String(name || "").trim().toLowerCase();
      if (key) avoid[key] = true;
    });
    const out = {
      meal: meal,
      remaining: {
        kcal: round0(remaining.kcal),
        protein: round1(remaining.protein),
        carbs: round1(remaining.carbs),
        fat: round1(remaining.fat),
      },
      budget: {
        kcal: round0(budget.kcal),
        protein: round1(budget.protein),
        carbs: round1(budget.carbs),
        fat: round1(budget.fat),
      },
      items: [],
      reason: "ok",
    };
    if (remaining.kcal < 40) {
      out.reason = "at-target";
      return out;
    }
    let pool = (o.recipes || []).filter((recipe) => {
      if (!recipe || !recipe.name) return false;
      const meals = recipe.meals || [];
      if (meals.length && meals.indexOf(meal) < 0) return false;
      if (avoid[String(recipe.name).trim().toLowerCase()]) return false;
      return true;
    });
    if (o.highProteinOnly) {
      pool = pool.filter((recipe) => isHighProtein(recipe, baseMacros(recipe)));
      if (!pool.length) {
        out.reason = "none-protein";
        return out;
      }
    }
    const items = [];
    pool.forEach((recipe) => {
      const base = baseMacros(recipe);
      const scale = chooseScale(recipe, base, remaining, budget, meal);
      if (!scale) return;
      const scaled = scaleMacros(base, scale);
      const macros = presentMacros(scaled);
      if (macros.kcal < (meal === "snack" ? 40 : 80)) return;
      if (macros.kcal > remaining.kcal + 12) return;
      items.push({
        id: recipe.id || recipe.name,
        recipe: recipe,
        scale: scale,
        portion: portionLabel(scale),
        macros: macros,
        grams: round0(scaled.grams),
        score: scoreItem(base, scaled, budget, remaining, targets, scale),
        fit: fitLabel(scaled, budget, remaining, targets, meal),
        highProtein: isHighProtein(recipe, base),
      });
    });
    items.sort((a, b) => b.score - a.score || String(a.recipe.name).localeCompare(String(b.recipe.name)));
    out.items = items.slice(0, o.limit || 6);
    if (!out.items.length) out.reason = o.highProteinOnly ? "none-protein" : "none";
    return out;
  }

  function scaleIngredients(recipe, scale) {
    const s = num(scale) || 1;
    return ((recipe && recipe.ingredients) || []).map((ing) => {
      const grams = num(ing.grams) * s;
      return {
        name: ing.name,
        amount: ing.amount || "",
        grams: grams >= 10 ? round0(grams) : round1(grams),
        kcal: round0(num(ing.kcal) * s),
        protein: round1(num(ing.protein) * s),
        carbs: round1(num(ing.carbs) * s),
        fat: round1(num(ing.fat) * s),
      };
    });
  }

  function journalFields(item) {
    const recipe = item.recipe || {};
    const macros = item.macros || {};
    const yours = recipe.source === "yours" && recipe.userRecipeId;
    return {
      kind: yours ? "recipe" : "suggestion",
      recipeId: yours ? recipe.userRecipeId : null,
      suggestionId: recipe.id || null,
      name: recipe.name,
      grams: item.grams || null,
      portionName: item.portion,
      servings: item.scale,
      kcal: macros.kcal,
      protein: macros.protein,
      carbs: macros.carbs,
      fat: macros.fat,
      note: "",
    };
  }

  function fromPrep(recipe) {
    if (!recipe || !recipe.name) return null;
    const items = recipe.items || [];
    const servings = num(recipe.servings);
    if (!items.length || servings <= 0) return null;
    return {
      id: "prep:" + recipe.id,
      userRecipeId: recipe.id,
      name: recipe.name,
      meals: ["breakfast", "lunch", "dinner", "snack"],
      tags: ["yours"],
      summary: "One serving of a prep you saved.",
      minutes: null,
      steps: [],
      source: "yours",
      ingredients: items.map((it) => ({
        name: it.name || "Ingredient",
        amount: "",
        grams: num(it.grams) / servings,
        kcal: num(it.kcal) / servings,
        protein: num(it.protein) / servings,
        carbs: num(it.carbs) / servings,
        fat: num(it.fat) / servings,
      })),
    };
  }

  function getStore(store) {
    if (store) return store;
    try {
      if (typeof localStorage !== "undefined") return localStorage;
    } catch (err) {}
    return null;
  }

  function normalizeKey(value) {
    return String(value || "").replace(/\s+/g, "").trim();
  }

  function loadKey(store) {
    const box = getStore(store);
    if (!box) return "";
    try {
      return normalizeKey(box.getItem(PROVIDER.storageKey) || "");
    } catch (err) {
      return "";
    }
  }

  function saveKey(value, store) {
    const key = normalizeKey(value);
    if (key.length < 20) {
      throw new Error("Paste the full Google AI Studio key. It is longer than a few characters.");
    }
    const box = getStore(store);
    if (!box) throw new Error("This browser can't store the key locally.");
    box.setItem(PROVIDER.storageKey, key);
    return key.length;
  }

  function clearKey(store) {
    const box = getStore(store);
    if (!box) return;
    try {
      box.removeItem(PROVIDER.storageKey);
    } catch (err) {}
  }

  /**
   * A deploy can set PPGeminiDefault or PPConfig.GEMINI_API_KEY.
   * The key saved in the browser always wins. Short or empty values are ignored.
   */
  function defaultKey(config) {
    let raw = "";
    if (config && Object.prototype.hasOwnProperty.call(config, "GEMINI_API_KEY")) raw = config.GEMINI_API_KEY;
    else raw = root.PPGeminiDefault || ((root.PPConfig && root.PPConfig.GEMINI_API_KEY) || "");
    const key = normalizeKey(raw);
    return key.length >= 20 ? key : "";
  }

  function activeKey(store, config) {
    const own = loadKey(store);
    if (own) return { key: own, source: "user" };
    const fallback = defaultKey(config);
    if (fallback) return { key: fallback, source: "default" };
    return { key: "", source: "" };
  }

  function mealForRecipe(recipe, fallback) {
    const meals = (recipe && recipe.meals) || [];
    if (fallback && meals.indexOf(fallback) >= 0) return fallback;
    if (meals.length) return meals[0];
    return fallback || "dinner";
  }

  function filterByMeal(recipes, meal) {
    return (recipes || []).filter((recipe) => {
      if (!recipe || !recipe.name) return false;
      if (!meal || meal === "any") return true;
      return (recipe.meals || []).indexOf(meal) >= 0;
    });
  }

  function pickRandom(recipes, rng, avoidIds) {
    const list = (recipes || []).filter((recipe) => recipe && (recipe.id || recipe.name));
    if (!list.length) return null;
    const avoid = {};
    (avoidIds || []).forEach((id) => {
      if (id) avoid[id] = true;
    });
    let pool = list.filter((recipe) => !avoid[recipe.id || recipe.name]);
    if (!pool.length) pool = list;
    const roll = typeof rng === "function" ? Number(rng()) : Math.random();
    const safe = isFinite(roll) ? roll : 0;
    const idx = Math.min(pool.length - 1, Math.max(0, Math.floor(safe * pool.length)));
    return pool[idx];
  }

  function describePortion(recipe, scale, fit, meal, over) {
    const base = baseMacros(recipe);
    const macros = presentMacros(scaleMacros(base, scale));
    return {
      id: recipe.id || recipe.name,
      recipe: recipe,
      scale: scale,
      portion: portionLabel(scale),
      macros: macros,
      grams: round0(num(base.grams) * scale),
      fit: fit,
      highProtein: isHighProtein(recipe, base),
      over: !!over,
      meal: meal,
    };
  }

  /**
   * Portion for one recipe.
   * mode: "fit" (remaining macros) | "servings" | "size" (small 0.75, regular 1, large 1.5)
   */
  function portionFor(recipe, opts) {
    if (!recipe) return null;
    const o = opts || {};
    const mode = o.mode || "fit";
    const remaining = remainingOf(o.targets || {}, o.logged || {});
    const meal = o.meal && o.meal !== "any" ? o.meal : mealForRecipe(recipe, o.fallbackMeal || "dinner");
    if (mode === "servings") {
      const requested = num(o.servings) > 0 ? num(o.servings) : 1;
      const scale = clamp(Math.round(requested * 4) / 4, 0.25, 4);
      const item = describePortion(recipe, scale, portionLabel(scale), meal, false);
      item.over = item.macros.kcal > remaining.kcal + 12;
      return item;
    }
    if (mode === "size") {
      const map = { small: 0.75, regular: 1, large: 1.5 };
      const scale = map[o.size] || 1;
      const word = o.size === "small" ? "Small" : o.size === "large" ? "Large" : "Regular";
      const item = describePortion(recipe, scale, word + " · " + portionLabel(scale), meal, false);
      item.over = item.macros.kcal > remaining.kcal + 12;
      return item;
    }
    const budget = budgetFor(o.targets || {}, remaining, meal);
    const base = baseMacros(recipe);
    const scale = chooseScale(recipe, base, remaining, budget, meal);
    if (!scale) {
      return describePortion(recipe, 1, "Doesn't fit what's left", meal, true);
    }
    const scaled = scaleMacros(base, scale);
    return describePortion(recipe, scale, fitLabel(scaled, budget, remaining, o.targets || {}, meal), meal, false);
  }

  function endpoint(model) {
    return PROVIDER.endpoint + model + ":generateContent";
  }

  function buildPrompt(ctx) {
    const c = ctx || {};
    const rem = c.remaining || {};
    const budget = c.budget || {};
    const meal = c.meal || "dinner";
    const count = Math.max(1, Math.min(3, round0(c.count || 3)));
    return [
      "You are a practical home cook planning one " + meal + " for one person.",
      "Create " + count + " different " + (count === 1 ? "recipe" : "recipes") + ". Use common groceries. No supplements, no brand names, no alcohol.",
      "Size ONE serving of each recipe close to this meal target, and do not exceed the calories still left today.",
      "Meal target: about " + round0(budget.kcal) + " kcal, " + round0(budget.protein) + " g protein, " + round0(budget.carbs) + " g carbs, " + round0(budget.fat) + " g fat.",
      "Still left today: " + round0(rem.kcal) + " kcal, " + round0(rem.protein) + " g protein, " + round0(rem.carbs) + " g carbs, " + round0(rem.fat) + " g fat.",
      "Each recipe needs 3 to 7 ingredients and 2 to 5 short steps.",
      "Give every ingredient a cooked-or-ready gram weight and estimate kcal, protein, carbs, and fat for that weight from typical USDA per-100 g values (per 100 g × grams / 100).",
      "Keep ingredient macros consistent with 4 kcal/g protein, 4 kcal/g carbs, and 9 kcal/g fat, allowing fiber to make calories a little lower.",
      "Vary the dishes. If protein still left is large compared with calories, prefer higher-protein meals.",
      "Return JSON only, with this shape: {\"recipes\":[{\"name\":\"\",\"summary\":\"\",\"minutes\":20,\"highProtein\":false,\"ingredients\":[{\"name\":\"\",\"amount\":\"1 cup\",\"grams\":150,\"kcal\":0,\"protein\":0,\"carbs\":0,\"fat\":0}],\"steps\":[\"\"]}]}.",
    ].join("\n");
  }

  function requestBody(prompt) {
    return {
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.8,
        maxOutputTokens: 4096,
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          required: ["recipes"],
          properties: {
            recipes: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                required: ["name", "ingredients", "steps"],
                properties: {
                  name: { type: "STRING" },
                  summary: { type: "STRING" },
                  minutes: { type: "INTEGER" },
                  highProtein: { type: "BOOLEAN" },
                  ingredients: {
                    type: "ARRAY",
                    items: {
                      type: "OBJECT",
                      required: ["name", "grams", "kcal", "protein", "carbs", "fat"],
                      properties: {
                        name: { type: "STRING" },
                        amount: { type: "STRING" },
                        grams: { type: "NUMBER" },
                        kcal: { type: "NUMBER" },
                        protein: { type: "NUMBER" },
                        carbs: { type: "NUMBER" },
                        fat: { type: "NUMBER" },
                      },
                    },
                  },
                  steps: { type: "ARRAY", items: { type: "STRING" } },
                },
              },
            },
          },
        },
      },
    };
  }

  function stripFences(text) {
    const raw = String(text || "").trim();
    const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
    return (fenced ? fenced[1] : raw).trim();
  }

  function coerceMacro(ing) {
    const grams = num(ing.grams);
    let protein = num(ing.protein);
    let carbs = num(ing.carbs);
    let fat = num(ing.fat);
    let kcal = num(ing.kcal);
    if (grams <= 0 || grams > 800) return null;
    if (protein < 0 || carbs < 0 || fat < 0 || kcal < 0) return null;
    if (protein > grams || carbs > grams || fat > grams) return null;
    const atwater = 4 * protein + 4 * carbs + 9 * fat;
    if (!(kcal > 0) || (Math.abs(kcal - atwater) > 25 && Math.abs(kcal - atwater) / Math.max(atwater, 1) > 0.45)) {
      kcal = atwater;
    }
    if (kcal > 900) return null;
    return {
      name: String(ing.name || "").trim(),
      amount: String(ing.amount || "").trim(),
      grams: round1(grams),
      kcal: round1(kcal),
      protein: round1(protein),
      carbs: round1(carbs),
      fat: round1(fat),
    };
  }

  function parseModelRecipes(text, meal) {
    let data;
    try {
      data = JSON.parse(stripFences(text));
    } catch (err) {
      return [];
    }
    const list = Array.isArray(data) ? data : data && (data.recipes || data.meals);
    if (!Array.isArray(list)) return [];
    const slot = meal || "dinner";
    const out = [];
    list.forEach((row, index) => {
      if (!row || typeof row !== "object") return;
      const ingredients = [];
      (row.ingredients || []).forEach((ing) => {
        const clean = ing && coerceMacro(ing);
        if (clean && clean.name) ingredients.push(clean);
      });
      if (ingredients.length < 2 || ingredients.length > 8) return;
      const steps = (row.steps || []).map((s) => String(s || "").trim()).filter(Boolean).slice(0, 6);
      if (steps.length < 1) return;
      const name = String(row.name || "").trim();
      if (!name || name.length > 80) return;
      const base = ingredientSum({ ingredients: ingredients });
      if (base.kcal < 40 || base.kcal > 1400) return;
      out.push({
        id: "ai-" + (index + 1) + "-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40),
        name: name,
        summary: String(row.summary || "").trim().slice(0, 180),
        minutes: Math.max(0, Math.min(180, round0(row.minutes || 0))) || null,
        meals: [slot],
        tags: row.highProtein ? ["high-protein", "ai"] : ["ai"],
        highProtein: !!row.highProtein,
        steps: steps,
        ingredients: ingredients,
        source: "ai",
        kcal: round1(base.kcal),
        protein: round1(base.protein),
        carbs: round1(base.carbs),
        fat: round1(base.fat),
      });
    });
    return out.slice(0, 4);
  }

  function extractText(data) {
    const parts = ((((data || {}).candidates || [])[0] || {}).content || {}).parts || [];
    return parts.map((p) => p.text || "").join("\n");
  }

  function friendlyError(status, data) {
    const err = (data && data.error) || {};
    const msg = String(err.message || err.status || "");
    if (status === 400 && /API key not valid|API_KEY_INVALID|invalid api key/i.test(msg)) {
      return "That key was rejected. In Google AI Studio, create an API key and paste the whole key.";
    }
    if (status === 403) return "Gemini refused this key. It may be restricted, or the Generative Language API is not enabled for it.";
    if (status === 429) return "Gemini is rate-limiting this key. Wait a minute and try again.";
    if (status === 404) return "That Gemini model is not available for this key.";
    if (msg) return msg;
    return "Couldn't reach Gemini (" + status + "). Check your connection and key.";
  }

  function modelMissing(status, data) {
    if (status === 404) return true;
    const msg = String((((data || {}).error || {}).message) || "");
    return /not found|not supported|is not available|unknown model/i.test(msg);
  }

  async function generate(apiKey, ctx, fetchImpl) {
    const key = normalizeKey(apiKey);
    if (key.length < 20) throw new Error("Add a Google AI Studio API key in You before generating ideas.");
    const doFetch = fetchImpl || (typeof fetch !== "undefined" ? fetch : null);
    if (!doFetch) throw new Error("This browser can't call Gemini.");
    const prompt = buildPrompt(ctx);
    const body = JSON.stringify(requestBody(prompt));
    let lastData = null;
    let lastStatus = 0;
    for (let i = 0; i < PROVIDER.models.length; i++) {
      const model = PROVIDER.models[i];
      let res;
      try {
        res = await doFetch(endpoint(model), {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: body,
        });
      } catch (err) {
        throw new Error("Couldn't reach Gemini. Check your connection and try again.");
      }
      let data = {};
      try {
        data = await res.json();
      } catch (err) {
        data = {};
      }
      if (!res.ok) {
        lastData = data;
        lastStatus = res.status;
        if (modelMissing(res.status, data) && i < PROVIDER.models.length - 1) continue;
        throw new Error(friendlyError(res.status, data));
      }
      const recipes = parseModelRecipes(extractText(data), (ctx && ctx.meal) || "dinner");
      if (!recipes.length) throw new Error("Gemini replied, but it wasn't a recipe list we could use. Try again.");
      return { model: model, recipes: recipes };
    }
    throw new Error(friendlyError(lastStatus || 404, lastData));
  }

  const api = {
    MEAL_SHARE,
    PROVIDER,
    remainingOf,
    budgetFor,
    baseMacros,
    rank,
    scaleIngredients,
    journalFields,
    fromPrep,
    portionLabel,
    loadKey,
    saveKey,
    clearKey,
    defaultKey,
    activeKey,
    filterByMeal,
    pickRandom,
    mealForRecipe,
    portionFor,
    buildPrompt,
    requestBody,
    parseModelRecipes,
    endpoint,
    extractText,
    generate,
    friendlyError,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PPSuggest = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
