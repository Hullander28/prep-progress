/* Prep & Progress — split a batch into containers, or scale a recipe into shopping amounts. */
(function (root) {
  "use strict";

  const OZ = 28.349523125;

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
    return Math.min(hi, Math.max(lo, num(n)));
  }
  function roundHalf(n) {
    return Math.round(num(n) * 2) / 2;
  }

  function sumItems(items) {
    return (items || []).reduce(
      (acc, item) => {
        acc.kcal += num(item.kcal);
        acc.protein += num(item.protein);
        acc.carbs += num(item.carbs);
        acc.fat += num(item.fat);
        acc.grams += num(item.grams);
        return acc;
      },
      { kcal: 0, protein: 0, carbs: 0, fat: 0, grams: 0 }
    );
  }

  function present(m) {
    return {
      kcal: round0(m.kcal),
      protein: round1(m.protein),
      carbs: round1(m.carbs),
      fat: round1(m.fat),
      grams: round0(m.grams),
    };
  }

  function mapIngredient(raw) {
    if (!raw || !raw.name) return null;
    return {
      name: String(raw.name),
      amount: raw.amount || "",
      grams: num(raw.grams),
      kcal: num(raw.kcal),
      protein: num(raw.protein),
      carbs: num(raw.carbs),
      fat: num(raw.fat),
    };
  }

  function fromPrep(prep) {
    if (!prep || !prep.name) return null;
    const items = (prep.items || []).map(mapIngredient).filter(Boolean);
    if (!items.length) return null;
    const servings = num(prep.servings) > 0 ? num(prep.servings) : 1;
    return {
      id: "prep:" + prep.id,
      prepId: prep.id,
      name: prep.name,
      kind: "prep",
      ingredients: items,
      servingScale: 1 / servings,
      servings: servings,
    };
  }

  function fromBuiltin(recipe) {
    if (!recipe || !recipe.name) return null;
    const items = (recipe.ingredients || []).map(mapIngredient).filter(Boolean);
    if (!items.length) return null;
    return {
      id: "idea:" + (recipe.id || recipe.name),
      prepId: null,
      name: recipe.name,
      kind: "builtin",
      ingredients: items,
      servingScale: 1,
      servings: 1,
    };
  }

  function scaleItems(items, factor) {
    const f = num(factor);
    return (items || []).map((item) => ({
      name: item.name,
      amount: item.amount || "",
      baseGrams: num(item.grams),
      grams: num(item.grams) * f,
      kcal: num(item.kcal) * f,
      protein: num(item.protein) * f,
      carbs: num(item.carbs) * f,
      fat: num(item.fat) * f,
    }));
  }

  function plural(n, one, many) {
    return Math.abs(n - 1) < 0.01 ? one : many;
  }

  function countFromAmount(name, amount, baseGrams, scaledGrams) {
    const factor = baseGrams > 0 ? scaledGrams / baseGrams : 1;
    const text = String(amount || "");
    const patterns = [
      [/(\d+(?:\.\d+)?)\s+large\s+egg\s+whites?/i, "egg white", "egg whites"],
      [/(\d+(?:\.\d+)?)\s+large\s+whites?/i, "egg white", "egg whites"],
      [/(\d+(?:\.\d+)?)\s+large\s+eggs?/i, "egg", "eggs"],
      [/about\s+(\d+(?:\.\d+)?)\s+almonds?/i, "almond", "almonds"],
      [/(\d+(?:\.\d+)?)\s+almonds?/i, "almond", "almonds"],
      [/(\d+(?:\.\d+)?)\s+rice\s+cakes?/i, "rice cake", "rice cakes"],
      [/(\d+(?:\.\d+)?)\s+cakes?/i, "cake", "cakes"],
      [/(\d+(?:\.\d+)?)\s+tortillas?/i, "tortilla", "tortillas"],
      [/(\d+(?:\.\d+)?)\s*\(/, "piece", "pieces"],
    ];
    for (let i = 0; i < patterns.length; i++) {
      const match = text.match(patterns[i][0]);
      if (!match) continue;
      const n = roundHalf(Number(match[1]) * factor);
      if (n >= 0.5 && n <= 60) return n + " " + plural(n, patterns[i][1], patterns[i][2]);
    }
    const rules = [
      [/egg white/i, 33, "egg white", "egg whites"],
      [/\begg/i, 50, "egg", "eggs"],
      [/tortilla/i, 49, "tortilla", "tortillas"],
      [/rice cake/i, 9, "rice cake", "rice cakes"],
      [/almond/i, 1.2, "almond", "almonds"],
    ];
    for (let i = 0; i < rules.length; i++) {
      if (!rules[i][0].test(name || "")) continue;
      const n = roundHalf(scaledGrams / rules[i][1]);
      if (n >= 0.5 && n <= 60) return n + " " + plural(n, rules[i][2], rules[i][3]);
    }
    return "";
  }

  function formatWeight(grams, units) {
    const g = num(grams);
    if (g <= 0) return "0 g";
    const metric = units === "metric";
    const gLabel = g >= 10 ? String(round0(g)) : String(round1(g));
    if (metric) {
      if (g >= 1000) return round1(g / 1000) + " kg";
      return gLabel + " g";
    }
    if (g < 14) return gLabel + " g";
    const oz = g / OZ;
    if (oz < 16) {
      const shown = oz >= 10 ? round0(oz) : round1(oz);
      return shown + " oz (" + round0(g) + " g)";
    }
    let lb = Math.floor(oz / 16);
    let rem = round1(oz - lb * 16);
    if (rem >= 16) {
      lb += 1;
      rem = 0;
    }
    const gramsNote = " (" + round0(g) + " g)";
    if (rem <= 0) return lb + " lb" + gramsNote;
    const remText = Number.isInteger(rem) ? String(rem) : String(rem);
    return lb + " lb " + remText + " oz" + gramsNote;
  }

  function describeIngredient(item, units) {
    const weight = formatWeight(item.grams, units);
    const count = countFromAmount(item.name, item.amount, item.baseGrams || item.grams, item.grams);
    return {
      name: item.name,
      grams: round1(item.grams),
      weight: weight,
      count: count,
      label: count ? count + " · " + weight : weight,
      kcal: round0(item.kcal),
      protein: round1(item.protein),
      carbs: round1(item.carbs),
      fat: round1(item.fat),
    };
  }

  function multiplyBatch(recipe, times) {
    const factor = clamp(times, 0.25, 20) || 1;
    const items = scaleItems(recipe.ingredients, factor);
    const totals = present(sumItems(items));
    return { factor: factor, items: items, totals: totals };
  }

  function splitBatch(recipe, opts) {
    const o = opts || {};
    const times = num(o.times) > 0 ? num(o.times) : 1;
    const batch = multiplyBatch(recipe, times);
    if (!batch.totals.grams) return { error: "This recipe has no amounts to split." };
    let containers;
    if (o.mode === "size") {
      const size = num(o.containerGrams);
      if (size < 20) return { error: "Enter a container size of at least 20 g." };
      if (size > batch.totals.grams + 1) return { error: "That container is larger than the batch (" + batch.totals.grams + " g)." };
      containers = batch.totals.grams / size;
    } else {
      containers = num(o.containers);
      if (containers < 1) return { error: "Enter at least 1 container." };
      if (containers > 40) return { error: "Use 40 containers or fewer." };
    }
    const eachItems = scaleItems(recipe.ingredients, times / containers).map((item) => describeIngredient(item, o.units));
    const macros = present(sumItems(scaleItems(recipe.ingredients, times / containers)));
    return {
      containers: round1(containers),
      containerGrams: round0(batch.totals.grams / containers),
      batchGrams: batch.totals.grams,
      times: batch.factor,
      each: eachItems,
      macros: macros,
      batchItems: batch.items,
    };
  }

  function portionScale(recipe, opts) {
    const o = opts || {};
    const mode = o.mode || "servings";
    const serving = recipe.servingScale || 1;
    if (mode === "size") {
      const map = { small: 0.75, regular: 1, large: 1.5 };
      return (map[o.size] || 1) * serving;
    }
    if (mode === "grams") {
      const one = sumItems(recipe.ingredients).grams * serving;
      const want = num(o.grams);
      if (!(one > 0) || !(want > 0)) return 0;
      return want / one;
    }
    if (mode === "fit") {
      const fitted = num(o.fitScale) > 0 ? num(o.fitScale) : 1;
      return fitted * serving;
    }
    const servings = num(o.servings) > 0 ? num(o.servings) : 1;
    return servings * serving;
  }

  function shopPlan(recipe, opts) {
    const o = opts || {};
    const days = clamp(o.days || 1, 1, 31);
    const meals = clamp(o.mealsPerDay || 1, 1, 6);
    const people = clamp(o.people || 1, 1, 12);
    const one = portionScale(recipe, o);
    if (!(one > 0)) return { error: "Choose a portion bigger than zero." };
    const repeats = days * meals * people;
    const buyFactor = one * repeats;
    const portionItems = scaleItems(recipe.ingredients, one);
    const buyItems = scaleItems(recipe.ingredients, buyFactor).map((item) => describeIngredient(item, o.units));
    const perPortion = present(sumItems(portionItems));
    return {
      days: days,
      mealsPerDay: meals,
      people: people,
      repeats: repeats,
      portionScale: round1(one / (recipe.servingScale || 1)),
      perPortion: perPortion,
      items: buyItems,
    };
  }

  function shopText(recipe, plan) {
    if (!plan || plan.error) return "";
    const p = plan.perPortion;
    const lines = [
      recipe.name + " — " + plan.portionScale + " serving" + (plan.portionScale === 1 ? "" : "s") +
        " × " + plan.days + " day" + (plan.days === 1 ? "" : "s") +
        " × " + plan.mealsPerDay + " meal" + (plan.mealsPerDay === 1 ? "" : "s") +
        " × " + plan.people + " " + (plan.people === 1 ? "person" : "people"),
      "Per portion: " + p.kcal + " kcal, " + p.protein + " g protein, " + p.carbs + " g carbs, " + p.fat + " g fat",
      "",
    ];
    plan.items.forEach((item) => {
      lines.push("- " + item.name + " — " + item.label);
    });
    return lines.join("\n");
  }

  const api = {
    fromPrep: fromPrep,
    fromBuiltin: fromBuiltin,
    formatWeight: formatWeight,
    countFromAmount: countFromAmount,
    splitBatch: splitBatch,
    portionScale: portionScale,
    shopPlan: shopPlan,
    shopText: shopText,
  };
  root.PPScaler = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
