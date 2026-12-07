const assert = require("assert");
const S = require("../js/scaler.js");

const chili = S.fromPrep({
  id: "r1",
  name: "Sunday chili",
  servings: 4,
  items: [
    { name: "Kidney beans", grams: 520, kcal: 660, protein: 44, carbs: 120, fat: 2 },
    { name: "Lean ground turkey, cooked", grams: 480, kcal: 1020, protein: 130, carbs: 0, fat: 56 },
  ],
});
assert.strictEqual(chili.servingScale, 0.25);

const split = S.splitBatch(chili, { mode: "count", containers: 4, times: 1, units: "us" });
assert.strictEqual(split.containers, 4);
assert.strictEqual(split.each[0].grams, 130);
assert.strictEqual(split.macros.kcal, 420);
assert.ok(split.each[0].label.indexOf("oz") >= 0);

const bySize = S.splitBatch(chili, { mode: "size", containerGrams: 250, times: 1, units: "metric" });
assert.ok(Math.abs(bySize.containerGrams - 250) < 1);
assert.ok(bySize.containers > 3 && bySize.containers < 5);
assert.ok(bySize.each[0].weight.indexOf("g") >= 0);

const eggs = S.fromBuiltin({
  id: "eggs",
  name: "Eggs and toast",
  ingredients: [
    { name: "Scrambled eggs", amount: "2 large eggs", grams: 100, kcal: 149, protein: 10, carbs: 1.6, fat: 11 },
    { name: "Whole-wheat bread", amount: "1 slice", grams: 43, kcal: 108, protein: 5.3, carbs: 18.4, fat: 1.5 },
  ],
});
const shop = S.shopPlan(eggs, { mode: "servings", servings: 1, days: 5, mealsPerDay: 1, people: 2, units: "us" });
assert.strictEqual(shop.repeats, 10);
assert.strictEqual(shop.perPortion.kcal, 257);
const eggLine = shop.items[0];
assert.ok(/eggs/.test(eggLine.count), eggLine.count);
assert.strictEqual(eggLine.grams, 1000);
const text = S.shopText(eggs, shop);
assert.ok(text.indexOf("Scrambled eggs") >= 0);
assert.ok(text.indexOf("257 kcal") >= 0);

const fitShop = S.shopPlan(eggs, { mode: "fit", fitScale: 1.5, days: 1, mealsPerDay: 1, people: 1, units: "metric" });
assert.strictEqual(fitShop.perPortion.kcal, 386);

const gramsShop = S.shopPlan(eggs, { mode: "grams", grams: 286, days: 1, mealsPerDay: 1, people: 1, units: "us" });
assert.ok(Math.abs(gramsShop.perPortion.grams - 286) <= 1);

const large = S.shopPlan(eggs, { mode: "size", size: "large", days: 1, mealsPerDay: 1, people: 1, units: "us" });
assert.strictEqual(large.perPortion.kcal, 386);

assert.ok(S.formatWeight(500, "us").indexOf("lb") >= 0);
assert.strictEqual(S.formatWeight(20, "metric"), "20 g");
assert.ok(/2 eggs/.test(S.countFromAmount("Scrambled eggs", "2 large eggs", 100, 100)));

console.log("scaler tests ok");
