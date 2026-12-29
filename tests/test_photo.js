const assert = require("assert");
const path = require("path");
const fs = require("fs");
const vm = require("vm");

const root = path.resolve(__dirname, "..");
const ctx = { console, module: { exports: {} }, exports: {} };
ctx.globalThis = ctx;
ctx.window = ctx;
vm.runInNewContext(fs.readFileSync(path.join(root, "js/calc.js"), "utf8"), ctx);
vm.runInNewContext(fs.readFileSync(path.join(root, "js/gym-lib.js"), "utf8"), ctx);
vm.runInNewContext(fs.readFileSync(path.join(root, "js/gym.js"), "utf8"), ctx);
vm.runInNewContext(fs.readFileSync(path.join(root, "js/voice.js"), "utf8"), ctx);
vm.runInNewContext(fs.readFileSync(path.join(root, "js/photo.js"), "utf8"), ctx);
const P = ctx.PPPhoto;

const foods = [
  { id: "egg", name: "Egg, whole, raw", kcal: 143, protein: 12.6, carbs: 0.7, fat: 9.5, portions: [{ name: "1 large", grams: 50 }] },
];

const meal = P.mapMealResult(
  { meal: "breakfast", items: [{ name: "egg", grams: 100, kcal: 10, protein: 1, carbs: 0, fat: 0 }] },
  foods
);
assert.strictEqual(meal.kind, "meal");
assert.strictEqual(meal.estimate, true);
assert.ok(meal.items[0].matched);
assert.strictEqual(meal.items[0].kcal, 143);
assert.strictEqual(meal.items[0].grams, 100);

const label = P.mapLabelResult({ name: "Greek yogurt", servingName: "1 cup", servingGrams: 227, kcal: 130, protein: 22, carbs: 9, fat: 0 });
assert.strictEqual(label.kind, "label");
assert.strictEqual(label.estimate, true);
assert.strictEqual(label.servingGrams, 227);
assert.strictEqual(label.protein, 22);

const wo = P.mapWorkoutResult(
  { name: "Push day", exercises: [{ name: "bench press", sets: [{ weight: 185, reps: 8 }] }] },
  ctx.PPGym
);
assert.strictEqual(wo.kind, "workout");
assert.ok(wo.exercises[0].matched, wo.exercises[0].name);
assert.strictEqual(wo.exercises[0].sets[0].weight, 185);
assert.strictEqual(wo.estimate, true);

const via = P.mapResult("label", { name: "Oats", kcal: 150, protein: 5, carbs: 27, fat: 3, servingGrams: 40 });
assert.strictEqual(via.kind, "label");

console.log("photo tests passed");
