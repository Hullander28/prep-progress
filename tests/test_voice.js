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
const V = ctx.PPVoice;

const foods = [
  { id: "egg", name: "Egg, whole, raw", kcal: 143, protein: 12.6, carbs: 0.7, fat: 9.5, portions: [{ name: "1 large", grams: 50 }] },
  { id: "toast", name: "Bread, white, commercially prepared, toasted", kcal: 290, protein: 9, carbs: 54, fat: 4, portions: [{ name: "1 slice", grams: 28 }] },
  { id: "oats", name: "Oats", kcal: 389, protein: 16.9, carbs: 66, fat: 6.9, portions: [{ name: "1 cup", grams: 81 }] },
];

const meal = V.parse("two eggs and a slice of toast for breakfast", { foods });
assert.strictEqual(meal.kind, "food");
assert.strictEqual(meal.meal, "breakfast");
assert.ok(meal.items.length >= 2, JSON.stringify(meal.items));
assert.ok(meal.items[0].matched, "eggs matched");
assert.ok(meal.items[1].matched, "toast matched");
assert.ok(meal.items[0].grams >= 90, "two eggs grams " + meal.items[0].grams);

const set = V.parse("bench press 185 for 8", { foods, gym: ctx.PPGym });
assert.strictEqual(set.kind, "set");
assert.strictEqual(set.weight, 185);
assert.strictEqual(set.reps, 8);
assert.ok(set.matched, set.exerciseName);

const squat = V.parse("add a set of squats 225 times 5", { gym: ctx.PPGym });
assert.strictEqual(squat.kind, "set");
assert.strictEqual(squat.weight, 225);
assert.strictEqual(squat.reps, 5);
assert.ok(/squat/i.test(squat.exerciseName), squat.exerciseName);

const wt = V.parse("I weigh 212", { units: "us" });
assert.strictEqual(wt.kind, "weight");
assert.strictEqual(wt.weight, 212);

const rest = V.parse("start rest timer 90 seconds");
assert.strictEqual(rest.kind, "rest");
assert.strictEqual(rest.seconds, 90);

const mapped = V.mapAiResult({ kind: "food", meal: "lunch", items: [{ name: "oats", qty: 1, grams: 81 }] }, { foods });
assert.strictEqual(mapped.kind, "food");
assert.ok(mapped.items[0].matched);

console.log("voice tests passed");
