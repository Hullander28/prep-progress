const assert = require("assert");
const path = require("path");
const fs = require("fs");
const vm = require("vm");
const root = path.resolve(__dirname, "..");
const ctx = { console, module: { exports: {} }, exports: {} };
ctx.globalThis = ctx;
ctx.window = ctx;
vm.runInNewContext(fs.readFileSync(path.join(root, "js/calc.js"), "utf8"), ctx);
vm.runInNewContext(fs.readFileSync(path.join(root, "js/health.js"), "utf8"), ctx);
const H = ctx.PPHealth;

const merged = H.mergeWeights([{ date: "2026-12-28", weight: 200 }], [{ date: "2026-12-28", kg: 90 }, { date: "2026-12-29", kg: 90.2 }], "us");
assert.strictEqual(merged.added, 1);
assert.strictEqual(merged.skipped, 1);
assert.strictEqual(merged.weights.length, 2);
assert.ok(merged.weights[1].weight > 190);

const ready = H.readiness({
  today: "2026-12-29",
  health: { days: { "2026-12-28": { sleepMin: 300, restingHr: 80 } } },
  habits: {},
  gym: { matSessions: [{ date: "2026-12-28", durationMin: 90, intensity: 8 }] },
});
assert.ok(ready.easeOff, JSON.stringify(ready));
assert.ok(ready.why.indexOf("Sleep") >= 0);

const fine = H.readiness({ today: "2026-12-29", health: { days: { "2026-12-28": { sleepMin: 480 } } }, gym: {} });
assert.ok(!fine.easeOff);

const migrated = H.migrateHealth(null);
assert.strictEqual(migrated.settings.weight, true);
assert.strictEqual(H.availability().ok, false);
assert.strictEqual(H.nativeReadTypes({ weight: true, steps: true, heart: true, sleep: true, workouts: true }).join(","), "weight,steps,heartRate");
assert.strictEqual(H.TYPES.map((t) => t.id).join(","), "weight,steps,heart");
assert.ok(H.TYPES.every((t) => t.supported));

ctx.PPNative = { isNative: () => true };
ctx.Capacitor = { getPlatform: () => "android", isNativePlatform: () => true };
H.refreshTypeSupport();
assert.strictEqual(H.TYPES.find((t) => t.id === "weight").supported, true);
assert.strictEqual(H.TYPES.find((t) => t.id === "steps").supported, false);
assert.strictEqual(H.TYPES.find((t) => t.id === "heart").supported, false);
assert.strictEqual(H.nativeReadTypes({ weight: true, steps: true, heart: true }).join(","), "weight");

ctx.Capacitor = { getPlatform: () => "ios", isNativePlatform: () => true };
H.refreshTypeSupport();
assert.ok(H.TYPES.every((t) => t.supported));
assert.strictEqual(H.nativeReadTypes({ weight: true, steps: true, heart: true }).join(","), "weight,steps,heartRate");
console.log("test_health.js ok");
