const assert = require("assert");
const F = require("../js/favorites.js");

const oats = {
  name: "Oats",
  foodId: "s1",
  grams: 40,
  portionName: "1/2 cup",
  kcal: 150,
  protein: 5,
  carbs: 27,
  fat: 3,
  meal: "breakfast",
};
const snap = F.snapshot(oats);
assert.strictEqual(snap.key, "food:s1");
assert.strictEqual(snap.portionName, "1/2 cup");

let list = [];
let res = F.toggle(list, snap);
assert.strictEqual(res.on, true);
assert.strictEqual(res.list.length, 1);
assert.ok(F.has(res.list, "food:s1"));
res = F.toggle(res.list, snap);
assert.strictEqual(res.on, false);
assert.strictEqual(res.list.length, 0);

const prep = F.snapshot({
  name: "Sunday chili",
  kind: "recipe",
  recipeId: "r1",
  portionName: "1 serving",
  servings: 1,
  kcal: 120,
  protein: 8,
  carbs: 20,
  fat: 1,
});
assert.strictEqual(prep.key, "recipe:r1");
assert.strictEqual(prep.kind, "recipe");
assert.strictEqual(F.snapshot({}), null);

console.log("favorites tests ok");
