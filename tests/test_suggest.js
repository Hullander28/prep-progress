const assert = require("assert");
const fs = require("fs");
const path = require("path");
const S = require("../js/suggest.js");

function memoryStore() {
  const m = {};
  return {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null),
    setItem: (k, v) => {
      m[k] = String(v);
    },
    removeItem: (k) => {
      delete m[k];
    },
  };
}

const targets = { calorieTarget: 2000, proteinG: 150, carbsG: 200, fatG: 60 };

// Remaining is targets minus what is already logged.
const rem = S.remainingOf(targets, { kcal: 500, protein: 40, carbs: 50, fat: 20 });
assert.strictEqual(rem.kcal, 1500);
assert.strictEqual(rem.protein, 110);
assert.strictEqual(rem.carbs, 150);
assert.strictEqual(rem.fat, 40);

// A full day still suggests a meal-sized portion, not the whole day's food.
const breakfast = S.rank({
  meal: "breakfast",
  targets: targets,
  logged: { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  recipes: [
    {
      id: "oats",
      name: "Oats",
      meals: ["breakfast"],
      ingredients: [{ name: "Oats", grams: 300, kcal: 400, protein: 15, carbs: 60, fat: 8 }],
    },
  ],
});
assert.ok(breakfast.items.length === 1, "one breakfast");
const b = breakfast.items[0];
assert.ok(b.macros.kcal <= targets.calorieTarget + 12, "does not exceed the day " + b.macros.kcal);
assert.ok(b.macros.kcal <= breakfast.budget.kcal * 1.15 + 20, "stays near the meal budget " + b.macros.kcal + " vs " + breakfast.budget.kcal);
assert.ok(b.macros.kcal >= breakfast.budget.kcal * 0.7, "close to breakfast size " + b.macros.kcal);
assert.ok(b.scale <= 2, "practical scale " + b.scale);

// Almost no calories left: nothing that would blow the day.
const tight = S.rank({
  meal: "snack",
  targets: targets,
  logged: { kcal: 1820, protein: 140, carbs: 180, fat: 50 },
  recipes: [
    {
      id: "dense",
      name: "Dense bar",
      meals: ["snack"],
      ingredients: [{ name: "Bar", grams: 80, kcal: 400, protein: 20, carbs: 40, fat: 16 }],
    },
  ],
});
assert.strictEqual(tight.remaining.kcal, 180);
if (tight.items.length) {
  assert.ok(tight.items[0].macros.kcal <= 192, "snack stays inside 180 kcal, got " + tight.items[0].macros.kcal);
  assert.ok(tight.items[0].scale <= 0.5, "small portion " + tight.items[0].scale);
}

const full = S.rank({
  meal: "dinner",
  targets: targets,
  logged: { kcal: 2000, protein: 150, carbs: 200, fat: 60 },
  recipes: [
    {
      id: "plate",
      name: "Plate",
      meals: ["dinner"],
      ingredients: [{ name: "Chicken", grams: 200, kcal: 300, protein: 40, carbs: 0, fat: 8 }],
    },
  ],
});
assert.strictEqual(full.reason, "at-target");
assert.strictEqual(full.items.length, 0);

// Protein still open by a lot: the higher-protein plate ranks first when calories match.
const loggedBehind = { kcal: 1000, protein: 30, carbs: 40, fat: 20 };
const ranked = S.rank({
  meal: "lunch",
  targets: targets,
  logged: loggedBehind,
  recipes: [
    {
      id: "carb",
      name: "Rice bowl",
      meals: ["lunch"],
      tags: [],
      ingredients: [{ name: "Rice", grams: 250, kcal: 500, protein: 12, carbs: 90, fat: 6 }],
    },
    {
      id: "pro",
      name: "Chicken bowl",
      meals: ["lunch"],
      tags: ["high-protein"],
      ingredients: [{ name: "Chicken", grams: 250, kcal: 500, protein: 60, carbs: 12, fat: 10 }],
    },
  ],
});
assert.strictEqual(ranked.items[0].id, "pro", ranked.items.map((i) => i.id + ":" + i.score.toFixed(2)).join(", "));
assert.ok(ranked.items[0].highProtein);

// Fat left is tiny, so a fatty recipe is dropped or shrunk under the cap.
const fatty = S.rank({
  meal: "dinner",
  targets: targets,
  logged: { kcal: 1200, protein: 80, carbs: 100, fat: 58 },
  recipes: [
    {
      id: "oil",
      name: "Oil plate",
      meals: ["dinner"],
      ingredients: [{ name: "Oil", grams: 40, kcal: 400, protein: 2, carbs: 2, fat: 44 }],
    },
  ],
});
assert.strictEqual(fatty.items.length, 0);

// Built-in collection: totals match ingredients, coverage, and a real breakfast fits.
const data = JSON.parse(fs.readFileSync(path.join(__dirname, "../data/recipes.json"), "utf8"));
assert.ok(data.recipes.length >= 24, "collection size");
const meals = {};
let high = 0;
data.recipes.forEach((r) => {
  assert.ok(r.steps.length >= 1, r.id);
  assert.ok(r.ingredients.length >= 1, r.id);
  r.meals.forEach((m) => {
    meals[m] = true;
  });
  if (r.tags.indexOf("high-protein") >= 0) high += 1;
  const sum = r.ingredients.reduce(
    (a, i) => {
      a.kcal += i.kcal;
      a.protein += i.protein;
      a.carbs += i.carbs;
      a.fat += i.fat;
      return a;
    },
    { kcal: 0, protein: 0, carbs: 0, fat: 0 }
  );
  assert.ok(Math.abs(sum.kcal - r.kcal) < 0.2, r.id + " kcal");
  assert.ok(Math.abs(sum.protein - r.protein) < 0.2, r.id + " protein");
  assert.ok(Math.abs(sum.carbs - r.carbs) < 0.2, r.id + " carbs");
  assert.ok(Math.abs(sum.fat - r.fat) < 0.2, r.id + " fat");
  r.ingredients.forEach((i) => {
    assert.ok(i.grams > 0 && i.usdaId, r.id + " " + i.name);
  });
});
["breakfast", "lunch", "dinner", "snack"].forEach((m) => assert.ok(meals[m], m));
assert.ok(high >= 12, "high protein " + high);

const day = S.rank({
  meal: "breakfast",
  targets: { calorieTarget: 2365, proteinG: 160, carbsG: 280, fatG: 66 },
  logged: { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  recipes: data.recipes,
  limit: 6,
});
assert.ok(day.items.length >= 4, "breakfast ideas " + day.items.length);
day.items.forEach((item) => {
  assert.ok(item.recipe.meals.indexOf("breakfast") >= 0, item.recipe.name);
  assert.ok(item.macros.kcal <= 2365 + 12, item.recipe.name);
  assert.ok(item.macros.kcal <= day.budget.kcal * 1.2 + 15, item.recipe.name + " " + item.macros.kcal);
  const fields = S.journalFields(item);
  assert.strictEqual(fields.kcal, item.macros.kcal);
  assert.strictEqual(fields.portionName, item.portion);
  const lines = S.scaleIngredients(item.recipe, item.scale);
  assert.strictEqual(lines.length, item.recipe.ingredients.length);
  if (item.scale === 1) assert.strictEqual(lines[0].grams, Math.round(item.recipe.ingredients[0].grams));
});
const top = day.items[0];
assert.ok(Math.abs(top.macros.kcal - day.budget.kcal) / day.budget.kcal < 0.28, "best breakfast " + top.recipe.name + " " + top.macros.kcal + " vs " + day.budget.kcal);

// Prep recipes become one-serving suggestions.
const prep = S.fromPrep({
  id: "r1",
  name: "Sunday chili",
  servings: 4,
  items: [{ name: "Beans", grams: 400, kcal: 480, protein: 32, carbs: 80, fat: 4 }],
});
assert.strictEqual(prep.ingredients[0].grams, 100);
assert.strictEqual(prep.source, "yours");
const prepRank = S.rank({
  meal: "dinner",
  targets: targets,
  logged: { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  recipes: [prep],
});
assert.strictEqual(prepRank.items[0].recipe.userRecipeId, "r1");
assert.strictEqual(S.journalFields(prepRank.items[0]).kind, "recipe");

// AI text becomes structured recipes whose macros are the ingredient sum.
const raw = "```json\n" + JSON.stringify({
  recipes: [
    {
      name: "Lemon herb chicken",
      summary: "Chicken and potatoes.",
      minutes: 25,
      highProtein: true,
      ingredients: [
        { name: "Chicken breast", amount: "5 oz", grams: 140, kcal: 231, protein: 43, carbs: 0, fat: 5 },
        { name: "Potato", amount: "1 medium", grams: 150, kcal: 999, protein: 3, carbs: 30, fat: 0 },
      ],
      steps: ["Roast both.", "Season and serve."],
    },
    { name: "Nope", ingredients: [{ name: "Air", grams: 0, kcal: 0, protein: 0, carbs: 0, fat: 0 }], steps: [] },
  ],
}) + "\n```";
const parsed = S.parseModelRecipes(raw, "dinner");
assert.strictEqual(parsed.length, 1);
assert.strictEqual(parsed[0].source, "ai");
assert.strictEqual(parsed[0].meals[0], "dinner");
assert.ok(parsed[0].highProtein);
const potato = parsed[0].ingredients[1];
const atwater = 4 * 3 + 4 * 30;
assert.ok(Math.abs(potato.kcal - atwater) < 1, "wild kcal replaced " + potato.kcal);
assert.ok(Math.abs(parsed[0].kcal - (parsed[0].ingredients[0].kcal + parsed[0].ingredients[1].kcal)) < 0.2);

const prompt = S.buildPrompt({
  meal: "lunch",
  remaining: { kcal: 700, protein: 40, carbs: 80, fat: 20 },
  budget: { kcal: 600, protein: 40, carbs: 70, fat: 18 },
});
assert.ok(prompt.indexOf("700") >= 0);
assert.ok(prompt.indexOf("lunch") >= 0);
assert.strictEqual(prompt.indexOf("AIza"), -1);
const body = S.requestBody(prompt);
assert.strictEqual(body.generationConfig.responseMimeType, "application/json");
assert.ok(JSON.stringify(body).indexOf("AIza") < 0);

const store = memoryStore();
S.saveKey("  AIzaSyExampleKey1234567890  ", store);
assert.strictEqual(S.loadKey(store), "AIzaSyExampleKey1234567890");
assert.throws(() => S.saveKey("short", store));
S.clearKey(store);
assert.strictEqual(S.loadKey(store), "");

assert.strictEqual(S.portionLabel(1), "1 serving");
assert.strictEqual(S.portionLabel(1.25), "1.25 servings");
assert.strictEqual(S.portionLabel(0.5), "0.5 servings");
assert.ok(S.PROVIDER.models.indexOf("gemini-3.5-flash-lite") === 0);

const sample = [
  { id: "a", name: "Apple plate", meals: ["snack"], ingredients: [{ name: "Apple", grams: 100, kcal: 100, protein: 1, carbs: 20, fat: 0 }] },
  { id: "b", name: "Chicken plate", meals: ["lunch", "dinner"], ingredients: [{ name: "Chicken", grams: 140, kcal: 200, protein: 40, carbs: 0, fat: 4 }] },
  { id: "c", name: "Oat plate", meals: ["breakfast"], ingredients: [{ name: "Oats", grams: 80, kcal: 150, protein: 5, carbs: 27, fat: 3 }] },
];
assert.strictEqual(S.filterByMeal(sample, "breakfast").length, 1);
assert.strictEqual(S.filterByMeal(sample, "any").length, 3);
let n = 0;
const seq = [0, 0.99];
const first = S.pickRandom(sample, () => seq[n++], []);
const second = S.pickRandom(sample, () => seq[n++], [first.id]);
assert.notStrictEqual(first.id, second.id);
assert.strictEqual(S.pickRandom(S.filterByMeal(sample, "snack"), () => 0, []).id, "a");

const fit = S.portionFor(sample[1], {
  mode: "fit",
  meal: "lunch",
  targets: { calorieTarget: 2000, proteinG: 150, carbsG: 200, fatG: 60 },
  logged: { kcal: 0, protein: 0, carbs: 0, fat: 0 },
});
assert.ok(fit.macros.kcal <= 2000);
assert.ok(fit.macros.kcal > 200, "fit scales up " + fit.macros.kcal);
assert.strictEqual(fit.meal, "lunch");
assert.strictEqual(fit.over, false);

const two = S.portionFor(sample[1], {
  mode: "servings",
  servings: 2,
  meal: "lunch",
  targets: { calorieTarget: 2000, proteinG: 150, carbsG: 200, fatG: 60 },
  logged: { kcal: 1900, protein: 140, carbs: 180, fat: 50 },
});
assert.strictEqual(two.scale, 2);
assert.strictEqual(two.macros.kcal, 400);
assert.strictEqual(two.over, true);

const large = S.portionFor(sample[0], { mode: "size", size: "large", meal: "snack", targets: { calorieTarget: 2000, proteinG: 150, carbsG: 200, fatG: 60 }, logged: { kcal: 0, protein: 0, carbs: 0, fat: 0 } });
assert.strictEqual(large.scale, 1.5);
assert.strictEqual(large.macros.kcal, 150);
const small = S.portionFor(sample[0], { mode: "size", size: "small", meal: "snack" });
assert.strictEqual(small.scale, 0.75);

const store2 = memoryStore();
const fallback = "AIzaSyDefaultKey1234567890";
assert.strictEqual(S.defaultKey({ GEMINI_API_KEY: "short" }), "");
assert.strictEqual(S.defaultKey({ GEMINI_API_KEY: fallback }), fallback);
assert.strictEqual(S.activeKey(store2, { GEMINI_API_KEY: fallback }).source, "default");
S.saveKey("AIzaSyUserKey1234567890123", store2);
assert.strictEqual(S.activeKey(store2, { GEMINI_API_KEY: fallback }).source, "user");
assert.strictEqual(S.activeKey(store2, { GEMINI_API_KEY: fallback }).key, "AIzaSyUserKey1234567890123");
assert.ok(S.buildPrompt({ meal: "snack", count: 1, remaining: { kcal: 200, protein: 10, carbs: 20, fat: 5 }, budget: { kcal: 180, protein: 10, carbs: 20, fat: 5 } }).indexOf("1 different recipe") >= 0);
assert.ok(S.endpoint("gemini-3.5-flash-lite").indexOf("generativelanguage.googleapis.com") >= 0);
assert.ok(S.endpoint("gemini-3.5-flash-lite").indexOf(":generateContent") >= 0);

console.log("suggest tests ok");
