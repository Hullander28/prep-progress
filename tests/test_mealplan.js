const assert = require("assert");
const path = require("path");
const fs = require("fs");
const vm = require("vm");
const root = path.resolve(__dirname, "..");
const ctx = { console, module: { exports: {} }, exports: {} };
ctx.globalThis = ctx;
ctx.window = ctx;
vm.runInNewContext(fs.readFileSync(path.join(root, "js/mealplan.js"), "utf8"), ctx);
const M = ctx.PPMealPlan;
const recipes = JSON.parse(fs.readFileSync(path.join(root, "data/recipes.json"), "utf8")).recipes;
const plan = M.generatePlan({
  days: 3,
  start: "2026-12-29",
  dates: ["2026-12-29", "2026-12-30", "2026-12-31"],
  recipes: recipes,
  favorites: [{ id: "fav", name: "Greek yogurt berry bowl", meals: ["breakfast"], kcal: 200, protein: 22, carbs: 20, fat: 2 }],
  prefs: { exclude: [], prefer: ["yogurt"], days: 3 },
  targetsFor: () => ({ calorieTarget: 2200, proteinG: 160, carbsG: 200, fatG: 70, trainingBump: { kcal: 200 } }),
});
assert.strictEqual(plan.days.length, 3);
plan.days.forEach((day) => {
  assert.ok(day.meals.breakfast && day.meals.lunch && day.meals.dinner);
  const tot = M.dayTotals(day);
  assert.ok(tot.kcal > 800, tot.kcal);
});
const swapped = M.swapMeal(plan, 0, "lunch", { recipes: recipes, prefs: { exclude: [] } });
assert.ok(swapped.days[0].meals.lunch);
const excluded = M.generatePlan({
  days: 1,
  recipes: recipes,
  prefs: { exclude: ["yogurt", "chicken", "beef", "salmon", "egg", "rice", "oat", "turkey", "bean"] },
  targets: { calorieTarget: 2000, proteinG: 140 },
});
assert.ok(excluded.days[0]);
const shop = M.shoppingFromPlan(plan);
assert.ok(shop.length >= 1);
assert.ok(M.shoppingText(shop).indexOf("g") >= 0);
console.log("test_mealplan.js ok", { days: plan.days.length, shop: shop.length });
